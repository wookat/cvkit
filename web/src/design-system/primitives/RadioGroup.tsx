// 自定义单选组原语：基于 @base-ui/react/radio-group 与 @base-ui/react/radio（支持标准行内与卡片式两种变体）
import { Radio as BaseRadio } from '@base-ui/react/radio'
import { RadioGroup as BaseRadioGroup } from '@base-ui/react/radio-group'

export interface RadioOption<T extends string = string> {
  value: T
  label: string
  description?: string
  disabled?: boolean
}

export interface RadioGroupProps<T extends string = string> {
  value: T
  onValueChange: (value: T) => void
  options: ReadonlyArray<RadioOption<T>>
  orientation?: 'horizontal' | 'vertical'
  variant?: 'default' | 'card'
  ariaLabel?: string
  disabled?: boolean
  className?: string
}

export function RadioGroup<T extends string = string>({
  value,
  onValueChange,
  options,
  orientation = 'horizontal',
  variant = 'default',
  ariaLabel,
  disabled = false,
  className = '',
}: RadioGroupProps<T>) {
  return (
    <BaseRadioGroup
      value={value}
      disabled={disabled}
      aria-label={ariaLabel}
      onValueChange={next => {
        if (typeof next === 'string') onValueChange(next as T)
      }}
      className={`${
        variant === 'card'
          ? orientation === 'vertical'
            ? 'grid grid-cols-1 gap-2'
            : 'grid grid-cols-2 sm:grid-cols-4 gap-2'
          : orientation === 'vertical'
            ? 'flex flex-col gap-2'
            : 'flex items-center gap-3 flex-wrap'
      } ${className}`}
    >
      {options.map(opt => {
        if (variant === 'card') {
          return (
            <label
              key={opt.value}
              className={`flex items-start gap-2.5 rounded-[var(--radius-lg)] border p-3 text-left transition-colors duration-150 ${
                value === opt.value
                  ? 'border-[var(--brand-ring)] bg-[var(--surface-sky)]'
                  : 'border-[var(--border-default)] bg-[var(--surface-card)] hover:bg-[var(--surface-subtle)]/60 hover:border-[var(--border-strong)]'
              } ${opt.disabled || disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
            >
              <BaseRadio.Root
                value={opt.value}
                disabled={opt.disabled}
                className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-[var(--border-control)] bg-[var(--surface-card)] data-[checked]:border-[var(--action-primary-bg)] cursor-pointer"
              >
                <BaseRadio.Indicator className="h-2 w-2 rounded-full bg-[var(--action-primary-bg)]" />
              </BaseRadio.Root>
              <div className="min-w-0 flex-1">
                <div className="text-[12px] font-medium text-[var(--ink-primary)] leading-snug">{opt.label}</div>
                {opt.description && (
                  <div className="text-[11px] text-[var(--ink-muted)] mt-0.5 leading-snug">{opt.description}</div>
                )}
              </div>
            </label>
          )
        }

        return (
          <label
            key={opt.value}
            className={`inline-flex items-center gap-2 select-none text-[12px] text-[var(--ink-secondary)] ${
              opt.disabled || disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer hover:text-[var(--ink-primary)]'
            }`}
          >
            <BaseRadio.Root
              value={opt.value}
              disabled={opt.disabled}
              className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-[var(--border-control)] bg-[var(--surface-card)] data-[checked]:border-[var(--action-primary-bg)] cursor-pointer"
            >
              <BaseRadio.Indicator className="h-2 w-2 rounded-full bg-[var(--action-primary-bg)]" />
            </BaseRadio.Root>
            <span>{opt.label}</span>
          </label>
        )
      })}
    </BaseRadioGroup>
  )
}
