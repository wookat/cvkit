// 预览与画布直改窗格：Figma 点阵画布舞台 + 零闪烁内联样式 + Ctrl/双指滚轮实时缩放 + 所改即所得文字/头像/图片直操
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
import { formatRatioSummary, resolveColumnAligns, resolveColumnWidths } from '../../../../shared/columnRatios'
import { convertResumeDOM } from '../../../../shared/mth/render'
import { Icon, Skeleton } from '../../design-system'
import {
  applyCanvasLineEdit,
  applyInlineFormatInElement,
  deleteCanvasEmptyLine,
  insertCanvasLineAfter,
  serializeEditableDomToMd,
  stripCanvasEditorAttrs,
  type InlineFormatKind,
} from './canvasEdit'
import {
  addFlexColumnAfter,
  addTableColumnAfter,
  addTableRowAfter,
  inspectFlexContext,
  inspectTableContext,
  removeFlexColumn,
  removeTableColumn,
  removeTableRow,
  setFlexBlockDistribution,
  setFlexColumnStyle,
  setTableColumnAlign,
  type ColumnAlign,
  type FlexColContext,
  type TableContext,
} from './canvasLayoutEdit'
import { ColumnDistributionPanel } from './ColumnDistributionPopover'
import { getCachedSkinBundle, loadSkinBundle } from './cssCache'
import { INSERT_SNIPPETS, insertSnippetIntoMd, type InsertSnippet } from './insertSnippets'
import { serializePaperOpts } from './paperOpts'
import {
  applyAvatarToPaper,
  applyPaperStyle,
  buildPaperExtraCss,
  ELEMENT_STYLE_SPECS,
  PAPER_DIMENSIONS,
  PAPER_RESET,
  resolvePaperSize,
  type AvatarConfig,
  type AvatarShape,
  type ElementStyleKey,
  type InspectedElementInfo,
  type PaperOptions,
  type TemplateSeed,
} from './renderContract'

export const A4_HEIGHT_PX = 1123
export const A4_WIDTH_PX = 794
export const MIN_CANVAS_ZOOM = 0.3
export const MAX_CANVAS_ZOOM = 2.0

const CANVAS_EDIT_HINT_CSS = `
.markdown-transform-html{user-select:none;-webkit-user-select:none}
[data-md-line]{cursor:text;border-radius:3px;transition:outline-color .1s ease,background-color .1s ease}
[data-md-line]:hover{outline:1.5px dashed rgba(0,114,229,0.45);outline-offset:2px;background:rgba(0,114,229,0.03)}
[data-md-line][data-cv-editing="1"]{user-select:text;-webkit-user-select:text;outline:2px solid #0072E5;outline-offset:3px;background:rgba(0,114,229,0.055);cursor:text}
hr[data-md-line]{cursor:pointer;position:relative;padding:4px 0;background-clip:content-box}
hr[data-md-line]:hover,hr[data-md-line][data-cv-editing="1"]{outline:2px solid #0072E5;outline-offset:1px}
.flex-layout:has([data-cv-editing="1"]){outline:1.5px dashed rgba(123,44,191,0.5);outline-offset:4px;border-radius:4px}
table:has([data-cv-editing="1"]){outline:1.5px dashed rgba(0,114,229,0.5);outline-offset:3px}
`

const LIVE_PULSE_CSS = `
@keyframes cvLiveFlash{
  0%{background:rgba(0,114,229,0.24);outline:2px solid #0072E5;outline-offset:2px}
  65%{background:rgba(0,114,229,0.12);outline:2px solid rgba(0,114,229,0.65);outline-offset:2px}
  100%{background:transparent;outline:2px solid transparent;outline-offset:2px}
}
[data-cv-live-pulse="1"]{animation:cvLiveFlash 2.2s ease-out forwards;border-radius:3px}
`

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

interface HoveredModuleBox {
  idx: number
  total: number
  mdLine: number | null
  title: string
  left: number
  top: number
  width: number
  height: number
}

