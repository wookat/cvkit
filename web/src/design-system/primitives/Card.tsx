// Card 扁平零阴影容器原语（5 种语义变体：default / tonal / accent / component / danger，严格零 box-shadow）
import type { HTMLAttributes, ReactNode } from 'react'

export type CardVariant = 'default' | 'tonal' | 'sky' | 'accent' | 'component' | 'danger'

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: CardVariant
  interactive?: boolean
  tonal?: boolean
  padding?: 'none' | 'sm' | 'md' | 'lg'
  children: ReactNode
}

const PAD_CLS: Record<'none' | 'sm' | 'md' | 'lg', string> = {
  none: '',
  sm: 'p-3',
  md: 'p-4',
  lg: 'p-5',
}

const VARIANT_CLS: Record<CardVariant, string> = {
  default: 'bg-[var(--surface-card)] border border-[var(--border-default)]',
  tonal: 'bg-[var(--surface-subtle)] border border-transparent',
  sky: 'bg-[var(--surface-sky)] border border-[var(--accent-border)]/60',
  accent: 'bg-[var(--accent-soft)]/60 border border-[var(--accent-border)]',
  component: 'bg-[var(--comp-soft)]/60 border border-[var(--comp-border)]',
  danger: 'bg-[var(--status-danger-bg)]/60 border border-[var(--status-danger-border)]',
}

export function Card({
  variant,
  interactive = false,
  tonal = false,
  padding = 'md',
  className = '',
  children,
  ...rest
}: CardProps) {
  const resolvedVariant: CardVariant = variant ?? (tonal ? 'tonal' : 'default')
  return (
    <div
      className={`${VARIANT_CLS[resolvedVariant]} rounded-[var(--radius-lg)] ${
        interactive ? 'cursor-pointer transition-colors duration-100 hover:border-[var(--brand-ring)]' : ''
      } ${PAD_CLS[padding]} ${className}`}
      {...rest}
    >
      {children}
    </div>
  )
}
