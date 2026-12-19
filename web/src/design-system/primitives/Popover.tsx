// Popover & DropdownMenu 原语：Portal 至 document.body 彻底消除卡片层叠上下文遮挡 + 自动视口边界防裁切 + Escape 感知弹窗栈
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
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
  const panelRef = useRef<HTMLDivElement>(null)
  const [posStyle, setPosStyle] = useState<CSSProperties>({ visibility: 'hidden' })

  const updatePosition = useCallback(() => {
    const triggerEl = wrapRef.current
    const panelEl = panelRef.current
    if (!triggerEl || !panelEl || typeof window === 'undefined') return

    const vw = window.innerWidth
    const vh = window.innerHeight
    const pad = 12

    if (mobileSheet && vw < 640) {
      setPosStyle({
        position: 'fixed',
        top: 58,
        left: pad,
        right: pad,
        maxHeight: vh - 76,
        overflowY: 'auto',
      })
      return
    }

    const tr = triggerEl.getBoundingClientRect()
    const pw = panelEl.offsetWidth || 200
    const ph = panelEl.offsetHeight || 160

    let left = align === 'right' ? tr.right - pw : tr.left
    left = Math.max(pad, Math.min(left, vw - pw - pad))

    const spaceBelow = vh - tr.bottom - pad
    const spaceAbove = tr.top - pad
    let top = tr.bottom + 6
    if (spaceBelow < ph && spaceAbove > spaceBelow) {
      top = Math.max(pad, tr.top - ph - 6)
    }

    setPosStyle({
      position: 'fixed',
      top,
      left,
      maxHeight: Math.max(160, vh - pad * 2),
      overflowY: 'auto',
    })
  }, [align, mobileSheet])

  useLayoutEffect(() => {
    if (!open) return
    updatePosition()
    window.addEventListener('resize', updatePosition)
    window.addEventListener('scroll', updatePosition, true)
    return () => {
      window.removeEventListener('resize', updatePosition)
      window.removeEventListener('scroll', updatePosition, true)
    }
  }, [open, updatePosition])

  useEffect(() => {
    if (!open) return
    const onPointer = (e: MouseEvent) => {
      const target = e.target as Node
      if (wrapRef.current?.contains(target) || panelRef.current?.contains(target)) return
      setOpen(false)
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

  const panelNode = open ? (
    <div
      ref={panelRef}
      style={{ ...posStyle, animation: 'atelierPopIn var(--dur-fast) var(--ease-out)' }}
      className={`fixed z-[var(--z-popover)] rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-[var(--shadow-lg)] ${panelClassName}`}
    >
      {children(() => setOpen(false))}
    </div>
  ) : null

  return (
    <div ref={wrapRef} className="relative inline-flex">
      {trigger({ open, toggle: () => setOpen(!open) })}
      {panelNode && typeof document !== 'undefined' ? createPortal(panelNode, document.body) : panelNode}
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
