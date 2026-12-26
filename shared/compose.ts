// 同构简历 Markdown 合成与皮肤路径工具（前后端 / MCP 共用，原生输出 CVMD 1.0）
import { migrateLegacyCodeCvMd } from './cvmdMigrate'
import { SECTION_KEYS } from './schemas'
import type { VariantKind } from './types'

export const SECTION_TITLE: Record<string, string> = {
  education: '教育背景',
  work: '工作经历',
  internship: '实习经历',
  research: '科研与学术',
  project: '项目经历',
  award: '奖项荣誉',
  skill: '专业技能',
  selfeval: '自我评价',
  other: '其他',
}

export interface ComposeItem {
  section: string
  title: string
  period?: string
  contentMd: string
  ord?: number
}

const SINGLE_COL_SECTIONS = new Set(['skill', 'award', 'selfeval', 'other'])

function formatHeaderBlock(headerMd: string, fallbackTitle: string): string {
  const clean = migrateLegacyCodeCvMd(headerMd.trim())
  if (!clean) return `# ${fallbackTitle.trim() || '我的大简历'}`
  if (/^:::\s*header\b/i.test(clean)) return clean
  return `::: header\n${clean}\n:::`
}

export function composeResumeMd(opts: {
  title: string
  headLine?: string
  items: ComposeItem[]
}): string {
  const { title, headLine = '', items } = opts
  const ordered = items.some(it => typeof it.ord === 'number')
    ? [...items].sort((a, b) => (a.ord ?? 0) - (b.ord ?? 0))
    : items
  const sections = new Map<string, ComposeItem[]>()
  for (const it of ordered) {
    const arr = sections.get(it.section) ?? []
    arr.push(it)
    sections.set(it.section, arr)
  }
  const cleanHead = migrateLegacyCodeCvMd(headLine.trim())
  const parts: string[] = []
  if (cleanHead && /^:::\s*header\b/i.test(cleanHead)) {
    parts.push(cleanHead)
  } else {
    parts.push(`## ${title}`)
    if (cleanHead) parts.push(cleanHead)
  }
  for (const [sec, arr] of sections) {
    const secHeading = SECTION_TITLE[sec] ?? sec
    parts.push(`\n## ${secHeading}`)
    for (const it of arr) {
      const body = migrateLegacyCodeCvMd(it.contentMd.trim())
      const period = (it.period ?? '').trim()
      if (body.includes(':::') || body.includes('||')) {
        parts.push(body)
      } else if (SINGLE_COL_SECTIONS.has(sec)) {
        // 技能/奖项/自评条目保持整行单栏排版，避免被挤压成窄右栏
        if (it.title.trim() && it.title.trim() !== secHeading && !body.startsWith('-')) {
          parts.push(`**${it.title.trim()}**`, body)
        } else {
          parts.push(body)
        }
      } else if (period) {
        parts.push(`{72L 28R} **${it.title.trim()}** || ${period}`)
        if (body) parts.push(body)
      } else {
        const isSinglePlainLine =
          body.length > 0 &&
          !body.includes('\n') &&
          !/^(?:#{1,6}\s|-\s|\d+\.\s|>|\||```|:::)/.test(body) &&
          !body.includes('![')
        if (isSinglePlainLine) {
          parts.push(`**${it.title}** || ${body}`)
        } else {
          parts.push('::: cols', `**${it.title}**`, '|||', body, ':::')
        }
      }
    }
  }
  return parts.join('\n')
}

export interface ComposeMasterItemInput {
  id: string
  section: string
  title: string
  period?: string
  unified?: boolean
  sort?: number
}

export interface ComposeMasterVariantInput {
  id: string
  label: string
  kind?: VariantKind
  contentMd: string
}

export interface MasterItemLineRange {
  startLine: number
  endLine: number
  sectionLine: number
}

export interface ComposedMasterResume {
  md: string
  itemLineRanges: Record<string, MasterItemLineRange>
}

export function composeMasterResumeWithLineMap(opts: {
  masterName: string
  headerMd?: string
  items: ComposeMasterItemInput[]
  variantsByItem: Record<string, ComposeMasterVariantInput[]>
  mode: 'primary' | 'all_branches'
  selectedVariantByItem?: Record<string, string>
}): ComposedMasterResume {
  const { masterName, headerMd = '', items, variantsByItem, mode, selectedVariantByItem } = opts
  const lines: string[] = []
  const pushText = (chunk: string) => {
    const split = chunk.split('\n')
    for (const s of split) lines.push(s)
  }

  pushText(formatHeaderBlock(headerMd, masterName))
  const itemLineRanges: Record<string, MasterItemLineRange> = {}

  const grouped = new Map<string, ComposeMasterItemInput[]>()
  for (const sec of SECTION_KEYS) grouped.set(sec, [])
  for (const it of items) {
    const key = grouped.has(it.section) ? it.section : 'other'
    grouped.get(key)!.push(it)
  }

  for (const [sec, list] of grouped) {
    if (!list.length) continue
    const sorted = [...list].sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0))
    const secHeading = SECTION_TITLE[sec] ?? sec
    lines.push('')
    const sectionLine = lines.length
    lines.push(`## ${secHeading}`)

    for (const it of sorted) {
      const vs = variantsByItem[it.id] ?? []
      const period = (it.period ?? '').trim()
      const title = it.title.trim()

      if (mode === 'all_branches' && vs.length > 0) {
        lines.push('')
        const startLine = lines.length
        if (period) {
          pushText(`{72L 28R} **${title}** || ${period}`)
        } else if (title && (!SINGLE_COL_SECTIONS.has(sec) || title !== secHeading)) {
          pushText(`**${title}**`)
        }
        for (const v of vs) {
          const tag = v.kind === 'origin' ? `[母本 · ${v.label}]` : `[分支 · ${v.label}]`
          const body = migrateLegacyCodeCvMd(v.contentMd.trim())
          pushText(`> **${tag}**`)
          if (body) pushText(body)
        }
        itemLineRanges[it.id] = {
          startLine,
          endLine: Math.max(startLine, lines.length - 1),
          sectionLine,
        }
        continue
      }

      const preferredId = selectedVariantByItem?.[it.id]
      const chosen =
        (preferredId ? vs.find(v => v.id === preferredId) : undefined) ??
        vs.find(v => v.kind === 'origin') ??
        vs[0]
      const body = migrateLegacyCodeCvMd((chosen?.contentMd ?? '').trim())
      const startLine = lines.length

      if (body && (body.includes(':::') || body.includes('||'))) {
        pushText(body)
      } else if (period) {
        pushText(`{72L 28R} **${title}** || ${period}`)
        if (body) pushText(body)
      } else if (SINGLE_COL_SECTIONS.has(sec)) {
        if (title && title !== secHeading && !body.startsWith('-')) {
          pushText(`**${title}**`)
        }
        if (body) pushText(body)
      } else {
        if (title) pushText(`**${title}**`)
        if (body) pushText(body)
      }

      const endLine = Math.max(startLine, lines.length - 1)
      itemLineRanges[it.id] = { startLine, endLine, sectionLine }
    }
  }

  return { md: lines.join('\n'), itemLineRanges }
}

export function composeMasterResumeMd(opts: {
  masterName: string
  headerMd?: string
  items: ComposeMasterItemInput[]
  variantsByItem: Record<string, ComposeMasterVariantInput[]>
  mode: 'primary' | 'all_branches'
  selectedVariantByItem?: Record<string, string>
}): string {
  return composeMasterResumeWithLineMap(opts).md
}

export function pickNeutralPaperOpts(raw?: Record<string, unknown> | null): Record<string, unknown> {
  if (!raw || typeof raw !== 'object') return {}
  const out: Record<string, unknown> = {}
  if (raw.paperSize === 'a4' || raw.paperSize === 'letter') out.paperSize = raw.paperSize
  if (typeof raw.atsBlind === 'boolean') out.atsBlind = raw.atsBlind
  if (typeof raw.justify === 'boolean') out.justify = raw.justify
  return out
}

export function skinHref(templateId: string): string {
  return `/css/style_${templateId.replace(/^cv-/, '')}.css`
}

export function coverHref(templateId: string, slug?: string): string {
  const base = (slug || `cv-${templateId.replace(/^cv-/, '')}`).replace(/_/g, '-')
  return `/covers/${base}.webp`
}
