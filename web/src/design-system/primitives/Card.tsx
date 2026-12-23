// Card 扁平零阴影容器原语（1px 极细边或柔和色块底，零 box-shadow）
import type { HTMLAttributes, ReactNode } from 'react'

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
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

export function Card({
  interactive = false,
  tonal = false,
  padding = 'md',
  className = '',
  children,
  ...rest
}: CardProps) {
  return (
    <div
      className={`${
        tonal
          ? 'bg-[var(--surface-subtle)] border border-transparent'
          : 'bg-[var(--surface-card)] border border-[var(--border-default)]'
      } rounded-[var(--radius-lg)] ${
        interactive ? 'transition-colors duration-100 hover:border-[var(--brand-ring)]' : ''
      } ${PAD_CLS[padding]} ${className}`}
      {...rest}
    >
      {children}
    </div>
  )
}
