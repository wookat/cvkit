// 全站统一布局壳、页头与横向滚动筛选条原语（3 级容器 800/1200/1360px + 统一 px-4 sm:px-6 边距与 22px 页头规范）
import type { ReactNode } from 'react'

export type ContainerTier = 'reading' | 'workspace' | 'gallery'

const TIER_CLS: Record<ContainerTier, string> = {
  reading: 'max-w-[800px]',
  workspace: 'max-w-[1200px]',
  gallery: 'max-w-[1360px]',
}

export interface PageShellProps {
  tier?: ContainerTier
  className?: string
  children: ReactNode
}

export function PageShell({ tier = 'workspace', className = '', children }: PageShellProps) {
  return (
    <div className={`${TIER_CLS[tier]} mx-auto px-4 sm:px-6 py-6 space-y-6 ${className}`}>
      {children}
    </div>
  )
}

export interface PageHeaderProps {
  title: ReactNode
  subtitle?: ReactNode
  badge?: ReactNode
  actions?: ReactNode
  className?: string
}

export function PageHeader({ title, subtitle, badge, actions, className = '' }: PageHeaderProps) {
  return (
    <div
      className={`flex items-end justify-between gap-4 flex-wrap pb-4 border-b border-[var(--border-default)] ${className}`}
    >
      <div className="min-w-0 space-y-1">
        <div className="flex items-center gap-2 flex-wrap">
          <h1 className="text-[20px] sm:text-[22px] font-semibold tracking-tight leading-snug text-[var(--ink-primary)]">
            {title}
          </h1>
          {badge}
        </div>
        {subtitle && <p className="text-[12px] text-[var(--ink-secondary)] leading-relaxed">{subtitle}</p>}
      </div>
      {actions && (
        <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto min-w-0 max-w-full sm:shrink-0">
          {actions}
        </div>
      )}
    </div>
  )
}

export interface FilterBarProps {
  label?: string
  children: ReactNode
  className?: string
}

export function FilterBar({ label, children, className = '' }: FilterBarProps) {
  return (
    <div className={`flex items-center gap-2 min-w-0 ${className}`}>
      {label && (
        <span className="text-[11px] font-medium text-[var(--ink-muted)] shrink-0 min-w-[56px]">
          {label}
        </span>
      )}
      <div className="relative flex-1 min-w-0">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pr-6 py-0.5">{children}</div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-6 bg-gradient-to-l from-[var(--surface-card)] to-transparent sm:hidden"
        />
      </div>
    </div>
  )
}
