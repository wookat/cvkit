// 大简历母库 CRUD、复制、预览、人生修改时间线、条目与多版本分支 CRUD、边缘原子解析导入（100% 复用 _masterService.ts）
import type { Hono } from 'hono'
import { z } from 'zod'
import { extractText as extractPdfText } from 'unpdf'
import mammoth from 'mammoth'
import {
  ItemCreateSchema,
  ItemPatchSchema,
  MasterCloneSchema,
  MasterImportSchema,
  MasterNameSchema,
  MasterPatchSchema,
  SECTION_KEYS,
  SectionEnum,
  VariantCreateSchema,
  VariantPatchSchema,
} from '../../../shared/schemas'
import type { MasterActivityActor } from '../../../shared/types'
import { callLlm, extractJsonObject } from '../../_llm'
import { refundAiCredit } from '../../_quota'
import {
  dbOf,
  execBatch,
  guardAi,
  notFound,
  now,
  ownItem,
  ownMaster,
  safeWaitUntil,
  uid,
  type ApiContext,
  type ApiEnv,
} from '../_ctx'
import { logJson, problem } from '../_errors'
import {
  buildCloudMasterPreview,
  cloneMaster,
  commitSpokenNotesToCloudMaster,
  createMaster,
  createMasterItem,
  createMasterVariant,
  deleteMaster,
  deleteMasterItem,
  deleteMasterVariant,
  getMasterFullBundle,
  listItemVariantsOnly,
  listMasterActivities,
  listMasterItemsOnly,
  listMastersWithStats,
  MasterServiceError,
  recordMasterActivity,
  updateMasterItem,
  updateMasterSettings,
  updateMasterVariant,
} from '../_masterService'

const VALID_SECTIONS = new Set<string>(SECTION_KEYS)

interface ParsedLlmVariant {
  label?: string
  contentMd?: string
}

interface ParsedLlmItem {
  section?: string
  title?: string
  period?: string
  unified?: boolean
  variants?: ParsedLlmVariant[]
}

function actorFrom(c: ApiContext): MasterActivityActor {
  return c.get('principal').authKind === 'mcp_token' ? 'mcp_agent' : 'user'
}

function handleMasterErr(c: ApiContext, err: unknown): Response {
  if (err instanceof MasterServiceError) {
    return problem(c, err.status, err.code, err.message)
  }
  throw err
}

