// Zero-dependency Edge HTML -> GitHub-Flavored Markdown converter for AI search & coding agents (Accept: text/markdown)

export function prefersMarkdown(request: Request): boolean {
  const accept = request.headers.get('accept') || ''
  if (!accept || !/text\/markdown/i.test(accept)) return false

  let mdQ = 0
  let htmlQ = 0
  for (const part of accept.split(',')) {
    const [rawType, ...params] = part.trim().split(';')
    const mime = (rawType || '').trim().toLowerCase()
    let q = 1
    for (const p of params) {
      const m = /^q=([0-9.]+)$/i.exec(p.trim())
      if (m) {
        const parsed = Number.parseFloat(m[1])
        if (Number.isFinite(parsed)) q = parsed
      }
    }
    if (mime === 'text/markdown') mdQ = Math.max(mdQ, q)
    else if (mime === 'text/html') htmlQ = Math.max(htmlQ, q)
  }
  return mdQ > 0 && mdQ >= htmlQ
}

function decodeEntities(raw: string): string {
  return raw
    .replace(/&nbsp;/gi, ' ')
    .replace(/&middot;/gi, '·')
    .replace(/&copy;/gi, '©')
    .replace(/&rarr;/gi, '→')
    .replace(/&larr;/gi, '←')
    .replace(/&mdash;/gi, '—')
    .replace(/&ndash;/gi, '–')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&amp;/gi, '&')
    .replace(/&#(\d+);/g, (_m, n) => {
      const code = Number.parseInt(n, 10)
      return Number.isFinite(code) ? String.fromCodePoint(code) : ''
    })
    .replace(/&#x([0-9a-f]+);/gi, (_m, h) => {
      const code = Number.parseInt(h, 16)
      return Number.isFinite(code) ? String.fromCodePoint(code) : ''
    })
}

function resolveHref(href: string, origin: string): string {
  const clean = decodeEntities(href).trim()
  if (!clean || clean.startsWith('#') || /^javascript:/i.test(clean)) return ''
  if (/^https?:\/\//i.test(clean) || /^mailto:/i.test(clean)) return clean
  if (clean.startsWith('/')) return `${origin}${clean}`
  return clean
}

function stripTagsInline(fragment: string, origin: string): string {
  let s = fragment
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi, (_m, href: string, inner: string) => {
      const label = stripTagsInline(inner, origin).replace(/\s+/g, ' ').trim()
      const url = resolveHref(href, origin)
      if (!label) return ''
      if (!url) return label
      return `[${label}](${url})`
    })
    .replace(/<code\b[^>]*>([\s\S]*?)<\/code>/gi, (_m, inner: string) => {
      const txt = decodeEntities(inner.replace(/<[^>]+>/g, '')).trim()
      return txt ? `\`${txt.replace(/`/g, '\\`')}\`` : ''
    })
    .replace(/<(?:strong|b)\b[^>]*>([\s\S]*?)<\/(?:strong|b)>/gi, (_m, inner: string) => {
      const txt = stripTagsInline(inner, origin).trim()
      return txt ? `**${txt}**` : ''
    })
    .replace(/<(?:em|i)\b[^>]*>([\s\S]*?)<\/(?:em|i)>/gi, (_m, inner: string) => {
      const txt = stripTagsInline(inner, origin).trim()
      return txt ? `*${txt}*` : ''
    })
    .replace(/<[^>]+>/g, '')
  s = decodeEntities(s).replace(/[ \t]+/g, ' ')
  return s.trim()
}

function convertTable(tableHtml: string, origin: string): string {
  const rows: string[][] = []
  for (const rowMatch of tableHtml.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)) {
    const cells: string[] = []
    for (const cellMatch of rowMatch[1].matchAll(/<(?:th|td)\b[^>]*>([\s\S]*?)<\/(?:th|td)>/gi)) {
      cells.push(stripTagsInline(cellMatch[1], origin).replace(/\|/g, '\\|'))
    }
    if (cells.length) rows.push(cells)
  }
  if (!rows.length) return ''
  const colCount = Math.max(...rows.map(r => r.length))
  const padRow = (r: string[]) => Array.from({ length: colCount }, (_, i) => r[i] ?? '')
  const header = padRow(rows[0])
  const body = rows.slice(1).map(padRow)
  const lines = [
    `| ${header.join(' | ')} |`,
    `| ${header.map(() => '---').join(' | ')} |`,
    ...body.map(r => `| ${r.join(' | ')} |`),
  ]
  return `\n\n${lines.join('\n')}\n\n`
}

export interface AgentMarkdownResult {
  markdown: string
  canonical: string
  approxTokens: number
}

