// Zero-dependency academic BibTeX parser -> formatted resume publication bullets
export interface ParsedBibtexEntry {
  type: string
  key: string
  title: string
  authors: string
  venue: string
  year: string
  pages?: string
  doi?: string
  url?: string
  note?: string
}

function stripOuterDelimiters(raw: string): string {
  let s = raw.trim()
  while (
    (s.startsWith('{') && s.endsWith('}')) ||
    (s.startsWith('"') && s.endsWith('"'))
  ) {
    // Verify balanced outer braces before stripping
    if (s.startsWith('{')) {
      let depth = 0
      let closedEarly = false
      for (let i = 0; i < s.length; i++) {
        if (s[i] === '{') depth++
        else if (s[i] === '}') depth--
        if (depth === 0 && i < s.length - 1) {
          closedEarly = true
          break
        }
      }
      if (closedEarly) break
    }
    s = s.slice(1, -1).trim()
  }
  return s
    .replace(/[{}]/g, '')
    .replace(/\\&/g, '&')
    .replace(/\\%/g, '%')
    .replace(/\\_/g, '_')
    .replace(/---/g, '—')
    .replace(/--/g, '–')
    .replace(/\s+/g, ' ')
    .trim()
}

function parseBibtexFields(body: string): Record<string, string> {
  const fields: Record<string, string> = {}
  let i = 0
  const n = body.length

  while (i < n) {
    while (i < n && /[\s,]/.test(body[i])) i++
    if (i >= n) break
    const nameStart = i
    while (i < n && /[A-Za-z0-9_-]/.test(body[i])) i++
    const fieldName = body.slice(nameStart, i).trim().toLowerCase()
    while (i < n && /\s/.test(body[i])) i++
    if (!fieldName || body[i] !== '=') {
      while (i < n && body[i] !== ',') i++
      continue
    }
    i++ // skip '='
    while (i < n && /\s/.test(body[i])) i++
    if (i >= n) break

    let val = ''
    if (body[i] === '{') {
      const valStart = i
      let depth = 0
      while (i < n) {
        if (body[i] === '{') depth++
        else if (body[i] === '}') {
          depth--
          if (depth === 0) {
            i++
            break
          }
        }
        i++
      }
      val = body.slice(valStart, i)
    } else if (body[i] === '"') {
      const valStart = i
      i++
      while (i < n) {
        if (body[i] === '"' && body[i - 1] !== '\\') {
          i++
          break
        }
        i++
      }
      val = body.slice(valStart, i)
    } else {
      const valStart = i
      while (i < n && body[i] !== ',' && body[i] !== '\n') i++
      val = body.slice(valStart, i)
    }
    fields[fieldName] = stripOuterDelimiters(val)
  }

  return fields
}

function formatAuthors(rawAuthors: string, highlightAuthor?: string): string {
  if (!rawAuthors.trim()) return ''
  const parts = rawAuthors
    .split(/\s+and\s+/i)
    .map(a => a.trim())
    .filter(Boolean)
    .map(a => {
      if (a.includes(',')) {
        const [last, first] = a.split(',').map(x => x.trim())
        return first ? `${first} ${last}` : last
      }
      return a
    })

  const hl = (highlightAuthor || '').trim().toLowerCase()
  const formatted = parts.map(p => {
    if (!hl) return p
    const pLow = p.toLowerCase()
    const hlParts = hl.split(/\s+/).filter(Boolean)
    const matched = pLow.includes(hl) || (hlParts.length >= 2 && hlParts.every(tok => pLow.includes(tok)))
    return matched ? `**${p}**` : p
  })

  return formatted.join(', ')
}

export function parseBibtexEntries(raw: string): ParsedBibtexEntry[] {
  const src = String(raw || '')
  const entries: ParsedBibtexEntry[] = []
  let i = 0
  const n = src.length

  while (i < n) {
    const atIdx = src.indexOf('@', i)
    if (atIdx === -1) break
    const headMatch = /^@([A-Za-z]+)\s*[{(]/.exec(src.slice(atIdx))
    if (!headMatch) {
      i = atIdx + 1
      continue
    }
    const type = headMatch[1].toLowerCase()
    const openChar = src[atIdx + headMatch[0].length - 1]
    const closeChar = openChar === '{' ? '}' : ')'
    let cursor = atIdx + headMatch[0].length
    let depth = 1
    while (cursor < n && depth > 0) {
      if (src[cursor] === openChar) depth++
      else if (src[cursor] === closeChar) depth--
      cursor++
    }
    const inner = src.slice(atIdx + headMatch[0].length, cursor - 1)
    i = cursor

    if (type === 'comment' || type === 'preamble' || type === 'string') continue
    const commaIdx = inner.indexOf(',')
    if (commaIdx === -1) continue
    const key = inner.slice(0, commaIdx).trim()
    const fields = parseBibtexFields(inner.slice(commaIdx + 1))
    const title = fields.title || ''
    if (!title) continue

    entries.push({
      type,
      key,
      title,
      authors: fields.author || '',
      venue: fields.booktitle || fields.journal || fields.school || fields.publisher || fields.howpublished || '',
      year: fields.year || '',
      ...(fields.pages ? { pages: fields.pages } : {}),
      ...(fields.doi ? { doi: fields.doi } : {}),
      ...(fields.url ? { url: fields.url } : {}),
      ...(fields.note ? { note: fields.note } : {}),
    })
  }

  return entries
}

export function formatBibtexEntryAsBullet(entry: ParsedBibtexEntry, highlightAuthor?: string): string {
  const segs: string[] = []
  const authors = formatAuthors(entry.authors, highlightAuthor)
  if (authors) segs.push(authors)
  if (entry.year) segs.push(`(${entry.year})`)
  const prefix = segs.join(' ')

  const titlePart = `*${entry.title}*`
  const venuePart = entry.venue ? `**${entry.venue}**` : ''
  const pagesPart = entry.pages ? `pp. ${entry.pages}` : ''
  const tailBits = [venuePart, pagesPart, entry.note].filter(Boolean).join(', ')

  let linkPart = ''
  if (entry.doi) {
    const cleanDoi = entry.doi.replace(/^https?:\/\/(?:dx\.)?doi\.org\//i, '')
    linkPart = `[DOI](https://doi.org/${cleanDoi})`
  } else if (entry.url && /^https?:\/\//i.test(entry.url)) {
    linkPart = `[Paper](${entry.url})`
  }

  return [prefix ? `${prefix}.` : '', `${titlePart}.`, tailBits ? `${tailBits}.` : '', linkPart]
    .filter(Boolean)
    .join(' ')
    .replace(/\.\./g, '.')
    .trim()
}
