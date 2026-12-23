// 模式二 · 标准 Markdown 所见即所得编辑器（Milkdown/ProseMirror + 语义化排版分隔胶囊 + 完整格式栏 + 无损保真 ::: 指令）
import { useEffect, useRef } from 'react'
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
import type { Node as PMNode } from '@milkdown/kit/prose/model'
import { Plugin, PluginKey } from '@milkdown/kit/prose/state'
import { Decoration, DecorationSet } from '@milkdown/kit/prose/view'
import { gfm } from '@milkdown/kit/preset/gfm'
import '@milkdown/kit/prose/view/style/prosemirror.css'
import { splitBlocks } from '../../core/serial/blocks'
import { normalizeMd } from '../../core/serial/normalize'
import { Button, DropdownMenu, Icon } from '../../design-system'
import { INSERT_SNIPPETS, type InsertSnippet } from './insertSnippets'

const norm = (s: string) => s.replace(/\s+/g, ' ').trim()

// ::: 指令行的原子壳：入编辑器前包成 ```cvdir 围栏，渲染为语义分隔胶囊，序列化后 100% 无损还原 ::: 行
const CV_DIR = 'cvdir'
export const wrapDirectives = (md: string) =>
  md
    .split('\n')
    .map(l => (/^\s*:::/.test(l) ? `\n\`\`\`${CV_DIR}\n${l.trim()}\n\`\`\`\n` : l))
    .join('\n')

export const unwrapDirectives = (ser: string) =>
  ser
    .replace(/^```cvdir\n([\s\S]*?)\n```$/gm, (_m, body: string) => body.trim())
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

const cvDirPluginKey = new PluginKey('cvkit-directive-pills')
const ICON_TOKEN_RE = /icon:(\w+)(?=\s|$|[^A-Za-z0-9_])/g

