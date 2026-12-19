// 同构简历 Markdown 合成与皮肤路径工具（前后端 / MCP 共用）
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
  const parts: string[] = [`## ${title}`]
  if (headLine.trim()) parts.push('::: start', headLine.trim(), '::: end')
  for (const [sec, arr] of sections) {
    parts.push(`\n## ${SECTION_TITLE[sec] ?? sec}`)
    for (const it of arr) {
      const body = it.contentMd.trim()
      if (body.includes(':::')) parts.push(body)
      else parts.push('::: start', `**${it.title}**`, ':::', body, '::: end')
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
