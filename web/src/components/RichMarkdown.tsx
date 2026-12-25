// 全站共享安全 GFM + CVMD 1.0 Markdown 渲染器（纯 React JSX，零 dangerouslySetInnerHTML，Figma UI3 零投影高密度风格）
import { useState, type ReactNode } from 'react'
import { Icon } from '../design-system'

export type TableAlign = 'left' | 'center' | 'right'

export interface ListItemNode {
  text: string
  indent: number
  ordered: boolean
  marker?: string
  checked?: boolean | null
}

export type MarkdownBlock =
  | { type: 'heading'; level: number; text: string }
  | { type: 'code'; lang: string; code: string }
  | { type: 'table'; headers: string[]; aligns: TableAlign[]; rows: string[][] }
  | { type: 'blockquote'; blocks: MarkdownBlock[] }
  | { type: 'list'; items: ListItemNode[] }
  | { type: 'hr' }
  | { type: 'cvmd_marker'; label: string }
  | { type: 'paragraph'; text: string }

export type InlineToken =
  | { type: 'text'; value: string }
  | { type: 'code'; value: string }
  | { type: 'link'; label: InlineToken[]; href: string; external: boolean }
  | { type: 'bold_italic'; children: InlineToken[] }
  | { type: 'bold'; children: InlineToken[] }
  | { type: 'italic'; children: InlineToken[] }
  | { type: 'strike'; children: InlineToken[] }
  | { type: 'highlight'; children: InlineToken[] }
  | { type: 'cvmd_icon'; name: string }

const KNOWN_CVMD_ICONS = new Set([
  'mail',
  'email',
  'phone',
  'tel',
  'github',
  'linkedin',
  'globe',
  'web',
  'blog',
  'site',
  'location',
  'map-pin',
  'city',
  'link',
  'briefcase',
  'work',
  'award',
  'star',
  'check',
  'wechat',
  'user',
  'calendar',
  'book',
  'code',
  'graduation',
])

const CVMD_MARKER_LABELS: Record<string, string> = {
  header: '页眉区块',
  cols: '多栏排版',
  main: '正文区域',
  head: '页眉区块',
  headstart: '页眉区块 · 开始',
  headend: '页眉区块 · 结束',
  row: '多栏排版',
  start: '多栏排版 · 开始',
  col: '分栏分隔',
  end: '区块结束',
  pagebreak: '手动分页符',
}

export function sanitizeHref(raw: string): { href: string; external: boolean } | null {
  const trimmed = raw.trim()
  if (!trimmed) return null
  // 严禁协议相对 URL（//evil.com 或 /\evil.com）逃逸站内链接判定
  if (/^\/[\\/]/.test(trimmed)) return null
  if (trimmed.startsWith('/') || trimmed.startsWith('#')) {
    return { href: trimmed, external: false }
  }
  if (/^https?:\/\//i.test(trimmed)) {
    return { href: trimmed, external: true }
  }
  if (/^mailto:/i.test(trimmed)) {
    return { href: trimmed, external: false }
  }
  return null
}

function splitTableRow(line: string): string[] {
  let s = line.trim()
  if (s.startsWith('|')) s = s.slice(1)
  if (s.endsWith('|') && !s.endsWith('\\|')) s = s.slice(0, -1)

  const cells: string[] = []
  let cur = ''
  let inCode = false
  for (let i = 0; i < s.length; i++) {
    const ch = s[i]
    if (ch === '\\' && i + 1 < s.length && s[i + 1] === '|') {
      cur += '|'
      i++
      continue
    }
    if (ch === '`') {
      inCode = !inCode
      cur += ch
      continue
    }
    if (ch === '|' && !inCode) {
      cells.push(cur.trim())
      cur = ''
      continue
    }
    cur += ch
  }
  cells.push(cur.trim())
  return cells
}

function parseTableSeparator(line: string): TableAlign[] | null {
  const trimmed = line.trim()
  if (!trimmed.includes('|') && !/^:?-{3,}:?$/.test(trimmed)) return null
  const rawCells = splitTableRow(trimmed)
  if (rawCells.length < 2) return null
  const aligns: TableAlign[] = []
  for (const cell of rawCells) {
    const c = cell.trim()
    if (!/^:?-{2,}:?$/.test(c)) return null
    if (c.startsWith(':') && c.endsWith(':')) aligns.push('center')
    else if (c.endsWith(':')) aligns.push('right')
    else aligns.push('left')
  }
  return aligns
}

