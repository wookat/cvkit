// Career Intelligence Service for Private MCP v3.4 & Public Zero-Auth MCP (/api/mcp/public)
// Provides: Track Rubrics, Give-to-Get Mianjing Grill Checker, Content-Free Structure Reverse Engineering, and Academic BibTeX Parser
import { parseBibtexToMasterItems, type ParsedBibtexPublication } from '../../shared/bibtexParser'
import {
  EXPERIENCE_GUIDES,
  getExperienceGuideBySlug,
  getExperienceGuidesByLang,
  type ExperienceGuide,
} from '../../shared/experienceGuides'
export { parseBibtexToMasterItems, type ParsedBibtexPublication }
import { getTemplateAtsTier, type CatalogEntry } from '../../shared/templateCatalogMeta'
import catalogJson from '../../web/src/features/templates/catalog.json'
import { templateSeed } from '../_paper'
import { checkGiveToGetEntitlement } from './_clinicService'

const CATALOG = catalogJson as unknown as Record<string, CatalogEntry>

export interface CareerRubricResult {
  slug: string
  lang: string
  track: string
  name: string
  nameEn: string
  intro: string
  introEn: string
  audience: string
  sixSecondChecks: readonly string[]
  mandatoryFields: readonly string[]
  bannedFields: readonly string[]
  beforeAfterExamples: ReadonlyArray<{ formula: string; before: string; after: string; why: string }>
  recommendedTemplates: readonly string[]
}

function toRubricResult(g: ExperienceGuide): CareerRubricResult {
  return {
    slug: g.slug,
    lang: g.lang ?? 'zh',
    track: g.track,
    name: g.name,
    nameEn: g.nameEn,
    intro: g.intro,
    introEn: g.introEn,
    audience: g.audience,
    sixSecondChecks: g.sixSecondChecklist,
    mandatoryFields: g.mandatoryFields,
    bannedFields: g.bannedFields,
    beforeAfterExamples: g.rewrites.map(r => ({
      formula: r.formula,
      before: r.bad,
      after: r.good,
      why: r.why,
    })),
    recommendedTemplates: g.templates,
  }
}

export function getCareerRubric(query: {
  slug?: string
  track?: string
  lang?: string
  keyword?: string
}): { matched: CareerRubricResult[]; availableSlugs: Array<{ slug: string; lang: string; name: string; nameEn: string }> } {
  const slugList = EXPERIENCE_GUIDES.map(g => ({ slug: g.slug, lang: g.lang ?? 'zh', name: g.name, nameEn: g.nameEn }))
  if (query.slug) {
    const exact = getExperienceGuideBySlug(query.slug.trim())
    if (exact) {
      return {
        matched: [toRubricResult(exact)],
        availableSlugs: slugList,
      }
    }
  }

  let pool: readonly ExperienceGuide[] = query.lang
    ? getExperienceGuidesByLang(query.lang)
    : EXPERIENCE_GUIDES

  if (query.track) {
    const t = query.track.trim().toLowerCase()
    const byTrack = pool.filter(g => g.track.toLowerCase() === t)
    if (byTrack.length > 0) pool = byTrack
  }

  if (query.keyword) {
    const kw = query.keyword.trim().toLowerCase()
    const byKw = pool.filter(
      g =>
        g.slug.toLowerCase().includes(kw) ||
        g.name.toLowerCase().includes(kw) ||
        g.nameEn.toLowerCase().includes(kw) ||
        g.intro.toLowerCase().includes(kw) ||
        g.introEn.toLowerCase().includes(kw) ||
        g.kw.some(k => k.toLowerCase().includes(kw)),
    )
    if (byKw.length > 0) pool = byKw
  }

  return {
    matched: pool.slice(0, 4).map(toRubricResult),
    availableSlugs: slugList,
  }
}

export interface MianjingGrillHit {
  id: string
  company: string
  role: string
  track: string
  round: string
  result: string
  grilledClaim: string
  questionExcerpt: string
  matchedTokens: string[]
}

