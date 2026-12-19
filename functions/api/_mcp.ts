// MCP endpoint：/api/mcp —— AI Agent 操作简历系统的唯一入口
// 协议：@modelcontextprotocol/sdk McpServer + WebStandardStreamableHTTPServerTransport（stateless）
// 鉴权：Authorization: Bearer <Z Account JWT 或 站内个人 cvk_* Token>
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js'
import { z } from 'zod'
import { drizzle } from 'drizzle-orm/d1'
import { eq, and, asc, inArray } from 'drizzle-orm'
import { resolveEffectiveEntitlements, resolvePrincipal } from '../_auth'
import { enforceResumeQuota, isPaidTier } from '../_quota'
import * as s from '../schema'
import { composeResumeMd, SECTION_TITLE, skinHref } from '../../shared/compose'
import { renderResume, type RenderOutput } from './_export'

const uid = () => crypto.randomUUID()
const now = () => Date.now()
const text = (t: string) => ({ content: [{ type: 'text' as const, text: t }] })

export default function mcpRoute() {
  return async (c: any) => {
    const principal = await resolvePrincipal(c.req.raw, c.env, {
      allowMcpToken: true,
      waitUntil: p => {
        try { c.executionCtx?.waitUntil(p) } catch { void p.catch(() => {}) }
      },
    })
    if (!principal) return c.json({ error: 'unauthorized' }, 401)
    const userId = principal.userId
    const db = drizzle(c.env.DB, { schema: s })

    const server = new McpServer({ name: 'cvkit', version: '0.2.0' })

    const ownM = async (mid: string) =>
      (await db.select({ id: s.masterResume.id }).from(s.masterResume).where(and(eq(s.masterResume.id, mid), eq(s.masterResume.userId, userId)))).length > 0
    const ownI = async (iid: string) => {
      const [it] = await db.select().from(s.resumeItem).where(eq(s.resumeItem.id, iid))
      return !!it && ownM(it.masterId)
    }
    const ownV = async (vid: string) => {
      const [v] = await db.select().from(s.itemVariant).where(eq(s.itemVariant.id, vid))
      return !!v && ownI(v.itemId)
    }
    const ownR = async (rid: string) =>
      (await db.select({ id: s.resume.id }).from(s.resume).where(and(eq(s.resume.id, rid), eq(s.resume.userId, userId)))).length > 0

    // ---- ① 大简历 CRUD ----
    server.tool('master_list', '列出当前用户全部大简历', {},
      async () => text(JSON.stringify(await db.select().from(s.masterResume).where(eq(s.masterResume.userId, userId)))))

    server.tool('master_create', '新建大简历', { name: z.string() },
      async ({ name }) => {
        const row = { id: uid(), userId, name, createdAt: now(), updatedAt: now() }
        await db.insert(s.masterResume).values(row)
        return text(JSON.stringify(row))
      })

    server.tool('master_get', '读大简历全部条目及各条目的全部版本(md 内容)', { masterId: z.string() },
      async ({ masterId }) => {
        if (!await ownM(masterId)) return text(JSON.stringify({ error: 'not found' }))
        const items = await db.select().from(s.resumeItem).where(eq(s.resumeItem.masterId, masterId)).orderBy(asc(s.resumeItem.sort))
        const out: any[] = []
        for (const it of items) {
          const vars = await db.select().from(s.itemVariant).where(eq(s.itemVariant.itemId, it.id))
          out.push({ ...it, variants: vars })
        }
        return text(JSON.stringify({ items: out, sections: SECTION_TITLE }))
      })

    server.tool('master_add_item', '往大简历加条目（可顺带挂一个版本）', {
      masterId: z.string(), section: z.enum(['education', 'internship', 'project', 'award', 'skill', 'selfeval', 'other']),
      title: z.string(), contentMd: z.string().optional(), label: z.string().optional(),
    }, async ({ masterId, section, title, contentMd, label }) => {
      if (!await ownM(masterId)) return text(JSON.stringify({ error: 'not found' }))
      const row = { id: uid(), masterId, section, title, sort: 0, metaJson: '{}', createdAt: now(), updatedAt: now() }
      await db.insert(s.resumeItem).values(row)
      let variant: any = null
      if (contentMd !== undefined) {
        variant = { id: uid(), itemId: row.id, label: label ?? '默认', contentMd, createdAt: now() }
        await db.insert(s.itemVariant).values(variant)
      }
      return text(JSON.stringify({ item: row, variant }))
    })

    server.tool('master_add_variant', '给条目挂新版本（同一项目的不同写法）', {
      itemId: z.string(), label: z.string(), contentMd: z.string(),
    }, async ({ itemId, label, contentMd }) => {
      if (!await ownI(itemId)) return text(JSON.stringify({ error: 'not found' }))
      const row = { id: uid(), itemId, label, contentMd, createdAt: now() }
      await db.insert(s.itemVariant).values(row)
      return text(JSON.stringify(row))
    })

    server.tool('master_update_variant', '改写某版本 md 内容', {
      variantId: z.string(), contentMd: z.string(),
    }, async ({ variantId, contentMd }) => {
      if (!await ownV(variantId)) return text(JSON.stringify({ error: 'not found' }))
      await db.update(s.itemVariant).set({ contentMd }).where(eq(s.itemVariant.id, variantId))
      return text(JSON.stringify({ ok: true }))
    })

    // ---- ①.5 建库 ----
    server.tool('master_ingest', '扔一份现有简历进来建大简历：一次写入条目+各版本（内容已结构化）', {
      name: z.string(),
      items: z.array(z.object({
        section: z.enum(['education', 'internship', 'project', 'award', 'skill', 'selfeval', 'other']),
        title: z.string(), sort: z.number().optional(),
        variants: z.array(z.object({ label: z.string(), contentMd: z.string() })),
      })),
    }, async ({ name, items }) => {
      const master = { id: uid(), userId, name, createdAt: now(), updatedAt: now() }
      await db.insert(s.masterResume).values(master)
      const out: any[] = []
      for (const [i, it] of items.entries()) {
        const item = { id: uid(), masterId: master.id, section: it.section, title: it.title, sort: it.sort ?? i, metaJson: '{}', createdAt: now(), updatedAt: now() }
        await db.insert(s.resumeItem).values(item)
        const vars: any[] = []
        for (const v of it.variants) {
          const vr = { id: uid(), itemId: item.id, label: v.label, contentMd: v.contentMd, createdAt: now() }
          await db.insert(s.itemVariant).values(vr)
          vars.push(vr)
        }
        out.push({ ...item, variants: vars })
      }
      return text(JSON.stringify({ masterId: master.id, items: out.length }))
    })

    // ---- ② 按 JD 选取建简历（执行会员份数配额） ----
    server.tool('resume_select', '为大简历按 JD 与目标页数建一份岗位简历：写选取清单并返回合成 md', {
      masterId: z.string(), templateId: z.string(), title: z.string().optional(), targetJd: z.string(),
      targetPages: z.number().int().min(1).max(10).nullable().optional(),
      selections: z.array(z.object({ itemId: z.string(), variantId: z.string().nullable().optional(), ord: z.number() })),
    }, async ({ masterId, templateId, title, targetJd, targetPages, selections }) => {
      if (!await ownM(masterId)) return text(JSON.stringify({ error: 'not found' }))
      const dedupMap = new Map<string, { itemId: string; variantId?: string | null; ord: number }>()
      for (const it of selections) dedupMap.set(it.itemId, it)
      const deduped = [...dedupMap.values()]
      if (!await validateOwnedSelections(db, userId, deduped)) {
        return text(JSON.stringify({ error: 'forbidden' }))
      }
      const ent = await resolveEffectiveEntitlements(c.env, principal)
      const q = await enforceResumeQuota(c.env.DB, userId, ent.tier)
      if (!q.ok) {
        return text(JSON.stringify({ error: `云端简历份数已达上限（${q.quota}），升级会员可建更多`, code: 'quota' }))
      }
      const row = {
        id: uid(), userId, masterId, templateId, title: title ?? '', targetJd: targetJd ?? '',
        targetPages: targetPages ?? null, contentMd: '', createdAt: now(), updatedAt: now(),
      }
      await db.insert(s.resume).values(row)
      for (const it of deduped) {
        await db.insert(s.resumeSelection).values({ resumeId: row.id, itemId: it.itemId, variantId: it.variantId ?? null, ord: it.ord, overridesJson: '{}' })
      }
      const md = await composeFor(db, row.id, title ?? '', userId)
      await db.update(s.resume).set({ contentMd: md }).where(eq(s.resume.id, row.id))
      return text(JSON.stringify({ resumeId: row.id, targetPages: row.targetPages, md }))
    })

    server.tool('resume_set_pages', '设置简历目标 A4 页数（NULL 表示自适应不限制）', {
      resumeId: z.string(), targetPages: z.number().int().min(1).max(10).nullable(),
    }, async ({ resumeId, targetPages }) => {
      if (!await ownR(resumeId)) return text(JSON.stringify({ error: 'not found' }))
      await db.update(s.resume).set({ targetPages, updatedAt: now() })
        .where(and(eq(s.resume.id, resumeId), eq(s.resume.userId, userId)))
      return text(JSON.stringify({ ok: true, resumeId, targetPages }))
    })

    // ---- ③ 简历 md 读写 ----
    server.tool('resume_md_get', '读简历当前 md', { resumeId: z.string() },
      async ({ resumeId }) => {
        const [r] = await db.select().from(s.resume).where(and(eq(s.resume.id, resumeId), eq(s.resume.userId, userId)))
        if (!r) return text(JSON.stringify({ error: 'not found' }))
        return text(r.contentMd || await composeFor(db, resumeId, r.title, userId))
      })

    server.tool('resume_md_set', '整文改写简历 md', { resumeId: z.string(), md: z.string() },
      async ({ resumeId, md }) => {
        await db.update(s.resume).set({ contentMd: md, updatedAt: now() })
          .where(and(eq(s.resume.id, resumeId), eq(s.resume.userId, userId)))
        return text(JSON.stringify({ ok: true }))
      })

    // ---- ④ 视觉回传（保持无水印，便于 Agent 纯净视觉自查） ----
    server.tool('resume_inspect', '把简历 md 套皮肤渲染成 PNG 并返回真实页数/溢出像素（视觉自查闭环）', {
      resumeId: z.string().optional(), md: z.string().optional(), templateId: z.string(),
      targetPages: z.number().int().min(1).max(10).nullable().optional(),
    }, async ({ resumeId, md, templateId, targetPages }) => {
      let contentMd = md ?? ''
      let tp = targetPages ?? null
      if (resumeId) {
        const [r] = await db.select().from(s.resume).where(and(eq(s.resume.id, resumeId), eq(s.resume.userId, userId)))
        if (r) {
          if (!contentMd) contentMd = r.contentMd || await composeFor(db, resumeId, r.title, userId)
          if (tp === null) tp = r.targetPages ?? null
        }
      }
      const out = await renderKind(c, contentMd, templateId, 'png', false, tp)
      if (!out) return text(JSON.stringify({ error: 'render 失败', detail: (c as any).__render_err }))
      return {
        content: [
          { type: 'image' as const, data: b64(out.bytes), mimeType: 'image/png' },
          { type: 'text' as const, text: JSON.stringify(out.metrics) },
        ],
      }
    })

    // ---- ⑤ 导出 PDF（按 Z Account 权益决定水印） ----
    server.tool('resume_export', '导出简历 PDF 并返回实际页数指标（cvkit-render 云原生渲染）', {
      resumeId: z.string(), filename: z.string().optional(),
    }, async ({ resumeId, filename }) => {
      const [r] = await db.select().from(s.resume).where(and(eq(s.resume.id, resumeId), eq(s.resume.userId, userId)))
      if (!r) return text(JSON.stringify({ error: 'not found' }))
      const ent = await resolveEffectiveEntitlements(c.env, principal)
      const contentMd = r.contentMd || await composeFor(db, resumeId, r.title, userId)
      const out = await renderKind(c, contentMd, r.templateId, 'pdf', !isPaidTier(ent.tier), r.targetPages ?? null)
      if (!out) return text(JSON.stringify({ error: 'render 失败', detail: (c as any).__render_err }))
      return {
        content: [
          { type: 'resource' as const, resource: { uri: `file:///${encodeURIComponent(filename || r.title || 'resume')}.pdf`, mimeType: 'application/pdf', blob: b64(out.bytes) } },
          { type: 'text' as const, text: JSON.stringify(out.metrics) },
        ],
      }
    })

    const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined })
    await server.connect(transport)
    return transport.handleRequest(c.req.raw)
  }
}

