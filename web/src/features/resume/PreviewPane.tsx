// 预览窗格：Figma 点阵画布舞台 + 零闪烁内联样式注入 + 头像/图片直接选中拖拽缩放替换叠层
import {
  forwardRef,
  useCallback,
  useDeferredValue,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import { convertResumeDOM } from '../../../../shared/mth/render'
import { Icon, Skeleton } from '../../design-system'
import { getCachedSkinBundle, loadSkinBundle } from './cssCache'
import {
  applyAvatarToPaper,
  applyPaperStyle,
  PAPER_RESET,
  type AvatarConfig,
  type AvatarShape,
  type PaperOptions,
  type TemplateSeed,
} from './renderContract'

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

export interface AvatarMeasuredBox {
  left: number
  top: number
  width: number
  height: number
  shape: AvatarShape
}

export interface InlineImageRef {
  alt: string
  src: string
  occurrence: number
}

interface CanvasImageBox {
  key: string
  isAvatar: boolean
  alt: string
  src: string
  occurrence: number
  left: number
  top: number
  width: number
  height: number
  shape: AvatarShape
}

interface ActiveDrag {
  mode: 'move' | 'resize'
  pointerId: number
  startClientX: number
  startClientY: number
  scaleX: number
  originLeft: number
  originTop: number
  originWidth: number
  originHeight: number
  shape: AvatarShape
  left: number
  top: number
  width: number
  height: number
  moved: boolean
}

export type PreviewHandle = {
  paperHTML: () => string
  measure: () => PageMetrics
}

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v))
}

