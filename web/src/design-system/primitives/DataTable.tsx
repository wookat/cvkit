// 扁平数据表格壳原语：统一 1px 细线边框、11px 柔和表头、横向滚动与可选 <md 移动端卡片降级槽位
import type { ReactNode } from 'react'
import { Skeleton } from './Skeleton'

export interface DataTableProps {
  loading?: boolean
  empty?: ReactNode
  mobileCards?: ReactNode
  className?: string
  children: ReactNode
}

export function DataTable({
  loading = false,
  empty,
  mobileCards,
  className = '',
  children,
}: DataTableProps) {
  if (loading) {
    return (
      <div className="space-y-2">
        <Skeleton className="h-12" />
        <Skeleton className="h-12" />
        <Skeleton className="h-12" />
      </div>
    )
  }

  if (empty) return <>{empty}</>

  const desktopTable = (
    <div
      className={`${
        mobileCards ? 'hidden md:block' : ''
      } rounded-[var(--radius-xl)] border border-[var(--border-default)] bg-[var(--surface-card)] overflow-hidden ${className}`}
    >
      <div className="overflow-x-auto">
        <table className="w-full text-[12.5px] text-left border-collapse [&_thead_tr]:border-b [&_thead_tr]:border-[var(--border-default)] [&_thead_tr]:bg-[var(--surface-subtle)]/80 [&_thead_th]:text-[11.5px] [&_thead_th]:font-medium [&_thead_th]:text-[var(--ink-muted)] [&_tbody]:divide-y [&_tbody]:divide-[var(--border-default)]">
          {children}
        </table>
      </div>
    </div>
  )

  if (!mobileCards) return desktopTable

  return (
    <>
      {desktopTable}
      <div className="md:hidden">{mobileCards}</div>
    </>
  )
}
