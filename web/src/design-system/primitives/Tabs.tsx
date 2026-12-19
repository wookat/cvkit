// Tabs 分段与下划线标签切换原语（WAI-ARIA tablist + 方向键 roving-tabindex 焦点同步）
import { useRef } from 'react'
import { Icon, type IconName } from './Icon'

export interface TabOption<T extends string> {
  value: T
  label: string
  icon?: IconName
  badge?: string | number
}

export interface TabsProps<T extends string> {
  value: T
  onChange: (value: T) => void
  options: ReadonlyArray<TabOption<T>>
  ariaLabel?: string
  variant?: 'segmented' | 'underline'
  size?: 'sm' | 'md'
  className?: string
  fullWidth?: boolean
}

export function Tabs<T extends string>({
  value,
  onChange,
  options,
  ariaLabel,
  variant = 'segmented',
  size = 'md',
  className = '',
  fullWidth = false,
}: TabsProps<T>) {
  const btnRefs = useRef<Array<HTMLButtonElement | null>>([])

  const onKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, idx: number) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
    e.preventDefault()
    const nextIdx =
      e.key === 'ArrowRight' ? (idx + 1) % options.length : (idx - 1 + options.length) % options.length
    onChange(options[nextIdx].value)
    btnRefs.current[nextIdx]?.focus()
  }

  if (variant === 'underline') {
    return (
      <div
        role="tablist"
        aria-label={ariaLabel}
        className={`flex items-center gap-1 border-b border-[var(--border-default)] ${className}`}
      >
        {options.map((opt, idx) => {
          const active = opt.value === value
          return (
            <button
              key={opt.value}
              ref={el => {
                btnRefs.current[idx] = el
              }}
              type="button"
              role="tab"
              aria-selected={active}
              tabIndex={active ? 0 : -1}
              onKeyDown={e => onKeyDown(e, idx)}
              onClick={() => onChange(opt.value)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-[13px] font-medium border-b-2 -mb-px cursor-pointer transition-colors ${
                active
                  ? 'border-[var(--ink-primary)] text-[var(--ink-primary)]'
                  : 'border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              }`}
            >
              {opt.icon && <Icon name={opt.icon} size={14} />}
              <span>{opt.label}</span>
              {opt.badge !== undefined && (
                <span className="text-[11px] px-1.5 py-0.5 rounded-full bg-[var(--surface-subtle)] text-[var(--ink-secondary)]">
                  {opt.badge}
                </span>
              )}
            </button>
          )
        })}
      </div>
    )
  }

  const pad = size === 'sm' ? 'px-2.5 py-1 text-xs' : 'px-3 py-1.5 text-[13px]'
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`inline-flex items-center gap-0.5 rounded-[var(--radius-md)] bg-[var(--surface-subtle)] p-0.5 border border-[var(--border-default)] ${
        fullWidth ? 'w-full' : ''
      } ${className}`}
    >
      {options.map((opt, idx) => {
        const active = opt.value === value
        return (
          <button
            key={opt.value}
            ref={el => {
              btnRefs.current[idx] = el
            }}
            type="button"
            role="tab"
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            onKeyDown={e => onKeyDown(e, idx)}
            onClick={() => onChange(opt.value)}
            className={`inline-flex items-center justify-center gap-1.5 rounded-[6px] font-medium cursor-pointer transition-all whitespace-nowrap ${
              fullWidth ? 'flex-1' : ''
            } ${pad} ${
              active
                ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-[var(--shadow-sm)]'
                : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
            }`}
          >
            {opt.icon && <Icon name={opt.icon} size={14} />}
            <span>{opt.label}</span>
            {opt.badge !== undefined && <span className="text-[11px] text-[var(--ink-muted)]">{opt.badge}</span>}
          </button>
        )
      })}
    </div>
  )
}