export function htmlToAgentMarkdown(html: string, requestUrl: string): AgentMarkdownResult {
  const urlObj = new URL(requestUrl)
  const origin = urlObj.origin

  const langMatch = html.match(/<html[^>]*\blang=["']([^"']+)["']/i)
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)
  const descMatch = html.match(/<meta\b[^>]*name=["']description["'][^>]*content=["']([^"']*)["'][^>]*>/i)
    ?? html.match(/<meta\b[^>]*content=["']([^"']*)["'][^>]*name=["']description["'][^>]*>/i)
  const canonMatch = html.match(/<link\b[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)["'][^>]*>/i)
    ?? html.match(/<link\b[^>]*href=["']([^"']+)["'][^>]*rel=["']canonical["'][^>]*>/i)

  const lang = (langMatch?.[1] || 'en').trim()
  const title = decodeEntities((titleMatch?.[1] || 'NoteCV').replace(/\s+/g, ' ').trim())
  const description = decodeEntities((descMatch?.[1] || '').replace(/\s+/g, ' ').trim())
  const canonical = decodeEntities((canonMatch?.[1] || `${origin}${urlObj.pathname}`).trim())

  const mainMatch = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)
  const bodyMatch = html.match(/<body\b[^>]*>([\s\S]*?)<\/body>/i)
  let work = mainMatch?.[1] ?? bodyMatch?.[1] ?? html

  // Remove non-content chrome
  work = work
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<script\b[\s\S]*?<\/script>/gi, '')
    .replace(/<style\b[\s\S]*?<\/style>/gi, '')
    .replace(/<svg\b[\s\S]*?<\/svg>/gi, '')
    .replace(/<noscript\b[\s\S]*?<\/noscript>/gi, '')
    .replace(/<header\b[\s\S]*?<\/header>/gi, '')
    .replace(/<footer\b[\s\S]*?<\/footer>/gi, '')
    .replace(/<nav\b[^>]*aria-label=["'](?:Breadcrumb|面包屑)["'][^>]*>[\s\S]*?<\/nav>/gi, '')

  // Protect pre/code blocks with placeholders
  const fencedBlocks: string[] = []
  work = work.replace(/<pre\b[^>]*>\s*(?:<code\b[^>]*>)?([\s\S]*?)(?:<\/code>)?\s*<\/pre>/gi, (_m, code: string) => {
    const cleanCode = decodeEntities(code.replace(/<[^>]+>/g, '')).replace(/\r\n/g, '\n').trim()
    const idx = fencedBlocks.push(`\n\n\`\`\`\n${cleanCode}\n\`\`\`\n\n`) - 1
    return `@@FENCED_${idx}@@`
  })

  // Convert tables
  const tables: string[] = []
  work = work.replace(/<table\b[\s\S]*?<\/table>/gi, match => {
    const idx = tables.push(convertTable(match, origin)) - 1
    return `@@TABLE_${idx}@@`
  })

  // Convert details/summary FAQ blocks
  work = work.replace(
    /<details\b[^>]*>\s*<summary\b[^>]*>([\s\S]*?)<\/summary>([\s\S]*?)<\/details>/gi,
    (_m, q: string, a: string) => {
      const question = stripTagsInline(q, origin)
      const answer = stripTagsInline(a, origin)
      return `\n\n### ${question}\n\n${answer}\n\n`
    },
  )

  // Headings
  work = work.replace(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi, (_m, lvl: string, inner: string) => {
    const txt = stripTagsInline(inner, origin)
    return txt ? `\n\n${'#'.repeat(Number(lvl))} ${txt}\n\n` : ''
  })

  // Blockquotes
  work = work.replace(/<blockquote\b[^>]*>([\s\S]*?)<\/blockquote>/gi, (_m, inner: string) => {
    const txt = stripTagsInline(inner, origin)
    return txt ? `\n\n> ${txt}\n\n` : ''
  })

  // List items
  work = work.replace(/<li\b[^>]*>([\s\S]*?)<\/li>/gi, (_m, inner: string) => {
    const txt = stripTagsInline(inner, origin)
    return txt ? `\n- ${txt}` : ''
  })

  // Paragraphs & block containers
  work = work.replace(/<p\b[^>]*>([\s\S]*?)<\/p>/gi, (_m, inner: string) => {
    const txt = stripTagsInline(inner, origin)
    return txt ? `\n\n${txt}\n\n` : ''
  })
  work = work.replace(/<\/?(?:section|article|div|ul|ol|nav|aside|figure|figcaption|span|img)\b[^>]*>/gi, '\n')
  work = stripTagsInline(work, origin)

  // Restore tables and fenced code blocks
  work = work
    .replace(/@@TABLE_(\d+)@@/g, (_m, i: string) => tables[Number(i)] ?? '')
    .replace(/@@FENCED_(\d+)@@/g, (_m, i: string) => fencedBlocks[Number(i)] ?? '')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()

  const yamlEsc = (v: string) => v.replace(/\\/g, '\\\\').replace(/"/g, '\\"')
  const frontmatter = [
    '---',
    `title: "${yamlEsc(title)}"`,
    ...(description ? [`description: "${yamlEsc(description)}"`] : []),
    `canonical: "${yamlEsc(canonical)}"`,
    `lang: "${yamlEsc(lang)}"`,
    'site: "NoteCV"',
    `llms: "${origin}/llms.txt"`,
    '---',
  ].join('\n')

  const markdown = `${frontmatter}\n\n${work}\n`
  return {
    markdown,
    canonical,
    approxTokens: Math.max(1, Math.ceil(markdown.length / 4)),
  }
}
