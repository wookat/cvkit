// 大简历母库 CRUD、聚合 bundle、条目与多版本 CRUD、边缘原子解析导入（100% Zod + execBatch）
import { Hono } from 'hono'
import { and, asc, eq } from 'drizzle-orm'
import { extractText as extractPdfText } from 'unpdf'
import mammoth from 'mammoth'
import {
  ItemCreateSchema,
  ItemPatchSchema,
  MasterImportSchema,
  MasterNameSchema,
  SECTION_KEYS,
  VariantCreateSchema,
  VariantPatchSchema,
} from '../../../shared/schemas'
import { callLlm, extractJsonObject } from '../../_llm'
import { refundAiCredit } from '../../_quota'
import * as s from '../../schema'
import {
  dbOf,
  execBatch,
  guardAi,
  loadMasterBundle,
  notFound,
  now,
  ownItem,
  ownMaster,
  ownVariant,
  safeWaitUntil,
  uid,
  type ApiEnv,
} from '../_ctx'
import { logJson, problem } from '../_errors'

const VALID_SECTIONS = new Set<string>(SECTION_KEYS)

interface ParsedLlmVariant {
  label?: string
  contentMd?: string
}

interface ParsedLlmItem {
  section?: string
  title?: string
  variants?: ParsedLlmVariant[]
}

