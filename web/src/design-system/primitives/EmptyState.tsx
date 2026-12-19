// EmptyState 空状态引导原语
import type { ReactNode } from 'react'
import { Icon, type IconName } from './Icon'

export interface EmptyStateProps {
  icon?: IconName
  title: string
  description?: string
  action?: ReactNode
  className?: string
}

export function EmptyState({ icon = 'file-text', title, description, action, className = '' }: EmptyStateProps) {
  return (
    <div
      className={`flex flex-col items-center justify-center text-center rounded-[var(--radius-xl)] border border-dashed border-[var(--border-strong)] bg-[var(--surface-card)] px-6 py-12 ${className}`}
    >
      <div className="w-11 h-11 rounded-full bg-[var(--surface-subtle)] text-[var(--ink-secondary)] flex items-center justify-center mb-3">
        <Icon name={icon} size={20} />
      </div>
      <h3 className="text-sm font-semibold text-[var(--ink-primary)]">{title}</h3>
      {description && (
        <p className="text-xs text-[var(--ink-secondary)] mt-1.5 max-w-md leading-relaxed">{description}</p>
      )}
      {action && <div className="mt-4 flex items-center gap-2 flex-wrap justify-center">{action}</div>}
    </div>
  )
}
