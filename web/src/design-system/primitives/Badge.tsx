// Badge 扁平语义色标原语（含 Figma 组件紫 component 变体）
import type { HTMLAttributes, ReactNode } from 'react'

export type BadgeTone = 'neutral' | 'accent' | 'component' | 'success' | 'warning' | 'danger'

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone
  size?: 'sm' | 'md'
  children: ReactNode
}

const TONE_CLS: Record<BadgeTone, string> = {
  neutral: 'bg-[var(--surface-subtle)] text-[var(--ink-secondary)] border-transparent',
  accent: 'bg-[var(--accent-soft)] text-[var(--accent-fg)] border-transparent',
  component: 'bg-[var(--comp-soft)] text-[var(--comp-fg)] border-transparent',
  success: 'bg-[var(--status-success-bg)] text-[var(--status-success-fg)] border-transparent',
  warning: 'bg-[var(--status-warning-bg)] text-[var(--status-warning-fg)] border-transparent',
  danger: 'bg-[var(--status-danger-bg)] text-[var(--status-danger-fg)] border-transparent',
}

export function Badge({ tone = 'neutral', size = 'sm', className = '', children, ...rest }: BadgeProps) {
  const pad = size === 'sm' ? 'px-1.5 py-0.5 text-[11px]' : 'px-2 py-0.5 text-xs'
  const displayCls = /\bhidden\b/.test(className) ? '' : 'inline-flex'
  return (
    <span
      className={`${displayCls} items-center gap-1 rounded-[var(--radius-sm)] font-medium border leading-tight whitespace-nowrap ${TONE_CLS[tone]} ${pad} ${className}`}
      {...rest}
    >
      {children}
    </span>
  )
}
