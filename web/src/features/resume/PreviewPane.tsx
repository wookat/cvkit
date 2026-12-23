// 预览窗格：Figma 点阵画布舞台 + 真实 794x1123 坐标系 fit-to-width 缩放 + 零阴影 1px A4 画板框
import { forwardRef, useDeferredValue, useEffect, useImperativeHandle, useRef, useState } from 'react'
import { convertResumeDOM } from '../../../../shared/mth/render'
import { Icon } from '../../design-system'
import { applyPaperStyle, PAPER_RESET, type PaperOptions, type TemplateSeed } from './renderContract'

export const A4_HEIGHT_PX = 1123
export const A4_WIDTH_PX = 794

export interface SectionHeight {
  title: string
  heightPx: number
}

export interface PageMetrics {
  contentHeightPx: number
  pageCount: number
  targetPages: number | null
  overflowPx: number
  fits: boolean
  sectionHeights: SectionHeight[]
}

export type PreviewHandle = {
  paperHTML: () => string
  measure: () => PageMetrics
}

const AVATAR_RADII: Readonly<Record<string, string>> = {
  circle: '50%',
  square: '0',
  'round-square': '10px',
  banner: '999px',
}

const PreviewPane = forwardRef<
  PreviewHandle,
  {
    md: string
    skinCss: string
    seed?: TemplateSeed
    opts?: PaperOptions
    autoFit?: boolean
    photo?: string
    targetPages?: number | null
    templateName?: string
    onMetrics?: (m: PageMetrics) => void
    onZoomChange?: (zoom: number) => void
  }
