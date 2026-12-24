// 画布直改双向编解码器：将画布内 contentEditable DOM 精准反向序列化回 cvkit Markdown（保真 icon:/:::/!bg[]/加粗/代码/表格/前缀）

const DIRECTIVE_RE = /^\s*:::/
const HEADING_PREFIX_RE = /^(\s*#{1,6}\s+)/
const UL_PREFIX_RE = /^(\s*-\s+)/
const OL_PREFIX_RE = /^(\s*(\d+)\.\s+)/
const QUOTE_PREFIX_RE = /^(\s*>\s*)/
const ICON_CLASS_RE = /\bicon-([A-Za-z0-9_-]+)\b/

function rgbToHex(raw: string): string {
  const s = raw.trim()
  if (/^#[0-9a-f]{3,8}$/i.test(s)) return s.toLowerCase()
  const m = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i.exec(s)
  if (!m) return ''
  const toHex = (n: string) => Math.max(0, Math.min(255, Number(n))).toString(16).padStart(2, '0')
  return `#${toHex(m[1])}${toHex(m[2])}${toHex(m[3])}`
}

function serializeNodes(nodes: NodeListOf<ChildNode> | ChildNode[]): string {
  let out = ''
  const arr = Array.from(nodes)
  for (let i = 0; i < arr.length; i++) {
    const node = arr[i]
    if (node.nodeType === 3) {
      const txt = (node.textContent || '').replace(/\r?\n/g, ' ').replace(/\u00a0{2,}/g, m => '&nbsp;'.repeat(m.length))
      out += txt.replace(/\u00a0/g, ' ')
      continue
    }
    if (node.nodeType !== 1) continue
    const el = node as HTMLElement
    const tag = el.tagName.toUpperCase()

    // 绝不吞入嵌套子列表或尾部换行占位
    if (tag === 'UL' || tag === 'OL' || tag === 'BR') continue

    // iconfont 图标保真：<i class="cv-ic iconfont icon-vuejs"><svg>...</svg></i> -> icon:vuejs
    if ((tag === 'I' || tag === 'SPAN') && el.classList.contains('iconfont')) {
      const m = ICON_CLASS_RE.exec(el.className)
      if (m) {
        out += `icon:${m[1]}`
        const next = arr[i + 1]
        const nextStartsSpace = next?.nodeType === 3 && /^\s/.test(next.textContent || '')
        if (!nextStartsSpace) out += ' '
      }
      continue
    }

    if (tag === 'IMG') {
      const alt = el.getAttribute('alt') || ''
      const src = el.getAttribute('src') || ''
      if (src) out += `![${alt}](${src})`
      continue
    }

    const inner = serializeNodes(el.childNodes)

    if (tag === 'STRONG' || tag === 'B') {
      out += inner ? `**${inner}**` : ''
    } else if (tag === 'I' || tag === 'EM') {
      out += inner ? `*${inner}*` : ''
    } else if (tag === 'DEL' || tag === 'S' || tag === 'STRIKE') {
      out += inner ? `~~${inner}~~` : ''
    } else if (tag === 'CODE') {
      out += inner ? `\`${inner}\`` : ''
    } else if (tag === 'A') {
      const href = (el.getAttribute('href') || '').trim()
      out += href && inner ? `[${inner}](${href})` : inner
    } else if (tag === 'SPAN') {
      const bgHex = el.classList.contains('font-bg')
        ? rgbToHex(el.style.background || el.style.backgroundColor || '')
        : ''
      const fgHex = !bgHex ? rgbToHex(el.style.color || '') : ''
      if (bgHex && inner) {
        out += `!bg[${inner}](${bgHex})`
      } else if (fgHex && inner) {
        out += `!c[${inner}](${fgHex})`
      } else {
        out += inner
      }
    } else {
      out += inner
    }
  }
  return out
}

export function serializeEditableDomToMd(el: HTMLElement): string {
  return serializeNodes(el.childNodes).replace(/\s+$/, '')
}

function replaceTableCell(line: string, colIdx: number, newVal: string): string {
  const parts = line.split('|')
  // 标准表格行 `| col0 | col1 |` split 后 parts[0]=''，有效列从 index 1 开始
  const targetSlot = colIdx + 1
  if (targetSlot < 1 || targetSlot >= parts.length - 1) return line
  const safeVal = newVal.replace(/\|/g, '｜').trim()
  parts[targetSlot] = ` ${safeVal} `
  return parts.join('|')
}

export function applyCanvasLineEdit(
  md: string,
  lineIdx: number,
  newInnerMd: string,
  colIdx?: number,
): string {
  const lines = md.split('\n')
  if (lineIdx < 0 || lineIdx >= lines.length) return md
  const orig = lines[lineIdx]
  if (DIRECTIVE_RE.test(orig)) return md

  if (typeof colIdx === 'number' && orig.trim().startsWith('|')) {
    lines[lineIdx] = replaceTableCell(orig, colIdx, newInnerMd)
    return lines.join('\n')
  }

  const clean = newInnerMd.replace(/\r?\n/g, ' ')
  const heading = HEADING_PREFIX_RE.exec(orig)
  if (heading) {
    lines[lineIdx] = `${heading[1]}${clean}`
    return lines.join('\n')
  }
  const ul = UL_PREFIX_RE.exec(orig)
  if (ul) {
    lines[lineIdx] = `${ul[1]}${clean}`
    return lines.join('\n')
  }
  const ol = OL_PREFIX_RE.exec(orig)
  if (ol) {
    lines[lineIdx] = `${ol[1]}${clean}`
    return lines.join('\n')
  }
  const quote = QUOTE_PREFIX_RE.exec(orig)
  if (quote) {
    lines[lineIdx] = `${quote[1]}${clean}`
    return lines.join('\n')
  }

  lines[lineIdx] = clean
  return lines.join('\n')
}

export function insertCanvasLineAfter(
  md: string,
  lineIdx: number,
  initialText = '',
): { md: string; nextLineIdx: number } {
  const lines = md.split('\n')
  if (lineIdx < 0 || lineIdx >= lines.length) return { md, nextLineIdx: lineIdx }
  const orig = lines[lineIdx]
  if (DIRECTIVE_RE.test(orig)) return { md, nextLineIdx: lineIdx }

  const text = initialText.replace(/\r?\n/g, ' ')
  const ul = UL_PREFIX_RE.exec(orig)
  const ol = OL_PREFIX_RE.exec(orig)
  const quote = QUOTE_PREFIX_RE.exec(orig)

  let inserted: string
  if (ul) {
    inserted = `${ul[1]}${text || '新要点'}`
  } else if (ol) {
    const indent = orig.slice(0, orig.indexOf(ol[2]))
    const nextNum = Number(ol[2]) + 1
    inserted = `${indent}${nextNum}. ${text || '新条目'}`
  } else if (quote) {
    inserted = `${quote[1]}${text || '新内容'}`
  } else {
    inserted = text || '新段落'
  }

  const nextLineIdx = lineIdx + 1
  lines.splice(nextLineIdx, 0, inserted)
  return { md: lines.join('\n'), nextLineIdx }
}

export function deleteCanvasEmptyLine(
  md: string,
  lineIdx: number,
): { md: string; focusLineIdx: number | null } {
  const lines = md.split('\n')
  if (lineIdx < 0 || lineIdx >= lines.length) return { md, focusLineIdx: null }
  if (DIRECTIVE_RE.test(lines[lineIdx])) return { md, focusLineIdx: null }
  if (lines[lineIdx].trim().startsWith('|')) return { md, focusLineIdx: null }

  lines.splice(lineIdx, 1)
  let focusLineIdx: number | null = null
  for (let i = Math.min(lineIdx - 1, lines.length - 1); i >= 0; i--) {
    if (lines[i].trim() && !DIRECTIVE_RE.test(lines[i])) {
      focusLineIdx = i
      break
    }
  }
  return { md: lines.join('\n'), focusLineIdx }
}

export function stripCanvasEditorAttrs(paperEl: HTMLElement): string {
  const clone = paperEl.cloneNode(true) as HTMLElement
  for (const el of Array.from(clone.querySelectorAll('*'))) {
    el.removeAttribute('data-md-line')
    el.removeAttribute('data-md-col')
    el.removeAttribute('data-module-idx')
    el.removeAttribute('data-module-line')
    el.removeAttribute('data-module-title')
    el.removeAttribute('contenteditable')
    el.removeAttribute('data-cv-editing')
    el.removeAttribute('data-cv-live-pulse')
    el.removeAttribute('spellcheck')
  }
  return clone.outerHTML
}

export type InlineFormatKind = 'strong' | 'i' | 'code' | 'highlight' | 'link'

function getSelectionInRoot(root: ShadowRoot | Document): Selection | null {
  const sr = root as ShadowRoot & { getSelection?: () => Selection | null }
  if (typeof sr.getSelection === 'function') {
    const sel = sr.getSelection()
    if (sel && sel.rangeCount > 0) return sel
  }
  return typeof window !== 'undefined' ? window.getSelection() : null
}

export function applyInlineFormatInElement(
  root: ShadowRoot | Document,
  activeEl: HTMLElement,
  kind: InlineFormatKind,
  href?: string,
): boolean {
  const sel = getSelectionInRoot(root)
  if (!sel || sel.rangeCount === 0) return false
  const range = sel.getRangeAt(0)
  if (!activeEl.contains(range.commonAncestorContainer)) return false

  const targetTag =
    kind === 'strong'
      ? 'STRONG'
      : kind === 'i'
        ? 'I'
        : kind === 'code'
          ? 'CODE'
          : kind === 'link'
            ? 'A'
            : 'SPAN'

  // 若选区已处于同类标签内，则剥壳取消该格式
  let anc: Node | null = range.commonAncestorContainer
  while (anc && anc !== activeEl) {
    if (anc.nodeType === 1) {
      const el = anc as HTMLElement
      const isMatch =
        kind === 'highlight'
          ? el.tagName === 'SPAN' && el.classList.contains('font-bg')
          : kind === 'i'
            ? (el.tagName === 'I' && !el.classList.contains('iconfont')) || el.tagName === 'EM'
            : kind === 'strong'
              ? el.tagName === 'STRONG' || el.tagName === 'B'
              : el.tagName === targetTag
      if (isMatch) {
        const parent = el.parentNode
        if (!parent) return false
        const frag = document.createDocumentFragment()
        while (el.firstChild) frag.appendChild(el.firstChild)
        parent.replaceChild(frag, el)
        return true
      }
    }
    anc = anc.parentNode
  }

  if (range.collapsed) return false

  const wrapper = document.createElement(targetTag.toLowerCase())
  if (kind === 'code') wrapper.className = 'single-code'
  if (kind === 'highlight') {
    wrapper.className = 'font-bg'
    wrapper.style.background = '#fef08a'
  }
  if (kind === 'link') {
    const cleanHref = (href || '').trim()
    if (!/^(https?:\/\/|mailto:|tel:)/i.test(cleanHref)) return false
    wrapper.setAttribute('href', cleanHref)
  }

  const contents = range.extractContents()
  wrapper.appendChild(contents)
  range.insertNode(wrapper)

  sel.removeAllRanges()
  const nextRange = document.createRange()
  nextRange.selectNodeContents(wrapper)
  sel.addRange(nextRange)
  return true
}