export async function checkMianjingGrill(
  db: D1Database,
  userId: string | null,
  opts: { resumeMd?: string; claim?: string; track?: string; lang?: string; limit?: number },
): Promise<{
  unlocked: boolean
  userContributions: number
  requiredContributions: number
  hits: MianjingGrillHit[]
  unlockHint?: string
}> {
  const ent = userId
    ? await checkGiveToGetEntitlement(db, userId, false)
    : { unlocked: false, reason: 'locked' as const, currentProgress: 0, adoptedPins: 0, mianjingCount: 0 }
  const gate = {
    unlocked: ent.unlocked,
    userContributions: ent.adoptedPins + ent.mianjingCount,
    requiredContributions: 1,
  }

  const track = (opts.track || '').trim()
  const lang = (opts.lang || '').trim()
  const clauses = ['1=1']
  const binds: unknown[] = []
  if (track) {
    clauses.push('track = ?')
    binds.push(track)
  }
  if (lang) {
    clauses.push('lang = ?')
    binds.push(lang)
  }

  const res = await db
    .prepare(
      `SELECT id, company_name, role_name, track, round, result, resume_claim, content_md
       FROM mianjing_entries
       WHERE ${clauses.join(' AND ')}
       ORDER BY created_at DESC LIMIT 40`,
    )
    .bind(...binds)
    .all<{
      id: string
      company_name: string
      role_name: string
      track: string
      round: string
      result: string
      resume_claim: string
      content_md: string
    }>()
    .catch(() => ({ results: [] }))

  const rawText = `${opts.claim || ''} ${opts.resumeMd || ''}`.toLowerCase()
  const tokens = Array.from(
    new Set(
      rawText
        .replace(/[^\p{L}\p{N}+#.-]+/gu, ' ')
        .split(/\s+/)
        .filter(w => w.length >= 2),
    ),
  ).slice(0, 60)

  const scored = (res.results ?? []).map(row => {
    const hay = `${row.resume_claim || ''} ${row.role_name || ''} ${row.content_md || ''}`.toLowerCase()
    const matched = tokens.filter(t => hay.includes(t))
    return { row, matched }
  })
  scored.sort((a, b) => b.matched.length - a.matched.length)

  const maxCap = gate.unlocked ? Math.min(opts.limit ?? 8, 12) : Math.min(opts.limit ?? 2, 2)
  const hits: MianjingGrillHit[] = scored.slice(0, maxCap).map(({ row, matched }) => ({
    id: row.id,
    company: gate.unlocked ? row.company_name : row.company_name ? `${row.company_name.slice(0, 2)}***` : 'Verified Firm',
    role: row.role_name,
    track: row.track,
    round: row.round,
    result: row.result,
    grilledClaim: row.resume_claim || '',
    questionExcerpt: String(row.content_md || '').slice(0, gate.unlocked ? 420 : 180),
    matchedTokens: matched.slice(0, 8),
  }))

  return {
    unlocked: gate.unlocked,
    userContributions: gate.userContributions,
    requiredContributions: gate.requiredContributions,
    hits,
    ...(gate.unlocked
      ? {}
      : {
          unlockHint:
            'Give-to-Get preview (showing top 2 anonymized matches). Share 1 real interview debrief (/community/mianjing) or have 1 Resume Clinic PR pin accepted to unlock full company names and all deep-dive grill matches.',
        }),
  }
}

export interface StructureRecipe {
  sourceKind: 'snapshot' | 'template'
  sourceId: string
  templateId: string
  lang: string
  paper: 'a4' | 'letter'
  atsTier: string
  archetype: string
  sectionOrder: string[]
  sectionBulletCounts: Record<string, number>
  totalBullets: number
  quantifiedBulletRatio: number
  avgBulletLengthChars: number
  layoutGuidance: string[]
}

export async function reverseEngineerResume(
  env: { DB: D1Database; ASSETS?: Fetcher },
  origin: string,
  opts: { snapshotId?: string; templateId?: string },
): Promise<StructureRecipe | null> {
  let md = ''
  let templateId = opts.templateId?.trim() || ''
  let sourceKind: 'snapshot' | 'template' = 'template'
  let sourceId = templateId

  if (opts.snapshotId?.trim()) {
    const snap = await env.DB
      .prepare('SELECT id, template_id, sanitized_md FROM resume_public_snapshots WHERE id = ?')
      .bind(opts.snapshotId.trim())
      .first<{ id: string; template_id: string; sanitized_md: string }>()
      .catch(() => null)
    if (!snap) return null
    md = snap.sanitized_md || ''
    templateId = snap.template_id || templateId
    sourceKind = 'snapshot'
    sourceId = snap.id
  } else if (templateId && CATALOG[templateId]) {
    if (env.ASSETS) {
      const seed = await templateSeed(env, origin, templateId).catch(() => null)
      md = seed?.content || ''
    }
    sourceKind = 'template'
    sourceId = templateId
  } else {
    return null
  }

  const meta = CATALOG[templateId]
  const lines = md.split(/\r?\n/)
  const sectionOrder: string[] = []
  const sectionBulletCounts: Record<string, number> = {}
  let curSection = 'Header'
  let totalBullets = 0
  let quantifiedBullets = 0
  let totalBulletChars = 0

  for (const raw of lines) {
    const line = raw.trim()
    if (/^##\s+/.test(line)) {
      curSection = line.replace(/^##\s+/, '').replace(/[:#*_`]/g, '').trim() || 'Section'
      if (!sectionOrder.includes(curSection)) {
        sectionOrder.push(curSection)
        sectionBulletCounts[curSection] = 0
      }
      continue
    }
    if (/^[-*•]\s+/.test(line)) {
      const clean = line.replace(/^[-*•]\s+/, '').trim()
      totalBullets++
      sectionBulletCounts[curSection] = (sectionBulletCounts[curSection] ?? 0) + 1
      totalBulletChars += clean.length
      if (/\d+(?:\.\d+)?\s*(?:%|ms|s|x|倍|万|亿|k|m|b|\+|pp|bp)|[$¥€£]\s*\d+/i.test(clean)) {
        quantifiedBullets++
      }
    }
  }

  // Fallback canonical section order when template seed markdown is not available in minimal bindings
  if (sectionOrder.length === 0) {
    const fallbackSections =
      meta?.lang === 'zh'
        ? ['教育背景', '工作经历', '项目经历', '专业技能']
        : meta?.lang === 'ja'
          ? ['職務要約', '職務経歴', '活かせる経験・技術', '自己PR']
          : meta?.lang === 'ko'
            ? ['핵심 역량', '경력 사항', '주요 프로젝트', '기술 스택']
            : meta?.lang === 'de'
              ? ['Berufserfahrung', 'Ausbildung', 'Projekte', 'Kenntnisse & Sprachen']
              : meta?.lang === 'fr'
                ? ['Expériences professionnelles', 'Formation', 'Projets', 'Compétences & Langues']
                : ['Education', 'Experience', 'Projects', 'Technical Skills']
    sectionOrder.push(...fallbackSections)
    for (const sec of fallbackSections) sectionBulletCounts[sec] = sec === 'Experience' || sec === '工作经历' ? 6 : 3
  }

  const atsTier = meta ? getTemplateAtsTier(meta) : 'balanced'
  const quantifiedBulletRatio = totalBullets > 0 ? Math.round((quantifiedBullets / totalBullets) * 100) / 100 : 0
  const avgBulletLengthChars = totalBullets > 0 ? Math.round(totalBulletChars / totalBullets) : 0

  const layoutGuidance: string[] = [
    `Content-free blueprint extracted from ${sourceKind} "${sourceId}" (zero private text copied).`,
    `Follow section order: ${sectionOrder.join(' → ') || 'Header → Experience → Education → Skills'}.`,
    `Target ${totalBullets || 12} concise impact bullets (~${avgBulletLengthChars || 85} chars each) with >=60% quantified metrics (source ratio: ${Math.round(quantifiedBulletRatio * 100)}%).`,
    atsTier === 'strict'
      ? 'Uses Strict Single-Column ATS flow — safe for Workday, Taleo, Greenhouse, and Lever.'
      : 'Visual/Balanced structure — consider One-Source Dual-View PDF export if applying to legacy US ATS portals.',
  ]

  return {
    sourceKind,
    sourceId,
    templateId,
    lang: meta?.lang || 'en',
    paper: meta?.defaultPaper === 'letter' ? 'letter' : 'a4',
    atsTier,
    archetype: meta?.archetype || 'classic-single',
    sectionOrder,
    sectionBulletCounts,
    totalBullets,
    quantifiedBulletRatio,
    avgBulletLengthChars,
    layoutGuidance,
  }
}
