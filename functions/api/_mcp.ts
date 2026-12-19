// MCP endpoint：/api/mcp —— AI Agent 操作简历系统的唯一入口（零 any + isError 契约 + 共享 _ctx）
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js'
import { z } from 'zod'
import { eq, and, asc, inArray } from 'drizzle-orm'
import { resolveEffectiveEntitlements, resolvePrincipal } from '../_auth'
import { enforceResumeQuota, isPaidTier } from '../_quota'
import { sanitizePhotoDataUrl } from '../_paper'
import * as s from '../schema'
import { composeResumeMd, SECTION_TITLE, skinHref } from '../../shared/compose'
import { SectionEnum } from '../../shared/schemas'
import type { PaperOptions } from '../../web/src/features/resume/renderContract'
import { renderResume, type RenderOutput } from './_export'
import {
  chunkIds,
  getDb,
  isValidTemplateId,
  loadMasterBundle,
  now,
  ownItemBy,
  ownMasterBy,
  ownResumeBy,
  ownVariantBy,
  parsePaperOptsJson,
  safeWaitUntil,
  uid,
  validateOwnedSelections,
  type ApiContext,
} from './_ctx'
import { problem } from './_errors'

const text = (t: string) => ({ content: [{ type: 'text' as const, text: t }] })
const toolErr = (code: string, detail: string) => ({
  isError: true as const,
  content: [{ type: 'text' as const, text: JSON.stringify({ code, detail }) }],
})

