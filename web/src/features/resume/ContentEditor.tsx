// 模式二 · 标准 Markdown 所见即所得编辑器（Milkdown/ProseMirror + 真实比例可视化多栏卡片 + `/` 拼音英文斜杠菜单 + 无损保真 ::: 指令）
import {
  type CmdKey,
  commandsCtx,
  defaultValueCtx,
  Editor,
  prosePluginsCtx,
  rootCtx,
  serializerCtx,
} from '@milkdown/kit/core'
import { history } from '@milkdown/kit/plugin/history'
import { listener, listenerCtx } from '@milkdown/kit/plugin/listener'
import {
  commonmark,
  insertHrCommand,
  toggleEmphasisCommand,
  toggleInlineCodeCommand,
  toggleStrongCommand,
  wrapInBlockquoteCommand,
  wrapInBulletListCommand,
  wrapInHeadingCommand,
  wrapInOrderedListCommand,
} from '@milkdown/kit/preset/commonmark'
import { gfm } from '@milkdown/kit/preset/gfm'
import type { Node as PMNode } from '@milkdown/kit/prose/model'
import { Plugin, PluginKey } from '@milkdown/kit/prose/state'
import { Decoration, DecorationSet, type EditorView } from '@milkdown/kit/prose/view'
import '@milkdown/kit/prose/view/style/prosemirror.css'
import { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react'
import {
  defaultColumnAligns,
  defaultColumnWidths,
  formatRatioSummary,
  type ColumnAlign,
} from '../../../../shared/columnRatios'
import { isMultColumn, isMultColumnEnd, isMultColumnStart } from '../../../../shared/mth/utils/index'
import { splitBlocks } from '../../core/serial/blocks'
import { normalizeMd } from '../../core/serial/normalize'
import { Button, DropdownMenu, Icon } from '../../design-system'
import {
  parseSimpleFlexBlock,
  serializeSimpleFlexBlock,
  type ParsedFlexColumnBlock,
} from './canvasLayoutEdit'
import { ColumnDistributionPanel } from './ColumnDistributionPopover'
import { INSERT_SNIPPETS, type InsertSnippet } from './insertSnippets'
import { filterSlashCommands, type SlashCommandItem } from './slashCommands'

const norm = (s: string) => s.replace(/\s+/g, ' ').trim()

const CV_DIR = 'cvdir'
const CV_COLS = 'cvcols'

export interface ContentEditorHandle {
  scrollToHeading: (moduleIdx: number, title?: string) => void
}

/** 将顶层无嵌套、非头像/非 H2 的 ::: start ... ::: end 多栏块打包为可视化 cvcols 卡片；其余包络指令保留为 cvdir 胶囊 */
export function wrapDirectives(md: string): string {
  const lines = String(md || '').split('\n')
  const out: string[] = []
  let i = 0

  while (i < lines.length) {
    const trimmed = lines[i].trim()

    if (isMultColumnStart(trimmed)) {
      let depth = 1
      let j = i + 1
      let hasNestedOrEnvelope = false
      let colCount = 1
      while (j < lines.length && depth > 0) {
        const tj = lines[j].trim()
        if (isMultColumnStart(tj)) {
          depth++
          hasNestedOrEnvelope = true
        } else if (isMultColumnEnd(tj)) {
          depth--
          if (depth === 0) break
        } else if (/^:::\s*(?:headStart|headEnd|mainStart|mainEnd)\b/i.test(tj)) {
          hasNestedOrEnvelope = true
        } else if (depth === 1 && isMultColumn(tj)) {
          colCount++
        }
        j++
      }

      if (depth === 0 && !hasNestedOrEnvelope && colCount >= 2 && colCount <= 4) {
        const blockLines = lines.slice(i, j + 1)
        const inner = blockLines.slice(1, -1)
        const hasDisallowed = inner.some(
          l => l.includes('```') || l.includes('![') || /^\s*##\s+/.test(l),
        )
        if (!hasDisallowed) {
          out.push(`\n\`\`\`${CV_COLS}\n${blockLines.join('\n')}\n\`\`\`\n`)
          i = j + 1
          continue
        }
      }
    }

    if (/^\s*:::/.test(lines[i])) {
      out.push(`\n\`\`\`${CV_DIR}\n${trimmed}\n\`\`\`\n`)
    } else {
      out.push(lines[i])
    }
    i++
  }

  return out.join('\n')
}

export const unwrapDirectives = (ser: string) =>
  ser
    .replace(/^```(?:cvdir|cvcols)\n([\s\S]*?)\n```$/gm, (_m, body: string) => body.trim())
    // 剥离 GFM 自动包裹的邮箱与裸链接尖括号（如 <a@b.com> -> a@b.com），防止 shared/mth 转义显示尖括号
    .replace(/<([A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})>/g, '$1')
    .replace(/<(https?:\/\/[^\s>]+)>/g, '$1')
    // 清理 ProseMirror/Milkdown 对空列表项与空行自动注入的 <br /> 和 &nbsp;，防止画布出现字面 <br />
    .replace(/^(\s*[-*+]\s+)<br\s*\/?>\s*$/gim, '$1')
    .replace(/<br\s*\/?>/gi, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/\n{3,}/g, '\n\n')

function alignCn(raw?: string): string {
  const a = (raw || '').toLowerCase()
  if (a === 'left') return '左对齐'
  if (a === 'center') return '居中'
  if (a === 'right') return '右对齐'
  return ''
}

function formatDirectiveLabel(raw: string): string {
  const t = raw.trim()
  if (/^:::+\s*headStart$/i.test(t)) return '页眉区域 · 开始'
  if (/^:::+\s*headEnd$/i.test(t)) return '页眉区域 · 结束'
  if (/^:::+\s*mainStart$/i.test(t)) return '正文主区 · 开始'
  if (/^:::+\s*mainEnd$/i.test(t)) return '正文主区 · 结束'
  if (/^:::+\s*start\b/i.test(t)) {
    const m = /^:::+\s*start(?:\s+(\d+))?(?:\s+(left|center|right))?$/i.exec(t)
    const parts = [m?.[1] ? `${m[1]}%` : '', alignCn(m?.[2])].filter(Boolean)
    return parts.length ? `多栏排版 · 第 1 列（${parts.join(' · ')}）` : '多栏排版 · 开始'
  }
  if (/^:::+\s*end$/i.test(t)) return '多栏排版 · 结束'
  const col = /^:::+\s*(?:(\d+)(?:\s+(left|center|right))?|(left|center|right))$/i.exec(t)
  if (col) {
    const parts = [col[1] ? `${col[1]}%` : '', alignCn(col[2] || col[3])].filter(Boolean)
    if (parts.length) return `分栏列（${parts.join(' · ')}）`
  }
  return '分栏列分隔'
}

export function writebackStandardMd(source: string, serialized: string): string {
  const ser = normalizeMd(unwrapDirectives(serialized))
  const serBlocks = splitBlocks(ser)
  const srcBlocks = splitBlocks(source)
  const out: string[] = []
  let si = 0
  for (const sb of serBlocks) {
    if (sb.kind === 'directive') {
      out.push(sb.source)
      continue
    }
    if (!sb.source.trim()) continue
    let hit = -1
    for (let j = si; j < srcBlocks.length; j++) {
      if (srcBlocks[j].kind === 'chunk' && norm(normalizeMd(srcBlocks[j].source)) === norm(sb.source)) {
        hit = j
        break
      }
    }
    if (hit >= 0) {
      out.push(srcBlocks[hit].source)
      si = hit + 1
    } else {
      out.push(sb.source.trim())
    }
  }
  return out.join('\n').replace(/\n{3,}/g, '\n\n')
}

interface ColPopoverRequest {
  pos: number
  block: ParsedFlexColumnBlock
  top: number
  left: number
}

interface SlashMenuState {
  query: string
  from: number
  to: number
  top: number
  left: number
}

const cvStudioPluginKey = new PluginKey('cvkit-studio-md-visual')
const ICON_TOKEN_RE = /icon:(\w+)(?=\s|$|[^A-Za-z0-9_])/g

function autoSizeTextarea(ta: HTMLTextAreaElement) {
  ta.style.height = 'auto'
  ta.style.height = `${Math.max(26, ta.scrollHeight)}px`
}

function createVisualColumnsAndSlashPlugin(callbacks: {
  onOpenColPopover: (req: ColPopoverRequest) => void
  onSlashChange: (state: SlashMenuState | null) => void
  onSlashKeyDown: (key: string) => boolean
}) {
  return new Plugin({
    key: cvStudioPluginKey,
    props: {
      attributes: {
        spellcheck: 'false',
      },
      handleDOMEvents: {
        blur() {
          callbacks.onSlashChange(null)
          return false
        },
      },
      handleKeyDown(_view, event) {
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp' || event.key === 'Enter' || event.key === 'Escape') {
          if (callbacks.onSlashKeyDown(event.key)) {
            event.preventDefault()
            return true
          }
        }
        return false
      },
      decorations(state) {
        const decos: Decoration[] = []
        state.doc.descendants((node, pos, parent) => {
          if (
            node.isText &&
            node.text &&
            parent?.type.name !== 'code_block' &&
            !node.marks.some(mk => mk.type.name === 'inlineCode' || mk.type.name === 'code')
          ) {
            ICON_TOKEN_RE.lastIndex = 0
            let m = ICON_TOKEN_RE.exec(node.text)
            while (m) {
              decos.push(
                Decoration.inline(pos + m.index, pos + m.index + m[0].length, {
                  class: 'cv-icon-token',
                  title: `简历矢量图标标记（${m[1]}），在画布预览与导出 PDF/PNG 中自动渲染为图标`,
                }),
              )
              m = ICON_TOKEN_RE.exec(node.text)
            }
          }
        })
        return DecorationSet.create(state.doc, decos)
      },
      nodeViews: {
        code_block(initialNode, view, getPos) {
          const lang = String(initialNode.attrs?.language || '')

          // 1. Envelope / nested directive divider pill
          if (lang === CV_DIR) {
            const pill = document.createElement('div')
            pill.className = 'cv-dir-pill'
            pill.contentEditable = 'false'
            const applyLabel = (n: PMNode) => {
              const raw = n.textContent.trim()
              pill.setAttribute('data-cv-dir-label', formatDirectiveLabel(raw))
              pill.title = `模板排版边界（${raw}），已自动保护`
            }
            applyLabel(initialNode)
            return {
              dom: pill,
              stopEvent: () => true,
              ignoreMutation: () => true,
              update(nextNode: PMNode) {
                if (nextNode.type !== initialNode.type || nextNode.attrs?.language !== CV_DIR) return false
                applyLabel(nextNode)
                return true
              },
            }
          }

          // 2. Standard fenced code block (editable natively by ProseMirror)
          if (lang !== CV_COLS) {
            const pre = document.createElement('pre')
            const code = document.createElement('code')
            pre.appendChild(code)
            return {
              dom: pre,
              contentDOM: code,
              update(nextNode: PMNode) {
                return (
                  nextNode.type === initialNode.type &&
                  nextNode.attrs?.language !== CV_COLS &&
                  nextNode.attrs?.language !== CV_DIR
                )
              },
            }
          }

          // 3. Visual proportional multi-column card (CodeCV-inspired upgraded to Figma UI3!)
          let curNode = initialNode
          let lastWritten = initialNode.textContent
          let pendingFocusIdx: number | undefined
          const wrap = document.createElement('div')
          wrap.className = 'cv-col-card'
          wrap.contentEditable = 'false'

          const commitBlock = (
            nextBlock: ParsedFlexColumnBlock,
            collapseIfOne = true,
            nextFocusIdx?: number,
          ) => {
            const pos = typeof getPos === 'function' ? getPos() : undefined
            if (typeof pos !== 'number') return

            if (collapseIfOne && nextBlock.contents.length <= 1) {
              const raw = (nextBlock.contents[0] ?? '').trim()
              const paraType = view.state.schema.nodes.paragraph
              const strongMark = view.state.schema.marks.strong
              const boldOnly = raw.match(/^\*\*([^*]+)\*\*$/)
              const textNode =
                boldOnly && strongMark
                  ? view.state.schema.text(boldOnly[1], [strongMark.create()])
                  : raw
                    ? view.state.schema.text(raw)
                    : undefined
              const replacement = paraType.create(null, textNode)
              view.dispatch(view.state.tr.replaceWith(pos, pos + curNode.nodeSize, replacement))
              return
            }

            const serialized = serializeSimpleFlexBlock(nextBlock)
            if (serialized === curNode.textContent) return
            pendingFocusIdx = nextFocusIdx
            lastWritten = serialized
            const nextCodeNode = curNode.type.create(
              curNode.attrs,
              serialized ? view.state.schema.text(serialized) : undefined,
            )
            view.dispatch(view.state.tr.replaceWith(pos, pos + curNode.nodeSize, nextCodeNode))
          }

          const renderCard = (node: PMNode, focusIdx?: number) => {
            const parsed = parseSimpleFlexBlock(node.textContent)
            wrap.replaceChildren()
            if (!parsed) {
              const fallback = document.createElement('pre')
              fallback.textContent = node.textContent
              wrap.appendChild(fallback)
              return
            }

            const getLatest = () => parseSimpleFlexBlock(curNode.textContent) ?? parsed
            const count = parsed.contents.length

            // Top mini bar: ratio summary + adjust ratio + add column
            const bar = document.createElement('div')
            bar.className = 'cv-col-bar'

            const badge = document.createElement('span')
            badge.className = 'cv-col-badge'
            badge.textContent = `多栏 · ${count}列 (${formatRatioSummary(parsed.widths)}%)`
            bar.appendChild(badge)

            const actions = document.createElement('div')
            actions.className = 'cv-col-actions'

            const ratioBtn = document.createElement('button')
            ratioBtn.type = 'button'
            ratioBtn.className = 'cv-col-btn cv-col-btn-accent'
            ratioBtn.textContent = '调整列宽 ▾'
            ratioBtn.title = '调整各列宽度比例与左右对齐'
            ratioBtn.addEventListener('mousedown', e => e.preventDefault())
            ratioBtn.addEventListener('click', e => {
              e.stopPropagation()
              const pos = typeof getPos === 'function' ? getPos() : undefined
              if (typeof pos !== 'number') return
              const rect = ratioBtn.getBoundingClientRect()
              callbacks.onOpenColPopover({
                pos,
                block: getLatest(),
                top: rect.bottom + 6,
                left: rect.right,
              })
            })
            actions.appendChild(ratioBtn)

            if (count < 4) {
              const addBtn = document.createElement('button')
              addBtn.type = 'button'
              addBtn.className = 'cv-col-btn'
              addBtn.textContent = '+ 加一列'
              addBtn.title = '在右侧增加一列（最多 4 列）'
              addBtn.addEventListener('mousedown', e => e.preventDefault())
              addBtn.addEventListener('click', e => {
                e.stopPropagation()
                const latest = getLatest()
                if (latest.contents.length >= 4) return
                const nextCount = latest.contents.length + 1
                commitBlock(
                  {
                    widths: defaultColumnWidths(nextCount),
                    aligns: defaultColumnAligns(nextCount),
                    contents: [...latest.contents, '新列内容'],
                  },
                  true,
                  nextCount - 1,
                )
              })
              actions.appendChild(addBtn)
            }

            bar.appendChild(actions)
            wrap.appendChild(bar)

            // Proportional side-by-side grid
            const grid = document.createElement('div')
            grid.className = 'cv-col-grid'
            grid.style.gridTemplateColumns = parsed.widths.map(w => `minmax(60px, ${w}fr)`).join(' ')

            const textareas: HTMLTextAreaElement[] = []

            for (let idx = 0; idx < count; idx++) {
              const cell = document.createElement('div')
              cell.className = 'cv-col-cell'

              // Left & right insert +
              if (count < 4) {
                const addLeft = document.createElement('button')
                addLeft.type = 'button'
                addLeft.className = 'cv-col-edge cv-col-edge-left'
                addLeft.textContent = '+'
                addLeft.title = '在左侧插入一列'
                addLeft.addEventListener('mousedown', e => e.preventDefault())
                addLeft.addEventListener('click', e => {
                  e.stopPropagation()
                  const latest = getLatest()
                  if (latest.contents.length >= 4) return
                  const nextCount = latest.contents.length + 1
                  const nextContents = [...latest.contents]
                  nextContents.splice(idx, 0, '')
                  commitBlock(
                    {
                      widths: defaultColumnWidths(nextCount),
                      aligns: defaultColumnAligns(nextCount),
                      contents: nextContents,
                    },
                    true,
                    idx,
                  )
                })
                cell.appendChild(addLeft)

                const addRight = document.createElement('button')
                addRight.type = 'button'
                addRight.className = 'cv-col-edge cv-col-edge-right'
                addRight.textContent = '+'
                addRight.title = '在右侧插入一列'
                addRight.addEventListener('mousedown', e => e.preventDefault())
                addRight.addEventListener('click', e => {
                  e.stopPropagation()
                  const latest = getLatest()
                  if (latest.contents.length >= 4) return
                  const nextCount = latest.contents.length + 1
                  const nextContents = [...latest.contents]
                  nextContents.splice(idx + 1, 0, '')
                  commitBlock(
                    {
                      widths: defaultColumnWidths(nextCount),
                      aligns: defaultColumnAligns(nextCount),
                      contents: nextContents,
                    },
                    true,
                    idx + 1,
                  )
                })
                cell.appendChild(addRight)
              }

              // Delete column ×
              if (count > 1) {
                const delBtn = document.createElement('button')
                delBtn.type = 'button'
                delBtn.className = 'cv-col-del'
                delBtn.textContent = '×'
                delBtn.title = '删除此列'
                delBtn.addEventListener('mousedown', e => e.preventDefault())
                delBtn.addEventListener('click', e => {
                  e.stopPropagation()
                  const latest = getLatest()
                  const nextContents = latest.contents.filter((_, c) => c !== idx)
                  const nextCount = nextContents.length
                  commitBlock(
                    {
                      widths: defaultColumnWidths(nextCount),
                      aligns: defaultColumnAligns(nextCount),
                      contents: nextContents,
                    },
                    true,
                    Math.max(0, idx - 1),
                  )
                })
                cell.appendChild(delBtn)
              }

              const ta = document.createElement('textarea')
              ta.className = 'cv-col-input'
              ta.rows = 1
              ta.value = parsed.contents[idx] ?? ''
              ta.placeholder = idx === 0 ? '标题 / 公司' : idx === count - 1 ? '时间 / 地点' : '职位 / 专业'
              ta.style.textAlign = parsed.aligns[idx] ?? 'left'
              ta.setAttribute('aria-label', `多栏第 ${idx + 1} 列内容`)
              ta.addEventListener('input', () => {
                autoSizeTextarea(ta)
                const latest = getLatest()
                const nextContents = [...latest.contents]
                nextContents[idx] = ta.value
                commitBlock({ ...latest, contents: nextContents }, false)
              })
              ta.addEventListener('keydown', e => {
                if (e.key === 'Backspace' && ta.value === '' && count > 1) {
                  e.preventDefault()
                  e.stopPropagation()
                  const latest = getLatest()
                  const nextContents = latest.contents.filter((_, c) => c !== idx)
                  const nextCount = nextContents.length
                  commitBlock(
                    {
                      widths: defaultColumnWidths(nextCount),
                      aligns: defaultColumnAligns(nextCount),
                      contents: nextContents,
                    },
                    true,
                    Math.max(0, idx - 1),
                  )
                  return
                }
                if (e.key === 'Tab') {
                  const targetIdx = e.shiftKey ? idx - 1 : idx + 1
                  if (targetIdx >= 0 && targetIdx < textareas.length) {
                    e.preventDefault()
                    textareas[targetIdx].focus()
                  }
                  return
                }
                if (e.key === 'Escape') {
                  e.preventDefault()
                  ta.blur()
                  view.focus()
                }
              })
              textareas.push(ta)
              cell.appendChild(ta)
              grid.appendChild(cell)
            }

            wrap.appendChild(grid)
            requestAnimationFrame(() => {
              for (const ta of textareas) autoSizeTextarea(ta)
              if (typeof focusIdx === 'number' && textareas[focusIdx]) {
                textareas[focusIdx].focus()
              }
            })
          }

          renderCard(initialNode)

          return {
            dom: wrap,
            stopEvent: () => true,
            ignoreMutation: () => true,
            update(nextNode: PMNode) {
              if (nextNode.type !== curNode.type || nextNode.attrs?.language !== CV_COLS) return false
              curNode = nextNode
              const activeEl = document.activeElement
              if (
                pendingFocusIdx === undefined &&
                activeEl &&
                wrap.contains(activeEl) &&
                nextNode.textContent === lastWritten
              ) {
                return true
              }
              const targetFocus = pendingFocusIdx
              pendingFocusIdx = undefined
              lastWritten = nextNode.textContent
              renderCard(nextNode, targetFocus)
              return true
            },
          }
        },
      },
    },
    view() {
      return {
        update(view: EditorView) {
          const { state } = view
          const sel = state.selection
          if (!sel.empty || !view.hasFocus) {
            callbacks.onSlashChange(null)
            return
          }
          const $from = sel.$from
          // 仅在顶层段落触发块级斜杠菜单，避免列表项内 `- /3col` 生成缩进代码块破坏解包
          if ($from.depth !== 1 || $from.parent.type.name !== 'paragraph') {
            callbacks.onSlashChange(null)
            return
          }
          const textBefore = $from.parent.textBetween(0, $from.parentOffset, '\uFFFC', '\uFFFC')
          const match = /(?:^|\s)\/([a-zA-Z0-9\u4e00-\u9fa5_-]{0,16})$/.exec(textBefore)
          if (!match) {
            callbacks.onSlashChange(null)
            return
          }
          const query = match[1]
          const slashLen = query.length + 1
          const from = sel.from - slashLen
          const to = sel.from
          try {
            const coords = view.coordsAtPos(sel.from)
            callbacks.onSlashChange({
              query,
              from,
              to,
              top: coords.bottom + 6,
              left: coords.left,
            })
          } catch {
            callbacks.onSlashChange(null)
          }
        },
      }
    },
  })
}

