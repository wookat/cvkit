// Alert 扁平语义提示横幅原语
import type { ReactNode } from 'react'
import { Icon, type IconName } from './Icon'

export type AlertTone = 'info' | 'success' | 'warning' | 'danger'

export interface AlertProps {
  tone?: AlertTone
  title?: string
  children: ReactNode
  action?: ReactNode
  className?: string
}

const TONE_STYLE: Record<AlertTone, { box: string; icon: IconName }> = {
  info: {
    box: 'bg-[var(--accent-soft)] text-[var(--accent-fg)] border-[var(--accent-border)]',
    icon: 'alert-circle',
  },
  success: {
    box: 'bg-[var(--status-success-bg)] text-[var(--status-success-fg)] border-[var(--status-success-border)]',
    icon: 'check',
  },
  warning: {
    box: 'bg-[var(--status-warning-bg)] text-[var(--status-warning-fg)] border-[var(--status-warning-border)]',
    icon: 'alert-circle',
  },
  danger: {
    box: 'bg-[var(--status-danger-bg)] text-[var(--status-danger-fg)] border-[var(--status-danger-border)]',
    icon: 'alert-circle',
  },
}

export function Alert({ tone = 'info', title, children, action, className = '' }: AlertProps) {
  const cfg = TONE_STYLE[tone]
  return (
    <div
      role={tone === 'danger' ? 'alert' : 'status'}
      className={`flex items-start flex-wrap gap-2.5 rounded-[var(--radius-lg)] border px-3.5 py-2.5 text-xs leading-relaxed ${cfg.box} ${className}`}
    >
      <Icon name={cfg.icon} size={16} className="mt-0.5" />
      <div className="flex-1 min-w-0">
        {title && <div className="font-semibold mb-0.5">{title}</div>}
        <div>{children}</div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  )
}