export default function mcpRoute() {
  return async (c: ApiContext) => {
    const principal = await resolvePrincipal(c.req.raw, c.env, {
      allowMcpToken: true,
      waitUntil: p => safeWaitUntil(c, p),
    })
    if (!principal) {
      return problem(c, 401, 'unauthorized', '需要有效的 Z Account JWT 或个人 MCP 令牌（cvk_*）')
    }
    const userId = principal.userId
    c.set('principal', principal)
    c.set('userId', userId)
    const db = getDb(c.env.DB)

    const ownM = (id: string) => ownMasterBy(db, userId, id)
    const ownI = (id: string) => ownItemBy(db, userId, id)
    const ownV = (id: string) => ownVariantBy(db, userId, id)
    const ownR = (id: string) => ownResumeBy(db, userId, id)

    const server = new McpServer({ name: 'cvkit', version: '2.1.0' })

    server.tool('master_list', '列出当前用户的大简历库', {}, async () =>
      text(JSON.stringify(await db.select().from(s.masterResume).where(eq(s.masterResume.userId, userId)))),
    )

    server.tool('master_get', '读取某大简历的全部条目与多版本写法', { masterId: z.string() }, async ({ masterId }) => {
      if (!(await ownM(masterId))) return toolErr('not_found', '大简历母库不存在')
      const { items, variantsByItem } = await loadMasterBundle(db, masterId)
      const out = items.map(it => ({ ...it, variants: variantsByItem[it.id] ?? [] }))
      return text(JSON.stringify({ masterId, sections: SECTION_TITLE, items: out }))
    })

    server.tool(
      'item_upsert',
      '新增或更新大简历条目及其一个写法版本',
      {
        masterId: z.string(),
        itemId: z.string().optional(),
        section: SectionEnum,
        title: z.string(),
        sort: z.number().optional(),
        variantLabel: z.string().default('默认'),
        contentMd: z.string(),
      },
      async p => {
        if (!(await ownM(p.masterId))) return toolErr('not_found', '大简历母库不存在')
        let iid = p.itemId
        if (!iid) {
          iid = uid()
          await db.insert(s.resumeItem).values({
            id: iid,
            masterId: p.masterId,
            section: p.section,
            title: p.title,
            sort: p.sort ?? 0,
            metaJson: '{}',
            createdAt: now(),
            updatedAt: now(),
          })
        } else {
          if (!(await ownI(iid))) return toolErr('not_found', '条目不存在')
          await db
            .update(s.resumeItem)
            .set({ section: p.section, title: p.title, updatedAt: now() })
            .where(eq(s.resumeItem.id, iid))
        }
        const vid = uid()
        await db.insert(s.itemVariant).values({
          id: vid,
          itemId: iid,
          label: p.variantLabel,
          contentMd: p.contentMd,
          createdAt: now(),
        })
        return text(JSON.stringify({ itemId: iid, variantId: vid }))
      },
    )

    server.tool(
      'variant_update',
      '修改已有写法版本内容',
      { variantId: z.string(), label: z.string().optional(), contentMd: z.string() },
      async ({ variantId, label, contentMd }) => {
        if (!(await ownV(variantId))) return toolErr('not_found', '条目版本不存在')
        await db
          .update(s.itemVariant)
          .set({ ...(label ? { label } : {}), contentMd })
          .where(eq(s.itemVariant.id, variantId))
        return text(JSON.stringify({ ok: true }))
      },
    )

    server.tool(
      'master_import_structured',
      '把从旧简历或对话整理的整份经历一次性导入大简历（支持每条多个岗位版本）',
      {
        name: z.string().default('我的大简历'),
        items: z.array(
          z.object({
            section: SectionEnum,
            title: z.string(),
            sort: z.number().optional(),
            variants: z.array(z.object({ label: z.string(), contentMd: z.string() })).min(1),
          }),
        ),
      },
      async ({ name, items }) => {
        const ts = now()
        const master = { id: uid(), userId, name, createdAt: ts, updatedAt: ts }
        await db.insert(s.masterResume).values(master)
        let count = 0
        for (const [i, it] of items.entries()) {
          const iid = uid()
          await db.insert(s.resumeItem).values({
            id: iid,
            masterId: master.id,
            section: it.section,
            title: it.title,
            sort: it.sort ?? i,
            metaJson: '{}',
            createdAt: ts,
            updatedAt: ts,
          })
          for (const v of it.variants) {
            await db.insert(s.itemVariant).values({
              id: uid(),
              itemId: iid,
              label: v.label,
              contentMd: v.contentMd,
              createdAt: ts,
            })
          }
          count++
        }
        return text(JSON.stringify({ masterId: master.id, items: count }))
      },
    )

    server.tool(
      'resume_select',
      '为大简历按 JD 与目标页数建一份岗位简历：写选取清单并返回合成 md',
      {
        masterId: z.string(),
        templateId: z.string().refine(isValidTemplateId, 'invalid templateId'),
        title: z.string().optional(),
        targetJd: z.string(),
        targetPages: z.number().int().min(1).max(10).nullable().optional(),
        selections: z.array(
          z.object({ itemId: z.string(), variantId: z.string().nullable().optional(), ord: z.number() }),
        ),
      },
      async ({ masterId, templateId, title, targetJd, targetPages, selections }) => {
        if (!(await ownM(masterId))) return toolErr('not_found', '大简历母库不存在')
        const dedupMap = new Map<string, { itemId: string; variantId?: string | null; ord: number }>()
        for (const it of selections) dedupMap.set(it.itemId, it)
        const deduped = [...dedupMap.values()]
        if (!(await validateOwnedSelections(db, userId, deduped))) {
          return toolErr('forbidden', '包含无权引用的母库条目')
        }
        const ent = await resolveEffectiveEntitlements(c.env, principal)
        const q = await enforceResumeQuota(c.env.DB, userId, ent.tier)
        if (!q.ok) {
          return toolErr('quota_exceeded', `云端简历份数已达上限（${q.quota}），升级会员可建更多`)
        }
        const ts = now()
        const row = {
          id: uid(),
          userId,
          masterId,
          templateId,
          title: title ?? '',
          targetJd: targetJd ?? '',
          targetPages: targetPages ?? null,
          contentMd: '',
          createdAt: ts,
          updatedAt: ts,
        }
        await db.insert(s.resume).values(row)
        for (const it of deduped) {
          await db.insert(s.resumeSelection).values({
            resumeId: row.id,
            itemId: it.itemId,
            variantId: it.variantId ?? null,
            ord: it.ord,
            overridesJson: '{}',
          })
        }
        const md = await composeFor(db, row.id, title ?? '', userId)
        await db.update(s.resume).set({ contentMd: md }).where(eq(s.resume.id, row.id))
        return text(JSON.stringify({ resumeId: row.id, targetPages: row.targetPages, md }))
      },
    )

    server.tool(
      'resume_set_pages',
      '设置简历目标 A4 页数（NULL 表示自适应不限制）',
      { resumeId: z.string(), targetPages: z.number().int().min(1).max(10).nullable() },
      async ({ resumeId, targetPages }) => {
        if (!(await ownR(resumeId))) return toolErr('not_found', '简历不存在')
        await db
          .update(s.resume)
          .set({ targetPages, updatedAt: now() })
          .where(and(eq(s.resume.id, resumeId), eq(s.resume.userId, userId)))
        return text(JSON.stringify({ ok: true, resumeId, targetPages }))
      },
    )

    server.tool('resume_md_get', '读简历当前 md', { resumeId: z.string() }, async ({ resumeId }) => {
      const [r] = await db
        .select()
        .from(s.resume)
        .where(and(eq(s.resume.id, resumeId), eq(s.resume.userId, userId)))
      if (!r) return toolErr('not_found', '简历不存在')
      return text(r.contentMd || (await composeFor(db, resumeId, r.title, userId)))
    })

    server.tool('resume_md_set', '整文改写简历 md', { resumeId: z.string(), md: z.string() }, async ({ resumeId, md }) => {
      if (!(await ownR(resumeId))) return toolErr('not_found', '简历不存在')
      await db
        .update(s.resume)
        .set({ contentMd: md, updatedAt: now() })
        .where(and(eq(s.resume.id, resumeId), eq(s.resume.userId, userId)))
      return text(JSON.stringify({ ok: true }))
    })

    server.tool(
      'resume_inspect',
      '把简历 md 套皮肤渲染成 PNG 并返回真实页数/溢出像素（视觉自查闭环）',
      {
        resumeId: z.string().optional(),
        md: z.string().optional(),
        templateId: z.string().optional(),
        targetPages: z.number().int().min(1).max(10).nullable().optional(),
      },
      async ({ resumeId, md, templateId, targetPages }) => {
        let contentMd = md ?? ''
        let tp = targetPages ?? null
        let tpl = templateId || '22'
        let savedOpts: PaperOptions = {}
        let savedPhoto = ''
        if (resumeId) {
          const [r] = await db
            .select()
            .from(s.resume)
            .where(and(eq(s.resume.id, resumeId), eq(s.resume.userId, userId)))
          if (!r) return toolErr('not_found', '简历不存在')
          if (!contentMd) contentMd = r.contentMd || (await composeFor(db, resumeId, r.title, userId))
          if (tp === null) tp = r.targetPages ?? null
          if (!templateId) tpl = r.templateId
          const extras = await loadResumeRenderExtras(db, resumeId)
          savedOpts = extras.opts
          savedPhoto = extras.photo
        }
        if (!isValidTemplateId(tpl)) return toolErr('validation_error', 'templateId 不在有效模板列表中')
        const out = await renderKind(c, contentMd, tpl, 'png', false, tp, savedOpts, savedPhoto)
        if (!out) return toolErr('render_failed', '渲染服务暂不可用')
        return {
          content: [
            { type: 'image' as const, data: b64(out.bytes), mimeType: 'image/png' },
            { type: 'text' as const, text: JSON.stringify(out.metrics) },
          ],
        }
      },
    )

    server.tool(
      'resume_export',
      '导出简历 PDF 并返回实际页数指标（cvkit-render 云原生渲染）',
      { resumeId: z.string(), filename: z.string().optional() },
      async ({ resumeId, filename }) => {
        const [r] = await db
          .select()
          .from(s.resume)
          .where(and(eq(s.resume.id, resumeId), eq(s.resume.userId, userId)))
        if (!r) return toolErr('not_found', '简历不存在')
        const [ent, extras] = await Promise.all([
          resolveEffectiveEntitlements(c.env, principal),
          loadResumeRenderExtras(db, resumeId),
        ])
        const contentMd = r.contentMd || (await composeFor(db, resumeId, r.title, userId))
        const out = await renderKind(
          c,
          contentMd,
          r.templateId,
          'pdf',
          !isPaidTier(ent.tier),
          r.targetPages ?? null,
          extras.opts,
          extras.photo,
        )
        if (!out) return toolErr('render_failed', '渲染服务暂不可用')
        return {
          content: [
            {
              type: 'resource' as const,
              resource: {
                uri: `file:///${encodeURIComponent(filename || r.title || 'resume')}.pdf`,
                mimeType: 'application/pdf',
                blob: b64(out.bytes),
              },
            },
            { type: 'text' as const, text: JSON.stringify(out.metrics) },
          ],
        }
      },
    )

    const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined })
    await server.connect(transport)
    return transport.handleRequest(c.req.raw)
  }
}

