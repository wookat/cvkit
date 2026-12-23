// EmptyState 扁平空状态引导原语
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
      className={`flex flex-col items-center justify-center text-center rounded-[var(--radius-xl)] bg-[var(--surface-subtle)] px-6 py-12 ${className}`}
    >
      <div className="w-10 h-10 rounded-[var(--radius-lg)] bg-[var(--surface-card)] border border-[var(--border-default)] text-[var(--ink-secondary)] flex items-center justify-center mb-3">
        <Icon name={icon} size={18} />
      </div>
      <h3 className="text-sm font-semibold text-[var(--ink-primary)]">{title}</h3>
      {description && (
        <p className="text-xs text-[var(--ink-secondary)] mt-1.5 max-w-md leading-relaxed">{description}</p>
      )}
      {action && <div className="mt-4 flex items-center gap-2 flex-wrap justify-center">{action}</div>}
    </div>
  )
}
