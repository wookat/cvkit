// Drawer 侧滑抽屉原语：基于 @base-ui/react/dialog 无头底座（左/右侧抽屉、零阴影、原生焦点与 Escape 栈）
import { Dialog as BaseDialog } from '@base-ui/react/dialog'
import type { ReactNode } from 'react'
import { IconButton } from './Button'

export interface DrawerProps {
  open: boolean
  onClose: () => void
  title: string
  description?: string
  side?: 'left' | 'right'
  scrim?: 'default' | 'none'
  widthClass?: string
  hideHeader?: boolean
  bodyClassName?: string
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
  scrim = 'default',
  widthClass = 'w-full max-w-[540px]',
  hideHeader = false,
  bodyClassName,
  headerExtra,
  footer,
  children,
}: DrawerProps) {
  const isModal = scrim !== 'none'
  const isZhDoc = typeof document !== 'undefined' && /^zh/i.test(document.documentElement.lang || '')
  return (
    <BaseDialog.Root
      open={open}
      modal={isModal}
      onOpenChange={next => {
        if (!next) onClose()
      }}
    >
      <BaseDialog.Portal>
        {isModal && (
          <BaseDialog.Backdrop
            style={{ animation: 'studioFadeIn var(--dur-fast) ease' }}
            className="fixed inset-0 z-[var(--z-drawer)] bg-[var(--surface-scrim)]"
          />
        )}
        <div
          className={`fixed inset-0 z-[var(--z-drawer)] flex pointer-events-none ${
            side === 'right' ? 'justify-end' : 'justify-start'
          }`}
        >
          <BaseDialog.Popup
            aria-modal={isModal ? 'true' : undefined}
            style={{
              backgroundColor: 'var(--surface-card)',
              animation: `${side === 'right' ? 'studioSlideRight' : 'studioSlideLeft'} var(--dur-base) var(--ease-out)`,
            }}
            className={`pointer-events-auto relative h-full flex flex-col bg-[var(--surface-card)] text-[var(--ink-primary)] border-[var(--border-floating)] ${
              side === 'right' ? 'border-l' : 'border-r'
            } ${widthClass}`}
          >
            {hideHeader ? (
              <BaseDialog.Title className="sr-only">{title}</BaseDialog.Title>
            ) : (
              <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-[var(--border-default)] shrink-0">
                <div className="min-w-0">
                  <BaseDialog.Title className="text-[15px] font-semibold leading-snug truncate">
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
                  <BaseDialog.Close render={<IconButton icon="x" label={isZhDoc ? '关闭抽屉' : 'Close'} size="sm" className="rounded-full" />} />
                </div>
              </div>
            )}
            <div className={`flex-1 min-h-0 ${bodyClassName ?? 'overflow-auto p-5'}`}>{children}</div>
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