async function loadResumeRenderExtras(
  db: ReturnType<typeof getDb>,
  resumeId: string,
): Promise<{ opts: PaperOptions; photo: string }> {
  const rows = await db.select().from(s.resumeExtra).where(eq(s.resumeExtra.resumeId, resumeId))
  const optsRaw = rows.find(x => x.fieldKey === 'paper_opts')?.valueMd
  const photoRaw = rows.find(x => x.fieldKey === 'photo')?.valueMd
  return {
    opts: parsePaperOptsJson(optsRaw),
    photo: sanitizePhotoDataUrl(photoRaw),
  }
}

async function composeFor(
  db: ReturnType<typeof getDb>,
  resumeId: string,
  title: string,
  userId: string,
): Promise<string> {
  const sel = await db
    .select()
    .from(s.resumeSelection)
    .where(eq(s.resumeSelection.resumeId, resumeId))
    .orderBy(asc(s.resumeSelection.ord))
  const ownedMasters = await db
    .select({ id: s.masterResume.id })
    .from(s.masterResume)
    .where(eq(s.masterResume.userId, userId))
  const masterSet = new Set(ownedMasters.map(m => m.id))
  const iIds = sel.map(x => x.itemId).filter(Boolean)
  const vIds = sel.map(x => x.variantId).filter((v): v is string => Boolean(v))

  const rawItems: Array<typeof s.resumeItem.$inferSelect> = []
  for (const part of chunkIds(iIds)) {
    rawItems.push(...(await db.select().from(s.resumeItem).where(inArray(s.resumeItem.id, part))))
  }
  const items = rawItems.filter(it => masterSet.has(it.masterId))
  const iMap = new Map(items.map(x => [x.id, x]))

  const rawVars: Array<typeof s.itemVariant.$inferSelect> = []
  for (const part of chunkIds(vIds)) {
    rawVars.push(...(await db.select().from(s.itemVariant).where(inArray(s.itemVariant.id, part))))
  }
  const vMap = new Map(rawVars.filter(v => iMap.has(v.itemId)).map(x => [x.id, x]))
  const out = sel
    .filter(it => iMap.has(it.itemId))
    .map(it => {
      const item = iMap.get(it.itemId)!
      const v = it.variantId ? vMap.get(it.variantId) : null
      const contentMd = v && v.itemId === it.itemId ? v.contentMd : ''
      return { section: item.section ?? 'other', title: item.title ?? '', contentMd, ord: it.ord }
    })
  return composeResumeMd({ title, items: out })
}

async function renderKind(
  c: ApiContext,
  md: string,
  templateId: string,
  kind: 'pdf' | 'png',
  brand: boolean,
  targetPages?: number | null,
  opts?: PaperOptions,
  photo?: string,
): Promise<RenderOutput | null> {
  return renderResume(c, { md, templateId, type: kind, brand, targetPages, opts, photo })
}

export { skinHref }

function b64(buf: Uint8Array): string {
  let out = ''
  for (let i = 0; i < buf.length; i += 0x8000) out += String.fromCharCode(...buf.subarray(i, i + 0x8000))
  return btoa(out)
}
