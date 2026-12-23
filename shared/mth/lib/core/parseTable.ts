export function parseTable(
  templates: string[],
  i: number,
  templateLength: number,
  lineMap?: number[],
) {
  let result = '<table>'
  // 处理标题
  result += processTableTHead(templates[i], lineMap ? lineMap[i] : undefined)
  result += `<tbody >`
  ++i
  for (; i < templateLength; i++) {
    if (templates[i].trim()[0] === '|') {
      result += processTabletBody(templates[i], lineMap ? lineMap[i] : undefined)
    } else {
      break
    }
  }
  result += `</tbody></table>`
  return { startIdx: i - 1, result }
}

function processTableTHead(s: string, line?: number) {
  let preIdx = -1,
    col = 0,
    template = '<thead><tr>'
  for (let i = 0, n = s.length; i < n; i++) {
    if (s[i] == '|' && isValidedSplitChar(s, i - 1) && isValidedSplitChar(s, i + 1)) {
      if (preIdx != -1) {
        const attr = line !== undefined ? ` data-md-line="${line}" data-md-col="${col}"` : ''
        template += `<th${attr}>${s.slice(preIdx + 1, i)}</th>`
        col++
      }
      preIdx = i
    }
  }
  return template + `</tr></thead>`
}

function processTabletBody(s: string, line?: number) {
  let preIdx = -1,
    col = 0,
    template = '<tr>'
  for (let i = 0, n = s.length; i < n; i++) {
    if (s[i] == '|' && isValidedSplitChar(s, i - 1) && isValidedSplitChar(s, i + 1)) {
      if (preIdx != -1) {
        const cnts = s.slice(preIdx + 1, i)
        if (cnts.trim()[0] === '-') {
          col++
          preIdx = i
          continue
        }
        const attr = line !== undefined ? ` data-md-line="${line}" data-md-col="${col}"` : ''
        template += `<td${attr}>${cnts}</td>`
        col++
      }
      preIdx = i
    }
  }
  return template + `</tr>`
}

function isValidedSplitChar(s: string, i: number) {
  return s[i] === ' ' || s[i] == undefined
}
