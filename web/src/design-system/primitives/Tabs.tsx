// Tabs 原语：基于 @base-ui/react/tabs 无头底座（NoteCV v4 胶囊分段 / 晴蓝细线下划线切换 + 原生方向键焦点同步）
import { Tabs as BaseTabs } from '@base-ui/react/tabs'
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
  const handleChange = (next: unknown) => {
    if (typeof next === 'string') onChange(next as T)
  }

  if (variant === 'underline') {
    return (
      <BaseTabs.Root value={value} onValueChange={handleChange} className={`max-w-full ${className}`}>
        <BaseTabs.List
          aria-label={ariaLabel}
          activateOnFocus
          className="flex items-center gap-5 border-b border-[var(--border-default)] overflow-x-auto no-scrollbar max-w-full"
        >
          {options.map(opt => (
            <BaseTabs.Tab
              key={opt.value}
              value={opt.value}
              className="inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 px-1 py-2.5 text-[13.5px] font-medium border-b-2 -mb-px cursor-pointer transition-colors border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] data-[active]:border-[var(--action-primary-bg)] data-[active]:text-[var(--accent-fg)] data-[active]:font-semibold"
            >
              {opt.icon && <Icon name={opt.icon} size={14} />}
              <span>{opt.label}</span>
              {opt.badge !== undefined && (
                <span className="font-studio-mono text-[11px] px-1.5 py-0.5 rounded-full bg-[var(--surface-subtle)] text-[var(--ink-secondary)]">
                  {opt.badge}
                </span>
              )}
            </BaseTabs.Tab>
          ))}
        </BaseTabs.List>
      </BaseTabs.Root>
    )
  }

  const pad = size === 'sm' ? 'h-7 px-3 text-[12px]' : 'h-8 px-3.5 text-[12.5px]'
  return (
    <BaseTabs.Root
      value={value}
      onValueChange={handleChange}
      className={`max-w-full overflow-x-auto no-scrollbar ${fullWidth ? 'w-full' : 'inline-flex'} ${className}`}
    >
      <BaseTabs.List
        aria-label={ariaLabel}
        activateOnFocus
        className={`inline-flex items-center gap-0.5 rounded-full bg-[var(--surface-subtle)] border border-[var(--border-default)] p-0.5 ${
          fullWidth ? 'w-full' : ''
        }`}
      >
        {options.map(opt => (
          <BaseTabs.Tab
            key={opt.value}
            value={opt.value}
            className={`inline-flex items-center justify-center gap-1.5 rounded-full font-medium cursor-pointer transition-colors whitespace-nowrap text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] data-[active]:bg-[var(--surface-card)] data-[active]:text-[var(--accent-fg)] data-[active]:border data-[active]:border-[var(--border-control)] border border-transparent ${
              fullWidth ? 'flex-1' : ''
            } ${pad}`}
          >
            {opt.icon && <Icon name={opt.icon} size={14} />}
            <span>{opt.label}</span>
            {opt.badge !== undefined && (
              <span className="font-studio-mono text-[11px] text-[var(--ink-muted)]">{opt.badge}</span>
            )}
          </BaseTabs.Tab>
        ))}
      </BaseTabs.List>
    </BaseTabs.Root>
  )
}