function createDirectivePillPlugin() {
  return new Plugin({
    key: cvDirPluginKey,
    props: {
      attributes: {
        spellcheck: 'false',
      },
      decorations(state) {
        const decos: Decoration[] = []
        state.doc.descendants((node, pos, parent) => {
          if (node.type.name === 'code_block' && node.attrs?.language === CV_DIR) {
            const label = formatDirectiveLabel(node.textContent || '')
            decos.push(
              Decoration.node(pos, pos + node.nodeSize, {
                class: 'cv-dir-pill',
                contenteditable: 'false',
                'data-cv-dir-label': label,
                title: `模板排版结构（${node.textContent.trim()}），已自动保护`,
              }),
            )
            return false
          }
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
    },
  })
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

export default function ContentEditor({
  md,
  onMd,
  onInsertImage,
  onInsertSnippet,
  fullWidth = false,
}: {
  md: string
  onMd: (md: string) => void
  onInsertImage?: (file: File) => void
  onInsertSnippet?: (snippet: InsertSnippet) => void
  fullWidth?: boolean
}) {
  const host = useRef<HTMLDivElement>(null)
  const imgInputRef = useRef<HTMLInputElement>(null)
  const selfEmittedRef = useRef<Set<string>>(new Set())
  const sourceRef = useRef('')
  const editorRef = useRef<Editor | null>(null)
  const buildGenRef = useRef(0)
  const onMdRef = useRef(onMd)
  onMdRef.current = onMd

  // 仅在真正卸载组件时销毁 Milkdown，避免因自身编辑触发 md 变化导致 cleanup 误杀编辑器变空白
  useEffect(() => {
    return () => {
      buildGenRef.current += 1
      editorRef.current?.destroy()
      editorRef.current = null
    }
  }, [])

  // 仅在首次挂载或收到外部 md 变化（源码编辑/画布直改/撤销/换模板）时重建实例
  useEffect(() => {
    if (editorRef.current && selfEmittedRef.current.has(md)) {
      return
    }
    selfEmittedRef.current.clear()
    sourceRef.current = md
    const gen = ++buildGenRef.current

    editorRef.current?.destroy()
    editorRef.current = null
    if (!host.current) return
    host.current.replaceChildren()

    void Editor.make()
      .config(ctx => {
        ctx.set(rootCtx, host.current!)
        ctx.set(defaultValueCtx, wrapDirectives(md))
        ctx.update(prosePluginsCtx, prev => [...prev, createDirectivePillPlugin()])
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
    <div className="h-full flex flex-col bg-[var(--surface-card)] text-[var(--ink-primary)]">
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

      {/* 标准 Markdown 自适应换行富文本工具栏（分屏窄栏下绝不裁切「插入模块」与「插入图片」） */}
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
          标准 MD · 紫色胶囊为模板排版边界
        </span>
      </div>

      {/* 标准 Markdown 舒适编辑区（将 ::: 指令渲染为语义胶囊分隔条，零代码噪声） */}
      <div className="flex-1 min-h-0 overflow-auto">
        <div
          ref={host}
          className={`content-editor ${
            fullWidth ? 'max-w-[780px] mx-auto px-6 sm:px-10 py-6' : 'p-4'
          } text-[13.5px] leading-[1.75] [&_.ProseMirror]:outline-none [&_.ProseMirror]:space-y-2.5 [&_h1]:text-[20px] [&_h1]:font-bold [&_h1]:tracking-tight [&_h2]:text-[15px] [&_h2]:font-bold [&_h2]:pt-3 [&_h2]:border-b [&_h2]:border-[var(--border-default)] [&_h2]:pb-1 [&_h2]:text-[var(--ink-primary)] [&_h3]:text-[14px] [&_h3]:font-semibold [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:space-y-1 [&_blockquote]:border-l-2 [&_blockquote]:border-[var(--brand-ring)] [&_blockquote]:pl-3 [&_blockquote]:text-[var(--ink-secondary)] [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:rounded-[4px] [&_code]:bg-[var(--surface-subtle)] [&_code]:font-mono [&_code]:text-[12px] [&_.cv-icon-token]:px-1.5 [&_.cv-icon-token]:py-[1px] [&_.cv-icon-token]:rounded-[4px] [&_.cv-icon-token]:bg-[var(--accent-soft)] [&_.cv-icon-token]:text-[var(--accent-fg)] [&_.cv-icon-token]:font-mono [&_.cv-icon-token]:text-[11px] [&_.cv-icon-token]:font-medium [&_a]:text-[var(--accent-fg)] [&_a]:underline [&_table]:w-full [&_table]:border-collapse [&_th]:border [&_th]:border-[var(--border-default)] [&_th]:bg-[var(--surface-subtle)] [&_th]:px-2.5 [&_th]:py-1.5 [&_td]:border [&_td]:border-[var(--border-default)] [&_td]:px-2.5 [&_td]:py-1.5 [&_img]:max-w-[96px] [&_img]:max-h-[96px] [&_img]:object-cover [&_img]:rounded-[var(--radius-md)] [&_img]:border [&_img]:border-[var(--border-default)] [&_.cv-dir-pill]:my-2 [&_.cv-dir-pill]:flex [&_.cv-dir-pill]:items-center [&_.cv-dir-pill]:gap-2 [&_.cv-dir-pill]:bg-transparent [&_.cv-dir-pill]:border-0 [&_.cv-dir-pill]:p-0 [&_.cv-dir-pill]:select-none [&_.cv-dir-pill_code]:hidden [&_.cv-dir-pill]:before:content-[''] [&_.cv-dir-pill]:before:flex-1 [&_.cv-dir-pill]:before:h-px [&_.cv-dir-pill]:before:bg-[var(--border-default)] [&_.cv-dir-pill]:after:content-[attr(data-cv-dir-label)] [&_.cv-dir-pill]:after:px-2 [&_.cv-dir-pill]:after:py-0.5 [&_.cv-dir-pill]:after:rounded-full [&_.cv-dir-pill]:after:bg-[var(--comp-soft)] [&_.cv-dir-pill]:after:text-[var(--comp-fg)] [&_.cv-dir-pill]:after:text-[10.5px] [&_.cv-dir-pill]:after:font-medium`}
        />
      </div>
    </div>
  )
}
