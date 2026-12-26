// Dialog 居中弹窗原语：基于 @base-ui/react/dialog 无头底座（原生焦点陷阱、Escape、无障碍标题与零阴影扁平表面）
import { Dialog as BaseDialog } from '@base-ui/react/dialog'
import type { ReactNode } from 'react'
import { IconButton } from './Button'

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
  return (
    <BaseDialog.Root
      open={open}
      modal
      onOpenChange={next => {
        if (!next) onClose()
      }}
    >
      <BaseDialog.Portal>
        <BaseDialog.Backdrop
          style={{ animation: 'studioFadeIn var(--dur-fast) ease' }}
          className="fixed inset-0 z-[var(--z-modal)] bg-[var(--surface-scrim)]"
        />
        <div className="fixed inset-0 z-[var(--z-modal)] flex items-center justify-center p-3 sm:p-4 pointer-events-none">
          <BaseDialog.Popup
            aria-modal="true"
            style={{
              backgroundColor: 'var(--surface-card)',
              animation: 'studioPopIn var(--dur-fast) var(--ease-out)',
            }}
            className={`pointer-events-auto relative flex flex-col max-h-[92vh] overflow-hidden rounded-[var(--radius-xl)] border border-[var(--border-floating)] bg-[var(--surface-card)] text-[var(--ink-primary)] ${SIZE_CLS[size]}`}
          >
            {hideHeader ? (
              <BaseDialog.Title className="sr-only">{title}</BaseDialog.Title>
            ) : (
              <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-[var(--border-default)] shrink-0">
                <div className="min-w-0">
                  <BaseDialog.Title className="text-[15px] font-semibold text-[var(--ink-primary)] leading-snug">
                    {title}
                  </BaseDialog.Title>
                  {description && (
                    <BaseDialog.Description className="text-[12.5px] text-[var(--ink-secondary)] mt-1 leading-relaxed">
                      {description}
                    </BaseDialog.Description>
                  )}
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {headerExtra}
                  <BaseDialog.Close
                    render={<IconButton icon="x" label="关闭弹窗" size="sm" className="rounded-full" />}
                  />
                </div>
              </div>
            )}
            <div className={`flex-1 min-h-0 overflow-auto ${bodyClassName}`}>{children}</div>
            {footer && (
              <div className="flex items-center justify-end gap-2 px-5 py-3.5 border-t border-[var(--border-default)] bg-[var(--surface-subtle)]/40 shrink-0">
                {footer}
              </div>
            )}
          </BaseDialog.Popup>
        </div>
      </BaseDialog.Portal>
    </BaseDialog.Root>
  )
}
