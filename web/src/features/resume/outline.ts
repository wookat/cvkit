// 实时 Markdown 文档大纲解析器（解析 # / ## / ### 标题与 1-based 行号，自动忽略围栏代码块）
import { ICON_NAME_SET } from '../../../../shared/mth/icons'

export interface OutlineNode {
  id: string
  level: 1 | 2 | 3
  title: string
  line: number
}

export function parseMarkdownOutline(md: string): OutlineNode[] {
  if (!md || !md.trim()) return []
  const lines = md.split(/\r?\n/)
  const nodes: OutlineNode[] = []
  let inFence = false

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i].trim()
    if (raw.startsWith('```') || raw.startsWith('~~~')) {
      inFence = !inFence
      continue
    }
    if (inFence) continue

    const m = raw.match(/^(#{1,3})\s+(.+)$/)
    if (!m) continue
    const level = m[1].length as 1 | 2 | 3
    const title = m[2]
      .replace(/!(?:bg|c)\[([^\]]+)\]\([^)]*\)/g, '$1')
      .replace(/==((?:(?!==)[^\n])+?)==(?:\(#[0-9a-fA-F]{3,8}\))?/g, '$1')
      .replace(/\[([^\[\]\n]+)\]\{#[0-9a-fA-F]{3,6}\}/g, '$1')
      .replace(/\bicon:[a-zA-Z0-9_-]+\s*/g, '')
      .replace(/:([a-zA-Z0-9_]+):\s*/g, (m, name: string) =>
        ICON_NAME_SET.has(name.toLowerCase()) ? '' : m,
      )
      .replace(/\*\*|__|`/g, '')
      .replace(/&nbsp;/gi, ' ')
      .replace(/&amp;/gi, '&')
      .replace(/&lt;/gi, '<')
      .replace(/&gt;/gi, '>')
      .replace(/&quot;/gi, '"')
      .replace(/&#39;|&apos;/gi, "'")
      .replace(/\s+/g, ' ')
      .trim()
    if (!title) continue
    nodes.push({
      id: `L${i + 1}`,
      level,
      title,
      line: i + 1,
    })
  }

  return nodes
}
