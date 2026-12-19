// Popover & DropdownMenu 原语：点击触发、外部点击与 Escape 关闭（感知弹窗栈）、移动端安全居中定位
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { hasActiveDialog } from './focusTrap'
import { Icon, type IconName } from './Icon'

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
  const onOpenChangeRef = useRef(onOpenChange)
  onOpenChangeRef.current = onOpenChange

  const setOpen = useCallback(
    (next: boolean) => {
      if (controlledOpen === undefined) setInnerOpen(next)
      onOpenChangeRef.current?.(next)
    },
    [controlledOpen],
  )

  const wrapRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onPointer = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !hasActiveDialog()) {
        e.preventDefault()
        setOpen(false)
        const btn = wrapRef.current?.querySelector<HTMLElement>('button')
        btn?.focus()
      }
    }
    document.addEventListener('mousedown', onPointer)
    window.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onPointer)
      window.removeEventListener('keydown', onKey)
    }
  }, [open, setOpen])

  const posCls = mobileSheet
    ? `fixed inset-x-3 top-[58px] max-h-[calc(100vh-76px)] overflow-y-auto sm:absolute sm:inset-x-auto sm:top-full sm:mt-1.5 sm:max-h-[calc(100vh-80px)] ${
        align === 'right' ? 'sm:right-0' : 'sm:left-0'
      }`
    : `absolute top-full mt-1.5 ${align === 'right' ? 'right-0' : 'left-0'}`

  return (
    <div ref={wrapRef} className="relative inline-flex">
      {trigger({ open, toggle: () => setOpen(!open) })}
      {open && (
        <div
          style={{ animation: 'atelierPopIn var(--dur-fast) var(--ease-out)' }}
          className={`${posCls} z-[var(--z-popover)] rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-[var(--shadow-lg)] ${panelClassName}`}
        >
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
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
  widthClass = 'min-w-[180px]',
}: DropdownMenuProps) {
  return (
    <Popover trigger={trigger} align={align} panelClassName={`${widthClass} p-1.5`}>
      {close => (
        <div role="menu" className="flex flex-col gap-0.5">
          {items.map(item => (
            <div key={item.id}>
              {item.dividerBefore && <div className="my-1 border-t border-[var(--border-default)]" />}
              {item.href ? (
                <a
                  role="menuitem"
                  href={item.href}
                  target={item.external ? '_blank' : undefined}
                  rel={item.external ? 'noreferrer' : undefined}
                  onClick={close}
                  className="flex items-center gap-2.5 w-full rounded-[var(--radius-md)] px-2.5 py-2 text-left text-[13px] text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)] transition-colors"
                >
                  {item.icon && <Icon name={item.icon} size={15} className="text-[var(--ink-secondary)]" />}
                  <span className="flex-1 truncate">{item.label}</span>
                  {item.external && <Icon name="external-link" size={13} className="text-[var(--ink-muted)]" />}
                </a>
              ) : (
                <button
                  type="button"
                  role="menuitem"
                  disabled={item.disabled}
                  onClick={() => {
                    close()
                    item.onSelect?.()
                  }}
                  className={`flex items-center gap-2.5 w-full rounded-[var(--radius-md)] px-2.5 py-2 text-left text-[13px] cursor-pointer transition-colors disabled:opacity-45 disabled:cursor-not-allowed ${
                    item.danger
                      ? 'text-[var(--status-danger-fg)] hover:bg-[var(--status-danger-bg)]'
                      : 'text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)]'
                  }`}
                >
                  {item.icon && (
                    <Icon
                      name={item.icon}
                      size={15}
                      className={item.danger ? 'text-[var(--status-danger-fg)]' : 'text-[var(--ink-secondary)]'}
                    />
                  )}
                  <span className="flex-1 truncate">{item.label}</span>
                  {item.hint && <span className="text-[11px] text-[var(--ink-muted)]">{item.hint}</span>}
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </Popover>
  )
}