async function validateOwnedSelections(
  db: any,
  userId: string,
  list: Array<{ itemId: string; variantId?: string | null }>,
): Promise<boolean> {
  if (!list.length) return true
  const ownedMasters = await db.select({ id: s.masterResume.id }).from(s.masterResume).where(eq(s.masterResume.userId, userId))
  const masterSet = new Set(ownedMasters.map((m: any) => m.id))
  const itemIds = [...new Set(list.map(x => x.itemId))]
  const items = await db.select().from(s.resumeItem).where(inArray(s.resumeItem.id, itemIds))
  const ownedItemSet = new Set(items.filter((it: any) => masterSet.has(it.masterId)).map((it: any) => it.id))
  if (ownedItemSet.size !== itemIds.length) return false

  const varIds = [...new Set(list.map(x => x.variantId).filter((v): v is string => Boolean(v)))]
  if (varIds.length) {
    const vars = await db.select().from(s.itemVariant).where(inArray(s.itemVariant.id, varIds))
    const varToItem = new Map(vars.map((v: any) => [v.id, v.itemId]))
    for (const entry of list) {
      if (entry.variantId && varToItem.get(entry.variantId) !== entry.itemId) return false
    }
  }
  return true
}

async function composeFor(db: any, resumeId: string, title: string, userId: string): Promise<string> {
  const sel = await db.select().from(s.resumeSelection).where(eq(s.resumeSelection.resumeId, resumeId)).orderBy(asc(s.resumeSelection.ord))
  const ownedMasters = await db.select({ id: s.masterResume.id }).from(s.masterResume).where(eq(s.masterResume.userId, userId))
  const masterSet = new Set(ownedMasters.map((m: any) => m.id))
  const iIds = sel.map((x: any) => x.itemId).filter(Boolean)
  const vIds = sel.map((x: any) => x.variantId).filter(Boolean)
  const rawItems = iIds.length ? await db.select().from(s.resumeItem).where(inArray(s.resumeItem.id, iIds)) : []
  const items = rawItems.filter((it: any) => masterSet.has(it.masterId))
  const iMap = new Map<string, any>(items.map((x: any) => [x.id, x]))
  const rawVars = vIds.length ? await db.select().from(s.itemVariant).where(inArray(s.itemVariant.id, vIds)) : []
  const vMap = new Map<string, any>(rawVars.filter((v: any) => iMap.has(v.itemId)).map((x: any) => [x.id, x]))
  const out = sel
    .filter((it: any) => iMap.has(it.itemId))
    .map((it: any) => {
      const item = iMap.get(it.itemId)
      const v = it.variantId ? vMap.get(it.variantId) : null
      const contentMd = v && v.itemId === it.itemId ? v.contentMd : ''
      return { section: item?.section ?? 'other', title: item?.title ?? '', contentMd, ord: it.ord }
    })
  return composeResumeMd({ title, items: out })
}

async function renderKind(
  c: any,
  md: string,
  templateId: string,
  kind: 'pdf' | 'png',
  brand: boolean,
  targetPages?: number | null,
): Promise<RenderOutput | null> {
  return renderResume(c, { md, templateId, type: kind, brand, targetPages })
}

export { skinHref }

function b64(buf: Uint8Array): string {
  let s = ''
  for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000))
  return btoa(s)
}