function detectRenderedShape(img: HTMLImageElement, width: number): AvatarShape {
  try {
    const raw = window.getComputedStyle(img).borderRadius || img.style.borderRadius || ''
    if (raw.includes('%')) {
      const pct = Number.parseFloat(raw)
      if (pct >= 45) return 'circle'
      if (pct > 0) return 'round-square'
      return 'square'
    }
    const px = Number.parseFloat(raw)
    if (Number.isFinite(px) && px > 0) {
      if (width > 0 && px >= width * 0.45) return 'circle'
      return 'round-square'
    }
  } catch {
    // ignore in non-browser environments
  }
  return 'square'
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
    onAvatarChange?: (next: AvatarConfig | undefined) => void
    onAvatarBoxChange?: (box: AvatarMeasuredBox | null) => void
    onRequestReplaceAvatar?: () => void
    onRequestReplaceInlineImage?: (img: InlineImageRef) => void
    onRemoveInlineImage?: (img: InlineImageRef) => void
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
    onAvatarChange,
    onAvatarBoxChange,
    onRequestReplaceAvatar,
    onRequestReplaceInlineImage,
    onRemoveInlineImage,
  },
  apiRef,
) {
  const containerRef = useRef<HTMLDivElement>(null)
  const host = useRef<HTMLDivElement>(null)
  const paperRef = useRef<HTMLDivElement | null>(null)
  const onMetricsRef = useRef(onMetrics)
  const onZoomChangeRef = useRef(onZoomChange)
  const onAvatarChangeRef = useRef(onAvatarChange)
  const onAvatarBoxChangeRef = useRef(onAvatarBoxChange)
  const targetPagesRef = useRef(targetPages)
  const optsRef = useRef(opts)
  onMetricsRef.current = onMetrics
  onZoomChangeRef.current = onZoomChange
  onAvatarChangeRef.current = onAvatarChange
  onAvatarBoxChangeRef.current = onAvatarBoxChange
  targetPagesRef.current = targetPages
  optsRef.current = opts

  const interactive = Boolean(onAvatarChange || onRequestReplaceAvatar)

  const [fitZoom, setFitZoom] = useState(0.75)
  const effectiveZoom = autoFit ? fitZoom : opts.zoom ?? 1
  const zoomRef = useRef(effectiveZoom)
  zoomRef.current = effectiveZoom

  const deferredMd = useDeferredValue(md)
  const avatarOptsKey = JSON.stringify(opts.avatar ?? null)
  const [err, setErr] = useState('')
  const [cssReady, setCssReady] = useState(() => Boolean(getCachedSkinBundle(skinCss)))
  const [imageBoxes, setImageBoxes] = useState<CanvasImageBox[]>([])
  const [selectedKey, setSelectedKey] = useState<string | null>(null)
  const [drag, setDrag] = useState<ActiveDrag | null>(null)
  const dragRef = useRef<ActiveDrag | null>(null)
  dragRef.current = drag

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

  const measureImageBoxes = useCallback(() => {
    const paper = paperRef.current
    if (!paper) {
      setImageBoxes([])
      onAvatarBoxChangeRef.current?.(null)
      return
    }
    const pRect = paper.getBoundingClientRect()
    const scaleX = pRect.width > 0 ? pRect.width / A4_WIDTH_PX : zoomRef.current || 1
    if (scaleX <= 0) return

    const imgs = Array.from(paper.querySelectorAll('img'))
    const boxes: CanvasImageBox[] = []
    const occCounts = new Map<string, number>()
    let avatarBox: AvatarMeasuredBox | null = null

    for (const rawEl of imgs) {
      const img = rawEl as HTMLImageElement
      const iRect = img.getBoundingClientRect()
      if (iRect.width < 4 || iRect.height < 4) continue
      const left = Math.round((iRect.left - pRect.left) / scaleX)
      const top = Math.round((iRect.top - pRect.top) / scaleX)
      const width = Math.round(iRect.width / scaleX)
      const height = Math.round(iRect.height / scaleX)
      const isAvatar = img.getAttribute('data-cv-avatar') === '1'
      const alt = img.getAttribute('alt') || ''
      const src = img.getAttribute('src') || ''
      const shape = optsRef.current.avatar?.shape ?? detectRenderedShape(img, width)

      if (isAvatar) {
        avatarBox = { left, top, width, height, shape }
        boxes.push({
          key: '__avatar__',
          isAvatar: true,
          alt,
          src,
          occurrence: 0,
          left,
          top,
          width,
          height,
          shape,
        })
      } else {
        const pairKey = `${alt}\u0000${src}`
        const occ = occCounts.get(pairKey) ?? 0
        occCounts.set(pairKey, occ + 1)
        boxes.push({
          key: `img:${occ}:${alt}:${src.slice(0, 48)}`,
          isAvatar: false,
          alt,
          src,
          occurrence: occ,
          left,
          top,
          width,
          height,
          shape: 'square',
        })
      }
    }

    setImageBoxes(boxes)
    onAvatarBoxChangeRef.current?.(avatarBox)
  }, [])

  const compute = useCallback((): PageMetrics => {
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
  }, [])

  const measureAndEmit = useCallback(() => {
    const m = compute()
    setMetrics(m)
    onMetricsRef.current?.(m)
    if (interactive) measureImageBoxes()
  }, [compute, interactive, measureImageBoxes])

  useImperativeHandle(
    apiRef,
    () => ({
      paperHTML: () => paperRef.current?.outerHTML || '',
      measure: compute,
    }),
    [compute],
  )

  // 零闪烁 Shadow DOM 初始化：命中 cssCache 同步注入 <style>；冷加载时隐藏宿主直到完整样式包就绪
  useEffect(() => {
    if (!host.current) return
    let cancelled = false
    const root = host.current.shadowRoot || host.current.attachShadow({ mode: 'open' })
    root.replaceChildren()

    const reset = document.createElement('style')
    reset.textContent = PAPER_RESET
    root.appendChild(reset)

    const bundleStyle = document.createElement('style')
    bundleStyle.setAttribute('data-cv-bundle', '1')
    root.appendChild(bundleStyle)

    const paper = document.createElement('div')
    paper.className = 'markdown-transform-html jufe'
    root.appendChild(paper)
    paperRef.current = paper

    const cached = getCachedSkinBundle(skinCss)
    let fallbackTimer: ReturnType<typeof setTimeout> | undefined

    if (cached) {
      bundleStyle.textContent = cached
      setCssReady(true)
    } else {
      setCssReady(false)
      void loadSkinBundle(skinCss)
        .then(css => {
          if (cancelled) return
          bundleStyle.textContent = css
          setCssReady(true)
          requestAnimationFrame(measureAndEmit)
        })
        .catch(() => {
          if (cancelled) return
          // 网络或离线环境回退至原生 <link>，同样等待样式加载完毕再显示
          const hrefs = ['/fonts/iconfont.css', '/common.css', skinCss]
          let remaining = hrefs.length
          const onOneDone = () => {
            remaining -= 1
            if (remaining <= 0 && !cancelled) {
              setCssReady(true)
              requestAnimationFrame(measureAndEmit)
            }
          }
          for (const href of hrefs) {
            const link = document.createElement('link')
            link.rel = 'stylesheet'
            link.href = href
            link.onload = onOneDone
            link.onerror = () => {
              if (!cancelled) setErr(`样式加载失败：${href}`)
              onOneDone()
            }
            root.insertBefore(link, paper)
          }
          fallbackTimer = setTimeout(() => {
            if (!cancelled) setCssReady(true)
          }, 3000)
        })
    }

    let rafId = 0
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(rafId)
      rafId = requestAnimationFrame(measureAndEmit)
    })
    ro.observe(paper)
    return () => {
      cancelled = true
      if (fallbackTimer) clearTimeout(fallbackTimer)
      cancelAnimationFrame(rafId)
      ro.disconnect()
      paperRef.current = null
    }
  }, [skinCss, measureAndEmit])

  // 渲染 Markdown + 统一头像/图片契约（与服务端 PDF/PNG 导出完全同构）
  useEffect(() => {
    const paper = paperRef.current
    if (!paper) return
    const imgCleanups: Array<() => void> = []
    try {
      paper.innerHTML = convertResumeDOM(deferredMd).innerHTML
      applyPaperStyle(paper, seed, optsRef.current)
      applyAvatarToPaper(paper, seed, optsRef.current, photo || '')
      setErr('')

      // 图片加载完毕后刷新选框坐标与分页高度
      for (const img of Array.from(paper.querySelectorAll('img'))) {
        if (!img.complete) {
          const onLoad = () => requestAnimationFrame(measureAndEmit)
          img.addEventListener('load', onLoad, { once: true })
          imgCleanups.push(() => img.removeEventListener('load', onLoad))
        }
      }

      const id = requestAnimationFrame(measureAndEmit)
      return () => {
        cancelAnimationFrame(id)
        for (const fn of imgCleanups) fn()
      }
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e))
    }
  }, [deferredMd, seed, photo, skinCss, avatarOptsKey, measureAndEmit])

  useEffect(() => {
    const paper = paperRef.current
    if (!paper) return
    applyPaperStyle(paper, seed, opts)
    const id = requestAnimationFrame(measureAndEmit)
    return () => cancelAnimationFrame(id)
  }, [opts.color, opts.fontSize, opts.lineHeight, opts.fontFamily, seed, skinCss, measureAndEmit])

  useEffect(() => {
    const id = requestAnimationFrame(measureAndEmit)
    return () => cancelAnimationFrame(id)
  }, [targetPages, cssReady, effectiveZoom, measureAndEmit])

  // ESC 取消图片选中态
  useEffect(() => {
    if (!selectedKey) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedKey(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [selectedKey])

  // 当选中图片消失时自动清空选中态
  useEffect(() => {
    if (selectedKey && !imageBoxes.some(b => b.key === selectedKey)) {
      setSelectedKey(null)
    }
  }, [imageBoxes, selectedKey])

  const getPaperScaleX = () => {
    const pRect = paperRef.current?.getBoundingClientRect()
    return pRect && pRect.width > 0 ? pRect.width / A4_WIDTH_PX : zoomRef.current || 1
  }

  const startAvatarPointer = (
    e: ReactPointerEvent<HTMLElement>,
    box: CanvasImageBox,
    mode: 'move' | 'resize',
  ) => {
    if (!interactive || e.button !== 0) return
    e.preventDefault()
    e.stopPropagation()
    setSelectedKey(box.key)
    const scaleX = getPaperScaleX()
    const nextDrag: ActiveDrag = {
      mode,
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      scaleX,
      originLeft: box.left,
      originTop: box.top,
      originWidth: box.width,
      originHeight: box.height,
      shape: opts.avatar?.shape ?? box.shape,
      left: box.left,
      top: box.top,
      width: box.width,
      height: box.height,
      moved: false,
    }
    dragRef.current = nextDrag
    setDrag(nextDrag)
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  const handleAvatarPointerMove = (e: ReactPointerEvent<HTMLElement>) => {
    const cur = dragRef.current
    if (!cur || cur.pointerId !== e.pointerId) return
    const dx = (e.clientX - cur.startClientX) / cur.scaleX
    const dy = (e.clientY - cur.startClientY) / cur.scaleX
    if (!cur.moved && Math.hypot(dx, dy) < 3) return

    let next: ActiveDrag
    if (cur.mode === 'move') {
      const maxX = Math.max(0, Math.min(750, A4_WIDTH_PX - cur.originWidth))
      const maxY = Math.max(0, Math.min(1080, Math.max(A4_HEIGHT_PX, metrics.contentHeightPx) - cur.originHeight))
      const left = Math.round(clamp(cur.originLeft + dx, 0, maxX))
      const top = Math.round(clamp(cur.originTop + dy, 0, maxY))
      next = { ...cur, left, top, moved: true }

      // 若头像已处于自由定位，直接同步 Shadow DOM 坐标实现 60fps 零滞后跟手拖拽
      const avatarEl = paperRef.current?.querySelector('img[data-cv-avatar="1"]') as HTMLImageElement | null
      if (avatarEl && avatarEl.style.position === 'absolute') {
        avatarEl.style.left = `${left}px`
        avatarEl.style.top = `${top}px`
      }
    } else {
      const delta = Math.abs(dx) >= Math.abs(dy) ? dx : dy
      const width = Math.round(clamp(cur.originWidth + delta, 48, 220))
      const height = cur.shape === 'circle' ? width : Math.round(width * 1.25)
      next = { ...cur, width, height, moved: true }

      const avatarEl = paperRef.current?.querySelector('img[data-cv-avatar="1"]') as HTMLImageElement | null
      if (avatarEl) {
        avatarEl.style.width = `${width}px`
        avatarEl.style.height = `${height}px`
      }
    }

    dragRef.current = next
    setDrag(next)
  }

  const finishAvatarPointer = (e: ReactPointerEvent<HTMLElement>) => {
    const cur = dragRef.current
    if (!cur || cur.pointerId !== e.pointerId) return
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId)
    }
    dragRef.current = null
    setDrag(null)

    if (!cur.moved) return
    const prevAvatar = optsRef.current.avatar ?? {}
    if (cur.mode === 'move') {
      onAvatarChangeRef.current?.({
        ...prevAvatar,
        floating: true,
        left: clamp(cur.left, 0, 750),
        top: clamp(cur.top, 0, 1080),
        width: clamp(prevAvatar.width ?? cur.originWidth, 48, 220),
        shape: prevAvatar.shape ?? cur.shape,
      })
    } else {
      onAvatarChangeRef.current?.({
        ...prevAvatar,
        width: clamp(cur.width, 48, 220),
        shape: prevAvatar.shape ?? cur.shape,
      })
    }
  }

  const scaledWidth = Math.round(A4_WIDTH_PX * effectiveZoom)
  const overTarget = Boolean(targetPages && !metrics.fits)
  const avatarCustomized = Boolean(
    opts.avatar?.floating || opts.avatar?.width !== undefined || opts.avatar?.shape !== undefined,
  )

  return (
    <div
      ref={containerRef}
      className="h-full overflow-auto canvas-stage px-4 sm:px-6 py-5"
      onPointerDown={() => {
        if (selectedKey) setSelectedKey(null)
      }}
    >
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

      {/* 零阴影锐利 1.5px 边框 A4 画板 + 1:1 屏幕像素等比直操叠层（缩放 45% 时操作栏与拖拽手柄依然清晰易点） */}
      <div className="mx-auto relative" style={{ width: scaledWidth }}>
        <div
          className={`re-render relative border-[1.5px] bg-white ${
            overTarget ? 'border-[var(--status-danger-solid)]' : 'border-[var(--brand-ring)]'
          }`}
          style={{ width: A4_WIDTH_PX, minHeight: A4_HEIGHT_PX, zoom: effectiveZoom }}
        >
          <div
            ref={host}
            data-resume-preview
            className={cssReady ? 'opacity-100 transition-opacity duration-100' : 'opacity-0 pointer-events-none'}
          />

          {/* 冷加载样式骨架遮罩（确保绝不闪现原始无 CSS 黑白文本） */}
          {!cssReady && (
            <div
              role="status"
              aria-busy="true"
              aria-label="正在加载模板样式"
              className="absolute inset-0 bg-white p-10 space-y-6 pointer-events-none"
            >
              <div className="flex items-center justify-between gap-6 pb-5 border-b border-zinc-100">
                <div className="space-y-2.5 flex-1">
                  <Skeleton className="h-7 w-48" />
                  <Skeleton className="h-4 w-80" />
                </div>
                <Skeleton className="h-20 w-20 rounded-full shrink-0" />
              </div>
              <div className="space-y-3">
                <Skeleton className="h-5 w-28" />
                <Skeleton lines={5} />
              </div>
              <div className="space-y-3">
                <Skeleton className="h-5 w-32" />
                <Skeleton lines={6} />
              </div>
              <div className="space-y-3">
                <Skeleton className="h-5 w-28" />
                <Skeleton lines={5} />
              </div>
            </div>
          )}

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

        {/* 交互式 Figma 风格头像 / 图片直操叠层（独立于 zoom 之外，按 effectiveZoom 映射坐标，手柄/提示/工具条始终保持 1:1 清晰可读，绝不污染打印/导出 HTML） */}
        {interactive && cssReady && imageBoxes.length > 0 && (
          <div className="absolute inset-0 pointer-events-none z-20">
            {imageBoxes.map(box => {
              const isSelected = selectedKey === box.key
              const isDraggingThis = box.isAvatar && Boolean(drag)
              const rawLeft = isDraggingThis && drag ? drag.left : box.left
              const rawTop = isDraggingThis && drag ? drag.top : box.top
              const rawWidth = isDraggingThis && drag ? drag.width : box.width
              const rawHeight = isDraggingThis && drag ? drag.height : box.height

              const borderOffset = 1.5 * effectiveZoom
              const left = Math.round(rawLeft * effectiveZoom + borderOffset)
              const top = Math.round(rawTop * effectiveZoom + borderOffset)
              const width = Math.max(18, Math.round(rawWidth * effectiveZoom))
              const height = Math.max(18, Math.round(rawHeight * effectiveZoom))
              const toolbarBelow = top < 42
              const alignCls =
                left < 68
                  ? 'left-0'
                  : scaledWidth - (left + width) < 68
                    ? 'right-0'
                    : 'left-1/2 -translate-x-1/2'

              if (box.isAvatar) {
                return (
                  <div
                    key={box.key}
                    className="group/av absolute pointer-events-none select-none"
                    style={{ left, top, width, height }}
                  >
                    <button
                      type="button"
                      aria-label="简历头像（点击选中，拖拽移动，双击替换照片）"
                      className={`absolute inset-0 w-full h-full bg-transparent p-0 pointer-events-auto touch-none ${
                        isDraggingThis
                          ? 'cursor-grabbing border-2 border-[#0072E5] bg-[#0072E5]/10'
                          : isSelected
                            ? 'cursor-grab border-2 border-[#0072E5]'
                            : 'cursor-grab border-[1.5px] border-transparent hover:border-dashed hover:border-[#0072E5] hover:bg-[#0072E5]/5'
                      }`}
                      onPointerDown={e => startAvatarPointer(e, box, 'move')}
                      onPointerMove={handleAvatarPointerMove}
                      onPointerUp={finishAvatarPointer}
                      onPointerCancel={finishAvatarPointer}
                      onClick={e => {
                        e.stopPropagation()
                        setSelectedKey(box.key)
                      }}
                      onDoubleClick={e => {
                        e.stopPropagation()
                        onRequestReplaceAvatar?.()
                      }}
                    />

                    {/* 悬停轻提示 */}
                    {!isSelected && !isDraggingThis && (
                      <div
                        className={`hidden group-hover/av:flex items-center gap-1 absolute ${alignCls} -bottom-7 whitespace-nowrap px-2 py-0.5 rounded-[4px] bg-[#0072E5] text-white text-[11px] font-medium pointer-events-none`}
                      >
                        <Icon name="move" size={11} />
                        <span>拖拽移动 · 双击替换</span>
                      </div>
                    )}

                    {/* Figma 选中态四角控制点（1:1 清晰大小，右下角支持直接拉角缩放） */}
                    {isSelected && !isDraggingThis && (
                      <>
                        <span className="absolute -top-1 -left-1 w-2 h-2 bg-white border-[1.5px] border-[#0072E5] pointer-events-none" />
                        <span className="absolute -top-1 -right-1 w-2 h-2 bg-white border-[1.5px] border-[#0072E5] pointer-events-none" />
                        <span className="absolute -bottom-1 -left-1 w-2 h-2 bg-white border-[1.5px] border-[#0072E5] pointer-events-none" />
                        <button
                          type="button"
                          aria-label="拖拽缩放头像尺寸"
                          title="拖拽缩放尺寸"
                          className="absolute -bottom-1.5 -right-1.5 w-3 h-3 bg-white border-[1.5px] border-[#0072E5] cursor-nwse-resize pointer-events-auto touch-none"
                          onPointerDown={e => startAvatarPointer(e, box, 'resize')}
                          onPointerMove={handleAvatarPointerMove}
                          onPointerUp={finishAvatarPointer}
                          onPointerCancel={finishAvatarPointer}
                        />
                      </>
                    )}

                    {/* 实时坐标 / 尺寸读数胶囊（拖拽或缩放中显示） */}
                    {isDraggingThis && drag && (
                      <div
                        className={`absolute ${alignCls} -bottom-7 whitespace-nowrap px-2 py-0.5 rounded-[4px] bg-[#0072E5] text-white font-studio-mono text-[11px] pointer-events-none`}
                      >
                        {drag.mode === 'move'
                          ? `X ${drag.left} · Y ${drag.top}`
                          : `W ${drag.width}px × H ${drag.height}px`}
                      </div>
                    )}

                    {/* 选中态悬浮操作条（替换 / 重置位置 / 隐藏） */}
                    {isSelected && !isDraggingThis && (
                      <div
                        className={`absolute ${alignCls} flex items-center gap-0.5 p-1 rounded-[6px] bg-white border border-zinc-300 text-zinc-900 whitespace-nowrap pointer-events-auto z-30 ${
                          toolbarBelow ? 'top-full mt-2' : 'bottom-full mb-2'
                        }`}
                        onPointerDown={e => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          className="inline-flex items-center gap-1 h-6 px-2 rounded-[4px] text-[11.5px] font-medium hover:bg-blue-50 hover:text-[#0072E5] cursor-pointer"
                          onClick={e => {
                            e.stopPropagation()
                            onRequestReplaceAvatar?.()
                          }}
                        >
                          <Icon name="upload" size={12} />
                          <span>替换</span>
                        </button>
                        {avatarCustomized && (
                          <button
                            type="button"
                            className="inline-flex items-center gap-1 h-6 px-2 rounded-[4px] text-[11.5px] font-medium hover:bg-zinc-100 cursor-pointer"
                            onClick={e => {
                              e.stopPropagation()
                              onAvatarChange?.(undefined)
                            }}
                          >
                            <Icon name="refresh" size={12} />
                            <span>重置</span>
                          </button>
                        )}
                        <button
                          type="button"
                          className="inline-flex items-center gap-1 h-6 px-2 rounded-[4px] text-[11.5px] font-medium text-red-600 hover:bg-red-50 cursor-pointer"
                          onClick={e => {
                            e.stopPropagation()
                            setSelectedKey(null)
                            onAvatarChange?.({ ...opts.avatar, hidden: true })
                          }}
                        >
                          <Icon name="eye-off" size={12} />
                          <span>隐藏</span>
                        </button>
                      </div>
                    )}
                  </div>
                )
              }

              // 非头像正文图片（如校徽、作品插图）：点击替换或删除
              return (
                <div
                  key={box.key}
                  className="group/img absolute pointer-events-none select-none"
                  style={{ left, top, width, height }}
                >
                  <button
                    type="button"
                    aria-label={`正文图片 ${box.alt || '插图'}（点击替换或删除）`}
                    className={`absolute inset-0 w-full h-full bg-transparent p-0 pointer-events-auto cursor-pointer ${
                      isSelected
                        ? 'border-2 border-[#0072E5]'
                        : 'border-[1.5px] border-transparent hover:border-dashed hover:border-[#0072E5] hover:bg-[#0072E5]/5'
                    }`}
                    onPointerDown={e => {
                      e.stopPropagation()
                      setSelectedKey(box.key)
                    }}
                    onClick={e => {
                      e.stopPropagation()
                      setSelectedKey(box.key)
                    }}
                    onDoubleClick={e => {
                      e.stopPropagation()
                      onRequestReplaceInlineImage?.({
                        alt: box.alt,
                        src: box.src,
                        occurrence: box.occurrence,
                      })
                    }}
                  />

                  {!isSelected && (
                    <div
                      className={`hidden group-hover/img:flex items-center gap-1 absolute ${alignCls} -bottom-7 whitespace-nowrap px-2 py-0.5 rounded-[4px] bg-[#0072E5] text-white text-[11px] font-medium pointer-events-none`}
                    >
                      <Icon name="image" size={11} />
                      <span>点击替换或删除</span>
                    </div>
                  )}

                  {isSelected && (
                    <div
                      className={`absolute ${alignCls} flex items-center gap-0.5 p-1 rounded-[6px] bg-white border border-zinc-300 text-zinc-900 whitespace-nowrap pointer-events-auto z-30 ${
                        toolbarBelow ? 'top-full mt-2' : 'bottom-full mb-2'
                      }`}
                      onPointerDown={e => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        className="inline-flex items-center gap-1 h-6 px-2 rounded-[4px] text-[11.5px] font-medium hover:bg-blue-50 hover:text-[#0072E5] cursor-pointer"
                        onClick={e => {
                          e.stopPropagation()
                          onRequestReplaceInlineImage?.({
                            alt: box.alt,
                            src: box.src,
                            occurrence: box.occurrence,
                          })
                        }}
                      >
                        <Icon name="upload" size={12} />
                        <span>替换图片</span>
                      </button>
                      <button
                        type="button"
                        className="inline-flex items-center gap-1 h-6 px-2 rounded-[4px] text-[11.5px] font-medium text-red-600 hover:bg-red-50 cursor-pointer"
                        onClick={e => {
                          e.stopPropagation()
                          setSelectedKey(null)
                          onRemoveInlineImage?.({
                            alt: box.alt,
                            src: box.src,
                            occurrence: box.occurrence,
                          })
                        }}
                      >
                        <Icon name="trash" size={12} />
                        <span>删除</span>
                      </button>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
})

export default PreviewPane
