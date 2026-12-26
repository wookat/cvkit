// 分割线原语：基于 @base-ui/react/separator（1px 精准边界，可选居中文字标签）
import { Separator as BaseSeparator } from '@base-ui/react/separator'

export interface DividerProps {
  orientation?: 'horizontal' | 'vertical'
  label?: string
  className?: string
}

export function Divider({ orientation = 'horizontal', label, className = '' }: DividerProps) {
  if (orientation === 'vertical') {
    return (
      <BaseSeparator
        orientation="vertical"
        className={`w-px self-stretch bg-[var(--border-default)] shrink-0 ${className}`}
      />
    )
  }

  if (label) {
    return (
      <div className={`flex items-center gap-2.5 ${className}`}>
        <BaseSeparator className="h-px flex-1 bg-[var(--border-default)]" />
        <span className="text-[11px] font-medium text-[var(--ink-muted)] shrink-0">{label}</span>
        <BaseSeparator className="h-px flex-1 bg-[var(--border-default)]" />
      </div>
    )
  }

  return <BaseSeparator className={`h-px w-full bg-[var(--border-default)] ${className}`} />
}
