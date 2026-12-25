// AI 建库访谈、按 JD 智能选取/原子成稿/批量海投/差距分析、原生流式 Agent 与 CVMD 1.0 就地改稿（100% Zod + RFC 9457 + execBatch）
import { Hono } from 'hono'
import { composeResumeMd } from '../../../shared/compose'
import { migrateLegacyCodeCvMd } from '../../../shared/cvmdMigrate'
import { CVMD_SPEC_BRIEF } from '../../../shared/cvmdPrompt'
import {
  AgentChatSchema,
  AiRequestSchema,
  JdBatchSchema,
  JdGapSchema,
  JdGenerateSchema,
  JdSelectSchema,
  MasterChatSchema,
} from '../../../shared/schemas'
import { resolveEffectiveEntitlements } from '../../_auth'
import { callLlm, extractJsonObject } from '../../_llm'
import { enforceResumeQuota, refundAiCredit } from '../../_quota'
import * as s from '../../schema'
import { runResumeAgentStream } from '../_agent'
import {
  dbOf,
  execBatch,
  guardAi,
  guardAiOptional,
  isValidTemplateId,
  loadMasterBundle,
  notFound,
  now,
  ownMaster,
  refundAiOptional,
  safeWaitUntil,
  uid,
  type ApiContext,
  type ApiEnv,
} from '../_ctx'
import { logJson, problem } from '../_errors'

const CHAT_SYS = `你是 cvkit 简历建库访谈官。目标：通过对话收集用户的教育背景、实习/工作经历、项目、奖项、技能，建大简历条目库。
规则：
1. 每轮只问一个问题，简短友好；基于已答信息追问关键细节（时间/职责/成果数据/技术栈）；3-6 轮内完成。
2. 信息足够（教育+至少2段经历+技能）时输出：先一行 "DONE"，再输出 JSON：
{"items":[{"section":"education|internship|project|award|skill|selfeval","title":"条目标题","variants":[{"label":"版本名","contentMd":"- 要点（markdown，加粗 ** 强调）"}]}]}
3. 同一经历若可区分侧重（偏前端/偏后端/偏算法/偏管理），给 2 个 variant，label 写明侧重。
4. 信息不足时只输出下一个问题，不要输出 DONE。`

interface LlmPick {
  itemId: string
  variantId?: string
  section?: string
  contentMd?: string
  reason?: string
}

class GenError extends Error {
  constructor(
    message: string,
    readonly kind: 'quota' | 'empty' | 'llm',
    readonly status: 400 | 403 | 502 | 503 | 504 = 502,
  ) {
    super(message)
  }
}