function isHorizontalRule(line: string): boolean {
  const t = line.trim()
  return /^(\*{3,}|-{3,}|_{3,})$/.test(t.replace(/\s+/g, '')) && t.length >= 3
}

function matchListLine(line: string): ListItemNode | null {
  const expanded = line.replace(/\t/g, '  ')
  const m = expanded.match(/^(\s*)(?:([-*+•])|(\d+[.)]))\s+(.*)$/)
  if (!m) return null
  const indent = Math.min(3, Math.floor((m[1] ?? '').length / 2))
  const ordered = Boolean(m[3])
  let rest = m[4] ?? ''
  let checked: boolean | null = null
  const taskMatch = rest.match(/^\[([ xX])\]\s+(.*)$/)
  if (taskMatch) {
    checked = taskMatch[1].toLowerCase() === 'x'
    rest = taskMatch[2] ?? ''
  }
  return {
    text: rest,
    indent,
    ordered,
    marker: m[3],
    checked,
  }
}

function matchCvmdMarker(line: string): string | null {
  const m = line.trim().match(/^:::\s*([a-zA-Z0-9_-]+)(?:\s+(.*))?$/)
  if (!m) return null
  const key = m[1].toLowerCase()
  const base = CVMD_MARKER_LABELS[key]
  if (!base) return null
  const extra = (m[2] ?? '').trim()
  return extra ? `${base} (${extra})` : base
}

