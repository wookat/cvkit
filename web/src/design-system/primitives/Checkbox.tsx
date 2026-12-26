// 自定义复选框原语：基于 @base-ui/react/checkbox 无头底座（16×16px、4px 圆角、支持半选态与可点击标签）
import { Checkbox as BaseCheckbox } from '@base-ui/react/checkbox'
import type { ReactNode } from 'react'
import { Icon } from './Icon'

export interface CheckboxProps {
  checked: boolean
  indeterminate?: boolean
  onCheckedChange: (checked: boolean) => void
  label?: ReactNode
  ariaLabel?: string
  disabled?: boolean
  className?: string
}

export function Checkbox({
  checked,
  indeterminate = false,
  onCheckedChange,
  label,
  ariaLabel,
  disabled = false,
  className = '',
}: CheckboxProps) {
  const control = (
    <BaseCheckbox.Root
      checked={checked}
      indeterminate={indeterminate}
      onCheckedChange={next => onCheckedChange(Boolean(next))}
      disabled={disabled}
      aria-label={!label ? ariaLabel : undefined}
      className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface-card)] text-[var(--action-primary-fg)] transition-colors duration-100 hover:border-[var(--border-strong)] data-[checked]:bg-[var(--action-primary-bg)] data-[checked]:border-transparent data-[indeterminate]:bg-[var(--action-primary-bg)] data-[indeterminate]:border-transparent cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
        !label ? className : ''
      }`}
    >
      <BaseCheckbox.Indicator className="flex items-center justify-center">
        <Icon name={indeterminate ? 'minus' : 'check'} size={11} />
      </BaseCheckbox.Indicator>
    </BaseCheckbox.Root>
  )

  if (!label) return control

  return (
    <label
      className={`inline-flex items-center gap-2 select-none text-[12px] text-[var(--ink-secondary)] ${
        disabled ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer hover:text-[var(--ink-primary)]'
      } ${className}`}
    >
      {control}
      <span className="leading-snug">{label}</span>
    </label>
  )
}