async function genResume(
  c: ApiContext,
  masterId: string,
  jd: string,
  templateId: string,
  title: string | undefined,
  targetPages: number | null,
  preloaded?: { bundle: Awaited<ReturnType<typeof loadMasterBundle>>; checkQuota: boolean },
): Promise<{ id: string; title: string; count: number }> {
  if (preloaded?.checkQuota !== false) {
    const ent = await resolveEffectiveEntitlements(c.env, c.get('principal'))
    const q = await enforceResumeQuota(c.env.DB, c.get('userId'), ent.tier)
    if (!q.ok) throw new GenError('云端简历份数已达上限，升级会员可建更多', 'quota', 403)
  }
  const bundle = preloaded?.bundle ?? (await loadMasterBundle(dbOf(c), masterId))
  const { items, variantsByItem } = bundle
  if (!items.length) throw new GenError('大简历为空，先用 AI 建库或导入简历', 'empty', 400)

  const vMap = new Map<string, typeof s.itemVariant.$inferSelect>()
  for (const vs of Object.values(variantsByItem)) {
    for (const v of vs) vMap.set(v.id, v)
  }
  const pool = items.map(it => ({
    itemId: it.id,
    section: it.section,
    title: it.title,
    variants: (variantsByItem[it.id] ?? []).map(v => ({
      variantId: v.id,
      label: v.label,
      contentMd: v.contentMd.slice(0, 500),
    })),
  }))

  const pageConstraint =
    typeof targetPages === 'number' && targetPages >= 1
      ? targetPages === 1
        ? '目标篇幅严格控制在 1 页 A4：精选 4-6 条最相关经历，每段正文精炼至 2-4 条要点，严禁啰嗦超页。'
        : `目标篇幅为 ${targetPages} 页 A4：精选约 ${Math.min(10, targetPages * 5)} 条高相关经历，合理展开量化细节以充实 ${targetPages} 页版面。`
      : '典型 4-8 条，最多 9 条。'

  const prompt = `你是顶级简历写手。下面候选人的「大简历条目池」（每条含多版本写法）和目标「岗位 JD」。
请完成：1) 选最合适的条目与版本（覆盖池中存在的每一种 section，按简历顺序）；2) ${pageConstraint} 3) 把每段内容按 JD 改写成最终简历文本（突出 JD 关键词、量化成果、删无关）；4) 起简历标题。
输出严格 JSON：{"title":"...","selections":[{"itemId":"...","variantId":"...","section":"...","contentMd":"改写后的 markdown（列表用 -，加粗 **）","reason":"一句"}]}。itemId/variantId 只能取自给定 id；contentMd 是给模板的正文，不要再写 ## 小节标题。
JD：${jd.slice(0, 2000)}
条目池：${JSON.stringify(pool).slice(0, 14000)}`

  const llm = await callLlm(c.env, {
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.3,
    tag: 'jdgen',
    userId: c.get('userId'),
    waitUntil: p => safeWaitUntil(c, p),
  })
  if (!llm.ok) {
    const st: 502 | 503 | 504 = llm.status === 504 ? 504 : llm.status === 503 ? 503 : 502
    throw new GenError(llm.error, 'llm', st)
  }

  const j = extractJsonObject<{ title?: string; selections?: LlmPick[] }>(llm.text)
  if (!j) throw new GenError('AI JSON 解析失败', 'llm', 502)

  const byItem = new Map(items.map(x => [x.id, x]))
  const firstVar = new Map<string, { variantId: string }>()
  for (const p of pool) if (p.variants.length) firstVar.set(p.itemId, p.variants[0])

  const rawPicks = (j.selections || [])
    .map(p => {
      if (p.variantId && vMap.get(p.variantId)?.itemId === p.itemId) return { ...p, variantId: p.variantId }
      if (byItem.has(p.itemId)) {
        const v = firstVar.get(p.itemId)
        return v ? { ...p, variantId: v.variantId } : null
      }
      return null
    })
    .filter((x): x is LlmPick & { variantId: string } => Boolean(x))

  const seenItemIds = new Set<string>()
  const picks = rawPicks.filter(p => {
    if (seenItemIds.has(p.itemId)) return false
    seenItemIds.add(p.itemId)
    return true
  })
  if (!picks.length) throw new GenError('AI 未产出有效选取', 'llm', 502)

  const rid = uid()
  const ts = now()
  const resumeTitle = (title || j.title || `定制简历-${jd.slice(0, 12)}`).slice(0, 120)
  const composeItems = picks.map((p, i) => {
    const it = byItem.get(p.itemId)!
    const v = vMap.get(p.variantId)
    return { section: p.section || it.section, title: it.title, contentMd: p.contentMd || v?.contentMd || '', ord: i }
  })
  const contentMd = composeResumeMd({ title: resumeTitle, items: composeItems })

  // 原子批量写入简历主表与勾选明细，消除半写入孤儿行
  const stmts: D1PreparedStatement[] = [
    c.env.DB.prepare(
      'INSERT INTO resume (id, user_id, master_id, template_id, title, target_jd, content_md, target_pages, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?)',
    ).bind(rid, c.get('userId'), masterId, templateId, resumeTitle, jd.slice(0, 6_000), contentMd, targetPages ?? null, ts, ts),
    ...picks.map((p, i) =>
      c.env.DB.prepare(
        'INSERT INTO resume_selection (resume_id, item_id, variant_id, ord, overrides_json) VALUES (?,?,?,?,?)',
      ).bind(rid, p.itemId, p.variantId, i, '{}'),
    ),
  ]
  await execBatch(c.env.DB, stmts)
  return { id: rid, title: resumeTitle, count: picks.length }
}

function llmFailureResponse(c: ApiContext, llm: { error: string; status: number; code?: string }) {
  const st = llm.status === 504 ? 504 : llm.status === 503 ? 503 : 502
  const code = llm.code === 'llm_not_configured' ? 'llm_not_configured' : st === 504 ? 'timeout' : 'llm_upstream_error'
  return problem(c, st, code, llm.error)
}

