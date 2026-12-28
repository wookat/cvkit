// AI 建库访谈、按 JD 智能选取/原子成稿/批量海投/差距分析、双模母库口语/派生、原生流式 Agent 与 CVMD 1.0 就地改稿（100% Zod + RFC 9457）
import type { Hono } from 'hono'
import { eq } from 'drizzle-orm'
import { migrateLegacyCodeCvMd } from '../../../shared/cvmdMigrate'
import { CVMD_SPEC_BRIEF } from '../../../shared/cvmdPrompt'
import { buildRegionNormDirective } from '../../../shared/localeRegion'
import {
  AgentChatSchema,
  AiRequestSchema,
  JdBatchSchema,
  JdGapSchema,
  JdGenerateSchema,
  JdSelectSchema,
  MasterAgentChatSchema,
  MasterChatSchema,
  MasterDeriveVariantSchema,
  MasterIngestNotesSchema,
  MasterJdTailorSchema,
} from '../../../shared/schemas'
import { resolveEffectiveEntitlements } from '../../_auth'
import { callLlm, extractByokOverride, extractJsonObject } from '../../_llm'
import { enforceResumeQuota, refundAiCredit } from '../../_quota'
import * as s from '../../schema'
import { runResumeAgentStream } from '../_agent'
import { runMasterAgentStream } from '../_masterAgent'
import {
  dbOf,
  guardAi,
  guardAiOptional,
  isValidTemplateId,
  notFound,
  ownItemBy,
  ownMaster,
  ownMasterBy,
  rateLimit,
  refundAiOptional,
  rl429,
  safeWaitUntil,
  type ApiContext,
  type ApiEnv,
} from '../_ctx'
import { problem } from '../_errors'
import {
  commitSpokenNotesToCloudMaster,
  createMasterVariant,
  generateResumeFromCloudMaster,
  getMasterFullBundle,
  MasterServiceError,
  synthesizeDerivedVariant,
  synthesizeJdGapFromPool,
  synthesizeJdSelectionFromPool,
  synthesizeJdTailoredResumeFromPool,
  synthesizeNotesIntoMasterDraft,
  type PoolItemForTailor,
} from '../_masterService'

const CHAT_SYS = `你是 cvkit 简历建库访谈官。目标：通过对话收集用户的教育背景、实习/工作经历、项目、奖项、技能，建大简历条目库。
规则：
1. 每轮只问一个问题，简短友好；基于已答信息追问关键细节（时间/职责/成果数据/技术栈）；3-6 轮内完成。
2. 信息足够（教育+至少2段经历+技能）时输出：先一行 "DONE"，再输出 JSON：
{"items":[{"section":"education|internship|project|award|skill|selfeval","title":"条目标题","variants":[{"label":"版本名","contentMd":"- 要点（markdown，加粗 ** 强调）"}]}]}
3. 同一经历若可区分侧重（偏前端/偏后端/偏算法/偏管理），给 2 个 variant，label 写明侧重。
4. 信息不足时只输出下一个问题，不要输出 DONE。`

function llmFailureResponse(c: ApiContext, llm: { error: string; status: number; code?: string }) {
  const st = llm.status === 504 ? 504 : llm.status === 503 ? 503 : llm.status === 400 ? 400 : 502
  const code =
    llm.code === 'llm_not_configured'
      ? 'llm_not_configured'
      : llm.code === 'validation_error'
        ? 'validation_error'
        : st === 504
          ? 'timeout'
          : 'llm_upstream_error'
  return problem(c, st, code, llm.error)
}

function bundleToPool(bundle: NonNullable<Awaited<ReturnType<typeof getMasterFullBundle>>>): PoolItemForTailor[] {
  return bundle.items.map(it => ({
    id: it.id,
    section: it.section,
    title: it.title,
    period: it.period,
    unified: it.unified,
    variants: (bundle.variantsByItem[it.id] ?? []).map(v => ({
      id: v.id,
      label: v.label,
      kind: v.kind,
      contentMd: v.contentMd,
    })),
  }))
}

const CHAT_SYS_EN = `You are the NoteCV Master CV Interviewer. Goal: collect the candidate's education, work/internship experience, projects, awards, and skills through a friendly interview to populate their Master CV archive.
Rules:
1. Ask ONE concise, friendly question per turn; follow up on concrete details (dates, scope, tech/methods, measurable outcomes) within 3–6 turns.
2. When you have enough info (education + at least 2 experiences + skills), output a line containing ONLY "DONE", followed by JSON:
{"items":[{"section":"education|internship|work|project|award|skill|selfeval","title":"Entry Title","variants":[{"label":"Variant Label","contentMd":"- Quantified bullet (use **bold** for key metrics)"}]}]}
3. If an experience fits multiple target focuses (e.g. Systems vs Product), provide 2 variants with clear labels.
4. Otherwise, output ONLY the next question without DONE.`

