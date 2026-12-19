// Badge 状态徽章原语
import type { HTMLAttributes, ReactNode } from 'react'

export type BadgeTone = 'neutral' | 'accent' | 'success' | 'warning' | 'danger'

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone
  size?: 'sm' | 'md'
  children: ReactNode
}

const TONE_CLS: Record<BadgeTone, string> = {
  neutral: 'bg-[var(--surface-subtle)] text-[var(--ink-secondary)] border-[var(--border-default)]',
  accent: 'bg-[var(--accent-soft)] text-[var(--accent-fg)] border-transparent',
  success: 'bg-[var(--status-success-bg)] text-[var(--status-success-fg)] border-[var(--status-success-border)]',
  warning: 'bg-[var(--status-warning-bg)] text-[var(--status-warning-fg)] border-[var(--status-warning-border)]',
  danger: 'bg-[var(--status-danger-bg)] text-[var(--status-danger-fg)] border-[var(--status-danger-border)]',
}

export function Badge({ tone = 'neutral', size = 'sm', className = '', children, ...rest }: BadgeProps) {
  const pad = size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'
  const displayCls = /\bhidden\b/.test(className) ? '' : 'inline-flex'
  return (
    <span
      className={`${displayCls} items-center gap-1 rounded-full font-medium border leading-tight whitespace-nowrap ${TONE_CLS[tone]} ${pad} ${className}`}
      {...rest}
    >
      {children}
    </span>
  )
}