export function registerMasterRoutes(app: Hono<ApiEnv>) {
  app.get('/master', async c => c.json(await listMastersWithStats(dbOf(c), c.env.DB, c.get('userId'))))

  app.post('/master', async c => {
    const body = MasterNameSchema.parse(await c.req.json().catch(() => ({})))
    try {
      const row = await createMaster(dbOf(c), c.env.DB, c.get('userId'), body, actorFrom(c))
      return c.json(row, 201)
    } catch (e: unknown) {
      return handleMasterErr(c, e)
    }
  })

  app.patch('/master/:id', async c => {
    const body = MasterPatchSchema.parse(await c.req.json())
    try {
      const updated = await updateMasterSettings(dbOf(c), c.env.DB, c.get('userId'), c.req.param('id'), body, actorFrom(c))
      return c.json({ ok: true, master: updated })
    } catch (e: unknown) {
      return handleMasterErr(c, e)
    }
  })

  app.post('/master/:id/clone', async c => {
    const body = MasterCloneSchema.parse(await c.req.json().catch(() => ({})))
    try {
      const copy = await cloneMaster(dbOf(c), c.env.DB, c.get('userId'), c.req.param('id'), body.name, actorFrom(c))
      return c.json(copy, 201)
    } catch (e: unknown) {
      return handleMasterErr(c, e)
    }
  })

  app.delete('/master/:id', async c => {
    try {
      await deleteMaster(dbOf(c), c.env.DB, c.get('userId'), c.req.param('id'))
      return c.json({ ok: true })
    } catch (e: unknown) {
      return handleMasterErr(c, e)
    }
  })

  app.get('/master/:id', async c => {
    const bundle = await getMasterFullBundle(dbOf(c), c.env.DB, c.get('userId'), c.req.param('id'))
    if (!bundle) return notFound(c, '大简历母库不存在')
    return c.json(bundle)
  })

  app.get('/master/:id/bundle', async c => {
    const bundle = await getMasterFullBundle(dbOf(c), c.env.DB, c.get('userId'), c.req.param('id'))
    if (!bundle) return notFound(c, '大简历母库不存在')
    return c.json(bundle)
  })

  app.get('/master/:id/preview', async c => {
    const mode = c.req.query('mode') === 'all_branches' ? 'all_branches' : 'primary'
    const preview = await buildCloudMasterPreview(dbOf(c), c.env.DB, c.get('userId'), c.req.param('id'), mode)
    if (!preview) return notFound(c, '大简历母库不存在')
    return c.json(preview)
  })

  app.get('/master/:id/activities', async c => {
    const mid = c.req.param('id')
    if (!(await ownMaster(c, mid))) return notFound(c, '大简历母库不存在')
    const order = c.req.query('order') === 'asc' ? 'asc' : 'desc'
    const rawActor = c.req.query('actor')
    const actor = rawActor === 'user' || rawActor === 'web_agent' || rawActor === 'mcp_agent' ? rawActor : 'all'
    const limit = Number(c.req.query('limit') || 40)
    const beforeIdRaw = c.req.query('beforeId')
    const beforeId = beforeIdRaw && /^\d+$/.test(beforeIdRaw) ? Number(beforeIdRaw) : undefined
    return c.json(await listMasterActivities(c.env.DB, c.get('userId'), mid, { order, actor, limit, beforeId }))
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
        return problem(c, 422, 'validation_error', 'Word (.docx) 文件解析失败，请检查文件是否损坏或重新另存为 .docx')
      }
    } else if (extName === 'doc') {
      return problem(c, 422, 'validation_error', '暂不支持旧版 Word (.doc)，请在 Word 或 WPS 中「另存为 .docx 或 PDF」后导入')
    } else if (extName === 'md' || extName === 'markdown' || extName === 'txt') {
      text = new TextDecoder().decode(bytes)
    } else {
      return problem(c, 422, 'validation_error', `不支持的文件格式（.${extName || 'unknown'}），请上传 PDF / DOCX / MD / TXT`)
    }
    if (!text || text.trim().length < 20) {
      return problem(
        c,
        422,
        'validation_error',
        extName === 'pdf'
          ? '未从 PDF 中提取到可复制文字（可能是图片扫描版），建议直接复制文字使用「口语 AI 补充」入库'
          : '未提取到有效简历文本，请检查文件内容',
      )
    }

    const g = await guardAi(c, 'import', 5)
    if (!g.ok) return g.res

    const prompt =
      '把下面简历文本结构化成 JSON：{"headerMd":"可选顶部姓名与联系方式（Markdown）","items":[{"section":"education|work|internship|research|project|award|skill|selfeval|other","title":"条目标题","period":"起止时间（没有则空字符串）","unified":false,"variants":[{"label":"原始母本","contentMd":"markdown 内容，列表用 -、加粗 **"}]}]}。section 只能取上述枚举值；只返回 JSON。简历文本：\n' +
      text.slice(0, 12000)
    const llm = await callLlm(c.env, {
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.2,
      tag: 'import',
      userId: c.get('userId'),
      override: g.byok,
      waitUntil: p => safeWaitUntil(c, p),
    })
    if (!llm.ok) {
      if (!g.usingByok) await refundAiCredit(c.env.DB, c.get('userId'), g.tier)
      const st = llm.status === 504 ? 504 : llm.status === 503 ? 503 : 502
      const code = llm.code === 'llm_not_configured' ? 'llm_not_configured' : st === 504 ? 'timeout' : 'llm_upstream_error'
      return problem(c, st, code, llm.error)
    }
    const parsed = extractJsonObject<{ headerMd?: string; items?: ParsedLlmItem[] }>(llm.text)
    const items = parsed?.items
    if (!Array.isArray(items) || !items.length) {
      if (!g.usingByok) await refundAiCredit(c.env.DB, c.get('userId'), g.tier)
      return problem(c, 502, 'llm_upstream_error', 'AI 未返回有效结构化内容，请稍后重试')
    }

    const mid = uid()
    const ts = now()
    const masterTitle = (name || filename.replace(/\.[^.]+$/, '') || '导入简历').slice(0, 80)
    const headerMd = typeof parsed?.headerMd === 'string' ? parsed.headerMd.trim().slice(0, 4_000) : ''
    const stmts: D1PreparedStatement[] = [
      c.env.DB.prepare(
        `INSERT INTO master_resume (id, user_id, name, default_template_id, header_md, default_paper_opts_json, created_at, updated_at)
         VALUES (?,?,?,?,?,?,?,?)`,
      ).bind(mid, c.get('userId'), masterTitle, 'plain', headerMd, '{}', ts, ts),
    ]
    let n = 0
    for (const [i, it] of items.slice(0, 50).entries()) {
      const iid = uid()
      const sec = it.section && VALID_SECTIONS.has(it.section) ? it.section : 'other'
      const title = String(it.title || '经历条目').slice(0, 120)
      const period = String(it.period || '').slice(0, 80)
      const unified = it.unified ? 1 : 0
      stmts.push(
        c.env.DB.prepare(
          `INSERT INTO resume_item (id, master_id, section, title, period, unified, sort, meta_json, created_at, updated_at)
           VALUES (?,?,?,?,?,?,?,?,?,?)`,
        ).bind(iid, mid, sec, title, period, unified, i, '{}', ts, ts),
      )
      const vs = Array.isArray(it.variants) && it.variants.length ? it.variants : [{ label: '原始母本', contentMd: '' }]
      for (const [vi, v] of vs.slice(0, 8).entries()) {
        stmts.push(
          c.env.DB.prepare(
            'INSERT INTO item_variant (id, item_id, label, kind, content_md, created_at, updated_at) VALUES (?,?,?,?,?,?,?)',
          ).bind(
            uid(),
            iid,
            String(v.label || (vi === 0 ? '原始母本' : '分支')).slice(0, 60),
            vi === 0 ? 'origin' : 'branch',
            String(v.contentMd || '').slice(0, 40_000),
            ts,
            ts,
          ),
        )
      }
      n++
    }
    await execBatch(c.env.DB, stmts)
    await recordMasterActivity(c.env.DB, {
      masterId: mid,
      userId: c.get('userId'),
      actor: actorFrom(c),
      action: 'import_file',
      summary: `导入文件「${filename}」建库（${n} 条经历）`,
      detail: { filename, itemCount: n },
      createdAt: ts,
    })
    return c.json({ id: mid, name: masterTitle, items: n }, 201)
  })

  app.get('/master/:id/items', async c =>
    (await ownMaster(c, c.req.param('id')))
      ? c.json(await listMasterItemsOnly(dbOf(c), c.req.param('id')))
      : notFound(c, '大简历母库不存在'),
  )

  app.post('/master/:id/items', async c => {
    const b = ItemCreateSchema.parse(await c.req.json())
    try {
      const row = await createMasterItem(
        dbOf(c),
        c.env.DB,
        c.get('userId'),
        { masterId: c.req.param('id'), ...b },
        actorFrom(c),
      )
      return c.json(row, 201)
    } catch (e: unknown) {
      return handleMasterErr(c, e)
    }
  })

  app.patch('/items/:id', async c => {
    const b = ItemPatchSchema.parse(await c.req.json())
    try {
      await updateMasterItem(dbOf(c), c.env.DB, c.get('userId'), c.req.param('id'), b, actorFrom(c))
      return c.json({ ok: true })
    } catch (e: unknown) {
      return handleMasterErr(c, e)
    }
  })

  app.delete('/items/:id', async c => {
    try {
      await deleteMasterItem(dbOf(c), c.env.DB, c.get('userId'), c.req.param('id'), actorFrom(c))
      return c.json({ ok: true })
    } catch (e: unknown) {
      return handleMasterErr(c, e)
    }
  })

  app.get('/items/:id/variants', async c =>
    (await ownItem(c, c.req.param('id')))
      ? c.json(await listItemVariantsOnly(dbOf(c), c.req.param('id')))
      : notFound(c, '条目不存在'),
  )

  app.post('/items/:id/variants', async c => {
    const b = VariantCreateSchema.parse(await c.req.json())
    try {
      const row = await createMasterVariant(
        dbOf(c),
        c.env.DB,
        c.get('userId'),
        { itemId: c.req.param('id'), ...b },
        actorFrom(c),
      )
      return c.json(row, 201)
    } catch (e: unknown) {
      return handleMasterErr(c, e)
    }
  })

  app.patch('/variants/:id', async c => {
    const b = VariantPatchSchema.parse(await c.req.json())
    try {
      await updateMasterVariant(dbOf(c), c.env.DB, c.get('userId'), c.req.param('id'), b, actorFrom(c))
      return c.json({ ok: true })
    } catch (e: unknown) {
      return handleMasterErr(c, e)
    }
  })

  app.post('/master/:id/commit-notes', async c => {
    const CommitNotesSchema = z.object({
      action: z.enum(['new_item', 'append_branch']).default('new_item'),
      targetItemId: z.string().trim().max(128).optional(),
      section: SectionEnum.catch('other'),
      title: z.string().trim().min(1).max(120),
      period: z.string().trim().max(80).default(''),
      unified: z.boolean().default(false),
      keepOriginNotes: z.boolean().default(true),
      originLabel: z.string().trim().max(60).optional(),
      originContentMd: z.string().max(20_000).optional(),
      proLabel: z.string().trim().max(60).optional(),
      proContentMd: z.string().trim().min(1).max(20_000),
      summary: z.string().trim().max(240).optional(),
    })
    const body = CommitNotesSchema.parse(await c.req.json())
    try {
      const committed = await commitSpokenNotesToCloudMaster(
        dbOf(c),
        c.env.DB,
        c.get('userId'),
        c.req.param('id'),
        body,
      )
      return c.json(committed, 201)
    } catch (e: unknown) {
      return handleMasterErr(c, e)
    }
  })

  app.delete('/variants/:id', async c => {
    try {
      await deleteMasterVariant(dbOf(c), c.env.DB, c.get('userId'), c.req.param('id'), actorFrom(c))
      return c.json({ ok: true })
    } catch (e: unknown) {
      return handleMasterErr(c, e)
    }
  })
}
