// Card 纸卡容器原语
import type { HTMLAttributes, ReactNode } from 'react'

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  interactive?: boolean
  padding?: 'none' | 'sm' | 'md' | 'lg'
  children: ReactNode
}

const PAD_CLS: Record<'none' | 'sm' | 'md' | 'lg', string> = {
  none: '',
  sm: 'p-3',
  md: 'p-4',
  lg: 'p-6',
}

export function Card({ interactive = false, padding = 'md', className = '', children, ...rest }: CardProps) {
  return (
    <div
      className={`bg-[var(--surface-card)] border border-[var(--border-default)] rounded-[var(--radius-lg)] shadow-[var(--shadow-sm)] ${
        interactive
          ? 'transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-md)] hover:border-[var(--border-strong)]'
          : ''
      } ${PAD_CLS[padding]} ${className}`}
      {...rest}
    >
      {children}
    </div>
  )
}