>(function PreviewPane(
  {
    md,
    skinCss,
    seed = {},
    opts = {},
    autoFit = false,
    photo,
    targetPages = null,
    templateName,
    onMetrics,
    onZoomChange,
  },
  apiRef,
) {
  const containerRef = useRef<HTMLDivElement>(null)
  const host = useRef<HTMLDivElement>(null)
  const paperRef = useRef<HTMLDivElement | null>(null)
  const onMetricsRef = useRef(onMetrics)
  const onZoomChangeRef = useRef(onZoomChange)
  const targetPagesRef = useRef(targetPages)
  const optsRef = useRef(opts)
  onMetricsRef.current = onMetrics
  onZoomChangeRef.current = onZoomChange
  targetPagesRef.current = targetPages
  optsRef.current = opts

  const [fitZoom, setFitZoom] = useState(0.75)
  const effectiveZoom = autoFit ? fitZoom : opts.zoom ?? 1
  const zoomRef = useRef(effectiveZoom)
  zoomRef.current = effectiveZoom

  const deferredMd = useDeferredValue(md)
  const [err, setErr] = useState('')
  const [metrics, setMetrics] = useState<PageMetrics>({
    contentHeightPx: A4_HEIGHT_PX,
    pageCount: 1,
    targetPages,
    overflowPx: 0,
    fits: true,
    sectionHeights: [],
  })

  useEffect(() => {
    onZoomChangeRef.current?.(effectiveZoom)
  }, [effectiveZoom])

  // 容器宽度变化时自动贴合 A4 宽度（移动端 390px 零裁切、桌面分栏完整可见）
  useEffect(() => {
    if (!autoFit) return
    const el = containerRef.current
    if (!el) return
    const calc = () => {
      const avail = el.clientWidth - 40
      if (avail <= 0) return
      const next = Math.min(1, Math.max(0.32, Number((avail / A4_WIDTH_PX).toFixed(3))))
      setFitZoom(next)
    }
    calc()
    const ro = new ResizeObserver(calc)
    ro.observe(el)
    return () => ro.disconnect()
  }, [autoFit])

  const compute = (): PageMetrics => {
    const el = paperRef.current
    const tp = targetPagesRef.current ?? null
    const zoom = zoomRef.current > 0 ? zoomRef.current : 1
    const rawH = el
      ? Math.ceil(Math.max(el.scrollHeight, el.offsetHeight, el.getBoundingClientRect().height / zoom))
      : 0
    const h = rawH > 0 ? rawH : A4_HEIGHT_PX
    const pageCount = Math.max(1, Math.ceil((h - 4) / A4_HEIGHT_PX))
    const overflowPx = tp ? h - tp * A4_HEIGHT_PX : 0
    const sectionHeights: SectionHeight[] = el
      ? Array.from(el.querySelectorAll('.resume-module')).map(mod => {
          const hm = mod as HTMLElement
          const mRawH = hm.offsetHeight || hm.getBoundingClientRect().height / zoom
          return {
            title: (mod.querySelector('h2')?.textContent || '未命名小节').trim().slice(0, 32),
            heightPx: Math.ceil(mRawH),
          }
        })
      : []
    return {
      contentHeightPx: h,
      pageCount,
      targetPages: tp,
      overflowPx,
      fits: tp ? h <= tp * A4_HEIGHT_PX + 4 : true,
      sectionHeights,
    }
  }

  const measureAndEmit = () => {
    const m = compute()
    setMetrics(m)
    onMetricsRef.current?.(m)
  }

  useImperativeHandle(
    apiRef,
    () => ({
      paperHTML: () => paperRef.current?.outerHTML || '',
      measure: compute,
    }),
    [],
  )

  useEffect(() => {
    if (!host.current) return
    const root = host.current.shadowRoot || host.current.attachShadow({ mode: 'open' })
    root.replaceChildren()
    const reset = document.createElement('style')
    reset.textContent = PAPER_RESET
    root.appendChild(reset)
    for (const href of ['/fonts/iconfont.css', '/common.css', skinCss]) {
      const link = document.createElement('link')
      link.rel = 'stylesheet'
      link.href = href
      link.onerror = () => setErr(`样式加载失败：${href}`)
      root.appendChild(link)
    }
    const paper = document.createElement('div')
    paper.className = 'markdown-transform-html jufe'
    root.appendChild(paper)
    paperRef.current = paper

    let rafId = 0
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(rafId)
      rafId = requestAnimationFrame(measureAndEmit)
    })
    ro.observe(paper)
    return () => {
      cancelAnimationFrame(rafId)
      ro.disconnect()
      paperRef.current = null
    }
  }, [skinCss])

  useEffect(() => {
    const paper = paperRef.current
    if (!paper) return
    try {
      paper.innerHTML = convertResumeDOM(deferredMd).innerHTML
      if (seed.avatar && (photo || seed.avatar.url)) {
        const avatar = document.createElement('img')
        avatar.alt = '个人头像'
        const rawUrl = photo || seed.avatar.url || ''
        avatar.src = rawUrl === 'avatar.jpg' ? '/images/avatar-placeholder.svg' : rawUrl
        avatar.style.cssText = `position:absolute;top:${seed.avatar.top}px;left:${seed.avatar.left}px;z-index:3;border-radius:${AVATAR_RADII[seed.avatar.type || 'square'] || '0'}`
        if (seed.avatar.width) avatar.style.width = `${seed.avatar.width}px`
        paper.appendChild(avatar)
      }
      applyPaperStyle(paper, seed, optsRef.current)
      setErr('')
      const id = requestAnimationFrame(measureAndEmit)
      return () => cancelAnimationFrame(id)
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e))
    }
  }, [deferredMd, seed, photo, skinCss])

  useEffect(() => {
    const paper = paperRef.current
    if (!paper) return
    applyPaperStyle(paper, seed, opts)
    const id = requestAnimationFrame(measureAndEmit)
    return () => cancelAnimationFrame(id)
  }, [opts.color, opts.fontSize, opts.lineHeight, opts.fontFamily, seed, skinCss])

  useEffect(() => {
    const id = requestAnimationFrame(measureAndEmit)
    return () => cancelAnimationFrame(id)
  }, [targetPages])

  const scaledWidth = Math.round(A4_WIDTH_PX * effectiveZoom)
  const overTarget = Boolean(targetPages && !metrics.fits)

  return (
    <div ref={containerRef} className="h-full overflow-auto canvas-stage px-4 sm:px-6 py-5">
      {err && (
        <div role="alert" className="text-[var(--status-danger-fg)] text-xs text-center mb-3">
          渲染错误：{err}
        </div>
      )}

      {/* Figma 风格 A4 画板头（画板名 + 真实 210×297mm 与实时缩放比） */}
      <div
        className="mx-auto mb-1.5 flex items-center justify-between gap-3 px-0.5"
        style={{ width: scaledWidth, maxWidth: '100%' }}
      >
        <div
          className={`flex items-center gap-1.5 text-[11px] font-medium truncate ${
            overTarget ? 'text-[var(--status-danger-fg)]' : 'text-[var(--accent-fg)]'
          }`}
        >
          <Icon name="maximize" size={11.5} />
          <span className="truncate">
            A4 画板 · {templateName || '简历预览'}
            {targetPages
              ? metrics.fits
                ? ` · ${metrics.pageCount}/${targetPages} 页`
                : ` · 超出 ${metrics.overflowPx}px`
              : ` · ${metrics.pageCount} 页`}
          </span>
        </div>
        <span className="font-studio-mono text-[10.5px] text-[var(--ink-muted)] shrink-0">
          210 × 297 mm · {Math.round(effectiveZoom * 100)}%
        </span>
      </div>

      {/* 零阴影锐利 1.5px 边框 A4 画板 */}
      <div
        className={`re-render mx-auto relative border-[1.5px] ${
          overTarget ? 'border-[var(--status-danger-solid)]' : 'border-[var(--brand-ring)]'
        }`}
        style={{ width: A4_WIDTH_PX, zoom: effectiveZoom }}
      >
        <div ref={host} data-resume-preview />
        {opts.showPages !== false && (
          <div className="absolute inset-0 pointer-events-none">
            {[1123, 2246, 3369, 4492].map((y, idx) => {
              const isTarget = targetPages === idx + 1
              return (
                <div
                  key={y}
                  className={`absolute left-0 right-0 border-t-2 border-dashed ${
                    isTarget
                      ? overTarget
                        ? 'border-[var(--status-danger-solid)]'
                        : 'border-[var(--status-success-fg)]'
                      : 'border-[var(--brand-ring)]/40'
                  }`}
                  style={{ top: y }}
                />
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
})

export default PreviewPane