interface ActiveTextEdit {
  line: number
  col?: number
  isHr?: boolean
  left: number
  top: number
  width: number
  height: number
  flexCtx: FlexColContext | null
  tableCtx: TableContext | null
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
  activeLine: () => number | null
  focusLine: (line: number, col?: number) => void
  inspectElements: () => Partial<Record<ElementStyleKey, InspectedElementInfo>>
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
    highlightLines?: number[]
    highlightKey?: number
    onMetrics?: (m: PageMetrics) => void
    onZoomChange?: (zoom: number) => void
    onUserZoomChange?: (zoom: number | 'auto') => void
    onCanvasMdChange?: (nextMd: string, forceSnapshot?: boolean) => void
    onAvatarChange?: (next: AvatarConfig | undefined) => void
    onAvatarBoxChange?: (box: AvatarMeasuredBox | null) => void
    onRequestReplaceAvatar?: () => void
    onRequestReplaceInlineImage?: (img: InlineImageRef) => void
    onRemoveInlineImage?: (img: InlineImageRef) => void
    onSelectModule?: (info: { moduleIdx: number; mdLine: number | null; title: string }) => void
    onMoveModule?: (moduleIdx: number, delta: -1 | 1) => void
    onDeleteModule?: (moduleIdx: number, title: string) => void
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
    highlightLines,
    highlightKey = 0,
    onMetrics,
    onZoomChange,
    onUserZoomChange,
    onCanvasMdChange,
    onAvatarChange,
    onAvatarBoxChange,
    onRequestReplaceAvatar,
    onRequestReplaceInlineImage,
    onRemoveInlineImage,
    onSelectModule,
    onMoveModule,
    onDeleteModule,
  },
  apiRef,
) {
  const containerRef = useRef<HTMLDivElement>(null)
  const host = useRef<HTMLDivElement>(null)
  const paperRef = useRef<HTMLDivElement | null>(null)
  const extraStyleRef = useRef<HTMLStyleElement | null>(null)
  const shadowRootRef = useRef<ShadowRoot | null>(null)
  const onMetricsRef = useRef(onMetrics)
  const onZoomChangeRef = useRef(onZoomChange)
  const onUserZoomChangeRef = useRef(onUserZoomChange)
  const onCanvasMdChangeRef = useRef(onCanvasMdChange)
  const onAvatarChangeRef = useRef(onAvatarChange)
  const onAvatarBoxChangeRef = useRef(onAvatarBoxChange)
  const onSelectModuleRef = useRef(onSelectModule)
  const onMoveModuleRef = useRef(onMoveModule)
  const onDeleteModuleRef = useRef(onDeleteModule)
  const targetPagesRef = useRef(targetPages)
  const optsRef = useRef(opts)
  const latestMdRef = useRef(md)
  onMetricsRef.current = onMetrics
  onZoomChangeRef.current = onZoomChange
  onUserZoomChangeRef.current = onUserZoomChange
  onCanvasMdChangeRef.current = onCanvasMdChange
  onAvatarChangeRef.current = onAvatarChange
  onAvatarBoxChangeRef.current = onAvatarBoxChange
  onSelectModuleRef.current = onSelectModule
  onMoveModuleRef.current = onMoveModule
  onDeleteModuleRef.current = onDeleteModule
  targetPagesRef.current = targetPages
  optsRef.current = opts
  latestMdRef.current = md

  const interactive = Boolean(onAvatarChange || onRequestReplaceAvatar)
  const canEditCanvas = Boolean(onCanvasMdChange)
  const moduleInteractive = Boolean(onSelectModule || onMoveModule || onDeleteModule)
  const needsSourceMap = canEditCanvas || highlightLines !== undefined || moduleInteractive

  const [fitZoom, setFitZoom] = useState(0.75)
  const effectiveZoom = autoFit ? fitZoom : clamp(opts.zoom ?? 1, MIN_CANVAS_ZOOM, MAX_CANVAS_ZOOM)
  const zoomRef = useRef(effectiveZoom)
  zoomRef.current = effectiveZoom

  const deferredMd = useDeferredValue(md)
  const avatarOptsKey = JSON.stringify(opts.avatar ?? null)
  const persistedOptsKey = serializePaperOpts(opts)
  const [err, setErr] = useState('')
  const [cssReady, setCssReady] = useState(() => Boolean(getCachedSkinBundle(skinCss)))
  const [imageBoxes, setImageBoxes] = useState<CanvasImageBox[]>([])
  const [selectedKey, setSelectedKey] = useState<string | null>(null)
  const [drag, setDrag] = useState<ActiveDrag | null>(null)
  const dragRef = useRef<ActiveDrag | null>(null)
  dragRef.current = drag

  // 画布内联文字直改状态
  const activeEditRef = useRef<{ line: number; col?: number; isHr?: boolean; el: HTMLElement } | null>(null)
  const canvasSelfMdsRef = useRef<Set<string>>(new Set())
  const composingRef = useRef(false)
  const pendingFocusRef = useRef<{ line: number; col?: number; selectAll: boolean; keepColDistOpen?: boolean } | null>(
    null,
  )
  const savedRangeRef = useRef<Range | null>(null)
  const toolbarRef = useRef<HTMLDivElement>(null)
  const toolbarPointerActiveRef = useRef(false)
  const linkPopoverOpenRef = useRef(false)
  const [activeTextEdit, setActiveTextEdit] = useState<ActiveTextEdit | null>(null)
  const [linkPopoverOpen, setLinkPopoverOpen] = useState(false)
  const [insertMenuOpen, setInsertMenuOpen] = useState(false)
  const [colDistOpen, setColDistOpen] = useState(false)
  const [hoveredModule, setHoveredModule] = useState<HoveredModuleBox | null>(null)
  const [linkDraft, setLinkDraft] = useState('https://')
  const colDistOpenRef = useRef(false)
  linkPopoverOpenRef.current = linkPopoverOpen
  colDistOpenRef.current = colDistOpen

  const paperSize = resolvePaperSize(opts, seed)
  const paperDim = PAPER_DIMENSIONS[paperSize]
  const paperDimRef = useRef(paperDim)
  paperDimRef.current = paperDim

  const [metrics, setMetrics] = useState<PageMetrics>({
    contentHeightPx: paperDim.heightPx,
    pageCount: 1,
    targetPages,
    overflowPx: 0,
    fits: true,
    sectionHeights: [],
  })

  useEffect(() => {
    onZoomChangeRef.current?.(effectiveZoom)
  }, [effectiveZoom])

  // 容器宽度变化时自动贴合 A4 / US Letter 宽度（移动端 390px 零裁切、桌面分栏完整可见）
  useEffect(() => {
    if (!autoFit) return
    const el = containerRef.current
    if (!el) return
    const calc = () => {
      const avail = el.clientWidth - 40
      if (avail <= 0) return
      const next = Math.min(1, Math.max(0.32, Number((avail / (paperDimRef.current.widthPx + 3)).toFixed(3))))
      setFitZoom(next)
    }
    calc()
    const ro = new ResizeObserver(calc)
    ro.observe(el)
    return () => ro.disconnect()
  }, [autoFit, paperSize])

  // Ctrl/Cmd + 鼠标滚轮 & 触控板双指捏合实时连续缩放 A4 画布（30%–200%）
  useEffect(() => {
    const el = containerRef.current
    if (!el || !onUserZoomChange) return
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return
      e.preventDefault()
      const factor = Math.exp(-e.deltaY * 0.0022)
      const next = clamp(Math.round(zoomRef.current * factor * 100) / 100, MIN_CANVAS_ZOOM, MAX_CANVAS_ZOOM)
      if (Math.abs(next - zoomRef.current) >= 0.01) {
        onUserZoomChangeRef.current?.(next)
      }
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [onUserZoomChange])

  const measureRectInA4 = useCallback((el: HTMLElement) => {
    const paper = paperRef.current
    if (!paper) return null
    const pRect = paper.getBoundingClientRect()
    const eRect = el.getBoundingClientRect()
    const scaleX = pRect.width > 0 ? pRect.width / paperDimRef.current.widthPx : zoomRef.current || 1
    if (scaleX <= 0) return null
    return {
      left: Math.round((eRect.left - pRect.left) / scaleX),
      top: Math.round((eRect.top - pRect.top) / scaleX),
      width: Math.round(eRect.width / scaleX),
      height: Math.round(eRect.height / scaleX),
    }
  }, [])

  const syncActiveEditRect = useCallback(() => {
    const cur = activeEditRef.current
    if (!cur || !paperRef.current?.contains(cur.el)) {
      setActiveTextEdit(null)
      return
    }
    const r = measureRectInA4(cur.el)
    if (!r) return
    const flexCtx = !cur.isHr && cur.col === undefined ? inspectFlexContext(latestMdRef.current, cur.line) : null
    const tableCtx = !cur.isHr && cur.col !== undefined ? inspectTableContext(latestMdRef.current, cur.line, cur.col) : null
    setActiveTextEdit({
      line: cur.line,
      col: cur.col,
      isHr: cur.isHr,
      ...r,
      flexCtx,
      tableCtx,
    })
  }, [measureRectInA4])

  const measureImageBoxes = useCallback(() => {
    const paper = paperRef.current
    if (!paper) {
      setImageBoxes([])
      onAvatarBoxChangeRef.current?.(null)
      return
    }
    const pRect = paper.getBoundingClientRect()
    const scaleX = pRect.width > 0 ? pRect.width / paperDimRef.current.widthPx : zoomRef.current || 1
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
    const pageH = paperDimRef.current.heightPx
    const h = rawH > 0 ? rawH : pageH
    const pageCount = Math.max(1, Math.ceil((h - 4) / pageH))
    const overflowPx = tp ? h - tp * pageH : 0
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
      fits: tp ? h <= tp * pageH + 4 : true,
      sectionHeights,
    }
  }, [])

  const measureAndEmit = useCallback(() => {
    const m = compute()
    setMetrics(m)
    onMetricsRef.current?.(m)
    if (interactive) measureImageBoxes()
    if (activeEditRef.current) syncActiveEditRect()
  }, [compute, interactive, measureImageBoxes, syncActiveEditRect])

  const commitActiveEdit = useCallback((): string => {
    const cur = activeEditRef.current
    if (!cur || cur.isHr) return latestMdRef.current
    const innerMd = serializeEditableDomToMd(cur.el)
    const nextMd = applyCanvasLineEdit(latestMdRef.current, cur.line, innerMd, cur.col)
    if (nextMd !== latestMdRef.current) {
      if (canvasSelfMdsRef.current.size > 24) canvasSelfMdsRef.current.clear()
      canvasSelfMdsRef.current.add(nextMd)
      latestMdRef.current = nextMd
      onCanvasMdChangeRef.current?.(nextMd)
    }
    return nextMd
  }, [])

  const finishTextEdit = useCallback(
    (rerenderAfter = true) => {
      const cur = activeEditRef.current
      if (!cur) return
      const nextMd = commitActiveEdit()
      // 先清空 activeEditRef 再移除 contenteditable，防止浏览器同步触发 focusout 重入
      activeEditRef.current = null
      cur.el.removeAttribute('contenteditable')
      cur.el.removeAttribute('data-cv-editing')
      cur.el.removeAttribute('spellcheck')
      setActiveTextEdit(null)
      setLinkPopoverOpen(false)
      setInsertMenuOpen(false)
      setColDistOpen(false)
      savedRangeRef.current = null
      if (rerenderAfter) {
        canvasSelfMdsRef.current.clear()
        if (nextMd === latestMdRef.current && paperRef.current) {
          paperRef.current.innerHTML = convertResumeDOM(
            nextMd,
            document,
            canEditCanvas ? { sourceMap: true } : undefined,
          ).innerHTML
          applyPaperStyle(paperRef.current, seed, optsRef.current)
          applyAvatarToPaper(paperRef.current, seed, optsRef.current, photo || '')
          requestAnimationFrame(measureAndEmit)
        }
      }
    },
    [canEditCanvas, commitActiveEdit, measureAndEmit, photo, seed],
  )

  const activateTextEdit = useCallback(
    (el: HTMLElement, selectMode: 'keep' | 'all' | 'end' = 'keep') => {
      if (!canEditCanvas) return
      const rawLine = el.getAttribute('data-md-line')
      if (rawLine === null) return
      const line = Number(rawLine)
      if (!Number.isInteger(line) || line < 0) return
      const rawCol = el.getAttribute('data-md-col')
      const col = rawCol !== null ? Number(rawCol) : undefined
      const isHr = el.tagName.toUpperCase() === 'HR'

      if (activeEditRef.current && activeEditRef.current.el === el) {
        syncActiveEditRect()
        return
      }
      if (activeEditRef.current) {
        finishTextEdit(false)
      }

      setSelectedKey(null)
      setLinkPopoverOpen(false)
      setInsertMenuOpen(false)
      setColDistOpen(false)
      setHoveredModule(null)
      el.setAttribute('data-cv-editing', '1')
      activeEditRef.current = { line, col, isHr, el }

      if (!isHr) {
        el.setAttribute('contenteditable', 'true')
        el.setAttribute('spellcheck', 'false')
        el.focus()
        if (selectMode !== 'keep') {
          const range = document.createRange()
          range.selectNodeContents(el)
          if (selectMode === 'end') range.collapse(false)
          const sr = shadowRootRef.current as (ShadowRoot & { getSelection?: () => Selection | null }) | null
          const sel = sr?.getSelection?.() ?? window.getSelection()
          if (sel) {
            sel.removeAllRanges()
            sel.addRange(range)
          }
        }
      }
      syncActiveEditRect()
    },
    [canEditCanvas, finishTextEdit, syncActiveEditRect],
  )

  const applyStructuralMdUpdate = useCallback(
    (
      nextMd: string,
      nextFocus?: { line: number; col?: number; selectAll: boolean; keepColDistOpen?: boolean } | null,
    ) => {
      const cur = activeEditRef.current
      activeEditRef.current = null
      toolbarPointerActiveRef.current = false
      if (cur) {
        cur.el.removeAttribute('contenteditable')
        cur.el.removeAttribute('data-cv-editing')
        cur.el.removeAttribute('spellcheck')
      }
      setActiveTextEdit(null)
      setLinkPopoverOpen(false)
      setInsertMenuOpen(false)
      if (!nextFocus?.keepColDistOpen) setColDistOpen(false)
      canvasSelfMdsRef.current.clear()
      pendingFocusRef.current = nextFocus ?? null
      latestMdRef.current = nextMd
      onCanvasMdChangeRef.current?.(nextMd, true)
    },
    [],
  )

  const handleInsertLineFromCanvas = useCallback(() => {
    const cur = activeEditRef.current
    if (!cur) return
    const committed = commitActiveEdit()
    const { md: nextMd, nextLineIdx } = insertCanvasLineAfter(committed, cur.line, '')
    if (nextMd === committed) return
    applyStructuralMdUpdate(nextMd, { line: nextLineIdx, selectAll: true })
  }, [applyStructuralMdUpdate, commitActiveEdit])

  const handleDeleteLineFromCanvas = useCallback(() => {
    const cur = activeEditRef.current
    if (!cur) return
    const { md: nextMd, focusLineIdx } = deleteCanvasEmptyLine(latestMdRef.current, cur.line)
    if (nextMd === latestMdRef.current) return
    applyStructuralMdUpdate(nextMd, focusLineIdx !== null ? { line: focusLineIdx, selectAll: false } : null)
  }, [applyStructuralMdUpdate])

  const handleFlexDistribution = useCallback(
    (widths: number[], aligns: ColumnAlign[]) => {
      const cur = activeEditRef.current
      if (!cur) return
      const committed = commitActiveEdit()
      const nextMd = setFlexBlockDistribution(committed, cur.line, widths, aligns)
      applyStructuralMdUpdate(nextMd, { line: cur.line, selectAll: false, keepColDistOpen: true })
    },
    [applyStructuralMdUpdate, commitActiveEdit],
  )

  const handleFlexAlign = useCallback(
    (align: ColumnAlign) => {
      const cur = activeEditRef.current
      if (!cur) return
      const committed = commitActiveEdit()
      const nextMd = setFlexColumnStyle(committed, cur.line, { align })
      applyStructuralMdUpdate(nextMd, { line: cur.line, selectAll: false })
    },
    [applyStructuralMdUpdate, commitActiveEdit],
  )

  const handleAddFlexCol = useCallback(() => {
    const cur = activeEditRef.current
    if (!cur) return
    const committed = commitActiveEdit()
    const res = addFlexColumnAfter(committed, cur.line, '职位 / 新列')
    applyStructuralMdUpdate(res.md, { line: res.focusLineIdx, selectAll: true })
  }, [applyStructuralMdUpdate, commitActiveEdit])

  const handleRemoveFlexCol = useCallback(() => {
    const cur = activeEditRef.current
    if (!cur) return
    const committed = commitActiveEdit()
    const res = removeFlexColumn(committed, cur.line)
    applyStructuralMdUpdate(
      res.md,
      res.focusLineIdx !== null ? { line: res.focusLineIdx, selectAll: false } : null,
    )
  }, [applyStructuralMdUpdate, commitActiveEdit])

  const handleTableAlign = useCallback(
    (align: ColumnAlign) => {
      const cur = activeEditRef.current
      if (!cur || cur.col === undefined) return
      const committed = commitActiveEdit()
      const nextMd = setTableColumnAlign(committed, cur.line, cur.col, align)
      applyStructuralMdUpdate(nextMd, { line: cur.line, col: cur.col, selectAll: false })
    },
    [applyStructuralMdUpdate, commitActiveEdit],
  )

  const handleAddTableCol = useCallback(() => {
    const cur = activeEditRef.current
    if (!cur || cur.col === undefined) return
    const committed = commitActiveEdit()
    const res = addTableColumnAfter(committed, cur.line, cur.col)
    applyStructuralMdUpdate(res.md, { line: res.focusLineIdx, col: res.focusColIdx, selectAll: true })
  }, [applyStructuralMdUpdate, commitActiveEdit])

  const handleRemoveTableCol = useCallback(() => {
    const cur = activeEditRef.current
    if (!cur || cur.col === undefined) return
    const committed = commitActiveEdit()
    const res = removeTableColumn(committed, cur.line, cur.col)
    applyStructuralMdUpdate(res.md, { line: res.focusLineIdx, col: res.focusColIdx, selectAll: false })
  }, [applyStructuralMdUpdate, commitActiveEdit])

  const handleAddTableRow = useCallback(() => {
    const cur = activeEditRef.current
    if (!cur) return
    const committed = commitActiveEdit()
    const res = addTableRowAfter(committed, cur.line)
    applyStructuralMdUpdate(res.md, { line: res.focusLineIdx, col: res.focusColIdx, selectAll: true })
  }, [applyStructuralMdUpdate, commitActiveEdit])

  const handleRemoveTableRow = useCallback(() => {
    const cur = activeEditRef.current
    if (!cur) return
    const committed = commitActiveEdit()
    const res = removeTableRow(committed, cur.line)
    applyStructuralMdUpdate(
      res.md,
      res.focusLineIdx !== null ? { line: res.focusLineIdx, col: 0, selectAll: false } : null,
    )
  }, [applyStructuralMdUpdate, commitActiveEdit])

  const handleInsertSnippetAtActive = useCallback(
    (snippet: InsertSnippet) => {
      const cur = activeEditRef.current
      const committed = cur ? commitActiveEdit() : latestMdRef.current
      const res = insertSnippetIntoMd(committed, snippet, cur?.line)
      applyStructuralMdUpdate(res.md, {
        line: res.focusLineIdx,
        col: snippet.id.startsWith('table-') ? 0 : undefined,
        selectAll: true,
      })
    },
    [applyStructuralMdUpdate, commitActiveEdit],
  )

  const applyFormatToActive = useCallback(
    (kind: InlineFormatKind, href?: string) => {
      const cur = activeEditRef.current
      const root = shadowRootRef.current
      if (!cur || !root) return
      const ok = applyInlineFormatInElement(root, cur.el, kind, href)
      if (ok) {
        commitActiveEdit()
        requestAnimationFrame(measureAndEmit)
      }
    },
    [commitActiveEdit, measureAndEmit],
  )

  useImperativeHandle(
    apiRef,
    () => ({
      paperHTML: () => (paperRef.current ? stripCanvasEditorAttrs(paperRef.current) : ''),
      measure: compute,
      activeLine: () => activeEditRef.current?.line ?? null,
      focusLine: (line: number, col?: number) => {
        pendingFocusRef.current = { line, col, selectAll: true }
        const paper = paperRef.current
        if (!paper) return
        requestAnimationFrame(() => {
          const sel =
            col !== undefined ? `[data-md-line="${line}"][data-md-col="${col}"]` : `[data-md-line="${line}"]`
          const el = paper.querySelector(sel) as HTMLElement | null
          if (el) {
            pendingFocusRef.current = null
            el.scrollIntoView({ block: 'nearest' })
            activateTextEdit(el, 'all')
          }
        })
      },
      inspectElements: () => {
        const paper = paperRef.current
        const out: Partial<Record<ElementStyleKey, InspectedElementInfo>> = {}
        if (!paper) return out
        for (const spec of ELEMENT_STYLE_SPECS) {
          const el = paper.querySelector(spec.selector) as HTMLElement | null
          if (!el) {
            out[spec.key] = { present: false, mt: 0, mb: 0, fs: 14 }
            continue
          }
          let mt = 0
          let mb = 0
          let fs = 14
          try {
            const cs = window.getComputedStyle(el)
            mt = Math.round(Number.parseFloat(cs.marginTop) || 0)
            mb = Math.round(Number.parseFloat(cs.marginBottom) || 0)
            fs = Number((Number.parseFloat(cs.fontSize) || 14).toFixed(1))
          } catch {
            // fallback in non-browser tests
          }
          out[spec.key] = { present: true, mt, mb, fs }
        }
        return out
      },
    }),
    [activateTextEdit, compute],
  )

  // 零闪烁 Shadow DOM 初始化 + 可选画布直改事件代理
  useEffect(() => {
    if (!host.current) return
    let cancelled = false
    const root = host.current.shadowRoot || host.current.attachShadow({ mode: 'open' })
    shadowRootRef.current = root
    root.replaceChildren()

    const reset = document.createElement('style')
    reset.textContent = PAPER_RESET
    root.appendChild(reset)

    const bundleStyle = document.createElement('style')
    bundleStyle.setAttribute('data-cv-bundle', '1')
    root.appendChild(bundleStyle)

    const extraStyle = document.createElement('style')
    extraStyle.setAttribute('data-cv-paper-extra', '1')
    extraStyle.textContent = buildPaperExtraCss(optsRef.current)
    root.appendChild(extraStyle)
    extraStyleRef.current = extraStyle

    if (canEditCanvas) {
      const editHintStyle = document.createElement('style')
      editHintStyle.setAttribute('data-cv-edit-hint', '1')
      editHintStyle.textContent = CANVAS_EDIT_HINT_CSS
      root.appendChild(editHintStyle)
    }

    const livePulseStyle = document.createElement('style')
    livePulseStyle.setAttribute('data-cv-live-pulse-style', '1')
    livePulseStyle.textContent = LIVE_PULSE_CSS
    root.appendChild(livePulseStyle)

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
          const hrefs = ['/common.css', skinCss]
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

    // 画布文字所改即所得交互代理（仅编辑态启用）
    const onPaperClick = (e: MouseEvent) => {
      if (!canEditCanvas) return
      const rawTarget = e.target as HTMLElement | null
      if (!rawTarget) return
      if (rawTarget.closest('a')) e.preventDefault()
      const editable = rawTarget.closest('[data-md-line]') as HTMLElement | null
      if (!editable || editable.querySelector('img[data-cv-avatar="1"]')) return
      e.stopPropagation()
      activateTextEdit(editable, 'keep')
    }

    const onPaperInput = () => {
      if (!activeEditRef.current || composingRef.current) return
      commitActiveEdit()
      requestAnimationFrame(measureAndEmit)
    }

    const onCompositionStart = () => {
      composingRef.current = true
    }

    const onCompositionEnd = () => {
      composingRef.current = false
      if (!activeEditRef.current) return
      commitActiveEdit()
      requestAnimationFrame(measureAndEmit)
    }

    const onPaperKeyDown = (e: KeyboardEvent) => {
      const cur = activeEditRef.current
      if (!cur) return
      if (e.isComposing || composingRef.current) return

      if (e.key === 'Escape') {
        e.preventDefault()
        finishTextEdit(true)
        return
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
        e.preventDefault()
        applyFormatToActive('strong')
        return
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'i') {
        e.preventDefault()
        applyFormatToActive('i')
        return
      }
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault()
        if (cur.col !== undefined) {
          finishTextEdit(true)
        } else {
          handleInsertLineFromCanvas()
        }
        return
      }
      if (e.key === 'Backspace' && cur.col === undefined) {
        const currentMd = serializeEditableDomToMd(cur.el).trim()
        if (!currentMd) {
          e.preventDefault()
          handleDeleteLineFromCanvas()
        }
      }
    }

    const onPaperFocusOut = (e: FocusEvent) => {
      if (!activeEditRef.current) return
      if (linkPopoverOpenRef.current || colDistOpenRef.current || toolbarPointerActiveRef.current) return
      const related = e.relatedTarget as Node | null
      if (related && (paper.contains(related) || toolbarRef.current?.contains(related))) return
      finishTextEdit(true)
    }

    const onPaperMouseMove = (e: MouseEvent) => {
      if (!moduleInteractive || dragRef.current || activeEditRef.current) return
      const rawTarget = e.target as HTMLElement | null
      const modEl = rawTarget?.closest('.resume-module') as HTMLElement | null
      if (!modEl) {
        setHoveredModule(prev => (prev ? null : prev))
        return
      }
      const rawIdx = modEl.getAttribute('data-module-idx')
      const idx = rawIdx !== null ? Number(rawIdx) : -1
      if (!Number.isInteger(idx) || idx < 0) return
      const rect = measureRectInA4(modEl)
      if (!rect) return
      const total = paper.querySelectorAll('.resume-module').length
      const rawLine = modEl.getAttribute('data-module-line')
      const mdLine = rawLine !== null && Number.isInteger(Number(rawLine)) ? Number(rawLine) : null
      const title =
        modEl.getAttribute('data-module-title') ||
        (modEl.querySelector('h2')?.textContent || `模块 ${idx + 1}`).trim().slice(0, 48)
      setHoveredModule(prev =>
        prev &&
        prev.idx === idx &&
        prev.total === total &&
        prev.left === rect.left &&
        prev.top === rect.top &&
        prev.width === rect.width &&
        prev.height === rect.height
          ? prev
          : { idx, total, mdLine, title, ...rect },
      )
    }

    const onModuleSyncClick = (e: MouseEvent) => {
      if (canEditCanvas || !onSelectModuleRef.current) return
      const rawTarget = e.target as HTMLElement | null
      if (!rawTarget || rawTarget.closest('a') || rawTarget.closest('img[data-cv-avatar="1"]')) return
      const modEl = rawTarget.closest('.resume-module') as HTMLElement | null
      if (!modEl) return
      const rawIdx = modEl.getAttribute('data-module-idx')
      const idx = rawIdx !== null ? Number(rawIdx) : -1
      if (!Number.isInteger(idx) || idx < 0) return
      const rawLine = modEl.getAttribute('data-module-line')
      const mdLine = rawLine !== null && Number.isInteger(Number(rawLine)) ? Number(rawLine) : null
      const title =
        modEl.getAttribute('data-module-title') ||
        (modEl.querySelector('h2')?.textContent || `模块 ${idx + 1}`).trim().slice(0, 48)
      onSelectModuleRef.current({ moduleIdx: idx, mdLine, title })
    }

    if (canEditCanvas) {
      paper.addEventListener('click', onPaperClick)
      paper.addEventListener('input', onPaperInput)
      paper.addEventListener('compositionstart', onCompositionStart)
      paper.addEventListener('compositionend', onCompositionEnd)
      paper.addEventListener('keydown', onPaperKeyDown)
      paper.addEventListener('focusout', onPaperFocusOut)
    }
    if (moduleInteractive) {
      paper.addEventListener('mousemove', onPaperMouseMove)
      if (!canEditCanvas) paper.addEventListener('click', onModuleSyncClick)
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
      if (canEditCanvas) {
        paper.removeEventListener('click', onPaperClick)
        paper.removeEventListener('input', onPaperInput)
        paper.removeEventListener('compositionstart', onCompositionStart)
        paper.removeEventListener('compositionend', onCompositionEnd)
        paper.removeEventListener('keydown', onPaperKeyDown)
        paper.removeEventListener('focusout', onPaperFocusOut)
      }
      if (moduleInteractive) {
        paper.removeEventListener('mousemove', onPaperMouseMove)
        if (!canEditCanvas) paper.removeEventListener('click', onModuleSyncClick)
      }
      activeEditRef.current = null
      paperRef.current = null
      extraStyleRef.current = null
      shadowRootRef.current = null
    }
  }, [
    skinCss,
    canEditCanvas,
    moduleInteractive,
    measureAndEmit,
    measureRectInA4,
    activateTextEdit,
    commitActiveEdit,
    finishTextEdit,
    applyFormatToActive,
    handleInsertLineFromCanvas,
    handleDeleteLineFromCanvas,
  ])

  // 渲染 Markdown + 统一头像/图片契约（正在画布原位输入时跳过全量 innerHTML 覆盖，保持光标与中文输入法丝滑不跳动）
  useEffect(() => {
    const paper = paperRef.current
    if (!paper) return
    if (
      activeEditRef.current &&
      paper.contains(activeEditRef.current.el) &&
      canvasSelfMdsRef.current.has(deferredMd)
    ) {
      const id = requestAnimationFrame(measureAndEmit)
      return () => cancelAnimationFrame(id)
    }

    canvasSelfMdsRef.current.clear()
    activeEditRef.current = null
    setActiveTextEdit(null)
    const imgCleanups: Array<() => void> = []
    try {
      paper.innerHTML = convertResumeDOM(
        deferredMd,
        document,
        needsSourceMap ? { sourceMap: true } : undefined,
      ).innerHTML
      applyPaperStyle(paper, seed, optsRef.current)
      applyAvatarToPaper(paper, seed, optsRef.current, photo || '')
      setErr('')

      for (const img of Array.from(paper.querySelectorAll('img'))) {
        if (!img.complete) {
          const onLoad = () => requestAnimationFrame(measureAndEmit)
          img.addEventListener('load', onLoad, { once: true })
          imgCleanups.push(() => img.removeEventListener('load', onLoad))
        }
      }

      if (pendingFocusRef.current && canEditCanvas) {
        const pending = pendingFocusRef.current
        pendingFocusRef.current = null
        requestAnimationFrame(() => {
          const sel =
            pending.col !== undefined
              ? `[data-md-line="${pending.line}"][data-md-col="${pending.col}"]`
              : `[data-md-line="${pending.line}"]`
          const targetEl = paper.querySelector(sel) as HTMLElement | null
          if (targetEl) {
            targetEl.scrollIntoView({ block: 'nearest' })
            activateTextEdit(targetEl, pending.selectAll ? 'all' : 'end')
            if (pending.keepColDistOpen) setColDistOpen(true)
          }
        })
      }

      const id = requestAnimationFrame(measureAndEmit)
      return () => {
        cancelAnimationFrame(id)
        for (const fn of imgCleanups) fn()
      }
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e))
    }
  }, [
    deferredMd,
    seed,
    photo,
    skinCss,
    avatarOptsKey,
    opts.atsBlind,
    canEditCanvas,
    needsSourceMap,
    measureAndEmit,
    activateTextEdit,
  ])

  useEffect(() => {
    const paper = paperRef.current
    if (!paper) return
    applyPaperStyle(paper, seed, opts)
    if (extraStyleRef.current) {
      extraStyleRef.current.textContent = buildPaperExtraCss(opts)
    }
    const id = requestAnimationFrame(measureAndEmit)
    return () => cancelAnimationFrame(id)
  }, [persistedOptsKey, paperSize, seed, skinCss, measureAndEmit])

  useEffect(() => {
    const id = requestAnimationFrame(measureAndEmit)
    return () => cancelAnimationFrame(id)
  }, [targetPages, cssReady, effectiveZoom, measureAndEmit])

  // Agent 实时修改行电光蓝高亮脉冲与自动平滑滚动定位
  useEffect(() => {
    const paper = paperRef.current
    if (!paper || !highlightKey || !highlightLines?.length) return
    const prev = paper.querySelectorAll('[data-cv-live-pulse="1"]')
    for (const el of prev) el.removeAttribute('data-cv-live-pulse')

    const targets: HTMLElement[] = []
    for (const ln of highlightLines) {
      const matched = paper.querySelectorAll(`[data-md-line="${ln}"]`)
      for (const el of matched) {
        const hm = el as HTMLElement
        hm.setAttribute('data-cv-live-pulse', '1')
        targets.push(hm)
      }
    }
    if (targets.length > 0 && typeof targets[0].scrollIntoView === 'function') {
      targets[0].scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    }
    const timer = setTimeout(() => {
      for (const hm of targets) hm.removeAttribute('data-cv-live-pulse')
    }, 2300)
    return () => clearTimeout(timer)
  }, [highlightKey, highlightLines, deferredMd])

  useEffect(() => {
    if (!selectedKey) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedKey(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [selectedKey])

  useEffect(() => {
    if (selectedKey && !imageBoxes.some(b => b.key === selectedKey)) {
      setSelectedKey(null)
    }
  }, [imageBoxes, selectedKey])

  const getPaperScaleX = () => {
    const pRect = paperRef.current?.getBoundingClientRect()
    const w = paperDimRef.current.widthPx
    return pRect && pRect.width > 0 ? pRect.width / w : zoomRef.current || 1
  }

  const startAvatarPointer = (
    e: ReactPointerEvent<HTMLElement>,
    box: CanvasImageBox,
    mode: 'move' | 'resize',
  ) => {
    if (!interactive || e.button !== 0) return
    e.preventDefault()
    e.stopPropagation()
    if (activeEditRef.current) finishTextEdit(false)
    setHoveredModule(null)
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
      const dim = paperDimRef.current
      const maxX = Math.max(0, Math.min(750, dim.widthPx - cur.originWidth))
      const maxY = Math.max(
        0,
        Math.min(1080, Math.max(dim.heightPx, metrics.contentHeightPx) - cur.originHeight),
      )
      const left = Math.round(clamp(cur.originLeft + dx, 0, maxX))
      const top = Math.round(clamp(cur.originTop + dy, 0, maxY))
      next = { ...cur, left, top, moved: true }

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

  const stepZoom = (delta: number) => {
    const next = clamp(Math.round((effectiveZoom + delta) * 100) / 100, MIN_CANVAS_ZOOM, MAX_CANVAS_ZOOM)
    onUserZoomChange?.(next)
  }

  const scaledWidth = Math.round(paperDim.widthPx * effectiveZoom)
  const overTarget = Boolean(targetPages && !metrics.fits)
  const avatarCustomized = Boolean(
    opts.avatar?.floating || opts.avatar?.width !== undefined || opts.avatar?.shape !== undefined,
  )

  const openLinkPopover = () => {
    const root = shadowRootRef.current as (ShadowRoot & { getSelection?: () => Selection | null }) | null
    const sel = root?.getSelection?.() ?? window.getSelection()
    if (sel && sel.rangeCount > 0) {
      savedRangeRef.current = sel.getRangeAt(0).cloneRange()
    }
    setLinkDraft('https://')
    setLinkPopoverOpen(true)
  }

  const closeColDistAndRestoreFocus = () => {
    setColDistOpen(false)
    requestAnimationFrame(() => activeEditRef.current?.el.focus())
  }

  const closeLinkPopoverAndRestoreFocus = () => {
    savedRangeRef.current = null
    setLinkPopoverOpen(false)
    requestAnimationFrame(() => activeEditRef.current?.el.focus())
  }

  const commitLinkPopover = () => {
    const cur = activeEditRef.current
    const root = shadowRootRef.current
    if (cur && root && savedRangeRef.current) {
      const sr = root as ShadowRoot & { getSelection?: () => Selection | null }
      const sel = sr.getSelection?.() ?? window.getSelection()
      if (sel) {
        sel.removeAllRanges()
        sel.addRange(savedRangeRef.current)
      }
      applyFormatToActive('link', linkDraft)
      cur.el.focus()
    }
    savedRangeRef.current = null
    setLinkPopoverOpen(false)
  }

  return (
    <div className="relative h-full overflow-hidden">
      <div
        ref={containerRef}
        className="h-full overflow-auto canvas-stage px-4 sm:px-6 py-5 pb-20"
        onPointerDown={() => {
          if (selectedKey) setSelectedKey(null)
          if (activeEditRef.current?.isHr) finishTextEdit(false)
        }}
      >
        {err && (
          <div role="alert" className="text-[var(--status-danger-fg)] text-xs text-center mb-3">
            渲染错误：{err}
          </div>
        )}

        {/* Figma 风格 A4 画板头（画板名 + 所改即所得提示 + 真实 210×297mm 与实时缩放比） */}
        <div
          className="mx-auto mb-1.5 flex items-center justify-between gap-3 px-0.5"
          style={{ width: scaledWidth + 3, maxWidth: '100%' }}
        >
          <div
            className={`flex items-center gap-1.5 text-[11px] font-medium truncate ${
              overTarget ? 'text-[var(--status-danger-fg)]' : 'text-[var(--accent-fg)]'
            }`}
          >
            <Icon name="maximize" size={11.5} />
            <span className="truncate">
              {paperDim.label} 画板 · {templateName || '简历预览'}
              {targetPages
                ? metrics.fits
                  ? ` · ${metrics.pageCount}/${targetPages} 页`
                  : ` · 超出 ${metrics.overflowPx}px`
                : ` · ${metrics.pageCount} 页`}
            </span>
          </div>
          <span className="font-studio-mono text-[10.5px] text-[var(--ink-muted)] shrink-0">
            {canEditCanvas ? (
              <>
                <span>点击文字直改</span>
                <span className="hidden sm:inline"> · Ctrl+滚轮缩放</span>
                <span> · </span>
              </>
            ) : (
              `${paperDim.dimLabel} · `
            )}
            {Math.round(effectiveZoom * 100)}%
          </span>
        </div>

        {/* 零阴影锐利 1.5px 四边统一边框画板 + 1:1 屏幕像素等比直操叠层（外框 1:1 绘边，绝不被内层纸张溢出遮盖右/下边） */}
        <div
          className={`mx-auto relative w-fit border-[1.5px] bg-white ${
            overTarget ? 'border-[var(--status-danger-solid)]' : 'border-[var(--brand-ring)]'
          }`}
          onMouseLeave={() => setHoveredModule(null)}
        >
          <div
            className="re-render relative bg-white overflow-hidden"
            style={{ width: paperDim.widthPx, minHeight: paperDim.heightPx, zoom: effectiveZoom }}
          >
            <div
              ref={host}
              data-resume-preview
              className={
                cssReady ? 'opacity-100 transition-opacity duration-100' : 'opacity-0 pointer-events-none'
              }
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
                {[1, 2, 3, 4].map((pageIdx, idx) => {
                  const y = pageIdx * paperDim.heightPx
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

          {/* 画布文字/多栏/表格原位编辑 1:1 悬浮工具栏（窄屏/分屏自动约束宽度并换行，绝不裁切右侧「删列」按钮） */}
          {canEditCanvas && cssReady && activeTextEdit && (() => {
            const hasContextRow = Boolean(activeTextEdit.flexCtx || activeTextEdit.tableCtx)
            const bubbleEstW = Math.min(hasContextRow ? 420 : 340, Math.max(220, scaledWidth - 8))
            const bubbleEstH = hasContextRow ? 80 : 44
            const rawTopPx = activeTextEdit.top * effectiveZoom
            const showBelow = rawTopPx < bubbleEstH + 14
            return (
              <div
                ref={toolbarRef}
                role="toolbar"
                aria-label="画布文字格式工具栏"
                className="absolute z-30 pointer-events-auto"
                style={{
                  left: clamp(
                    Math.round(activeTextEdit.left * effectiveZoom),
                    4,
                    Math.max(4, scaledWidth - bubbleEstW - 4),
                  ),
                  maxWidth: Math.max(220, scaledWidth - 8),
                  top: showBelow
                    ? Math.round((activeTextEdit.top + activeTextEdit.height) * effectiveZoom + 10)
                    : Math.round(rawTopPx - bubbleEstH - 6),
                }}
                onPointerDown={e => {
                  e.stopPropagation()
                  toolbarPointerActiveRef.current = true
                  setTimeout(() => {
                    toolbarPointerActiveRef.current = false
                  }, 300)
                }}
              >
              <div className="rounded-[6px] bg-white border border-zinc-300 text-zinc-900 overflow-hidden">
                {/* 主行：分割线专属 / 或文字格式 + 增删行 + 一键插入 */}
                {activeTextEdit.isHr ? (
                  <div className="flex items-center gap-1 p-1 whitespace-nowrap">
                    <span className="px-1.5 text-[11px] text-zinc-500">主题分割线</span>
                    <button
                      type="button"
                      onMouseDown={e => e.preventDefault()}
                      onClick={handleDeleteLineFromCanvas}
                      className="inline-flex items-center gap-1 h-6 px-2 rounded-[4px] text-[11px] font-medium text-red-600 hover:bg-red-50 cursor-pointer"
                    >
                      <Icon name="trash" size={11.5} />
                      <span>删除分割线</span>
                    </button>
                    <button
                      type="button"
                      onMouseDown={e => e.preventDefault()}
                      onClick={() => finishTextEdit(true)}
                      className="inline-flex items-center gap-0.5 h-6 px-1.5 rounded-[4px] text-[11px] font-medium text-[#0072E5] hover:bg-blue-50 cursor-pointer"
                    >
                      <Icon name="check" size={11.5} />
                      <span>完成</span>
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-0.5 p-1">
                    <button
                      type="button"
                      title="加粗（选中文字后点击，或 Ctrl+B）"
                      onMouseDown={e => e.preventDefault()}
                      onClick={() => applyFormatToActive('strong')}
                      className="h-6 w-6 rounded-[4px] flex items-center justify-center hover:bg-blue-50 hover:text-[#0072E5] cursor-pointer"
                    >
                      <Icon name="bold" size={12.5} />
                    </button>
                    <button
                      type="button"
                      title="斜体（选中文字后点击，或 Ctrl+I）"
                      onMouseDown={e => e.preventDefault()}
                      onClick={() => applyFormatToActive('i')}
                      className="h-6 w-6 rounded-[4px] flex items-center justify-center hover:bg-blue-50 hover:text-[#0072E5] cursor-pointer"
                    >
                      <Icon name="italic" size={12.5} />
                    </button>
                    <button
                      type="button"
                      title="行内代码标签（选中文字后点击）"
                      onMouseDown={e => e.preventDefault()}
                      onClick={() => applyFormatToActive('code')}
                      className="h-6 w-6 rounded-[4px] flex items-center justify-center hover:bg-blue-50 hover:text-[#0072E5] cursor-pointer"
                    >
                      <Icon name="code" size={12.5} />
                    </button>
                    <button
                      type="button"
                      title="荧光高亮（选中文字后点击）"
                      onMouseDown={e => e.preventDefault()}
                      onClick={() => applyFormatToActive('highlight')}
                      className="h-6 w-6 rounded-[4px] flex items-center justify-center hover:bg-amber-50 hover:text-amber-700 cursor-pointer"
                    >
                      <Icon name="highlighter" size={12.5} />
                    </button>
                    <button
                      type="button"
                      title="添加超链接（选中文字后点击）"
                      onMouseDown={e => e.preventDefault()}
                      onClick={openLinkPopover}
                      className="h-6 w-6 rounded-[4px] flex items-center justify-center hover:bg-blue-50 hover:text-[#0072E5] cursor-pointer"
                    >
                      <Icon name="link" size={12.5} />
                    </button>

                    {activeTextEdit.col === undefined && (
                      <>
                        <span className="h-4 w-px bg-zinc-200 mx-0.5" aria-hidden="true" />
                        <button
                          type="button"
                          title="在下方新增一行（Enter）"
                          onMouseDown={e => e.preventDefault()}
                          onClick={handleInsertLineFromCanvas}
                          className="inline-flex items-center gap-0.5 h-6 px-1.5 rounded-[4px] text-[11px] font-medium hover:bg-blue-50 hover:text-[#0072E5] cursor-pointer"
                        >
                          <Icon name="plus" size={11.5} />
                          <span>增行</span>
                        </button>
                        <button
                          type="button"
                          title="删除本行"
                          onMouseDown={e => e.preventDefault()}
                          onClick={handleDeleteLineFromCanvas}
                          className="h-6 w-6 rounded-[4px] flex items-center justify-center text-red-600 hover:bg-red-50 cursor-pointer"
                        >
                          <Icon name="trash" size={12} />
                        </button>
                      </>
                    )}

                    <span className="h-4 w-px bg-zinc-200 mx-0.5" aria-hidden="true" />
                    <button
                      type="button"
                      title="在当前块下方一键插入实习/项目/多栏行/表格/分割线"
                      onMouseDown={e => e.preventDefault()}
                      onClick={() => setInsertMenuOpen(v => !v)}
                      className={`inline-flex items-center gap-0.5 h-6 px-1.5 rounded-[4px] text-[11px] font-medium cursor-pointer ${
                        insertMenuOpen
                          ? 'bg-blue-50 text-[#0072E5]'
                          : 'hover:bg-blue-50 hover:text-[#0072E5]'
                      }`}
                    >
                      <Icon name="plus" size={11.5} />
                      <span>插入</span>
                      <Icon name="chevron-down" size={11} />
                    </button>

                    <span className="h-4 w-px bg-zinc-200 mx-0.5" aria-hidden="true" />
                    <button
                      type="button"
                      title="完成本行编辑（Esc）"
                      onMouseDown={e => e.preventDefault()}
                      onClick={() => finishTextEdit(true)}
                      className="inline-flex items-center gap-0.5 h-6 px-1.5 rounded-[4px] text-[11px] font-medium text-[#0072E5] hover:bg-blue-50 cursor-pointer"
                    >
                      <Icon name="check" size={11.5} />
                      <span>完成</span>
                    </button>
                  </div>
                )}

                {/* 上下文次行 1：多栏排版直控条（列对齐 + 列宽比例 + 加一列 / 删本列） */}
                {activeTextEdit.flexCtx && (() => {
                  const fc = activeTextEdit.flexCtx
                  const curCol = fc.columns[fc.activeColIdx]
                  return (
                    <div className="flex flex-wrap items-center gap-0.5 px-1.5 py-1 border-t border-zinc-200 bg-zinc-50 text-[11px]">
                      <span className="px-1 font-studio-mono text-[10.5px] text-purple-700 font-semibold">
                        第 {fc.activeColIdx + 1}/{fc.columns.length} 列
                      </span>
                      {(['left', 'center', 'right'] as const).map(al => {
                        const active = curCol?.align === al
                        const iconName =
                          al === 'left' ? 'align-left' : al === 'center' ? 'align-center' : 'align-right'
                        const label = al === 'left' ? '左对齐' : al === 'center' ? '居中对齐' : '右对齐'
                        return (
                          <button
                            key={al}
                            type="button"
                            title={`本列${label}`}
                            aria-label={`本列${label}`}
                            aria-pressed={active}
                            onMouseDown={e => e.preventDefault()}
                            onClick={() => handleFlexAlign(al)}
                            className={`h-6 w-6 rounded-[4px] flex items-center justify-center cursor-pointer ${
                              active
                                ? 'bg-blue-100 text-[#0072E5]'
                                : 'text-zinc-600 hover:bg-zinc-200/70 hover:text-zinc-900'
                            }`}
                          >
                            <Icon name={iconName} size={12} />
                          </button>
                        )
                      })}
                      <span className="h-3.5 w-px bg-zinc-200 mx-0.5" aria-hidden="true" />
                      {fc.columns.length >= 2 && (
                        <button
                          type="button"
                          title="自由调整各列宽度比例与逐列对齐"
                          aria-expanded={colDistOpen}
                          onMouseDown={e => e.preventDefault()}
                          onClick={() => setColDistOpen(v => !v)}
                          className={`inline-flex items-center gap-1 h-5 px-1.5 rounded-[4px] font-studio-mono text-[10px] cursor-pointer ${
                            colDistOpen
                              ? 'bg-blue-100 text-[#0072E5] font-semibold'
                              : 'text-zinc-700 hover:bg-zinc-200/70'
                          }`}
                        >
                          <span>
                            列宽 {formatRatioSummary(resolveColumnWidths(fc.columns.map(c => c.width), fc.columns.length))}
                          </span>
                          <Icon name="chevron-down" size={10} />
                        </button>
                      )}
                      <span className="h-3.5 w-px bg-zinc-200 mx-0.5" aria-hidden="true" />
                      <button
                        type="button"
                        title="在当前列右侧插入新列（自动平衡列宽与对齐）"
                        onMouseDown={e => e.preventDefault()}
                        onClick={handleAddFlexCol}
                        className="inline-flex items-center gap-0.5 h-6 px-1.5 rounded-[4px] font-medium text-[#0072E5] hover:bg-blue-50 cursor-pointer"
                      >
                        <Icon name="plus" size={11} />
                        <span>加一列</span>
                      </button>
                      <button
                        type="button"
                        title="删除当前列"
                        onMouseDown={e => e.preventDefault()}
                        onClick={handleRemoveFlexCol}
                        className="inline-flex items-center gap-0.5 h-6 px-1.5 rounded-[4px] text-red-600 hover:bg-red-50 cursor-pointer"
                      >
                        <span>删列</span>
                      </button>
                    </div>
                  )
                })()}

                {/* 上下文次行 2：GFM 表格直控条（列对齐 + 加减列 + 加减行） */}
                {activeTextEdit.tableCtx && (() => {
                  const tc = activeTextEdit.tableCtx
                  const curAlign = tc.alignments[tc.activeColIdx]
                  return (
                    <div className="flex flex-wrap items-center gap-0.5 px-1.5 py-1 border-t border-zinc-200 bg-zinc-50 text-[11px]">
                      <span className="px-1 font-studio-mono text-[10.5px] text-[#0072E5] font-semibold">
                        表 · 列 {tc.activeColIdx + 1}/{tc.colCount}
                      </span>
                      {(['left', 'center', 'right'] as const).map(al => {
                        const active = curAlign === al
                        const iconName =
                          al === 'left' ? 'align-left' : al === 'center' ? 'align-center' : 'align-right'
                        const label = al === 'left' ? '左对齐' : al === 'center' ? '居中对齐' : '右对齐'
                        return (
                          <button
                            key={al}
                            type="button"
                            title={`整列${label}`}
                            aria-label={`整列${label}`}
                            aria-pressed={active}
                            onMouseDown={e => e.preventDefault()}
                            onClick={() => handleTableAlign(al)}
                            className={`h-6 w-6 rounded-[4px] flex items-center justify-center cursor-pointer ${
                              active
                                ? 'bg-blue-100 text-[#0072E5]'
                                : 'text-zinc-600 hover:bg-zinc-200/70 hover:text-zinc-900'
                            }`}
                          >
                            <Icon name={iconName} size={12} />
                          </button>
                        )
                      })}
                      <span className="h-3.5 w-px bg-zinc-200 mx-0.5" aria-hidden="true" />
                      <button
                        type="button"
                        onMouseDown={e => e.preventDefault()}
                        onClick={handleAddTableCol}
                        className="inline-flex items-center gap-0.5 h-6 px-1.5 rounded-[4px] font-medium text-[#0072E5] hover:bg-blue-50 cursor-pointer"
                      >
                        <Icon name="plus" size={11} />
                        <span>加列</span>
                      </button>
                      {tc.colCount > 1 && (
                        <button
                          type="button"
                          onMouseDown={e => e.preventDefault()}
                          onClick={handleRemoveTableCol}
                          className="h-6 px-1.5 rounded-[4px] text-red-600 hover:bg-red-50 cursor-pointer"
                        >
                          删列
                        </button>
                      )}
                      <span className="h-3.5 w-px bg-zinc-200 mx-0.5" aria-hidden="true" />
                      <button
                        type="button"
                        onMouseDown={e => e.preventDefault()}
                        onClick={handleAddTableRow}
                        className="inline-flex items-center gap-0.5 h-6 px-1.5 rounded-[4px] font-medium text-[#0072E5] hover:bg-blue-50 cursor-pointer"
                      >
                        <Icon name="plus" size={11} />
                        <span>加行</span>
                      </button>
                      {!tc.isHeader && (
                        <button
                          type="button"
                          onMouseDown={e => e.preventDefault()}
                          onClick={handleRemoveTableRow}
                          className="h-6 px-1.5 rounded-[4px] text-red-600 hover:bg-red-50 cursor-pointer"
                        >
                          删行
                        </button>
                      )}
                    </div>
                  )
                })()}
              </div>

              {/* 画布内联一键插入菜单 */}
              {insertMenuOpen && (
                <div className="mt-1 w-64 max-h-72 overflow-y-auto p-1 rounded-[6px] bg-white border border-zinc-300 text-zinc-900">
                  <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                    在下方插入经历与章节
                  </div>
                  {INSERT_SNIPPETS.filter(s => s.category === 'section').map(s => (
                    <button
                      key={s.id}
                      type="button"
                      onMouseDown={e => e.preventDefault()}
                      onClick={() => handleInsertSnippetAtActive(s)}
                      className="w-full text-left px-2 py-1.5 rounded-[4px] hover:bg-blue-50 cursor-pointer"
                    >
                      <div className="text-[11.5px] font-medium text-zinc-900">{s.label}</div>
                      <div className="text-[10px] text-zinc-500 truncate">{s.desc}</div>
                    </button>
                  ))}
                  <div className="my-1 border-t border-zinc-200" />
                  <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                    在下方插入多栏 / 表格 / 分割线
                  </div>
                  {INSERT_SNIPPETS.filter(s => s.category === 'layout').map(s => (
                    <button
                      key={s.id}
                      type="button"
                      onMouseDown={e => e.preventDefault()}
                      onClick={() => handleInsertSnippetAtActive(s)}
                      className="w-full text-left px-2 py-1.5 rounded-[4px] hover:bg-blue-50 cursor-pointer"
                    >
                      <div className="text-[11.5px] font-medium text-zinc-900">{s.label}</div>
                      <div className="text-[10px] text-zinc-500 truncate">{s.desc}</div>
                    </button>
                  ))}
                </div>
              )}

              {colDistOpen && activeTextEdit.flexCtx && activeTextEdit.flexCtx.columns.length >= 2 && (
                <div className="mt-1 rounded-[6px] border border-[var(--border-default)] bg-[var(--surface-card)] overflow-hidden">
                  <ColumnDistributionPanel
                    colCount={activeTextEdit.flexCtx.columns.length}
                    widths={resolveColumnWidths(
                      activeTextEdit.flexCtx.columns.map(c => c.width),
                      activeTextEdit.flexCtx.columns.length,
                    )}
                    aligns={resolveColumnAligns(
                      activeTextEdit.flexCtx.columns.map(c => c.align),
                      activeTextEdit.flexCtx.columns.length,
                    )}
                    activeColIdx={activeTextEdit.flexCtx.activeColIdx}
                    onChange={handleFlexDistribution}
                    onClose={closeColDistAndRestoreFocus}
                  />
                </div>
              )}

              {linkPopoverOpen && (
                <div className="mt-1 flex items-center gap-1 p-1 rounded-[6px] bg-white border border-zinc-300">
                  <input
                    type="url"
                    aria-label="链接地址"
                    placeholder="https://example.com"
                    value={linkDraft}
                    onChange={e => setLinkDraft(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        commitLinkPopover()
                      } else if (e.key === 'Escape') {
                        closeLinkPopoverAndRestoreFocus()
                      }
                    }}
                    className="h-6 w-44 px-2 rounded-[4px] bg-zinc-100 text-[11px] text-zinc-900 focus:outline-none focus:ring-1 focus:ring-[#0072E5]"
                  />
                  <button
                    type="button"
                    onClick={commitLinkPopover}
                    className="h-6 px-2 rounded-[4px] bg-[#0072E5] text-white text-[11px] font-medium cursor-pointer"
                  >
                    应用
                  </button>
                  <button
                    type="button"
                    aria-label="取消链接"
                    onClick={closeLinkPopoverAndRestoreFocus}
                    className="h-6 w-6 rounded-[4px] flex items-center justify-center text-zinc-500 hover:bg-zinc-100 cursor-pointer"
                  >
                    <Icon name="x" size={11.5} />
                  </button>
                </div>
              )}
            </div>
            )
          })()}

          {/* 右侧画布模块悬停虚线框 + 快捷「定位编辑 / 上移 / 下移 / 删除」浮条（与画布文字直改零冲突） */}
          {moduleInteractive && cssReady && hoveredModule && !drag && !activeTextEdit && (() => {
            const left = Math.max(2, Math.round(hoveredModule.left * effectiveZoom) - 4)
            const top = Math.max(2, Math.round(hoveredModule.top * effectiveZoom) - 2)
            const width = Math.min(scaledWidth - left - 2, Math.round(hoveredModule.width * effectiveZoom) + 8)
            const height = Math.max(22, Math.round(hoveredModule.height * effectiveZoom) + 4)
            return (
              <div
                className="absolute z-15 pointer-events-none border-[1.5px] border-dashed border-[#0072E5]/70 rounded-[4px]"
                style={{ left, top, width, height }}
              >
                <div
                  className="absolute top-0.5 right-0.5 flex items-center gap-0.5 px-1 h-6 rounded-[4px] bg-[#0072E5] text-white text-[10.5px] font-medium pointer-events-auto whitespace-nowrap"
                  onMouseDown={e => e.stopPropagation()}
                >
                  {onSelectModule && (
                    <button
                      type="button"
                      title={`点击定位左侧编辑区「${hoveredModule.title}」`}
                      onClick={e => {
                        e.stopPropagation()
                        onSelectModule({
                          moduleIdx: hoveredModule.idx,
                          mdLine: hoveredModule.mdLine,
                          title: hoveredModule.title,
                        })
                      }}
                      className="px-1 max-w-[120px] truncate hover:underline cursor-pointer"
                    >
                      {hoveredModule.title}
                    </button>
                  )}
                  {onMoveModule && (
                    <>
                      <button
                        type="button"
                        aria-label="上移模块"
                        title="上移模块"
                        disabled={hoveredModule.idx === 0}
                        onClick={e => {
                          e.stopPropagation()
                          setHoveredModule(null)
                          onMoveModule(hoveredModule.idx, -1)
                        }}
                        className="h-5 w-5 rounded-[3px] flex items-center justify-center hover:bg-white/20 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                      >
                        <Icon name="arrow-up" size={11} />
                      </button>
                      <button
                        type="button"
                        aria-label="下移模块"
                        title="下移模块"
                        disabled={hoveredModule.idx >= hoveredModule.total - 1}
                        onClick={e => {
                          e.stopPropagation()
                          setHoveredModule(null)
                          onMoveModule(hoveredModule.idx, 1)
                        }}
                        className="h-5 w-5 rounded-[3px] flex items-center justify-center hover:bg-white/20 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                      >
                        <Icon name="arrow-down" size={11} />
                      </button>
                    </>
                  )}
                  {onDeleteModule && (
                    <button
                      type="button"
                      aria-label="删除模块"
                      title="删除模块（可 Ctrl+Z 撤销）"
                      onClick={e => {
                        e.stopPropagation()
                        setHoveredModule(null)
                        onDeleteModule(hoveredModule.idx, hoveredModule.title)
                      }}
                      className="h-5 w-5 rounded-[3px] flex items-center justify-center hover:bg-red-600 cursor-pointer"
                    >
                      <Icon name="trash" size={11} />
                    </button>
                  )}
                </div>
              </div>
            )
          })()}

          {/* 交互式 Figma 风格头像 / 图片直操叠层（独立于 zoom 之外，按 effectiveZoom 映射坐标，手柄/提示/工具条始终保持 1:1 清晰可读） */}
          {interactive && cssReady && imageBoxes.length > 0 && (
            <div className="absolute inset-0 pointer-events-none z-20">
              {imageBoxes.map(box => {
                const isSelected = selectedKey === box.key
                const isDraggingThis = box.isAvatar && Boolean(drag)
                const rawLeft = isDraggingThis && drag ? drag.left : box.left
                const rawTop = isDraggingThis && drag ? drag.top : box.top
                const rawWidth = isDraggingThis && drag ? drag.width : box.width
                const rawHeight = isDraggingThis && drag ? drag.height : box.height

                const left = Math.round(rawLeft * effectiveZoom)
                const top = Math.round(rawTop * effectiveZoom)
                const width = Math.max(18, Math.round(rawWidth * effectiveZoom))
                const height = Math.max(18, Math.round(rawHeight * effectiveZoom))
                const toolbarBesideRight = top < 44 && left + width + 185 < scaledWidth
                const toolbarBelow = top < 44 && !toolbarBesideRight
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

                      {!isSelected && !isDraggingThis && (
                        <div
                          className={`hidden group-hover/av:flex items-center gap-1 absolute ${alignCls} -bottom-7 whitespace-nowrap px-2 py-0.5 rounded-[4px] bg-[#0072E5] text-white text-[11px] font-medium pointer-events-none`}
                        >
                          <Icon name="move" size={11} />
                          <span>拖拽移动 · 双击替换</span>
                        </div>
                      )}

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

                      {isDraggingThis && drag && (
                        <div
                          className={`absolute ${alignCls} -bottom-7 whitespace-nowrap px-2 py-0.5 rounded-[4px] bg-[#0072E5] text-white font-studio-mono text-[11px] pointer-events-none`}
                        >
                          {drag.mode === 'move'
                            ? `X ${drag.left} · Y ${drag.top}`
                            : `W ${drag.width}px × H ${drag.height}px`}
                        </div>
                      )}

                      {isSelected && !isDraggingThis && (
                        <div
                          className={`absolute flex items-center gap-0.5 p-1 rounded-[6px] bg-white border border-zinc-300 text-zinc-900 whitespace-nowrap pointer-events-auto z-30 ${
                            toolbarBesideRight
                              ? 'left-full ml-2 top-0'
                              : `${alignCls} ${toolbarBelow ? 'top-full mt-2' : 'bottom-full mb-2'}`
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
                        if (activeEditRef.current) finishTextEdit(false)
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

      {/* 固定右下角 1:1 Figma 画布缩放 HUD（支持按钮步进 / 复位适应 / 实时同步百分比） */}
      {onUserZoomChange && (
        <div
          role="toolbar"
          aria-label="画布实时缩放控制"
          className="absolute bottom-3 right-3 z-30 flex items-center gap-0.5 p-1 rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--surface-card)] text-[var(--ink-primary)]"
          onPointerDown={e => e.stopPropagation()}
        >
          <button
            type="button"
            aria-label="缩小画布"
            title="缩小画布（Ctrl + 滚轮 / Ctrl + -）"
            disabled={effectiveZoom <= MIN_CANVAS_ZOOM}
            onClick={() => stepZoom(-0.1)}
            className="h-6 w-6 rounded-[4px] flex items-center justify-center text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)] disabled:opacity-40 cursor-pointer"
          >
            <Icon name="zoom-out" size={13} />
          </button>
          <button
            type="button"
            title="点击恢复自适应缩放（Ctrl + 0）"
            onClick={() => onUserZoomChange('auto')}
            className="h-6 min-w-[48px] px-1.5 rounded-[4px] font-studio-mono text-[11px] font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-hover)] cursor-pointer"
          >
            {Math.round(effectiveZoom * 100)}%
          </button>
          <button
            type="button"
            aria-label="放大画布"
            title="放大画布（Ctrl + 滚轮 / Ctrl + +）"
            disabled={effectiveZoom >= MAX_CANVAS_ZOOM}
            onClick={() => stepZoom(0.1)}
            className="h-6 w-6 rounded-[4px] flex items-center justify-center text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)] disabled:opacity-40 cursor-pointer"
          >
            <Icon name="zoom-in" size={13} />
          </button>
          {!autoFit && (
            <>
              <span className="h-4 w-px bg-[var(--border-default)] mx-0.5" aria-hidden="true" />
              <button
                type="button"
                onClick={() => onUserZoomChange('auto')}
                className="h-6 px-2 rounded-[4px] text-[11px] font-medium text-[var(--accent-fg)] hover:bg-[var(--accent-soft)] cursor-pointer"
              >
                适应
              </button>
            </>
          )}
        </div>
      )}
    </div>
  )
})

export default PreviewPane
