// 同构简历 Markdown 合成与皮肤路径工具（前后端 / MCP 共用，原生输出 CVMD 1.0）
import { migrateLegacyCodeCvMd } from './cvmdMigrate'

export const SECTION_TITLE: Record<string, string> = {
  education: '教育背景',
  internship: '实习经历',
  project: '项目经历',
  award: '奖项荣誉',
  skill: '专业技能',
  selfeval: '自我评价',
  other: '其他',
}

export interface ComposeItem {
  section: string
  title: string
  contentMd: string
  ord?: number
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
  const SINGLE_COL_SECTIONS = new Set(['skill', 'award', 'selfeval', 'other'])
  const parts: string[] = [`## ${title}`]
  if (headLine.trim()) parts.push(migrateLegacyCodeCvMd(headLine.trim()))
  for (const [sec, arr] of sections) {
    const secHeading = SECTION_TITLE[sec] ?? sec
    parts.push(`\n## ${secHeading}`)
    for (const it of arr) {
      const body = migrateLegacyCodeCvMd(it.contentMd.trim())
      if (body.includes(':::') || body.includes('||')) {
        parts.push(body)
      } else if (SINGLE_COL_SECTIONS.has(sec)) {
        // 技能/奖项/自评条目保持整行单栏排版，避免被挤压成窄右栏
        if (it.title.trim() && it.title.trim() !== secHeading && !body.startsWith('-')) {
          parts.push(`**${it.title.trim()}**`, body)
        } else {
          parts.push(body)
        }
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

export function skinHref(templateId: string): string {
  return `/css/style_${templateId.replace(/^cv-/, '')}.css`
}

export function coverHref(templateId: string, slug?: string): string {
  const base = (slug || `cv-${templateId.replace(/^cv-/, '')}`).replace(/_/g, '-')
  return `/covers/${base}.webp`
}
