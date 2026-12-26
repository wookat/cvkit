// Word / Codex 风格统一选区悬浮条（自适应上方/下方防遮挡 · 支持局部排版 + 一键引用到 Agent + 行内批注）
import { useEffect, useState } from 'react'
import { Icon } from '../../design-system'
import type { InlineFormatKind } from './canvasEdit'

export interface SelectionBubbleAnchor {
  top: number
  bottom: number
  left: number
}

export default function SelectionActionBubble({
  anchor,
  lineLabel,
  showFormat = true,
  onFormat,
  onQuote,
  onSaveToMaster,
  onSubmitComment,
  onClose,
}: {
  anchor: SelectionBubbleAnchor
  lineLabel?: string
  showFormat?: boolean
  onFormat?: (kind: Exclude<InlineFormatKind, 'link'>) => void
  onQuote?: () => void
  onSaveToMaster?: () => void
  onSubmitComment?: (comment: string) => void
  onClose?: () => void
}) {
  const [commentOpen, setCommentOpen] = useState(false)
  const [draft, setDraft] = useState('')

  // 每次选区位置变更时收起旧批注输入框
  useEffect(() => {
    setCommentOpen(false)
    setDraft('')
  }, [anchor.top, anchor.left])

  const vw = typeof window !== 'undefined' ? window.innerWidth : 1280
  const vh = typeof window !== 'undefined' ? window.innerHeight : 800
  const placeBelow = anchor.top < 112
  const estHeight = commentOpen ? 82 : 36
  const top = placeBelow
    ? Math.min(vh - estHeight - 12, anchor.bottom + 8)
    : Math.max(52, anchor.top - estHeight - 8)
  const halfW = commentOpen ? 168 : 138
  const left = Math.max(halfW + 10, Math.min(vw - halfW - 10, anchor.left))

  const submit = () => {
    const t = draft.trim()
    if (!t || !onSubmitComment) return
    onSubmitComment(t)
    setDraft('')
    setCommentOpen(false)
    onClose?.()
  }

  return (
    <div
      role="toolbar"
      aria-label="选中文本快捷工具条"
      data-cv-selection-bubble="1"
      className="fixed z-[var(--z-popover)] -translate-x-1/2 rounded-[var(--radius-md)] border border-[var(--border-floating)] bg-[var(--surface-card)] p-1 space-y-1.5"
      style={{ top, left }}
      onMouseDown={e => {
        // 阻止点击按钮时清除文本选区；仅放行内部输入框聚焦
        if ((e.target as HTMLElement).tagName !== 'INPUT') {
          e.preventDefault()
        }
        e.stopPropagation()
      }}
    >
      <div className="flex items-center gap-0.5 whitespace-nowrap">
        {showFormat && onFormat && (
          <>
            <button
              type="button"
              title="加粗选中文字（Ctrl+B）"
              aria-label="加粗选中文字"
              onClick={() => onFormat('strong')}
              className="h-6 w-6 rounded-[var(--radius-sm)] flex items-center justify-center text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)] cursor-pointer transition-colors"
            >
              <Icon name="bold" size={12.5} />
            </button>
            <button
              type="button"
              title="斜体（Ctrl+I）"
              aria-label="斜体"
              onClick={() => onFormat('i')}
              className="h-6 w-6 rounded-[var(--radius-sm)] flex items-center justify-center text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)] cursor-pointer transition-colors"
            >
              <Icon name="italic" size={12.5} />
            </button>
            <button
              type="button"
              title="行内技能/标签胶囊"
              aria-label="行内标签"
              onClick={() => onFormat('code')}
              className="h-6 px-1.5 rounded-[var(--radius-sm)] inline-flex items-center gap-0.5 text-[11px] font-medium text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)] cursor-pointer transition-colors"
            >
              <Icon name="code" size={12} />
              <span>标签</span>
            </button>
            <button
              type="button"
              title="暖黄荧光高亮（==文字==）"
              aria-label="荧光高亮"
              onClick={() => onFormat('highlight')}
              className="h-6 px-1.5 rounded-[var(--radius-sm)] inline-flex items-center text-[11px] font-semibold bg-[#fef08a]/80 text-[#713f12] hover:bg-[#fef08a] cursor-pointer transition-colors"
            >
              高亮
            </button>
            {(onQuote || onSubmitComment) && (
              <span className="h-4 w-px bg-[var(--border-default)] mx-1" aria-hidden="true" />
            )}
          </>
        )}

        {onQuote && (
          <button
            type="button"
            title="引用选中内容到右侧 AI Agent 输入框（Codex 式上下文引用）"
            onClick={() => {
              onQuote()
              onClose?.()
            }}
            className="h-6 px-2 rounded-[var(--radius-sm)] bg-[var(--accent-soft)] text-[var(--accent-fg)] hover:bg-[var(--action-primary-bg)] hover:text-[var(--action-primary-fg)] inline-flex items-center gap-1 text-[11px] font-medium cursor-pointer transition-colors"
          >
            <Icon name="quote" size={11.5} />
            <span>引用</span>
          </button>
        )}

        {onSubmitComment && (
          <button
            type="button"
            aria-expanded={commentOpen}
            title="添加审阅批注到待处理队列（支持标多处后一键批量执行）"
            onClick={() => setCommentOpen(v => !v)}
            className={`h-6 px-2 rounded-[var(--radius-sm)] border inline-flex items-center gap-1 text-[11px] font-medium cursor-pointer transition-colors ${
              commentOpen
                ? 'border-[var(--brand-ring)] bg-[var(--accent-soft)] text-[var(--accent-fg)]'
                : 'border-[var(--border-default)] bg-[var(--surface-card)] text-[var(--ink-secondary)] hover:border-[var(--brand-ring)] hover:text-[var(--accent-fg)]'
            }`}
          >
            <Icon name="comment-add" size={11.5} />
            <span>批注</span>
          </button>
        )}

        {onSaveToMaster && (
          <button
            type="button"
            title="将这段优质经历回存到大简历母库（支持新建或追加分支）"
            onClick={() => {
              onSaveToMaster()
              onClose?.()
            }}
            className="h-6 px-2 rounded-[var(--radius-sm)] border border-[var(--comp-fg)]/35 bg-[var(--comp-soft)] text-[var(--comp-fg)] hover:bg-[var(--comp-fg)] hover:text-white inline-flex items-center gap-1 text-[11px] font-medium cursor-pointer transition-colors"
          >
            <Icon name="layers" size={11.5} />
            <span>存母库</span>
          </button>
        )}
      </div>

      {commentOpen && onSubmitComment && (
        <div className="flex items-center gap-1 pt-1 border-t border-[var(--border-default)] min-w-[296px]">
          {lineLabel && (
            <span className="font-studio-mono text-[10px] px-1 py-0.5 rounded bg-[var(--accent-soft)] text-[var(--accent-fg)] shrink-0">
              {lineLabel}
            </span>
          )}
          <input
            type="text"
            autoFocus
            aria-label="输入批注意见"
            placeholder="写下修改意见，回车加入队列…"
            value={draft}
            onChange={e => setDraft(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter' && !e.nativeEvent.isComposing && draft.trim()) {
                e.preventDefault()
                submit()
              } else if (e.key === 'Escape') {
                e.stopPropagation()
                setCommentOpen(false)
              }
            }}
            className="flex-1 h-6 px-2 rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--surface-subtle)] focus:bg-[var(--surface-card)] focus:border-[var(--brand-ring)] text-[11px] text-[var(--ink-primary)] outline-none"
          />
          <button
            type="button"
            disabled={!draft.trim()}
            onClick={submit}
            className="h-6 px-2 rounded-[var(--radius-sm)] bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)] hover:bg-[var(--action-primary-hover)] disabled:opacity-45 text-[11px] font-medium cursor-pointer shrink-0"
          >
            加入
          </button>
        </div>
      )}
    </div>
  )
}
