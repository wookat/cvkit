// Pure isomorphic BibTeX (.bib) parser shared by Frontend Master CV progressive-disclosure importer and Backend MCP v3.4 `master_import_bibtex`

export interface ParsedBibtexPublication {
  bibKey: string
  entryType: string
  title: string
  authors: string[]
  venue: string
  year: string
  doi?: string
  arxiv?: string
  url?: string
  markdownWestern: string
  markdownZh: string
  metaJson: Record<string, unknown>
}

function cleanBibValue(raw: string): string {
  return raw
    .replace(/\\textbf\{([^}]*)\}/g, '$1')
    .replace(/\\emph\{([^}]*)\}/g, '$1')
    .replace(/[{}]/g, '')
    .replace(/\\&/g, '&')
    .replace(/\\_/g, '_')
    .replace(/\s+/g, ' ')
    .trim()
}

function boldMatchingAuthor(author: string, selfName?: string): string {
  if (!selfName?.trim()) return author
  const target = selfName.trim().toLowerCase()
  const norm = author.toLowerCase()
  const parts = target.split(/\s+/).filter(Boolean)
  const hit =
    norm === target ||
    norm.includes(target) ||
    (parts.length >= 2 && parts.every(p => norm.includes(p)))
  return hit ? `**${author}**` : author
}

export function parseBibtexToMasterItems(
  rawBibtex: string,
  opts?: { authorName?: string },
): ParsedBibtexPublication[] {
  const src = String(rawBibtex || '').trim()
  if (!src) return []

  const entries: ParsedBibtexPublication[] = []
  const headerRe = /@([a-zA-Z]+)\s*\{\s*([^,\s]+)\s*,/g
  let m: RegExpExecArray | null

  while ((m = headerRe.exec(src)) !== null) {
    const entryType = m[1].toLowerCase()
    const bibKey = m[2].trim()
    let depth = 1
    let idx = headerRe.lastIndex
    while (idx < src.length && depth > 0) {
      if (src[idx] === '{') depth++
      else if (src[idx] === '}') depth--
      idx++
    }
    const body = src.slice(headerRe.lastIndex, Math.max(headerRe.lastIndex, idx - 1))
    headerRe.lastIndex = idx

    const fields: Record<string, string> = {}
    let pos = 0
    while (pos < body.length) {
      while (pos < body.length && /[\s,]/.test(body[pos])) pos++
      const keyStart = pos
      while (pos < body.length && /[a-zA-Z0-9_-]/.test(body[pos])) pos++
      const key = body.slice(keyStart, pos).toLowerCase()
      if (!key) break
      while (pos < body.length && /\s/.test(body[pos])) pos++
      if (body[pos] !== '=') {
        while (pos < body.length && body[pos] !== ',') pos++
        continue
      }
      pos++
      while (pos < body.length && /\s/.test(body[pos])) pos++
      let val = ''
      if (body[pos] === '{') {
        let d = 1
        pos++
        const vStart = pos
        while (pos < body.length && d > 0) {
          if (body[pos] === '{') d++
          else if (body[pos] === '}') d--
          pos++
        }
        val = body.slice(vStart, Math.max(vStart, pos - 1))
      } else if (body[pos] === '"') {
        pos++
        const vStart = pos
        while (pos < body.length && !(body[pos] === '"' && body[pos - 1] !== '\\')) pos++
        val = body.slice(vStart, pos)
        pos++
      } else {
        const vStart = pos
        while (pos < body.length && body[pos] !== ',') pos++
        val = body.slice(vStart, pos)
      }
      fields[key] = cleanBibValue(val)
    }

    const title = fields.title || bibKey
    const rawAuthors = fields.author
      ? fields.author
          .split(/\s+and\s+/i)
          .map(a => {
            const trimmed = a.trim()
            if (trimmed.includes(',')) {
              const [last, first] = trimmed.split(',').map(p => p.trim())
              return `${first} ${last}`.trim()
            }
            return trimmed
          })
          .filter(Boolean)
      : []

    const venue = fields.booktitle || fields.journal || fields.school || fields.publisher || fields.howpublished || 'Preprint'
    const year = (fields.year || '').match(/\d{4}/)?.[0] || ''
    const doi = fields.doi || undefined
    const arxiv = fields.eprint || (fields.url && /arxiv\.org\/abs\/([0-9.]+)/i.exec(fields.url)?.[1]) || undefined
    const url = fields.url || (doi ? `https://doi.org/${doi}` : arxiv ? `https://arxiv.org/abs/${arxiv}` : undefined)

    const formattedAuthors = rawAuthors.map(a => boldMatchingAuthor(a, opts?.authorName)).join(', ')
    const links: string[] = []
    if (doi) links.push(`:doi: [${doi}](https://doi.org/${doi})`)
    if (arxiv) links.push(`:arxiv: [arXiv:${arxiv}](https://arxiv.org/abs/${arxiv})`)
    else if (url && !doi) links.push(`:link: [Paper](${url})`)
    const linkTail = links.length ? ` · ${links.join(' · ')}` : ''

    const markdownWestern = `- ${formattedAuthors ? `${formattedAuthors}. ` : ''}"**${title}**." *${venue}*${year ? `, ${year}` : ''}.${linkTail}`
    const markdownZh = `- ${formattedAuthors ? `${formattedAuthors}，` : ''}《**${title}**》，发表于 *${venue}*${year ? `（${year}）` : ''}。${linkTail}`

    entries.push({
      bibKey,
      entryType,
      title,
      authors: rawAuthors,
      venue,
      year,
      doi,
      arxiv,
      url,
      markdownWestern,
      markdownZh,
      metaJson: {
        kind: 'publication',
        bibKey,
        entryType,
        venue,
        year,
        doi: doi || null,
        arxiv: arxiv || null,
        authors: rawAuthors,
      },
    })
  }

  return entries
}
