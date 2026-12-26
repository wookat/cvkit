// Button & IconButton 原语：Figma Studio UI3 高密度扁平控件（28/32/38px、填充态、零阴影）
import type { ButtonHTMLAttributes, ReactNode, RefAttributes } from 'react'
import { Icon, type IconName } from './Icon'

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'accent'
export type ButtonSize = 'xs' | 'sm' | 'md' | 'lg'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, RefAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
  loading?: boolean
  icon?: IconName
  iconRight?: IconName
  children?: ReactNode
}

const VARIANT_CLS: Record<ButtonVariant, string> = {
  primary:
    'bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)] border-transparent hover:bg-[var(--action-primary-hover)]',
  secondary:
    'bg-[var(--surface-subtle)] text-[var(--ink-primary)] border-[var(--border-default)] hover:bg-[var(--surface-hover)] hover:border-[var(--border-strong)]',
  ghost:
    'bg-transparent text-[var(--ink-secondary)] border-transparent hover:text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)]',
  danger:
    'bg-[var(--status-danger-solid)] text-[var(--action-primary-fg)] border-transparent hover:bg-[var(--status-danger-solid-hover)]',
  accent:
    'bg-[var(--accent-soft)] text-[var(--accent-fg)] border-transparent hover:bg-[var(--accent-soft)] hover:border-[var(--brand-ring)]',
}

const SIZE_CLS: Record<ButtonSize, string> = {
  xs: 'h-6 px-2 text-[11px] gap-1 rounded-[var(--radius-sm)]',
  sm: 'h-7 px-2.5 text-[12px] gap-1.5 rounded-[var(--radius-md)]',
  md: 'h-8 px-3 text-[13px] gap-1.5 rounded-[var(--radius-md)]',
  lg: 'h-10 px-4 text-[13px] gap-2 rounded-[var(--radius-lg)]',
}

export function Button({
  variant = 'secondary',
  size = 'md',
  loading = false,
  icon,
  iconRight,
  type = 'button',
  disabled,
  className = '',
  children,
  ...rest
}: ButtonProps) {
  const isDisabled = Boolean(disabled || loading)
  const displayCls = /\bhidden\b/.test(className) ? '' : 'inline-flex'
  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-busy={loading ? 'true' : undefined}
      className={`${displayCls} items-center justify-center font-medium border whitespace-nowrap select-none cursor-pointer transition-colors duration-100 disabled:opacity-50 disabled:cursor-not-allowed ${VARIANT_CLS[variant]} ${SIZE_CLS[size]} ${className}`}
      {...rest}
    >
      {loading ? (
        <svg
          width={size === 'sm' ? 13 : 14}
          height={size === 'sm' ? 13 : 14}
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className="animate-spin shrink-0"
        >
          <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.28" strokeWidth="2.5" />
          <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      ) : icon ? (
        <Icon name={icon} size={size === 'lg' ? 16 : 14} />
      ) : null}
      {children}
      {!loading && iconRight ? (
        <Icon name={iconRight} size={size === 'lg' ? 16 : 14} />
      ) : null}
    </button>
  )
}

export interface IconButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'>,
    RefAttributes<HTMLButtonElement> {
  icon: IconName
  label: string
  variant?: 'ghost' | 'secondary' | 'primary' | 'danger' | 'accent'
  size?: 'xs' | 'sm' | 'md' | 'lg'
  iconSize?: number
}

const ICON_BTN_SIZE: Record<'xs' | 'sm' | 'md' | 'lg', string> = {
  xs: 'h-6 w-6 min-h-[24px] min-w-[24px] rounded-[var(--radius-sm)]',
  sm: 'h-7 w-7 min-h-[28px] min-w-[28px] rounded-[var(--radius-md)]',
  md: 'h-8 w-8 min-h-[32px] min-w-[32px] rounded-[var(--radius-md)]',
  lg: 'h-10 w-10 min-h-[40px] min-w-[40px] rounded-[var(--radius-lg)]',
}

export function IconButton({
  icon,
  label,
  variant = 'ghost',
  size = 'md',
  iconSize,
  type = 'button',
  className = '',
  ...rest
}: IconButtonProps) {
  const displayCls = /\bhidden\b/.test(className) ? '' : 'inline-flex'
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={`${displayCls} items-center justify-center border shrink-0 cursor-pointer transition-colors duration-100 disabled:opacity-50 disabled:cursor-not-allowed ${VARIANT_CLS[variant]} ${ICON_BTN_SIZE[size]} ${className}`}
      {...rest}
    >
      <Icon name={icon} size={iconSize ?? (size === 'xs' ? 13 : size === 'sm' ? 14 : size === 'lg' ? 20 : 16)} />
    </button>
  )
}
