// 全站统一布局壳、页头、二级分区头与横向滚动筛选条原语（4 档容器 800/1200/1360/studio + 统一 px-4 sm:px-6 边距与 22px 页头规范）
import type { ReactNode } from 'react'
import { Badge } from './Badge'
import { Icon, type IconName } from './Icon'

export type ContainerTier = 'reading' | 'workspace' | 'gallery' | 'studio'

const TIER_CLS: Record<ContainerTier, string> = {
  reading: 'max-w-[860px] mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7 space-y-5 sm:space-y-6',
  workspace: 'max-w-[1320px] 2xl:max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7 space-y-5 sm:space-y-6',
  gallery: 'max-w-[1360px] 2xl:max-w-[1520px] mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7 space-y-5 sm:space-y-6',
  studio: 'w-full h-screen overflow-hidden flex flex-col',
}

export interface PageShellProps {
  tier?: ContainerTier
  className?: string
  children: ReactNode
}

export function PageShell({ tier = 'workspace', className = '', children }: PageShellProps) {
  return <div className={`${TIER_CLS[tier]} ${className}`}>{children}</div>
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
      className={`flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4 pb-4 sm:pb-5 border-b border-[var(--border-default)] ${className}`}
    >
      <div className="min-w-0 space-y-1">
        <div className="flex items-center gap-2 sm:gap-2.5 flex-wrap">
          <h1 className="text-[20px] sm:text-[24px] font-semibold tracking-normal leading-snug text-[var(--ink-primary)]">
            {title}
          </h1>
          {badge}
        </div>
        {subtitle && <p className="text-[13px] sm:text-[13.5px] text-[var(--ink-secondary)] leading-relaxed">{subtitle}</p>}
      </div>
      {actions && (
        <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto min-w-0 max-w-full sm:shrink-0">
          {actions}
        </div>
      )}
    </div>
  )
}

export interface SectionHeaderProps {
  title: ReactNode
  icon?: IconName
  badge?: string | number
  description?: ReactNode
  actions?: ReactNode
  className?: string
}

export function SectionHeader({
  title,
  icon,
  badge,
  description,
  actions,
  className = '',
}: SectionHeaderProps) {
  return (
    <div className={`flex items-end justify-between gap-3 flex-wrap ${className}`}>
      <div className="min-w-0 space-y-0.5">
        <div className="flex items-center gap-2 flex-wrap">
          {icon && <Icon name={icon} size={15} className="text-[var(--accent-fg)] shrink-0" />}
          <h2 className="text-[16px] font-semibold tracking-normal text-[var(--ink-primary)] leading-snug">
            {title}
          </h2>
          {badge !== undefined && (
            <Badge tone="neutral" className="font-studio-mono">
              {badge}
            </Badge>
          )}
        </div>
        {description && <p className="text-[12px] text-[var(--ink-secondary)] leading-relaxed">{description}</p>}
      </div>
      {actions && <div className="flex items-center gap-1.5 flex-wrap shrink-0">{actions}</div>}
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
          className="pointer-events-none absolute inset-y-0 right-0 w-7 bg-gradient-to-l from-[var(--surface-card)] to-transparent"
        />
      </div>
    </div>
  )
}
