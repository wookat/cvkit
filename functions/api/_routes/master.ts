// 大简历母库 CRUD、聚合 bundle（消除 N+1）、条目与多版本 CRUD、边缘文档解析导入
import { Hono } from 'hono'
import { and, asc, eq } from 'drizzle-orm'
import { z } from 'zod'
import { extractText as extractPdfText } from 'unpdf'
import mammoth from 'mammoth'
import { callLlm, extractJsonObject } from '../../_llm'
import { refundAiCredit } from '../../_quota'
import * as s from '../../schema'
import {
  dbOf,
  execBatch,
  forbid,
  guardAi,
  loadMasterBundle,
  now,
  ownItem,
  ownMaster,
  ownVariant,
  safeWaitUntil,
  uid,
  type ApiEnv,
} from '../_ctx'

const ItemBody = z.object({
  section: z.string(),
  title: z.string(),
  sort: z.number().optional(),
  meta: z.record(z.string(), z.unknown()).optional(),
})
const VariantBody = z.object({ label: z.string().default('默认'), contentMd: z.string() })

export function registerMasterRoutes(app: Hono<ApiEnv>) {
  app.get('/master', async c =>
    c.json(await dbOf(c).select().from(s.masterResume).where(eq(s.masterResume.userId, c.get('userId')))))

  app.post('/master', async c => {
    const { name = '我的大简历' } = await c.req.json().catch(() => ({})) as any
    const row = { id: uid(), userId: c.get('userId'), name: String(name || '我的大简历').slice(0, 80), createdAt: now(), updatedAt: now() }
    await dbOf(c).insert(s.masterResume).values(row)
    return c.json(row, 201)
  })

  app.patch('/master/:id', async c => {
    const { name } = await c.req.json().catch(() => ({})) as any
    const mid = c.req.param('id')
    if (!await ownMaster(c, mid)) return forbid(c)
    await dbOf(c).update(s.masterResume).set({ name: String(name || '我的大简历').slice(0, 80), updatedAt: now() })
      .where(and(eq(s.masterResume.id, mid), eq(s.masterResume.userId, c.get('userId'))))
    return c.json({ ok: true })
  })

  // DELETE /master/:id — 解除关联简历的 master_id（不删简历），再删母库（级联删条目与版本）
  app.delete('/master/:id', async c => {
    const mid = c.req.param('id')
    const userId = c.get('userId')
    if (!await ownMaster(c, mid)) return forbid(c)
    await execBatch(c.env.DB, [
      c.env.DB.prepare('UPDATE resume SET master_id = NULL, updated_at = ? WHERE master_id = ? AND user_id = ?').bind(now(), mid, userId),
      c.env.DB.prepare('DELETE FROM master_resume WHERE id = ? AND user_id = ?').bind(mid, userId),
    ])
    return c.json({ ok: true })
  })

  // GET /master/:id/bundle — 单次请求返回母库全部条目及全部版本（消除 N+1 瀑布）
  app.get('/master/:id/bundle', async c => {
    const mid = c.req.param('id')
    if (!await ownMaster(c, mid)) return forbid(c)
    return c.json(await loadMasterBundle(dbOf(c), mid))
  })

  // POST /master/import — 边缘 unpdf/mammoth 解析 + LLM 结构化建库
  app.post('/master/import', async c => {
    const { name, filename, data } = await c.req.json().catch(() => ({})) as any
    if (!data || typeof data !== 'string') return c.json({ error: 'no file' }, 400)
    if (data.length > 10_000_000) return c.json({ error: '文件过大，请控制在 6MB 以内' }, 413)
    const extName = (filename || '').toLowerCase().split('.').pop() || ''
    let text = ''
    let bytes: Uint8Array
    try {
      const bin = atob(data)
      bytes = new Uint8Array(bin.length)
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
    } catch {
      return c.json({ error: '文件内容解码失败（非法 base64）' }, 400)
    }
    if (extName === 'pdf') {
      try {
        const pdfRes = await extractPdfText(bytes, { mergePages: true })
        text = Array.isArray(pdfRes.text) ? pdfRes.text.join('\n') : String(pdfRes.text || '')
      } catch (e: any) {
        return c.json({ error: 'PDF 解析失败：' + String(e?.message || e).slice(0, 120) }, 422)
      }
    } else if (extName === 'docx') {
      try {
        const docxRes = await mammoth.extractRawText({ arrayBuffer: bytes.slice().buffer })
        text = docxRes.value || ''
      } catch (e: any) {
        return c.json({ error: 'DOCX 解析失败：' + String(e?.message || e).slice(0, 120) }, 422)
      }
    } else {
      text = new TextDecoder().decode(bytes)
    }
    if (!text || text.length < 20) return c.json({ error: '提取不到有效简历文本' }, 422)

    const g = await guardAi(c, 'import', 5)
    if (!g.ok) return g.res

    const prompt = `把下面简历文本结构化成 JSON：{"items":[{"section":"education|internship|project|award|skill|selfeval|other","title":"条目标题","variants":[{"label":"默认","contentMd":"markdown 内容，列表用 -、加粗 **"}]}]}。section 只能取上述枚举值；同一条目如果明显可区分不同岗位侧重点可给两个版本。只返回 JSON。简历文本：\n` + text.slice(0, 12000)
    const llm = await callLlm(c.env, {
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.2,
      tag: 'import',
      userId: c.get('userId'),
      waitUntil: p => safeWaitUntil(c, p),
    })
    if (!llm.ok) {
      await refundAiCredit(c.env.DB, c.get('userId'), g.tier)
      return c.json({ error: llm.error, code: llm.code }, llm.status as any)
    }
    const parsed = extractJsonObject<{ items?: any[] }>(llm.text)
    const items = parsed?.items
    if (!Array.isArray(items)) {
      await refundAiCredit(c.env.DB, c.get('userId'), g.tier)
      return c.json({ error: 'AI 未返回有效 JSON 结构' }, 502)
    }

    const mid = uid()
    const ts = now()
    await dbOf(c).insert(s.masterResume).values({ id: mid, userId: c.get('userId'), name: name || filename || '导入简历', createdAt: ts, updatedAt: ts })
    let n = 0
    for (const [i, it] of items.entries()) {
      const iid = uid()
      await dbOf(c).insert(s.resumeItem).values({ id: iid, masterId: mid, section: it.section || 'other', title: it.title || '条目', sort: i, metaJson: '{}', createdAt: ts, updatedAt: ts })
      for (const v of (it.variants?.length ? it.variants : [{ label: '默认', contentMd: '' }])) {
        await dbOf(c).insert(s.itemVariant).values({ id: uid(), itemId: iid, label: v.label || '默认', contentMd: v.contentMd || '', createdAt: ts })
      }
      n++
    }
    return c.json({ id: mid, items: n })
  })

  // ---- 条目 & 版本 CRUD ----
  app.get('/master/:id/items', async c =>
    await ownMaster(c, c.req.param('id'))
      ? c.json(await dbOf(c).select().from(s.resumeItem).where(eq(s.resumeItem.masterId, c.req.param('id'))).orderBy(asc(s.resumeItem.sort)))
      : forbid(c))

  app.post('/master/:id/items', async c => {
    if (!await ownMaster(c, c.req.param('id'))) return forbid(c)
    const b = ItemBody.parse(await c.req.json())
    const row = { id: uid(), masterId: c.req.param('id'), section: b.section, title: b.title, sort: b.sort ?? 0, metaJson: JSON.stringify(b.meta ?? {}), createdAt: now(), updatedAt: now() }
    await dbOf(c).insert(s.resumeItem).values(row)
    return c.json(row, 201)
  })

  app.patch('/items/:id', async c => {
    if (!await ownItem(c, c.req.param('id'))) return forbid(c)
    const b = ItemBody.partial().parse(await c.req.json())
    const set: any = { updatedAt: now() }
    if (b.section !== undefined) set.section = b.section
    if (b.title !== undefined) set.title = b.title
    if (b.sort !== undefined) set.sort = b.sort
    if (b.meta !== undefined) set.metaJson = JSON.stringify(b.meta)
    await dbOf(c).update(s.resumeItem).set(set).where(eq(s.resumeItem.id, c.req.param('id')))
    return c.json({ ok: true })
  })

  app.delete('/items/:id', async c => {
    if (!await ownItem(c, c.req.param('id'))) return forbid(c)
    await dbOf(c).delete(s.resumeItem).where(eq(s.resumeItem.id, c.req.param('id')))
    return c.json({ ok: true })
  })

  app.get('/items/:id/variants', async c =>
    await ownItem(c, c.req.param('id'))
      ? c.json(await dbOf(c).select().from(s.itemVariant).where(eq(s.itemVariant.itemId, c.req.param('id'))))
      : forbid(c))

  app.post('/items/:id/variants', async c => {
    if (!await ownItem(c, c.req.param('id'))) return forbid(c)
    const b = VariantBody.parse(await c.req.json())
    const row = { id: uid(), itemId: c.req.param('id'), label: b.label, contentMd: b.contentMd, createdAt: now() }
    await dbOf(c).insert(s.itemVariant).values(row)
    return c.json(row, 201)
  })

  app.patch('/variants/:id', async c => {
    if (!await ownVariant(c, c.req.param('id'))) return forbid(c)
    const b = VariantBody.partial().parse(await c.req.json())
    await dbOf(c).update(s.itemVariant).set(b).where(eq(s.itemVariant.id, c.req.param('id')))
    return c.json({ ok: true })
  })

  app.delete('/variants/:id', async c => {
    if (!await ownVariant(c, c.req.param('id'))) return forbid(c)
    await dbOf(c).delete(s.itemVariant).where(eq(s.itemVariant.id, c.req.param('id')))
    return c.json({ ok: true })
  })
}