export function registerAiRoutes(app: Hono<ApiEnv>) {
  app.post('/master/chat', async c => {
    const { messages, locale, regionCode } = MasterChatSchema.parse(await c.req.json())
    const g = await guardAi(c, 'chat', 15)
    if (!g.ok) return g.res
    const effectiveLocale = locale || 'zh'
    const isZh = effectiveLocale === 'zh' || effectiveLocale === 'zh-TW'
    const sysPrompt = `${isZh ? CHAT_SYS : CHAT_SYS_EN}\n\n${buildRegionNormDirective(effectiveLocale, regionCode)}`
    const llm = await callLlm(c.env, {
      messages: [
        { role: 'system', content: sysPrompt },
        ...messages.slice(-20).map(m => ({ role: m.role, content: m.content.slice(0, 3000) })),
      ],
      temperature: 0.4,
      tag: 'chat',
      userId: c.get('userId'),
      override: g.byok,
      waitUntil: p => safeWaitUntil(c, p),
    })
    if (!llm.ok) {
      if (!g.usingByok) await refundAiCredit(c.env.DB, c.get('userId'), g.tier)
      return llmFailureResponse(c, llm)
    }
    let items: unknown[] | null = null
    if (/\bDONE\b/i.test(llm.text) || /"items"\s*:\s*\[/.test(llm.text)) {
      const parsed = extractJsonObject<{ items?: unknown[] }>(llm.text)
      if (Array.isArray(parsed?.items)) items = parsed.items
    }
    const reply =
      llm.text.split('DONE')[0].trim() ||
      (items ? (isZh ? '已整理完成，可一键入库。' : 'All set — review and save these entries to your Master CV.') : llm.text)
    return c.json({ reply, items })
  })

  app.post('/jd/select', async c => {
    const { masterId, jd, targetPages } = JdSelectSchema.parse(await c.req.json())
    if (!(await ownMaster(c, masterId))) return notFound(c, '大简历母库不存在')
    const bundle = await getMasterFullBundle(dbOf(c), c.env.DB, c.get('userId'), masterId)
    if (!bundle?.items.length) return problem(c, 400, 'validation_error', '大简历为空，先建条目')
    const g = await guardAi(c, 'jdselect', 10)
    if (!g.ok) return g.res

    const res = await synthesizeJdSelectionFromPool(
      c.env,
      { items: bundleToPool(bundle), jd, targetPages },
      { userId: c.get('userId'), override: g.byok, waitUntil: p => safeWaitUntil(c, p) },
    )
    if (!res.ok) {
      if (!g.usingByok) await refundAiCredit(c.env.DB, c.get('userId'), g.tier)
      return llmFailureResponse(c, res)
    }
    return c.json({ selections: res.selections })
  })

  app.post('/jd/generate', async c => {
    const { masterId, jd, templateId, title, targetPages } = JdGenerateSchema.parse(await c.req.json())
    if (!isValidTemplateId(templateId)) return problem(c, 400, 'validation_error', 'templateId 不在有效模板列表中')
    if (!(await ownMaster(c, masterId))) return notFound(c, '大简历母库不存在')
    const ent = await resolveEffectiveEntitlements(c.env, c.get('principal'))
    const q = await enforceResumeQuota(c.env.DB, c.get('userId'), ent.tier)
    if (!q.ok) return problem(c, 403, 'quota_exceeded', '云端简历份数已达上限，升级会员可建更多')
    const bundle = await getMasterFullBundle(dbOf(c), c.env.DB, c.get('userId'), masterId)
    if (!bundle?.items.length) return problem(c, 400, 'validation_error', '大简历为空，先用 AI 建库或导入简历')
    const g = await guardAi(c, 'gen', 5)
    if (!g.ok) return g.res
    const out = await generateResumeFromCloudMaster(
      c,
      dbOf(c),
      c.get('userId'),
      { masterId, jd, templateId, title, targetPages: targetPages ?? null, override: g.byok, checkQuota: false },
      c.get('principal').authKind === 'mcp_token' ? 'mcp_agent' : 'user',
    )
    if (!out.ok) {
      if (!g.usingByok) await refundAiCredit(c.env.DB, c.get('userId'), g.tier)
      return problem(c, out.status, out.code, out.error)
    }
    return c.json(out, 201)
  })

  app.post('/jd/batch', async c => {
    const { masterId, templateId, jds, targetPages } = JdBatchSchema.parse(await c.req.json())
    if (!isValidTemplateId(templateId)) return problem(c, 400, 'validation_error', 'templateId 不在有效模板列表中')
    if (!(await ownMaster(c, masterId))) return notFound(c, '大简历母库不存在')
    const ent = await resolveEffectiveEntitlements(c.env, c.get('principal'))
    const q = await enforceResumeQuota(c.env.DB, c.get('userId'), ent.tier)
    if (!q.ok) return problem(c, 403, 'quota_exceeded', '云端简历份数已达上限，升级会员可建更多')
    const bundle = await getMasterFullBundle(dbOf(c), c.env.DB, c.get('userId'), masterId)
    if (!bundle?.items.length) return problem(c, 400, 'validation_error', '大简历为空，先用 AI 建库或导入简历')
    const g = await guardAi(c, 'gen', 5)
    if (!g.ok) return g.res

    const results: Array<
      | { jd: string; ok: true; id: string; title: string; count: number }
      | { jd: string; ok: false; error: string }
    > = []
    for (const jd of jds) {
      const out = await generateResumeFromCloudMaster(
        c,
        dbOf(c),
        c.get('userId'),
        { masterId, jd, templateId, targetPages: targetPages ?? null, override: g.byok, checkQuota: true },
        c.get('principal').authKind === 'mcp_token' ? 'mcp_agent' : 'user',
      )
      if (out.ok) {
        results.push({ jd: jd.slice(0, 40), ok: true, id: out.id, title: out.title, count: out.count })
      } else {
        results.push({ jd: jd.slice(0, 40), ok: false, error: out.code === 'quota_exceeded' ? '份数达上限' : out.error })
      }
    }
    if (results.length && results.every(r => !r.ok) && !g.usingByok) {
      await refundAiCredit(c.env.DB, c.get('userId'), g.tier)
    }
    return c.json({ results })
  })

  app.post('/jd/gap', async c => {
    const { masterId, jd } = JdGapSchema.parse(await c.req.json())
    if (!(await ownMaster(c, masterId))) return notFound(c, '大简历母库不存在')
    const g = await guardAi(c, 'jdgap', 10)
    if (!g.ok) return g.res
    const bundle = await getMasterFullBundle(dbOf(c), c.env.DB, c.get('userId'), masterId)
    const res = await synthesizeJdGapFromPool(
      c.env,
      { items: bundle ? bundleToPool(bundle) : [], jd },
      { userId: c.get('userId'), override: g.byok, waitUntil: p => safeWaitUntil(c, p) },
    )
    if (!res.ok) {
      if (!g.usingByok) await refundAiCredit(c.env.DB, c.get('userId'), g.tier)
      return llmFailureResponse(c, res)
    }
    return c.json({ report: res.report })
  })
}

function sanitizeInlineBlockReply(raw: string): string {
  return raw
    .replace(/\r\n?/g, '\n')
    .replace(/^\s*```[^\n]*$/gm, '')
    .split('\n')
    .reduce<{ flexDepth: number; lines: string[] }>(
      (acc, line) => {
        const t = line.trim()
        if (/^:::\s*(?:start|cols|header|main)\b/i.test(t)) {
          acc.flexDepth += 1
          return acc
        }
        if (/^:::\s*end\b/i.test(t) || /^:::+$/.test(t)) {
          acc.flexDepth = Math.max(0, acc.flexDepth - 1)
          return acc
        }
        if (acc.flexDepth > 0 || /^:::/.test(t) || /^\|\|\|(?:\s|$)/.test(t) || /^#{1,6}\s+/.test(t)) return acc
        acc.lines.push(line)
        return acc
      },
      { flexDepth: 0, lines: [] },
    )
    .lines.join('\n')
    .trim()
}

function stripOuterFence(raw: string): string {
  const trimmed = raw.trim()
  const m = trimmed.match(/^```(?:markdown|md|cvmd)?\s*\n([\s\S]*?)\n```$/i)
  return m ? m[1].trim() : trimmed
}

const INLINE_BLOCK_ACTIONS = new Set([
  'polish_block',
  'expand_star',
  'quantify',
  'shorten',
  'translate_inline',
  'custom_inline',
  'tailor_jd_block',
])

const FULL_CVMD_ACTIONS = new Set(['perf', 'gen', 'proof', 'translate', 'edit', 'fix', 'condense', 'restructure_cvmd'])

/**
 * 免登录（IP 每日 5 次免费体验）+ 已登录（账户额度 / Pro 无限次）双模 AI 路由：
 * - POST /agent/chat：多轮 SSE 流式 + 12 工具全工作区原生 Resume Agent
 * - POST /ai：四模式就地快捷改稿 / 单句润色 / 控页精简 / CVMD 重构
 */
export function registerPublicAiRoutes(app: Hono<ApiEnv>) {
  // 双模免登录母库口语 AI 补充（云端 masterId 直写 D1，访客/本地 local_* 通过 snapshot 无状态合成）
  app.post('/ai/test-byok', async c => {
    if (!(await rateLimit(c, 'byok_test', 10, 60))) return rl429(c)
    const parsed = extractByokOverride(c.req.raw)
    if (!parsed.ok) return problem(c, 400, 'validation_error', parsed.error)
    if (!parsed.override) {
      return problem(c, 400, 'validation_error', '请提供完整的 Base URL、API Key 与模型名称')
    }
    const t0 = Date.now()
    const llm = await callLlm(c.env, {
      messages: [{ role: 'user', content: 'Reply with OK' }],
      temperature: 0,
      maxTokens: 8,
      timeoutMs: 20_000,
      tag: 'byok_test',
      override: parsed.override,
      waitUntil: p => safeWaitUntil(c, p),
    })
    if (!llm.ok) {
      return llmFailureResponse(c, llm)
    }
    return c.json({ ok: true, model: llm.model, latencyMs: Math.max(1, Date.now() - t0) })
  })

  app.post('/ai/master/ingest-notes', async c => {
    const body = MasterIngestNotesSchema.parse(await c.req.json())
    const g = await guardAiOptional(c, 'master_notes', 15)
    if (!g.ok) return g.res

    const isCloud = !g.isGuest && Boolean(body.masterId && !body.masterId.startsWith('local_'))
    let existingItems: Array<{ id: string; section: string; title: string; period?: string }> = []
    if (isCloud) {
      const db = dbOf(c)
      if (!(await ownMasterBy(db, g.userId, body.masterId!))) {
        await refundAiOptional(c, g)
        return notFound(c, '大简历母库不存在')
      }
      const bundle = await getMasterFullBundle(db, c.env.DB, g.userId, body.masterId!)
      existingItems = (bundle?.items ?? []).map(i => ({ id: i.id, section: i.section, title: i.title, period: i.period }))
    } else {
      existingItems = (body.snapshot?.items ?? []).map(i => ({
        id: i.id,
        section: i.section,
        title: i.title,
        period: i.period,
      }))
    }

    const res = await synthesizeNotesIntoMasterDraft(
      c.env,
      {
        notes: body.notes,
        existingItems,
        targetItemId: body.targetItemId,
        keepOriginNotes: body.keepOriginNotes,
      },
      {
        model: g.isGuest ? undefined : body.model,
        userId: g.isGuest ? 'guest' : g.userId,
        override: g.byok,
        waitUntil: p => safeWaitUntil(c, p),
      },
    )
    if (!res.ok) {
      await refundAiOptional(c, g)
      return llmFailureResponse(c, res)
    }

    if (isCloud && !body.dryRun) {
      const draft = res.draft
      try {
        const committed = await commitSpokenNotesToCloudMaster(dbOf(c), c.env.DB, g.userId, body.masterId!, {
          action: draft.action,
          targetItemId: draft.targetItemId,
          section: draft.section,
          title: draft.title,
          period: draft.period,
          unified: draft.unified,
          keepOriginNotes: body.keepOriginNotes,
          originLabel: draft.originLabel,
          originContentMd: draft.originContentMd,
          proLabel: draft.proLabel,
          proContentMd: draft.proContentMd,
          summary: draft.summary,
        })
        return c.json({ mode: 'cloud' as const, dryRun: false, draft, committed })
      } catch (err: unknown) {
        if (err instanceof MasterServiceError) {
          return problem(c, err.status, err.code, err.message)
        }
        throw err
      }
    }

    return c.json({ mode: isCloud ? ('cloud' as const) : ('local' as const), dryRun: body.dryRun, draft: res.draft })
  })

  // 双模免登录单条经历 AI 派生新岗位分支
  app.post('/ai/master/derive-variant', async c => {
    const body = MasterDeriveVariantSchema.parse(await c.req.json())
    const g = await guardAiOptional(c, 'master_derive', 15)
    if (!g.ok) return g.res

    const isCloud = !g.isGuest && Boolean(body.itemId && !body.itemId.startsWith('local_'))
    let sourceInput: {
      section: string
      title: string
      period?: string
      sourceLabel?: string
      sourceContentMd: string
    } | null = null

    if (isCloud) {
      const db = dbOf(c)
      if (!(await ownItemBy(db, g.userId, body.itemId!))) {
        await refundAiOptional(c, g)
        return notFound(c, '条目不存在')
      }
      const [it] = await db.select().from(s.resumeItem).where(eq(s.resumeItem.id, body.itemId!)).limit(1)
      const vs = await db.select().from(s.itemVariant).where(eq(s.itemVariant.itemId, body.itemId!))
      const src =
        (body.sourceVariantId ? vs.find(v => v.id === body.sourceVariantId) : undefined) ??
        vs.find(v => v.kind === 'origin') ??
        vs[0]
      if (!it || !src) {
        await refundAiOptional(c, g)
        return notFound(c, '源经历版本不存在')
      }
      sourceInput = {
        section: it.section,
        title: it.title,
        period: it.period,
        sourceLabel: src.label,
        sourceContentMd: src.contentMd,
      }
    } else if (body.itemSnapshot) {
      sourceInput = body.itemSnapshot
    }

    if (!sourceInput) {
      await refundAiOptional(c, g)
      return problem(c, 400, 'validation_error', '缺少源经历信息（itemId 或 itemSnapshot）')
    }

    const synth = await synthesizeDerivedVariant(
      c.env,
      {
        ...sourceInput,
        targetRole: body.targetRole,
        styleHint: body.styleHint,
        label: body.label,
      },
      {
        model: g.isGuest ? undefined : body.model,
        userId: g.isGuest ? 'guest' : g.userId,
        override: g.byok,
        waitUntil: p => safeWaitUntil(c, p),
      },
    )
    if (!synth.ok) {
      await refundAiOptional(c, g)
      return llmFailureResponse(c, synth)
    }

    if (isCloud && !body.dryRun) {
      const variant = await createMasterVariant(
        dbOf(c),
        c.env.DB,
        g.userId,
        { itemId: body.itemId!, label: synth.label, kind: 'branch', contentMd: synth.contentMd },
        'web_agent',
        'derive_variant',
      )
      return c.json({ mode: 'cloud' as const, dryRun: false, label: variant.label, contentMd: variant.contentMd, variant })
    }
    return c.json({
      mode: isCloud ? ('cloud' as const) : ('local' as const),
      dryRun: body.dryRun,
      label: synth.label,
      contentMd: synth.contentMd,
    })
  })

  // 双模免登录按 JD 定制（select / generate / gap），支持云端落库与本地 snapshot 返回本地草稿载荷
  app.post('/ai/master/jd-tailor', async c => {
    const body = MasterJdTailorSchema.parse(await c.req.json())
    if (body.mode === 'generate') {
      const tpl = (body.templateId || '').replace(/^cv-/, '')
      if (!isValidTemplateId(tpl)) {
        return problem(c, 400, 'validation_error', '请选择一套有效的正式简历模板（不可使用极简无模板生成投递简历）')
      }
    }

    const g = await guardAiOptional(c, 'jd_tailor', 12)
    if (!g.ok) return g.res

    const isCloud = !g.isGuest && Boolean(body.masterId && !body.masterId.startsWith('local_'))
    let poolItems: PoolItemForTailor[] = []
    let masterName = body.snapshot?.name || '我的大简历'
    let headerMd = body.snapshot?.headerMd || ''
    let defaultPaperOptsJson = body.snapshot?.defaultPaperOptsJson || '{}'

    if (isCloud) {
      const bundle = await getMasterFullBundle(dbOf(c), c.env.DB, g.userId, body.masterId!)
      if (!bundle?.master) {
        await refundAiOptional(c, g)
        return notFound(c, '大简历母库不存在')
      }
      poolItems = bundleToPool(bundle)
      masterName = bundle.master.name
      headerMd = bundle.master.headerMd || ''
      defaultPaperOptsJson = bundle.master.defaultPaperOptsJson || '{}'
    } else if (body.snapshot) {
      poolItems = body.snapshot.items.map(it => ({
        id: it.id,
        section: it.section,
        title: it.title,
        period: it.period,
        unified: it.unified,
        variants: it.variants,
      }))
    }

    const callOpts = {
      model: g.isGuest ? undefined : body.model,
      userId: g.isGuest ? 'guest' : g.userId,
      override: g.byok,
      waitUntil: (p: Promise<unknown>) => safeWaitUntil(c, p),
    }

    if (body.mode === 'gap') {
      const res = await synthesizeJdGapFromPool(c.env, { items: poolItems, jd: body.jd }, callOpts)
      if (!res.ok) {
        await refundAiOptional(c, g)
        return llmFailureResponse(c, res)
      }
      return c.json({ mode: isCloud ? ('cloud' as const) : ('local' as const), report: res.report })
    }

    if (body.mode === 'select') {
      const res = await synthesizeJdSelectionFromPool(
        c.env,
        { items: poolItems, jd: body.jd, targetPages: body.targetPages, includeUnified: body.includeUnified },
        callOpts,
      )
      if (!res.ok) {
        await refundAiOptional(c, g)
        return llmFailureResponse(c, res)
      }
      return c.json({ mode: isCloud ? ('cloud' as const) : ('local' as const), selections: res.selections })
    }

    // mode === 'generate'
    if (isCloud) {
      const out = await generateResumeFromCloudMaster(
        c,
        dbOf(c),
        g.userId,
        {
          masterId: body.masterId!,
          jd: body.jd,
          templateId: body.templateId!,
          title: body.title,
          targetPages: body.targetPages ?? null,
          includeUnified: body.includeUnified,
          model: body.model,
          override: g.byok,
          checkQuota: true,
        },
        'web_agent',
      )
      if (!out.ok) {
        await refundAiOptional(c, g)
        return problem(c, out.status, out.code, out.error)
      }
      return c.json({ mode: 'cloud' as const, resume: out }, 201)
    }

    const synth = await synthesizeJdTailoredResumeFromPool(
      c.env,
      {
        masterName,
        headerMd,
        defaultPaperOptsJson,
        items: poolItems,
        jd: body.jd,
        templateId: body.templateId!,
        title: body.title,
        targetPages: body.targetPages ?? null,
        includeUnified: body.includeUnified,
      },
      callOpts,
    )
    if (!synth.ok) {
      await refundAiOptional(c, g)
      return llmFailureResponse(c, synth)
    }
    return c.json({ mode: 'local' as const, localResumeDraft: synth.draft })
  })

  app.post('/agent/chat', async c => {
    const body = AgentChatSchema.parse(await c.req.json())
    const g = await guardAiOptional(c, 'agent_chat', 20)
    if (!g.ok) return g.res
    return runResumeAgentStream(c, g, body, {
      onRefund: () => refundAiOptional(c, g),
    })
  })

  app.post('/agent/master-chat', async c => {
    const body = MasterAgentChatSchema.parse(await c.req.json())
    const g = await guardAiOptional(c, 'master_agent_chat', 20)
    if (!g.ok) return g.res
    return runMasterAgentStream(c, g, body, {
      onRefund: () => refundAiOptional(c, g),
    })
  })

  app.post('/ai', async c => {
    const { action, text, jd, model, locale, regionCode } = AiRequestSchema.parse(await c.req.json())
    const safeText = text.slice(0, 24_000)
    const safeJd = (jd ?? '').slice(0, 4_000)
    const regionHeader = locale ? `${buildRegionNormDirective(locale, regionCode)}\nPreserve the language of the input resume unless translating.\n\n` : ''
    const inlineRules = `严格遵守以下格式要求：
1. 只返回改写后的要点列表（每条以 "- " 开头，可用 **加粗** 突出核心指标）或单行精炼文本，不要输出任何解释或代码块标记；
2. 严禁输出 ## / ### 章节标题，严禁输出 ::: 布局指令，严禁篡改公司名称、学校、岗位、时间或图片链接；
3. 严禁编造虚假数据，若缺少具体数字可保留原事实或用 \`[约 X%]\` 提示。`

    const prompts: Record<typeof action, string> = {
      perf: `你是顶级简历写手。请润色下面这份 CVMD 1.0 简历，使其更专业、强结果导向，严格保持全部布局结构与图片链接不动。\n${CVMD_SPEC_BRIEF}\n只返回润色后的完整 CVMD 1.0 文本：\n${safeText}`,
      polish_block: `你是资深全行业简历润色顾问。请优化下面单段经历/模块的要点表达，使其更精炼、专业且突出成果。\n${inlineRules}${safeJd ? `\n当前上下文/要求：${safeJd}` : ''}\n待润色内容：\n${safeText}`,
      expand_star: `你是资深简历面试官。请用 STAR 法则（情境/任务/行动/结果）扩写优化下面这条/这段经历，使其逻辑更紧凑、行动动词更有力、成果更突出。\n${inlineRules}${safeJd ? `\n上下文：${safeJd}` : ''}\n原文：\n${safeText}`,
      quantify: `你是顶级招聘专家。请改写下面这条/这段经历，突出业务规模、性能、效率、转化或成本等可衡量结果（若原文未给出具体数字，可用 \`[约 X%]\` / \`[X 万+]\` 等显眼占位提醒用户填入，严禁编造虚假绝对数字）。\n${inlineRules}${safeJd ? `\n上下文：${safeJd}` : ''}\n原文：\n${safeText}`,
      shorten: `你是简历控页编辑。请把下面这段表达压缩精炼 30%~50%，保留全部核心技术栈、动作与关键数字，去掉废话与重复修饰。\n${inlineRules}${safeJd ? `\n上下文：${safeJd}` : ''}\n原文：\n${safeText}`,
      translate_inline: `你是专业双语简历译者。请把下面这一行/这一段简历经历翻译为地道专业的${safeJd || '英文'}简历表达（动作动词开头、保持原有数字与 **加粗** 强调，严禁添加解释或多余标题）。\n${inlineRules}\n原文：\n${safeText}`,
      custom_inline: `你是精准简历改写助手。请严格按用户指令改写下面这一段/这一行简历内容。\n${inlineRules}\n修改指令：${safeJd || '使表达更专业清晰'}\n原文：\n${safeText}`,
      tailor_jd_block: `你是岗位匹配专家。请结合目标岗位 JD，优化下面这段经历的表达方式，自然融入候选人真实具备的匹配关键词，严禁凭空捏造候选人未做过的技术或经历。\n${inlineRules}\n目标岗位 JD 与上下文：${safeJd || '突出核心竞争力'}\n原文：\n${safeText}`,
      draft_from_notes: `你是顶级全行业简历顾问。用户用口语或碎念随手写了一段经历草稿，请把它直接转化为专业、高转化、结构化的单段简历经历。\n严格遵守以下规则：\n1. 只输出严格 JSON（不要 Markdown 代码块、不要多余解释）：{"cols":["机构/公司/学校/项目名","岗位/角色/专业","起止时间"],"badges":["可选1-3个简短标签如核心栈/985/一作，没有就空数组"],"summary":"可选一句简短背景或负责模块，不需要则留空字符串","bullets":["- **加粗关键动作或结果**：完整专业要点1","- **加粗关键动作或结果**：完整专业要点2"]}\n2. cols 按信息自然拆成 2~4 列（若草稿里没写公司/时间，对应列留空字符串 "" 即可，绝不编造虚假公司名或日期）；\n3. bullets 生成 3~4 条强动作动词开头、符合 STAR/XYZ 逻辑的专业要点，每条用 **加粗** 标出核心指标或技术/方法；\n4. 严禁捏造虚假具体数字！如果口语草稿里缺少具体指标，请保留原事实并在合理位置用 \`[约 X%]\` / \`[约 X 人]\` 显性占位符提示用户补充。\n${safeJd ? `场景与上下文要求：\n${safeJd}\n` : ''}用户口语/简写草稿：\n${safeText}`,
      restructure_cvmd: `你是专业简历排版整理专家。下面是一份从 PDF/DOCX 导入后格式凌乱的简历文本，请在不丢失、不捏造任何事实信息的前提下，重新整理为干净规范的 CVMD 1.0 简历：\n${CVMD_SPEC_BRIEF}\n要求：\n1. 顶部用 \`::: header\` ... \`:::\` 组织姓名与联系方式（带 :phone: / :email: / :github: 等图标）；\n2. 每段教育/工作/实习/项目头部用单行多栏 \`{46L 30C 24R} **机构** || 职位/专业 || 时间\`；\n3. 正文要点用 \`- \` 列表并 \`**加粗**\` 核心数字；\n4. 只返回整理后的完整 CVMD 1.0 全文，不要输出多余说明。\n待整理文本：\n${safeText}`,
      gen: `你是顶级简历写手。根据下面信息生成规范的 CVMD 1.0 简历片段：\n${CVMD_SPEC_BRIEF}\n信息：\n${safeText}${safeJd ? `\n目标岗位：${safeJd}` : ''}`,
      proof: `你是资深校对编辑。校对下面这份 CVMD 1.0 简历中的错别字、标点、语病与中英文空格规范，严格保留全部 ::: 指令、|| 多栏、:icon: 与图片链接原样不动，只返回修正后的完整文本：\n${safeText}`,
      score: `你是简历评估专家。给下面这份简历打分并输出结构化诊断：
总分：X/100
分项：内容完整度 X/30、岗位匹配 X/25、表达质量 X/25、格式规范 X/20
Top3 问题（各一行，指出具体位置与改法）：
${safeJd ? `目标岗位 JD：${safeJd}\n` : ''}简历文本：
${safeText}`,
      translate: `你是专业双语简历译者。把下面这份 CVMD 1.0 简历翻译成地道专业的${safeJd || '英文'}简历，严格保留全部 ::: 布局指令、|| 分栏修饰、:icon: 短码与 /i/ 图片链接，只返回译文全文：\n${safeText}`,
      fill: `你是中文简历专家。检查下面这份简历缺了哪些常见必备小节（个人总结、专业技能、荣誉奖项、项目经历等），只为缺失的小节生成规范 CVMD 1.0 内容（## 小节标题 + - 要点），已有的小节不要重复生成。如果都不缺，返回"无需补充"。简历文本：\n${safeText}`,
      edit: `你是精准简历改写助手。按「修改指令」改写下面这份 CVMD 1.0 简历，严格保留全部未涉及的 ::: 布局指令、|| 分栏、:icon: 与图片链接，只返回完整 CVMD 1.0 全文：\n${CVMD_SPEC_BRIEF}\n修改指令：${safeJd || '整体优化'}\n简历文本：\n${safeText}`,
      fix: `你是简历修改专家。根据「评分意见」逐项修复下面这份 CVMD 1.0 简历，严格保留全部 ::: 布局指令、|| 分栏、:icon: 与图片链接，只返回修复后的完整 CVMD 1.0 全文：\n${CVMD_SPEC_BRIEF}\n评分意见：${safeJd || '整体提升'}\n简历文本：\n${safeText}`,
      condense: `你是顶级简历控页编辑。下面这份 CVMD 1.0 简历超出目标页数，请在不丢失核心技术栈、量化指标与关键项目结果的前提下精炼措辞并合并冗余要点（重点压缩占用高度最高的小节），严格保留全部 ## 小节标题、::: 布局指令、|| 分栏与图片链接原样不动，只返回精简后的完整 CVMD 1.0 全文：\n控页诊断：${safeJd || '目标 1 页 A4'}\n简历文本：\n${safeText}`,
    }

    const prompt = `${regionHeader}${prompts[action]}`
    const g = await guardAiOptional(c, 'ai', 20)
    if (!g.ok) return g.res
    const llm = await callLlm(c.env, {
      messages: [{ role: 'user', content: prompt }],
      model,
      temperature: 0.3,
      tag: `ai:${action}`,
      userId: g.isGuest ? 'guest' : g.userId,
      override: g.byok,
      waitUntil: p => safeWaitUntil(c, p),
    })
    if (!llm.ok) {
      await refundAiOptional(c, g)
      return llmFailureResponse(c, llm)
    }

    let outText = llm.text
    if (action === 'draft_from_notes') {
      const parsed = extractJsonObject<{
        cols?: unknown[]
        badges?: unknown[]
        summary?: unknown
        bullets?: unknown[]
      }>(llm.text)
      if (!parsed || !Array.isArray(parsed.bullets) || !parsed.bullets.length) {
        await refundAiOptional(c, g)
        return problem(c, 502, 'llm_upstream_error', 'AI 未生成有效经历结构，本次额度已自动退还，请重试')
      }
      const cleanCols = Array.isArray(parsed.cols)
        ? parsed.cols.slice(0, 6).map(x => String(x ?? '').trim())
        : []
      const cleanBadges = Array.isArray(parsed.badges)
        ? parsed.badges
            .slice(0, 6)
            .map(x => String(x ?? '').trim())
            .filter(Boolean)
        : []
      const cleanSummary = typeof parsed.summary === 'string' ? parsed.summary.trim() : ''
      const cleanBullets = parsed.bullets
        .slice(0, 8)
        .map(x => String(x ?? '').replace(/^\s*[-*•]\s*/, '').trim())
        .filter(Boolean)
      if (!cleanBullets.length) {
        await refundAiOptional(c, g)
        return problem(c, 502, 'llm_upstream_error', 'AI 未返回有效经历要点，本次额度已自动退还，请重试')
      }
      outText = JSON.stringify({
        cols: cleanCols,
        badges: cleanBadges,
        summary: cleanSummary,
        bullets: cleanBullets,
      })
    } else if (INLINE_BLOCK_ACTIONS.has(action)) {
      outText = sanitizeInlineBlockReply(llm.text)
    } else if (FULL_CVMD_ACTIONS.has(action)) {
      outText = migrateLegacyCodeCvMd(stripOuterFence(llm.text))
    }

    if (INLINE_BLOCK_ACTIONS.has(action) && !outText) {
      await refundAiOptional(c, g)
      return problem(c, 502, 'llm_upstream_error', 'AI 未返回可用润色结果，本次额度已自动退还，请重试')
    }
    return c.json({
      text: outText,
      model: llm.model,
      isGuest: g.isGuest,
      creditsRemaining: g.isGuest ? null : g.creditsRemaining,
      ...(g.isGuest ? { guestRemaining: g.guestRemaining } : {}),
    })
  })
}
