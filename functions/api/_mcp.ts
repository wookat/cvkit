// MCP v3 endpoint：/api/mcp —— AI Agent 原生操作 cvkit 的全能力入口（44 工具 + 大简历母库全套管理 + 投递记录追踪 + ATS 体检 + 实时观摩流 + 版本快照 + R2 图床 + 水印控图 + 零 any）
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js'
import { and, asc, eq, inArray } from 'drizzle-orm'
import { z } from 'zod'
import { composeResumeMd, pickNeutralPaperOpts, SECTION_TITLE, skinHref } from '../../shared/compose'
import { stripSensitiveHeaderForResume } from '../../shared/masterProfile'
import { migrateLegacyCodeCvMd } from '../../shared/cvmdMigrate'
import { SectionEnum, VariantKindEnum } from '../../shared/schemas'
import { analyzeResumeAts } from '../../web/src/features/resume/atsAnalyzer'
import {
  canonicalImageKey,
  enumerateInlineImages,
  expandMediaUrlsForExport,
  insertMarkdownImage,
  removeMarkdownImageAt,
  shiftImageConfigsOnDelete,
  shiftImageConfigsOnInsert,
} from '../../web/src/features/resume/imageMarkdown'
import { INSERT_SNIPPETS, insertSnippetIntoMd } from '../../web/src/features/resume/insertSnippets'
import type { AvatarConfig, InlineImageConfig, PaperOptions } from '../../web/src/features/resume/renderContract'
import catalogJson from '../../web/src/features/templates/catalog.json'
import { resolveEffectiveEntitlements, resolvePrincipal } from '../_auth'
import { decodeRasterDataUrl, storeMediaBuffer, validateImageBytes } from '../_media'
import { sanitizePaperOptions, sanitizePhotoDataUrl, templateSeed } from '../_paper'
import { enforceResumeQuota, isPaidTier } from '../_quota'
import * as s from '../schema'
import {
  chunkIds,
  execBatch,
  getDb,
  isValidTemplateId,
  now,
  ownMasterBy,
  ownResumeBy,
  parsePaperOptsJson,
  safeWaitUntil,
  uid,
  validateOwnedSelections,
  type ApiContext,
} from './_ctx'
import {
  buildCloudMasterPreview,
  cloneMaster,
  createMaster,
  createMasterItem,
  createMasterVariant,
  deleteMasterItem,
  deleteMasterVariant,
  getMasterFullBundle,
  listMasterActivities,
  listMastersWithStats,
  MasterServiceError,
  recordMasterActivity,
  updateMasterSettings,
  updateMasterVariant,
  upsertMasterItem,
} from './_masterService'
import {
  checkMianjingGrill,
  getCareerRubric,
  parseBibtexToMasterItems,
  reverseEngineerResume,
} from './_careerIntelService'
import { SITE_METRICS } from '../../shared/siteMetrics'
import {
  deleteProgressRecord,
  getProgressDetail,
  listProgress,
  logOrUpsertProgress,
  ProgressServiceError,
  updateProgressRecord,
} from './_progressService'
import { problem } from './_errors'
import { measureResume, renderResume, type RenderOutput } from './_export'
import {
  buildResumeLinks,
  captureLiveStepState,
  computeChangedLines,
  deleteResumeExtra,
  getOrCreateLiveWatchToken,
  listLiveGuidance,
  listOpenGuidanceForMcp,
  listResumeActivities,
  loadResumeExtras,
  recordResumeActivity,
  setLiveAgentStatus,
  snapshotResumeVersion,
  updateLiveGuidance,
  upsertResumeExtra,
} from './_live'
import {
  DEFAULT_TEMPLATE_ID,
  TEMPLATE_LANG_CODES,
  type CatalogEntry,
} from '../../shared/templateCatalogMeta'
import { recordOfficialTemplateUse } from './_templateStats'
import {
  applyLayoutEdit,
  applyResumePatches,
  formatNumberedLines,
  sanitizeInlineImageSrc,
  type ResumePatchOp,
} from './_mcpPatch'

const CATALOG = catalogJson as unknown as Record<string, CatalogEntry>
const CATALOG_LIST = Object.entries(CATALOG)
  .map(([id, meta]) => ({ id, ...meta }))
  .sort((a, b) => (b.recommendWeight ?? 80) - (a.recommendWeight ?? 80))

const text = (t: string) => ({ content: [{ type: 'text' as const, text: t }] })
const jsonText = (data: unknown) => text(JSON.stringify(data))
const toolErr = (code: string, detail: string) => ({
  isError: true as const,
  content: [{ type: 'text' as const, text: JSON.stringify({ code, detail }) }],
})

const PatchEditSchema = z.discriminatedUnion('mode', [
  z.object({
    mode: z.literal('replace_text'),
    target: z.string().min(1),
    replacement: z.string(),
    replaceAll: z.boolean().optional(),
  }),
  z.object({
    mode: z.literal('replace_lines'),
    startLine: z.number().int().min(1),
    endLine: z.number().int().min(1).optional(),
    content: z.string(),
  }),
  z.object({
    mode: z.literal('insert_after_line'),
    line: z.number().int().min(0),
    content: z.string(),
  }),
  z.object({
    mode: z.literal('delete_lines'),
    startLine: z.number().int().min(1),
    endLine: z.number().int().min(1).optional(),
  }),
])