export function parseMarkdownBlocks(input: string, depth = 0): MarkdownBlock[] {
  const normalized = input.replace(/\r\n?/g, '\n')
  if (depth >= 8) return normalized.trim() ? [{ type: 'paragraph', text: normalized.trim() }] : []
  const lines = normalized.split('\n')
  const blocks: MarkdownBlock[] = []
  let i = 0

  const isBlockStart = (idx: number): boolean => {
    if (idx >= lines.length) return true
    const line = lines[idx] ?? ''
    const trimmed = line.trim()
    if (!trimmed) return true
    if (/^(`{3,}|~{3,})/.test(trimmed)) return true
    if (/^#{1,6}\s+/.test(trimmed)) return true
    if (isHorizontalRule(trimmed)) return true
    if (/^>\s?/.test(trimmed)) return true
    if (matchListLine(line)) return true
    if (matchCvmdMarker(line)) return true
    if (idx + 1 < lines.length && trimmed.includes('|') && parseTableSeparator(lines[idx + 1] ?? '') !== null) {
      return true
    }
    return false
  }

  while (i < lines.length) {
    const raw = lines[i] ?? ''
    const trimmed = raw.trim()

    if (!trimmed) {
      i++
      continue
    }

    // 1. Fenced code block (``` or ~~~), resilient to unclosed fences while streaming
    const fenceMatch = trimmed.match(/^(`{3,}|~{3,})\s*([^\s`~]*)/)
    if (fenceMatch) {
      const fenceChar = fenceMatch[1][0]
      const fenceLen = fenceMatch[1].length
      const lang = (fenceMatch[2] ?? '').trim()
      const codeLines: string[] = []
      i++
      const closeRe = new RegExp(`^\\s*${fenceChar}{${fenceLen},}\\s*$`)
      while (i < lines.length && !closeRe.test(lines[i] ?? '')) {
        codeLines.push(lines[i] ?? '')
        i++
      }
      if (i < lines.length) i++
      blocks.push({ type: 'code', lang, code: codeLines.join('\n') })
      continue
    }

    // 2. GFM Pipe Table
    if (trimmed.includes('|') && i + 1 < lines.length) {
      const aligns = parseTableSeparator(lines[i + 1] ?? '')
      if (aligns) {
        const headers = splitTableRow(raw)
        i += 2
        const rows: string[][] = []
        while (i < lines.length) {
          const rowLine = lines[i] ?? ''
          if (!rowLine.trim() || !rowLine.includes('|')) break
          if (/^(`{3,}|~{3,}|#{1,6}\s+|>\s?)/.test(rowLine.trim())) break
          rows.push(splitTableRow(rowLine))
          i++
        }
        blocks.push({ type: 'table', headers, aligns, rows })
        continue
      }
    }

    // 3. Heading H1-H6
    const hMatch = trimmed.match(/^(#{1,6})\s+(.*)$/)
    if (hMatch) {
      blocks.push({ type: 'heading', level: hMatch[1].length, text: hMatch[2].replace(/\s+#+\s*$/, '').trim() })
      i++
      continue
    }

    // 4. Horizontal Rule
    if (isHorizontalRule(trimmed)) {
      blocks.push({ type: 'hr' })
      i++
      continue
    }

    // 5. CVMD Marker
    const marker = matchCvmdMarker(raw)
    if (marker) {
      blocks.push({ type: 'cvmd_marker', label: marker })
      i++
      continue
    }

    // 6. Blockquote
    if (/^>\s?/.test(trimmed)) {
      const quoteLines: string[] = []
      while (i < lines.length && /^\s*>\s?/.test(lines[i] ?? '')) {
        quoteLines.push((lines[i] ?? '').replace(/^\s*>\s?/, ''))
        i++
      }
      blocks.push({ type: 'blockquote', blocks: parseMarkdownBlocks(quoteLines.join('\n'), depth + 1) })
      continue
    }

    // 7. Lists (ordered / unordered / task / nested)
    const firstList = matchListLine(raw)
    if (firstList) {
      const items: ListItemNode[] = [firstList]
      i++
      while (i < lines.length) {
        const nextLine = lines[i] ?? ''
        if (!nextLine.trim()) {
          // Allow single blank line only if next non-empty line continues list
          if (i + 1 < lines.length && matchListLine(lines[i + 1] ?? '')) {
            i++
            continue
          }
          break
        }
        const item = matchListLine(nextLine)
        if (item) {
          items.push(item)
          i++
          continue
        }
        // Continuation line indented under previous list item
        if (/^\s{2,}\S/.test(nextLine) && !isBlockStart(i)) {
          const prev = items[items.length - 1]
          if (prev) prev.text = `${prev.text}\n${nextLine.trim()}`
          i++
          continue
        }
        break
      }
      blocks.push({ type: 'list', items })
      continue
    }

    // 8. Paragraph
    const paraLines: string[] = [trimmed]
    i++
    while (i < lines.length && !isBlockStart(i)) {
      paraLines.push((lines[i] ?? '').trim())
      i++
    }
    blocks.push({ type: 'paragraph', text: paraLines.join('\n') })
  }

  return blocks
}

export function parseInlineTokens(text: string, depth = 0, inLink = false): InlineToken[] {
  if (!text || depth > 5) return text ? [{ type: 'text', value: text }] : []
  const tokens: InlineToken[] = []
  let i = 0
  let buf = ''
  const maxScanWindow = 600

  const flush = () => {
    if (buf) {
      tokens.push({ type: 'text', value: buf })
      buf = ''
    }
  }

  while (i < text.length) {
    const ch = text[i]

    // Escaped markdown punctuation
    if (ch === '\\' && i + 1 < text.length && /[\\`*_{}[\]()#+\-.!|~:=]/.test(text[i + 1])) {
      buf += text[i + 1]
      i += 2
      continue
    }

    // Inline code with single or multi-backticks (supports `` `nested` ``)
    if (ch === '`') {
      let ticks = 1
      while (i + ticks < text.length && text[i + ticks] === '`') ticks++
      const delim = '`'.repeat(ticks)
      const closeIdx = text.indexOf(delim, i + ticks)
      if (closeIdx !== -1) {
        flush()
        let inner = text.slice(i + ticks, closeIdx)
        if (ticks > 1 && inner.startsWith(' ') && inner.endsWith(' ') && inner.trim().length > 0) {
          inner = inner.slice(1, -1)
        }
        tokens.push({ type: 'code', value: inner })
        i = closeIdx + ticks
        continue
      }
    }

    // Markdown link [label](url)（禁止嵌套 <a>，且限制扫描窗口防止 O(N^2) 退化）
    if (ch === '[' && !inLink) {
      let bracketDepth = 1
      let j = i + 1
      const maxLabelEnd = Math.min(text.length, i + maxScanWindow)
      while (j < maxLabelEnd && bracketDepth > 0) {
        if (text[j] === '\\') {
          j += 2
          continue
        }
        if (text[j] === '[') bracketDepth++
        else if (text[j] === ']') bracketDepth--
        j++
      }
      if (bracketDepth === 0 && text[j] === '(') {
        let parenDepth = 1
        let k = j + 1
        const maxUrlEnd = Math.min(text.length, j + 1024)
        while (k < maxUrlEnd && parenDepth > 0) {
          if (text[k] === '\\') {
            k += 2
            continue
          }
          if (text[k] === '(') parenDepth++
          else if (text[k] === ')') parenDepth--
          k++
        }
        if (parenDepth === 0) {
          const rawLabel = text.slice(i + 1, j - 1)
          const rawHref = text.slice(j + 1, k - 1).replace(/\s+"[^"]*"$/, '')
          const safe = sanitizeHref(rawHref)
          flush()
          if (safe) {
            tokens.push({
              type: 'link',
              label: parseInlineTokens(rawLabel, depth + 1, true),
              href: safe.href,
              external: safe.external,
            })
          } else {
            tokens.push(...parseInlineTokens(rawLabel, depth + 1, inLink))
          }
          i = k
          continue
        }
      }
    }

    // Bold + Italic ***...***
    if (text.startsWith('***', i) && text[i + 3] && !/\s/.test(text[i + 3])) {
      const end = text.indexOf('***', i + 3)
      if (end > i + 3 && end - i <= maxScanWindow) {
        flush()
        tokens.push({ type: 'bold_italic', children: parseInlineTokens(text.slice(i + 3, end), depth + 1, inLink) })
        i = end + 3
        continue
      }
    }

    // Bold **...**
    if (text.startsWith('**', i) && text[i + 2] && !/\s/.test(text[i + 2])) {
      const end = text.indexOf('**', i + 2)
      if (end > i + 2 && end - i <= maxScanWindow) {
        flush()
        tokens.push({ type: 'bold', children: parseInlineTokens(text.slice(i + 2, end), depth + 1, inLink) })
        i = end + 2
        continue
      }
    }

    // Strikethrough ~~...~~
    if (text.startsWith('~~', i) && text[i + 2] && !/\s/.test(text[i + 2])) {
      const end = text.indexOf('~~', i + 2)
      if (end > i + 2 && end - i <= maxScanWindow) {
        flush()
        tokens.push({ type: 'strike', children: parseInlineTokens(text.slice(i + 2, end), depth + 1, inLink) })
        i = end + 2
        continue
      }
    }

    // CVMD Highlight ==...==
    if (text.startsWith('==', i) && text[i + 2] && !/\s/.test(text[i + 2])) {
      const end = text.indexOf('==', i + 2)
      if (end > i + 2 && end - i <= maxScanWindow) {
        flush()
        tokens.push({ type: 'highlight', children: parseInlineTokens(text.slice(i + 2, end), depth + 1, inLink) })
        i = end + 2
        continue
      }
    }

    // Italic *...* (avoid breaking arithmetic like 2 * 3)
    if (ch === '*' && text[i + 1] !== '*' && text[i + 1] && !/\s/.test(text[i + 1])) {
      let end = i + 1
      let found = -1
      const maxEnd = Math.min(text.length, i + maxScanWindow)
      while (end < maxEnd) {
        if (text[end] === '*' && text[end - 1] !== '\\' && text[end + 1] !== '*' && !/\s/.test(text[end - 1])) {
          found = end
          break
        }
        end++
      }
      if (found > i + 1) {
        flush()
        tokens.push({ type: 'italic', children: parseInlineTokens(text.slice(i + 1, found), depth + 1, inLink) })
        i = found + 1
        continue
      }
    }

    // CVMD icon :name:
    if (ch === ':' && (i === 0 || /[\s([（|·、，。；：]/.test(text[i - 1]))) {
      const m = text.slice(i, i + 22).match(/^:([a-z][a-z0-9-]{1,16}):/)
      if (m && KNOWN_CVMD_ICONS.has(m[1])) {
        flush()
        tokens.push({ type: 'cvmd_icon', name: m[1] })
        i += m[0].length
        continue
      }
    }

    buf += ch
    i++
  }

  flush()
  return tokens
}

export function stripMarkdownForPreview(md: string): string {
  return md
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/^:::\s*[^\n]+$/gm, '')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/(\*\*\*|\*\*|~~|==|`)/g, '')
    .replace(/(^|\s)\*([^*\n]+)\*(?=\s|$|[,.!?;:，。！？；：])/g, '$1$2')
    .replace(/^[-*+•]\s+/gm, '· ')
    .replace(/\s+/g, ' ')
    .trim()
}

function renderInline(tokens: InlineToken[], keyPrefix: string): ReactNode[] {
  return tokens.map((tok, idx) => {
    const k = `${keyPrefix}_${idx}`
    switch (tok.type) {
      case 'text':
        return tok.value
      case 'code':
        return (
          <code
            key={k}
            className="px-1.5 py-[1px] rounded-[var(--radius-sm)] bg-[var(--surface-hover)] border border-[var(--border-default)] font-studio-mono text-[11px] text-[var(--ink-primary)]"
          >
            {tok.value}
          </code>
        )
      case 'bold_italic':
        return (
          <strong key={k} className="font-semibold italic text-[var(--ink-primary)]">
            {renderInline(tok.children, k)}
          </strong>
        )
      case 'bold':
        return (
          <strong key={k} className="font-semibold text-[var(--ink-primary)]">
            {renderInline(tok.children, k)}
          </strong>
        )
      case 'italic':
        return (
          <em key={k} className="italic text-[var(--ink-primary)]">
            {renderInline(tok.children, k)}
          </em>
        )
      case 'strike':
        return (
          <del key={k} className="line-through text-[var(--ink-muted)]">
            {renderInline(tok.children, k)}
          </del>
        )
      case 'highlight':
        return (
          <mark
            key={k}
            className="px-1 py-[1px] rounded-[var(--radius-sm)] bg-[var(--accent-soft)] text-[var(--accent-fg)] font-medium"
          >
            {renderInline(tok.children, k)}
          </mark>
        )
      case 'cvmd_icon':
        return (
          <span
            key={k}
            className="inline-flex items-center px-1.5 py-[1px] rounded-[var(--radius-sm)] bg-[var(--accent-soft)] text-[var(--accent-fg)] font-studio-mono text-[11px] align-baseline"
          >
            :{tok.name}:
          </span>
        )
      case 'link':
        return (
          <a
            key={k}
            href={tok.href}
            target={tok.external ? '_blank' : undefined}
            rel={tok.external ? 'noopener noreferrer' : undefined}
            className="text-[var(--accent-fg)] underline underline-offset-2 hover:opacity-80 break-all"
          >
            {renderInline(tok.label, k)}
          </a>
        )
      default:
        return null
    }
  })
}

function renderMultilineInline(text: string, keyPrefix: string): ReactNode {
  const lines = text.split('\n')
  if (lines.length === 1) return renderInline(parseInlineTokens(text), keyPrefix)
  return lines.map((line, i) => (
    <span key={`${keyPrefix}_l_${i}`}>
      {i > 0 && <br />}
      {renderInline(parseInlineTokens(line), `${keyPrefix}_l_${i}`)}
    </span>
  ))
}

function CodeBlockView({ lang, code }: { lang: string; code: string }) {
  const [copied, setCopied] = useState(false)

  const handleCopy = () => {
    void navigator.clipboard
      ?.writeText(code)
      .then(() => {
        setCopied(true)
        setTimeout(() => setCopied(false), 1600)
      })
      .catch(() => {})
  }

  return (
    <div className="rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-card)] overflow-hidden my-1.5">
      <div className="h-7 px-2.5 flex items-center justify-between gap-2 bg-[var(--surface-subtle)] border-b border-[var(--border-default)]">
        <span className="font-studio-mono text-[11px] font-medium text-[var(--ink-muted)] truncate">
          {lang || 'code'}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 px-1.5 h-5 rounded-[var(--radius-sm)] text-[11px] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-hover)] cursor-pointer transition-colors"
        >
          <Icon name={copied ? 'check' : 'copy'} size={12} />
          <span>{copied ? '已复制' : '复制'}</span>
        </button>
      </div>
      <pre className="p-2.5 overflow-x-auto font-studio-mono text-[12px] leading-[1.6] text-[var(--ink-primary)] m-0">
        <code>{code}</code>
      </pre>
    </div>
  )
}

const ALIGN_CLS: Record<TableAlign, string> = {
  left: 'text-left',
  center: 'text-center',
  right: 'text-right',
}

function renderBlocks(blocks: MarkdownBlock[], keyPrefix: string, compact: boolean): ReactNode[] {
  return blocks.map((block, idx) => {
    const k = `${keyPrefix}_b_${idx}`
    switch (block.type) {
      case 'heading': {
        const sizeCls =
          block.level <= 2
            ? compact
              ? 'text-[13px] font-semibold pt-1.5 pb-0.5'
              : 'text-[14px] font-semibold pt-2 pb-0.5'
            : 'text-[13px] font-semibold pt-1'
        return (
          <div key={k} className={`${sizeCls} text-[var(--ink-primary)] leading-snug`}>
            {renderInline(parseInlineTokens(block.text), k)}
          </div>
        )
      }
      case 'hr':
        return <hr key={k} className="border-0 border-t border-[var(--border-default)] my-2" />
      case 'cvmd_marker':
        return (
          <div key={k} className="py-0.5">
            <span className="inline-flex items-center px-2 py-0.5 rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--surface-subtle)] font-studio-mono text-[11px] text-[var(--ink-secondary)]">
              {block.label}
            </span>
          </div>
        )
      case 'code':
        return <CodeBlockView key={k} lang={block.lang} code={block.code} />
      case 'table': {
        const colCount = Math.max(block.headers.length, block.aligns.length)
        return (
          <div
            key={k}
            className="my-1.5 overflow-x-auto rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-card)]"
          >
            <table className="w-full border-collapse text-[12px] leading-[1.5] tabular-nums">
              <thead>
                <tr className="bg-[var(--surface-subtle)] border-b border-[var(--border-default)]">
                  {Array.from({ length: colCount }).map((_, ci) => {
                    const align = block.aligns[ci] ?? 'left'
                    return (
                      <th
                        key={`${k}_h_${ci}`}
                        className={`px-2.5 py-1.5 font-semibold text-[var(--ink-primary)] whitespace-nowrap ${ALIGN_CLS[align]}`}
                      >
                        {renderInline(parseInlineTokens(block.headers[ci] ?? ''), `${k}_h_${ci}`)}
                      </th>
                    )
                  })}
                </tr>
              </thead>
              <tbody>
                {block.rows.map((row, ri) => (
                  <tr
                    key={`${k}_r_${ri}`}
                    className={ri < block.rows.length - 1 ? 'border-b border-[var(--border-default)]' : ''}
                  >
                    {Array.from({ length: colCount }).map((_, ci) => {
                      const align = block.aligns[ci] ?? 'left'
                      return (
                        <td
                          key={`${k}_c_${ri}_${ci}`}
                          className={`px-2.5 py-1.5 text-[var(--ink-secondary)] align-top ${ALIGN_CLS[align]}`}
                        >
                          {renderInline(parseInlineTokens(row[ci] ?? ''), `${k}_c_${ri}_${ci}`)}
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      }
      case 'blockquote':
        return (
          <blockquote
            key={k}
            className="my-1.5 border-l-2 border-[var(--accent-fg)] bg-[var(--surface-subtle)]/50 rounded-r-[var(--radius-sm)] pl-3 pr-2 py-1.5 space-y-1 text-[var(--ink-secondary)]"
          >
            {renderBlocks(block.blocks, `${k}_q`, compact)}
          </blockquote>
        )
      case 'list':
        return (
          <div key={k} className="space-y-1 my-1">
            {block.items.map((item, ii) => {
              const padStyle = item.indent > 0 ? { paddingLeft: `${item.indent * 14}px` } : undefined
              return (
                <div key={`${k}_li_${ii}`} style={padStyle} className="flex items-start gap-1.5">
                  {item.checked !== null && item.checked !== undefined ? (
                    <span
                      aria-hidden="true"
                      className={`mt-[3px] w-3.5 h-3.5 rounded-[var(--radius-sm)] border inline-flex items-center justify-center shrink-0 ${
                        item.checked
                          ? 'bg-[var(--accent-fg)] border-[var(--accent-fg)] text-[var(--action-primary-fg)]'
                          : 'border-[var(--border-strong)] bg-[var(--surface-card)]'
                      }`}
                    >
                      {item.checked && <Icon name="check" size={12} />}
                    </span>
                  ) : item.ordered ? (
                    <span className="font-studio-mono text-[11px] font-semibold text-[var(--accent-fg)] shrink-0 mt-[2px] min-w-[16px]">
                      {item.marker || `${ii + 1}.`}
                    </span>
                  ) : (
                    <span className="mt-[8px] w-1.5 h-1.5 rounded-full bg-[var(--accent-fg)] shrink-0" />
                  )}
                  <span className="flex-1 min-w-0">
                    {renderMultilineInline(item.text, `${k}_li_${ii}`)}
                  </span>
                </div>
              )
            })}
          </div>
        )
      case 'paragraph':
        return (
          <p key={k} className="m-0">
            {renderMultilineInline(block.text, k)}
          </p>
        )
      default:
        return null
    }
  })
}

export default function RichMarkdown({
  text,
  compact = false,
  className = '',
}: {
  text: string
  compact?: boolean
  className?: string
}) {
  const blocks = parseMarkdownBlocks(text)
  return (
    <div
      className={`space-y-2 ${compact ? 'text-[12px] leading-[1.6]' : 'text-[13px] leading-[1.65]'} text-[var(--ink-primary)] break-words ${className}`}
    >
      {renderBlocks(blocks, 'rm', compact)}
    </div>
  )
}
