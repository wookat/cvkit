// 免登录本地 Markdown / 纯文本简历结构化拆分（保留首个 ## 之前的个人信息序言，按 ## 小节归类并剥离 ::: / ||| 指令）
import { migrateLegacyCodeCvMd } from '../../../shared/cvmdMigrate'
import type { SectionKey } from '../../../shared/types'

export interface ParsedMasterItem {
  section: SectionKey
  title: string
  contentMd: string
}

const SECTION_RULES: Array<[SectionKey, RegExp]> = [
  ['education', /教育|学历|学校|education/i],
  ['project', /项目|课题|作品|project/i],
  ['internship', /实习|工作|经历|履历|experience|employment|work/i],
  ['award', /奖|荣誉|证书|竞赛|award|honor|cert/i],
  ['skill', /技能|技术|特长|能力|skill/i],
  ['selfeval', /自我评价|个人总结|简介|summary|about|profile/i],
]

function classifySection(heading: string): SectionKey {
  const clean = heading.trim()
  for (const [sec, re] of SECTION_RULES) {
    if (re.test(clean)) return sec
  }
  return 'other'
}

function stripDirectives(lines: string[]): string {
  return lines
    .filter(l => !/^\s*(?::::|\|\|\|(?:\s|$))/.test(l))
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

export interface ParsedMasterDocument {
  headerMd: string
  items: ParsedMasterItem[]
}

export function parseMarkdownToMasterDocument(raw: string): ParsedMasterDocument {
  const text = migrateLegacyCodeCvMd(String(raw || '').replace(/\r\n?/g, '\n')).trim()
  if (!text) return { headerMd: '', items: [] }

  const lines = text.split('\n')
  const preamble: string[] = []
  const blocks: Array<{ heading: string; lines: string[] }> = []
  let current: { heading: string; lines: string[] } | null = null

  for (const line of lines) {
    const h2 = /^##\s+(.+)$/.exec(line.trim())
    if (h2) {
      if (current) blocks.push(current)
      current = { heading: h2[1].trim(), lines: [] }
    } else if (current) {
      current.lines.push(line)
    } else {
      preamble.push(line)
    }
  }
  if (current) blocks.push(current)

  let headerMd = ''
  const out: ParsedMasterItem[] = []
  if (blocks.length && preamble.length) {
    const preBody = stripDirectives(preamble)
    if (preBody) headerMd = preBody
  }

  for (const blk of blocks) {
    const body = stripDirectives(blk.lines)
    if (!body) continue
    const sec = classifySection(blk.heading)
    const firstBold = /\*\*([^*]{2,40})\*\*/.exec(body)?.[1]?.trim()
    const title = firstBold && (sec === 'internship' || sec === 'project') ? firstBold : blk.heading
    out.push({ section: sec, title: title.slice(0, 60), contentMd: body })
  }

  if (!out.length) {
    const fallbackBody = stripDirectives(lines)
    if (fallbackBody) {
      out.push({ section: 'other', title: '导入简历正文', contentMd: fallbackBody })
    }
  }
  return { headerMd, items: out }
}

export function parseMarkdownToMasterItems(raw: string): ParsedMasterItem[] {
  const doc = parseMarkdownToMasterDocument(raw)
  if (!doc.headerMd) return doc.items
  const h1 = /^#\s+(.+)$/m.exec(doc.headerMd)?.[1]?.trim()
  return [
    {
      section: 'other',
      title: (h1 ? `${h1} · 基本信息` : '基本信息').slice(0, 60),
      contentMd: doc.headerMd,
    },
    ...doc.items,
  ]
}
