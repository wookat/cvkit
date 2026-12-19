// 预览窗格：mth 引擎渲染 + Shadow DOM 皮肤隔离 + 实时 A4 页数/溢出/各小节高度测量
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react'
import { createResumePaper, PAPER_RESET, type PaperOptions, type TemplateSeed } from './renderContract'

export const A4_HEIGHT_PX = 1123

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

const PreviewPane = forwardRef<PreviewHandle, {
  md: string
  skinCss: string
  seed?: TemplateSeed
  opts?: PaperOptions
  photo?: string
  targetPages?: number | null
  onMetrics?: (m: PageMetrics) => void
}>(function PreviewPane({ md, skinCss, seed = {}, opts = {}, photo, targetPages = null, onMetrics }, apiRef) {
  const host = useRef<HTMLDivElement>(null)
  const paperRef = useRef<HTMLDivElement | null>(null)
  const [err, setErr] = useState('')
  const [metrics, setMetrics] = useState<PageMetrics>({
    contentHeightPx: A4_HEIGHT_PX,
    pageCount: 1,
    targetPages,
    overflowPx: 0,
    fits: true,
    sectionHeights: [],
  })

  const compute = (): PageMetrics => {
    const el = paperRef.current
    const h = el ? Math.ceil(Math.max(el.scrollHeight, el.getBoundingClientRect().height)) : A4_HEIGHT_PX
    const pageCount = Math.max(1, Math.ceil((h - 4) / A4_HEIGHT_PX))
    const overflowPx = targetPages ? h - targetPages * A4_HEIGHT_PX : 0
    const sectionHeights: SectionHeight[] = el
      ? Array.from(el.querySelectorAll('.resume-module')).map((mod) => ({
          title: (mod.querySelector('h2')?.textContent || '未命名小节').trim().slice(0, 32),
          heightPx: Math.ceil(mod.getBoundingClientRect().height),
        }))
      : []
    return {
      contentHeightPx: h,
      pageCount,
      targetPages: targetPages ?? null,
      overflowPx,
      fits: targetPages ? h <= targetPages * A4_HEIGHT_PX + 4 : true,
      sectionHeights,
    }
  }

  useImperativeHandle(apiRef, () => ({
    paperHTML: () => paperRef.current?.outerHTML || '',
    measure: compute,
  }), [targetPages])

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
    return () => { paperRef.current = null }
  }, [skinCss])

  useEffect(() => {
    const paper = paperRef.current
    if (!paper) return
    try {
      const next = createResumePaper(md, seed, opts, photo)
      paper.replaceWith(next)
      paperRef.current = next
      setErr('')

      const update = () => {
        const m = compute()
        setMetrics(m)
        onMetrics?.(m)
      }
      requestAnimationFrame(update)
      const ro = new ResizeObserver(update)
      ro.observe(next)
      return () => ro.disconnect()
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e))
    }
  }, [md, seed, opts, photo, skinCss, targetPages])

  const badgeTone = !targetPages
    ? 'bg-white/90 text-neutral-600'
    : metrics.fits
      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
      : 'bg-amber-50 text-amber-800 border border-amber-300'

  return (
    <div className="h-full overflow-auto bg-neutral-200 p-4">
      <div className="flex items-center justify-center mb-2 gap-2 text-xs">
        <span className={`px-2 py-0.5 rounded-full shadow-sm ${badgeTone}`}>
          {targetPages
            ? metrics.fits
              ? `当前 ${metrics.pageCount} / ${targetPages} 页 · 剩余 ${Math.max(0, -metrics.overflowPx)}px`
              : `当前 ${metrics.pageCount} / ${targetPages} 页 · 超出 ${metrics.overflowPx}px`
            : `当前 ${metrics.pageCount} 页 · ${metrics.contentHeightPx}px`}
        </span>
      </div>
      {err && <div role="alert" className="text-red-500 text-sm mb-2">渲染错误：{err}</div>}
      <div className="re-render mx-auto relative" style={{ width: 794, zoom: opts.zoom ?? 1 }}>
        <div ref={host} data-resume-preview />
        {opts.showPages !== false && (
          <div className="absolute inset-0 pointer-events-none">
            {[1123, 2246, 3369, 4492].map((y, idx) => {
              const isTarget = targetPages === idx + 1
              return (
                <div
                  key={y}
                  className={`absolute left-0 right-0 border-t-2 border-dashed ${isTarget ? 'border-emerald-500/80' : 'border-blue-300/60'}`}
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
