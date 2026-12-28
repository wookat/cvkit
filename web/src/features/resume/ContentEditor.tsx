// 模式二 · 标准 Markdown 所见即所得编辑器（Milkdown/ProseMirror + 真实比例可视化多栏卡片 + `/` 拼音英文斜杠菜单 + 无损保真 ::: 指令）
import {
  type CmdKey,
  commandsCtx,
  defaultValueCtx,
  Editor,
  parserCtx,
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
import { Plugin, PluginKey, TextSelection } from '@milkdown/kit/prose/state'
import { Decoration, DecorationSet, type EditorView } from '@milkdown/kit/prose/view'
import '@milkdown/kit/prose/view/style/prosemirror.css'
import { getEditorCopy } from '../../core/editorCopy'
import { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react'
import type { AgentSelectionContext } from '../../../../shared/types'
import {
  defaultColumnAligns,
  defaultColumnWidths,
  formatRatioSummary,
  type ColumnAlign,
} from '../../../../shared/columnRatios'
import { ICON_NAME_SET, renderInlineSvgIcon } from '../../../../shared/mth/icons'
import { parseNormalText } from '../../../../shared/mth/lib/core/parseText'
import {
  isAnyContainerOpen,
  isCvmdClose,
  isCvmdColSep,
  isCvmdColsOpen,
  isCvmdHeaderOpen,
  isCvmdMainOpen,
  isHeadLayoutEnd,
  isHeadLayoutStart,
  isMainLayoutEnd,
  isMainLayoutStart,
  isMultColumn,
  isMultColumnEnd,
  isMultColumnStart,
  parseSingleLineCols,
} from '../../../../shared/mth/utils/index'
import { splitBlocks } from '../../core/serial/blocks'
import { normalizeMd } from '../../core/serial/normalize'
import { unescapeCvmdSyntax } from '../../core/serial/surgical'
import { Button, DropdownMenu, Icon } from '../../design-system'
import {
  applyInlineFormatInElement,
  serializeEditableDomToMd,
  type InlineFormatKind,
} from './canvasEdit'
import {
  parseSimpleFlexBlock,
  serializeSimpleFlexBlock,
  type ParsedFlexColumnBlock,
} from './canvasLayoutEdit'
import { ColumnDistributionPanel } from './ColumnDistributionPopover'
import { sanitizePastedPlainText } from './InlineRichInput'
import { canonicalImageKey, isAvatarImageRef, normalizeCanonicalImageSrc } from './imageMarkdown'
import { getInsertSnippets, type InsertSnippet } from './insertSnippets'
import type { InlineImageRef } from './PreviewPane'
import SelectionActionBubble from './SelectionActionBubble'
import {
  DEFAULT_INLINE_IMAGE_WIDTH,
  DEFAULT_WATERMARK_OPACITY,
  resolveImageBorderColor,
  type ImageAlign,
  type ImagePlacement,
  type InlineImageConfig,
} from './renderContract'
import { useI18n } from '../../core/i18n'
import { filterSlashCommands, type SlashCommandItem } from './slashCommands'

const norm = (s: string) => s.replace(/\s+/g, ' ').trim()

const CV_DIR = 'cvdir'
const CV_COLS = 'cvcols'

export interface ContentEditorHandle {
  scrollToHeading: (moduleIdx: number, title?: string) => void
}

/** 将 CVMD 1.0 单行 ||、顶层无嵌套 ::: cols ... ||| ... ::: 与历史 ::: start ... ::: end 打包为统一可视化 cvcols 卡片；其余区段边界保留为极简 cvdir 框线 */
export function wrapDirectives(md: string): string {
  const lines = String(md || '').split('\n')
  const out: string[] = []
  let i = 0
  let inCodeFence = false

  while (i < lines.length) {
    const rawLine = lines[i]
    const trimmed = rawLine.trim()

    if (/^```/.test(trimmed)) {
      inCodeFence = !inCodeFence
      out.push(rawLine)
      i++
      continue
    }
    if (inCodeFence) {
      out.push(rawLine)
      i++
      continue
    }

    // 1. CVMD 1.0 单行多栏 A || B 或 {68L 32R} A || B -> 统一可视化分栏卡片
    const single = parseSingleLineCols(rawLine)
    if (
      single &&
      single.cols.length >= 2 &&
      single.cols.length <= 6 &&
      !rawLine.includes('```') &&
      !rawLine.includes('![')
    ) {
      out.push(`\n\`\`\`${CV_COLS}\n${trimmed}\n\`\`\`\n`)
      i++
      continue
    }

    // 2. CVMD 1.0 块级 ::: cols ... ||| ... ::: -> 顶层无嵌套/无头像/无 H2 时提升为 cvcols 卡片
    if (isCvmdColsOpen(trimmed)) {
      let depth = 1
      let j = i + 1
      let hasNested = false
      let colCount = 1
      while (j < lines.length && depth > 0) {
        const tj = lines[j].trim()
        if (isAnyContainerOpen(tj)) {
          depth++
          hasNested = true
        } else if (isCvmdClose(tj)) {
          depth--
          if (depth === 0) break
        } else if (depth === 1 && isCvmdColSep(tj)) {
          colCount++
        }
        j++
      }

      if (depth === 0 && !hasNested && colCount >= 2 && colCount <= 6) {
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

    // 3. 历史 ::: start ... ::: end -> 同等提升为 cvcols 卡片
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

      if (depth === 0 && !hasNestedOrEnvelope && colCount >= 2 && colCount <= 6) {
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

    // 4. 其余容器边界（::: header / ::: main / ::: cols / ::: / ||| / 历史指令）以极简结构框线保护
    if (/^\s*:::/.test(rawLine) || isCvmdColSep(trimmed)) {
      out.push(`\n\`\`\`${CV_DIR}\n${trimmed}\n\`\`\`\n`)
    } else {
      out.push(rawLine)
    }
    i++
  }

  return out.join('\n')
}

export const unwrapDirectives = (ser: string) =>
  unescapeCvmdSyntax(
    ser
      .replace(/^```(?:cvdir|cvcols)\n([\s\S]*?)\n```$/gm, (_m, body: string) => body.trim())
      // 剥离 GFM 自动包裹的邮箱与裸链接尖括号（如 <a@b.com> -> a@b.com），防止 shared/mth 转义显示尖括号
      .replace(/<([A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})>/g, '$1')
      .replace(/<(https?:\/\/[^\s>]+)>/g, '$1')
      // 清理 ProseMirror/Milkdown 对空列表项与空行自动注入的 <br /> 和 &nbsp;，防止画布出现字面 <br />
      .replace(/^(\s*[-*+]\s+)<br\s*\/?>\s*$/gim, '$1')
      .replace(/<br\s*\/?>/gi, '')
      .replace(/&nbsp;/g, ' '),
  ).replace(/\n{3,}/g, '\n\n')

function formatDirectiveLabel(raw: string): string {
  const t = raw.trim()
  if (isCvmdHeaderOpen(t) || isHeadLayoutStart(t)) return '页眉区'
  if (isHeadLayoutEnd(t)) return '页眉结束'
  if (isCvmdMainOpen(t) || isMainLayoutStart(t)) return '正文区'
  if (isMainLayoutEnd(t)) return '正文结束'
  if (isCvmdColsOpen(t) || isMultColumnStart(t)) return '多栏区'
  if (isCvmdColSep(t) || isMultColumn(t)) return '分栏分隔'
  if (isCvmdClose(t) || isMultColumnEnd(t)) return '区段结束'
  return '版面区段'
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
  inlineOnly?: boolean
}

interface SelectionAiBubble {
  text: string
  top: number
  bottom: number
  left: number
  inRichCell?: boolean
}

interface ActiveRichCellCtx {
  el: HTMLElement
  commit: () => void
}

const cvStudioPluginKey = new PluginKey('cvkit-studio-md-visual')
// 同时支持 CVMD 1.0 白名单 :name: 与历史 icon:name（与 shared/mth/parseText.ts 路径与词边界完全一致）
const ICON_SYNTAX_RE = /(?:(?<![A-Za-z0-9_/:-]):([a-zA-Z0-9_]+):(?![A-Za-z0-9_/:-])|(?<![A-Za-z0-9_/:-])icon:([a-zA-Z0-9_]+)\b)/g

function clampNum(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v))
}

function computeDocImageOccurrence(doc: PMNode, targetPos: number, rawSrc: string): number {
  const targetCanon = normalizeCanonicalImageSrc(rawSrc)
  let count = 0
  doc.descendants((node, pos) => {
    if (pos >= targetPos) return false
    if (node.type.name === 'image') {
      const alt = String(node.attrs?.alt || '')
      const src = String(node.attrs?.src || '')
      if (!isAvatarImageRef(alt, src) && normalizeCanonicalImageSrc(src) === targetCanon) {
        count++
      }
    }
    return true
  })
  return count
}

function moveEnclosingTopBlock(view: EditorView, nodePos: number, delta: -1 | 1): boolean {
  const { doc } = view.state
  const $pos = doc.resolve(nodePos)
  if ($pos.depth < 1) return false
  const childIdx = $pos.index(0)
  const swapIdx = childIdx + delta
  if (swapIdx < 0 || swapIdx >= doc.childCount) return false

  let curStart = 0
  let curNode: PMNode | null = null
  let swapStart = 0
  let swapNode: PMNode | null = null
  let offset = 0
  for (let idx = 0; idx < doc.childCount; idx++) {
    const ch = doc.child(idx)
    if (idx === childIdx) {
      curStart = offset
      curNode = ch
    }
    if (idx === swapIdx) {
      swapStart = offset
      swapNode = ch
    }
    offset += ch.nodeSize
  }
  if (!curNode || !swapNode) return false

  const from = Math.min(curStart, swapStart)
  const to = Math.max(curStart + curNode.nodeSize, swapStart + swapNode.nodeSize)
  const replacement = delta < 0 ? [curNode, swapNode] : [swapNode, curNode]
  view.dispatch(view.state.tr.replaceWith(from, to, replacement))
  return true
}

function createVisualColumnsAndSlashPlugin(callbacks: {
  onOpenColPopover: (req: ColPopoverRequest) => void
  onSlashChange: (state: SlashMenuState | null) => void
  onSelectionChange?: (bubble: SelectionAiBubble | null) => void
  onActiveRichCellChange?: (ctx: ActiveRichCellCtx | null) => void
  onSlashKeyDown: (key: string) => boolean
  getImageConfig: (key: string) => InlineImageConfig | undefined
  onUpdateImageConfig?: (key: string, patch: Partial<InlineImageConfig>) => void
  onRequestReplaceImage?: (ref: InlineImageRef) => void
  onRemoveImage?: (ref: InlineImageRef) => void
  imageSyncers: Set<() => void>
}) {
  return new Plugin({
    key: cvStudioPluginKey,
    props: {
      attributes: {
        spellcheck: 'false',
      },
      handleDOMEvents: {
        blur(_view, event) {
          const rel = (event as FocusEvent).relatedTarget as HTMLElement | null
          if (rel?.closest('[data-cv-selection-bubble="1"]')) return false
          callbacks.onSlashChange(null)
          callbacks.onSelectionChange?.(null)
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
        const selFrom = state.selection.from
        const selTo = state.selection.to
        state.doc.descendants((node, pos, parent) => {
          if (
            node.isText &&
            node.text &&
            parent?.type.name !== 'code_block' &&
            !node.marks.some(mk => mk.type.name === 'inlineCode' || mk.type.name === 'code')
          ) {
            ICON_SYNTAX_RE.lastIndex = 0
            let m = ICON_SYNTAX_RE.exec(node.text)
            while (m) {
              const iconName = (m[1] || m[2] || '').toLowerCase()
              if (ICON_NAME_SET.has(iconName)) {
                const matchFrom = pos + m.index
                const matchTo = matchFrom + m[0].length
                const cursorInside = selFrom <= matchTo && selTo >= matchFrom
                if (cursorInside) {
                  // Obsidian Live Preview：光标进入时还原源码标记，确保退格/输入零卡顿
                  decos.push(
                    Decoration.inline(matchFrom, matchTo, {
                      class: 'cv-icon-token',
                      title: `CVMD 矢量图标 :${iconName}:`,
                    }),
                  )
                } else {
                  // 光标离开时渲染为 13px 内联 SVG 矢量图标（与画布完全一致）
                  decos.push(
                    Decoration.widget(
                      matchFrom,
                      view => {
                        const span = document.createElement('span')
                        span.className = 'cv-md-icon-glyph'
                        span.title = `:${iconName}:（点击编辑图标标记）`
                        span.innerHTML = renderInlineSvgIcon(iconName)
                        span.addEventListener('mousedown', e => {
                          e.preventDefault()
                          e.stopPropagation()
                          const posNow = view.posAtDOM(span, 0)
                          const target = Math.min(view.state.doc.content.size, posNow + 1)
                          view.dispatch(view.state.tr.setSelection(TextSelection.create(view.state.doc, target)))
                          view.focus()
                        })
                        return span
                      },
                      { side: -1, key: `ic-${iconName}-${matchFrom}` },
                    ),
                  )
                  decos.push(
                    Decoration.inline(matchFrom, matchTo, {
                      class: 'cv-icon-collapsed',
                    }),
                  )
                }
              }
              m = ICON_SYNTAX_RE.exec(node.text)
            }
          }
        })
        return DecorationSet.create(state.doc, decos)
      },
      nodeViews: {
        image(initialNode, view, getPos) {
          let curNode = initialNode
          const outer = document.createElement('span')
          outer.className = 'cv-md-img-wrap'
          outer.contentEditable = 'false'

          const syncDom = () => {
            const alt = String(curNode.attrs?.alt || '')
            const src = String(curNode.attrs?.src || '')
            outer.replaceChildren()

            if (isAvatarImageRef(alt, src)) {
              outer.className = 'cv-md-img-wrap cv-md-img-avatar'
              const card = document.createElement('span')
              card.className = 'cv-md-avatar-chip'
              const img = document.createElement('img')
              img.src = src
              img.alt = alt || '头像'
              img.className = 'cv-md-avatar-thumb'
              const label = document.createElement('span')
              label.className = 'cv-md-avatar-label'
              label.textContent = '简历头像（位置与边框可在右侧画布/属性栏调节）'
              card.appendChild(img)
              card.appendChild(label)
              outer.appendChild(card)
              return
            }

            const posNow = typeof getPos === 'function' ? getPos() : undefined
            const occ = typeof posNow === 'number' ? computeDocImageOccurrence(view.state.doc, posNow, src) : 0
            const imgKey = canonicalImageKey(src, occ)
            const cfg = callbacks.getImageConfig(imgKey) ?? {}
            const placement: ImagePlacement = cfg.placement ?? 'inline'
            const align: ImageAlign = cfg.align ?? 'center'
            const widthPx = clampNum(Math.round(cfg.width ?? DEFAULT_INLINE_IMAGE_WIDTH), 40, 720)
            const opacity = cfg.opacity ?? (placement === 'watermark' ? DEFAULT_WATERMARK_OPACITY : 1)

            outer.className = `cv-md-img-wrap cv-md-img-align-${align}`

            const figure = document.createElement('span')
            figure.className = 'cv-md-img-figure'

            // 顶部紧凑控制条（零阴影）
            const bar = document.createElement('span')
            bar.className = 'cv-md-img-bar'

            const badge = document.createElement('span')
            badge.className = 'cv-md-img-badge'
            badge.textContent =
              placement === 'watermark'
                ? `底层水印 · ${Math.round(opacity * 100)}%`
                : placement === 'floating'
                  ? `自由浮动 · ${widthPx}px`
                  : `正文流 · ${widthPx}px`
            bar.appendChild(badge)

            const mkBtn = (label: string, title: string, active: boolean, danger: boolean, onClick: () => void) => {
              const b = document.createElement('button')
              b.type = 'button'
              b.textContent = label
              b.title = title
              b.className = `cv-md-img-btn${active ? ' is-active' : ''}${danger ? ' is-danger' : ''}`
              b.addEventListener('mousedown', e => e.preventDefault())
              b.addEventListener('click', e => {
                e.preventDefault()
                e.stopPropagation()
                onClick()
              })
              return b
            }

            if (callbacks.onUpdateImageConfig) {
              const updateCfg = callbacks.onUpdateImageConfig
              bar.appendChild(
                mkBtn('−', '缩小宽度 20px', false, false, () =>
                  updateCfg(imgKey, { width: clampNum(widthPx - 20, 40, 720) }),
                ),
              )
              bar.appendChild(
                mkBtn('+', '增大宽度 20px', false, false, () =>
                  updateCfg(imgKey, { width: clampNum(widthPx + 20, 40, 720) }),
                ),
              )

              if (placement === 'inline') {
                for (const [al, lbl] of [
                  ['left', '左'],
                  ['center', '中'],
                  ['right', '右'],
                ] as const) {
                  bar.appendChild(
                    mkBtn(lbl, `切换为${lbl}对齐`, align === al, false, () => updateCfg(imgKey, { align: al })),
                  )
                }
              }

              for (const [pl, lbl] of [
                ['inline', '正文'],
                ['floating', '浮动'],
                ['watermark', '水印'],
              ] as const) {
                bar.appendChild(
                  mkBtn(lbl, `切换为${lbl}层级`, placement === pl, false, () => {
                    const patch: Partial<InlineImageConfig> = { placement: pl, width: widthPx }
                    if (pl === 'watermark') {
                      patch.left = cfg.left ?? 220
                      patch.top = cfg.top ?? 320
                      patch.opacity = opacity > 0.4 ? DEFAULT_WATERMARK_OPACITY : opacity
                    } else if (pl === 'floating') {
                      patch.left = cfg.left ?? 520
                      patch.top = cfg.top ?? 120
                      if (placement === 'watermark') patch.opacity = 1
                    } else if (placement === 'watermark') {
                      patch.opacity = 1
                    }
                    updateCfg(imgKey, patch)
                  }),
                )
              }
            }

            bar.appendChild(
              mkBtn('↑', '上移此图片段落', false, false, () => {
                const p = typeof getPos === 'function' ? getPos() : undefined
                if (typeof p === 'number') moveEnclosingTopBlock(view, p, -1)
              }),
            )
            bar.appendChild(
              mkBtn('↓', '下移此图片段落', false, false, () => {
                const p = typeof getPos === 'function' ? getPos() : undefined
                if (typeof p === 'number') moveEnclosingTopBlock(view, p, 1)
              }),
            )

            const refObj: InlineImageRef = { alt, src, occurrence: occ }
            if (callbacks.onRequestReplaceImage) {
              const reqRep = callbacks.onRequestReplaceImage
              bar.appendChild(mkBtn('替换', '替换为本地新图片', false, false, () => reqRep(refObj)))
            }
            bar.appendChild(
              mkBtn('删除', '删除此图片', false, true, () => {
                if (callbacks.onRemoveImage) {
                  callbacks.onRemoveImage(refObj)
                } else {
                  const p = typeof getPos === 'function' ? getPos() : undefined
                  if (typeof p === 'number') {
                    view.dispatch(view.state.tr.delete(p, p + curNode.nodeSize))
                  }
                }
              }),
            )

            const img = document.createElement('img')
            img.src = src
            img.alt = alt || '插图'
            img.className = 'cv-md-img-real'
            img.style.width = `${Math.min(widthPx, 640)}px`
            img.style.maxWidth = '100%'
            img.style.height = 'auto'
            img.style.opacity = String(opacity)
            if (typeof cfg.radius === 'number' && cfg.radius > 0) {
              img.style.borderRadius = `${Math.round(cfg.radius)}px`
            }
            if (typeof cfg.borderWidth === 'number' && cfg.borderWidth > 0) {
              img.style.border = `${Math.round(cfg.borderWidth)}px solid ${resolveImageBorderColor(cfg.borderColor)}`
            }

            figure.appendChild(bar)
            figure.appendChild(img)
            outer.appendChild(figure)
          }

          syncDom()
          callbacks.imageSyncers.add(syncDom)

          return {
            dom: outer,
            stopEvent: () => true,
            ignoreMutation: () => true,
            update(nextNode: PMNode) {
              if (nextNode.type !== curNode.type) return false
              curNode = nextNode
              syncDom()
              return true
            },
            destroy() {
              callbacks.imageSyncers.delete(syncDom)
            },
          }
        },
        code_block(initialNode, view, getPos) {
          const lang = String(initialNode.attrs?.language || '')

          // 1. 去模板化隐藏结构边界锚点：后台 100% 无损保留 ::: header / ::: cols / ::: / |||，界面保持 Word 级极净文档观感
          if (lang === CV_DIR) {
            const anchor = document.createElement('div')
            anchor.className = 'cv-dir-anchor'
            anchor.contentEditable = 'false'
            anchor.setAttribute('aria-hidden', 'true')
            anchor.setAttribute('data-cv-dir-label', formatDirectiveLabel(initialNode.textContent.trim()))
            return {
              dom: anchor,
              stopEvent: () => true,
              ignoreMutation: () => true,
              update(nextNode: PMNode) {
                if (nextNode.type !== initialNode.type || nextNode.attrs?.language !== CV_DIR) return false
                anchor.setAttribute('data-cv-dir-label', formatDirectiveLabel(nextNode.textContent.trim()))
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

            if (count < 6) {
              const addBtn = document.createElement('button')
              addBtn.type = 'button'
              addBtn.className = 'cv-col-btn'
              addBtn.textContent = '+ 加一列'
              addBtn.title = '在右侧增加一列（最多 6 列）'
              addBtn.addEventListener('mousedown', e => e.preventDefault())
              addBtn.addEventListener('click', e => {
                e.stopPropagation()
                const latest = getLatest()
                if (latest.contents.length >= 6) return
                const nextCount = latest.contents.length + 1
                commitBlock(
                  {
                    widths: defaultColumnWidths(nextCount),
                    aligns: defaultColumnAligns(nextCount),
                    contents: [...latest.contents, '新列内容'],
                    singleLine: latest.singleLine,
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

            const richCells: HTMLDivElement[] = []

            for (let idx = 0; idx < count; idx++) {
              const cell = document.createElement('div')
              cell.className = 'cv-col-cell'

              // Left & right insert +
              if (count < 6) {
                const addLeft = document.createElement('button')
                addLeft.type = 'button'
                addLeft.className = 'cv-col-edge cv-col-edge-left'
                addLeft.textContent = '+'
                addLeft.title = '在左侧插入一列'
                addLeft.addEventListener('mousedown', e => e.preventDefault())
                addLeft.addEventListener('click', e => {
                  e.stopPropagation()
                  const latest = getLatest()
                  if (latest.contents.length >= 6) return
                  const nextCount = latest.contents.length + 1
                  const nextContents = [...latest.contents]
                  nextContents.splice(idx, 0, '')
                  commitBlock(
                    {
                      widths: defaultColumnWidths(nextCount),
                      aligns: defaultColumnAligns(nextCount),
                      contents: nextContents,
                      singleLine: latest.singleLine,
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
                  if (latest.contents.length >= 6) return
                  const nextCount = latest.contents.length + 1
                  const nextContents = [...latest.contents]
                  nextContents.splice(idx + 1, 0, '')
                  commitBlock(
                    {
                      widths: defaultColumnWidths(nextCount),
                      aligns: defaultColumnAligns(nextCount),
                      contents: nextContents,
                      singleLine: latest.singleLine,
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
                      singleLine: latest.singleLine,
                    },
                    true,
                    Math.max(0, idx - 1),
                  )
                })
                cell.appendChild(delBtn)
              }

              // 所见即所得富文本多栏单元格：真实渲染加粗/斜体/标签胶囊/荧光高亮/图标，彻底告别露出 ** 星号，支持局部选区加粗、引用与批注！
              const rich = document.createElement('div')
              rich.className = 'cv-col-rich'
              rich.contentEditable = 'true'
              rich.spellcheck = false
              rich.setAttribute('role', 'textbox')
              rich.setAttribute('aria-label', `多栏第 ${idx + 1} 列内容`)
              rich.setAttribute(
                'data-placeholder',
                idx === 0 ? '标题 / 公司' : idx === count - 1 ? '时间 / 地点' : '职位 / 专业',
              )
              rich.style.textAlign = parsed.aligns[idx] ?? 'left'
              rich.innerHTML = parseNormalText(parsed.contents[idx] ?? '', true)

              let isComposing = false
              const syncCellToMd = () => {
                const latest = getLatest()
                const nextMd = serializeEditableDomToMd(rich)
                if ((latest.contents[idx] ?? '') === nextMd) return
                const nextContents = [...latest.contents]
                nextContents[idx] = nextMd
                commitBlock({ ...latest, contents: nextContents }, false)
              }

              const reportCellSelection = () => {
                const sel = window.getSelection()
                if (!sel || sel.isCollapsed || sel.rangeCount === 0) {
                  callbacks.onSelectionChange?.(null)
                  return
                }
                const range = sel.getRangeAt(0)
                if (!rich.contains(range.commonAncestorContainer)) return
                const selectedText = sel.toString().trim()
                if (selectedText.length < 1) {
                  callbacks.onSelectionChange?.(null)
                  return
                }
                const rect = range.getBoundingClientRect()
                if (!rect || (rect.width === 0 && rect.height === 0)) return
                callbacks.onSelectionChange?.({
                  text: selectedText.slice(0, 1500),
                  top: rect.top,
                  bottom: rect.bottom,
                  left: rect.left + rect.width / 2,
                  inRichCell: true,
                })
              }

              rich.addEventListener('focus', () => {
                callbacks.onActiveRichCellChange?.({ el: rich, commit: syncCellToMd })
              })
              rich.addEventListener('blur', e => {
                const rel = (e as FocusEvent).relatedTarget as HTMLElement | null
                if (rel?.closest('[data-cv-selection-bubble="1"]') || rel?.closest('[data-cv-md-toolbar="1"]')) {
                  return
                }
                if (!isComposing) syncCellToMd()
                callbacks.onActiveRichCellChange?.(null)
                callbacks.onSelectionChange?.(null)
              })
              rich.addEventListener('compositionstart', () => {
                isComposing = true
              })
              rich.addEventListener('compositionend', () => {
                isComposing = false
                syncCellToMd()
              })
              rich.addEventListener('input', () => {
                if (!isComposing) syncCellToMd()
              })
              rich.addEventListener('mouseup', () => requestAnimationFrame(reportCellSelection))
              rich.addEventListener('keyup', () => requestAnimationFrame(reportCellSelection))
              rich.addEventListener('paste', e => {
                e.preventDefault()
                const clean = sanitizePastedPlainText(e.clipboardData?.getData('text/plain') || '')
                if (!clean) return
                try {
                  document.execCommand('insertText', false, clean)
                } catch {
                  rich.textContent = `${rich.textContent || ''}${clean}`
                }
                syncCellToMd()
              })
              rich.addEventListener('keydown', e => {
                if (e.isComposing || isComposing) return
                if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
                  e.preventDefault()
                  e.stopPropagation()
                  if (applyInlineFormatInElement(document, rich, 'strong')) syncCellToMd()
                  return
                }
                if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'i') {
                  e.preventDefault()
                  e.stopPropagation()
                  if (applyInlineFormatInElement(document, rich, 'i')) syncCellToMd()
                  return
                }
                if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'e') {
                  e.preventDefault()
                  e.stopPropagation()
                  if (applyInlineFormatInElement(document, rich, 'code')) syncCellToMd()
                  return
                }
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  syncCellToMd()
                  const nextIdx = idx + 1
                  if (nextIdx < richCells.length) {
                    richCells[nextIdx].focus()
                  } else {
                    rich.blur()
                    view.focus()
                  }
                  return
                }
                if (e.key === 'Backspace' && !(rich.textContent || '').trim() && count > 1) {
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
                      singleLine: latest.singleLine,
                    },
                    true,
                    Math.max(0, idx - 1),
                  )
                  return
                }
                if (e.key === 'Tab') {
                  const targetIdx = e.shiftKey ? idx - 1 : idx + 1
                  if (targetIdx >= 0 && targetIdx < richCells.length) {
                    e.preventDefault()
                    richCells[targetIdx].focus()
                  }
                  return
                }
                if (e.key === 'Escape') {
                  e.preventDefault()
                  rich.blur()
                  view.focus()
                }
              })
              richCells.push(rich)
              cell.appendChild(rich)
              grid.appendChild(cell)
            }

            wrap.appendChild(grid)
            requestAnimationFrame(() => {
              if (typeof focusIdx === 'number' && richCells[focusIdx]) {
                richCells[focusIdx].focus()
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
          if (!view.hasFocus) {
            callbacks.onSlashChange(null)
            callbacks.onSelectionChange?.(null)
            return
          }
          if (!sel.empty) {
            callbacks.onSlashChange(null)
            const selectedText = state.doc.textBetween(sel.from, sel.to, '\n').trim()
            if (selectedText.length >= 1) {
              try {
                const startCoords = view.coordsAtPos(sel.from)
                const endCoords = view.coordsAtPos(sel.to)
                callbacks.onSelectionChange?.({
                  text: selectedText.slice(0, 1500),
                  top: Math.min(startCoords.top, endCoords.top),
                  bottom: Math.max(startCoords.bottom, endCoords.bottom),
                  left: (startCoords.left + endCoords.left) / 2,
                  inRichCell: false,
                })
              } catch {
                callbacks.onSelectionChange?.(null)
              }
            } else {
              callbacks.onSelectionChange?.(null)
            }
            return
          }
          callbacks.onSelectionChange?.(null)
          const $from = sel.$from
          if ($from.parent.type.name !== 'paragraph') {
            callbacks.onSlashChange(null)
            return
          }
          const inlineOnly = $from.depth > 1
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
              inlineOnly,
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
    externalRev?: number
    onMd: (md: string) => void
    onInsertImage?: (file: File) => void
    onInsertSnippet?: (snippet: InsertSnippet) => void
    imageConfigs?: Record<string, InlineImageConfig>
    onUpdateImageConfig?: (key: string, patch: Partial<InlineImageConfig>) => void
    onReplaceInlineImage?: (img: InlineImageRef, file: File) => void
    onRemoveInlineImage?: (img: InlineImageRef) => void
    onTriggerAi?: (req: { prompt: string; autoSend?: boolean; selection?: AgentSelectionContext | null }) => void
    onQuoteToAgent?: (quote: { kind: 'text'; source: 'md'; text: string }) => void
    onAddReviewComment?: (c: { source: 'md'; excerpt: string; comment: string }) => void
    fullWidth?: boolean
  }
>(function ContentEditor(
  {
    md,
    externalRev = 0,
    onMd,
    onInsertImage,
    onInsertSnippet,
    imageConfigs,
    onUpdateImageConfig,
    onReplaceInlineImage,
    onRemoveInlineImage,
    onTriggerAi,
    onQuoteToAgent,
    onAddReviewComment,
    fullWidth = false,
  },
  ref,
) {
  const { locale, isZh } = useI18n()
  const ec = getEditorCopy(locale)
  const host = useRef<HTMLDivElement>(null)
  const imgInputRef = useRef<HTMLInputElement>(null)
  const imgReplaceInputRef = useRef<HTMLInputElement>(null)
  const pendingReplaceRef = useRef<InlineImageRef | null>(null)
  const selfEmittedRef = useRef<Set<string>>(new Set())
  const lastExternalRevRef = useRef(externalRev)
  const sourceRef = useRef('')
  const editorRef = useRef<Editor | null>(null)
  const pmViewRef = useRef<EditorView | null>(null)
  const buildGenRef = useRef(0)
  const suppressUntilRef = useRef(0)
  const onMdRef = useRef(onMd)
  onMdRef.current = onMd
  const imageConfigsRef = useRef(imageConfigs)
  imageConfigsRef.current = imageConfigs
  const onUpdateImageConfigRef = useRef(onUpdateImageConfig)
  onUpdateImageConfigRef.current = onUpdateImageConfig
  const onReplaceInlineImageRef = useRef(onReplaceInlineImage)
  onReplaceInlineImageRef.current = onReplaceInlineImage
  const onRemoveInlineImageRef = useRef(onRemoveInlineImage)
  onRemoveInlineImageRef.current = onRemoveInlineImage
  const onTriggerAiRef = useRef(onTriggerAi)
  onTriggerAiRef.current = onTriggerAi
  const imageSyncersRef = useRef<Set<() => void>>(new Set())
  const imageConfigsKey = JSON.stringify(imageConfigs ?? null)

  // 仅同步图片 NodeView 样式，绝不重建 Milkdown 实例
  useEffect(() => {
    for (const fn of imageSyncersRef.current) fn()
  }, [imageConfigsKey])

  const [colPopover, setColPopover] = useState<ColPopoverRequest | null>(null)
  const [slashState, setSlashState] = useState<SlashMenuState | null>(null)
  const [selectionAi, setSelectionAi] = useState<SelectionAiBubble | null>(null)
  const activeRichCellRef = useRef<ActiveRichCellCtx | null>(null)
  const [slashIdx, setSlashIdx] = useState(0)
  const suppressEmitRef = useRef(false)
  const slashStateRef = useRef<SlashMenuState | null>(null)
  const slashIdxRef = useRef(0)
  slashStateRef.current = slashState
  slashIdxRef.current = slashIdx

  const filteredSlash = useMemo(() => {
    if (!slashState) return []
    const all = filterSlashCommands(slashState.query, locale)
    return slashState.inlineOnly ? all.filter(x => x.insertKind === 'ai' || x.insertKind === 'inline') : all
  }, [slashState, locale])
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

    if (item.insertKind === 'ai') {
      view.dispatch(view.state.tr.delete(st.from, st.to))
      onTriggerAiRef.current?.({
        prompt: item.aiPrompt || '',
        autoSend: Boolean(item.aiAutoSend),
      })
      return
    }

    if (item.insertKind === 'inline') {
      const tr = view.state.tr.insertText(item.markdown, st.from, st.to)
      view.dispatch(tr)
      view.focus()
      return
    }

    // 1. Standalone multi-column block (single-line || or ::: cols or legacy ::: start) -> insert native cvcols card directly at cursor!
    const trimmedMd = item.markdown.trim()
    const firstLine = trimmedMd.split('\n')[0] || ''
    const isStandaloneCols =
      (!trimmedMd.includes('\n') && Boolean(parseSingleLineCols(trimmedMd))) ||
      ((isCvmdColsOpen(firstLine) || isMultColumnStart(firstLine)) && !trimmedMd.includes('\n## '))
    if (isStandaloneCols) {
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

  // 仅在首次挂载时创建 Milkdown；后续外部 md 更新（Agent/画布/填表/撤回/回放）优先通过 ProseMirror 事务免销毁热更新，零闪屏不丢滚动
  useEffect(() => {
    const externalBump = externalRev !== lastExternalRevRef.current
    if (externalBump) {
      lastExternalRevRef.current = externalRev
      selfEmittedRef.current.clear()
    }
    if (!externalBump && editorRef.current && selfEmittedRef.current.has(md)) {
      return
    }
    selfEmittedRef.current.clear()
    sourceRef.current = md
    setColPopover(null)
    setSlashState(null)
    setSelectionAi(null)

    if (editorRef.current && pmViewRef.current) {
      try {
        let applied = false
        editorRef.current.action(ctx => {
          const parser = ctx.get(parserCtx)
          const nextDoc = parser(wrapDirectives(md))
          const view = pmViewRef.current
          if (nextDoc && view) {
            suppressEmitRef.current = true
            suppressUntilRef.current = Date.now() + 320
            try {
              const tr = view.state.tr.replaceWith(0, view.state.doc.content.size, nextDoc.content)
              tr.setMeta('addToHistory', false)
              view.dispatch(tr)
              applied = true
            } finally {
              suppressEmitRef.current = false
            }
          }
        })
        if (applied) return
      } catch {
        // 回退至重建实例
      }
    }

    const gen = ++buildGenRef.current

    editorRef.current?.destroy()
    editorRef.current = null
    pmViewRef.current = null
    if (!host.current) return
    host.current.replaceChildren()

    imageSyncersRef.current.clear()
    const studioPlugin = createVisualColumnsAndSlashPlugin({
      onOpenColPopover: req => setColPopover(req),
      onSlashChange: next => setSlashState(next),
      onSelectionChange: next => setSelectionAi(next),
      onActiveRichCellChange: ctx => {
        activeRichCellRef.current = ctx
      },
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
      getImageConfig: key => imageConfigsRef.current?.[key],
      onUpdateImageConfig: (key, patch) => onUpdateImageConfigRef.current?.(key, patch),
      onRequestReplaceImage: imgRef => {
        if (!onReplaceInlineImageRef.current) return
        pendingReplaceRef.current = imgRef
        imgReplaceInputRef.current?.click()
      },
      onRemoveImage: imgRef => onRemoveInlineImageRef.current?.(imgRef),
      imageSyncers: imageSyncersRef.current,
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

    suppressUntilRef.current = Date.now() + 260
    void Editor.make()
      .config(ctx => {
        ctx.set(rootCtx, host.current!)
        ctx.set(defaultValueCtx, wrapDirectives(md))
        ctx.update(prosePluginsCtx, prev => [...prev, viewCapturePlugin, studioPlugin])
        ctx.get(listenerCtx).updated((ctx2, doc) => {
          if (buildGenRef.current !== gen || suppressEmitRef.current || Date.now() < suppressUntilRef.current) return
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
  }, [md, externalRev])

  const runCmd = <T,>(key: CmdKey<T>, payload?: T) => {
    editorRef.current?.action(ctx => {
      ctx.get(commandsCtx).call(key, payload)
    })
  }

  /** 统一局部格式化：无论光标/选区位于多栏富文本单元格内还是普通 ProseMirror 正文中，均精准仅格式化选中子串 */
  const applySmartInlineFormat = (kind: Exclude<InlineFormatKind, 'link'>) => {
    const cell = activeRichCellRef.current
    if (cell && cell.el.isConnected) {
      const sel = window.getSelection()
      if (sel && sel.rangeCount > 0 && cell.el.contains(sel.getRangeAt(0).commonAncestorContainer)) {
        if (applyInlineFormatInElement(document, cell.el, kind)) {
          cell.commit()
          return
        }
      }
    }
    if (kind === 'strong') {
      runCmd(toggleStrongCommand.key)
      return
    }
    if (kind === 'i') {
      runCmd(toggleEmphasisCommand.key)
      return
    }
    if (kind === 'code') {
      runCmd(toggleInlineCodeCommand.key)
      return
    }
    if (kind === 'highlight') {
      const view = pmViewRef.current
      if (!view || view.state.selection.empty) return
      const { from, to } = view.state.selection
      const selText = view.state.doc.textBetween(from, to, '')
      if (!selText) return
      const wrapped = selText.startsWith('==') && selText.endsWith('==') ? selText.slice(2, -2) : `==${selText}==`
      view.dispatch(view.state.tr.insertText(wrapped, from, to))
      view.focus()
    }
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
      {onReplaceInlineImage && (
        <input
          ref={imgReplaceInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={e => {
            const f = e.target.files?.[0]
            const target = pendingReplaceRef.current
            pendingReplaceRef.current = null
            if (f && target) onReplaceInlineImage(target, f)
            e.target.value = ''
          }}
        />
      )}

      {/* 标准 Markdown 自适应换行富文本工具栏（Word 级通用文档编辑体验，支持多栏格子内局部加粗/斜体/标签/高亮） */}
      <div
        data-cv-md-toolbar="1"
        className="flex flex-wrap items-center gap-0.5 px-2.5 py-1 min-h-9 border-b border-[var(--border-default)] bg-[var(--surface-subtle)]/70 shrink-0"
      >
        <Button
          variant="ghost"
          size="sm"
          className="h-7 px-1.5 font-semibold shrink-0"
          title={isZh ? '一级标题' : 'Heading 1'}
          onMouseDown={e => e.preventDefault()}
          onClick={() => runCmd(wrapInHeadingCommand.key, 1)}
        >
          H1
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="h-7 px-1.5 font-semibold shrink-0"
          title={isZh ? '章节标题' : 'Heading 2'}
          onMouseDown={e => e.preventDefault()}
          onClick={() => runCmd(wrapInHeadingCommand.key, 2)}
        >
          H2
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="h-7 px-1.5 font-semibold shrink-0"
          title={isZh ? '小节标题' : 'Heading 3'}
          onMouseDown={e => e.preventDefault()}
          onClick={() => runCmd(wrapInHeadingCommand.key, 3)}
        >
          H3
        </Button>
        <span className="h-4 w-px bg-[var(--border-default)] mx-1 shrink-0" aria-hidden="true" />
        <Button
          variant="ghost"
          size="sm"
          className="h-7 px-1.5 shrink-0"
          title={isZh ? '加粗选中文字（正文与多栏单元格均支持，Ctrl+B）' : `${ec.canvas.bold} (Ctrl+B)`}
          onMouseDown={e => e.preventDefault()}
          onClick={() => applySmartInlineFormat('strong')}
        >
          <Icon name="bold" size={13} />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="h-7 px-1.5 shrink-0"
          title={`${ec.canvas.italic} (Ctrl+I)`}
          onMouseDown={e => e.preventDefault()}
          onClick={() => applySmartInlineFormat('i')}
        >
          <Icon name="italic" size={13} />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="h-7 px-1.5 shrink-0"
          title={isZh ? '行内标签胶囊（如 985 / React，Ctrl+E）' : `${ec.canvas.inlineCode} (Ctrl+E)`}
          onMouseDown={e => e.preventDefault()}
          onClick={() => applySmartInlineFormat('code')}
        >
          <Icon name="code" size={13} />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="h-7 px-1.5 shrink-0 text-[11px] font-semibold"
          title={`${ec.canvas.highlight} (==text==)`}
          onMouseDown={e => e.preventDefault()}
          onClick={() => applySmartInlineFormat('highlight')}
        >
          <span className="px-1 py-[1px] rounded-[3px] bg-[#fef08a]/85 text-[#713f12]">{ec.canvas.highlight}</span>
        </Button>
        <span className="h-4 w-px bg-[var(--border-default)] mx-1 shrink-0" aria-hidden="true" />
        <Button
          variant="ghost"
          size="sm"
          className="h-7 px-1.5 shrink-0"
          title={isZh ? '无序列表' : 'Bullet list'}
          onClick={() => runCmd(wrapInBulletListCommand.key)}
        >
          <Icon name="list" size={13.5} />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="h-7 px-1.5 shrink-0"
          title={isZh ? '有序列表' : 'Numbered list'}
          onClick={() => runCmd(wrapInOrderedListCommand.key)}
        >
          <Icon name="list-ordered" size={13.5} />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="h-7 px-1.5 shrink-0"
          title={isZh ? '引用块' : 'Blockquote'}
          onClick={() => runCmd(wrapInBlockquoteCommand.key)}
        >
          <Icon name="quote" size={13} />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="h-7 px-1.5 shrink-0"
          title={isZh ? '分割线' : 'Divider'}
          onClick={() => runCmd(insertHrCommand.key)}
        >
          <Icon name="minus" size={13} />
        </Button>
        {onInsertImage && (
          <Button
            variant="ghost"
            size="sm"
            className="h-7 px-1.5 shrink-0"
            title={ec.form.insertImage}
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
                  {ec.canvas.addModule}
                </Button>
              )}
              items={getInsertSnippets(locale).map((s, idx, arr) => ({
                id: s.id,
                label: s.label,
                hint: s.category === 'section' ? ec.toolbar.snippetSection : ec.toolbar.snippetLayout,
                dividerBefore: idx > 0 && arr[idx - 1].category !== s.category,
                onSelect: () => onInsertSnippet(s),
              }))}
            />
          </>
        )}
        {onTriggerAi && (
          <>
            <span className="h-4 w-px bg-[var(--border-default)] mx-1 shrink-0" aria-hidden="true" />
            <Button
              variant="accent"
              size="sm"
              icon="sparkles"
              className="h-7 px-2 shrink-0"
              title={isZh ? '选中文字后点击即可定向让 AI 改写，或直接唤起 AI Agent' : ec.canvas.askAiSelection}
              onClick={() => {
                const view = pmViewRef.current
                let selectedText = ''
                if (view && !view.state.selection.empty) {
                  selectedText = view.state.doc
                    .textBetween(view.state.selection.from, view.state.selection.to, '\n')
                    .trim()
                    .slice(0, 1500)
                }
                onTriggerAi({
                  prompt: selectedText
                    ? isZh
                      ? '请帮我润色并量化这段选中的简历内容，使其更有说服力。'
                      : 'Please polish and quantify this selected resume text to make it stronger and more impact-driven.'
                    : '',
                  autoSend: false,
                  selection: selectedText ? { text: selectedText } : null,
                })
              }}
            >
              {ec.form.aiPolish}
            </Button>
          </>
        )}
        <span className="ml-auto pl-2 text-[11px] text-[var(--ink-muted)] truncate hidden 2xl:inline">
          {isZh ? (
            <>
              输入 <code className="px-1 py-0.5 rounded bg-[var(--surface-hover)] font-mono">/ai</code> 唤起 Agent · <code className="px-1 py-0.5 rounded bg-[var(--surface-hover)] font-mono">/</code> 插模块
            </>
          ) : (
            <>
              Type <code className="px-1 py-0.5 rounded bg-[var(--surface-hover)] font-mono">/ai</code> for Agent · <code className="px-1 py-0.5 rounded bg-[var(--surface-hover)] font-mono">/</code> to insert
            </>
          )}
        </span>
      </div>

      {/* 标准 Markdown 可视化编辑区（支持真实比例分栏卡片 + / 快捷命令） */}
      <div
        className="flex-1 min-h-0 overflow-auto"
        onScroll={() => {
          if (slashStateRef.current) setSlashState(null)
          if (colPopover) setColPopover(null)
          if (selectionAi) setSelectionAi(null)
        }}
      >
        <div
          ref={host}
          className={`content-editor ${
            fullWidth ? 'max-w-[780px] mx-auto px-7 sm:px-11 py-7' : 'max-w-[760px] mx-auto px-5 sm:px-6 py-5'
          } text-[13.5px] leading-[1.72] [&_.ProseMirror]:outline-none [&_.ProseMirror]:space-y-2 [&_h1]:text-[22px] [&_h1]:font-bold [&_h1]:tracking-tight [&_h1]:text-[var(--ink-primary)] [&_h2]:text-[14.5px] [&_h2]:font-bold [&_h2]:mt-5 [&_h2]:mb-2 [&_h2]:pl-2.5 [&_h2]:border-l-[3px] [&_h2]:border-l-[var(--brand-ring)] [&_h2]:border-b [&_h2]:border-b-[var(--border-default)] [&_h2]:pb-1.5 [&_h2]:text-[var(--ink-primary)] [&_h3]:text-[13.5px] [&_h3]:font-semibold [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:space-y-1 [&_blockquote]:border-l-2 [&_blockquote]:border-[var(--brand-ring)] [&_blockquote]:pl-3 [&_blockquote]:text-[var(--ink-secondary)] [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:rounded-[var(--radius-sm)] [&_code]:bg-[var(--surface-subtle)] [&_code]:border [&_code]:border-[var(--border-default)] [&_code]:font-mono [&_code]:text-[11.5px] [&_.cv-icon-token]:px-1 [&_.cv-icon-token]:py-[1px] [&_.cv-icon-token]:rounded-[var(--radius-sm)] [&_.cv-icon-token]:bg-[var(--accent-soft)] [&_.cv-icon-token]:text-[var(--accent-fg)] [&_.cv-icon-token]:font-mono [&_.cv-icon-token]:text-[11px] [&_.cv-icon-collapsed]:text-[0px] [&_.cv-icon-collapsed]:tracking-tighter [&_.cv-icon-collapsed]:text-transparent [&_.cv-md-icon-glyph]:inline-flex [&_.cv-md-icon-glyph]:items-center [&_.cv-md-icon-glyph]:align-[-2px] [&_.cv-md-icon-glyph]:mr-1 [&_.cv-md-icon-glyph]:text-[var(--accent-fg)] [&_.cv-md-icon-glyph]:cursor-pointer [&_.cv-md-icon-glyph_svg]:w-[13px] [&_.cv-md-icon-glyph_svg]:h-[13px] [&_a]:text-[var(--accent-fg)] [&_a]:underline [&_table]:w-full [&_table]:border-collapse [&_th]:border [&_th]:border-[var(--border-default)] [&_th]:bg-[var(--surface-subtle)] [&_th]:px-2.5 [&_th]:py-1.5 [&_td]:border [&_td]:border-[var(--border-default)] [&_td]:px-2.5 [&_td]:py-1.5 [&_.cv-dir-anchor]:h-0 [&_.cv-dir-anchor]:my-0 [&_.cv-dir-anchor]:overflow-hidden [&_.cv-dir-anchor]:pointer-events-none [&_.cv-md-img-wrap]:flex [&_.cv-md-img-wrap]:w-full [&_.cv-md-img-wrap]:my-2 [&_.cv-md-img-wrap]:select-none [&_.cv-md-img-align-left]:justify-start [&_.cv-md-img-align-center]:justify-center [&_.cv-md-img-align-right]:justify-end [&_.cv-md-img-figure]:inline-flex [&_.cv-md-img-figure]:flex-col [&_.cv-md-img-figure]:gap-1.5 [&_.cv-md-img-figure]:max-w-full [&_.cv-md-img-figure]:p-1.5 [&_.cv-md-img-figure]:rounded-[var(--radius-md)] [&_.cv-md-img-figure]:border [&_.cv-md-img-figure]:border-[var(--border-default)] [&_.cv-md-img-figure]:bg-[var(--surface-subtle)]/35 [&_.cv-md-img-bar]:flex [&_.cv-md-img-bar]:flex-wrap [&_.cv-md-img-bar]:items-center [&_.cv-md-img-bar]:gap-1 [&_.cv-md-img-badge]:px-1.5 [&_.cv-md-img-badge]:py-[1px] [&_.cv-md-img-badge]:rounded-[var(--radius-sm)] [&_.cv-md-img-badge]:bg-[var(--surface-card)] [&_.cv-md-img-badge]:border [&_.cv-md-img-badge]:border-[var(--border-default)] [&_.cv-md-img-badge]:font-mono [&_.cv-md-img-badge]:text-[10px] [&_.cv-md-img-badge]:text-[var(--ink-muted)] [&_.cv-md-img-btn]:h-5 [&_.cv-md-img-btn]:px-1.5 [&_.cv-md-img-btn]:rounded-[var(--radius-sm)] [&_.cv-md-img-btn]:border [&_.cv-md-img-btn]:border-[var(--border-default)] [&_.cv-md-img-btn]:bg-[var(--surface-card)] [&_.cv-md-img-btn]:text-[10.5px] [&_.cv-md-img-btn]:text-[var(--ink-secondary)] [&_.cv-md-img-btn]:cursor-pointer [&_.cv-md-img-btn:hover]:border-[var(--brand-ring)] [&_.cv-md-img-btn:hover]:text-[var(--accent-fg)] [&_.cv-md-img-btn.is-active]:bg-[var(--accent-soft)] [&_.cv-md-img-btn.is-active]:border-[var(--brand-ring)] [&_.cv-md-img-btn.is-active]:text-[var(--accent-fg)] [&_.cv-md-img-btn.is-danger]:text-[var(--status-danger-fg)] [&_.cv-md-img-real]:block [&_.cv-md-img-real]:rounded-[var(--radius-sm)] [&_.cv-md-avatar-chip]:inline-flex [&_.cv-md-avatar-chip]:items-center [&_.cv-md-avatar-chip]:gap-2 [&_.cv-md-avatar-chip]:p-1.5 [&_.cv-md-avatar-chip]:rounded-[var(--radius-md)] [&_.cv-md-avatar-chip]:border [&_.cv-md-avatar-chip]:border-[var(--border-default)] [&_.cv-md-avatar-chip]:bg-[var(--surface-subtle)]/40 [&_.cv-md-avatar-thumb]:w-12 [&_.cv-md-avatar-thumb]:h-14 [&_.cv-md-avatar-thumb]:object-cover [&_.cv-md-avatar-thumb]:rounded-[var(--radius-sm)] [&_.cv-md-avatar-thumb]:border [&_.cv-md-avatar-thumb]:border-[var(--border-default)] [&_.cv-md-avatar-label]:text-[11px] [&_.cv-md-avatar-label]:text-[var(--ink-muted)] [&_.cv-md-jump-highlight]:bg-[var(--accent-soft)] [&_.cv-md-jump-highlight]:outline [&_.cv-md-jump-highlight]:outline-2 [&_.cv-md-jump-highlight]:outline-[var(--brand-ring)] [&_.cv-md-jump-highlight]:rounded-[var(--radius-sm)] [&_.cv-col-card]:my-1.5 [&_.cv-col-card]:px-2 [&_.cv-col-card]:py-1.5 [&_.cv-col-card]:rounded-[var(--radius-lg)] [&_.cv-col-card]:border [&_.cv-col-card]:border-transparent [&_.cv-col-card:hover]:border-[var(--border-default)] [&_.cv-col-card:focus-within]:border-[var(--brand-ring)]/60 [&_.cv-col-card:hover]:bg-[var(--surface-subtle)]/35 [&_.cv-col-card:focus-within]:bg-[var(--surface-subtle)]/35 [&_.cv-col-card]:transition-colors [&_.cv-col-bar]:flex [&_.cv-col-bar]:items-center [&_.cv-col-bar]:justify-between [&_.cv-col-bar]:gap-2 [&_.cv-col-bar]:mb-1 [&_.cv-col-bar]:opacity-0 [&_.cv-col-card:hover_.cv-col-bar]:opacity-100 [&_.cv-col-card:focus-within_.cv-col-bar]:opacity-100 [&_.cv-col-bar]:transition-opacity [&_.cv-col-badge]:font-mono [&_.cv-col-badge]:text-[10px] [&_.cv-col-badge]:text-[var(--ink-muted)] [&_.cv-col-actions]:flex [&_.cv-col-actions]:items-center [&_.cv-col-actions]:gap-1 [&_.cv-col-btn]:h-5 [&_.cv-col-btn]:px-1.5 [&_.cv-col-btn]:rounded-[var(--radius-sm)] [&_.cv-col-btn]:border [&_.cv-col-btn]:border-[var(--border-default)] [&_.cv-col-btn]:bg-[var(--surface-card)] [&_.cv-col-btn]:text-[10.5px] [&_.cv-col-btn]:font-medium [&_.cv-col-btn]:text-[var(--ink-secondary)] [&_.cv-col-btn]:cursor-pointer [&_.cv-col-btn:hover]:border-[var(--brand-ring)] [&_.cv-col-btn:hover]:text-[var(--accent-fg)] [&_.cv-col-btn-accent]:text-[var(--accent-fg)] [&_.cv-col-btn-accent]:border-[var(--brand-ring)]/50 [&_.cv-col-grid]:grid [&_.cv-col-grid]:gap-2 [&_.cv-col-cell]:relative [&_.cv-col-cell]:rounded-[var(--radius-md)] [&_.cv-col-cell]:border [&_.cv-col-cell]:border-transparent [&_.cv-col-card:hover_.cv-col-cell]:border-[var(--border-default)]/70 [&_.cv-col-cell:focus-within]:border-[var(--brand-ring)] [&_.cv-col-cell:focus-within]:bg-[var(--surface-card)] [&_.cv-col-cell]:px-1.5 [&_.cv-col-cell]:py-0.5 [&_.cv-col-rich]:w-full [&_.cv-col-rich]:min-h-[22px] [&_.cv-col-rich]:text-[13.5px] [&_.cv-col-rich]:leading-[1.6] [&_.cv-col-rich]:text-[var(--ink-primary)] [&_.cv-col-rich]:outline-none [&_.cv-col-rich]:break-words [&_.cv-col-rich_strong]:font-bold [&_.cv-col-rich_i:not(.iconfont)]:italic [&_.cv-col-rich_em]:italic [&_.cv-col-rich_.font-bg]:px-0.5 [&_.cv-col-rich_.font-bg]:rounded-[3px] [&_.cv-col-rich_code]:px-1 [&_.cv-col-rich_code]:py-[1px] [&_.cv-col-rich_code]:rounded-[var(--radius-sm)] [&_.cv-col-rich_code]:bg-[var(--surface-subtle)] [&_.cv-col-rich_code]:border [&_.cv-col-rich_code]:border-[var(--border-default)] [&_.cv-col-rich_code]:font-mono [&_.cv-col-rich_code]:text-[11px] [&_.cv-col-rich_.cv-ic]:inline-flex [&_.cv-col-rich_.cv-ic]:align-[-2px] [&_.cv-col-rich_.cv-ic]:mr-0.5 [&_.cv-col-rich_.cv-ic_svg]:w-[13px] [&_.cv-col-rich_.cv-ic_svg]:h-[13px] [&_.cv-col-rich:empty:before]:content-[attr(data-placeholder)] [&_.cv-col-rich:empty:before]:text-[var(--ink-muted)] [&_.cv-col-edge]:opacity-0 [&_.cv-col-cell:hover_.cv-col-edge]:opacity-100 [&_.cv-col-edge]:absolute [&_.cv-col-edge]:top-1/2 [&_.cv-col-edge]:-translate-y-1/2 [&_.cv-col-edge]:w-4 [&_.cv-col-edge]:h-4 [&_.cv-col-edge]:rounded-full [&_.cv-col-edge]:bg-[var(--action-primary-bg)] [&_.cv-col-edge]:text-[var(--action-primary-fg)] [&_.cv-col-edge]:text-[11px] [&_.cv-col-edge]:leading-none [&_.cv-col-edge]:flex [&_.cv-col-edge]:items-center [&_.cv-col-edge]:justify-center [&_.cv-col-edge]:cursor-pointer [&_.cv-col-edge]:z-10 [&_.cv-col-edge-left]:-left-2 [&_.cv-col-edge-right]:-right-2 [&_.cv-col-del]:opacity-0 [&_.cv-col-cell:hover_.cv-col-del]:opacity-100 [&_.cv-col-del]:absolute [&_.cv-col-del]:-top-2 [&_.cv-col-del]:right-1 [&_.cv-col-del]:w-4 [&_.cv-col-del]:h-4 [&_.cv-col-del]:rounded-full [&_.cv-col-del]:bg-[var(--surface-card)] [&_.cv-col-del]:border [&_.cv-col-del]:border-[var(--border-default)] [&_.cv-col-del]:text-[var(--ink-muted)] [&_.cv-col-del:hover]:text-[var(--status-danger-fg)] [&_.cv-col-del]:text-[11px] [&_.cv-col-del]:leading-none [&_.cv-col-del]:flex [&_.cv-col-del]:items-center [&_.cv-col-del]:justify-center [&_.cv-col-del]:cursor-pointer`}
        />
      </div>

      {/* Word / Codex 风格选区悬浮条：局部加粗/斜体/标签/高亮 + 一键引用到 Agent + 行内批注 */}
      {selectionAi && (
        <SelectionActionBubble
          anchor={{ top: selectionAi.top, bottom: selectionAi.bottom, left: selectionAi.left }}
          showFormat
          onFormat={applySmartInlineFormat}
          onQuote={
            onQuoteToAgent
              ? () => {
                  onQuoteToAgent({ kind: 'text', source: 'md', text: selectionAi.text })
                }
              : onTriggerAi
                ? () => {
                    onTriggerAi({ prompt: '', autoSend: false, selection: { text: selectionAi.text } })
                  }
                : undefined
          }
          onSubmitComment={
            onAddReviewComment
              ? comment => {
                  onAddReviewComment({ source: 'md', excerpt: selectionAi.text.slice(0, 140), comment })
                }
              : undefined
          }
          onClose={() => setSelectionAi(null)}
        />
      )}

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
