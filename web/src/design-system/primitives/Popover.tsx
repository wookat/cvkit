// Popover & DropdownMenu 原语：基于 @base-ui/react/popover 与 @base-ui/react/menu（真实 Trigger ARIA 语义 + Floating UI 碰撞定位 + 零阴影扁平表面）
import { Menu as BaseMenu } from '@base-ui/react/menu'
import { Popover as BasePopover } from '@base-ui/react/popover'
import { Fragment, isValidElement, useCallback, useState, type ReactElement, type ReactNode } from 'react'
import { Icon, type IconName } from './Icon'

const NOOP = () => {}

export interface PopoverProps {
  trigger: (opts: { open: boolean; toggle: () => void }) => ReactNode
  children: (close: () => void) => ReactNode
  align?: 'left' | 'right'
  mobileSheet?: boolean
  panelClassName?: string
  open?: boolean
  onOpenChange?: (open: boolean) => void
}

export function Popover({
  trigger,
  children,
  align = 'right',
  mobileSheet = false,
  panelClassName = 'w-72',
  open: controlledOpen,
  onOpenChange,
}: PopoverProps) {
  const [innerOpen, setInnerOpen] = useState(false)
  const open = controlledOpen !== undefined ? controlledOpen : innerOpen

  const setOpen = useCallback(
    (next: boolean) => {
      if (controlledOpen === undefined) setInnerOpen(next)
      onOpenChange?.(next)
    },
    [controlledOpen, onOpenChange],
  )

  // Base UI Trigger 原生接管点击开关、aria-controls 与焦点恢复，避免二次切换冲突
  const triggerNode = trigger({ open, toggle: NOOP })

  return (
    <BasePopover.Root open={open} onOpenChange={setOpen}>
      {isValidElement(triggerNode) ? (
        <BasePopover.Trigger render={triggerNode as ReactElement} />
      ) : (
        <BasePopover.Trigger className="inline-flex">{triggerNode}</BasePopover.Trigger>
      )}
      <BasePopover.Portal>
        <BasePopover.Positioner
          side="bottom"
          align={align === 'right' ? 'end' : 'start'}
          sideOffset={6}
          collisionPadding={12}
          className="z-[var(--z-popover)]"
        >
          <BasePopover.Popup
            style={{ animation: 'studioPopIn var(--dur-fast) var(--ease-out)' }}
            className={`rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] text-[var(--ink-primary)] max-h-[calc(100vh-80px)] overflow-y-auto ${
              mobileSheet ? 'w-[calc(100vw-24px)] max-w-[360px]' : ''
            } ${panelClassName}`}
          >
            {children(() => setOpen(false))}
          </BasePopover.Popup>
        </BasePopover.Positioner>
      </BasePopover.Portal>
    </BasePopover.Root>
  )
}

export interface DropdownMenuItem {
  id: string
  label: string
  hint?: string
  icon?: IconName
  danger?: boolean
  disabled?: boolean
  dividerBefore?: boolean
  href?: string
  external?: boolean
  onSelect?: () => void
}

export interface DropdownMenuProps {
  trigger: (opts: { open: boolean; toggle: () => void }) => ReactNode
  items: DropdownMenuItem[]
  align?: 'left' | 'right'
  widthClass?: string
}

export function DropdownMenu({
  trigger,
  items,
  align = 'right',
  widthClass = 'min-w-[184px]',
}: DropdownMenuProps) {
  const [open, setOpen] = useState(false)
  const triggerNode = trigger({ open, toggle: NOOP })

  return (
    <BaseMenu.Root open={open} onOpenChange={setOpen}>
      {isValidElement(triggerNode) ? (
        <BaseMenu.Trigger render={triggerNode as ReactElement} />
      ) : (
        <BaseMenu.Trigger className="inline-flex">{triggerNode}</BaseMenu.Trigger>
      )}
      <BaseMenu.Portal>
        <BaseMenu.Positioner
          side="bottom"
          align={align === 'right' ? 'end' : 'start'}
          sideOffset={6}
          collisionPadding={12}
          className="z-[var(--z-popover)]"
        >
          <BaseMenu.Popup
            style={{ animation: 'studioPopIn var(--dur-fast) var(--ease-out)' }}
            className={`rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] text-[var(--ink-primary)] p-1 ${widthClass}`}
          >
            {items.map(item => (
              <Fragment key={item.id}>
                {item.dividerBefore && <BaseMenu.Separator className="my-1 h-px bg-[var(--border-default)]" />}
                {item.href ? (
                  <BaseMenu.LinkItem
                    href={item.href}
                    target={item.external ? '_blank' : undefined}
                    rel={item.external ? 'noreferrer' : undefined}
                    className="flex items-center gap-2 w-full rounded-[var(--radius-md)] px-2.5 py-1.5 text-left text-[12.5px] text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)] data-[highlighted]:bg-[var(--surface-subtle)] cursor-pointer transition-colors"
                  >
                    {item.icon && <Icon name={item.icon} size={14} className="text-[var(--ink-secondary)]" />}
                    <span className="flex-1 truncate">{item.label}</span>
                    {item.external && <Icon name="external-link" size={12} className="text-[var(--ink-muted)]" />}
                  </BaseMenu.LinkItem>
                ) : (
                  <BaseMenu.Item
                    disabled={item.disabled}
                    onClick={() => item.onSelect?.()}
                    className={`flex items-center gap-2 w-full rounded-[var(--radius-md)] px-2.5 py-1.5 text-left text-[12.5px] cursor-pointer transition-colors data-[disabled]:opacity-45 data-[disabled]:cursor-not-allowed ${
                      item.danger
                        ? 'text-[var(--status-danger-fg)] hover:bg-[var(--status-danger-bg)] data-[highlighted]:bg-[var(--status-danger-bg)]'
                        : 'text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)] data-[highlighted]:bg-[var(--surface-subtle)]'
                    }`}
                  >
                    {item.icon && (
                      <Icon
                        name={item.icon}
                        size={14}
                        className={item.danger ? 'text-[var(--status-danger-fg)]' : 'text-[var(--ink-secondary)]'}
                      />
                    )}
                    <span className="flex-1 truncate">{item.label}</span>
                    {item.hint && <span className="text-[11px] text-[var(--ink-muted)]">{item.hint}</span>}
                  </BaseMenu.Item>
                )}
              </Fragment>
            ))}
          </BaseMenu.Popup>
        </BaseMenu.Positioner>
      </BaseMenu.Portal>
    </BaseMenu.Root>
  )
}