const ContentEditor = forwardRef<
  ContentEditorHandle,
  {
    md: string
    onMd: (md: string) => void
    onInsertImage?: (file: File) => void
    onInsertSnippet?: (snippet: InsertSnippet) => void
    fullWidth?: boolean
  }
>(function ContentEditor({ md, onMd, onInsertImage, onInsertSnippet, fullWidth = false }, ref) {
  const host = useRef<HTMLDivElement>(null)
  const imgInputRef = useRef<HTMLInputElement>(null)
  const selfEmittedRef = useRef<Set<string>>(new Set())
  const sourceRef = useRef('')
  const editorRef = useRef<Editor | null>(null)
  const pmViewRef = useRef<EditorView | null>(null)
  const buildGenRef = useRef(0)
  const onMdRef = useRef(onMd)
  onMdRef.current = onMd

  const [colPopover, setColPopover] = useState<ColPopoverRequest | null>(null)
  const [slashState, setSlashState] = useState<SlashMenuState | null>(null)
  const [slashIdx, setSlashIdx] = useState(0)
  const slashStateRef = useRef<SlashMenuState | null>(null)
  const slashIdxRef = useRef(0)
  slashStateRef.current = slashState
  slashIdxRef.current = slashIdx

  const filteredSlash = useMemo(() => (slashState ? filterSlashCommands(slashState.query) : []), [slashState])
  const filteredSlashRef = useRef<readonly SlashCommandItem[]>(filteredSlash)
  filteredSlashRef.current = filteredSlash

  useEffect(() => {
    setSlashIdx(0)
  }, [slashState?.query])

  // Close column popover on outside click / Escape
  useEffect(() => {
    if (!colPopover) return
    const onDown = () => setColPopover(null)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setColPopover(null)
    }
    window.addEventListener('mousedown', onDown)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('mousedown', onDown)
      window.removeEventListener('keydown', onKey)
    }
  }, [colPopover])

  const executeSlashCommand = useCallback((item: SlashCommandItem) => {
    const view = pmViewRef.current
    const st = slashStateRef.current
    if (!view || !st) return
    setSlashState(null)

    if (item.insertKind === 'inline') {
      const tr = view.state.tr.insertText(item.markdown, st.from, st.to)
      view.dispatch(tr)
      view.focus()
      return
    }

    // 1. Standalone multi-column block -> insert native cvcols node directly at cursor!
    const trimmedMd = item.markdown.trim()
    if (isMultColumnStart(trimmedMd.split('\n')[0] || '') && !trimmedMd.includes('\n## ')) {
      const codeType = view.state.schema.nodes.code_block
      if (codeType) {
        const $from = view.state.doc.resolve(st.from)
        const blockStart = $from.before($from.depth)
        const blockEnd = $from.after($from.depth)
        const onlySlashInPara = $from.parent.textContent.trim() === `/${st.query}`
        const node = codeType.create({ language: CV_COLS }, view.state.schema.text(trimmedMd))
        if (onlySlashInPara) {
          view.dispatch(view.state.tr.replaceWith(blockStart, blockEnd, node))
        } else {
          view.dispatch(view.state.tr.delete(st.from, st.to).insert(blockEnd - (st.to - st.from), node))
        }
        view.focus()
        return
      }
    }

    // 2. General multi-line section/table/quote/hr block -> serialize synchronously at cursor via marker (zero debounce race!)
    const marker = `CVKITSLASHINSERT${Date.now()}`
    view.dispatch(view.state.tr.insertText(marker, st.from, st.to))
    let serializedNow = sourceRef.current
    editorRef.current?.action(ctx => {
      const serFn = ctx.get(serializerCtx)
      const doc = view.state.doc
      const schema = doc.type.schema
      const chunks = doc.children.map(n => serFn(schema.topNodeType.create(null, [n]))).join('\n\n')
      serializedNow = writebackStandardMd(sourceRef.current, chunks)
    })
    const nextMd = serializedNow.includes(marker)
      ? serializedNow.replace(marker, `\n${item.markdown}\n`).replace(/\n{3,}/g, '\n\n').trim()
      : `${serializedNow.trimEnd()}\n\n${item.markdown}`.trim()
    selfEmittedRef.current.clear()
    sourceRef.current = nextMd
    onMdRef.current(nextMd)
  }, [])

  const executeSlashRef = useRef(executeSlashCommand)
  executeSlashRef.current = executeSlashCommand

  const applyColPopoverDistribution = useCallback(
    (nextWidths: number[], nextAligns: ColumnAlign[]) => {
      const view = pmViewRef.current
      if (!view || !colPopover) return
      const node = view.state.doc.nodeAt(colPopover.pos)
      if (node?.type.name !== 'code_block' || node.attrs?.language !== CV_COLS) return
      const latest = parseSimpleFlexBlock(node.textContent)
      if (!latest) return
      const updatedBlock: ParsedFlexColumnBlock = {
        ...latest,
        widths: nextWidths,
        aligns: nextAligns,
      }
      const nextText = serializeSimpleFlexBlock(updatedBlock)
      const nextCodeNode = node.type.create(node.attrs, view.state.schema.text(nextText))
      view.dispatch(view.state.tr.replaceWith(colPopover.pos, colPopover.pos + node.nodeSize, nextCodeNode))
      setColPopover(prev => (prev ? { ...prev, block: updatedBlock } : null))
    },
    [colPopover],
  )

  useImperativeHandle(
    ref,
    () => ({
      scrollToHeading(moduleIdx: number, title?: string) {
        const root = host.current
        if (!root) return
        const headings = Array.from(root.querySelectorAll<HTMLElement>('h2'))
        const cleanTitle = title?.trim()
        const target =
          (cleanTitle
            ? headings.find(h => (h.textContent || '').trim() === cleanTitle) ??
              headings.find(h => (h.textContent || '').trim().includes(cleanTitle))
            : undefined) ?? headings[moduleIdx]
        if (!target) return
        target.scrollIntoView({ behavior: 'smooth', block: 'center' })
        target.classList.add('cv-md-jump-highlight')
        setTimeout(() => target.classList.remove('cv-md-jump-highlight'), 1400)
      },
    }),
    [],
  )

  // 仅在真正卸载组件时销毁 Milkdown，避免因自身编辑触发 md 变化导致 cleanup 误杀编辑器变空白
  useEffect(() => {
    return () => {
      buildGenRef.current += 1
      editorRef.current?.destroy()
      editorRef.current = null
      pmViewRef.current = null
    }
  }, [])

  // 仅在首次挂载或收到外部 md 变化（源码编辑/画布直改/撤销/换模板）时重建实例
  useEffect(() => {
    if (editorRef.current && selfEmittedRef.current.has(md)) {
      return
    }
    selfEmittedRef.current.clear()
    sourceRef.current = md
    setColPopover(null)
    setSlashState(null)
    const gen = ++buildGenRef.current

    editorRef.current?.destroy()
    editorRef.current = null
    pmViewRef.current = null
    if (!host.current) return
    host.current.replaceChildren()

    const studioPlugin = createVisualColumnsAndSlashPlugin({
      onOpenColPopover: req => setColPopover(req),
      onSlashChange: next => setSlashState(next),
      onSlashKeyDown: key => {
        const st = slashStateRef.current
        const items = filteredSlashRef.current
        if (!st || !items.length) return false
        if (key === 'Escape') {
          setSlashState(null)
          return true
        }
        if (key === 'ArrowDown') {
          setSlashIdx(i => (i + 1) % items.length)
          return true
        }
        if (key === 'ArrowUp') {
          setSlashIdx(i => (i - 1 + items.length) % items.length)
          return true
        }
        if (key === 'Enter') {
          const picked = items[Math.min(slashIdxRef.current, items.length - 1)]
          if (picked) executeSlashRef.current(picked)
          return true
        }
        return false
      },
    })

    const viewCapturePlugin = new Plugin({
      view(view) {
        pmViewRef.current = view
        return {
          destroy() {
            if (pmViewRef.current === view) pmViewRef.current = null
          },
        }
      },
    })

    void Editor.make()
      .config(ctx => {
        ctx.set(rootCtx, host.current!)
        ctx.set(defaultValueCtx, wrapDirectives(md))
        ctx.update(prosePluginsCtx, prev => [...prev, viewCapturePlugin, studioPlugin])
        ctx.get(listenerCtx).updated((ctx2, doc) => {
          if (buildGenRef.current !== gen) return
          const schema = doc.type.schema
          const ser = (n: PMNode) => ctx2.get(serializerCtx)(schema.topNodeType.create(null, [n]))
          const out = writebackStandardMd(sourceRef.current, doc.children.map(ser).join('\n\n'))
          if (out === sourceRef.current) return
          sourceRef.current = out
          if (selfEmittedRef.current.size > 24) selfEmittedRef.current.clear()
          selfEmittedRef.current.add(out)
          onMdRef.current(out)
        })
      })
      .use(commonmark)
      .use(gfm)
      .use(history)
      .use(listener)
      .create()
      .then(ed => {
        if (buildGenRef.current !== gen) {
          ed.destroy()
        } else {
          editorRef.current = ed
        }
      })
  }, [md])

  const runCmd = <T,>(key: CmdKey<T>, payload?: T) => {
    editorRef.current?.action(ctx => {
      ctx.get(commandsCtx).call(key, payload)
    })
  }

  return (
    <div className="h-full flex flex-col bg-[var(--surface-card)] text-[var(--ink-primary)] relative">
      {onInsertImage && (
        <input
          ref={imgInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={e => {
            const f = e.target.files?.[0]
            if (f) onInsertImage(f)
            e.target.value = ''
          }}
        />
      )}

      {/* 标准 Markdown 自适应换行富文本工具栏 */}
      <div className="flex flex-wrap items-center gap-0.5 px-2.5 py-1 min-h-9 border-b border-[var(--border-default)] bg-[var(--surface-subtle)]/70 shrink-0">
        <Button
          variant="ghost"
          size="sm"
          className="h-7 px-1.5 font-semibold shrink-0"
          title="一级标题"
          onClick={() => runCmd(wrapInHeadingCommand.key, 1)}
        >
          H1
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="h-7 px-1.5 font-semibold shrink-0"
          title="章节标题"
          onClick={() => runCmd(wrapInHeadingCommand.key, 2)}
        >
          H2
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="h-7 px-1.5 font-semibold shrink-0"
          title="小节标题"
          onClick={() => runCmd(wrapInHeadingCommand.key, 3)}
        >
          H3
        </Button>
        <span className="h-4 w-px bg-[var(--border-default)] mx-1 shrink-0" aria-hidden="true" />
        <Button
          variant="ghost"
          size="sm"
          className="h-7 px-1.5 shrink-0"
          title="加粗"
          onClick={() => runCmd(toggleStrongCommand.key)}
        >
          <Icon name="bold" size={13} />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="h-7 px-1.5 shrink-0"
          title="斜体"
          onClick={() => runCmd(toggleEmphasisCommand.key)}
        >
          <Icon name="italic" size={13} />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="h-7 px-1.5 shrink-0"
          title="行内代码标签"
          onClick={() => runCmd(toggleInlineCodeCommand.key)}
        >
          <Icon name="code" size={13} />
        </Button>
        <span className="h-4 w-px bg-[var(--border-default)] mx-1 shrink-0" aria-hidden="true" />
        <Button
          variant="ghost"
          size="sm"
          className="h-7 px-1.5 shrink-0"
          title="无序列表"
          onClick={() => runCmd(wrapInBulletListCommand.key)}
        >
          <Icon name="list" size={13.5} />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="h-7 px-1.5 shrink-0"
          title="有序列表"
          onClick={() => runCmd(wrapInOrderedListCommand.key)}
        >
          <Icon name="list-ordered" size={13.5} />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="h-7 px-1.5 shrink-0"
          title="引用块"
          onClick={() => runCmd(wrapInBlockquoteCommand.key)}
        >
          <Icon name="quote" size={13} />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="h-7 px-1.5 shrink-0"
          title="分割线"
          onClick={() => runCmd(insertHrCommand.key)}
        >
          <Icon name="minus" size={13} />
        </Button>
        {onInsertImage && (
          <Button
            variant="ghost"
            size="sm"
            className="h-7 px-1.5 shrink-0"
            title="插入图片"
            onClick={() => imgInputRef.current?.click()}
          >
            <Icon name="image" size={13.5} />
          </Button>
        )}
        {onInsertSnippet && (
          <>
            <span className="h-4 w-px bg-[var(--border-default)] mx-1 shrink-0" aria-hidden="true" />
            <DropdownMenu
              align="left"
              widthClass="min-w-[230px]"
              trigger={({ open, toggle }) => (
                <Button
                  variant={open ? 'accent' : 'secondary'}
                  size="sm"
                  icon="plus"
                  iconRight="chevron-down"
                  className="h-7 px-2 shrink-0"
                  aria-expanded={open}
                  onClick={toggle}
                >
                  插入模块
                </Button>
              )}
              items={INSERT_SNIPPETS.map((s, idx) => ({
                id: s.id,
                label: s.label,
                hint: s.category === 'section' ? '经历' : '排版',
                dividerBefore: idx > 0 && INSERT_SNIPPETS[idx - 1].category !== s.category,
                onSelect: () => onInsertSnippet(s),
              }))}
            />
          </>
        )}
        <span className="ml-auto pl-2 text-[11px] text-[var(--ink-muted)] truncate hidden 2xl:inline">
          输入 <code className="px-1 py-0.5 rounded bg-[var(--surface-hover)] font-mono">/</code> 快捷插模块 · 多栏卡片支持直调列宽
        </span>
      </div>

      {/* 标准 Markdown 可视化编辑区（支持真实比例分栏卡片 + / 快捷命令） */}
      <div
        className="flex-1 min-h-0 overflow-auto"
        onScroll={() => {
          if (slashStateRef.current) setSlashState(null)
          if (colPopover) setColPopover(null)
        }}
      >
        <div
          ref={host}
          className={`content-editor ${
            fullWidth ? 'max-w-[780px] mx-auto px-6 sm:px-10 py-6' : 'p-4'
          } text-[13.5px] leading-[1.75] [&_.ProseMirror]:outline-none [&_.ProseMirror]:space-y-2.5 [&_h1]:text-[20px] [&_h1]:font-bold [&_h1]:tracking-tight [&_h2]:text-[15px] [&_h2]:font-bold [&_h2]:pt-3 [&_h2]:border-b [&_h2]:border-[var(--border-default)] [&_h2]:pb-1 [&_h2]:text-[var(--ink-primary)] [&_h3]:text-[14px] [&_h3]:font-semibold [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:space-y-1 [&_blockquote]:border-l-2 [&_blockquote]:border-[var(--brand-ring)] [&_blockquote]:pl-3 [&_blockquote]:text-[var(--ink-secondary)] [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:rounded-[4px] [&_code]:bg-[var(--surface-subtle)] [&_code]:font-mono [&_code]:text-[12px] [&_.cv-icon-token]:px-1.5 [&_.cv-icon-token]:py-[1px] [&_.cv-icon-token]:rounded-[4px] [&_.cv-icon-token]:bg-[var(--accent-soft)] [&_.cv-icon-token]:text-[var(--accent-fg)] [&_.cv-icon-token]:font-mono [&_.cv-icon-token]:text-[11px] [&_.cv-icon-token]:font-medium [&_a]:text-[var(--accent-fg)] [&_a]:underline [&_table]:w-full [&_table]:border-collapse [&_th]:border [&_th]:border-[var(--border-default)] [&_th]:bg-[var(--surface-subtle)] [&_th]:px-2.5 [&_th]:py-1.5 [&_td]:border [&_td]:border-[var(--border-default)] [&_td]:px-2.5 [&_td]:py-1.5 [&_img]:max-w-[96px] [&_img]:max-h-[96px] [&_img]:object-cover [&_img]:rounded-[var(--radius-md)] [&_img]:border [&_img]:border-[var(--border-default)] [&_.cv-dir-pill]:my-2 [&_.cv-dir-pill]:flex [&_.cv-dir-pill]:items-center [&_.cv-dir-pill]:gap-2 [&_.cv-dir-pill]:select-none [&_.cv-dir-pill]:before:content-[''] [&_.cv-dir-pill]:before:flex-1 [&_.cv-dir-pill]:before:h-px [&_.cv-dir-pill]:before:bg-[var(--border-default)] [&_.cv-dir-pill]:after:content-[attr(data-cv-dir-label)] [&_.cv-dir-pill]:after:px-2 [&_.cv-dir-pill]:after:py-0.5 [&_.cv-dir-pill]:after:rounded-full [&_.cv-dir-pill]:after:bg-[var(--comp-soft)] [&_.cv-dir-pill]:after:text-[var(--comp-fg)] [&_.cv-dir-pill]:after:text-[10.5px] [&_.cv-dir-pill]:after:font-medium [&_.cv-md-jump-highlight]:bg-[var(--accent-soft)] [&_.cv-md-jump-highlight]:outline [&_.cv-md-jump-highlight]:outline-2 [&_.cv-md-jump-highlight]:outline-[var(--brand-ring)] [&_.cv-md-jump-highlight]:rounded-[4px] [&_.cv-col-card]:my-2 [&_.cv-col-card]:p-2 [&_.cv-col-card]:rounded-[8px] [&_.cv-col-card]:border [&_.cv-col-card]:border-[var(--border-default)] [&_.cv-col-card]:bg-[var(--surface-subtle)]/40 [&_.cv-col-bar]:flex [&_.cv-col-bar]:items-center [&_.cv-col-bar]:justify-between [&_.cv-col-bar]:gap-2 [&_.cv-col-bar]:mb-1.5 [&_.cv-col-badge]:font-mono [&_.cv-col-badge]:text-[10.5px] [&_.cv-col-badge]:text-[var(--ink-muted)] [&_.cv-col-actions]:flex [&_.cv-col-actions]:items-center [&_.cv-col-actions]:gap-1 [&_.cv-col-btn]:h-5 [&_.cv-col-btn]:px-1.5 [&_.cv-col-btn]:rounded-[4px] [&_.cv-col-btn]:border [&_.cv-col-btn]:border-[var(--border-default)] [&_.cv-col-btn]:bg-[var(--surface-card)] [&_.cv-col-btn]:text-[10.5px] [&_.cv-col-btn]:font-medium [&_.cv-col-btn]:text-[var(--ink-secondary)] [&_.cv-col-btn]:cursor-pointer [&_.cv-col-btn:hover]:border-[var(--brand-ring)] [&_.cv-col-btn:hover]:text-[var(--accent-fg)] [&_.cv-col-btn-accent]:text-[var(--accent-fg)] [&_.cv-col-btn-accent]:border-[var(--brand-ring)]/50 [&_.cv-col-grid]:grid [&_.cv-col-grid]:gap-1.5 [&_.cv-col-cell]:relative [&_.cv-col-cell]:rounded-[6px] [&_.cv-col-cell]:border [&_.cv-col-cell]:border-[var(--border-default)] [&_.cv-col-cell]:bg-[var(--surface-card)] [&_.cv-col-cell]:px-2 [&_.cv-col-cell]:py-1 [&_.cv-col-cell:focus-within]:border-[var(--brand-ring)] [&_.cv-col-input]:w-full [&_.cv-col-input]:bg-transparent [&_.cv-col-input]:text-[12.5px] [&_.cv-col-input]:leading-[1.55] [&_.cv-col-input]:text-[var(--ink-primary)] [&_.cv-col-input]:outline-none [&_.cv-col-input]:resize-none [&_.cv-col-input]:overflow-hidden [&_.cv-col-edge]:opacity-0 [&_.cv-col-cell:hover_.cv-col-edge]:opacity-100 [&_.cv-col-edge]:absolute [&_.cv-col-edge]:top-1/2 [&_.cv-col-edge]:-translate-y-1/2 [&_.cv-col-edge]:w-4 [&_.cv-col-edge]:h-4 [&_.cv-col-edge]:rounded-full [&_.cv-col-edge]:bg-[var(--action-primary-bg)] [&_.cv-col-edge]:text-[var(--action-primary-fg)] [&_.cv-col-edge]:text-[11px] [&_.cv-col-edge]:leading-none [&_.cv-col-edge]:flex [&_.cv-col-edge]:items-center [&_.cv-col-edge]:justify-center [&_.cv-col-edge]:cursor-pointer [&_.cv-col-edge]:z-10 [&_.cv-col-edge-left]:-left-2 [&_.cv-col-edge-right]:-right-2 [&_.cv-col-del]:opacity-0 [&_.cv-col-cell:hover_.cv-col-del]:opacity-100 [&_.cv-col-del]:absolute [&_.cv-col-del]:-top-2 [&_.cv-col-del]:right-1 [&_.cv-col-del]:w-4 [&_.cv-col-del]:h-4 [&_.cv-col-del]:rounded-full [&_.cv-col-del]:bg-[var(--surface-card)] [&_.cv-col-del]:border [&_.cv-col-del]:border-[var(--border-default)] [&_.cv-col-del]:text-[var(--ink-muted)] [&_.cv-col-del:hover]:text-[var(--status-danger-fg)] [&_.cv-col-del]:text-[11px] [&_.cv-col-del]:leading-none [&_.cv-col-del]:flex [&_.cv-col-del]:items-center [&_.cv-col-del]:justify-center [&_.cv-col-del]:cursor-pointer`}
        />
      </div>

      {/* 可视化多栏列宽分布浮层（共享 Figma UI3 零阴影组件） */}
      {colPopover && (
        <div
          role="dialog"
          aria-label="调整列宽分布"
          className="fixed z-[var(--z-popover)] rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] overflow-hidden"
          style={{
            top: Math.max(12, Math.min(window.innerHeight - 360, colPopover.top)),
            left: Math.max(12, Math.min(window.innerWidth - 310, colPopover.left - 292)),
          }}
        >
          <ColumnDistributionPanel
            colCount={colPopover.block.contents.length}
            widths={colPopover.block.widths}
            aligns={colPopover.block.aligns}
            onChange={applyColPopoverDistribution}
            onClose={() => setColPopover(null)}
          />
        </div>
      )}

      {/* `/` 双语拼音与英文快捷插入菜单 */}
      {slashState && filteredSlash.length > 0 && (
        <div
          role="listbox"
          aria-label="快捷插入菜单"
          className="fixed z-[var(--z-popover)] w-[280px] max-h-[300px] overflow-y-auto p-1 rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)]"
          style={{
            top: Math.max(12, Math.min(window.innerHeight - 316, slashState.top)),
            left: Math.max(12, Math.min(window.innerWidth - 296, slashState.left)),
          }}
          onMouseDown={e => e.preventDefault()}
        >
          <div className="px-2 py-1 text-[10px] font-semibold text-[var(--ink-muted)] flex items-center justify-between">
            <span>快捷插入</span>
            <span className="font-studio-mono">↑↓ · Enter</span>
          </div>
          {filteredSlash.map((item, idx) => {
            const active = idx === slashIdx
            return (
              <button
                key={item.id}
                type="button"
                role="option"
                aria-selected={active}
                onMouseEnter={() => setSlashIdx(idx)}
                onClick={() => executeSlashCommand(item)}
                className={`w-full text-left px-2 py-1.5 rounded-[var(--radius-md)] cursor-pointer transition-colors ${
                  active
                    ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)]'
                    : 'text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)]'
                }`}
              >
                <div className="text-[12px] font-medium truncate">{item.label}</div>
                <div className="text-[10.5px] text-[var(--ink-muted)] truncate">{item.desc}</div>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
})

export default ContentEditor
