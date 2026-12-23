import { parseNormalText } from './parseText'

type TableAlign = 'left' | 'center' | 'right' | undefined

function splitTableCells(line: string): string[] {
  const trimmed = line.trim()
  const inner = trimmed.replace(/^\|/, '').replace(/\|$/, '')
  return inner.split('|')
}

function isSeparatorCell(cell: string): boolean {
  return /^:?-{2,}:?$/.test(cell.trim())
}

function parseSeparatorRow(line: string): TableAlign[] | null {
  const cells = splitTableCells(line)
  if (!cells.length || !cells.every(isSeparatorCell)) return null
  return cells.map(raw => {
    const t = raw.trim()
    const left = t.startsWith(':')
    const right = t.endsWith(':')
    if (left && right) return 'center'
    if (right) return 'right'
    if (left) return 'left'
    return undefined
  })
}

export function parseTable(
  templates: string[],
  i: number,
  templateLength: number,
  lineMap?: number[],
) {
  const headLine = templates[i]
  const headLineNum = lineMap ? lineMap[i] : undefined
  let alignments: TableAlign[] = []
  let bodyStart = i + 1

  if (bodyStart < templateLength && templates[bodyStart].trim().startsWith('|')) {
    const parsedAlign = parseSeparatorRow(templates[bodyStart])
    if (parsedAlign) {
      alignments = parsedAlign
      bodyStart++
    }
  }

  let result = '<table>'
  result += renderTableRow(headLine, 'th', alignments, headLineNum)
  result += '<tbody>'

  let cur = bodyStart
  for (; cur < templateLength; cur++) {
    if (!templates[cur].trim().startsWith('|')) break
    if (parseSeparatorRow(templates[cur])) continue
    result += renderTableRow(templates[cur], 'td', alignments, lineMap ? lineMap[cur] : undefined)
  }

  result += '</tbody></table>'
  return { startIdx: cur - 1, result }
}

function renderTableRow(
  line: string,
  tag: 'th' | 'td',
  alignments: TableAlign[],
  lineNum?: number,
): string {
  const cells = splitTableCells(line)
  const cellsHtml = cells
    .map((raw, col) => {
      const align = alignments[col]
      const styleAttr = align ? ` style="text-align:${align}"` : ''
      const mapAttr = lineNum !== undefined ? ` data-md-line="${lineNum}" data-md-col="${col}"` : ''
      return `<${tag}${mapAttr}${styleAttr}>${parseNormalText(raw.trim(), true)}</${tag}>`
    })
    .join('')
  return tag === 'th' ? `<thead><tr>${cellsHtml}</tr></thead>` : `<tr>${cellsHtml}</tr>`
}
