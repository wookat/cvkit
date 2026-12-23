// Skeleton 扁平骨架占位原语
export interface SkeletonProps {
  className?: string
  lines?: number
}

export function Skeleton({ className = 'h-4 w-full', lines = 1 }: SkeletonProps) {
  if (lines <= 1) {
    return (
      <div
        aria-hidden="true"
        className={`animate-pulse rounded-[var(--radius-md)] bg-[var(--surface-subtle)] ${className}`}
      />
    )
  }
  return (
    <div aria-hidden="true" className="space-y-2.5">
      {Array.from({ length: lines }, (_, i) => (
        <div
          key={i}
          className={`animate-pulse rounded-[var(--radius-md)] bg-[var(--surface-subtle)] h-3.5 ${
            i === lines - 1 ? 'w-3/4' : 'w-full'
          } ${className}`}
        />
      ))}
    </div>
  )
}
