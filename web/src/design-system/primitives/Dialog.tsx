// Dialog 居中弹窗原语：深暖幕布、aria-labelledby、Escape、键盘焦点陷阱与关闭回焦
import { useId, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { IconButton } from './Button'
import { useDialogFocus } from './focusTrap'

export type DialogSize = 'sm' | 'md' | 'lg' | 'xl' | 'full'

export interface DialogProps {
  open: boolean
  onClose: () => void
  title: string
  description?: string
  size?: DialogSize
  hideHeader?: boolean
  headerExtra?: ReactNode
  footer?: ReactNode
  bodyClassName?: string
  children: ReactNode
}

const SIZE_CLS: Record<DialogSize, string> = {
  sm: 'w-[min(420px,92vw)]',
  md: 'w-[min(560px,94vw)]',
  lg: 'w-[min(820px,94vw)]',
  xl: 'w-[min(1160px,95vw)] h-[min(860px,92vh)]',
  full: 'w-[96vw] h-[94vh]',
}

export function Dialog({
  open,
  onClose,
  title,
  description,
  size = 'sm',
  hideHeader = false,
  headerExtra,
  footer,
  bodyClassName = 'p-5',
  children,
}: DialogProps) {
  const titleId = useId()
  const descId = useId()
  const panelRef = useRef<HTMLDivElement>(null)

  useDialogFocus(open, panelRef, onClose)

  if (!open) return null

  const node = (
    <div className="fixed inset-0 z-[var(--z-modal)] flex items-center justify-center p-3 sm:p-4">
      {/* 深暖遮罩背景 */}
      <div
        aria-hidden="true"
        style={{ animation: 'atelierFadeIn var(--dur-fast) ease' }}
        className="fixed inset-0 bg-[var(--surface-scrim)] backdrop-blur-[4px]"
        onClick={onClose}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        tabIndex={-1}
        style={{ backgroundColor: 'var(--surface-card)', animation: 'atelierPopIn var(--dur-base) var(--ease-out)' }}
        className={`relative z-10 flex flex-col max-h-[92vh] overflow-hidden rounded-[var(--radius-xl)] border border-[var(--border-default)] bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-[var(--shadow-lg)] ${SIZE_CLS[size]}`}
      >
        {hideHeader ? (
          <h2 id={titleId} className="sr-only">
            {title}
          </h2>
        ) : (
          <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-[var(--border-default)] shrink-0">
            <div className="min-w-0">
              <h2 id={titleId} className="text-base font-semibold text-[var(--ink-primary)] leading-snug">
                {title}
              </h2>
              {description && (
                <p id={descId} className="text-xs text-[var(--ink-secondary)] mt-1 leading-relaxed">
                  {description}
                </p>
              )}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {headerExtra}
              <IconButton icon="x" label="关闭弹窗" size="sm" onClick={onClose} />
            </div>
          </div>
        )}
        <div className={`flex-1 min-h-0 overflow-auto ${bodyClassName}`}>{children}</div>
        {footer && (
          <div className="flex items-center justify-end gap-2 px-5 py-3.5 border-t border-[var(--border-default)] bg-[var(--surface-card)] shrink-0">
            {footer}
          </div>
        )}
      </div>
    </div>
  )

  return typeof document !== 'undefined' ? createPortal(node, document.body) : node
}
