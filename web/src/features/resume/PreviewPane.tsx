// 预览窗格：双轨高性能渲染 + 容器自适应 fit-to-width 缩放 + 暗色模式下仅 A4 纸保持纯白本色
import { forwardRef, useDeferredValue, useEffect, useImperativeHandle, useRef, useState } from 'react'
import { convertResumeDOM } from '../../../../shared/mth/render'
import { Badge } from '../../design-system'
import { applyPaperStyle, PAPER_RESET, type PaperOptions, type TemplateSeed } from './renderContract'

export const A4_HEIGHT_PX = 1123
const A4_WIDTH_PX = 794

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
    onMetrics?: (m: PageMetrics) => void
  }
>(function PreviewPane(
  { md, skinCss, seed = {}, opts = {}, autoFit = false, photo, targetPages = null, onMetrics },
  apiRef,
) {
  const containerRef = useRef<HTMLDivElement>(null)
  const host = useRef<HTMLDivElement>(null)
  const paperRef = useRef<HTMLDivElement | null>(null)
  const onMetricsRef = useRef(onMetrics)
  const targetPagesRef = useRef(targetPages)
  const optsRef = useRef(opts)
  onMetricsRef.current = onMetrics
  targetPagesRef.current = targetPages
  optsRef.current = opts

  const [fitZoom, setFitZoom] = useState(1)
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

  // 容器宽度变化时自动贴合 A4 宽度（移动端 390px 零裁切、桌面分栏完整可见）
  useEffect(() => {
    if (!autoFit) return
    const el = containerRef.current
    if (!el) return
    const calc = () => {
      const avail = el.clientWidth - 28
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
          const rawH = hm.offsetHeight || hm.getBoundingClientRect().height / zoom
          return {
            title: (mod.querySelector('h2')?.textContent || '未命名小节').trim().slice(0, 32),
            heightPx: Math.ceil(rawH),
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  )

  // 1. 仅在换肤时初始化 Shadow Root、样式表与单例 ResizeObserver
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [skinCss])

  // 2. 轨道一（内容解析）：原地更新 paper 内容与头像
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deferredMd, seed, photo, skinCss])

  // 3. 轨道二（样式更新）：调字号/行距/主题色/字体零 Markdown 重解析
  useEffect(() => {
    const paper = paperRef.current
    if (!paper) return
    applyPaperStyle(paper, seed, opts)
    const id = requestAnimationFrame(measureAndEmit)
    return () => cancelAnimationFrame(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [opts.color, opts.fontSize, opts.lineHeight, opts.fontFamily, seed, skinCss])

  // 4. 轨道三（目标页数变化）：仅重算溢出指标
  useEffect(() => {
    const id = requestAnimationFrame(measureAndEmit)
    return () => cancelAnimationFrame(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [targetPages])

  const badgeTone = !targetPages ? 'neutral' : metrics.fits ? 'success' : 'warning'

  return (
    <div ref={containerRef} className="h-full overflow-auto bg-[var(--surface-canvas)] px-3 sm:px-5 py-3.5">
      <div className="flex items-center justify-center mb-3 gap-2">
        <Badge tone={badgeTone} size="md">
          {targetPages
            ? metrics.fits
              ? `当前 ${metrics.pageCount} / ${targetPages} 页 · 剩余 ${Math.max(0, -metrics.overflowPx)}px`
              : `当前 ${metrics.pageCount} / ${targetPages} 页 · 超出 ${metrics.overflowPx}px`
            : `当前 ${metrics.pageCount} 页 · ${metrics.contentHeightPx}px`}
          {autoFit && ` · ${Math.round(effectiveZoom * 100)}%`}
        </Badge>
      </div>
      {err && (
        <div role="alert" className="text-[var(--status-danger-fg)] text-xs text-center mb-2">
          渲染错误：{err}
        </div>
      )}
      <div
        className="re-render mx-auto relative shadow-[var(--shadow-lg)] rounded-[2px]"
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
                    isTarget ? 'border-emerald-600/80' : 'border-blue-400/50'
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
