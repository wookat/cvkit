// 零白卡闪烁简历缩略图组件：加载完成前展示柔和骨架脉冲，加载完成后平滑淡入（支持 src 切换重置与浏览器缓存秒显）
import { useEffect, useRef, useState } from 'react'

export default function ResumeThumb({
  src,
  alt,
  eager = false,
  className = '',
}: {
  src: string
  alt: string
  eager?: boolean
  className?: string
}) {
  const imgRef = useRef<HTMLImageElement>(null)
  const [loaded, setLoaded] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    setFailed(false)
    const el = imgRef.current
    if (el && el.complete && el.naturalWidth > 0) {
      setLoaded(true)
    } else {
      setLoaded(false)
    }
  }, [src])

  return (
    <div
      className={`relative aspect-[210/297] w-full overflow-hidden bg-[var(--paper-bg,#FFFFFF)] border border-[var(--border-default)] ${className}`}
    >
      {!loaded && !failed && (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[var(--surface-subtle)] p-3 flex flex-col gap-2 animate-pulse"
        >
          <div className="h-3 w-2/5 rounded-[var(--radius-sm)] bg-[var(--border-default)]" />
          <div className="h-2 w-3/4 rounded-[var(--radius-sm)] bg-[var(--border-default)]/70" />
          <div className="mt-2 h-2 w-1/3 rounded-[var(--radius-sm)] bg-[var(--border-default)]" />
          <div className="h-2 w-full rounded-[var(--radius-sm)] bg-[var(--border-default)]/60" />
          <div className="h-2 w-5/6 rounded-[var(--radius-sm)] bg-[var(--border-default)]/60" />
          <div className="mt-2 h-2 w-1/3 rounded-[var(--radius-sm)] bg-[var(--border-default)]" />
          <div className="h-2 w-full rounded-[var(--radius-sm)] bg-[var(--border-default)]/60" />
          <div className="h-2 w-4/5 rounded-[var(--radius-sm)] bg-[var(--border-default)]/60" />
        </div>
      )}
      {failed ? (
        <div className="absolute inset-0 flex items-center justify-center bg-[var(--surface-subtle)] text-[11px] text-[var(--ink-muted)] px-2 text-center">
          {alt}
        </div>
      ) : (
        <img
          ref={imgRef}
          src={src}
          alt={alt}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          className={`w-full h-full object-contain object-top transition-opacity duration-150 ${
            loaded ? 'opacity-100' : 'opacity-0'
          }`}
        />
      )}
    </div>
  )
}