export function registerAiRoutes(app: Hono<ApiEnv>) {
  app.post('/master/chat', async c => {
    const { messages } = MasterChatSchema.parse(await c.req.json())
    const g = await guardAi(c, 'chat', 15)
    if (!g.ok) return g.res
    const llm = await callLlm(c.env, {
      messages: [
        { role: 'system', content: CHAT_SYS },
        ...messages.slice(-20).map(m => ({ role: m.role, content: m.content.slice(0, 3000) })),
      ],
      temperature: 0.4,
      tag: 'chat',
      userId: c.get('userId'),
      waitUntil: p => safeWaitUntil(c, p),
    })
    if (!llm.ok) {
      await refundAiCredit(c.env.DB, c.get('userId'), g.tier)
      return llmFailureResponse(c, llm)
    }
    let items: unknown[] | null = null
    if (/\bDONE\b/i.test(llm.text) || /"items"\s*:\s*\[/.test(llm.text)) {
      const parsed = extractJsonObject<{ items?: unknown[] }>(llm.text)
      if (Array.isArray(parsed?.items)) items = parsed.items
    }
    const reply = llm.text.split('DONE')[0].trim() || (items ? '已整理完成，可一键入库。' : llm.text)
    return c.json({ reply, items })
  })

  app.post('/jd/select', async c => {
    const { masterId, jd, targetPages } = JdSelectSchema.parse(await c.req.json())
    if (!(await ownMaster(c, masterId))) return notFound(c, '大简历母库不存在')
    const { items, variantsByItem } = await loadMasterBundle(dbOf(c), masterId)
    if (!items.length) return problem(c, 400, 'validation_error', '大简历为空，先建条目')
    const g = await guardAi(c, 'jdselect', 10)
    if (!g.ok) return g.res

    const pool = items.map(it => ({
      itemId: it.id,
      section: it.section,
      title: it.title,
      variants: (variantsByItem[it.id] ?? []).map(v => ({
        variantId: v.id,
        label: v.label,
        preview: v.contentMd.slice(0, 200),
      })),
    }))
    const pageHint =
      typeof targetPages === 'number' && targetPages >= 1
        ? `目标篇幅为 ${targetPages} 页 A4：${targetPages === 1 ? '严格精选 4-6 条最相关经历与精简版本，确保一页装下' : `精选约 ${Math.min(10, targetPages * 5)} 条高相关条目，充分利用 ${targetPages} 页篇幅`}。`
        : '典型 4-8 条。'
    const prompt = `你是求职简历顾问。下面是一个候选人的大简历条目池（每条含多个版本写法）和目标岗位 JD。
请为该岗位挑选最合适的条目与版本。要求：覆盖池中存在的每一种 section（education/internship/project/award/skill/selfeval 有几类就至少各选一条），${pageHint}输出严格 JSON：{"selections":[{"itemId":"...","variantId":"...","reason":"一句话理由"}]}，按简历出现顺序排列，只从给出的 id 中选，最多 10 条。
JD：${jd.slice(0, 2000)}
条目池：${JSON.stringify(pool).slice(0, 14000)}`
    const llm = await callLlm(c.env, {
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.2,
      tag: 'jdselect',
      userId: c.get('userId'),
      waitUntil: p => safeWaitUntil(c, p),
    })
    if (!llm.ok) {
      await refundAiCredit(c.env.DB, c.get('userId'), g.tier)
      return llmFailureResponse(c, llm)
    }
    const parsed = extractJsonObject<{ selections?: LlmPick[] }>(llm.text)
    if (!parsed || !Array.isArray(parsed.selections)) {
      await refundAiCredit(c.env.DB, c.get('userId'), g.tier)
      return problem(c, 502, 'llm_upstream_error', 'AI JSON 解析失败，请重试')
    }
    const vIds = new Map(pool.flatMap(p => p.variants.map(v => [v.variantId, p.itemId] as const)))
    const selections = parsed.selections
      .filter((p): p is LlmPick & { variantId: string } => Boolean(p.variantId) && vIds.get(p.variantId!) === p.itemId)
      .map((p, i) => ({ itemId: p.itemId, variantId: p.variantId, ord: i, reason: String(p.reason || '') }))
    return c.json({ selections })
  })

  app.post('/jd/generate', async c => {
    const { masterId, jd, templateId, title, targetPages } = JdGenerateSchema.parse(await c.req.json())
    if (!isValidTemplateId(templateId)) return problem(c, 400, 'validation_error', 'templateId 不在有效模板列表中')
    if (!(await ownMaster(c, masterId))) return notFound(c, '大简历母库不存在')
    const ent = await resolveEffectiveEntitlements(c.env, c.get('principal'))
    const q = await enforceResumeQuota(c.env.DB, c.get('userId'), ent.tier)
    if (!q.ok) return problem(c, 403, 'quota_exceeded', '云端简历份数已达上限，升级会员可建更多')
    const bundle = await loadMasterBundle(dbOf(c), masterId)
    if (!bundle.items.length) return problem(c, 400, 'validation_error', '大简历为空，先用 AI 建库或导入简历')
    const g = await guardAi(c, 'gen', 5)
    if (!g.ok) return g.res
    try {
      return c.json(await genResume(c, masterId, jd, templateId, title, targetPages ?? null, { bundle, checkQuota: false }), 201)
    } catch (e: unknown) {
      await refundAiCredit(c.env.DB, c.get('userId'), g.tier)
      if (e instanceof GenError) {
        const code = e.kind === 'quota' ? 'quota_exceeded' : e.kind === 'empty' ? 'validation_error' : e.status === 504 ? 'timeout' : 'llm_upstream_error'
        return problem(c, e.status, code, e.message)
      }
      logJson('error', 'jd_generate_failed', { requestId: c.get('requestId'), err: String(e).slice(0, 200) })
      return problem(c, 502, 'llm_upstream_error', 'AI 成稿失败，请稍后重试')
    }
  })

  app.post('/jd/batch', async c => {
    const { masterId, templateId, jds, targetPages } = JdBatchSchema.parse(await c.req.json())
    if (!isValidTemplateId(templateId)) return problem(c, 400, 'validation_error', 'templateId 不在有效模板列表中')
    if (!(await ownMaster(c, masterId))) return notFound(c, '大简历母库不存在')
    const ent = await resolveEffectiveEntitlements(c.env, c.get('principal'))
    const q = await enforceResumeQuota(c.env.DB, c.get('userId'), ent.tier)
    if (!q.ok) return problem(c, 403, 'quota_exceeded', '云端简历份数已达上限，升级会员可建更多')
    const bundle = await loadMasterBundle(dbOf(c), masterId)
    if (!bundle.items.length) return problem(c, 400, 'validation_error', '大简历为空，先用 AI 建库或导入简历')
    const g = await guardAi(c, 'gen', 5)
    if (!g.ok) return g.res

    const results: Array<
      | { jd: string; ok: true; id: string; title: string; count: number }
      | { jd: string; ok: false; error: string }
    > = []
    for (const jd of jds) {
      try {
        results.push({ jd: jd.slice(0, 40), ok: true, ...(await genResume(c, masterId, jd, templateId, undefined, targetPages ?? null, { bundle, checkQuota: true })) })
      } catch (e: unknown) {
        const msg = e instanceof GenError ? (e.kind === 'quota' ? '份数达上限' : e.message) : '生成失败'
        results.push({ jd: jd.slice(0, 40), ok: false, error: msg })
      }
    }
    if (results.length && results.every(r => !r.ok)) {
      await refundAiCredit(c.env.DB, c.get('userId'), g.tier)
    }
    return c.json({ results })
  })

  app.post('/jd/gap', async c => {
    const { masterId, jd } = JdGapSchema.parse(await c.req.json())
    if (!(await ownMaster(c, masterId))) return notFound(c, '大简历母库不存在')
    const g = await guardAi(c, 'jdgap', 10)
    if (!g.ok) return g.res
    const { items, variantsByItem } = await loadMasterBundle(dbOf(c), masterId)
    const pool = items.map(it => ({
      section: it.section,
      title: it.title,
      previews: (variantsByItem[it.id] ?? []).map(v => v.contentMd.slice(0, 120)),
    }))
    const prompt = `你是求职顾问。对照候选人「大简历素材库」和目标「岗位 JD」，输出差距分析报告，markdown 格式：
## 匹配现状
- 已覆盖的 JD 要点（最多5条，各一行）
## 关键缺口
- JD 要求但素材库没有的（每条注明：缺口 + 建议补法）
## 改写建议
- 现有素材如何向该 JD 靠拢表达（最多3条）
大简历素材库：${JSON.stringify(pool).slice(0, 10000) || '（空）'}
岗位 JD：${jd.slice(0, 2000)}`
    const llm = await callLlm(c.env, {
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.3,
      tag: 'jdgap',
      userId: c.get('userId'),
      waitUntil: p => safeWaitUntil(c, p),
    })
    if (!llm.ok) {
      await refundAiCredit(c.env.DB, c.get('userId'), g.tier)
      return llmFailureResponse(c, llm)
    }
    return c.json({ report: llm.text })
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
  app.post('/agent/chat', async c => {
    const body = AgentChatSchema.parse(await c.req.json())
    const g = await guardAiOptional(c, 'agent_chat', 20)
    if (!g.ok) return g.res
    return runResumeAgentStream(c, g, body, {
      onRefund: () => refundAiOptional(c, g),
    })
  })

  app.post('/ai', async c => {
    const { action, text, jd, model } = AiRequestSchema.parse(await c.req.json())
    const safeText = text.slice(0, 24_000)
    const safeJd = (jd ?? '').slice(0, 4_000)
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

    const prompt = prompts[action]
    const g = await guardAiOptional(c, 'ai', 20)
    if (!g.ok) return g.res
    const llm = await callLlm(c.env, {
      messages: [{ role: 'user', content: prompt }],
      model,
      temperature: 0.3,
      tag: `ai:${action}`,
      userId: g.isGuest ? 'guest' : g.userId,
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