export default function mcpRoute() {
  return async (c: ApiContext) => {
    const principal = await resolvePrincipal(c.req.raw, c.env, {
      allowMcpToken: true,
      waitUntil: p => safeWaitUntil(c, p),
    })
    if (!principal) {
      return problem(c, 401, 'unauthorized', '需要有效的登录凭证或个人 MCP 令牌（cvk_*）')
    }
    const userId = principal.userId
    const origin = new URL(c.req.url).origin
    c.set('principal', principal)
    c.set('userId', userId)
    const db = getDb(c.env.DB)

    const ownM = (id: string) => ownMasterBy(db, userId, id)
    const ownR = (id: string) => ownResumeBy(db, userId, id)

    const mapMasterErr = (err: unknown) => {
      if (err instanceof MasterServiceError) return toolErr(err.code, err.message)
      if (err instanceof ProgressServiceError) return toolErr(err.code, err.message)
      return toolErr('internal_error', err instanceof Error ? err.message : String(err))
    }

    const linksFor = async (resumeId: string, shared = false) => {
      const token = await getOrCreateLiveWatchToken(c.env.UPSTASH_KV, resumeId, userId)
      return buildResumeLinks(origin, resumeId, token, shared)
    }

    const server = new McpServer(
      { name: 'cvkit', version: '3.4.0' },
      {
        instructions:
          `NoteCV / cvkit MCP v3.4 (${SITE_METRICS.mcpToolCount} private tools + ${SITE_METRICS.publicMcpToolCount} zero-auth public tools at /api/mcp/public): ${SITE_METRICS.templateCount} pure-language official flagship templates (fg_*), CVMD 1.0 Markdown, full Master Resume Workbench (including BibTeX academic import), Job/Academic Application Tracker (5 progress_* tools), Career Intelligence (rubrics, Give-to-Get mianjing grill check, content-free structure reverse engineering), visual inspect PNG, ATS & Anti-AI-Slop audit, live watch & accepted Clinic PR guidance pins.`,
      },
    )

    // =========================================================================
    // 1. 模板与结构化片段发现（2 工具）
    // =========================================================================
    server.tool(
      'template_list',
      `检索 NoteCV / cvkit 全部 ${SITE_METRICS.templateCount} 套 100% 旗舰原创简历模板（覆盖 22 类场景 × ${SITE_METRICS.archetypeCount} 种骨架 × 6 纯语种 zh/en/ja/ko/de/fr）`,
      {
        query: z.string().optional().describe('关键词搜索（如 前端 / 机械 / 考研复试 / 法务 / 英文 / 日语 / 韩语 / 极简 / 校招）'),
        lang: z.enum(TEMPLATE_LANG_CODES).optional().describe('纯主体语种精确过滤（zh / en / ja / ko / de / fr）'),
        scenarioId: z.string().optional().describe('按 22 类专家 Playbook 场景 ID 过滤（如 campus-grad / academic-kaoyan / global-japan）'),
        industry: z.string().optional().describe('按所属行业轴过滤（tech-ai / product-data / finance-biz / engineering / design-media / medical-edu-law / general-ops）'),
        style: z.string().optional().describe('按视觉风格轴过滤（minimal / ribbon / executive / academic / geek / editorial / structured）'),
        tag: z.string().optional().describe('按展示标签精确过滤'),
        limit: z.number().int().min(1).max(200).optional().default(20),
      },
      async ({ query, lang, scenarioId, industry, style, tag, limit }) => {
        const q = (query || '').trim().toLowerCase()
        const t = (tag || '').trim().toLowerCase()
        const matched = CATALOG_LIST.filter(item => {
          if (lang && item.lang !== lang) return false
          if (scenarioId && item.scenarioId !== scenarioId) return false
          if (industry && item.industry !== industry) return false
          if (style && item.style !== style) return false
          if (t && !(item.tags ?? []).some(x => x.toLowerCase() === t)) return false
          if (!q) return true
          return (
            item.id.toLowerCase().includes(q) ||
            item.name.toLowerCase().includes(q) ||
            (item.nameEn || '').toLowerCase().includes(q) ||
            (item.archetype || '').toLowerCase().includes(q) ||
            (item.scenarioId || '').toLowerCase().includes(q) ||
            (item.lang || '').toLowerCase().includes(q) ||
            (item.desc || '').toLowerCase().includes(q) ||
            (item.tags ?? []).some(x => x.toLowerCase().includes(q))
          )
        })
        return jsonText({
          total: matched.length,
          templates: matched.slice(0, limit).map(m => ({
            templateId: m.id,
            name: m.name,
            nameEn: m.nameEn ?? '',
            archetype: m.archetype ?? '',
            tier: 'flagship',
            lang: m.lang ?? 'zh',
            region: m.region ?? 'cn',
            scenarioId: m.scenarioId ?? '',
            industry: m.industry ?? '',
            style: m.style ?? '',
            pages: m.pages ?? 1,
            hasPhoto: Boolean(m.hasPhoto),
            ats: m.ats ?? true,
            defaultPaper: m.defaultPaper ?? 'a4',
            tags: m.tags ?? [],
            primaryColor: m.primaryColor ?? '',
            font: m.font ?? '',
            desc: m.desc ?? '',
            previewUrl: `${origin}/t/${m.id}`,
          })),
        })
      },
    )

    server.tool(
      'snippet_list',
      '列出内置一键插入简历模块与多栏/表格/分割线规范模板（配合 resume_insert_block 使用）',
      { category: z.enum(['section', 'layout']).optional() },
      async ({ category }) => {
        const list = category ? INSERT_SNIPPETS.filter(x => x.category === category) : INSERT_SNIPPETS
        return jsonText({
          snippets: list.map(x => ({
            snippetId: x.id,
            category: x.category,
            label: x.label,
            desc: x.desc,
            markdown: x.markdown,
          })),
        })
      },
    )

    // =========================================================================
    // 2. 大简历母库管理（12 工具 — 共享 _masterService 统一写 master_activity 时间线）
    // =========================================================================
    server.tool('master_list', '列出当前用户的全部大简历母库及条目/分支/派生简历统计', {}, async () =>
      jsonText(await listMastersWithStats(db, c.env.DB, userId)),
    )

    server.tool(
      'master_create',
      '新建一份独立的大简历母库（默认使用 plain 极简纯文档预览，可选指定默认模板与顶部个人名片 headerMd）',
      {
        name: z.string().trim().min(1).max(80).default('我的大简历'),
        defaultTemplateId: z.string().max(64).optional(),
        headerMd: z.string().max(12_000).optional(),
        defaultPaperOptsJson: z.string().max(12_000).optional(),
      },
      async p => {
        try {
          const created = await createMaster(db, c.env.DB, userId, p, 'mcp_agent')
          return jsonText(created)
        } catch (err) {
          return mapMasterErr(err)
        }
      },
    )

    server.tool(
      'master_get',
      '读取某大简历母库的完整配置、所有分区经历、母本/分支列表与已派生简历谱系',
      { masterId: z.string() },
      async ({ masterId }) => {
        const bundle = await getMasterFullBundle(db, c.env.DB, userId, masterId)
        if (!bundle?.master) return toolErr('not_found', '大简历母库不存在')
        const out = bundle.items.map(it => ({ ...it, variants: bundle.variantsByItem[it.id] ?? [] }))
        return jsonText({
          masterId,
          master: bundle.master,
          sections: SECTION_TITLE,
          items: out,
          derivedResumes: bundle.derivedResumes ?? [],
        })
      },
    )

    server.tool(
      'master_update_settings',
      '更新大简历母库名称、默认预览/继承模板（plain 或 265 套官方旗舰模板之一）、顶部个人名片 headerMd 或默认版面参数',
      {
        masterId: z.string(),
        name: z.string().trim().min(1).max(80).optional(),
        defaultTemplateId: z.string().max(64).optional(),
        headerMd: z.string().max(12_000).optional(),
        defaultPaperOptsJson: z.string().max(12_000).optional(),
      },
      async ({ masterId, ...patch }) => {
        try {
          const updated = await updateMasterSettings(db, c.env.DB, userId, masterId, patch, 'mcp_agent')
          return jsonText(updated)
        } catch (err) {
          return mapMasterErr(err)
        }
      },
    )

    server.tool(
      'master_clone',
      '整库深拷贝一份大简历母库（含全部条目、母本与分支，用于不同人或大方向分叉）',
      {
        masterId: z.string(),
        name: z.string().trim().min(1).max(80).optional(),
      },
      async ({ masterId, name }) => {
        try {
          const cloned = await cloneMaster(db, c.env.DB, userId, masterId, name, 'mcp_agent')
          return jsonText(cloned)
        } catch (err) {
          return mapMasterErr(err)
        }
      },
    )

    server.tool(
      'master_preview',
      '将大简历母库实时合成为可阅读/导出的完整大简历 Markdown（支持主本阅读版 primary 与全分支盘点版 all_branches）',
      {
        masterId: z.string(),
        mode: z.enum(['primary', 'all_branches']).optional().default('primary'),
      },
      async ({ masterId, mode }) => {
        const preview = await buildCloudMasterPreview(db, c.env.DB, userId, masterId, mode)
        if (!preview) return toolErr('not_found', '大简历母库不存在')
        return jsonText(preview)
      },
    )

    server.tool(
      'master_history',
      '按时间顺序（desc 最新优先 / asc 从头回顾）查询大简历母库的修改历史时间线',
      {
        masterId: z.string(),
        order: z.enum(['desc', 'asc']).optional().default('desc'),
        actor: z.enum(['user', 'web_agent', 'mcp_agent']).optional(),
        limit: z.number().int().min(1).max(100).optional().default(30),
        beforeId: z.number().int().min(1).optional(),
      },
      async ({ masterId, order, actor, limit, beforeId }) => {
        if (!(await ownM(masterId))) return toolErr('not_found', '大简历母库不存在')
        const activities = await listMasterActivities(c.env.DB, userId, masterId, { order, actor, limit, beforeId })
        return jsonText({ masterId, order, total: activities.length, activities })
      },
    )

    server.tool(
      'item_upsert',
      '新增或更新大简历母库条目及其一个母本/分支写法（支持 period 时间段、unified 通用必带标记与 variantKind）',
      {
        masterId: z.string(),
        itemId: z.string().optional(),
        section: SectionEnum,
        title: z.string(),
        period: z.string().max(80).optional(),
        unified: z.boolean().optional(),
        sort: z.number().optional(),
        variantLabel: z.string().default('默认'),
        variantKind: VariantKindEnum.optional(),
        contentMd: z.string(),
      },
      async p => {
        try {
          const out = await upsertMasterItem(db, c.env.DB, userId, p, 'mcp_agent')
          return jsonText(out)
        } catch (err) {
          return mapMasterErr(err)
        }
      },
    )

    server.tool(
      'item_delete',
      '删除大简历母库中的某条经历及其所有分支',
      { itemId: z.string() },
      async ({ itemId }) => {
        try {
          await deleteMasterItem(db, c.env.DB, userId, itemId, 'mcp_agent')
          return jsonText({ ok: true })
        } catch (err) {
          return mapMasterErr(err)
        }
      },
    )

    server.tool(
      'variant_update',
      '修改已有母库写法分支的标签、类型（origin/branch）或正文内容',
      {
        variantId: z.string(),
        label: z.string().optional(),
        kind: VariantKindEnum.optional(),
        contentMd: z.string(),
      },
      async ({ variantId, label, kind, contentMd }) => {
        try {
          await updateMasterVariant(db, c.env.DB, userId, variantId, { label, kind, contentMd }, 'mcp_agent')
          return jsonText({ ok: true })
        } catch (err) {
          return mapMasterErr(err)
        }
      },
    )

    server.tool(
      'variant_delete',
      '删除某条经历下的指定分支（若仅剩唯一版本则拒绝删除以防数据丢失）',
      { variantId: z.string() },
      async ({ variantId }) => {
        try {
          await deleteMasterVariant(db, c.env.DB, userId, variantId, 'mcp_agent')
          return jsonText({ ok: true })
        } catch (err) {
          return mapMasterErr(err)
        }
      },
    )

    server.tool(
      'master_import_structured',
      '把从旧简历或对话整理的整份经历一次性导入大简历母库（支持 period/unified、每条多个岗位分支与个人抬头）',
      {
        name: z.string().default('我的大简历'),
        defaultTemplateId: z.string().max(64).optional(),
        headerMd: z.string().max(12_000).optional(),
        items: z.array(
          z.object({
            section: SectionEnum,
            title: z.string(),
            period: z.string().max(80).optional(),
            unified: z.boolean().optional(),
            sort: z.number().optional(),
            variants: z
              .array(
                z.object({
                  label: z.string(),
                  kind: VariantKindEnum.optional(),
                  contentMd: z.string(),
                }),
              )
              .min(1),
          }),
        ),
      },
      async ({ name, defaultTemplateId, headerMd, items }) => {
        try {
          const master = await createMaster(
            db,
            c.env.DB,
            userId,
            { name, defaultTemplateId, headerMd },
            'mcp_agent',
          )
          const ts = now()
          const stmts: D1PreparedStatement[] = []
          let count = 0
          let variantCount = 0
          for (const [i, it] of items.entries()) {
            const iid = uid()
            stmts.push(
              c.env.DB.prepare(
                'INSERT INTO resume_item (id, master_id, section, title, period, unified, sort, meta_json, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
              ).bind(iid, master.id, it.section, it.title, it.period ?? '', it.unified ? 1 : 0, it.sort ?? i, '{}', ts, ts),
            )
            for (const [vIdx, v] of it.variants.entries()) {
              stmts.push(
                c.env.DB.prepare(
                  'INSERT INTO item_variant (id, item_id, label, kind, content_md, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
                ).bind(uid(), iid, v.label, v.kind ?? (vIdx === 0 ? 'origin' : 'branch'), v.contentMd, ts, ts),
              )
              variantCount++
            }
            count++
          }
          const BATCH_SIZE = 50
          for (let i = 0; i < stmts.length; i += BATCH_SIZE) {
            await execBatch(c.env.DB, stmts.slice(i, i + BATCH_SIZE))
          }
          await recordMasterActivity(c.env.DB, {
            masterId: master.id,
            userId,
            actor: 'mcp_agent',
            action: 'import_file',
            summary: `批量结构化导入 ${count} 条经历（${variantCount} 个分支）`,
            detail: { items: count, variants: variantCount },
            createdAt: ts,
          })
          return jsonText({ masterId: master.id, items: count, variants: variantCount })
        } catch (err) {
          return mapMasterErr(err)
        }
      },
    )

    // =========================================================================
    // 3. 简历生命周期管理（7 工具）
    // =========================================================================
    server.tool('resume_list', '列出当前用户云端全部简历（含实时观摩与编辑器直达链接）', {}, async () => {
      const rows = await db
        .select()
        .from(s.resume)
        .where(eq(s.resume.userId, userId))
      const sorted = [...rows].sort((a, b) => Number(b.updatedAt) - Number(a.updatedAt))
      const list = await Promise.all(
        sorted.map(async r => {
          const extras = await loadResumeExtras(c.env.DB, r.id)
          const links = await linksFor(r.id, extras.shared)
          return {
            resumeId: r.id,
            title: r.title,
            templateId: r.templateId,
            masterId: r.masterId,
            targetPages: r.targetPages,
            shared: extras.shared,
            updatedAt: r.updatedAt,
            ...links,
          }
        }),
      )
      return jsonText({ total: list.length, resumes: list })
    })

    server.tool(
      'resume_create',
      '直接创建一份独立云端简历（无需母库；可选自动载入模板示例正文，返回实时观摩链接 liveWatchUrl）',
      {
        templateId: z.string().default(DEFAULT_TEMPLATE_ID),
        title: z.string().max(120).optional(),
        contentMd: z.string().max(120_000).optional(),
        useTemplateSeed: z.boolean().optional().default(true),
        targetPages: z.number().int().min(1).max(10).nullable().optional(),
        targetJd: z.string().max(6_000).optional(),
      },
      async ({ templateId, title, contentMd, useTemplateSeed, targetPages, targetJd }) => {
        const normTpl = templateId.replace(/^cv-/, '')
        if (!isValidTemplateId(normTpl)) {
          return toolErr('validation_error', `无效的 templateId：${templateId}，请先调用 template_list 查询`)
        }
        const ent = await resolveEffectiveEntitlements(c.env, principal)
        const q = await enforceResumeQuota(c.env.DB, userId, ent.tier)
        if (!q.ok) {
          return toolErr('quota_exceeded', `云端简历份数已达上限（${q.quota}），请删除旧简历或升级会员`)
        }
        let finalMd = contentMd ?? ''
        if (!finalMd && useTemplateSeed) {
          try {
            const seed = await templateSeed(c.env, c.req.url, normTpl)
            finalMd = seed.content || ''
          } catch {
            finalMd = ''
          }
        }
        const finalTitle = title?.trim() || CATALOG[normTpl]?.name || `简历-${normTpl}`
        const ts = now()
        const row = {
          id: uid(),
          userId,
          masterId: null,
          templateId: normTpl,
          title: finalTitle,
          targetJd: targetJd ?? '',
          contentMd: finalMd,
          targetPages: targetPages ?? null,
          createdAt: ts,
          updatedAt: ts,
        }
        await db.insert(s.resume).values(row)
        safeWaitUntil(c, recordOfficialTemplateUse(c.env.DB, normTpl))
        await recordResumeActivity(c.env.DB, {
          resumeId: row.id,
          actor: 'agent',
          action: 'create',
          summary: `Agent 创建简历「${finalTitle}」（模板 ${normTpl}）`,
          changedLines: finalMd ? [0, 1, 2] : [],
          afterState: {
            contentMd: finalMd,
            templateId: normTpl,
            title: finalTitle,
            targetPages: row.targetPages,
            opts: {},
          },
        })
        const links = await linksFor(row.id)
        return jsonText({
          resumeId: row.id,
          title: row.title,
          templateId: row.templateId,
          targetPages: row.targetPages,
          ...links,
          md: finalMd,
        })
      },
    )

    server.tool(
      'resume_get',
      '读取简历完整状态：元信息、Markdown 正文、排版参数、头像状态、最近操作轨迹与实时观摩链接',
      { resumeId: z.string(), withLineNumbers: z.boolean().optional().default(false) },
      async ({ resumeId, withLineNumbers }) => {
        const [r] = await db
          .select()
          .from(s.resume)
          .where(and(eq(s.resume.id, resumeId), eq(s.resume.userId, userId)))
        if (!r) return toolErr('not_found', '简历不存在')
        const [extras, activities, pendingGuidance] = await Promise.all([
          loadResumeExtras(c.env.DB, resumeId),
          listResumeActivities(c.env.DB, resumeId, 10),
          listOpenGuidanceForMcp(c.env.DB, resumeId),
        ])
        const rawMd = r.contentMd || (await composeFor(db, resumeId, r.title, userId))
        const md = migrateLegacyCodeCvMd(rawMd)
        const links = await linksFor(resumeId, extras.shared)
        return jsonText({
          resumeId: r.id,
          title: r.title,
          templateId: r.templateId,
          masterId: r.masterId,
          targetPages: r.targetPages,
          targetJd: r.targetJd,
          opts: extras.opts,
          hasPhoto: Boolean(extras.photo),
          shared: extras.shared,
          updatedAt: r.updatedAt,
          ...links,
          md: withLineNumbers ? formatNumberedLines(md) : md,
          activities: activities.map(a => ({
            id: a.id,
            actor: a.actor,
            action: a.action,
            summary: a.summary,
            changedLines: a.changedLines,
            createdAt: a.createdAt,
          })),
          ...(pendingGuidance.length ? { pendingUserGuidance: pendingGuidance } : {}),
        })
      },
    )

    server.tool(
      'resume_select',
      '从大简历母库按 JD 与目标页数拼装建一份岗位简历，落库并返回合成 md 与实时观摩链接',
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
        const [masterRow] = await db
          .select()
          .from(s.masterResume)
          .where(and(eq(s.masterResume.id, masterId), eq(s.masterResume.userId, userId)))
          .limit(1)
        const ts = now()
        const row = {
          id: uid(),
          userId,
          masterId,
          originKind: 'master_derived',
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
        const cleanHeader = stripSensitiveHeaderForResume(masterRow?.headerMd || '')
        const headLine = cleanHeader
          ? /^:::\s*header\b/i.test(cleanHeader)
            ? cleanHeader
            : `::: header\n${cleanHeader}\n:::`
          : undefined
        const md = await composeFor(db, row.id, title ?? '', userId, headLine)
        await db.update(s.resume).set({ contentMd: md }).where(eq(s.resume.id, row.id))
        const neutralPaperOpts = pickNeutralPaperOpts(
          parsePaperOptsJson(masterRow?.defaultPaperOptsJson) as Record<string, unknown>,
        )
        if (Object.keys(neutralPaperOpts).length > 0) {
          const cleanOpts = sanitizePaperOptions(neutralPaperOpts)
          await upsertResumeExtra(c.env.DB, row.id, 'paper_opts', JSON.stringify(cleanOpts))
        }
        await recordResumeActivity(c.env.DB, {
          resumeId: row.id,
          actor: 'agent',
          action: 'select',
          summary: `从母库按 JD 拼装简历「${row.title || templateId}」（${deduped.length} 条经历）`,
        })
        await recordMasterActivity(c.env.DB, {
          masterId,
          userId,
          actor: 'mcp_agent',
          action: 'generate_resume',
          targetResumeId: row.id,
          summary: `从母库拼装派生简历「${row.title || templateId}」（模板 ${templateId}）`,
          detail: { templateId, count: deduped.length, targetJd: (targetJd ?? '').slice(0, 240) },
          createdAt: ts,
        })
        const links = await linksFor(row.id)
        return jsonText({ resumeId: row.id, targetPages: row.targetPages, ...links, md })
      },
    )

    server.tool(
      'resume_update_meta',
      '更新简历标题、切换皮肤模板、目标页数或目标 JD',
      {
        resumeId: z.string(),
        title: z.string().max(120).optional(),
        templateId: z.string().optional(),
        targetPages: z.number().int().min(1).max(10).nullable().optional(),
        targetJd: z.string().max(6_000).optional(),
      },
      async ({ resumeId, title, templateId, targetPages, targetJd }) => {
        if (!(await ownR(resumeId))) return toolErr('not_found', '简历不存在')
        const beforeState = await captureLiveStepState(c.env.DB, resumeId)
        const patch: Partial<typeof s.resume.$inferInsert> = { updatedAt: now() }
        const desc: string[] = []
        if (title !== undefined) {
          patch.title = title
          desc.push(`改名「${title}」`)
        }
        if (templateId !== undefined) {
          const normTpl = templateId.replace(/^cv-/, '')
          if (!isValidTemplateId(normTpl)) return toolErr('validation_error', `无效的 templateId：${templateId}`)
          patch.templateId = normTpl
          desc.push(`换肤 ${normTpl}`)
        }
        if (targetPages !== undefined) {
          patch.targetPages = targetPages
          desc.push(targetPages ? `目标 ${targetPages} 页` : '页数自适应')
        }
        if (targetJd !== undefined) {
          patch.targetJd = targetJd
          desc.push('更新目标 JD')
        }
        await db
          .update(s.resume)
          .set(patch)
          .where(and(eq(s.resume.id, resumeId), eq(s.resume.userId, userId)))
        const afterState = beforeState
          ? {
              ...beforeState,
              ...(title !== undefined ? { title } : {}),
              ...(patch.templateId !== undefined ? { templateId: patch.templateId } : {}),
              ...(targetPages !== undefined ? { targetPages } : {}),
            }
          : null
        await recordResumeActivity(c.env.DB, {
          resumeId,
          actor: 'agent',
          action: 'update_meta',
          summary: desc.join(' · ') || '更新简历元信息',
          beforeState,
          afterState,
        })
        const [links, pendingGuidance] = await Promise.all([
          linksFor(resumeId),
          listOpenGuidanceForMcp(c.env.DB, resumeId),
        ])
        return jsonText({
          ok: true,
          resumeId,
          ...links,
          ...(pendingGuidance.length ? { pendingUserGuidance: pendingGuidance } : {}),
        })
      },
    )

    server.tool(
      'resume_set_pages',
      '设置简历目标 A4 页数（NULL 表示自适应不限制）',
      { resumeId: z.string(), targetPages: z.number().int().min(1).max(10).nullable() },
      async ({ resumeId, targetPages }) => {
        if (!(await ownR(resumeId))) return toolErr('not_found', '简历不存在')
        const beforeState = await captureLiveStepState(c.env.DB, resumeId)
        await db
          .update(s.resume)
          .set({ targetPages, updatedAt: now() })
          .where(and(eq(s.resume.id, resumeId), eq(s.resume.userId, userId)))
        await recordResumeActivity(c.env.DB, {
          resumeId,
          actor: 'agent',
          action: 'set_pages',
          summary: targetPages ? `设置目标页数为 ${targetPages} 页` : '取消页数限制（自适应）',
          beforeState,
          afterState: beforeState ? { ...beforeState, targetPages } : null,
        })
        const links = await linksFor(resumeId)
        return jsonText({ ok: true, resumeId, targetPages, ...links })
      },
    )

    server.tool('resume_delete', '删除指定云端简历', { resumeId: z.string() }, async ({ resumeId }) => {
      if (!(await ownR(resumeId))) return toolErr('not_found', '简历不存在')
      await db.delete(s.resume).where(and(eq(s.resume.id, resumeId), eq(s.resume.userId, userId)))
      return jsonText({ ok: true, resumeId })
    })

    // =========================================================================
    // 4. 精准正文、多栏/表格、样式、头像与正文图片编辑（8 工具）
    // =========================================================================
    server.tool(
      'resume_md_get',
      '读取简历当前 Markdown 正文（设 withLineNumbers=true 返回带 1-based 行号版本便于精准 patch）',
      { resumeId: z.string(), withLineNumbers: z.boolean().optional().default(false) },
      async ({ resumeId, withLineNumbers }) => {
        const [r] = await db
          .select()
          .from(s.resume)
          .where(and(eq(s.resume.id, resumeId), eq(s.resume.userId, userId)))
        if (!r) return toolErr('not_found', '简历不存在')
        const rawMd = r.contentMd || (await composeFor(db, resumeId, r.title, userId))
        const md = migrateLegacyCodeCvMd(rawMd)
        return text(withLineNumbers ? formatNumberedLines(md) : md)
      },
    )

    server.tool(
      'resume_md_set',
      '整文改写简历 Markdown（自动保存旧版历史快照、计算变动行并推送至实时观摩页）',
      {
        resumeId: z.string(),
        md: z.string().max(120_000),
        summary: z.string().max(180).optional(),
      },
      async ({ resumeId, md, summary }) => {
        const [r] = await db
          .select()
          .from(s.resume)
          .where(and(eq(s.resume.id, resumeId), eq(s.resume.userId, userId)))
        if (!r) return toolErr('not_found', '简历不存在')
        await setLiveAgentStatus(c.env.UPSTASH_KV, resumeId, {
          phase: 'editing',
          tool: 'resume_md_set',
          label: '整文改写简历正文',
          detail: summary?.trim() || '正在写入新版 CVMD 1.0 正文',
        })
        try {
          const beforeState = await captureLiveStepState(c.env.DB, resumeId)
          const prevMd = r.contentMd || ''
          if (prevMd && prevMd !== md) await snapshotResumeVersion(c.env.DB, resumeId, prevMd)
          const changedLines = computeChangedLines(prevMd, md)
          await db
            .update(s.resume)
            .set({ contentMd: md, updatedAt: now() })
            .where(and(eq(s.resume.id, resumeId), eq(s.resume.userId, userId)))
          await recordResumeActivity(c.env.DB, {
            resumeId,
            actor: 'agent',
            action: 'md_set',
            summary: summary?.trim() || `更新简历正文（变动 ${changedLines.length} 行）`,
            changedLines,
            beforeState,
            afterState: beforeState ? { ...beforeState, contentMd: md } : null,
          })
          const [links, pendingGuidance] = await Promise.all([
            linksFor(resumeId),
            listOpenGuidanceForMcp(c.env.DB, resumeId),
          ])
          return jsonText({
            ok: true,
            resumeId,
            changedLines: changedLines.map(n => n + 1),
            ...links,
            ...(pendingGuidance.length ? { pendingUserGuidance: pendingGuidance } : {}),
          })
        } finally {
          await setLiveAgentStatus(c.env.UPSTASH_KV, resumeId, null)
        }
      },
    )

    server.tool(
      'resume_patch',
      '外科手术式精准局部编辑（支持 replace_text / replace_lines / insert_after_line / delete_lines，行号均为 1-based）',
      {
        resumeId: z.string(),
        edits: z.array(PatchEditSchema).min(1).max(30),
        summary: z.string().max(180).optional(),
      },
      async ({ resumeId, edits, summary }) => {
        const [r] = await db
          .select()
          .from(s.resume)
          .where(and(eq(s.resume.id, resumeId), eq(s.resume.userId, userId)))
        if (!r) return toolErr('not_found', '简历不存在')
        await setLiveAgentStatus(c.env.UPSTASH_KV, resumeId, {
          phase: 'editing',
          tool: 'resume_patch',
          label: '精准修改简历内容',
          detail: summary?.trim() || `正在应用 ${edits.length} 处局部修改`,
        })
        try {
          const beforeState = await captureLiveStepState(c.env.DB, resumeId)
          const prevMd = r.contentMd || (await composeFor(db, resumeId, r.title, userId))
          const patched = applyResumePatches(prevMd, edits as ResumePatchOp[])
          if (!patched.ok) return toolErr('patch_failed', patched.error)
          if (prevMd && prevMd !== patched.md) await snapshotResumeVersion(c.env.DB, resumeId, prevMd)
          await db
            .update(s.resume)
            .set({ contentMd: patched.md, updatedAt: now() })
            .where(and(eq(s.resume.id, resumeId), eq(s.resume.userId, userId)))
          await recordResumeActivity(c.env.DB, {
            resumeId,
            actor: 'agent',
            action: 'patch',
            summary: summary?.trim() || `精准修改 ${patched.appliedCount} 处内容`,
            changedLines: patched.changedLines,
            beforeState,
            afterState: beforeState ? { ...beforeState, contentMd: patched.md } : null,
          })
          const [links, pendingGuidance] = await Promise.all([
            linksFor(resumeId),
            listOpenGuidanceForMcp(c.env.DB, resumeId),
          ])
          return jsonText({
            ok: true,
            resumeId,
            appliedCount: patched.appliedCount,
            changedLines: patched.changedLines.map(n => n + 1),
            lineCount: patched.md.split('\n').length,
            ...links,
            ...(pendingGuidance.length ? { pendingUserGuidance: pendingGuidance } : {}),
          })
        } finally {
          await setLiveAgentStatus(c.env.UPSTASH_KV, resumeId, null)
        }
      },
    )

    server.tool(
      'resume_insert_block',
      '安全插入规范简历模块（实习/项目/教育/多栏对齐行/表格/分割线或自定义片段）；若目标行位于多栏或表格内部会自动跳至块尾避免破坏边界',
      {
        resumeId: z.string(),
        snippetId: z.string().optional().describe('内置片段 ID（调用 snippet_list 查看）'),
        markdown: z.string().max(20_000).optional().describe('自定义 Markdown 片段（与 snippetId 二选一）'),
        afterLine: z.number().int().min(1).optional().describe('插在该 1-based 行之后；省略则追加文末'),
        summary: z.string().max(180).optional(),
      },
      async ({ resumeId, snippetId, markdown, afterLine, summary }) => {
        const [r] = await db
          .select()
          .from(s.resume)
          .where(and(eq(s.resume.id, resumeId), eq(s.resume.userId, userId)))
        if (!r) return toolErr('not_found', '简历不存在')

        let snippet = snippetId ? INSERT_SNIPPETS.find(x => x.id === snippetId) : undefined
        if (snippetId && !snippet) {
          return toolErr('validation_error', `未知 snippetId：${snippetId}，请先调用 snippet_list 查询`)
        }
        if (!snippet) {
          if (!markdown?.trim()) {
            return toolErr('validation_error', 'snippetId 与 markdown 至少需提供一项')
          }
          snippet = {
            id: 'custom',
            category: 'section',
            label: '自定义模块',
            desc: '',
            markdown: markdown.trim(),
            firstEditableOffset: 0,
          }
        }
        const beforeState = await captureLiveStepState(c.env.DB, resumeId)
        const prevMd = r.contentMd || ''
        const res = insertSnippetIntoMd(prevMd, snippet, afterLine !== undefined ? afterLine - 1 : undefined)
        if (prevMd && prevMd !== res.md) await snapshotResumeVersion(c.env.DB, resumeId, prevMd)
        const changedLines = computeChangedLines(prevMd, res.md)
        await db
          .update(s.resume)
          .set({ contentMd: res.md, updatedAt: now() })
          .where(and(eq(s.resume.id, resumeId), eq(s.resume.userId, userId)))
        await recordResumeActivity(c.env.DB, {
          resumeId,
          actor: 'agent',
          action: 'insert_block',
          summary: summary?.trim() || `插入模块「${snippet.label}」`,
          changedLines: changedLines.length ? changedLines : [res.focusLineIdx],
          beforeState,
          afterState: beforeState ? { ...beforeState, contentMd: res.md } : null,
        })
        const links = await linksFor(resumeId)
        return jsonText({
          ok: true,
          resumeId,
          insertedLabel: snippet.label,
          focusLine: res.focusLineIdx + 1,
          changedLines: changedLines.map(n => n + 1),
          ...links,
        })
      },
    )

    server.tool(
      'resume_layout_edit',
      '结构化编辑多栏（单行 A || B、::: cols ... ||| ... ::: 或 ::: start）列对齐/列宽/增删列，或 GFM 表格列对齐/增删行列',
      {
        resumeId: z.string(),
        line: z
          .number()
          .int()
          .min(1)
          .describe('目标多栏行（A || B）、块级多栏列内正文行或表格行的 1-based 行号（可先用 resume_md_get(withLineNumbers=true) 查看）'),
        action: z.enum([
          'set_col_style',
          'add_col',
          'remove_col',
          'set_table_align',
          'add_table_col',
          'remove_table_col',
          'add_table_row',
          'remove_table_row',
        ]),
        col: z.number().int().min(0).optional().describe('列索引（0-based，单行 || 多栏与表格操作均可使用）'),
        align: z.enum(['left', 'center', 'right', 'justify']).optional(),
        width: z.union([z.number().min(8).max(90), z.literal('auto')]).optional(),
        placeholder: z.string().max(120).optional(),
        summary: z.string().max(180).optional(),
      },
      async ({ resumeId, line, action, col, align, width, placeholder, summary }) => {
        const [r] = await db
          .select()
          .from(s.resume)
          .where(and(eq(s.resume.id, resumeId), eq(s.resume.userId, userId)))
        if (!r) return toolErr('not_found', '简历不存在')
        const beforeState = await captureLiveStepState(c.env.DB, resumeId)
        const prevMd = r.contentMd || ''
        const res = applyLayoutEdit(prevMd, { line, action, col, align, width, placeholder })
        if (!res.ok) return toolErr('layout_edit_failed', res.error)
        if (prevMd && prevMd !== res.md) await snapshotResumeVersion(c.env.DB, resumeId, prevMd)
        await db
          .update(s.resume)
          .set({ contentMd: res.md, updatedAt: now() })
          .where(and(eq(s.resume.id, resumeId), eq(s.resume.userId, userId)))
        await recordResumeActivity(c.env.DB, {
          resumeId,
          actor: 'agent',
          action: 'layout_edit',
          summary: summary?.trim() || res.summary,
          changedLines: res.changedLines,
          beforeState,
          afterState: beforeState ? { ...beforeState, contentMd: res.md } : null,
        })
        const links = await linksFor(resumeId)
        return jsonText({
          ok: true,
          resumeId,
          changedLines: res.changedLines.map(n => n + 1),
          ...(res.updatedLine !== undefined ? { updatedLine: res.updatedLine } : {}),
          ...links,
        })
      },
    )

    server.tool(
      'resume_style_set',
      '调整简历主题配色、字号、行距、字距、段距、模块距、页边距、两端对齐、字体、元素样式、自定义 CSS、纸张规格或欧美 ATS 无照片模式（reset 时保留头像与正文图片配置）',
      {
        resumeId: z.string(),
        color: z.string().optional().describe('十六进制主色，如 #0072E5'),
        fontSize: z.number().min(11).max(18).optional(),
        lineHeight: z.number().min(1.1).max(2.2).optional(),
        fontFamily: z.string().max(120).optional(),
        paperSize: z.enum(['a4', 'letter']).optional(),
        atsBlind: z.boolean().optional(),
        marginY: z.number().min(12).max(72).optional(),
        marginX: z.number().min(16).max(72).optional(),
        letterSpacing: z.number().min(-1).max(4).optional(),
        paragraphGap: z.number().min(0).max(24).optional(),
        moduleGap: z.number().min(0).max(36).optional(),
        justify: z.boolean().optional(),
        elementStyles: z
          .record(z.string(), z.unknown())
          .optional()
          .describe('细粒度元素排版覆盖表，键支持 h1/h2/h3/body/li/blockquote/code，值可含 fontSize/marginTop/marginBottom/lineHeight/color'),
        customCss: z.string().max(3000).optional(),
        reset: z.boolean().optional().default(false),
        summary: z.string().max(180).optional(),
      },
      async ({
        resumeId,
        color,
        fontSize,
        lineHeight,
        fontFamily,
        paperSize,
        atsBlind,
        marginY,
        marginX,
        letterSpacing,
        paragraphGap,
        moduleGap,
        justify,
        elementStyles,
        customCss,
        reset,
        summary,
      }) => {
        if (!(await ownR(resumeId))) return toolErr('not_found', '简历不存在')
        await setLiveAgentStatus(c.env.UPSTASH_KV, resumeId, {
          phase: 'styling',
          tool: 'resume_style_set',
          label: '调整排版与自定义 CSS 样式',
          detail: summary?.trim() || (customCss ? '正在应用自定义 CSS 视觉美化' : '正在微调排版密度与配色'),
        })
        try {
          const [beforeState, cur] = await Promise.all([
            captureLiveStepState(c.env.DB, resumeId),
            loadResumeExtras(c.env.DB, resumeId),
          ])
          const base: PaperOptions = reset ? { avatar: cur.opts.avatar, images: cur.opts.images } : { ...cur.opts }
          if (color !== undefined) base.color = color
          if (fontSize !== undefined) base.fontSize = fontSize
          if (lineHeight !== undefined) base.lineHeight = lineHeight
          if (fontFamily !== undefined) base.fontFamily = fontFamily
          if (paperSize !== undefined) base.paperSize = paperSize
          if (atsBlind !== undefined) base.atsBlind = atsBlind || undefined
          if (marginY !== undefined) base.marginY = marginY
          if (marginX !== undefined) base.marginX = marginX
          if (letterSpacing !== undefined) base.letterSpacing = letterSpacing
          if (paragraphGap !== undefined) base.paragraphGap = paragraphGap
          if (moduleGap !== undefined) base.moduleGap = moduleGap
          if (justify !== undefined) base.justify = justify || undefined
          if (elementStyles !== undefined) {
            base.elementStyles = elementStyles as PaperOptions['elementStyles']
          }
          if (customCss !== undefined) base.customCss = customCss || undefined
          const safeOpts = sanitizePaperOptions(base)
          await upsertResumeExtra(c.env.DB, resumeId, 'paper_opts', JSON.stringify(safeOpts))
          await db
            .update(s.resume)
            .set({ updatedAt: now() })
            .where(and(eq(s.resume.id, resumeId), eq(s.resume.userId, userId)))
          await recordResumeActivity(c.env.DB, {
            resumeId,
            actor: 'agent',
            action: 'style_set',
            summary:
              summary?.trim() ||
              (reset
                ? '重置排版样式为模板默认'
                : `调整排版样式（${[
                    color ? `配色 ${color}` : '',
                    fontSize ? `字号 ${fontSize}px` : '',
                    lineHeight ? `行距 ${lineHeight}` : '',
                    letterSpacing !== undefined ? `字距 ${letterSpacing}px` : '',
                    paragraphGap !== undefined ? `段距 ${paragraphGap}px` : '',
                    moduleGap !== undefined ? `模块距 ${moduleGap}px` : '',
                    fontFamily ? `字体 ${fontFamily}` : '',
                    paperSize ? `纸张 ${paperSize.toUpperCase()}` : '',
                    customCss !== undefined ? '自定义 CSS' : '',
                    atsBlind !== undefined ? (atsBlind ? '开启无照片ATS模式' : '关闭无照片ATS模式') : '',
                  ]
                    .filter(Boolean)
                    .join(' / ') || '样式微调'}）`),
            beforeState,
            afterState: beforeState ? { ...beforeState, opts: safeOpts as Record<string, unknown> } : null,
          })
          const [links, pendingGuidance] = await Promise.all([
            linksFor(resumeId, cur.shared),
            listOpenGuidanceForMcp(c.env.DB, resumeId),
          ])
          return jsonText({
            ok: true,
            resumeId,
            opts: safeOpts,
            ...links,
            ...(pendingGuidance.length ? { pendingUserGuidance: pendingGuidance } : {}),
          })
        } finally {
          await setLiveAgentStatus(c.env.UPSTASH_KV, resumeId, null)
        }
      },
    )

    server.tool(
      'resume_avatar_set',
      '上传/替换/清空简历头像（支持 /i/<key> 短链或自动转存 R2 的 data URL），精准调整显隐、浮动坐标、宽度、形状及边框/阴影质感',
      {
        resumeId: z.string(),
        photoDataUrl: z
          .string()
          .max(512_000)
          .optional()
          .describe('/i/<hex12>.<ext> 短链或 data:image/(png|jpeg|webp);base64,...（自动转存 R2）'),
        clearPhoto: z.boolean().optional(),
        hidden: z.boolean().optional(),
        floating: z.boolean().optional(),
        left: z.number().min(0).max(780).optional(),
        top: z.number().min(0).max(1080).optional(),
        width: z.number().min(48).max(220).optional().describe('头像宽度（48-220px）'),
        shape: z.enum(['circle', 'round-square', 'square']).optional(),
        borderWidth: z.number().min(0).max(6).optional().describe('头像边框粗细（0-6px）'),
        borderColor: z.string().max(16).optional().describe('accent（跟随主题色）或十六进制颜色如 #ffffff'),
        shadow: z.enum(['none', 'soft', 'strong']).optional().describe('头像阴影：none / soft / strong'),
        resetPosition: z.boolean().optional(),
        summary: z.string().max(180).optional(),
      },
      async ({
        resumeId,
        photoDataUrl,
        clearPhoto,
        hidden,
        floating,
        left,
        top,
        width,
        shape,
        borderWidth,
        borderColor,
        shadow,
        resetPosition,
        summary,
      }) => {
        if (!(await ownR(resumeId))) return toolErr('not_found', '简历不存在')
        const [beforeState, cur] = await Promise.all([
          captureLiveStepState(c.env.DB, resumeId),
          loadResumeExtras(c.env.DB, resumeId),
        ])
        let savedPhotoPath: string | undefined
        if (clearPhoto) {
          await deleteResumeExtra(c.env.DB, resumeId, 'photo')
        } else if (photoDataUrl !== undefined) {
          let safePhoto = sanitizePhotoDataUrl(photoDataUrl)
          if (!safePhoto) {
            return toolErr('validation_error', '头像必须是合法的 /i/<key> 短链或 PNG/JPEG/WebP Base64 data URL（<=512KB）')
          }
          if (safePhoto.startsWith('data:image/')) {
            const rawBytes = decodeRasterDataUrl(safePhoto)
            if (!rawBytes || !validateImageBytes(rawBytes)) {
              return toolErr('validation_error', '头像内容不是合法的 PNG/JPEG/WebP/GIF 位图，或体积超过上限')
            }
            if (c.env.MEDIA) {
              const stored = await storeMediaBuffer(c.env.MEDIA, rawBytes, { scope: 'user', userId })
              if (!stored.ok) return toolErr('validation_error', stored.detail)
              safePhoto = stored.path
            }
          }
          savedPhotoPath = safePhoto
          await upsertResumeExtra(c.env.DB, resumeId, 'photo', safePhoto)
        }

        const nextAvatar: AvatarConfig = { ...(cur.opts.avatar ?? {}) }
        if (resetPosition) {
          delete nextAvatar.floating
          delete nextAvatar.left
          delete nextAvatar.top
        }
        if (hidden !== undefined) nextAvatar.hidden = hidden
        if (floating !== undefined) nextAvatar.floating = floating
        if (left !== undefined) {
          nextAvatar.left = left
          nextAvatar.floating = true
        }
        if (top !== undefined) {
          nextAvatar.top = top
          nextAvatar.floating = true
        }
        if (width !== undefined) nextAvatar.width = width
        if (shape !== undefined) nextAvatar.shape = shape
        if (borderWidth !== undefined) nextAvatar.borderWidth = borderWidth
        if (borderColor !== undefined) nextAvatar.borderColor = borderColor
        if (shadow !== undefined) nextAvatar.shadow = shadow

        const nextOpts = sanitizePaperOptions({
          ...cur.opts,
          avatar: Object.keys(nextAvatar).length > 0 ? nextAvatar : undefined,
        })
        await upsertResumeExtra(c.env.DB, resumeId, 'paper_opts', JSON.stringify(nextOpts))
        await db
          .update(s.resume)
          .set({ updatedAt: now() })
          .where(and(eq(s.resume.id, resumeId), eq(s.resume.userId, userId)))
        await recordResumeActivity(c.env.DB, {
          resumeId,
          actor: 'agent',
          action: 'avatar_set',
          summary: summary?.trim() || (clearPhoto ? '移除自定义头像' : photoDataUrl ? '更新简历头像并定位' : '调整头像样式与质感'),
          beforeState,
          afterState: beforeState
            ? {
                ...beforeState,
                opts: nextOpts as Record<string, unknown>,
                ...(clearPhoto ? { photo: undefined } : savedPhotoPath ? { photo: savedPhotoPath } : {}),
              }
            : null,
        })
        const links = await linksFor(resumeId, cur.shared)
        return jsonText({ ok: true, resumeId, ...(savedPhotoPath ? { photo: savedPhotoPath } : {}), opts: nextOpts, ...links })
      },
    )

    server.tool(
      'resume_image_insert',
      '向简历正文插入图片（支持 /i/<key>、https:// 或自动转存 R2 的 data URL，并可同步设置初始宽度/对齐/浮动或底层水印）',
      {
        resumeId: z.string(),
        imageSrc: z.string().max(512_000),
        alt: z.string().max(60).optional().default('项目截图'),
        afterLine: z.number().int().min(1).optional().describe('插在该 1-based 行后；省略则插在文末'),
        width: z.number().min(40).max(720).optional().default(160),
        align: z.enum(['left', 'center', 'right']).optional(),
        placement: z.enum(['inline', 'floating', 'watermark']).optional(),
        left: z.number().min(0).max(780).optional(),
        top: z.number().min(0).max(3300).optional(),
        opacity: z.number().min(0.05).max(1).optional(),
        radius: z.number().min(0).max(32).optional(),
        borderWidth: z.number().min(0).max(4).optional(),
        borderColor: z.string().max(16).optional(),
        shadow: z.enum(['none', 'soft', 'strong']).optional(),
        summary: z.string().max(180).optional(),
      },
      async ({
        resumeId,
        imageSrc,
        alt,
        afterLine,
        width,
        align,
        placement,
        left,
        top,
        opacity,
        radius,
        borderWidth,
        borderColor,
        shadow,
        summary,
      }) => {
        const [r] = await db
          .select()
          .from(s.resume)
          .where(and(eq(s.resume.id, resumeId), eq(s.resume.userId, userId)))
        if (!r) return toolErr('not_found', '简历不存在')

        let finalSrc = ''
        const trimmedSrc = imageSrc.trim()
        if (trimmedSrc.startsWith('data:image/') && c.env.MEDIA) {
          const rawBytes = decodeRasterDataUrl(trimmedSrc)
          if (!rawBytes) {
            return toolErr('validation_error', '图片需为合法的 PNG/JPEG/WebP/GIF 格式且不超过 2MB')
          }
          const stored = await storeMediaBuffer(c.env.MEDIA, rawBytes, { scope: 'user', userId })
          if (!stored.ok) return toolErr('validation_error', stored.detail)
          finalSrc = stored.path
        } else {
          finalSrc = sanitizeInlineImageSrc(trimmedSrc)
          if (!finalSrc) {
            return toolErr('validation_error', '图片需为合法的 /i/<key> 短链、https:// 链接或 <=90KB 的 PNG/JPEG/WebP data URL')
          }
        }

        const beforeState = await captureLiveStepState(c.env.DB, resumeId)
        const prevMd = r.contentMd || ''
        let cursorOffset: number | undefined
        if (afterLine !== undefined) {
          const lines = prevMd.split('\n')
          const clamped = Math.min(Math.max(1, afterLine), lines.length)
          cursorOffset = lines.slice(0, clamped).join('\n').length
        }
        const { md: nextMd, tokenStart } = insertMarkdownImage(prevMd, finalSrc, alt, cursorOffset)
        if (prevMd && prevMd !== nextMd) await snapshotResumeVersion(c.env.DB, resumeId, prevMd)
        const changedLines = computeChangedLines(prevMd, nextMd)

        // 精确定位本次插入图片的真实出现序号，并向后位移后续重复图片配置
        const enumerated = enumerateInlineImages(nextMd)
        const insertedItem =
          enumerated.find(item => item.start === tokenStart) ??
          enumerated.filter(item => item.src === finalSrc).slice(-1)[0]
        const cur = await loadResumeExtras(c.env.DB, resumeId)
        const initCfg: InlineImageConfig = {
          width,
          ...(align ? { align } : {}),
          ...(placement ? { placement } : {}),
          ...(left !== undefined ? { left } : {}),
          ...(top !== undefined ? { top } : {}),
          ...(opacity !== undefined ? { opacity } : {}),
          ...(radius !== undefined ? { radius } : {}),
          ...(borderWidth !== undefined ? { borderWidth } : {}),
          ...(borderColor !== undefined ? { borderColor } : {}),
          ...(shadow !== undefined ? { shadow } : {}),
        }
        const insertedOcc = insertedItem ? insertedItem.occurrence : 0
        const imgKey = insertedItem ? insertedItem.key : canonicalImageKey(finalSrc, 0)
        const nextImages = shiftImageConfigsOnInsert(cur.opts.images, finalSrc, insertedOcc, initCfg)
        const nextOpts = sanitizePaperOptions({
          ...cur.opts,
          images: nextImages,
        })
        await upsertResumeExtra(c.env.DB, resumeId, 'paper_opts', JSON.stringify(nextOpts))

        await db
          .update(s.resume)
          .set({ contentMd: nextMd, updatedAt: now() })
          .where(and(eq(s.resume.id, resumeId), eq(s.resume.userId, userId)))
        await recordResumeActivity(c.env.DB, {
          resumeId,
          actor: 'agent',
          action: 'image_insert',
          summary: summary?.trim() || `插入正文图片「${alt}」`,
          changedLines,
          beforeState,
          afterState: beforeState
            ? { ...beforeState, contentMd: nextMd, opts: nextOpts as Record<string, unknown> }
            : null,
        })
        const links = await linksFor(resumeId, cur.shared)
        return jsonText({
          ok: true,
          resumeId,
          imageSrc: finalSrc,
          imageKey: imgKey,
          changedLines: changedLines.map(n => n + 1),
          opts: nextOpts,
          ...links,
        })
      },
    )

    server.tool(
      'resume_image_style',
      '调整已插入正文图片的尺寸、左/中/右对齐、定位层级（inline 正文流 / floating 自由浮动 / watermark 底层水印）、坐标、透明度、圆角、边框与阴影，或删除该图片',
      {
        resumeId: z.string(),
        imageSrc: z.string().min(1).max(500).describe('图片路径（如 /i/a8f20c94e1b7.webp）'),
        occurrence: z.number().int().min(0).max(50).optional().default(0).describe('同路径图片的第几张（0-based）'),
        width: z.number().min(40).max(720).optional(),
        align: z.enum(['left', 'center', 'right']).optional(),
        placement: z.enum(['inline', 'floating', 'watermark']).optional(),
        left: z.number().min(0).max(780).optional(),
        top: z.number().min(0).max(3300).optional(),
        opacity: z.number().min(0.05).max(1).optional(),
        radius: z.number().min(0).max(32).optional(),
        borderWidth: z.number().min(0).max(4).optional(),
        borderColor: z.string().max(16).optional(),
        shadow: z.enum(['none', 'soft', 'strong']).optional(),
        remove: z.boolean().optional().default(false),
        summary: z.string().max(180).optional(),
      },
      async ({
        resumeId,
        imageSrc,
        occurrence,
        width,
        align,
        placement,
        left,
        top,
        opacity,
        radius,
        borderWidth,
        borderColor,
        shadow,
        remove,
        summary,
      }) => {
        const [r] = await db
          .select()
          .from(s.resume)
          .where(and(eq(s.resume.id, resumeId), eq(s.resume.userId, userId)))
        if (!r) return toolErr('not_found', '简历不存在')
        const safeSrc = sanitizeInlineImageSrc(imageSrc)
        if (!safeSrc || (safeSrc.startsWith('https://') && safeSrc.length > 240)) {
          return toolErr('validation_error', 'imageSrc 必须是合法的 /i/<key>、/images/... 短链或不超过 240 字符的 https:// 链接')
        }
        const [beforeState, cur] = await Promise.all([
          captureLiveStepState(c.env.DB, resumeId),
          loadResumeExtras(c.env.DB, resumeId),
        ])
        const key = canonicalImageKey(safeSrc, occurrence)

        if (remove) {
          const prevMd = r.contentMd || ''
          const nextMd = removeMarkdownImageAt(prevMd, safeSrc, '', occurrence)
          if (nextMd === prevMd) {
            return toolErr('not_found', `未在正文中找到第 ${occurrence + 1} 张图片（${safeSrc}）`)
          }
          if (prevMd && prevMd !== nextMd) await snapshotResumeVersion(c.env.DB, resumeId, prevMd)
          const shiftedImages = shiftImageConfigsOnDelete(cur.opts.images, safeSrc, occurrence)
          const nextOpts = sanitizePaperOptions({ ...cur.opts, images: shiftedImages })
          await upsertResumeExtra(c.env.DB, resumeId, 'paper_opts', JSON.stringify(nextOpts))
          await db
            .update(s.resume)
            .set({ contentMd: nextMd, updatedAt: now() })
            .where(and(eq(s.resume.id, resumeId), eq(s.resume.userId, userId)))
          await recordResumeActivity(c.env.DB, {
            resumeId,
            actor: 'agent',
            action: 'image_style',
            summary: summary?.trim() || '移除正文图片',
            changedLines: computeChangedLines(prevMd, nextMd),
            beforeState,
            afterState: beforeState
              ? { ...beforeState, contentMd: nextMd, opts: nextOpts as Record<string, unknown> }
              : null,
          })
          const links = await linksFor(resumeId, cur.shared)
          return jsonText({ ok: true, resumeId, removedKey: key, opts: nextOpts, ...links })
        }

        const nextImgCfg: InlineImageConfig = { ...(cur.opts.images?.[key] ?? {}) }
        if (width !== undefined) nextImgCfg.width = width
        if (align !== undefined) nextImgCfg.align = align
        if (placement !== undefined) nextImgCfg.placement = placement
        if (left !== undefined) nextImgCfg.left = left
        if (top !== undefined) nextImgCfg.top = top
        if (opacity !== undefined) nextImgCfg.opacity = opacity
        if (radius !== undefined) nextImgCfg.radius = radius
        if (borderWidth !== undefined) nextImgCfg.borderWidth = borderWidth
        if (borderColor !== undefined) nextImgCfg.borderColor = borderColor
        if (shadow !== undefined) nextImgCfg.shadow = shadow

        const nextOpts = sanitizePaperOptions({
          ...cur.opts,
          images: { ...(cur.opts.images ?? {}), [key]: nextImgCfg },
        })
        await upsertResumeExtra(c.env.DB, resumeId, 'paper_opts', JSON.stringify(nextOpts))
        await db
          .update(s.resume)
          .set({ updatedAt: now() })
          .where(and(eq(s.resume.id, resumeId), eq(s.resume.userId, userId)))
        await recordResumeActivity(c.env.DB, {
          resumeId,
          actor: 'agent',
          action: 'image_style',
          summary:
            summary?.trim() ||
            `调整图片样式（${[
              placement === 'watermark' ? '底层水印' : placement === 'floating' ? '自由浮动' : placement === 'inline' ? '正文流' : '',
              width !== undefined ? `宽 ${width}px` : '',
              align ? `对齐 ${align}` : '',
              opacity !== undefined ? `透明 ${Math.round(opacity * 100)}%` : '',
            ]
              .filter(Boolean)
              .join(' / ') || '样式更新'}）`,
        })
        const links = await linksFor(resumeId, cur.shared)
        return jsonText({ ok: true, resumeId, imageKey: key, opts: nextOpts, ...links })
      },
    )

    // =========================================================================
    // 5. 分享、历史回滚、视觉自查与多格式导出（5 工具）
    // =========================================================================
    server.tool(
      'resume_share_set',
      '开启或关闭简历公开只读分享链接（/r/:id）',
      { resumeId: z.string(), enabled: z.boolean() },
      async ({ resumeId, enabled }) => {
        if (!(await ownR(resumeId))) return toolErr('not_found', '简历不存在')
        if (enabled) {
          await upsertResumeExtra(c.env.DB, resumeId, 'share_on', '1')
        } else {
          await deleteResumeExtra(c.env.DB, resumeId, 'share_on')
        }
        await db
          .update(s.resume)
          .set({ updatedAt: now() })
          .where(and(eq(s.resume.id, resumeId), eq(s.resume.userId, userId)))
        await recordResumeActivity(c.env.DB, {
          resumeId,
          actor: 'agent',
          action: 'share_set',
          summary: enabled ? '开启公开分享链接' : '关闭公开分享链接',
        })
        const links = await linksFor(resumeId, enabled)
        return jsonText({ ok: true, resumeId, shared: enabled, ...links })
      },
    )

    server.tool('resume_versions', '列出简历最近 30 条自动保存的历史快照（含行数/字数与正文摘要，便于精准回滚）', { resumeId: z.string() }, async ({ resumeId }) => {
      if (!(await ownR(resumeId))) return toolErr('not_found', '简历不存在')
      const res = await c.env.DB.prepare(
        'SELECT id, content_md AS contentMd, created_at AS createdAt FROM resume_version WHERE resume_id=? ORDER BY created_at DESC LIMIT 30',
      )
        .bind(resumeId)
        .all<{ id: string; contentMd: string; createdAt: number }>()
      const versions = (res.results ?? []).map(row => {
        const md = row.contentMd || ''
        const lines = md ? md.split('\n') : []
        const bodyLine =
          lines.find(l => {
            const t = l.trim()
            return t && !t.startsWith(':::') && t !== '|||' && !t.startsWith('![') && !t.startsWith('# ')
          }) || lines[0] || ''
        return {
          id: row.id,
          lineCount: lines.length,
          charCount: md.length,
          preview: bodyLine.trim().slice(0, 100),
          createdAt: row.createdAt,
        }
      })
      return jsonText({ resumeId, versions })
    })

    server.tool(
      'resume_restore_version',
      '将简历回滚到指定历史快照（回滚前会自动备份当前版本）',
      { resumeId: z.string(), versionId: z.string() },
      async ({ resumeId, versionId }) => {
        const [r] = await db
          .select()
          .from(s.resume)
          .where(and(eq(s.resume.id, resumeId), eq(s.resume.userId, userId)))
        if (!r) return toolErr('not_found', '简历不存在')
        const v = await c.env.DB.prepare('SELECT content_md FROM resume_version WHERE id=? AND resume_id=?')
          .bind(versionId, resumeId)
          .first<{ content_md: string }>()
        if (!v) return toolErr('not_found', '历史版本不存在')
        const beforeState = await captureLiveStepState(c.env.DB, resumeId)
        const restoredMd = migrateLegacyCodeCvMd(v.content_md)
        if (r.contentMd && r.contentMd !== restoredMd) {
          await snapshotResumeVersion(c.env.DB, resumeId, r.contentMd)
        }
        const changedLines = computeChangedLines(r.contentMd || '', restoredMd)
        await db
          .update(s.resume)
          .set({ contentMd: restoredMd, updatedAt: now() })
          .where(and(eq(s.resume.id, resumeId), eq(s.resume.userId, userId)))
        await recordResumeActivity(c.env.DB, {
          resumeId,
          actor: 'agent',
          action: 'restore',
          summary: '回滚至历史版本快照',
          changedLines,
          beforeState,
          afterState: beforeState ? { ...beforeState, contentMd: restoredMd } : null,
        })
        const links = await linksFor(resumeId)
        return jsonText({ ok: true, resumeId, versionId, changedLines: changedLines.map(n => n + 1), ...links })
      },
    )

    server.tool(
      'resume_inspect',
      '把简历套皮肤渲染成高清 PNG 并返回真实页数/溢出像素/适配状态与实时观摩链接（视觉自查闭环，无水印）',
      {
        resumeId: z.string().optional(),
        md: z.string().max(120_000).optional(),
        templateId: z.string().optional(),
        targetPages: z.number().int().min(1).max(10).nullable().optional(),
      },
      async ({ resumeId, md, templateId, targetPages }) => {
        let contentMd = md ?? ''
        let tp = targetPages ?? null
        let tpl = templateId || DEFAULT_TEMPLATE_ID
        let savedOpts: PaperOptions = {}
        let savedPhoto = ''
        let shared = false
        if (resumeId) {
          const [r] = await db
            .select()
            .from(s.resume)
            .where(and(eq(s.resume.id, resumeId), eq(s.resume.userId, userId)))
          if (!r) return toolErr('not_found', '简历不存在')
          if (!contentMd) contentMd = r.contentMd || (await composeFor(db, resumeId, r.title, userId))
          if (tp === null) tp = r.targetPages ?? null
          if (!templateId) tpl = r.templateId
          const extras = await loadResumeExtras(c.env.DB, resumeId)
          savedOpts = extras.opts
          savedPhoto = extras.photo
          shared = extras.shared
        }
        if (!isValidTemplateId(tpl)) return toolErr('validation_error', 'templateId 不在有效模板列表中')
        if (resumeId) {
          await setLiveAgentStatus(c.env.UPSTASH_KV, resumeId, {
            phase: 'inspecting',
            tool: 'resume_inspect',
            label: '正在视觉渲染自查',
            detail: '正在渲染高清 A4 成图并测量页数与版面留白…',
          })
        }
        let out: RenderOutput | null = null
        try {
          out = await renderKind(c, contentMd, tpl, 'png', false, tp, savedOpts, savedPhoto)
        } finally {
          if (resumeId) await setLiveAgentStatus(c.env.UPSTASH_KV, resumeId, null)
        }
        if (!out) return toolErr('render_failed', '渲染服务暂不可用')

        // 超页时自动附带各小节像素高度，便于 Agent 精准决定裁切哪一节
        let sectionHeights = out.metrics.sectionHeights
        if (!out.metrics.fits && !sectionHeights) {
          const measured = await measureResume(c, {
            md: contentMd,
            templateId: tpl,
            opts: savedOpts,
            photo: savedPhoto,
            targetPages: tp,
          }).catch(() => null)
          if (measured?.sectionHeights) sectionHeights = measured.sectionHeights
        }

        let links: { editorUrl?: string; liveWatchUrl?: string; shareUrl?: string } = {}
        if (resumeId) {
          await recordResumeActivity(c.env.DB, {
            resumeId,
            actor: 'agent',
            action: 'inspect',
            summary: `视觉自查：${out.metrics.pageCount} 页${
              out.metrics.targetPages ? ` / 目标 ${out.metrics.targetPages} 页` : ''
            }${out.metrics.fits ? '（版面达标）' : `（超出 ${out.metrics.overflowPx}px）`}`,
          })
          links = await linksFor(resumeId, shared)
        }
        const pendingGuidance = resumeId ? await listOpenGuidanceForMcp(c.env.DB, resumeId) : []
        return {
          content: [
            { type: 'image' as const, data: b64(out.bytes), mimeType: 'image/png' },
            {
              type: 'text' as const,
              text: JSON.stringify({
                ...out.metrics,
                ...(sectionHeights ? { sectionHeights } : {}),
                ...links,
                ...(pendingGuidance.length ? { pendingUserGuidance: pendingGuidance } : {}),
              }),
            },
          ],
        }
      },
    )

    server.tool(
      'resume_export',
      '导出简历 PDF / PNG / Markdown 并返回真实页数指标与实时观摩链接（PDF/PNG 由 cvkit-render 云原生渲染）',
      {
        resumeId: z.string(),
        format: z.enum(['pdf', 'png', 'md']).optional().default('pdf'),
        filename: z.string().optional().describe('导出文件名（不含后缀；若带同名后缀会自动去重）'),
      },
      async ({ resumeId, format, filename }) => {
        const [r] = await db
          .select()
          .from(s.resume)
          .where(and(eq(s.resume.id, resumeId), eq(s.resume.userId, userId)))
        if (!r) return toolErr('not_found', '简历不存在')
        const [ent, extras] = await Promise.all([
          resolveEffectiveEntitlements(c.env, principal),
          loadResumeExtras(c.env.DB, resumeId),
        ])
        const contentMd = r.contentMd || (await composeFor(db, resumeId, r.title, userId))
        const rawBase = (filename || r.title || 'resume').trim().replace(new RegExp(`\\.${format}$`, 'i'), '')
        const baseName = encodeURIComponent(rawBase || 'resume')
        const links = await linksFor(resumeId, extras.shared)

        if (format === 'md') {
          const exportedMd = expandMediaUrlsForExport(migrateLegacyCodeCvMd(contentMd), origin)
          await recordResumeActivity(c.env.DB, {
            resumeId,
            actor: 'agent',
            action: 'export',
            summary: '导出 Markdown (.md)',
          })
          return {
            content: [
              {
                type: 'resource' as const,
                resource: {
                  uri: `file:///${baseName}.md`,
                  mimeType: 'text/markdown',
                  text: exportedMd,
                },
              },
              { type: 'text' as const, text: JSON.stringify({ format: 'md', bytes: exportedMd.length, ...links }) },
            ],
          }
        }

        const out = await renderKind(
          c,
          contentMd,
          r.templateId,
          format,
          !isPaidTier(ent.tier),
          r.targetPages ?? null,
          extras.opts,
          extras.photo,
        )
        if (!out) return toolErr('render_failed', '渲染服务暂不可用')
        await recordResumeActivity(c.env.DB, {
          resumeId,
          actor: 'agent',
          action: 'export',
          summary: `导出 ${format.toUpperCase()}（${out.metrics.pageCount} 页）`,
        })
        return {
          content: [
            {
              type: 'resource' as const,
              resource: {
                uri: `file:///${baseName}.${format}`,
                mimeType: format === 'png' ? 'image/png' : 'application/pdf',
                blob: b64(out.bytes),
              },
            },
            { type: 'text' as const, text: JSON.stringify({ format, ...out.metrics, ...links }) },
          ],
        }
      },
    )

    server.tool(
      'resume_ats_audit',
      '对指定云端简历或传入的 CVMD 1.0 Markdown 执行真实 ATS 投递体检打分，返回评分、问题清单、量化指标统计与目标岗位 JD 关键词覆盖率/缺失词。',
      {
        resumeId: z.string().optional().describe('可选：已存在的云端简历 ID'),
        contentMd: z.string().max(120_000).optional().describe('可选：直接传入 CVMD 1.0 源码（省略则从 resumeId 读取）'),
        jd: z.string().max(6_000).optional().describe('可选：目标岗位 JD（省略则使用简历绑定的 targetJd）'),
        targetPages: z.number().int().min(1).max(10).nullable().optional(),
      },
      async ({ resumeId, contentMd, jd, targetPages }) => {
        let md = contentMd ?? ''
        let tplId: string = DEFAULT_TEMPLATE_ID
        let savedJd = jd ?? ''
        let savedTargetPages = targetPages ?? null
        let savedOpts: PaperOptions = {}
        let hasPhoto = false
        if (resumeId) {
          const [r] = await db
            .select()
            .from(s.resume)
            .where(and(eq(s.resume.id, resumeId), eq(s.resume.userId, userId)))
          if (!r) return toolErr('not_found', '简历不存在')
          if (!md) md = r.contentMd || (await composeFor(db, resumeId, r.title, userId))
          tplId = r.templateId
          if (!savedJd && r.targetJd) savedJd = r.targetJd
          if (savedTargetPages === null && r.targetPages) savedTargetPages = r.targetPages
          const extras = await loadResumeExtras(c.env.DB, resumeId)
          savedOpts = extras.opts
          hasPhoto = Boolean(extras.photo)
        }
        if (!md.trim()) return toolErr('validation_error', '请提供 resumeId 或非空 contentMd')
        const catalogMeta = (catalogJson as Record<string, { defaultPaper?: 'a4' | 'letter' }>)[tplId]
        const paperSize = savedOpts.paperSize ?? catalogMeta?.defaultPaper ?? 'a4'
        const report = analyzeResumeAts(md, {
          jd: savedJd || undefined,
          targetPages: savedTargetPages,
          paperSize,
          hasPhoto,
          atsBlind: Boolean(savedOpts.atsBlind),
        })
        return jsonText({
          score: report.score,
          metricsCount: report.metricsCount,
          wordCount: report.wordCount,
          aiSlopFlags: report.aiSlopFlags,
          dotBarCount: report.dotBarCount,
          issues: report.checks
            .filter(x => x.status !== 'pass')
            .map(x => ({ status: x.status, label: x.labelZh, detail: x.detailZh })),
          jdMatch: report.jdMatch ?? null,
        })
      },
    )

    // =========================================================================
    // 6. 实时观摩导演台协同工具（3 工具：过程状态播报 + 读取/解决用户框选指导）
    // =========================================================================
    server.tool(
      'resume_live_status',
      '向 /live/:id 实时观摩页播报 Agent 当前正在执行的思考/步骤（如「正在精简项目经历第 2 条以控回 1 页」），传 clear=true 可立即清除状态条。',
      {
        resumeId: z.string(),
        phase: z.enum(['thinking', 'editing', 'styling', 'inspecting', 'exporting']).optional().default('thinking'),
        label: z.string().max(80).optional().default('Agent 正在分析与规划'),
        detail: z.string().max(180).optional(),
        sectionTitle: z.string().max(80).optional(),
        clear: z.boolean().optional().default(false),
      },
      async ({ resumeId, phase, label, detail, sectionTitle, clear }) => {
        if (!(await ownR(resumeId))) return toolErr('not_found', '简历不存在')
        if (clear) {
          await setLiveAgentStatus(c.env.UPSTASH_KV, resumeId, null)
          return jsonText({ ok: true, resumeId, cleared: true })
        }
        await setLiveAgentStatus(c.env.UPSTASH_KV, resumeId, {
          phase,
          tool: 'resume_live_status',
          label,
          detail,
          sectionTitle,
        })
        return jsonText({ ok: true, resumeId, phase, label, detail: detail || '' })
      },
    )

    server.tool(
      'resume_guidance_list',
      '读取用户在 /live/:id 实时观摩页画布上框选或提交的交互指导，以及用户在简历诊所（/review/:snapshotId）中一键采纳的同行红笔 PR 改写建议（自动同步入库，含 L# 行号范围、模块名与 diff 意见），便于 Agent 逐条精准修复。',
      {
        resumeId: z.string(),
        onlyOpen: z.boolean().optional().default(true),
      },
      async ({ resumeId, onlyOpen }) => {
        if (!(await ownR(resumeId))) return toolErr('not_found', '简历不存在')
        const items = await listLiveGuidance(c.env.DB, resumeId, { onlyOpen })
        const content: Array<
          | { type: 'text'; text: string }
          | { type: 'image'; data: string; mimeType: string }
        > = [
          {
            type: 'text',
            text: JSON.stringify({
              resumeId,
              count: items.length,
              items: items.map(g => ({
                id: g.id,
                status: g.status,
                kind: g.kind,
                lineStart: g.lineStart,
                lineEnd: g.lineEnd,
                sectionTitle: g.sectionTitle,
                excerpt: g.excerpt,
                cssHint: g.cssHint,
                comment: g.comment,
                resolutionNote: g.resolutionNote,
                hasScreenshot: Boolean(g.imageDataUrl),
                createdAt: g.createdAt,
              })),
            }),
          },
        ]
        for (const g of items.filter(x => x.status === 'open' && x.imageDataUrl).slice(0, 3)) {
          const m = /^data:(image\/(?:png|jpeg|webp));base64,(.+)$/.exec(g.imageDataUrl || '')
          if (m) content.push({ type: 'image', data: m[2], mimeType: m[1] })
        }
        return { content }
      },
    )

    server.tool(
      'resume_guidance_resolve',
      '将用户在 /live/:id 提交的指定交互指导标记为已解决（或重新打开），实时同步到观摩页画布钉子。',
      {
        resumeId: z.string(),
        guidanceId: z.string(),
        resolutionNote: z.string().max(400).optional().default('已按指导意见完成修改'),
        status: z.enum(['resolved', 'open']).optional().default('resolved'),
      },
      async ({ resumeId, guidanceId, resolutionNote, status }) => {
        if (!(await ownR(resumeId))) return toolErr('not_found', '简历不存在')
        const updated = await updateLiveGuidance(c.env.DB, {
          resumeId,
          userId,
          guidanceId,
          status,
          resolutionNote,
        })
        if (!updated) return toolErr('not_found', '未找到对应的指导意见')
        return jsonText({ ok: true, guidance: updated })
      },
    )

    // =========================================================================
    // 7. 投递记录与求职/申博进度追踪（5 工具）
    // =========================================================================
    server.tool(
      'progress_list',
      '查询用户的全部「投递记录」与漏斗汇总统计（支持按公司/岗位/备注关键词、阶段、关联简历过滤），用于外部 Agent 追踪投递进度与待跟进清单。',
      {
        query: z.string().max(120).optional().describe('关键词搜索（公司/院校、岗位/项目、城市、渠道或备注）'),
        status: z
          .string()
          .max(40)
          .optional()
          .describe('按阶段过滤（支持中文 已投递/筛选中/笔试/一面/二面/三面/Offer/流程终止，或英文 Applied/Screening/OA/Round 1/Offer/Closed）'),
        resumeId: z.string().max(128).optional().describe('仅列出绑定到指定云端简历的投递记录'),
        limit: z.number().int().min(1).max(200).optional().default(50),
      },
      async ({ query, status, resumeId, limit }) => {
        const res = await listProgress(c.env.DB, userId, { query, status, resumeId, limit })
        return jsonText({
          count: res.items.length,
          summary: res.summary,
          boardUrl: `${origin}/progress`,
          items: res.items.map(it => ({
            ...it,
            ...(it.resumeId ? { editorUrl: `${origin}/editor?r=${encodeURIComponent(it.resumeId)}` } : {}),
          })),
        })
      },
    )

    server.tool(
      'progress_get',
      '查看单条投递记录详情、完整阶段变更时间线（events）与所绑定的云端简历链接。',
      {
        progressId: z.string().min(1).describe('投递记录 ID（由 progress_list 或 progress_log 返回）'),
      },
      async ({ progressId }) => {
        const detail = await getProgressDetail(c.env.DB, userId, progressId)
        if (!detail) return toolErr('not_found', '投递记录不存在')
        return jsonText({
          record: detail.record,
          events: detail.events,
          boardUrl: `${origin}/progress`,
          ...(detail.record.resumeId
            ? { editorUrl: `${origin}/editor?r=${encodeURIComponent(detail.record.resumeId)}` }
            : {}),
        })
      },
    )

    server.tool(
      'progress_log',
      '记录一条新的求职/升学投递，或自动匹配同公司+同岗位推进阶段（默认 upsertByCompanyRole=true，防止外部 Agent 同步招聘邮件/网申回执时产生重复行）。',
      {
        name: z.string().trim().max(120).optional().describe('公司名称或院校/课题组名称（与 company 二选一）'),
        company: z.string().trim().max(120).optional().describe('公司/院校名称别名（等价于 name）'),
        post: z.string().trim().max(120).optional().default('').describe('投递岗位或申请项目名称'),
        status: z
          .string()
          .max(40)
          .optional()
          .default('已投递')
          .describe('当前阶段：已投递/筛选中/笔试/一面/二面/三面/Offer/流程终止（同时兼容英文 Applied/Screening/OA/Round 1/Round 2/Final/Offer/Rejected）'),
        workLocation: z.string().trim().max(80).optional().default('').describe('工作城市或院校地点（如 上海 / Remote / Zurich）'),
        channel: z.string().trim().max(80).optional().default('').describe('投递渠道（如 官网 / 内推 / Boss / LinkedIn / 套磁邮件 / 自动网申 Agent）'),
        link: z.string().trim().max(500).optional().default('').describe('岗位 JD 或网申系统 URL（仅支持 http/https）'),
        mark: z.string().trim().max(1_000).optional().default('').describe('面试备注、内推人、笔试时间、薪资或邮件摘要'),
        appendMark: z
          .boolean()
          .optional()
          .default(true)
          .describe('当命中已有记录并更新时，是否将新备注追加到原备注后（默认 true，保留历史笔记）'),
        resumeId: z.string().max(128).nullable().optional().describe('可选：关联本次投递所使用的云端简历 ID'),
        upsertByCompanyRole: z
          .boolean()
          .optional()
          .default(true)
          .describe('是否按「同公司+同岗位」自动合并推进已有记录（默认 true；传 false 强制新建一条）'),
      },
      async args => {
        try {
          const companyName = (args.name || args.company || '').trim()
          const res = await logOrUpsertProgress(c.env.DB, userId, {
            name: companyName,
            post: args.post,
            status: args.status,
            workLocation: args.workLocation,
            channel: args.channel,
            link: args.link,
            mark: args.mark,
            appendMark: args.appendMark,
            resumeId: args.resumeId,
            upsertByCompanyRole: args.upsertByCompanyRole,
          })
          return jsonText({
            ok: true,
            action: res.action,
            statusChanged: res.statusChanged,
            progressId: res.record.id,
            record: res.record,
            boardUrl: `${origin}/progress`,
          })
        } catch (err) {
          return mapMasterErr(err)
        }
      },
    )

    server.tool(
      'progress_update',
      '更新指定投递记录的阶段、城市、渠道、链接、备注或关联简历；若阶段发生变化将自动写入状态变更时间线。',
      {
        progressId: z.string().min(1).describe('投递记录 ID'),
        name: z.string().trim().max(120).optional().describe('公司/院校名称'),
        post: z.string().trim().max(120).optional().describe('岗位/项目名称'),
        status: z
          .string()
          .max(40)
          .optional()
          .describe('新阶段（支持中英文别名，变化时自动记录时间线）'),
        workLocation: z.string().trim().max(80).optional(),
        channel: z.string().trim().max(80).optional(),
        link: z.string().trim().max(500).optional(),
        mark: z.string().trim().max(1_000).optional().describe('备注内容'),
        appendMark: z
          .boolean()
          .optional()
          .default(false)
          .describe('为 true 时将 mark 追加至原有备注末尾，为 false 时整体替换'),
        resumeId: z.string().max(128).nullable().optional().describe('关联简历 ID（传 null 或空字符串解除绑定）'),
      },
      async ({ progressId, ...patch }) => {
        try {
          const updated = await updateProgressRecord(c.env.DB, userId, progressId, patch)
          if (!updated) return toolErr('not_found', '投递记录不存在')
          return jsonText({
            ok: true,
            statusChanged: updated.statusChanged,
            record: updated.record,
            boardUrl: `${origin}/progress`,
          })
        } catch (err) {
          return mapMasterErr(err)
        }
      },
    )

    server.tool(
      'progress_delete',
      '删除指定 ID 的投递记录及其状态变更时间线（严格校验本人权限）。',
      {
        progressId: z.string().min(1).describe('要删除的投递记录 ID'),
      },
      async ({ progressId }) => {
        const ok = await deleteProgressRecord(c.env.DB, userId, progressId)
        if (!ok) return toolErr('not_found', '投递记录不存在')
        return jsonText({ ok: true, deletedId: progressId })
      },
    )

    // =========================================================================
    // 8. 职业情报、面经深挖预演、结构逆向与学术 BibTeX 导入（v3.4 新增 4 工具 → 总计 48 工具）
    // =========================================================================
    server.tool(
      'career_rubric_get',
      '获取指定岗位/地区/语种的官方 6 秒审稿清单、量化 KPI 指标与改前/改后对比规范（覆盖 33 篇 6 语种专家指南），建议在改写简历要点前先调用对齐标准。',
      {
        slug: z.string().max(80).optional().describe('指南 slug（如 qianduan / houduan / us-swe-ats / ja-shokumu / de-lebenslauf / fr-alternance）'),
        track: z.string().max(40).optional().describe('赛道过滤（tech / product / finance / design / academic / public 等）'),
        lang: z.enum(['zh', 'en', 'ja', 'ko', 'de', 'fr']).optional().describe('目标语种过滤'),
        keyword: z.string().max(80).optional().describe('岗位/行业关键词'),
      },
      async args => {
        const res = getCareerRubric(args)
        return jsonText({
          count: res.matched.length,
          rubrics: res.matched,
          availableSlugs: res.availableSlugs,
          communityUrl: `${origin}/community`,
        })
      },
    )

    server.tool(
      'mianjing_grill_check',
      '对照真实社区面经库扫描简历亮点或指定经历，预测面试官高频深挖追问与穿帮风险（遵循 Give-to-Get 规则：分享 1 条真实面经或 1 条红笔 PR 被采纳即可解锁完整公司名与全部匹配）。',
      {
        resumeId: z.string().optional().describe('可选：直接扫描指定云端简历 ID 的正文'),
        claim: z.string().max(1_200).optional().describe('可选：重点排查的一段简历亮点或技术声明'),
        track: z.string().max(40).optional().describe('赛道（tech / product / finance 等）'),
        lang: z.enum(['zh', 'en']).optional().describe('语言过滤'),
        limit: z.number().int().min(1).max(12).optional().default(6),
      },
      async ({ resumeId, claim, track, lang, limit }) => {
        let resumeMd = ''
        if (resumeId) {
          const [r] = await db
            .select()
            .from(s.resume)
            .where(and(eq(s.resume.id, resumeId), eq(s.resume.userId, userId)))
          if (!r) return toolErr('not_found', '简历不存在')
          resumeMd = r.contentMd || (await composeFor(db, resumeId, r.title, userId))
        }
        if (!resumeMd && !claim?.trim()) {
          return toolErr('validation_error', '请至少提供 resumeId 或 claim')
        }
        const res = await checkMianjingGrill(c.env.DB, userId, { resumeMd, claim, track, lang, limit })
        return jsonText({
          ...res,
          debriefUrl: `${origin}/community/mianjing`,
        })
      },
    )

    server.tool(
      'resume_reverse_engineer',
      '从公开诊所快照（snapshotId）或官方模板（templateId）提取 100% 零内容抄袭的纯结构配方 StructureRecipe（章节顺序、各模块要点条数、量化密度、纸张与 ATS 等级），用于按范本结构重塑用户自己的母库素材。',
      {
        snapshotId: z.string().max(80).optional().describe('公开简历诊所快照 ID（如 snap_...）'),
        templateId: z.string().max(80).optional().describe('官方模板 ID（如 fg_266_en_jakes_latex_swe）'),
      },
      async ({ snapshotId, templateId }) => {
        if (!snapshotId && !templateId) {
          return toolErr('validation_error', '请提供 snapshotId 或 templateId')
        }
        const recipe = await reverseEngineerResume(c.env, origin, { snapshotId, templateId })
        if (!recipe) return toolErr('not_found', '未找到对应的公开快照或官方模板')
        return jsonText({ ok: true, recipe })
      },
    )

    server.tool(
      'master_import_bibtex',
      '批量解析学术 BibTeX（.bib）条目并写入大简历母库科研/发表板块（section=research，含结构化 meta_json.kind=publication、自动加粗本人姓名、DOI/arXiv 矢量图标，自动生成英文规范版与中文学术版双分支）。',
      {
        masterId: z.string().min(1).describe('目标大简历母库 ID（可先调用 master_list 获取）'),
        bibtex: z.string().min(10).max(80_000).describe('原始 .bib BibTeX 文本（支持 @article / @inproceedings / @misc / @phdthesis 等多条批量导入）'),
        authorName: z.string().max(120).optional().describe('可选：本人姓名（如 "Zhixing Chen" 或 "Chen, Z."），用于自动加粗作者高亮'),
        primaryLang: z.enum(['en', 'zh']).optional().default('en').describe('默认主分支格式：en（APA/IEEE 英文规范）或 zh（中文学术规范）'),
      },
      async ({ masterId, bibtex, authorName, primaryLang }) => {
        if (!(await ownM(masterId))) return toolErr('not_found', '大简历母库不存在')
        const parsed = parseBibtexToMasterItems(bibtex, { authorName })
        if (parsed.length === 0) {
          return toolErr('validation_error', '未能从输入内容解析出有效的 BibTeX 条目（需包含 @article{...} 或 @inproceedings{...} 等标准格式）')
        }
        const created: Array<{ itemId: string; title: string; year: string; venue: string; variantIds: string[] }> = []
        for (const pub of parsed.slice(0, 30)) {
          const item = await createMasterItem(
            db,
            c.env.DB,
            userId,
            {
              masterId,
              section: 'research',
              title: `${pub.venue}${pub.year ? ` (${pub.year})` : ''} · ${pub.title}`.slice(0, 120),
              period: pub.year || '',
              unified: true,
              meta: pub.metaJson,
            },
            'mcp_agent',
          )
          const v1 = await createMasterVariant(
            db,
            c.env.DB,
            userId,
            {
              itemId: item.id,
              label: primaryLang === 'zh' ? '中文学术规范版' : 'Western Academic (IEEE/APA)',
              kind: 'origin',
              contentMd: primaryLang === 'zh' ? pub.markdownZh : pub.markdownWestern,
            },
            'mcp_agent',
            'add_variant',
            masterId,
          )
          const v2 = await createMasterVariant(
            db,
            c.env.DB,
            userId,
            {
              itemId: item.id,
              label: primaryLang === 'zh' ? 'Western Academic (IEEE/APA)' : '中文学术规范版',
              kind: 'branch',
              contentMd: primaryLang === 'zh' ? pub.markdownWestern : pub.markdownZh,
            },
            'mcp_agent',
            'derive_variant',
            masterId,
          )
          created.push({
            itemId: item.id,
            title: pub.title,
            year: pub.year,
            venue: pub.venue,
            variantIds: [v1.id, v2.id],
          })
        }
        return jsonText({
          ok: true,
          masterId,
          importedCount: created.length,
          items: created,
          masterUrl: `${origin}/master?m=${encodeURIComponent(masterId)}`,
        })
      },
    )

    const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined })
    await server.connect(transport)
    return transport.handleRequest(c.req.raw)
  }
}

async function composeFor(
  db: ReturnType<typeof getDb>,
  resumeId: string,
  title: string,
  userId: string,
  headLine?: string,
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
      return {
        section: item.section ?? 'other',
        title: item.title ?? '',
        period: item.period ?? '',
        contentMd,
        ord: it.ord,
      }
    })
  return composeResumeMd({ title, headLine, items: out })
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
