// Drawer 侧滑抽屉原语：支持左/右侧滑出、焦点陷阱、Escape 与关闭回焦
import { useId, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { IconButton } from './Button'
import { useDialogFocus } from './focusTrap'

export interface DrawerProps {
  open: boolean
  onClose: () => void
  title: string
  description?: string
  side?: 'left' | 'right'
  widthClass?: string
  headerExtra?: ReactNode
  footer?: ReactNode
  children: ReactNode
}

export function Drawer({
  open,
  onClose,
  title,
  description,
  side = 'right',
  widthClass = 'w-full max-w-[560px]',
  headerExtra,
  footer,
  children,
}: DrawerProps) {
  const titleId = useId()
  const descId = useId()
  const panelRef = useRef<HTMLDivElement>(null)

  useDialogFocus(open, panelRef, onClose)

  if (!open) return null

  const node = (
    <div
      className={`fixed inset-0 z-[var(--z-drawer)] flex ${side === 'right' ? 'justify-end' : 'justify-start'}`}
    >
      <div
        aria-hidden="true"
        style={{ animation: 'atelierFadeIn var(--dur-fast) ease' }}
        className="fixed inset-0 bg-[var(--surface-scrim)] backdrop-blur-[3px]"
        onClick={onClose}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        tabIndex={-1}
        style={{
          backgroundColor: 'var(--surface-card)',
          animation: `${side === 'right' ? 'atelierSlideRight' : 'atelierSlideLeft'} var(--dur-base) var(--ease-out)`,
        }}
        className={`relative z-10 h-full flex flex-col bg-[var(--surface-card)] text-[var(--ink-primary)] border-[var(--border-default)] shadow-[var(--shadow-lg)] ${
          side === 'right' ? 'border-l' : 'border-r'
        } ${widthClass}`}
      >
        <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-[var(--border-default)] shrink-0">
          <div className="min-w-0">
            <h2 id={titleId} className="text-base font-semibold leading-snug truncate">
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
            <IconButton icon="x" label="关闭抽屉" size="sm" onClick={onClose} />
          </div>
        </div>
        <div className="flex-1 min-h-0 overflow-auto p-5">{children}</div>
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
