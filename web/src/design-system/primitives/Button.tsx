// Button & IconButton 原语：默认 type="button"、loading aria-busy、Warm Paper Atelier 语义变体
import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Icon, type IconName } from './Icon'

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'accent'
export type ButtonSize = 'sm' | 'md' | 'lg'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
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
    'bg-[var(--surface-card)] text-[var(--ink-primary)] border-[var(--border-strong)] hover:bg-[var(--surface-subtle)]',
  ghost:
    'bg-transparent text-[var(--ink-secondary)] border-transparent hover:text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)]',
  danger:
    'bg-[var(--status-danger-solid)] text-[#FFFDF9] border-transparent hover:bg-[var(--status-danger-solid-hover)]',
  accent:
    'bg-[var(--accent-soft)] text-[var(--accent-fg)] border-transparent hover:border-[var(--accent-fg)]',
}

const SIZE_CLS: Record<ButtonSize, string> = {
  sm: 'h-8 px-2.5 text-xs gap-1.5 rounded-[var(--radius-md)]',
  md: 'h-9 px-3.5 text-[13px] gap-1.5 rounded-[var(--radius-md)]',
  lg: 'h-11 px-5 text-sm gap-2 rounded-[var(--radius-lg)]',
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
      className={`${displayCls} items-center justify-center font-medium border whitespace-nowrap select-none cursor-pointer transition-colors duration-150 disabled:opacity-50 disabled:cursor-not-allowed ${VARIANT_CLS[variant]} ${SIZE_CLS[size]} ${className}`}
      {...rest}
    >
      {loading ? (
        <svg
          width={size === 'sm' ? 13 : 15}
          height={size === 'sm' ? 13 : 15}
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className="animate-spin shrink-0"
        >
          <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.28" strokeWidth="2.5" />
          <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      ) : icon ? (
        <Icon name={icon} size={size === 'sm' ? 14 : size === 'lg' ? 17 : 15} />
      ) : null}
      {children}
      {!loading && iconRight ? (
        <Icon name={iconRight} size={size === 'sm' ? 14 : size === 'lg' ? 17 : 15} />
      ) : null}
    </button>
  )
}

export interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  icon: IconName
  label: string
  variant?: 'ghost' | 'secondary' | 'primary' | 'danger' | 'accent'
  size?: 'sm' | 'md' | 'lg'
  iconSize?: number
}

const ICON_BTN_SIZE: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'h-8 w-8 sm:h-8 sm:w-8 min-h-[32px] min-w-[32px] rounded-[var(--radius-md)]',
  md: 'h-9 w-9 min-h-[36px] min-w-[36px] rounded-[var(--radius-md)]',
  lg: 'h-11 w-11 min-h-[44px] min-w-[44px] rounded-[var(--radius-md)]',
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
      className={`${displayCls} items-center justify-center border shrink-0 cursor-pointer transition-colors duration-150 disabled:opacity-50 disabled:cursor-not-allowed ${VARIANT_CLS[variant]} ${ICON_BTN_SIZE[size]} ${className}`}
      {...rest}
    >
      <Icon name={icon} size={iconSize ?? (size === 'sm' ? 15 : size === 'lg' ? 19 : 16)} />
    </button>
  )
}
