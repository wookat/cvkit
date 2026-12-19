// 内容模式编辑器：Milkdown(ProseMirror) 所见即所得视图 + 96px 头像上限 + ::: 低干扰保护 + 轻量微工具栏
import { useEffect, useRef } from 'react'
import { type CmdKey, commandsCtx, defaultValueCtx, Editor, rootCtx, serializerCtx } from '@milkdown/kit/core'
import { listener, listenerCtx } from '@milkdown/kit/plugin/listener'
import { history } from '@milkdown/kit/plugin/history'
import {
  commonmark,
  toggleEmphasisCommand,
  toggleStrongCommand,
  wrapInBulletListCommand,
  wrapInHeadingCommand,
} from '@milkdown/kit/preset/commonmark'
import { gfm } from '@milkdown/kit/preset/gfm'
import type { Node as PMNode } from '@milkdown/kit/prose/model'
import '@milkdown/kit/prose/view/style/prosemirror.css'
import { splitBlocks } from '../../core/serial/blocks'
import { normalizeMd } from '../../core/serial/normalize'
import { Button } from '../../design-system'

const norm = (s: string) => s.replace(/\s+/g, ' ').trim()

// ::: 指令行的原子壳：入编辑器前包成 ```cvdir 围栏，序列化后剥回 ::: 行
const CV_DIR = 'cvdir'
const wrapDirectives = (md: string) =>
  md
    .split('\n')
    .map(l => (/^\s*:::/.test(l) ? `\n\`\`\`${CV_DIR}\n${l.trim()}\n\`\`\`\n` : l))
    .join('\n')
const unwrapDirectives = (ser: string) =>
  ser.replace(/^```cvdir\n([\s\S]*?)\n```$/gm, (_m, body: string) => body.trim())

function writeback(source: string, serializeAll: () => string): string {
  const ser = normalizeMd(unwrapDirectives(serializeAll()))
  const serBlocks = splitBlocks(ser)
  const srcBlocks = splitBlocks(source)
  const out: string[] = []
  let si = 0
  for (const sb of serBlocks) {
    if (sb.kind === 'directive') {
      out.push(sb.source)
      continue
    }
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
      out.push(sb.source)
    }
  }
  return out.join('\n')
}

export default function ContentEditor({ md, onMd }: { md: string; onMd: (md: string) => void }) {
  const host = useRef<HTMLDivElement>(null)
  const lastOut = useRef('')
  const sourceRef = useRef('')
  const editorRef = useRef<Editor | null>(null)

  useEffect(() => {
    if (md === lastOut.current) return
    sourceRef.current = md
    let destroyed = false
    Editor.make()
      .config(ctx => {
        ctx.set(rootCtx, host.current!)
        ctx.set(defaultValueCtx, wrapDirectives(md))
        ctx.get(listenerCtx).updated((ctx2, doc) => {
          if (destroyed) return
          const schema = doc.type.schema
          const ser = (n: PMNode) => ctx2.get(serializerCtx)(schema.topNodeType.create(null, [n]))
          const out = writeback(sourceRef.current, () => doc.children.map(ser).join('\n\n'))
          sourceRef.current = out
          lastOut.current = out
          onMd(out)
        })
      })
      .use(commonmark)
      .use(gfm)
      .use(history)
      .use(listener)
      .create()
      .then(ed => {
        if (destroyed) ed.destroy()
        else editorRef.current = ed
      })
    return () => {
      destroyed = true
      editorRef.current?.destroy()
      editorRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [md])

  const runCmd = <T,>(key: CmdKey<T>, payload?: T) => {
    editorRef.current?.action(ctx => {
      ctx.get(commandsCtx).call(key, payload)
    })
  }

  return (
    <div className="h-full flex flex-col bg-[var(--surface-card)] text-[var(--ink-primary)]">
      {/* 轻量富文本微工具栏 + ::: 指令保护提示 */}
      <div className="flex items-center gap-1 px-3 py-1.5 border-b border-[var(--border-default)] bg-[var(--surface-subtle)]/70 shrink-0 flex-wrap">
        <Button
          variant="ghost"
          size="sm"
          className="h-7 px-2 font-bold"
          onClick={() => runCmd(toggleStrongCommand.key)}
        >
          B
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="h-7 px-2 italic"
          onClick={() => runCmd(toggleEmphasisCommand.key)}
        >
          I
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="h-7 px-2"
          onClick={() => runCmd(wrapInHeadingCommand.key, 2)}
        >
          H2
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="h-7 px-2"
          onClick={() => runCmd(wrapInBulletListCommand.key)}
        >
          列表
        </Button>
        <span className="ml-auto text-[11px] text-[var(--ink-muted)] truncate">
          虚线框 ::: 为排版指令，请保留勿删
        </span>
      </div>

      {/* 所见即所得画布：严格限制头像 96x96、弱化 ::: 指令块、适配亮/暗双主题 */}
      <div
        ref={host}
        className="content-editor flex-1 min-h-0 overflow-auto p-4 text-[13px] leading-relaxed [&_.ProseMirror]:outline-none [&_.ProseMirror]:space-y-2 [&_h1]:text-lg [&_h1]:font-bold [&_h2]:text-sm [&_h2]:font-semibold [&_h2]:pt-2 [&_h2]:border-b [&_h2]:border-[var(--border-default)] [&_h2]:pb-1 [&_h3]:text-[13px] [&_h3]:font-semibold [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_a]:text-[var(--accent-fg)] [&_a]:underline [&_img]:max-w-[96px] [&_img]:max-h-[96px] [&_img]:object-cover [&_img]:rounded-[var(--radius-md)] [&_img]:border [&_img]:border-[var(--border-default)] [&_pre]:bg-[var(--surface-subtle)] [&_pre]:text-[var(--ink-muted)] [&_pre]:text-[11px] [&_pre]:font-mono [&_pre]:py-1 [&_pre]:px-2.5 [&_pre]:rounded-[var(--radius-sm)] [&_pre]:border [&_pre]:border-dashed [&_pre]:border-[var(--border-default)] [&_pre]:my-1"
      />
    </div>
  )
}