export function registerMasterRoutes(app: Hono<ApiEnv>) {
  app.get('/master', async c =>
    c.json(await dbOf(c).select().from(s.masterResume).where(eq(s.masterResume.userId, c.get('userId')))),
  )

  app.post('/master', async c => {
    const body = MasterNameSchema.parse(await c.req.json().catch(() => ({})))
    const ts = now()
    const row = { id: uid(), userId: c.get('userId'), name: body.name, createdAt: ts, updatedAt: ts }
    await dbOf(c).insert(s.masterResume).values(row)
    return c.json(row, 201)
  })

  app.patch('/master/:id', async c => {
    const body = MasterNameSchema.parse(await c.req.json())
    const mid = c.req.param('id')
    if (!(await ownMaster(c, mid))) return notFound(c, '大简历母库不存在')
    await dbOf(c)
      .update(s.masterResume)
      .set({ name: body.name, updatedAt: now() })
      .where(and(eq(s.masterResume.id, mid), eq(s.masterResume.userId, c.get('userId'))))
    return c.json({ ok: true })
  })

  app.delete('/master/:id', async c => {
    const mid = c.req.param('id')
    const userId = c.get('userId')
    if (!(await ownMaster(c, mid))) return notFound(c, '大简历母库不存在')
    await execBatch(c.env.DB, [
      c.env.DB.prepare('UPDATE resume SET master_id = NULL, updated_at = ? WHERE master_id = ? AND user_id = ?').bind(now(), mid, userId),
      c.env.DB.prepare('DELETE FROM master_resume WHERE id = ? AND user_id = ?').bind(mid, userId),
    ])
    return c.json({ ok: true })
  })

  app.get('/master/:id/bundle', async c => {
    const mid = c.req.param('id')
    if (!(await ownMaster(c, mid))) return notFound(c, '大简历母库不存在')
    return c.json(await loadMasterBundle(dbOf(c), mid))
  })

  // POST /master/import — 边缘解析 + LLM 结构化 + execBatch 原子建库
  app.post('/master/import', async c => {
    const { name, filename, data } = MasterImportSchema.parse(await c.req.json())
    const extName = filename.toLowerCase().split('.').pop() || ''
    let text = ''
    let bytes: Uint8Array
    try {
      const bin = atob(data)
      bytes = new Uint8Array(bin.length)
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
    } catch {
      return problem(c, 400, 'validation_error', '文件内容解码失败（非法 base64）')
    }
    if (extName === 'pdf') {
      try {
        const pdfRes = await extractPdfText(bytes, { mergePages: true })
        text = Array.isArray(pdfRes.text) ? pdfRes.text.join('\n') : String(pdfRes.text || '')
      } catch (e: unknown) {
        logJson('warn', 'pdf_parse_failed', { requestId: c.get('requestId'), err: String(e).slice(0, 160) })
        return problem(c, 422, 'validation_error', 'PDF 文件解析失败，请确认文件未加密或改用 .md/.txt 导入')
      }
    } else if (extName === 'docx') {
      try {
        const docxRes = await mammoth.extractRawText({ arrayBuffer: bytes.slice().buffer })
        text = docxRes.value || ''
      } catch (e: unknown) {
        logJson('warn', 'docx_parse_failed', { requestId: c.get('requestId'), err: String(e).slice(0, 160) })
        return problem(c, 422, 'validation_error', 'DOCX 文件解析失败，请检查文件是否损坏')
      }
    } else {
      text = new TextDecoder().decode(bytes)
    }
    if (!text || text.length < 20) {
      return problem(c, 422, 'validation_error', '未提取到有效简历文本')
    }

    const g = await guardAi(c, 'import', 5)
    if (!g.ok) return g.res

    const prompt =
      '把下面简历文本结构化成 JSON：{"items":[{"section":"education|internship|project|award|skill|selfeval|other","title":"条目标题","variants":[{"label":"默认","contentMd":"markdown 内容，列表用 -、加粗 **"}]}]}。section 只能取上述枚举值；同一条目如果明显可区分不同岗位侧重点可给两个版本。只返回 JSON。简历文本：\n' +
      text.slice(0, 12000)
    const llm = await callLlm(c.env, {
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.2,
      tag: 'import',
      userId: c.get('userId'),
      waitUntil: p => safeWaitUntil(c, p),
    })
    if (!llm.ok) {
      await refundAiCredit(c.env.DB, c.get('userId'), g.tier)
      const st = llm.status === 504 ? 504 : llm.status === 503 ? 503 : 502
      const code = llm.code === 'llm_not_configured' ? 'llm_not_configured' : st === 504 ? 'timeout' : 'llm_upstream_error'
      return problem(c, st, code, llm.error)
    }
    const parsed = extractJsonObject<{ items?: ParsedLlmItem[] }>(llm.text)
    const items = parsed?.items
    if (!Array.isArray(items) || !items.length) {
      await refundAiCredit(c.env.DB, c.get('userId'), g.tier)
      return problem(c, 502, 'llm_upstream_error', 'AI 未返回有效结构化内容，请稍后重试')
    }

    const mid = uid()
    const ts = now()
    const masterTitle = (name || filename.replace(/\.[^.]+$/, '') || '导入简历').slice(0, 80)
    const stmts: D1PreparedStatement[] = [
      c.env.DB.prepare('INSERT INTO master_resume (id, user_id, name, created_at, updated_at) VALUES (?,?,?,?,?)')
        .bind(mid, c.get('userId'), masterTitle, ts, ts),
    ]
    let n = 0
    for (const [i, it] of items.slice(0, 50).entries()) {
      const iid = uid()
      const sec = it.section && VALID_SECTIONS.has(it.section) ? it.section : 'other'
      const title = String(it.title || '经历条目').slice(0, 120)
      stmts.push(
        c.env.DB.prepare(
          'INSERT INTO resume_item (id, master_id, section, title, sort, meta_json, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?)',
        ).bind(iid, mid, sec, title, i, '{}', ts, ts),
      )
      const vs = Array.isArray(it.variants) && it.variants.length ? it.variants : [{ label: '默认', contentMd: '' }]
      for (const v of vs.slice(0, 8)) {
        stmts.push(
          c.env.DB.prepare('INSERT INTO item_variant (id, item_id, label, content_md, created_at) VALUES (?,?,?,?,?)')
            .bind(uid(), iid, String(v.label || '默认').slice(0, 60), String(v.contentMd || '').slice(0, 40_000), ts),
        )
      }
      n++
    }
    await execBatch(c.env.DB, stmts)
    return c.json({ id: mid, name: masterTitle, items: n }, 201)
  })

  app.get('/master/:id/items', async c =>
    (await ownMaster(c, c.req.param('id')))
      ? c.json(await dbOf(c).select().from(s.resumeItem).where(eq(s.resumeItem.masterId, c.req.param('id'))).orderBy(asc(s.resumeItem.sort)))
      : notFound(c, '大简历母库不存在'),
  )

  app.post('/master/:id/items', async c => {
    if (!(await ownMaster(c, c.req.param('id')))) return notFound(c, '大简历母库不存在')
    const b = ItemCreateSchema.parse(await c.req.json())
    const ts = now()
    const row = {
      id: uid(),
      masterId: c.req.param('id'),
      section: b.section,
      title: b.title,
      sort: b.sort ?? 0,
      metaJson: JSON.stringify(b.meta ?? {}),
      createdAt: ts,
      updatedAt: ts,
    }
    await dbOf(c).insert(s.resumeItem).values(row)
    return c.json(row, 201)
  })

  app.patch('/items/:id', async c => {
    if (!(await ownItem(c, c.req.param('id')))) return notFound(c, '条目不存在')
    const b = ItemPatchSchema.parse(await c.req.json())
    const set: Partial<typeof s.resumeItem.$inferInsert> = { updatedAt: now() }
    if (b.section !== undefined) set.section = b.section
    if (b.title !== undefined) set.title = b.title
    if (b.sort !== undefined) set.sort = b.sort
    if (b.meta !== undefined) set.metaJson = JSON.stringify(b.meta)
    await dbOf(c).update(s.resumeItem).set(set).where(eq(s.resumeItem.id, c.req.param('id')))
    return c.json({ ok: true })
  })

  app.delete('/items/:id', async c => {
    if (!(await ownItem(c, c.req.param('id')))) return notFound(c, '条目不存在')
    await dbOf(c).delete(s.resumeItem).where(eq(s.resumeItem.id, c.req.param('id')))
    return c.json({ ok: true })
  })

  app.get('/items/:id/variants', async c =>
    (await ownItem(c, c.req.param('id')))
      ? c.json(await dbOf(c).select().from(s.itemVariant).where(eq(s.itemVariant.itemId, c.req.param('id'))))
      : notFound(c, '条目不存在'),
  )

  app.post('/items/:id/variants', async c => {
    if (!(await ownItem(c, c.req.param('id')))) return notFound(c, '条目不存在')
    const b = VariantCreateSchema.parse(await c.req.json())
    const row = { id: uid(), itemId: c.req.param('id'), label: b.label, contentMd: b.contentMd, createdAt: now() }
    await dbOf(c).insert(s.itemVariant).values(row)
    return c.json(row, 201)
  })

  app.patch('/variants/:id', async c => {
    if (!(await ownVariant(c, c.req.param('id')))) return notFound(c, '条目版本不存在')
    const b = VariantPatchSchema.parse(await c.req.json())
    await dbOf(c).update(s.itemVariant).set(b).where(eq(s.itemVariant.id, c.req.param('id')))
    return c.json({ ok: true })
  })

  app.delete('/variants/:id', async c => {
    if (!(await ownVariant(c, c.req.param('id')))) return notFound(c, '条目版本不存在')
    await dbOf(c).delete(s.itemVariant).where(eq(s.itemVariant.id, c.req.param('id')))
    return c.json({ ok: true })
  })
}
