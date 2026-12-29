// 预览与画布直改窗格：Figma 点阵画布舞台 + 零闪烁内联样式 + Ctrl/双指滚轮实时缩放 + 所改即所得文字/头像/图片直操
import {
  forwardRef,
  useCallback,
  useDeferredValue,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import { formatRatioSummary, resolveColumnAligns, resolveColumnWidths } from '../../../../shared/columnRatios'
import { convertResumeDOM } from '../../../../shared/mth/render'
import type { AgentQuoteItem, AgentSelectionContext, LiveGuidanceRect } from '../../../../shared/types'
import { api, ApiError } from '../../core/api/client'
import { fmtEditor, getEditorCopy } from '../../core/editorCopy'
import { useI18n } from '../../core/i18n'
import { Icon, Skeleton } from '../../design-system'
import {
  applyCanvasLineEdit,
  applyInlineFormatInElement,
  deleteCanvasEmptyLine,
  duplicateCanvasLine,
  extractSplitAtSelection,
  insertCanvasLineAfter,
  moveCanvasBlock,
  serializeEditableDomToMd,
  splitCanvasLineAtCaret,
  stripCanvasEditorAttrs,
  type InlineFormatKind,
} from './canvasEdit'
import {
  addFlexColumnAfter,
  addTableColumnAfter,
  addTableRowAfter,
  getAdjacentFlexColTarget,
  inspectFlexContext,
  inspectTableContext,
  removeFlexColumn,
  removeTableColumn,
  removeTableRow,
  setFlexBlockDistribution,
  setFlexColumnStyle,
  setTableColumnAlign,
  swapFlexColumn,
  type ColumnAlign,
  type FlexColContext,
  type TableContext,
} from './canvasLayoutEdit'
import { captureCanvasBoxRegion } from './canvasRegionCapture'
import { ColumnDistributionPanel } from './ColumnDistributionPopover'
import { getCachedSkinBundle, loadSkinBundle } from './cssCache'
import { canonicalImageKey, normalizeCanonicalImageSrc } from './imageMarkdown'
import { getInsertSnippets, insertSnippetIntoMd, type InsertSnippet } from './insertSnippets'
import { serializePaperOpts } from './paperOpts'
import SelectionActionBubble, { type SelectionBubbleAnchor } from './SelectionActionBubble'
import {
  applyAvatarToPaper,
  applyInlineImagesToPaper,
  applyPaperStyle,
  buildPaperExtraCss,
  DEFAULT_WATERMARK_OPACITY,
  ELEMENT_STYLE_SPECS,
  formatRunningPageNumber,
  PAPER_DIMENSIONS,
  PAPER_RESET,
  resolvePaperSize,
  resolvePaperViewMode,
  sanitizeRunningHeaderText,
  type AvatarConfig,
  type AvatarShape,
  type ElementStyleKey,
  type ImageAlign,
  type ImagePlacement,
  type InlineImageConfig,
  type InspectedElementInfo,
  type PaperOptions,
  type PaperViewMode,
  type TemplateSeed,
} from './renderContract'

export const A4_HEIGHT_PX = 1123
export const A4_WIDTH_PX = 794
export const PAGE_GAP_PX = 24
export const MIN_CANVAS_ZOOM = 0.3
export const MAX_CANVAS_ZOOM = 2.0

const EMPTY_SEED: TemplateSeed = {}

const CANVAS_EDIT_HINT_CSS = `
.markdown-transform-html{user-select:none;-webkit-user-select:none}
.markdown-transform-html[data-cv-dragging="1"]{pointer-events:none;user-select:none;-webkit-user-select:none}
[data-md-line]{cursor:text;border-radius:2px;transition:outline-color .1s ease,background-color .1s ease}
li[data-md-line]:empty{min-height:1.25em}
span[data-md-line]:empty{display:inline-block;min-width:1em;min-height:1.2em}
.markdown-transform-html:not([data-cv-dragging="1"]):not(:has([data-cv-editing="1"])) [data-md-line]:hover{outline:1px dashed rgba(18,108,224,0.45);outline-offset:2px;background:rgba(18,108,224,0.025)}
[data-md-line][data-cv-editing="1"]{user-select:text;-webkit-user-select:text;min-height:1.25em;outline:1.5px solid #126CE0;outline-offset:2px;background:rgba(18,108,224,0.04);cursor:text}
hr[data-md-line]{cursor:pointer;position:relative;padding:4px 0;background-clip:content-box}
.markdown-transform-html:not([data-cv-dragging="1"]):not(:has([data-cv-editing="1"])) hr[data-md-line]:hover,hr[data-md-line][data-cv-editing="1"]{outline:1.5px solid #126CE0;outline-offset:1px}
.flex-layout:has([data-cv-editing="1"]){outline:1px solid rgba(18,108,224,0.22);outline-offset:4px;border-radius:3px}
table:has([data-cv-editing="1"]){outline:1px solid rgba(18,108,224,0.28);outline-offset:2px}
`

const LIVE_PULSE_CSS = `
@keyframes cvLiveFlash{
  0%{background:rgba(18,108,224,0.24);outline:2px solid #126CE0;outline-offset:2px}
  65%{background:rgba(18,108,224,0.12);outline:2px solid rgba(18,108,224,0.65);outline-offset:2px}
  100%{background:transparent;outline:2px solid transparent;outline-offset:2px}
}
@keyframes cvModuleFocus{
  0%{background:rgba(18,108,224,0.09);outline:2px solid #126CE0;outline-offset:4px}
  65%{background:rgba(18,108,224,0.04);outline:2px solid rgba(18,108,224,0.55);outline-offset:4px}
  100%{background:transparent;outline:2px solid transparent;outline-offset:4px}
}
[data-cv-live-pulse="1"]{animation:cvLiveFlash 2.2s ease-out forwards;border-radius:3px}
[data-cv-module-focus="1"]{animation:cvModuleFocus 1.45s ease-out forwards;border-radius:4px}
[data-cv-active-block="1"]{background:rgba(18,108,224,0.085);border-radius:4px;transition:background .18s ease}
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
  canonicalKey: string
  isAvatar: boolean
  alt: string
  src: string
  occurrence: number
  placement: ImagePlacement
  align: ImageAlign
  opacity: number
  naturalRatio: number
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

interface ActiveModuleCtx {
  idx: number
  total: number
  title: string
}

interface ActiveTextEdit {
  line: number
  col?: number
  flexCol?: number
  isHr?: boolean
  canMoveUp: boolean
  canMoveDown: boolean
  moduleCtx: ActiveModuleCtx | null
  flexCtx: FlexColContext | null
  tableCtx: TableContext | null
}

type CanvasSelectMode = 'keep' | 'all' | 'start' | 'end'

type ResizeCorner = 'nw' | 'ne' | 'sw' | 'se'

interface ActiveDrag {
  target: 'avatar' | 'inline'
  boxKey: string
  canonicalKey: string
  placement: ImagePlacement
  isFloating: boolean
  naturalRatio: number
  mode: 'move' | 'resize'
  handle?: ResizeCorner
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

export interface FocusModuleTarget {
  moduleIdx?: number
  title?: string
  header?: boolean
  pulse?: boolean
}

export interface CanvasGuidancePin {
  id: string
  num: number
  rect: LiveGuidanceRect
  comment: string
  status: 'open' | 'resolved'
  active?: boolean
}

export type PreviewHandle = {
  paperHTML: () => string
  paperElement: () => HTMLElement | null
  measure: () => PageMetrics
  activeLine: () => number | null
  focusLine: (line: number, col?: number) => void
  focusModule: (target: FocusModuleTarget) => void
  inspectElements: () => Partial<Record<ElementStyleKey, InspectedElementInfo>>
  setBoxSelectMode: (on: boolean) => void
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
    /** 持续淡晴蓝高亮行号（用于大简历双栏联动清晰指示左侧所选分块在纸面上的位置） */
    activeBlockLines?: number[]
    onMetrics?: (m: PageMetrics) => void
    onZoomChange?: (zoom: number) => void
    onUserZoomChange?: (zoom: number | 'auto') => void
    onPaperViewChange?: (mode: PaperViewMode) => void
    onCanvasMdChange?: (nextMd: string, forceSnapshot?: boolean) => void
    onAvatarChange?: (next: AvatarConfig | undefined) => void
    onAvatarBoxChange?: (box: AvatarMeasuredBox | null) => void
    onRequestReplaceAvatar?: () => void
    onRequestReplaceInlineImage?: (img: InlineImageRef) => void
    onRemoveInlineImage?: (img: InlineImageRef) => void
    onInlineImageConfigChange?: (key: string, patch: Partial<InlineImageConfig>) => void
    editingWatermarkKey?: string | null
    onExitWatermarkEdit?: () => void
    onSelectModule?: (info: { moduleIdx: number; mdLine: number | null; title: string }) => void
    onMoveModule?: (moduleIdx: number, delta: -1 | 1) => void
    onDeleteModule?: (moduleIdx: number, title: string) => void
    onAskAiForSelection?: (sel: AgentSelectionContext, presetPrompt?: string) => void
    onQuoteToAgent?: (quote: Omit<AgentQuoteItem, 'id'>) => void
    onSaveToMaster?: (sel: { text: string; sectionTitle?: string }) => void
    boxSelectLabel?: string
    guidancePins?: CanvasGuidancePin[]
    onSelectGuidancePin?: (id: string) => void
    onAddReviewComment?: (c: {
      source: 'canvas'
      line?: number
      sectionTitle?: string
      excerpt: string
      comment: string
    }) => void
    pendingCommentCount?: number
    onRequireLogin?: (reason: string) => void
  }
>(function PreviewPane(
  {
    md,
    skinCss,
    seed = EMPTY_SEED,
    opts = {},
    autoFit = false,
    photo,
    targetPages = null,
    templateName,
    highlightLines,
    highlightKey = 0,
    activeBlockLines,
    onMetrics,
    onZoomChange,
    onUserZoomChange,
    onPaperViewChange,
    onCanvasMdChange,
    onAvatarChange,
    onAvatarBoxChange,
    onRequestReplaceAvatar,
    onRequestReplaceInlineImage,
    onRemoveInlineImage,
    onInlineImageConfigChange,
    editingWatermarkKey = null,
    onExitWatermarkEdit,
    onSelectModule,
    onMoveModule,
    onDeleteModule,
    onAskAiForSelection,
    onQuoteToAgent,
    onSaveToMaster,
    boxSelectLabel,
    guidancePins,
    onSelectGuidancePin,
    onAddReviewComment,
    pendingCommentCount = 0,
    onRequireLogin,
  },
  apiRef,
) {
  const { locale } = useI18n()
  const ec = getEditorCopy(locale)
  const isZh = locale === 'zh' || locale === 'zh-TW'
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
  const onInlineImageConfigChangeRef = useRef(onInlineImageConfigChange)
  const onExitWatermarkEditRef = useRef(onExitWatermarkEdit)
  const onSelectModuleRef = useRef(onSelectModule)
  const onMoveModuleRef = useRef(onMoveModule)
  const onDeleteModuleRef = useRef(onDeleteModule)
  const targetPagesRef = useRef(targetPages)
  const optsRef = useRef(opts)
  const seedRef = useRef(seed)
  const photoRef = useRef(photo || '')
  const latestMdRef = useRef(md)
  onMetricsRef.current = onMetrics
  onZoomChangeRef.current = onZoomChange
  onUserZoomChangeRef.current = onUserZoomChange
  onCanvasMdChangeRef.current = onCanvasMdChange
  onAvatarChangeRef.current = onAvatarChange
  onAvatarBoxChangeRef.current = onAvatarBoxChange
  onInlineImageConfigChangeRef.current = onInlineImageConfigChange
  onExitWatermarkEditRef.current = onExitWatermarkEdit
  onSelectModuleRef.current = onSelectModule
  onMoveModuleRef.current = onMoveModule
  onDeleteModuleRef.current = onDeleteModule
  targetPagesRef.current = targetPages
  optsRef.current = opts
  seedRef.current = seed
  photoRef.current = photo || ''
  latestMdRef.current = md

  const interactive = Boolean(onAvatarChange || onRequestReplaceAvatar || onInlineImageConfigChange)
  const canEditCanvas = Boolean(onCanvasMdChange)
  const moduleInteractive = Boolean(onSelectModule || onMoveModule || onDeleteModule)
  // 填表预览与画布直改（未激活行编辑态时）均展示轻量化模块右上角快捷条（上移/下移/AI/删除）
  const showModuleHover = moduleInteractive
  const localizedSnippets = useMemo(() => getInsertSnippets(locale), [locale])
  const needsSourceMap =
    canEditCanvas || highlightLines !== undefined || activeBlockLines !== undefined || moduleInteractive

  const [fitZoom, setFitZoom] = useState(0.75)
  const effectiveZoom = autoFit ? fitZoom : clamp(opts.zoom ?? 1, MIN_CANVAS_ZOOM, MAX_CANVAS_ZOOM)
  const zoomRef = useRef(effectiveZoom)
  zoomRef.current = effectiveZoom

  const deferredMd = useDeferredValue(md)
  const avatarOptsKey = JSON.stringify(opts.avatar ?? null)
  const imagesOptsKey = JSON.stringify(opts.images ?? null)
  const persistedOptsKey = serializePaperOpts(opts)
  const [err, setErr] = useState('')
  const [cssReady, setCssReady] = useState(() => Boolean(getCachedSkinBundle(skinCss)))
  const cssReadyRef = useRef(cssReady)
  cssReadyRef.current = cssReady
  const [imageBoxes, setImageBoxes] = useState<CanvasImageBox[]>([])
  const [selectedKey, setSelectedKey] = useState<string | null>(null)
  const [drag, setDrag] = useState<ActiveDrag | null>(null)
  const dragRef = useRef<ActiveDrag | null>(null)
  dragRef.current = drag
  const lastDragEndAtRef = useRef(0)
  const dragRafRef = useRef(0)
  const pendingPointerRef = useRef<{ clientX: number; clientY: number } | null>(null)

  // 画布内联文字直改状态
  const activeEditRef = useRef<{ line: number; col?: number; flexCol?: number; isHr?: boolean; el: HTMLElement } | null>(
    null,
  )
  const lastSelfMdRef = useRef<string | null>(null)
  const composingRef = useRef(false)
  const switchingToEditableRef = useRef(false)
  const switchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const toolbarTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const pendingFocusRef = useRef<{
    line: number
    col?: number
    flexCol?: number
    selectMode: CanvasSelectMode
    keepColDistOpen?: boolean
  } | null>(null)
  const pendingModuleFocusRef = useRef<{ moduleIdx: number } | null>(null)
  const savedRangeRef = useRef<Range | null>(null)
  const toolbarRef = useRef<HTMLDivElement>(null)
  const toolbarPointerActiveRef = useRef(false)
  const linkPopoverOpenRef = useRef(false)
  const [activeTextEdit, setActiveTextEdit] = useState<ActiveTextEdit | null>(null)
  const [linkPopoverOpen, setLinkPopoverOpen] = useState(false)
  const [linkError, setLinkError] = useState('')
  const [insertMenuOpen, setInsertMenuOpen] = useState(false)
  const [colDistOpen, setColDistOpen] = useState(false)
  const [aiBarOpen, setAiBarOpen] = useState(false)
  const [aiBarBusy, setAiBarBusy] = useState('')
  const [aiBarCmd, setAiBarCmd] = useState('')
  const [aiBarPreview, setAiBarPreview] = useState('')
  const [aiBarErr, setAiBarErr] = useState('')
  const [commentBarOpen, setCommentBarOpen] = useState(false)
  const [commentBarDraft, setCommentBarDraft] = useState('')
  const [canvasSelBubble, setCanvasSelBubble] = useState<{
    text: string
    line: number
    sectionTitle?: string
    anchor: SelectionBubbleAnchor
  } | null>(null)
  const [boxSelectMode, setBoxSelectMode] = useState(false)
  const [boxDraft, setBoxDraft] = useState<{
    startX: number
    startY: number
    curX: number
    curY: number
  } | null>(null)
  const [boxCapturing, setBoxCapturing] = useState(false)
  const paperBoxRef = useRef<HTMLDivElement>(null)
  const aiReqSeqRef = useRef(0)
  const aiTargetRef = useRef<{ line: number; col?: number; flexCol?: number } | null>(null)
  const [hoveredModule, setHoveredModule] = useState<HoveredModuleBox | null>(null)
  const [linkDraft, setLinkDraft] = useState('https://')
  const colDistOpenRef = useRef(false)
  const aiBarOpenRef = useRef(false)
  const commentBarOpenRef = useRef(false)
  linkPopoverOpenRef.current = linkPopoverOpen
  colDistOpenRef.current = colDistOpen
  aiBarOpenRef.current = aiBarOpen
  commentBarOpenRef.current = commentBarOpen

  const markToolbarPointerActive = useCallback(() => {
    toolbarPointerActiveRef.current = true
    if (toolbarTimerRef.current) clearTimeout(toolbarTimerRef.current)
    toolbarTimerRef.current = setTimeout(() => {
      toolbarPointerActiveRef.current = false
      toolbarTimerRef.current = null
    }, 300)
  }, [])

  const scheduleClearSwitching = useCallback(() => {
    if (switchTimerRef.current) clearTimeout(switchTimerRef.current)
    switchTimerRef.current = setTimeout(() => {
      switchingToEditableRef.current = false
      switchTimerRef.current = null
    }, 0)
  }, [])

  useEffect(() => {
    if (!boxSelectMode) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setBoxDraft(null)
        setBoxSelectMode(false)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [boxSelectMode])

  useEffect(() => {
    return () => {
      if (switchTimerRef.current) clearTimeout(switchTimerRef.current)
      if (toolbarTimerRef.current) clearTimeout(toolbarTimerRef.current)
    }
  }, [])

  const paperSize = resolvePaperSize(opts, seed)
  const paperDim = PAPER_DIMENSIONS[paperSize]
  const paperDimRef = useRef(paperDim)
  paperDimRef.current = paperDim
  const paperView = resolvePaperViewMode(opts)
  const paperViewRef = useRef<PaperViewMode>(paperView)
  paperViewRef.current = paperView
  const layoutGuardRef = useRef(false)
  const lastAppliedHighlightKeyRef = useRef(0)
  const moduleFocusTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const [metrics, setMetrics] = useState<PageMetrics>({
    contentHeightPx: paperDim.heightPx,
    pageCount: 1,
    targetPages,
    overflowPx: 0,
    fits: true,
    sectionHeights: [],
  })
  const metricsRef = useRef(metrics)
  metricsRef.current = metrics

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

  const getActiveModuleCtx = useCallback((el: HTMLElement): ActiveModuleCtx | null => {
    const paper = paperRef.current
    if (!paper || el.tagName.toUpperCase() !== 'H2') return null
    const modEl = el.closest('.resume-module') as HTMLElement | null
    if (!modEl) return null
    const rawIdx = modEl.getAttribute('data-module-idx')
    const idx = rawIdx !== null ? Number(rawIdx) : -1
    if (!Number.isInteger(idx) || idx < 0) return null
    const total = paper.querySelectorAll('.resume-module').length
    const title = (modEl.getAttribute('data-module-title') || el.textContent || `模块 ${idx + 1}`).trim().slice(0, 48)
    return { idx, total, title }
  }, [])

  const syncActiveEditRect = useCallback(() => {
    const cur = activeEditRef.current
    if (!cur || !paperRef.current?.contains(cur.el)) {
      setActiveTextEdit(null)
      return
    }
    const curMd = latestMdRef.current
    const flexCtx = !cur.isHr && cur.col === undefined ? inspectFlexContext(curMd, cur.line, cur.flexCol) : null
    const tableCtx = !cur.isHr && cur.col !== undefined ? inspectTableContext(curMd, cur.line, cur.col) : null
    const moduleCtx = !cur.isHr && cur.col === undefined ? getActiveModuleCtx(cur.el) : null
    const canMoveUp = moduleCtx
      ? Boolean(onMoveModuleRef.current && moduleCtx.idx > 0)
      : cur.col === undefined && moveCanvasBlock(curMd, cur.line, -1).md !== curMd
    const canMoveDown = moduleCtx
      ? Boolean(onMoveModuleRef.current && moduleCtx.idx < moduleCtx.total - 1)
      : cur.col === undefined && moveCanvasBlock(curMd, cur.line, 1).md !== curMd
    setActiveTextEdit({
      line: cur.line,
      col: cur.col,
      flexCol: cur.flexCol,
      isHr: cur.isHr,
      canMoveUp,
      canMoveDown,
      moduleCtx,
      flexCtx,
      tableCtx,
    })
  }, [getActiveModuleCtx])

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
      const naturalRatio =
        img.naturalWidth > 0 && img.naturalHeight > 0
          ? img.naturalHeight / img.naturalWidth
          : height / Math.max(width, 1)

      if (isAvatar) {
        avatarBox = { left, top, width, height, shape }
        boxes.push({
          key: '__avatar__',
          canonicalKey: '__avatar__',
          isAvatar: true,
          alt,
          src,
          occurrence: 0,
          placement: 'floating',
          align: 'center',
          opacity: 1,
          naturalRatio,
          left,
          top,
          width,
          height,
          shape,
        })
      } else {
        const canonSrc = normalizeCanonicalImageSrc(src)
        const occAttr = img.getAttribute('data-cv-img-occ')
        const occ =
          occAttr !== null && Number.isInteger(Number(occAttr)) ? Number(occAttr) : (occCounts.get(canonSrc) ?? 0)
        occCounts.set(canonSrc, Math.max(occCounts.get(canonSrc) ?? 0, occ + 1))
        const canonicalKey = img.getAttribute('data-cv-img-key') || canonicalImageKey(src, occ)
        const cfg = optsRef.current.images?.[canonicalKey]
        const rawLayer = img.getAttribute('data-cv-layer')
        const placement: ImagePlacement =
          cfg?.placement ??
          (rawLayer === 'watermark' || rawLayer === 'floating' || rawLayer === 'inline' ? rawLayer : 'inline')
        const align: ImageAlign = cfg?.align ?? 'center'
        const opacity = cfg?.opacity ?? (placement === 'watermark' ? DEFAULT_WATERMARK_OPACITY : 1)
        boxes.push({
          key: `img:${canonicalKey}`,
          canonicalKey,
          isAvatar: false,
          alt,
          src,
          occurrence: occ,
          placement,
          align,
          opacity,
          naturalRatio,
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

  const clearPagedBreaks = useCallback((el: HTMLElement) => {
    const pushed = el.querySelectorAll('[data-cv-pb-push="1"]')
    for (const node of Array.from(pushed)) {
      const hm = node as HTMLElement
      const origMt = hm.getAttribute('data-cv-pb-orig-mt') || ''
      if (origMt) hm.style.marginTop = origMt
      else hm.style.removeProperty('margin-top')
      hm.removeAttribute('data-cv-pb-push')
      hm.removeAttribute('data-cv-pb-orig-mt')
    }
    el.style.removeProperty('height')
  }, [])

  const measureFlowMaxBottom = useCallback((el: HTMLElement, zoom: number): number => {
    const paperRect = el.getBoundingClientRect()
    if (!paperRect || paperRect.height <= 0) return 0
    let maxBottom = 0
    const walk = (parent: HTMLElement) => {
      for (const child of Array.from(parent.children)) {
        const hm = child as HTMLElement
        const tag = hm.tagName
        if (tag === 'STYLE' || tag === 'SCRIPT') continue
        let pos = hm.style.position
        if (!pos) {
          try {
            pos = window.getComputedStyle(hm).position
          } catch {
            pos = ''
          }
        }
        if (pos === 'absolute' || pos === 'fixed') continue
        const r = hm.getBoundingClientRect()
        if (r.height > 0) {
          const b = (r.bottom - paperRect.top) / zoom
          if (b > maxBottom) maxBottom = b
        } else if (hm.children.length > 0) {
          walk(hm)
        }
      }
    }
    walk(el)
    return maxBottom
  }, [])

  const collectAtomicFlowBlocks = useCallback((el: HTMLElement): HTMLElement[] => {
    const out: HTMLElement[] = []
    const atomicTags = new Set(['H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'P', 'LI', 'PRE', 'BLOCKQUOTE', 'HR', 'TR', 'IMG'])
    const walk = (parent: HTMLElement, depth: number) => {
      if (depth > 8) return
      for (const child of Array.from(parent.children)) {
        const hm = child as HTMLElement
        const tag = hm.tagName
        if (tag === 'STYLE' || tag === 'SCRIPT') continue
        let pos = hm.style.position
        if (!pos) {
          try {
            pos = window.getComputedStyle(hm).position
          } catch {
            pos = ''
          }
        }
        if (pos === 'absolute' || pos === 'fixed') continue
        if (hm.classList.contains('head-layout') || hm.classList.contains('flex-layout') || atomicTags.has(tag)) {
          out.push(hm)
          continue
        }
        if (hm.children.length > 0) {
          walk(hm, depth + 1)
        } else {
          out.push(hm)
        }
      }
    }
    walk(el, 0)
    return out
  }, [])

  const compute = useCallback((): PageMetrics => {
    const el = paperRef.current
    const tp = targetPagesRef.current ?? null
    const zoom = zoomRef.current > 0 ? zoomRef.current : 1
    const pageH = paperDimRef.current.heightPx
    const view = paperViewRef.current

    let naturalH = pageH
    let pageCount = 1

    if (el) {
      layoutGuardRef.current = true
      try {
        const isEditingNow = Boolean(activeEditRef.current)
        if (!isEditingNow) {
          clearPagedBreaks(el)
        }

        let padTop = 28
        let padBottom = 28
        try {
          const cs = window.getComputedStyle(el)
          padTop = Math.max(16, Math.min(64, Number.parseFloat(cs.paddingTop) || 28))
          padBottom = Math.max(16, Math.min(64, Number.parseFloat(cs.paddingBottom) || 28))
        } catch {
          // ignore in non-browser tests
        }

        const flowBottom = measureFlowMaxBottom(el, zoom)
        if (flowBottom > 0) {
          naturalH = Math.max(200, Math.ceil(flowBottom + padBottom))
        } else {
          const fallbackRaw = Math.ceil(
            Math.max(el.scrollHeight, el.offsetHeight, el.getBoundingClientRect().height / zoom),
          )
          naturalH = fallbackRaw > 0 ? fallbackRaw : pageH
        }

        if (view === 'paged') {
          const stride = pageH + PAGE_GAP_PX
          const safeTop = Math.max(20, Math.min(56, padTop))
          const safeBottom = Math.max(20, Math.min(56, padBottom))
          const usablePageH = Math.max(240, pageH - safeTop - safeBottom)

          if (!isEditingNow && flowBottom > 0) {
            const blocks = collectAtomicFlowBlocks(el)
            const getRelBox = (node: HTMLElement) => {
              const pr = el.getBoundingClientRect()
              const nr = node.getBoundingClientRect()
              return {
                top: (nr.top - pr.top) / zoom,
                bottom: (nr.bottom - pr.top) / zoom,
              }
            }
            const pushToNextSlot = (node: HTMLElement, nextSlotTop: number) => {
              const before = getRelBox(node)
              const delta = Math.ceil(nextSlotTop - before.top)
              if (delta <= 0) return
              node.setAttribute('data-cv-pb-orig-mt', node.style.marginTop || '')
              let curMt = 0
              try {
                curMt = Number.parseFloat(window.getComputedStyle(node).marginTop) || 0
              } catch {
                curMt = 0
              }
              let appliedMt = Math.round(curMt + delta)
              node.style.marginTop = `${appliedMt}px`
              node.setAttribute('data-cv-pb-push', '1')
              // 自校正一次 CSS 外边距折叠造成的偏差，确保精准落到下一页顶边距
              const after = getRelBox(node)
              if (after.top < nextSlotTop - 1) {
                appliedMt += Math.ceil(nextSlotTop - after.top)
                node.style.marginTop = `${appliedMt}px`
              }
            }

            for (let i = 0; i < blocks.length; i++) {
              const node = blocks[i]
              const box = getRelBox(node)
              const elH = box.bottom - box.top
              if (elH <= 0 || elH >= usablePageH) continue
              const slot = Math.max(0, Math.floor(Math.max(0, box.top) / stride))
              const slotPrintableBottom = slot * stride + pageH - safeBottom
              const nextSlotTop = (slot + 1) * stride + safeTop

              if (box.bottom > slotPrintableBottom + 1) {
                pushToNextSlot(node, nextSlotTop)
                continue
              }

              // 章节标题保护（keep-with-next）：避免孤立 H2/H3 留在页底而正文掉到下一页
              if ((node.tagName === 'H2' || node.tagName === 'H3') && i + 1 < blocks.length) {
                const nextBox = getRelBox(blocks[i + 1])
                const combinedH = nextBox.bottom - box.top
                if (nextBox.bottom > slotPrintableBottom + 1 && combinedH < usablePageH) {
                  pushToNextSlot(node, nextSlotTop)
                }
              }
            }
          }

          const pagedBottom = measureFlowMaxBottom(el, zoom)
          if (pagedBottom > 0) {
            pageCount = Math.max(1, Math.floor(Math.max(0, pagedBottom + safeBottom - 1) / stride) + 1)
          } else {
            pageCount = Math.max(1, Math.ceil((naturalH - 4) / pageH))
          }
          const totalPagedH = pageCount * pageH + (pageCount - 1) * PAGE_GAP_PX
          el.style.minHeight = `${totalPagedH}px`
          el.style.height = `${totalPagedH}px`
          el.setAttribute('data-cv-paper-view', 'paged')
        } else if (view === 'stitched') {
          pageCount = Math.max(1, Math.ceil((naturalH - 4) / pageH))
          el.style.minHeight = `${pageCount * pageH}px`
          el.style.removeProperty('height')
          el.setAttribute('data-cv-paper-view', 'stitched')
        } else {
          pageCount = Math.max(1, Math.ceil((naturalH - 4) / pageH))
          el.style.minHeight = '520px'
          el.style.removeProperty('height')
          el.setAttribute('data-cv-paper-view', 'infinite')
        }
      } finally {
        requestAnimationFrame(() => {
          layoutGuardRef.current = false
        })
      }
    }

    const overflowPx = tp ? Math.max(0, naturalH - tp * pageH) : 0
    const sectionHeights: SectionHeight[] = el
      ? Array.from(el.querySelectorAll('.resume-module')).map(mod => {
          const hm = mod as HTMLElement
          const mRawH = hm.offsetHeight || hm.getBoundingClientRect().height / zoom
          return {
            title: (mod.querySelector('h2')?.textContent || '未命名小节').trim().slice(0, 32),
            heightPx: Math.max(0, Math.ceil(mRawH)),
          }
        })
      : []
    return {
      contentHeightPx: Math.max(0, naturalH),
      pageCount,
      targetPages: tp,
      overflowPx,
      fits: tp ? naturalH <= tp * pageH + 4 : true,
      sectionHeights,
    }
  }, [clearPagedBreaks, collectAtomicFlowBlocks, measureFlowMaxBottom])

  const measureAndEmit = useCallback(() => {
    if (!cssReadyRef.current) return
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
    const nextMd = applyCanvasLineEdit(latestMdRef.current, cur.line, innerMd, cur.col, cur.flexCol)
    if (nextMd !== latestMdRef.current) {
      lastSelfMdRef.current = nextMd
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
      cur.el.removeAttribute('tabindex')
      setActiveTextEdit(null)
      setLinkPopoverOpen(false)
      setLinkError('')
      setInsertMenuOpen(false)
      aiReqSeqRef.current += 1
      aiTargetRef.current = null
      setAiBarOpen(false)
      setAiBarBusy('')
      setAiBarCmd('')
      setAiBarPreview('')
      setAiBarErr('')
      setCommentBarOpen(false)
      setCommentBarDraft('')
      setCanvasSelBubble(null)
      setColDistOpen(false)
      savedRangeRef.current = null
      if (rerenderAfter) {
        lastSelfMdRef.current = null
        if (nextMd === latestMdRef.current && paperRef.current) {
          paperRef.current.innerHTML = convertResumeDOM(
            nextMd,
            document,
            canEditCanvas ? { sourceMap: true } : undefined,
          ).innerHTML
          applyPaperStyle(paperRef.current, seedRef.current, optsRef.current)
          applyAvatarToPaper(paperRef.current, seedRef.current, optsRef.current, photoRef.current)
          applyInlineImagesToPaper(paperRef.current, seedRef.current, optsRef.current)
          requestAnimationFrame(measureAndEmit)
        }
      }
    },
    [canEditCanvas, commitActiveEdit, measureAndEmit],
  )

  const activateTextEdit = useCallback(
    (el: HTMLElement, selectMode: CanvasSelectMode = 'keep', shouldFocus = true) => {
      if (!canEditCanvas) return
      const rawLine = el.getAttribute('data-md-line')
      if (rawLine === null) return
      const line = Number(rawLine)
      if (!Number.isInteger(line) || line < 0) return
      const rawCol = el.getAttribute('data-md-col')
      const col = rawCol !== null ? Number(rawCol) : undefined
      const rawFlexCol = el.getAttribute('data-md-flex-col')
      const flexCol =
        rawFlexCol !== null && Number.isInteger(Number(rawFlexCol)) ? Number(rawFlexCol) : undefined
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
      setLinkError('')
      setInsertMenuOpen(false)
      aiReqSeqRef.current += 1
      aiTargetRef.current = null
      setAiBarOpen(false)
      setAiBarBusy('')
      setAiBarCmd('')
      setAiBarPreview('')
      setAiBarErr('')
      if (!colDistOpenRef.current) setColDistOpen(false)
      setHoveredModule(null)
      el.setAttribute('data-cv-editing', '1')
      activeEditRef.current = { line, col, flexCol, isHr, el }

      if (isHr) {
        el.setAttribute('tabindex', '-1')
        if (shouldFocus) el.focus()
      } else {
        el.setAttribute('contenteditable', 'true')
        el.setAttribute('spellcheck', 'false')
        if (shouldFocus) el.focus()
        if (selectMode !== 'keep') {
          const range = document.createRange()
          range.selectNodeContents(el)
          if (selectMode === 'start') range.collapse(true)
          else if (selectMode === 'end') range.collapse(false)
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
      nextFocus?: {
        line: number
        col?: number
        flexCol?: number
        selectMode: CanvasSelectMode
        keepColDistOpen?: boolean
      } | null,
    ) => {
      if (nextMd === latestMdRef.current) return
      const cur = activeEditRef.current
      activeEditRef.current = null
      toolbarPointerActiveRef.current = false
      if (cur) {
        cur.el.removeAttribute('contenteditable')
        cur.el.removeAttribute('data-cv-editing')
        cur.el.removeAttribute('spellcheck')
        cur.el.removeAttribute('tabindex')
      }
      if (!nextFocus?.keepColDistOpen) {
        setActiveTextEdit(null)
        setColDistOpen(false)
      }
      setLinkPopoverOpen(false)
      setLinkError('')
      setInsertMenuOpen(false)
      aiReqSeqRef.current += 1
      aiTargetRef.current = null
      setAiBarOpen(false)
      setAiBarBusy('')
      setAiBarCmd('')
      setAiBarPreview('')
      setAiBarErr('')
      savedRangeRef.current = null
      lastSelfMdRef.current = null
      pendingFocusRef.current = nextFocus ?? null
      pendingModuleFocusRef.current = null
      latestMdRef.current = nextMd
      onCanvasMdChangeRef.current?.(nextMd, true)
    },
    [],
  )

  const handleInsertLineFromCanvas = useCallback(() => {
    const cur = activeEditRef.current
    if (!cur) return
    const committed = commitActiveEdit()
    const origLine = committed.split('\n')[cur.line] ?? ''
    if (/^\s*(?:-\s+|\d+\.\s+|>\s*)/.test(origLine)) {
      const res = splitCanvasLineAtCaret(committed, cur.line, serializeEditableDomToMd(cur.el), '')
      if (res.md !== committed) {
        applyStructuralMdUpdate(res.md, { line: res.nextLineIdx, selectMode: res.selectAll ? 'all' : 'start' })
        return
      }
    }
    const { md: nextMd, nextLineIdx } = insertCanvasLineAfter(committed, cur.line, '')
    if (nextMd === committed) return
    applyStructuralMdUpdate(nextMd, { line: nextLineIdx, selectMode: 'all' })
  }, [applyStructuralMdUpdate, commitActiveEdit])

  const handleSplitLineOnEnter = useCallback(() => {
    const cur = activeEditRef.current
    const root = shadowRootRef.current
    if (!cur || !root) return
    const split = extractSplitAtSelection(root, cur.el)
    if (split) {
      const res = splitCanvasLineAtCaret(latestMdRef.current, cur.line, split.beforeMd, split.afterMd, cur.flexCol)
      if (res.md !== latestMdRef.current) {
        applyStructuralMdUpdate(res.md, { line: res.nextLineIdx, selectMode: res.selectAll ? 'all' : 'start' })
        return
      }
      if (!split.beforeMd && /^\s*#{1,6}\s+/.test(latestMdRef.current.split('\n')[cur.line] ?? '')) {
        return
      }
    }
    handleInsertLineFromCanvas()
  }, [applyStructuralMdUpdate, handleInsertLineFromCanvas])

  const handleMoveBlockFromCanvas = useCallback(
    (delta: -1 | 1) => {
      const cur = activeEditRef.current
      if (!cur) return
      const modCtx = !cur.isHr && cur.col === undefined ? getActiveModuleCtx(cur.el) : null
      if (modCtx && onMoveModuleRef.current) {
        const nextIdx = modCtx.idx + delta
        if (nextIdx < 0 || nextIdx >= modCtx.total) return
        commitActiveEdit()
        activeEditRef.current = null
        toolbarPointerActiveRef.current = false
        cur.el.removeAttribute('contenteditable')
        cur.el.removeAttribute('data-cv-editing')
        cur.el.removeAttribute('spellcheck')
        cur.el.removeAttribute('tabindex')
        setActiveTextEdit(null)
        setLinkPopoverOpen(false)
        setLinkError('')
        setInsertMenuOpen(false)
        setColDistOpen(false)
        savedRangeRef.current = null
        lastSelfMdRef.current = null
        pendingFocusRef.current = null
        pendingModuleFocusRef.current = { moduleIdx: nextIdx }
        onMoveModuleRef.current(modCtx.idx, delta)
        return
      }
      const committed = cur.isHr ? latestMdRef.current : commitActiveEdit()
      const res = moveCanvasBlock(committed, cur.line, delta)
      if (res.md === committed) return
      applyStructuralMdUpdate(res.md, { line: res.focusLineIdx, selectMode: 'end' })
    },
    [applyStructuralMdUpdate, commitActiveEdit, getActiveModuleCtx],
  )

  const handleDuplicateLineFromCanvas = useCallback(() => {
    const cur = activeEditRef.current
    if (!cur || cur.isHr) return
    const committed = commitActiveEdit()
    const res = duplicateCanvasLine(committed, cur.line)
    if (res.md === committed) return
    applyStructuralMdUpdate(res.md, { line: res.focusLineIdx, selectMode: 'all' })
  }, [applyStructuralMdUpdate, commitActiveEdit])

  const handleDeleteLineFromCanvas = useCallback(
    (allowModuleDelete = false) => {
      const cur = activeEditRef.current
      if (!cur) return
      const modCtx = !cur.isHr && cur.col === undefined ? getActiveModuleCtx(cur.el) : null
      if (modCtx) {
        if (!allowModuleDelete || !onDeleteModuleRef.current) return
        finishTextEdit(false)
        onDeleteModuleRef.current(modCtx.idx, modCtx.title)
        return
      }
      const curMd = latestMdRef.current
      const flexCtx = !cur.isHr && cur.col === undefined ? inspectFlexContext(curMd, cur.line, cur.flexCol) : null
      if (flexCtx) {
        if (flexCtx.kind === 'single-line') {
          const res = removeFlexColumn(curMd, cur.line, cur.flexCol)
          if (res.md === curMd) return
          applyStructuralMdUpdate(
            res.md,
            res.focusLineIdx !== null
              ? { line: res.focusLineIdx, flexCol: res.focusFlexColIdx, selectMode: 'end' }
              : null,
          )
          return
        }
        const colSpec = flexCtx.columns[flexCtx.activeColIdx]
        const nonEmptyInCol = curMd
          .split('\n')
          .slice(colSpec.startLine, colSpec.endLine + 1)
          .filter(l => l.trim()).length
        if (nonEmptyInCol <= 1) {
          const res = removeFlexColumn(curMd, cur.line, cur.flexCol)
          if (res.md === curMd) return
          applyStructuralMdUpdate(
            res.md,
            res.focusLineIdx !== null ? { line: res.focusLineIdx, selectMode: 'end' } : null,
          )
          return
        }
      }
      const { md: nextMd, focusLineIdx } = deleteCanvasEmptyLine(curMd, cur.line)
      if (nextMd === curMd) return
      applyStructuralMdUpdate(nextMd, focusLineIdx !== null ? { line: focusLineIdx, selectMode: 'end' } : null)
    },
    [applyStructuralMdUpdate, finishTextEdit, getActiveModuleCtx],
  )

  const handleFlexDistribution = useCallback(
    (widths: number[], aligns: ColumnAlign[]) => {
      const cur = activeEditRef.current
      if (!cur) return
      const committed = commitActiveEdit()
      const nextMd = setFlexBlockDistribution(committed, cur.line, widths, aligns, cur.flexCol)
      if (nextMd === committed) return
      applyStructuralMdUpdate(nextMd, {
        line: cur.line,
        flexCol: cur.flexCol,
        selectMode: 'keep',
        keepColDistOpen: true,
      })
    },
    [applyStructuralMdUpdate, commitActiveEdit],
  )

  const handleFlexAlign = useCallback(
    (align: ColumnAlign) => {
      const cur = activeEditRef.current
      if (!cur) return
      const committed = commitActiveEdit()
      const nextMd = setFlexColumnStyle(committed, cur.line, { align }, cur.flexCol)
      if (nextMd === committed) return
      applyStructuralMdUpdate(nextMd, { line: cur.line, flexCol: cur.flexCol, selectMode: 'end' })
    },
    [applyStructuralMdUpdate, commitActiveEdit],
  )

  const handleSwapFlexCol = useCallback(
    (delta: -1 | 1) => {
      const cur = activeEditRef.current
      if (!cur) return
      const committed = commitActiveEdit()
      const res = swapFlexColumn(committed, cur.line, delta, cur.flexCol)
      if (res.md === committed) return
      applyStructuralMdUpdate(res.md, {
        line: res.focusLineIdx,
        flexCol: res.focusFlexColIdx,
        selectMode: 'end',
      })
    },
    [applyStructuralMdUpdate, commitActiveEdit],
  )

  const handleTabFlexCol = useCallback(
    (delta: -1 | 1): boolean => {
      const cur = activeEditRef.current
      if (!cur || cur.isHr || cur.col !== undefined) return false
      const committed = commitActiveEdit()
      const target = getAdjacentFlexColTarget(committed, cur.line, delta, cur.flexCol)
      if (!target) return false
      const sel =
        target.flexColIdx !== undefined
          ? `[data-md-line="${target.lineIdx}"][data-md-flex-col="${target.flexColIdx}"]`
          : `[data-md-line="${target.lineIdx}"]`
      const targetEl = paperRef.current?.querySelector(sel) as HTMLElement | null
      if (!targetEl || targetEl.querySelector('img[data-cv-avatar="1"]')) return false
      switchingToEditableRef.current = true
      activateTextEdit(targetEl, 'end')
      scheduleClearSwitching()
      return true
    },
    [activateTextEdit, commitActiveEdit, scheduleClearSwitching],
  )

  const handleAddFlexCol = useCallback(() => {
    const cur = activeEditRef.current
    if (!cur) return
    const committed = commitActiveEdit()
    const res = addFlexColumnAfter(committed, cur.line, '职位 / 新列', cur.flexCol)
    if (res.md === committed) return
    applyStructuralMdUpdate(res.md, {
      line: res.focusLineIdx,
      flexCol: res.focusFlexColIdx,
      selectMode: 'all',
    })
  }, [applyStructuralMdUpdate, commitActiveEdit])

  const handleRemoveFlexCol = useCallback(() => {
    const cur = activeEditRef.current
    if (!cur) return
    const committed = commitActiveEdit()
    const res = removeFlexColumn(committed, cur.line, cur.flexCol)
    if (res.md === committed) return
    applyStructuralMdUpdate(
      res.md,
      res.focusLineIdx !== null
        ? { line: res.focusLineIdx, flexCol: res.focusFlexColIdx, selectMode: 'end' }
        : null,
    )
  }, [applyStructuralMdUpdate, commitActiveEdit])

  const handleTableAlign = useCallback(
    (align: ColumnAlign) => {
      const cur = activeEditRef.current
      if (!cur || cur.col === undefined) return
      const committed = commitActiveEdit()
      const nextMd = setTableColumnAlign(committed, cur.line, cur.col, align)
      if (nextMd === committed) return
      applyStructuralMdUpdate(nextMd, { line: cur.line, col: cur.col, selectMode: 'end' })
    },
    [applyStructuralMdUpdate, commitActiveEdit],
  )

  const handleAddTableCol = useCallback(() => {
    const cur = activeEditRef.current
    if (!cur || cur.col === undefined) return
    const committed = commitActiveEdit()
    const res = addTableColumnAfter(committed, cur.line, cur.col)
    if (res.md === committed) return
    applyStructuralMdUpdate(res.md, { line: res.focusLineIdx, col: res.focusColIdx, selectMode: 'all' })
  }, [applyStructuralMdUpdate, commitActiveEdit])

  const handleRemoveTableCol = useCallback(() => {
    const cur = activeEditRef.current
    if (!cur || cur.col === undefined) return
    const committed = commitActiveEdit()
    const res = removeTableColumn(committed, cur.line, cur.col)
    if (res.md === committed) return
    applyStructuralMdUpdate(res.md, { line: res.focusLineIdx, col: res.focusColIdx, selectMode: 'end' })
  }, [applyStructuralMdUpdate, commitActiveEdit])

  const handleAddTableRow = useCallback(() => {
    const cur = activeEditRef.current
    if (!cur) return
    const committed = commitActiveEdit()
    const res = addTableRowAfter(committed, cur.line)
    if (res.md === committed) return
    applyStructuralMdUpdate(res.md, { line: res.focusLineIdx, col: res.focusColIdx, selectMode: 'all' })
  }, [applyStructuralMdUpdate, commitActiveEdit])

  const handleRemoveTableRow = useCallback(() => {
    const cur = activeEditRef.current
    if (!cur) return
    const committed = commitActiveEdit()
    const res = removeTableRow(committed, cur.line)
    if (res.md === committed) return
    applyStructuralMdUpdate(
      res.md,
      res.focusLineIdx !== null ? { line: res.focusLineIdx, col: 0, selectMode: 'end' } : null,
    )
  }, [applyStructuralMdUpdate, commitActiveEdit])

  const handleInsertSnippetAtActive = useCallback(
    (snippet: InsertSnippet) => {
      const cur = activeEditRef.current
      const committed = cur ? commitActiveEdit() : latestMdRef.current
      const res = insertSnippetIntoMd(committed, snippet, cur?.line)
      if (res.md === committed) return
      applyStructuralMdUpdate(res.md, {
        line: res.focusLineIdx,
        col: snippet.id.startsWith('table-') ? 0 : undefined,
        selectMode: 'all',
      })
    },
    [applyStructuralMdUpdate, commitActiveEdit],
  )

  const applyFormatToActive = useCallback(
    (kind: InlineFormatKind, href?: string): boolean => {
      const cur = activeEditRef.current
      const root = shadowRootRef.current
      if (!cur || !root) return false
      const ok = applyInlineFormatInElement(root, cur.el, kind, href)
      if (ok) {
        commitActiveEdit()
        requestAnimationFrame(measureAndEmit)
      }
      return ok
    },
    [commitActiveEdit, measureAndEmit],
  )

  const canvasHandlersRef = useRef({
    measureAndEmit,
    measureRectInA4,
    activateTextEdit,
    commitActiveEdit,
    finishTextEdit,
    applyFormatToActive,
    handleSplitLineOnEnter,
    handleMoveBlockFromCanvas,
    handleTabFlexCol,
    handleDeleteLineFromCanvas,
    scheduleClearSwitching,
  })
  canvasHandlersRef.current = {
    measureAndEmit,
    measureRectInA4,
    activateTextEdit,
    commitActiveEdit,
    finishTextEdit,
    applyFormatToActive,
    handleSplitLineOnEnter,
    handleMoveBlockFromCanvas,
    handleTabFlexCol,
    handleDeleteLineFromCanvas,
    scheduleClearSwitching,
  }

  useImperativeHandle(
    apiRef,
    () => ({
      paperHTML: () => (paperRef.current ? stripCanvasEditorAttrs(paperRef.current) : ''),
      paperElement: () => paperRef.current,
      measure: compute,
      activeLine: () => activeEditRef.current?.line ?? null,
      focusLine: (line: number, col?: number) => {
        pendingFocusRef.current = { line, col, selectMode: 'all' }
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
      focusModule: (target: FocusModuleTarget) => {
        // 等 2 帧确保 deferredMd 渲染与分页排布落定后再定位聚焦对应模块
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            const paper = paperRef.current
            if (!paper) return
            let el: HTMLElement | null = null
            if (target.header) {
              el = (paper.querySelector('.head-layout') || paper.querySelector('h1')) as HTMLElement | null
            } else {
              const mods = Array.from(paper.querySelectorAll('.resume-module')) as HTMLElement[]
              const cleanTitle = target.title?.trim()
              if (cleanTitle) {
                el =
                  mods.find(
                    m =>
                      m.getAttribute('data-module-title')?.trim() === cleanTitle ||
                      m.querySelector('h2')?.textContent?.trim() === cleanTitle,
                  ) ?? null
              }
              if (!el && typeof target.moduleIdx === 'number' && target.moduleIdx >= 0) {
                el =
                  (paper.querySelector(`.resume-module[data-module-idx="${target.moduleIdx}"]`) as HTMLElement | null) ??
                  mods[target.moduleIdx] ??
                  null
              }
            }
            if (!el) return
            // 清除历史残留的行级 AI 脉冲，避免串扰当前聚焦模块
            for (const stale of Array.from(paper.querySelectorAll('[data-cv-live-pulse="1"], [data-cv-module-focus="1"]'))) {
              stale.removeAttribute('data-cv-live-pulse')
              stale.removeAttribute('data-cv-module-focus')
            }
            if (typeof el.scrollIntoView === 'function') {
              el.scrollIntoView({ behavior: 'smooth', block: target.pulse === false ? 'nearest' : 'center' })
            }
            if (target.pulse !== false) {
              void el.offsetWidth
              el.setAttribute('data-cv-module-focus', '1')
              if (moduleFocusTimerRef.current) clearTimeout(moduleFocusTimerRef.current)
              moduleFocusTimerRef.current = setTimeout(() => {
                el?.removeAttribute('data-cv-module-focus')
                moduleFocusTimerRef.current = null
              }, 1500)
            }
          })
        })
      },
      inspectElements: () => {
        const paper = paperRef.current
        const out: Partial<Record<ElementStyleKey, InspectedElementInfo>> = {}
        if (!paper) return out
        for (const spec of ELEMENT_STYLE_SPECS) {
          const el = paper.querySelector(spec.selector) as HTMLElement | null
          if (!el) {
            out[spec.key] = { present: false, mt: 0, mb: 0, fs: 14, ls: 0 }
            continue
          }
          let mt = 0
          let mb = 0
          let fs = 14
          let ls = 0
          try {
            const cs = window.getComputedStyle(el)
            mt = Math.round(Number.parseFloat(cs.marginTop) || 0)
            mb = Math.round(Number.parseFloat(cs.marginBottom) || 0)
            fs = Number((Number.parseFloat(cs.fontSize) || 14).toFixed(1))
            if (cs.letterSpacing && cs.letterSpacing !== 'normal') {
              ls = Number((Number.parseFloat(cs.letterSpacing) || 0).toFixed(2))
            }
          } catch {
            // fallback in non-browser tests
          }
          out[spec.key] = { present: true, mt, mb, fs, ls }
        }
        return out
      },
      setBoxSelectMode: (on: boolean) => {
        if (on && activeEditRef.current) finishTextEdit(true)
        setBoxDraft(null)
        setBoxSelectMode(on)
      },
    }),
    [activateTextEdit, compute, finishTextEdit],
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
      cssReadyRef.current = true
      setCssReady(true)
    } else {
      cssReadyRef.current = false
      setCssReady(false)
      void loadSkinBundle(skinCss)
        .then(css => {
          if (cancelled) return
          bundleStyle.textContent = css
          cssReadyRef.current = true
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
              cssReadyRef.current = true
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

    // 画布文字所改即所得交互代理（mousedown 立即切换编辑态：单击直接切行 + 精确落点光标 + 一次拖拽即选字）
    const onPaperMouseDown = (e: MouseEvent) => {
      if (!canEditCanvas || e.button !== 0) return
      if (dragRef.current || Date.now() - lastDragEndAtRef.current < 160) return
      const rawTarget = e.target as HTMLElement | null
      if (!rawTarget) return
      const editable = rawTarget.closest('[data-md-line]') as HTMLElement | null
      if (!editable || editable.querySelector('img[data-cv-avatar="1"]')) return
      if (activeEditRef.current?.el === editable) return
      switchingToEditableRef.current = true
      // 不调用 el.focus() 强抢焦点，让浏览器本次原生 mousedown 直接把光标精准落到点击字符位置
      canvasHandlersRef.current.activateTextEdit(editable, 'keep', false)
      canvasHandlersRef.current.scheduleClearSwitching()
    }

    const onPaperClick = (e: MouseEvent) => {
      if (!canEditCanvas) return
      if (dragRef.current || Date.now() - lastDragEndAtRef.current < 160) {
        e.preventDefault()
        e.stopPropagation()
        return
      }
      const rawTarget = e.target as HTMLElement | null
      if (!rawTarget) return
      if (rawTarget.closest('a')) e.preventDefault()
      const editable = rawTarget.closest('[data-md-line]') as HTMLElement | null
      if (!editable || editable.querySelector('img[data-cv-avatar="1"]')) return
      e.stopPropagation()
      if (activeEditRef.current?.el !== editable) {
        canvasHandlersRef.current.activateTextEdit(editable, 'keep', true)
      } else if (document.activeElement !== host.current) {
        editable.focus()
      }
    }

    const onPaperInput = () => {
      if (!activeEditRef.current || composingRef.current) return
      canvasHandlersRef.current.commitActiveEdit()
      requestAnimationFrame(() => canvasHandlersRef.current.measureAndEmit())
    }

    const onCompositionStart = () => {
      composingRef.current = true
    }

    const onCompositionEnd = () => {
      composingRef.current = false
      if (!activeEditRef.current) return
      canvasHandlersRef.current.commitActiveEdit()
      requestAnimationFrame(() => canvasHandlersRef.current.measureAndEmit())
    }

    const onPaperKeyDown = (e: KeyboardEvent) => {
      const cur = activeEditRef.current
      if (!cur) return
      if (e.isComposing || composingRef.current) return

      if (e.key === 'Escape') {
        e.preventDefault()
        canvasHandlersRef.current.finishTextEdit(true)
        return
      }
      if (e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
        e.preventDefault()
        canvasHandlersRef.current.handleMoveBlockFromCanvas(e.key === 'ArrowUp' ? -1 : 1)
        return
      }
      if (e.key === 'Tab' && cur.col === undefined && !cur.isHr) {
        if (canvasHandlersRef.current.handleTabFlexCol(e.shiftKey ? -1 : 1)) {
          e.preventDefault()
          return
        }
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b' && !cur.isHr) {
        e.preventDefault()
        canvasHandlersRef.current.applyFormatToActive('strong')
        return
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'i' && !cur.isHr) {
        e.preventDefault()
        canvasHandlersRef.current.applyFormatToActive('i')
        return
      }
      if (e.key === 'Enter' && !e.shiftKey && !cur.isHr) {
        e.preventDefault()
        if (cur.col !== undefined) {
          canvasHandlersRef.current.finishTextEdit(true)
        } else {
          canvasHandlersRef.current.handleSplitLineOnEnter()
        }
        return
      }
      if ((e.key === 'Backspace' || (cur.isHr && e.key === 'Delete')) && cur.col === undefined) {
        if (cur.isHr || !serializeEditableDomToMd(cur.el).trim()) {
          e.preventDefault()
          canvasHandlersRef.current.handleDeleteLineFromCanvas(false)
        }
      }
    }

    const onPaperSelectionSync = () => {
      const cur = activeEditRef.current
      const root = shadowRootRef.current
      if (!cur || cur.isHr || !root) {
        setCanvasSelBubble(null)
        return
      }
      const sr = root as ShadowRoot & { getSelection?: () => Selection | null }
      const sel = sr.getSelection?.() ?? window.getSelection()
      if (!sel || sel.isCollapsed || sel.rangeCount === 0) {
        setCanvasSelBubble(null)
        return
      }
      const range = sel.getRangeAt(0)
      if (!cur.el.contains(range.commonAncestorContainer)) {
        setCanvasSelBubble(null)
        return
      }
      const txt = sel.toString().trim()
      if (!txt) {
        setCanvasSelBubble(null)
        return
      }
      const rect = range.getBoundingClientRect()
      if (!rect || (rect.width === 0 && rect.height === 0)) {
        setCanvasSelBubble(null)
        return
      }
      const enclosingMod = cur.el.closest('.resume-module') as HTMLElement | null
      const resolvedSectionTitle =
        enclosingMod?.getAttribute('data-module-title')?.trim() ||
        enclosingMod?.querySelector('h2')?.textContent?.trim() ||
        undefined
      setCanvasSelBubble({
        text: txt.slice(0, 1500),
        line: cur.line + 1,
        sectionTitle: resolvedSectionTitle,
        anchor: {
          top: rect.top,
          bottom: rect.bottom,
          left: rect.left + rect.width / 2,
        },
      })
    }

    const onPaperFocusOut = (e: FocusEvent) => {
      if (!activeEditRef.current) return
      if (
        linkPopoverOpenRef.current ||
        colDistOpenRef.current ||
        aiBarOpenRef.current ||
        commentBarOpenRef.current ||
        toolbarPointerActiveRef.current ||
        switchingToEditableRef.current
      ) {
        return
      }
      const related = e.relatedTarget as HTMLElement | null
      if (
        related &&
        (paper.contains(related) ||
          toolbarRef.current?.contains(related) ||
          Boolean(related.closest?.('[data-cv-selection-bubble="1"]')))
      ) {
        return
      }
      canvasHandlersRef.current.finishTextEdit(true)
    }

    const onPaperMouseMove = (e: MouseEvent) => {
      if (!showModuleHover || dragRef.current || activeEditRef.current) return
      const rawTarget = e.target as HTMLElement | null
      const modEl = rawTarget?.closest('.resume-module') as HTMLElement | null
      if (!modEl) {
        setHoveredModule(prev => (prev ? null : prev))
        return
      }
      const rawIdx = modEl.getAttribute('data-module-idx')
      const idx = rawIdx !== null ? Number(rawIdx) : -1
      if (!Number.isInteger(idx) || idx < 0) return
      const rect = canvasHandlersRef.current.measureRectInA4(modEl)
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
      if (dragRef.current || Date.now() - lastDragEndAtRef.current < 160) return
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
      paper.addEventListener('mousedown', onPaperMouseDown)
      paper.addEventListener('click', onPaperClick)
      paper.addEventListener('mouseup', onPaperSelectionSync)
      paper.addEventListener('keyup', onPaperSelectionSync)
      paper.addEventListener('input', onPaperInput)
      paper.addEventListener('compositionstart', onCompositionStart)
      paper.addEventListener('compositionend', onCompositionEnd)
      paper.addEventListener('keydown', onPaperKeyDown)
      paper.addEventListener('focusout', onPaperFocusOut)
    }
    if (showModuleHover) {
      paper.addEventListener('mousemove', onPaperMouseMove)
      paper.addEventListener('click', onModuleSyncClick)
    }

    let rafId = 0
    const ro = new ResizeObserver(() => {
      if (layoutGuardRef.current) return
      cancelAnimationFrame(rafId)
      rafId = requestAnimationFrame(() => canvasHandlersRef.current.measureAndEmit())
    })
    ro.observe(paper)
    return () => {
      cancelled = true
      if (fallbackTimer) clearTimeout(fallbackTimer)
      cancelAnimationFrame(rafId)
      ro.disconnect()
      if (canEditCanvas) {
        paper.removeEventListener('mousedown', onPaperMouseDown)
        paper.removeEventListener('click', onPaperClick)
        paper.removeEventListener('mouseup', onPaperSelectionSync)
        paper.removeEventListener('keyup', onPaperSelectionSync)
        paper.removeEventListener('input', onPaperInput)
        paper.removeEventListener('compositionstart', onCompositionStart)
        paper.removeEventListener('compositionend', onCompositionEnd)
        paper.removeEventListener('keydown', onPaperKeyDown)
        paper.removeEventListener('focusout', onPaperFocusOut)
      }
      if (showModuleHover) {
        paper.removeEventListener('mousemove', onPaperMouseMove)
        paper.removeEventListener('click', onModuleSyncClick)
      }
      activeEditRef.current = null
      paperRef.current = null
      extraStyleRef.current = null
      shadowRootRef.current = null
    }
  }, [skinCss, canEditCanvas, showModuleHover])

  // 渲染 Markdown + 统一头像/图片契约（正在画布原位输入时跳过全量 innerHTML 覆盖，保持光标与中文输入法丝滑不跳动）
  useEffect(() => {
    const paper = paperRef.current
    if (!paper) return
    if (
      activeEditRef.current &&
      paper.contains(activeEditRef.current.el) &&
      lastSelfMdRef.current === deferredMd
    ) {
      const id = requestAnimationFrame(measureAndEmit)
      return () => cancelAnimationFrame(id)
    }

    lastSelfMdRef.current = null
    const preserveColDist = Boolean(pendingFocusRef.current?.keepColDistOpen)
    activeEditRef.current = null
    if (!preserveColDist) setActiveTextEdit(null)
    const imgCleanups: Array<() => void> = []
    let focusRafId = 0
    try {
      paper.innerHTML = convertResumeDOM(
        deferredMd,
        document,
        needsSourceMap ? { sourceMap: true } : undefined,
      ).innerHTML
      applyPaperStyle(paper, seed, optsRef.current)
      applyAvatarToPaper(paper, seed, optsRef.current, photo || '')
      applyInlineImagesToPaper(paper, seed, optsRef.current)
      setErr('')

      for (const img of Array.from(paper.querySelectorAll('img'))) {
        if (!img.complete) {
          const onLoad = () => requestAnimationFrame(measureAndEmit)
          img.addEventListener('load', onLoad, { once: true })
          imgCleanups.push(() => img.removeEventListener('load', onLoad))
        }
      }

      if (pendingModuleFocusRef.current && canEditCanvas) {
        const pendingMod = pendingModuleFocusRef.current
        pendingModuleFocusRef.current = null
        focusRafId = requestAnimationFrame(() => {
          const targetEl = paper.querySelector(
            `.resume-module[data-module-idx="${pendingMod.moduleIdx}"] > h2[data-md-line]`,
          ) as HTMLElement | null
          if (targetEl) {
            targetEl.scrollIntoView({ block: 'nearest' })
            activateTextEdit(targetEl, 'end')
          }
        })
      } else if (pendingFocusRef.current && canEditCanvas) {
        const pending = pendingFocusRef.current
        pendingFocusRef.current = null
        focusRafId = requestAnimationFrame(() => {
          const sel =
            pending.flexCol !== undefined
              ? `[data-md-line="${pending.line}"][data-md-flex-col="${pending.flexCol}"]`
              : pending.col !== undefined
                ? `[data-md-line="${pending.line}"][data-md-col="${pending.col}"]`
                : `[data-md-line="${pending.line}"]`
          const targetEl = paper.querySelector(sel) as HTMLElement | null
          if (targetEl) {
            targetEl.scrollIntoView({ block: 'nearest' })
            // 列宽分配面板保持开启时不抢走其输入框焦点
            activateTextEdit(targetEl, pending.selectMode, !pending.keepColDistOpen)
            if (pending.keepColDistOpen) setColDistOpen(true)
          }
        })
      }

      const id = requestAnimationFrame(measureAndEmit)
      return () => {
        cancelAnimationFrame(id)
        if (focusRafId) cancelAnimationFrame(focusRafId)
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
    imagesOptsKey,
    opts.atsBlind,
    canEditCanvas,
    needsSourceMap,
    measureAndEmit,
    activateTextEdit,
  ])

  // 顶置工具栏浮层（插入菜单 / 列宽面板 / 链接栏）外部点击自动关闭与 Escape 退出，避免焦点滞留孤儿编辑态
  useEffect(() => {
    if (!insertMenuOpen && !colDistOpen && !linkPopoverOpen) return
    const onDocPointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null
      if (!target) return
      if (toolbarRef.current?.contains(target)) return
      if (host.current?.contains(target)) {
        setInsertMenuOpen(false)
        setColDistOpen(false)
        setLinkPopoverOpen(false)
        setLinkError('')
        return
      }
      setInsertMenuOpen(false)
      setColDistOpen(false)
      setLinkPopoverOpen(false)
      setLinkError('')
      savedRangeRef.current = null
      if (activeEditRef.current) {
        canvasHandlersRef.current.finishTextEdit(true)
      }
    }
    const onDocKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.preventDefault()
      setInsertMenuOpen(false)
      setColDistOpen(false)
      setLinkPopoverOpen(false)
      setLinkError('')
      savedRangeRef.current = null
      if (activeEditRef.current) {
        requestAnimationFrame(() => activeEditRef.current?.el.focus())
      }
    }
    document.addEventListener('pointerdown', onDocPointerDown)
    document.addEventListener('keydown', onDocKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onDocPointerDown)
      document.removeEventListener('keydown', onDocKeyDown)
    }
  }, [insertMenuOpen, colDistOpen, linkPopoverOpen])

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
  }, [targetPages, cssReady, effectiveZoom, paperView, measureAndEmit])

  // Agent 实时修改行电光蓝高亮脉冲与自动平滑滚动定位（严格按 highlightKey 一次性消费，绝不在用户后续编辑 md 时重复触发旧高亮）
  useEffect(() => {
    const paper = paperRef.current
    if (!paper) return
    if (!highlightKey || !highlightLines?.length) {
      for (const el of Array.from(paper.querySelectorAll('[data-cv-live-pulse="1"]'))) {
        el.removeAttribute('data-cv-live-pulse')
      }
      return
    }
    if (highlightKey === lastAppliedHighlightKeyRef.current) return
    // 等 deferredMd 追上当前 md 再消费，确保新行号已写入 Shadow DOM
    if (deferredMd !== latestMdRef.current) return
    lastAppliedHighlightKeyRef.current = highlightKey

    let timer: ReturnType<typeof setTimeout> | undefined
    const rafId = requestAnimationFrame(() => {
      const livePaper = paperRef.current
      if (!livePaper) return
      const prev = livePaper.querySelectorAll('[data-cv-live-pulse="1"]')
      for (const el of prev) el.removeAttribute('data-cv-live-pulse')

      const targets: HTMLElement[] = []
      for (const ln of highlightLines) {
        const matched = livePaper.querySelectorAll(`[data-md-line="${ln}"]`)
        for (const el of matched) {
          const hm = el as HTMLElement
          hm.setAttribute('data-cv-live-pulse', '1')
          targets.push(hm)
        }
      }
      if (targets.length > 0) {
        const container = containerRef.current
        if (container) {
          const cRect = container.getBoundingClientRect()
          const eRect = targets[0].getBoundingClientRect()
          const desiredTop = Math.max(
            0,
            container.scrollTop + (eRect.top - cRect.top) - Math.round(cRect.height * 0.22),
          )
          if (typeof container.scrollTo === 'function') {
            container.scrollTo({ top: desiredTop, behavior: 'smooth' })
          } else {
            container.scrollTop = desiredTop
          }
        } else if (typeof targets[0].scrollIntoView === 'function') {
          targets[0].scrollIntoView({ behavior: 'smooth', block: 'nearest' })
        }
      }
      timer = setTimeout(() => {
        for (const hm of targets) hm.removeAttribute('data-cv-live-pulse')
      }, 2300)
    })
    return () => {
      cancelAnimationFrame(rafId)
      if (timer) clearTimeout(timer)
    }
  }, [highlightKey, highlightLines, deferredMd])

  // 持续淡晴蓝高亮左侧正在联动的分块范围（点击切换分块或分支时实时更新）
  const activeBlockLinesSig = activeBlockLines?.join(',') ?? ''
  useEffect(() => {
    const paper = paperRef.current
    if (!paper) return
    const rafId = requestAnimationFrame(() => {
      const livePaper = paperRef.current
      if (!livePaper) return
      for (const el of Array.from(livePaper.querySelectorAll('[data-cv-active-block="1"]'))) {
        el.removeAttribute('data-cv-active-block')
      }
      if (!activeBlockLines?.length) return
      for (const ln of activeBlockLines) {
        const matched = livePaper.querySelectorAll(`[data-md-line="${ln}"]`)
        for (const el of matched) {
          ;(el as HTMLElement).setAttribute('data-cv-active-block', '1')
        }
      }
    })
    return () => cancelAnimationFrame(rafId)
  }, [activeBlockLinesSig, activeBlockLines, deferredMd])

  useEffect(() => {
    return () => {
      if (moduleFocusTimerRef.current) clearTimeout(moduleFocusTimerRef.current)
    }
  }, [])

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

  const findLiveImageEl = useCallback((cur: ActiveDrag): HTMLImageElement | null => {
    const paper = paperRef.current
    if (!paper) return null
    if (cur.target === 'avatar') {
      return paper.querySelector('img[data-cv-avatar="1"]') as HTMLImageElement | null
    }
    for (const img of Array.from(paper.querySelectorAll('img'))) {
      if (img.getAttribute('data-cv-img-key') === cur.canonicalKey) {
        return img as HTMLImageElement
      }
    }
    return null
  }, [])

  const applyDragCoords = useCallback(
    (clientX: number, clientY: number) => {
      const cur = dragRef.current
      if (!cur) return
      const dx = (clientX - cur.startClientX) / cur.scaleX
      const dy = (clientY - cur.startClientY) / cur.scaleX
      const threshold = cur.target === 'inline' && cur.mode === 'move' ? 5 : 2
      if (!cur.moved && Math.hypot(dx, dy) < threshold) return

      const dim = paperDimRef.current
      const paperMaxH = Math.max(dim.heightPx, metricsRef.current.contentHeightPx)
      let next: ActiveDrag

      if (cur.target === 'avatar') {
        if (cur.mode === 'move') {
          const maxX = Math.max(0, Math.min(750, dim.widthPx - cur.originWidth))
          const maxY = Math.max(0, Math.min(1080, paperMaxH - cur.originHeight))
          const left = Math.round(clamp(cur.originLeft + dx, 0, maxX))
          const top = Math.round(clamp(cur.originTop + dy, 0, maxY))
          next = { ...cur, left, top, moved: true }
          const avatarEl = findLiveImageEl(cur)
          if (avatarEl && avatarEl.style.position === 'absolute') {
            avatarEl.style.left = `${left}px`
            avatarEl.style.top = `${top}px`
          }
        } else {
          const hnd = cur.handle ?? 'se'
          const sx = hnd.includes('e') ? 1 : -1
          const sy = hnd.includes('s') ? 1 : -1
          const ratio = cur.shape === 'circle' ? 1 : 1.25
          // 沿宽高比对角线连续投影，360° 无突变跳变
          const projDw = (dx * sx + dy * sy * ratio) / (1 + ratio * ratio)
          const width = Math.round(clamp(cur.originWidth + projDw, 48, 220))
          const height = cur.shape === 'circle' ? width : Math.round(width * 1.25)
          const left = cur.isFloating && sx === -1 ? Math.round(clamp(cur.originLeft + (cur.originWidth - width), 0, 750)) : cur.originLeft
          const top = cur.isFloating && sy === -1 ? Math.round(clamp(cur.originTop + (cur.originHeight - height), 0, 1080)) : cur.originTop
          next = { ...cur, left, top, width, height, moved: true }
          const avatarEl = findLiveImageEl(cur)
          if (avatarEl) {
            avatarEl.style.width = `${width}px`
            avatarEl.style.height = `${height}px`
            if (cur.isFloating && avatarEl.style.position === 'absolute') {
              avatarEl.style.left = `${left}px`
              avatarEl.style.top = `${top}px`
            }
          }
        }
      } else if (cur.mode === 'move') {
        const maxX = Math.max(0, Math.min(780, dim.widthPx - Math.min(cur.originWidth, dim.widthPx)))
        const maxY = Math.max(0, Math.min(3300, paperMaxH - Math.min(cur.originHeight, dim.heightPx)))
        const left = Math.round(clamp(cur.originLeft + dx, 0, maxX))
        const top = Math.round(clamp(cur.originTop + dy, 0, maxY))
        next = { ...cur, left, top, moved: true }
        const imgEl = findLiveImageEl(cur)
        if (imgEl && imgEl.style.position === 'absolute') {
          imgEl.style.left = `${left}px`
          imgEl.style.top = `${top}px`
        }
      } else {
        const hnd = cur.handle ?? 'se'
        const sx = hnd.includes('e') ? 1 : -1
        const sy = hnd.includes('s') ? 1 : -1
        const ratio = Math.max(0.2, Math.min(4, cur.naturalRatio || 1))
        const projDw = (dx * sx + dy * sy * ratio) / (1 + ratio * ratio)
        const width = Math.round(clamp(cur.originWidth + projDw, 40, 720))
        const height = Math.max(16, Math.round(width * cur.naturalRatio))
        const left = cur.isFloating && sx === -1 ? Math.round(clamp(cur.originLeft + (cur.originWidth - width), 0, 780)) : cur.originLeft
        const top = cur.isFloating && sy === -1 ? Math.round(clamp(cur.originTop + (cur.originHeight - height), 0, 3300)) : cur.originTop
        next = { ...cur, left, top, width, height, moved: true }
        const imgEl = findLiveImageEl(cur)
        if (imgEl) {
          imgEl.style.width = `${width}px`
          imgEl.style.height = 'auto'
          if (cur.isFloating && imgEl.style.position === 'absolute') {
            imgEl.style.left = `${left}px`
            imgEl.style.top = `${top}px`
          }
        }
      }

      dragRef.current = next
      setDrag(next)
    },
    [findLiveImageEl],
  )

  const commitFinishImageDrag = useCallback(() => {
    if (dragRafRef.current) {
      cancelAnimationFrame(dragRafRef.current)
      dragRafRef.current = 0
    }
    if (pendingPointerRef.current) {
      const pt = pendingPointerRef.current
      pendingPointerRef.current = null
      applyDragCoords(pt.clientX, pt.clientY)
    }
    const cur = dragRef.current
    if (!cur) return
    paperRef.current?.removeAttribute('data-cv-dragging')
    lastDragEndAtRef.current = Date.now()
    dragRef.current = null
    setDrag(null)

    if (!cur.moved) return
    if (cur.target === 'avatar') {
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
          ...(cur.isFloating ? { floating: true, left: clamp(cur.left, 0, 750), top: clamp(cur.top, 0, 1080) } : {}),
          width: clamp(cur.width, 48, 220),
          shape: prevAvatar.shape ?? cur.shape,
        })
      }
      return
    }

    const prevImg = optsRef.current.images?.[cur.canonicalKey] ?? {}
    if (cur.mode === 'move') {
      onInlineImageConfigChangeRef.current?.(cur.canonicalKey, {
        ...prevImg,
        placement: cur.placement === 'watermark' ? 'watermark' : 'floating',
        left: clamp(cur.left, 0, 780),
        top: clamp(cur.top, 0, 3300),
        width: clamp(prevImg.width ?? cur.originWidth, 40, 720),
      })
    } else {
      onInlineImageConfigChangeRef.current?.(cur.canonicalKey, {
        ...prevImg,
        ...(cur.isFloating ? { left: clamp(cur.left, 0, 780), top: clamp(cur.top, 0, 3300) } : {}),
        width: clamp(cur.width, 40, 720),
      })
    }
  }, [applyDragCoords])

  const isDraggingAny = Boolean(drag)
  // 窗口级全局拖拽追踪：彻底避免句柄重渲染失焦、光标移出图片脱轨以及底层文字块触发 hover/click
  useEffect(() => {
    if (!isDraggingAny) return
    const onMove = (ev: PointerEvent) => {
      const cur = dragRef.current
      if (!cur || ev.pointerId !== cur.pointerId) return
      ev.preventDefault()
      pendingPointerRef.current = { clientX: ev.clientX, clientY: ev.clientY }
      if (!dragRafRef.current) {
        dragRafRef.current = requestAnimationFrame(() => {
          dragRafRef.current = 0
          const pt = pendingPointerRef.current
          if (!pt) return
          pendingPointerRef.current = null
          applyDragCoords(pt.clientX, pt.clientY)
        })
      }
    }
    const onUp = (ev: PointerEvent) => {
      const cur = dragRef.current
      if (!cur || ev.pointerId !== cur.pointerId) return
      ev.preventDefault()
      commitFinishImageDrag()
    }
    const onBlur = () => commitFinishImageDrag()
    window.addEventListener('pointermove', onMove, { passive: false })
    window.addEventListener('pointerup', onUp, { passive: false })
    window.addEventListener('pointercancel', onUp, { passive: false })
    window.addEventListener('blur', onBlur)
    return () => {
      if (dragRafRef.current) {
        cancelAnimationFrame(dragRafRef.current)
        dragRafRef.current = 0
      }
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
      window.removeEventListener('blur', onBlur)
    }
  }, [isDraggingAny, applyDragCoords, commitFinishImageDrag])

  const startImagePointer = (
    e: ReactPointerEvent<HTMLElement>,
    box: CanvasImageBox,
    mode: 'move' | 'resize',
    handle?: ResizeCorner,
  ) => {
    if (!interactive || e.button !== 0) return
    e.preventDefault()
    e.stopPropagation()
    if (activeEditRef.current) finishTextEdit(true)
    setHoveredModule(null)
    setSelectedKey(box.key)
    const scaleX = getPaperScaleX()
    const liveEl = box.isAvatar
      ? (paperRef.current?.querySelector('img[data-cv-avatar="1"]') as HTMLImageElement | null)
      : (Array.from(paperRef.current?.querySelectorAll('img') ?? []).find(
          im => im.getAttribute('data-cv-img-key') === box.canonicalKey,
        ) as HTMLImageElement | undefined) ?? null
    const isFloating = Boolean(liveEl && liveEl.style.position === 'absolute')
    const nextDrag: ActiveDrag = {
      target: box.isAvatar ? 'avatar' : 'inline',
      boxKey: box.key,
      canonicalKey: box.canonicalKey,
      placement: box.placement,
      isFloating,
      naturalRatio: box.naturalRatio,
      mode,
      handle,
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
    paperRef.current?.setAttribute('data-cv-dragging', '1')
    dragRef.current = nextDrag
    setDrag(nextDrag)
  }

  const stepZoom = (delta: number) => {
    const next = clamp(Math.round((effectiveZoom + delta) * 100) / 100, MIN_CANVAS_ZOOM, MAX_CANVAS_ZOOM)
    onUserZoomChange?.(next)
  }

  const scaledWidth = Math.round(paperDim.widthPx * effectiveZoom)
  const overTarget = Boolean(targetPages && !metrics.fits)
  const avatarCustomized = Boolean(
    opts.avatar?.floating ||
      opts.avatar?.width !== undefined ||
      opts.avatar?.shape !== undefined ||
      (opts.avatar?.borderWidth !== undefined && opts.avatar.borderWidth > 0) ||
      Boolean(opts.avatar?.shadow && opts.avatar.shadow !== 'none'),
  )

  const openLinkPopover = () => {
    const root = shadowRootRef.current as (ShadowRoot & { getSelection?: () => Selection | null }) | null
    const sel = root?.getSelection?.() ?? window.getSelection()
    if (sel && sel.rangeCount > 0) {
      savedRangeRef.current = sel.getRangeAt(0).cloneRange()
    }
    setInsertMenuOpen(false)
    setColDistOpen(false)
    setLinkError('')
    setLinkDraft('https://')
    setLinkPopoverOpen(true)
  }

  const closeColDistAndRestoreFocus = () => {
    setColDistOpen(false)
    requestAnimationFrame(() => activeEditRef.current?.el.focus())
  }

  const closeLinkPopoverAndRestoreFocus = () => {
    savedRangeRef.current = null
    setLinkError('')
    setLinkPopoverOpen(false)
    requestAnimationFrame(() => activeEditRef.current?.el.focus())
  }

  const commitLinkPopover = () => {
    const cur = activeEditRef.current
    const root = shadowRootRef.current
    if (!cur || !root || !savedRangeRef.current) {
      setLinkError('请先选中要添加链接的文字')
      return
    }
    cur.el.focus()
    const sr = root as ShadowRoot & { getSelection?: () => Selection | null }
    const sel = sr.getSelection?.() ?? window.getSelection()
    if (sel) {
      sel.removeAllRanges()
      sel.addRange(savedRangeRef.current)
    }
    const ok = applyFormatToActive('link', linkDraft)
    if (!ok) {
      setLinkError('请输入有效链接（需以 https://、http:// 或 mailto: 开头）')
      return
    }
    savedRangeRef.current = null
    setLinkError('')
    setLinkPopoverOpen(false)
  }

  return (
    <div className="relative h-full flex flex-col overflow-hidden">
      {/* Studio 顶置零遮挡上下文工具栏（画布直改模式专属：绝不覆盖纸张文字，原生适配深/浅双主题） */}
      {canEditCanvas && (
        <div
          ref={toolbarRef}
          role="toolbar"
          aria-label={isZh ? '画布文字与排版工具栏' : 'Canvas text and layout toolbar'}
          className="relative z-30 shrink-0 border-b border-[var(--border-default)] bg-[var(--surface-card)] text-[var(--ink-primary)]"
          onPointerDown={e => {
            e.stopPropagation()
            markToolbarPointerActive()
          }}
        >
          {!activeTextEdit ? (
            <div className="min-h-[38px] px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 text-[11.5px]">
              <div className="flex items-center gap-1.5 text-[var(--ink-secondary)] min-w-0">
                <Icon name="edit" size={12.5} className="text-[var(--accent-fg)] shrink-0" />
                <span className="truncate">
                  {isZh ? (
                    <>
                      点击画布任意文字直接修改 · <span className="font-studio-mono">Alt+↑/↓</span> 移动行 ·{' '}
                      <span className="font-studio-mono">Tab</span> 切多栏
                    </>
                  ) : (
                    <>
                      Click any text on paper to edit · <span className="font-studio-mono">Alt+↑/↓</span> move line ·{' '}
                      <span className="font-studio-mono">Tab</span> switch columns
                    </>
                  )}
                </span>
              </div>
              <button
                type="button"
                aria-expanded={insertMenuOpen}
                onMouseDown={e => e.preventDefault()}
                onClick={() => {
                  setColDistOpen(false)
                  setLinkPopoverOpen(false)
                  setInsertMenuOpen(v => !v)
                }}
                className={`inline-flex items-center gap-1 h-6 px-2 rounded-[var(--radius-sm)] text-[11px] font-medium cursor-pointer transition-colors shrink-0 ${
                  insertMenuOpen
                    ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)]'
                    : 'bg-[var(--surface-subtle)] text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]'
                }`}
              >
                <Icon name="plus" size={11.5} />
                <span>{ec.canvas.addModule}</span>
                <Icon name="chevron-down" size={10.5} />
              </button>
            </div>
          ) : (
            <div>
              {/* 主工具行：格式 / 上下移动 / 增行 / 复制 / 删行 / 一键插入 / 完成 */}
              {activeTextEdit.isHr ? (
                <div className="min-h-[38px] px-2.5 py-1 flex flex-wrap items-center gap-1 text-[11px]">
                  <span className="px-1.5 text-[var(--ink-secondary)] font-medium">{isZh ? '主题分割线' : 'Section divider'}</span>
                  <span className="h-4 w-px bg-[var(--border-default)] mx-0.5" aria-hidden="true" />
                  <button
                    type="button"
                    title="上移分割线（Alt+↑）"
                    aria-label="上移分割线"
                    disabled={!activeTextEdit.canMoveUp}
                    onMouseDown={e => e.preventDefault()}
                    onClick={() => handleMoveBlockFromCanvas(-1)}
                    className="h-6 w-6 rounded-[var(--radius-sm)] flex items-center justify-center text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <Icon name="arrow-up" size={12.5} />
                  </button>
                  <button
                    type="button"
                    title="下移分割线（Alt+↓）"
                    aria-label="下移分割线"
                    disabled={!activeTextEdit.canMoveDown}
                    onMouseDown={e => e.preventDefault()}
                    onClick={() => handleMoveBlockFromCanvas(1)}
                    className="h-6 w-6 rounded-[var(--radius-sm)] flex items-center justify-center text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <Icon name="arrow-down" size={12.5} />
                  </button>
                  <button
                    type="button"
                    onMouseDown={e => e.preventDefault()}
                    onClick={() => handleDeleteLineFromCanvas(true)}
                    className="inline-flex items-center gap-1 h-6 px-2 rounded-[var(--radius-sm)] font-medium text-[var(--status-danger-fg)] hover:bg-[var(--status-danger-bg)] cursor-pointer"
                  >
                    <Icon name="trash" size={11.5} />
                    <span>删除分割线</span>
                  </button>
                  <button
                    type="button"
                    onMouseDown={e => e.preventDefault()}
                    onClick={() => finishTextEdit(true)}
                    className="ml-auto inline-flex items-center gap-0.5 h-6 px-2 rounded-[var(--radius-sm)] font-medium text-[var(--accent-fg)] hover:bg-[var(--accent-soft)] cursor-pointer"
                  >
                    <Icon name="check" size={11.5} />
                    <span>{ec.modals.done}</span>
                  </button>
                </div>
              ) : (
                <div className="min-h-[38px] px-2.5 py-1 flex flex-wrap items-center gap-0.5">
                  <button
                    type="button"
                    title={isZh ? '加粗（选中文字后点击，或 Ctrl+B）' : `${ec.canvas.bold} (Ctrl+B)`}
                    aria-label={ec.canvas.bold}
                    onMouseDown={e => e.preventDefault()}
                    onClick={() => applyFormatToActive('strong')}
                    className="h-6 w-6 rounded-[var(--radius-sm)] flex items-center justify-center text-[var(--ink-secondary)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent-fg)] cursor-pointer"
                  >
                    <Icon name="bold" size={12.5} />
                  </button>
                  <button
                    type="button"
                    title={isZh ? '斜体（选中文字后点击，或 Ctrl+I）' : `${ec.canvas.italic} (Ctrl+I)`}
                    aria-label={ec.canvas.italic}
                    onMouseDown={e => e.preventDefault()}
                    onClick={() => applyFormatToActive('i')}
                    className="h-6 w-6 rounded-[var(--radius-sm)] flex items-center justify-center text-[var(--ink-secondary)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent-fg)] cursor-pointer"
                  >
                    <Icon name="italic" size={12.5} />
                  </button>
                  <button
                    type="button"
                    title={isZh ? '行内代码标签（选中文字后点击）' : 'Inline Code Tag'}
                    aria-label={isZh ? '行内代码' : 'Inline Code'}
                    onMouseDown={e => e.preventDefault()}
                    onClick={() => applyFormatToActive('code')}
                    className="h-6 w-6 rounded-[var(--radius-sm)] flex items-center justify-center text-[var(--ink-secondary)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent-fg)] cursor-pointer"
                  >
                    <Icon name="code" size={12.5} />
                  </button>
                  <button
                    type="button"
                    title={isZh ? '荧光高亮（选中文字后点击）' : 'Highlight'}
                    aria-label={isZh ? '荧光高亮' : 'Highlight'}
                    onMouseDown={e => e.preventDefault()}
                    onClick={() => applyFormatToActive('highlight')}
                    className="h-6 w-6 rounded-[var(--radius-sm)] flex items-center justify-center text-[var(--ink-secondary)] hover:bg-[var(--status-warning-bg)] hover:text-[var(--status-warning-fg)] cursor-pointer"
                  >
                    <Icon name="highlighter" size={12.5} />
                  </button>
                  <button
                    type="button"
                    title={isZh ? '添加超链接（选中文字后点击）' : 'Add Link'}
                    aria-label={isZh ? '添加超链接' : 'Add Link'}
                    aria-expanded={linkPopoverOpen}
                    onMouseDown={e => e.preventDefault()}
                    onClick={openLinkPopover}
                    className={`h-6 w-6 rounded-[var(--radius-sm)] flex items-center justify-center cursor-pointer ${
                      linkPopoverOpen
                        ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)]'
                        : 'text-[var(--ink-secondary)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent-fg)]'
                    }`}
                  >
                    <Icon name="link" size={12.5} />
                  </button>

                  {activeTextEdit.col === undefined && (
                    <>
                      <span className="h-4 w-px bg-[var(--border-default)] mx-1" aria-hidden="true" />
                      <button
                        type="button"
                        title={
                          activeTextEdit.moduleCtx
                            ? isZh
                              ? '上移整块章节（Alt+↑）'
                              : 'Move section up (Alt+↑)'
                            : activeTextEdit.flexCtx
                              ? isZh
                                ? '整行多栏上移（Alt+↑）'
                                : 'Move multi-column row up (Alt+↑)'
                              : isZh
                                ? '上移当前行（Alt+↑）'
                                : 'Move line up (Alt+↑)'
                        }
                        aria-label={isZh ? '上移' : 'Move up'}
                        disabled={!activeTextEdit.canMoveUp}
                        onMouseDown={e => e.preventDefault()}
                        onClick={() => handleMoveBlockFromCanvas(-1)}
                        className="inline-flex items-center gap-0.5 h-6 px-1.5 rounded-[var(--radius-sm)] text-[11px] font-medium text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                      >
                        <Icon name="arrow-up" size={12} />
                        <span className="hidden xl:inline">{isZh ? '上移' : 'Up'}</span>
                      </button>
                      <button
                        type="button"
                        title={
                          activeTextEdit.moduleCtx
                            ? isZh
                              ? '下移整块章节（Alt+↓）'
                              : 'Move section down (Alt+↓)'
                            : activeTextEdit.flexCtx
                              ? isZh
                                ? '整行多栏下移（Alt+↓）'
                                : 'Move multi-column row down (Alt+↓)'
                              : isZh
                                ? '下移当前行（Alt+↓）'
                                : 'Move line down (Alt+↓)'
                        }
                        aria-label={isZh ? '下移' : 'Move down'}
                        disabled={!activeTextEdit.canMoveDown}
                        onMouseDown={e => e.preventDefault()}
                        onClick={() => handleMoveBlockFromCanvas(1)}
                        className="inline-flex items-center gap-0.5 h-6 px-1.5 rounded-[var(--radius-sm)] text-[11px] font-medium text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                      >
                        <Icon name="arrow-down" size={12} />
                        <span className="hidden xl:inline">{isZh ? '下移' : 'Down'}</span>
                      </button>

                      <span className="h-4 w-px bg-[var(--border-default)] mx-1" aria-hidden="true" />
                      <button
                        type="button"
                        title={isZh ? '在下方新增一行（Enter）' : 'Add line below (Enter)'}
                        onMouseDown={e => e.preventDefault()}
                        onClick={handleInsertLineFromCanvas}
                        className="inline-flex items-center gap-0.5 h-6 px-1.5 rounded-[var(--radius-sm)] text-[11px] font-medium text-[var(--ink-secondary)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent-fg)] cursor-pointer"
                      >
                        <Icon name="plus" size={11.5} />
                        <span>{isZh ? '增行' : 'Line'}</span>
                      </button>
                      {!activeTextEdit.moduleCtx && (
                        <button
                          type="button"
                          title={
                            activeTextEdit.flexCtx
                              ? isZh
                                ? '复制整行多栏到下方'
                                : 'Duplicate row below'
                              : isZh
                                ? '复制本行到下方'
                                : 'Duplicate line below'
                          }
                          aria-label={isZh ? '复制当前行' : 'Duplicate line'}
                          onMouseDown={e => e.preventDefault()}
                          onClick={handleDuplicateLineFromCanvas}
                          className="h-6 w-6 rounded-[var(--radius-sm)] flex items-center justify-center text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)] cursor-pointer"
                        >
                          <Icon name="copy" size={11.5} />
                        </button>
                      )}
                      <button
                        type="button"
                        title={
                          activeTextEdit.moduleCtx
                            ? isZh
                              ? '删除整块章节（可 Ctrl+Z 撤销）'
                              : 'Delete section (Ctrl+Z to undo)'
                            : isZh
                              ? '删除本行'
                              : 'Delete line'
                        }
                        aria-label={
                          activeTextEdit.moduleCtx
                            ? isZh
                              ? '删除章节'
                              : 'Delete section'
                            : isZh
                              ? '删除本行'
                              : 'Delete line'
                        }
                        onMouseDown={e => e.preventDefault()}
                        onClick={() => handleDeleteLineFromCanvas(true)}
                        className="h-6 w-6 rounded-[var(--radius-sm)] flex items-center justify-center text-[var(--status-danger-fg)] hover:bg-[var(--status-danger-bg)] cursor-pointer"
                      >
                        <Icon name="trash" size={12} />
                      </button>
                    </>
                  )}

                  <span className="h-4 w-px bg-[var(--border-default)] mx-1" aria-hidden="true" />
                  <button
                    type="button"
                    title={isZh ? '在当前块下方一键插入实习/项目/多栏行/表格/分割线' : 'Insert section, multi-column row, table or divider below'}
                    aria-expanded={insertMenuOpen}
                    onMouseDown={e => e.preventDefault()}
                    onClick={() => {
                      setColDistOpen(false)
                      setLinkPopoverOpen(false)
                      setAiBarOpen(false)
                      setInsertMenuOpen(v => !v)
                    }}
                    className={`inline-flex items-center gap-0.5 h-6 px-1.5 rounded-[var(--radius-sm)] text-[11px] font-medium cursor-pointer ${
                      insertMenuOpen
                        ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)]'
                        : 'text-[var(--ink-secondary)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent-fg)]'
                    }`}
                  >
                    <Icon name="plus" size={11.5} />
                    <span>{isZh ? '插入' : 'Insert'}</span>
                    <Icon name="chevron-down" size={10.5} />
                  </button>

                  {!activeTextEdit.isHr && (
                    <>
                      <span className="h-4 w-px bg-[var(--border-default)] mx-1" aria-hidden="true" />
                      <button
                        type="button"
                        title={isZh ? 'AI 就地润色 / 量化 / 精简 / 翻译当前行，或交给 AI Agent 细改' : 'Polish, quantify, shorten or translate this line with AI'}
                        aria-expanded={aiBarOpen}
                        onMouseDown={e => e.preventDefault()}
                        onClick={() => {
                          setColDistOpen(false)
                          setLinkPopoverOpen(false)
                          setInsertMenuOpen(false)
                          setCommentBarOpen(false)
                          setAiBarErr('')
                          setAiBarPreview('')
                          setAiBarOpen(v => !v)
                        }}
                        className={`inline-flex items-center gap-1 h-6 px-2 rounded-[var(--radius-sm)] text-[11px] font-medium cursor-pointer ${
                          aiBarOpen
                            ? 'bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)]'
                            : 'bg-[var(--accent-soft)] text-[var(--accent-fg)] hover:brightness-95'
                        }`}
                      >
                        <Icon name="sparkles" size={11.5} />
                        <span>{isZh ? 'AI 改这行' : 'AI Rewrite'}</span>
                      </button>
                      {onAddReviewComment && (
                        <button
                          type="button"
                          title={isZh ? 'Codex 风格批注：标注当前行的修改意见，支持先标多处再让 AI Agent 一键批量执行' : 'Add a review comment for AI Agent batch execution'}
                          aria-expanded={commentBarOpen}
                          onMouseDown={e => e.preventDefault()}
                          onClick={() => {
                            setColDistOpen(false)
                            setLinkPopoverOpen(false)
                            setInsertMenuOpen(false)
                            setAiBarOpen(false)
                            setCommentBarOpen(v => !v)
                          }}
                          className={`inline-flex items-center gap-1 h-6 px-2 rounded-[var(--radius-sm)] border text-[11px] font-medium cursor-pointer ${
                            commentBarOpen
                              ? 'border-[var(--brand-ring)] bg-[var(--accent-soft)] text-[var(--accent-fg)]'
                              : 'border-[var(--border-default)] bg-[var(--surface-card)] text-[var(--ink-secondary)] hover:border-[var(--brand-ring)] hover:text-[var(--accent-fg)]'
                          }`}
                        >
                          <Icon name="comment-add" size={11.5} />
                          <span>{ec.canvas.addComment}</span>
                          {pendingCommentCount > 0 && (
                            <span className="px-1 rounded-full bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)] font-studio-mono text-[9.5px] leading-4">
                              {pendingCommentCount}
                            </span>
                          )}
                        </button>
                      )}
                    </>
                  )}

                  {activeTextEdit.moduleCtx && (
                    <span className="hidden lg:inline-flex items-center px-1.5 h-5 rounded-[var(--radius-sm)] bg-[var(--surface-subtle)] text-[10.5px] text-[var(--ink-muted)] ml-1">
                      {isZh ? `章节：${activeTextEdit.moduleCtx.title}` : activeTextEdit.moduleCtx.title}
                    </span>
                  )}

                  <button
                    type="button"
                    title={`${ec.modals.done} (Esc)`}
                    onMouseDown={e => e.preventDefault()}
                    onClick={() => finishTextEdit(true)}
                    className="ml-auto inline-flex items-center gap-0.5 h-6 px-2 rounded-[var(--radius-sm)] text-[11px] font-medium text-[var(--accent-fg)] hover:bg-[var(--accent-soft)] cursor-pointer"
                  >
                    <Icon name="check" size={11.5} />
                    <span>{ec.modals.done}</span>
                  </button>
                </div>
              )}

              {/* 上下文次行 1：多栏排版直控条（列对齐 + 左右换列 + 列宽比例 + 加减列） */}
              {activeTextEdit.flexCtx && (() => {
                const fc = activeTextEdit.flexCtx
                const curCol = fc.columns[fc.activeColIdx]
                return (
                  <div className="flex flex-wrap items-center gap-0.5 px-2.5 py-1 border-t border-[var(--border-default)] bg-[var(--surface-subtle)] text-[11px]">
                    <span className="px-1.5 font-studio-mono text-[10.5px] text-[var(--accent-fg)] font-semibold">
                      {isZh ? `第 ${fc.activeColIdx + 1}/${fc.columns.length} 列` : `Col ${fc.activeColIdx + 1}/${fc.columns.length}`}
                    </span>
                    {(['left', 'center', 'right', 'justify'] as const).map(al => {
                      const active = curCol?.align === al
                      const iconName =
                        al === 'left'
                          ? 'align-left'
                          : al === 'center'
                            ? 'align-center'
                            : al === 'right'
                              ? 'align-right'
                              : 'align-justify'
                      const label =
                        al === 'left'
                          ? ec.canvas.alignLeft
                          : al === 'center'
                            ? ec.canvas.alignCenter
                            : al === 'right'
                              ? ec.canvas.alignRight
                              : ec.canvas.alignJustify
                      return (
                        <button
                          key={al}
                          type="button"
                          title={label}
                          aria-label={label}
                          aria-pressed={active}
                          onMouseDown={e => e.preventDefault()}
                          onClick={() => handleFlexAlign(al)}
                          className={`h-6 w-6 rounded-[var(--radius-sm)] flex items-center justify-center cursor-pointer ${
                            active
                              ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)]'
                              : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
                          }`}
                        >
                          <Icon name={iconName} size={12} />
                        </button>
                      )
                    })}

                    {fc.columns.length >= 2 && (
                      <>
                        <span className="h-3.5 w-px bg-[var(--border-default)] mx-1" aria-hidden="true" />
                        <button
                          type="button"
                          title={isZh ? '本列向左调换' : 'Swap column left'}
                          aria-label={isZh ? '左移当前列' : 'Move column left'}
                          disabled={fc.activeColIdx === 0}
                          onMouseDown={e => e.preventDefault()}
                          onClick={() => handleSwapFlexCol(-1)}
                          className="h-6 w-6 rounded-[var(--radius-sm)] flex items-center justify-center text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                        >
                          <Icon name="arrow-left" size={11.5} />
                        </button>
                        <button
                          type="button"
                          title={isZh ? '本列向右调换' : 'Swap column right'}
                          aria-label={isZh ? '右移当前列' : 'Move column right'}
                          disabled={fc.activeColIdx >= fc.columns.length - 1}
                          onMouseDown={e => e.preventDefault()}
                          onClick={() => handleSwapFlexCol(1)}
                          className="h-6 w-6 rounded-[var(--radius-sm)] flex items-center justify-center text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                        >
                          <Icon name="arrow-right" size={11.5} />
                        </button>

                        <span className="h-3.5 w-px bg-[var(--border-default)] mx-1" aria-hidden="true" />
                        <button
                          type="button"
                          title={isZh ? '自由调整各列宽度比例与逐列对齐' : 'Adjust column widths & alignment'}
                          aria-expanded={colDistOpen}
                          onMouseDown={e => e.preventDefault()}
                          onClick={() => {
                            setInsertMenuOpen(false)
                            setLinkPopoverOpen(false)
                            setAiBarOpen(false)
                            setColDistOpen(v => !v)
                          }}
                          className={`inline-flex items-center gap-1 h-6 px-2 rounded-[var(--radius-sm)] font-studio-mono text-[10.5px] cursor-pointer ${
                            colDistOpen
                              ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)] font-semibold'
                              : 'text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]'
                          }`}
                        >
                          <span>
                            {isZh ? '列宽' : 'Ratio'} {formatRatioSummary(resolveColumnWidths(fc.columns.map(c => c.width), fc.columns.length))}
                          </span>
                          <Icon name="chevron-down" size={10} />
                        </button>
                      </>
                    )}

                    <span className="h-3.5 w-px bg-[var(--border-default)] mx-1" aria-hidden="true" />
                    <button
                      type="button"
                      title={isZh ? '在当前列右侧插入新列（自动平衡列宽与对齐）' : 'Insert column to the right'}
                      onMouseDown={e => e.preventDefault()}
                      onClick={handleAddFlexCol}
                      className="inline-flex items-center gap-0.5 h-6 px-1.5 rounded-[var(--radius-sm)] font-medium text-[var(--accent-fg)] hover:bg-[var(--accent-soft)] cursor-pointer"
                    >
                      <Icon name="plus" size={11} />
                      <span>{isZh ? '加一列' : 'Add Col'}</span>
                    </button>
                    <button
                      type="button"
                      title={isZh ? '删除当前列' : 'Remove column'}
                      onMouseDown={e => e.preventDefault()}
                      onClick={handleRemoveFlexCol}
                      className="inline-flex items-center gap-0.5 h-6 px-1.5 rounded-[var(--radius-sm)] text-[var(--status-danger-fg)] hover:bg-[var(--status-danger-bg)] cursor-pointer"
                    >
                      <span>{isZh ? '删列' : 'Del Col'}</span>
                    </button>
                    <span className="hidden lg:inline ml-auto font-studio-mono text-[10px] text-[var(--ink-muted)]">
                      {isZh ? 'Tab 切列' : 'Tab: Next col'}
                    </span>
                  </div>
                )
              })()}

              {/* 上下文次行 2：GFM 表格直控条（列对齐 + 加减列 + 加减行） */}
              {activeTextEdit.tableCtx && (() => {
                const tc = activeTextEdit.tableCtx
                const curAlign = tc.alignments[tc.activeColIdx]
                return (
                  <div className="flex flex-wrap items-center gap-0.5 px-2.5 py-1 border-t border-[var(--border-default)] bg-[var(--surface-subtle)] text-[11px]">
                    <span className="px-1.5 font-studio-mono text-[10.5px] text-[var(--accent-fg)] font-semibold">
                      {isZh ? `表 · 列 ${tc.activeColIdx + 1}/${tc.colCount}` : `Table · Col ${tc.activeColIdx + 1}/${tc.colCount}`}
                    </span>
                    {(['left', 'center', 'right'] as const).map(al => {
                      const active = curAlign === al
                      const iconName =
                        al === 'left' ? 'align-left' : al === 'center' ? 'align-center' : 'align-right'
                      const label = al === 'left' ? ec.canvas.alignLeft : al === 'center' ? ec.canvas.alignCenter : ec.canvas.alignRight
                      return (
                        <button
                          key={al}
                          type="button"
                          title={label}
                          aria-label={label}
                          aria-pressed={active}
                          onMouseDown={e => e.preventDefault()}
                          onClick={() => handleTableAlign(al)}
                          className={`h-6 w-6 rounded-[var(--radius-sm)] flex items-center justify-center cursor-pointer ${
                            active
                              ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)]'
                              : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
                          }`}
                        >
                          <Icon name={iconName} size={12} />
                        </button>
                      )
                    })}
                    <span className="h-3.5 w-px bg-[var(--border-default)] mx-1" aria-hidden="true" />
                    <button
                      type="button"
                      onMouseDown={e => e.preventDefault()}
                      onClick={handleAddTableCol}
                      className="inline-flex items-center gap-0.5 h-6 px-1.5 rounded-[var(--radius-sm)] font-medium text-[var(--accent-fg)] hover:bg-[var(--accent-soft)] cursor-pointer"
                    >
                      <Icon name="plus" size={11} />
                      <span>{isZh ? '加列' : 'Col'}</span>
                    </button>
                    {tc.colCount > 1 && (
                      <button
                        type="button"
                        onMouseDown={e => e.preventDefault()}
                        onClick={handleRemoveTableCol}
                        className="h-6 px-1.5 rounded-[var(--radius-sm)] text-[var(--status-danger-fg)] hover:bg-[var(--status-danger-bg)] cursor-pointer"
                      >
                        {isZh ? '删列' : 'Del Col'}
                      </button>
                    )}
                    <span className="h-3.5 w-px bg-[var(--border-default)] mx-1" aria-hidden="true" />
                    <button
                      type="button"
                      onMouseDown={e => e.preventDefault()}
                      onClick={handleAddTableRow}
                      className="inline-flex items-center gap-0.5 h-6 px-1.5 rounded-[var(--radius-sm)] font-medium text-[var(--accent-fg)] hover:bg-[var(--accent-soft)] cursor-pointer"
                    >
                      <Icon name="plus" size={11} />
                      <span>{isZh ? '加行' : 'Row'}</span>
                    </button>
                    {!tc.isHeader && tc.sepLine !== null && tc.endLine - tc.sepLine > 1 && (
                      <button
                        type="button"
                        onMouseDown={e => e.preventDefault()}
                        onClick={handleRemoveTableRow}
                        className="h-6 px-1.5 rounded-[var(--radius-sm)] text-[var(--status-danger-fg)] hover:bg-[var(--status-danger-bg)] cursor-pointer"
                      >
                        {isZh ? '删行' : 'Del Row'}
                      </button>
                    )}
                  </div>
                )
              })()}

              {/* 零遮挡内联超链接输入条（紧贴工具栏下沿，绝不遮盖正在编辑的正文） */}
              {linkPopoverOpen && (
                <div className="flex flex-wrap items-center gap-1.5 px-2.5 py-1.5 border-t border-[var(--border-default)] bg-[var(--surface-subtle)]">
                  <Icon name="link" size={12} className="text-[var(--ink-muted)] shrink-0" />
                  <input
                    type="url"
                    autoFocus
                    aria-label={isZh ? '链接地址' : 'Link URL'}
                    placeholder="https://example.com"
                    value={linkDraft}
                    onChange={e => {
                      setLinkDraft(e.target.value)
                      if (linkError) setLinkError('')
                    }}
                    onKeyDown={e => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        commitLinkPopover()
                      } else if (e.key === 'Escape') {
                        e.stopPropagation()
                        closeLinkPopoverAndRestoreFocus()
                      }
                    }}
                    className="h-6 flex-1 min-w-[160px] max-w-[280px] px-2 rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--surface-card)] text-[11.5px] text-[var(--ink-primary)] focus:outline-none focus:border-[var(--brand-ring)]"
                  />
                  <button
                    type="button"
                    onClick={commitLinkPopover}
                    className="h-6 px-2.5 rounded-[var(--radius-sm)] bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)] hover:bg-[var(--action-primary-hover)] text-[11px] font-medium cursor-pointer"
                  >
                    {isZh ? '应用链接' : 'Apply Link'}
                  </button>
                  <button
                    type="button"
                    aria-label={isZh ? '取消链接' : 'Cancel link'}
                    onClick={closeLinkPopoverAndRestoreFocus}
                    className="h-6 w-6 rounded-[var(--radius-sm)] flex items-center justify-center text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)] cursor-pointer"
                  >
                    <Icon name="x" size={11.5} />
                  </button>
                  {linkError && (
                    <span role="alert" className="text-[11px] text-[var(--status-danger-fg)]">
                      {linkError}
                    </span>
                  )}
                </div>
              )}

              {/* Codex 风格画布行内批注输入条（标注当前行 L# 并推入 Agent 待处理队列） */}
              {commentBarOpen && !activeTextEdit.isHr && onAddReviewComment && (
                <div
                  className="px-2.5 py-2 border-t border-[var(--border-default)] bg-[var(--surface-subtle)] flex flex-wrap items-center gap-1.5 text-[11.5px]"
                  onMouseDown={e => e.stopPropagation()}
                >
                  <Icon name="comment" size={12.5} className="text-[var(--accent-fg)] shrink-0" />
                  <span className="font-studio-mono text-[10.5px] px-1.5 py-0.5 rounded bg-[var(--accent-soft)] text-[var(--accent-fg)] shrink-0">
                    L{activeTextEdit.line + 1}
                  </span>
                  <input
                    type="text"
                    autoFocus
                    aria-label={isZh ? '给当前行添加 Agent 审阅批注' : 'Add AI review comment for this line'}
                    placeholder={
                      isZh
                        ? '写下批注（如：改成 STAR 量化成果、换成更专业动词），回车加入队列…'
                        : 'Write a review note (e.g. quantify impact, stronger action verb), press Enter…'
                    }
                    value={commentBarDraft}
                    onChange={e => setCommentBarDraft(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Escape') {
                        e.stopPropagation()
                        setCommentBarOpen(false)
                        setCommentBarDraft('')
                        activeEditRef.current?.el.focus()
                        return
                      }
                      if (e.key === 'Enter' && !e.nativeEvent.isComposing && commentBarDraft.trim()) {
                        e.preventDefault()
                        const cur = activeEditRef.current
                        if (!cur) return
                        const rawLine = serializeEditableDomToMd(cur.el).trim()
                        const enclosingMod = cur.el.closest('.resume-module') as HTMLElement | null
                        const resolvedSectionTitle =
                          activeTextEdit.moduleCtx?.title ||
                          enclosingMod?.getAttribute('data-module-title')?.trim() ||
                          enclosingMod?.querySelector('h2')?.textContent?.trim() ||
                          undefined
                        onAddReviewComment({
                          source: 'canvas',
                          line: cur.line + 1,
                          sectionTitle: resolvedSectionTitle,
                          excerpt: rawLine.slice(0, 140),
                          comment: commentBarDraft.trim(),
                        })
                        setCommentBarDraft('')
                        setCommentBarOpen(false)
                        cur.el.focus()
                      }
                    }}
                    className="h-6 flex-1 min-w-[180px] px-2 rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--surface-card)] text-[11px] text-[var(--ink-primary)] outline-none focus:border-[var(--brand-ring)]"
                  />
                  <button
                    type="button"
                    disabled={!commentBarDraft.trim()}
                    onMouseDown={e => e.preventDefault()}
                    onClick={() => {
                      const cur = activeEditRef.current
                      if (!cur || !commentBarDraft.trim()) return
                      const rawLine = serializeEditableDomToMd(cur.el).trim()
                      const enclosingMod = cur.el.closest('.resume-module') as HTMLElement | null
                      const resolvedSectionTitle =
                        activeTextEdit.moduleCtx?.title ||
                        enclosingMod?.getAttribute('data-module-title')?.trim() ||
                        enclosingMod?.querySelector('h2')?.textContent?.trim() ||
                        undefined
                      onAddReviewComment({
                        source: 'canvas',
                        line: cur.line + 1,
                        sectionTitle: resolvedSectionTitle,
                        excerpt: rawLine.slice(0, 140),
                        comment: commentBarDraft.trim(),
                      })
                      setCommentBarDraft('')
                      setCommentBarOpen(false)
                      cur.el.focus()
                    }}
                    className="h-6 px-2.5 rounded-[var(--radius-sm)] bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)] hover:bg-[var(--action-primary-hover)] disabled:opacity-45 text-[11px] font-medium cursor-pointer"
                  >
                    加入队列
                  </button>
                  <button
                    type="button"
                    aria-label="关闭批注输入条"
                    onClick={() => {
                      setCommentBarOpen(false)
                      setCommentBarDraft('')
                      activeEditRef.current?.el.focus()
                    }}
                    className="h-6 w-6 rounded-[var(--radius-sm)] flex items-center justify-center text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] cursor-pointer"
                  >
                    <Icon name="x" size={11.5} />
                  </button>
                </div>
              )}

              {/* 零遮挡画布内联 AI 改写条（STAR 润色 / 量化 / 精简 / 翻译 / 自由指令 / 一键发送 Agent） */}
              {aiBarOpen && !activeTextEdit.isHr && (
                <div
                  className="px-2.5 py-2 border-t border-[var(--border-default)] bg-[var(--surface-subtle)] space-y-1.5 text-[11.5px]"
                  onMouseDown={e => e.stopPropagation()}
                >
                  <div className="flex flex-wrap items-center gap-1">
                    {(
                      [
                        ['expand_star', 'STAR 润色'],
                        ['quantify', '补充量化'],
                        ['shorten', '精简一句'],
                        ['translate_inline', '译为英文'],
                      ] as const
                    ).map(([act, label]) => (
                      <button
                        key={act}
                        type="button"
                        disabled={Boolean(aiBarBusy)}
                        onMouseDown={e => e.preventDefault()}
                        onClick={async () => {
                          const cur = activeEditRef.current
                          if (!cur) return
                          const rawLine = serializeEditableDomToMd(cur.el).trim()
                          if (!rawLine) {
                            setAiBarErr('当前行没有可润色的文字')
                            return
                          }
                          const reqSeq = ++aiReqSeqRef.current
                          const targetSnap = { line: cur.line, col: cur.col, flexCol: cur.flexCol }
                          aiTargetRef.current = targetSnap
                          setAiBarBusy(act)
                          setAiBarErr('')
                          setAiBarPreview('')
                          try {
                            const res = await api.ai(
                              act,
                              rawLine,
                              act === 'translate_inline' ? '英文' : '仅返回单行精炼文本',
                            )
                            if (aiReqSeqRef.current !== reqSeq) return
                            const nowCur = activeEditRef.current
                            if (
                              !nowCur ||
                              nowCur.line !== targetSnap.line ||
                              nowCur.col !== targetSnap.col ||
                              nowCur.flexCol !== targetSnap.flexCol
                            ) {
                              return
                            }
                            const single = res.text
                              .replace(/\r\n?/g, '\n')
                              .split('\n')
                              .map(l => l.trim().replace(/^[-*•]\s+/, ''))
                              .filter(Boolean)
                              .join(' ')
                              .trim()
                            setAiBarPreview(single || res.text.trim())
                          } catch (e: unknown) {
                            if (aiReqSeqRef.current !== reqSeq) return
                            if (e instanceof ApiError && e.code === 'guest_quota_exceeded') {
                              onRequireLogin?.(e.message)
                            }
                            setAiBarErr(e instanceof Error ? e.message : String(e))
                          } finally {
                            if (aiReqSeqRef.current === reqSeq) setAiBarBusy('')
                          }
                        }}
                        className="h-6 px-2 rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--surface-card)] hover:border-[var(--brand-ring)] hover:text-[var(--accent-fg)] font-medium cursor-pointer disabled:opacity-50"
                      >
                        {aiBarBusy === act ? '生成中…' : label}
                      </button>
                    ))}
                    <input
                      type="text"
                      aria-label="自定义 AI 改写指令"
                      placeholder="或输入指令，如：更偏架构视角…"
                      value={aiBarCmd}
                      onChange={e => setAiBarCmd(e.target.value)}
                      onKeyDown={async e => {
                        if (e.key === 'Escape') {
                          e.stopPropagation()
                          aiReqSeqRef.current += 1
                          setAiBarOpen(false)
                          setAiBarBusy('')
                          setAiBarPreview('')
                          setAiBarErr('')
                          activeEditRef.current?.el.focus()
                          return
                        }
                        if (e.key !== 'Enter' || e.nativeEvent.isComposing || !aiBarCmd.trim() || aiBarBusy) return
                        e.preventDefault()
                        const cur = activeEditRef.current
                        if (!cur) return
                        const rawLine = serializeEditableDomToMd(cur.el).trim()
                        if (!rawLine) return
                        const reqSeq = ++aiReqSeqRef.current
                        const targetSnap = { line: cur.line, col: cur.col, flexCol: cur.flexCol }
                        aiTargetRef.current = targetSnap
                        setAiBarBusy('custom_inline')
                        setAiBarErr('')
                        setAiBarPreview('')
                        try {
                          const res = await api.ai('custom_inline', rawLine, aiBarCmd.trim())
                          if (aiReqSeqRef.current !== reqSeq) return
                          const nowCur = activeEditRef.current
                          if (
                            !nowCur ||
                            nowCur.line !== targetSnap.line ||
                            nowCur.col !== targetSnap.col ||
                            nowCur.flexCol !== targetSnap.flexCol
                          ) {
                            return
                          }
                          const single = res.text
                            .replace(/\r\n?/g, '\n')
                            .split('\n')
                            .map(l => l.trim().replace(/^[-*•]\s+/, ''))
                            .filter(Boolean)
                            .join(' ')
                            .trim()
                          setAiBarPreview(single || res.text.trim())
                        } catch (err2: unknown) {
                          if (aiReqSeqRef.current !== reqSeq) return
                          if (err2 instanceof ApiError && err2.code === 'guest_quota_exceeded') {
                            onRequireLogin?.(err2.message)
                          }
                          setAiBarErr(err2 instanceof Error ? err2.message : String(err2))
                        } finally {
                          if (aiReqSeqRef.current === reqSeq) setAiBarBusy('')
                        }
                      }}
                      className="h-6 flex-1 min-w-[140px] px-2 rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--surface-card)] text-[11px] text-[var(--ink-primary)] outline-none focus:border-[var(--brand-ring)]"
                    />
                    {onAskAiForSelection && (
                      <button
                        type="button"
                        onMouseDown={e => e.preventDefault()}
                        onClick={() => {
                          const cur = activeEditRef.current
                          if (!cur) return
                          const rawLine = serializeEditableDomToMd(cur.el).trim()
                          const enclosingMod = cur.el.closest('.resume-module') as HTMLElement | null
                          const resolvedSectionTitle =
                            activeTextEdit.moduleCtx?.title ||
                            enclosingMod?.getAttribute('data-module-title')?.trim() ||
                            enclosingMod?.querySelector('h2')?.textContent?.trim() ||
                            undefined
                          setAiBarOpen(false)
                          onAskAiForSelection(
                            {
                              text: rawLine,
                              line: cur.line + 1,
                              sectionTitle: resolvedSectionTitle,
                            },
                            `请帮我优化${resolvedSectionTitle ? `「${resolvedSectionTitle}」` : ''}第 L${cur.line + 1} 行的表达并强化亮点。`,
                          )
                        }}
                        className="h-6 px-2 rounded-[var(--radius-sm)] text-[11px] font-medium text-[var(--accent-fg)] hover:bg-[var(--accent-soft)] cursor-pointer"
                      >
                        交给 Agent 细改 →
                      </button>
                    )}
                    <button
                      type="button"
                      aria-label="关闭 AI 改写条"
                      onClick={() => {
                        aiReqSeqRef.current += 1
                        setAiBarOpen(false)
                        setAiBarBusy('')
                        setAiBarPreview('')
                        setAiBarErr('')
                        activeEditRef.current?.el.focus()
                      }}
                      className="h-6 w-6 rounded-[var(--radius-sm)] flex items-center justify-center text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] cursor-pointer"
                    >
                      <Icon name="x" size={11.5} />
                    </button>
                  </div>

                  {aiBarErr && (
                    <div role="alert" className="text-[11px] text-[var(--status-danger-fg)]">
                      {aiBarErr}
                    </div>
                  )}

                  {aiBarPreview && (
                    <div className="p-2 rounded-[var(--radius-md)] border border-[var(--brand-ring)] bg-[var(--surface-card)] flex items-start justify-between gap-2">
                      <div className="text-[11.5px] leading-relaxed text-[var(--ink-primary)] break-words flex-1 min-w-0">
                        {aiBarPreview}
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onMouseDown={e => e.preventDefault()}
                          onClick={() => {
                            const cur = activeEditRef.current
                            const tgt = aiTargetRef.current
                            if (
                              !cur ||
                              !tgt ||
                              cur.line !== tgt.line ||
                              cur.col !== tgt.col ||
                              cur.flexCol !== tgt.flexCol
                            ) {
                              setAiBarOpen(false)
                              setAiBarPreview('')
                              return
                            }
                            const curMd = latestMdRef.current
                            const nextMd = applyCanvasLineEdit(curMd, cur.line, aiBarPreview, cur.col, cur.flexCol)
                            setAiBarOpen(false)
                            setAiBarPreview('')
                            setAiBarCmd('')
                            if (nextMd !== curMd) {
                              applyStructuralMdUpdate(nextMd, {
                                line: cur.line,
                                col: cur.col,
                                flexCol: cur.flexCol,
                                selectMode: 'end',
                              })
                            }
                          }}
                          className="h-6 px-2.5 rounded-[var(--radius-sm)] bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)] hover:bg-[var(--action-primary-hover)] text-[11px] font-medium cursor-pointer"
                        >
                          替换这一行
                        </button>
                        <button
                          type="button"
                          onMouseDown={e => e.preventDefault()}
                          onClick={() => setAiBarPreview('')}
                          className="h-6 px-2 rounded-[var(--radius-sm)] border border-[var(--border-default)] text-[11px] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] cursor-pointer"
                        >
                          放弃
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* 顶置工具栏下方展开：一键插入菜单（深浅双主题适配 + 全语种） */}
          {insertMenuOpen && (
            <div className="absolute top-full right-3 mt-1 z-40 w-64 max-h-72 overflow-y-auto p-1 rounded-[var(--radius-md)] bg-[var(--surface-card)] border border-[var(--border-strong)] text-[var(--ink-primary)]">
              <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                {isZh ? '在下方插入经历与章节' : 'Insert Section Below'}
              </div>
              {localizedSnippets.filter(s => s.category === 'section').map(s => (
                <button
                  key={s.id}
                  type="button"
                  onMouseDown={e => e.preventDefault()}
                  onClick={() => handleInsertSnippetAtActive(s)}
                  className="w-full text-left px-2 py-1.5 rounded-[var(--radius-sm)] hover:bg-[var(--accent-soft)] cursor-pointer"
                >
                  <div className="text-[11.5px] font-medium text-[var(--ink-primary)]">{s.label}</div>
                  <div className="text-[10px] text-[var(--ink-muted)] truncate">{s.desc}</div>
                </button>
              ))}
              <div className="my-1 border-t border-[var(--border-default)]" />
              <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                {isZh ? '在下方插入多栏 / 表格 / 分割线' : 'Insert Columns / Table / Divider'}
              </div>
              {localizedSnippets.filter(s => s.category === 'layout').map(s => (
                <button
                  key={s.id}
                  type="button"
                  onMouseDown={e => e.preventDefault()}
                  onClick={() => handleInsertSnippetAtActive(s)}
                  className="w-full text-left px-2 py-1.5 rounded-[var(--radius-sm)] hover:bg-[var(--accent-soft)] cursor-pointer"
                >
                  <div className="text-[11.5px] font-medium text-[var(--ink-primary)]">{s.label}</div>
                  <div className="text-[10px] text-[var(--ink-muted)] truncate">{s.desc}</div>
                </button>
              ))}
            </div>
          )}

          {/* 顶置工具栏下方展开：多栏列宽比例自由分配面板 */}
          {colDistOpen && activeTextEdit?.flexCtx && activeTextEdit.flexCtx.columns.length >= 2 && (
            <div className="absolute top-full left-3 mt-1 z-40 rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--surface-card)] overflow-hidden">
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
                onAddColumn={activeTextEdit.flexCtx.columns.length < 6 ? handleAddFlexCol : undefined}
                onRemoveColumn={activeTextEdit.flexCtx.columns.length > 2 ? handleRemoveFlexCol : undefined}
                onClose={closeColDistAndRestoreFocus}
              />
            </div>
          )}
        </div>
      )}

      <div
        ref={containerRef}
        className="flex-1 min-h-0 overflow-auto canvas-stage px-4 sm:px-6 py-5 pb-20"
        onPointerDown={e => {
          if (selectedKey) setSelectedKey(null)
          const hadPopover = insertMenuOpen || colDistOpen || linkPopoverOpen || aiBarOpen
          if (insertMenuOpen) setInsertMenuOpen(false)
          if (colDistOpen) setColDistOpen(false)
          if (aiBarOpen) {
            setAiBarOpen(false)
            setAiBarPreview('')
            setAiBarErr('')
          }
          if (linkPopoverOpen) {
            setLinkPopoverOpen(false)
            setLinkError('')
          }
          if (activeEditRef.current) {
            const clickedInsidePaper = Boolean(host.current?.contains(e.target as Node | null))
            if (activeEditRef.current.isHr || (hadPopover && !clickedInsidePaper)) {
              finishTextEdit(true)
            }
          }
        }}
      >
        {err && (
          <div role="alert" className="text-[var(--status-danger-fg)] text-xs text-center mb-3">
            渲染错误：{err}
          </div>
        )}

        {/* Figma 风格 A4 画板头（纸张实时高度感知 + 三态分页视图切换：固定分页 / 连续拼接 / 无限高度 + 缩放比） */}
        {(() => {
          const pageH = paperDim.heightPx
          const singleFillPct = Math.round((metrics.contentHeightPx / pageH) * 100)
          const overSingleMm = Math.max(1, Math.round((metrics.contentHeightPx - pageH) / 3.78))
          const overTargetMm = Math.max(1, Math.round(metrics.overflowPx / 3.78))
          const pageStatusTone = !cssReady
            ? 'text-[var(--ink-muted)]'
            : overTarget
              ? 'text-[var(--status-danger-fg)]'
              : metrics.pageCount > 1
                ? 'text-[var(--status-warning-fg)]'
                : 'text-[var(--status-success-fg)]'
          const pageStatusDot = !cssReady
            ? 'bg-[var(--ink-muted)] animate-pulse'
            : overTarget
              ? 'bg-[var(--status-danger-solid)]'
              : metrics.pageCount > 1
                ? 'bg-[var(--status-warning-fg)]'
                : 'bg-[var(--status-success-fg)]'
          const pageStatusText = !cssReady
            ? `${paperDim.label} · ${isZh ? '测算版面中…' : 'Measuring…'}`
            : targetPages
              ? metrics.fits
                ? `${paperDim.label} · ${fmtEditor(ec.canvas.pagesCount, { cur: metrics.pageCount, total: targetPages })} · ${fmtEditor(ec.canvas.usedPct, { pct: Math.min(100, Math.round((metrics.contentHeightPx / (targetPages * pageH)) * 100)) })}`
                : `${paperDim.label} · ${isZh ? `超出 ${targetPages} 页 +${overTargetMm}mm` : `Over ${targetPages}p (+${overTargetMm}mm)`}`
              : metrics.pageCount <= 1
                ? `${paperDim.label} · ${fmtEditor(ec.canvas.pagesCount, { cur: 1, total: 1 })} · ${fmtEditor(ec.canvas.usedPct, { pct: Math.min(100, singleFillPct) })}`
                : `${paperDim.label} · ${fmtEditor(ec.canvas.pagesCount, { cur: metrics.pageCount, total: metrics.pageCount })} · ${isZh ? `超 1 页 +${overSingleMm}mm` : `+${overSingleMm}mm over 1p`}`

          const stridePx = pageH + PAGE_GAP_PX
          const pagedTotalH = metrics.pageCount * pageH + Math.max(0, metrics.pageCount - 1) * PAGE_GAP_PX
          const stitchedTotalH = metrics.pageCount * pageH

          return (
            <>
              <div
                className="mx-auto mb-2 flex flex-wrap items-center justify-between gap-2 px-0.5"
                style={{ width: scaledWidth + (paperView === 'paged' ? 0 : 3), maxWidth: '100%' }}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`inline-flex items-center gap-1.5 h-6 px-2 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-card)] text-[11px] font-medium shrink-0 ${pageStatusTone}`}
                    title={`${metrics.contentHeightPx}px / ${paperDim.label} (${paperDim.dimLabel})`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${pageStatusDot}`} aria-hidden="true" />
                    <span>{pageStatusText}</span>
                  </span>
                  <span className="hidden md:inline text-[11px] text-[var(--ink-muted)] truncate">
                    {templateName || (isZh ? '简历预览' : 'Preview')}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 min-w-0 max-w-full">
                  {onQuoteToAgent && (
                    <button
                      type="button"
                      aria-pressed={boxSelectMode}
                      title={ec.canvas.selectRegionForAgent}
                      onPointerDown={e => e.stopPropagation()}
                      onClick={() => {
                        if (activeEditRef.current) finishTextEdit(true)
                        setBoxDraft(null)
                        setBoxSelectMode(v => !v)
                      }}
                      className={`inline-flex items-center gap-1 h-6 px-2 rounded-[var(--radius-md)] border text-[10.5px] font-medium cursor-pointer transition-colors ${
                        boxSelectMode
                          ? 'border-[var(--brand-ring)] bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)]'
                          : 'border-[var(--border-default)] bg-[var(--surface-card)] text-[var(--ink-secondary)] hover:border-[var(--brand-ring)] hover:text-[var(--accent-fg)]'
                      }`}
                    >
                      <Icon name="box-select" size={12} />
                      <span>{boxSelectMode ? ec.canvas.cancelSelectRegion : boxSelectLabel || ec.canvas.selectRegionForAgent}</span>
                    </button>
                  )}
                  {onPaperViewChange && (
                    <div
                      role="toolbar"
                      aria-label={isZh ? '画板分页视图' : 'Canvas page view'}
                      className="inline-flex items-center p-0.5 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-card)]"
                      onPointerDown={e => e.stopPropagation()}
                    >
                      {(
                        [
                          {
                            id: 'paged',
                            label: ec.canvas.viewPaged,
                            tip: ec.canvas.viewPaged,
                          },
                          {
                            id: 'stitched',
                            label: ec.canvas.viewContinuous,
                            tip: ec.canvas.viewContinuous,
                          },
                          {
                            id: 'infinite',
                            label: ec.canvas.viewInfinite,
                            tip: ec.canvas.viewInfinite,
                          },
                        ] as const
                      ).map(item => {
                        const active = paperView === item.id
                        return (
                          <button
                            key={item.id}
                            type="button"
                            aria-pressed={active}
                            title={item.tip}
                            onClick={() => onPaperViewChange(item.id)}
                            className={`h-5 px-2 rounded-[var(--radius-sm)] text-[10.5px] font-medium cursor-pointer transition-colors ${
                              active
                                ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)]'
                                : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]'
                            }`}
                          >
                            {item.label}
                          </button>
                        )
                      })}
                    </div>
                  )}
                  <span className="font-studio-mono text-[10.5px] text-[var(--ink-muted)]">
                    {Math.round(effectiveZoom * 100)}%
                  </span>
                </div>
              </div>

              {/* 画板本体：支持「固定分页（独立 A4 纸张）/ 连续拼接（无缝纸带 + 底线）/ 无限高度（自由延展）」三态视图 */}
              <div
                ref={paperBoxRef}
                data-paper-view={paperView}
                className={
                  paperView === 'paged'
                    ? 'mx-auto relative w-fit bg-transparent'
                    : `mx-auto relative w-fit border-[1.5px] bg-white ${
                        overTarget ? 'border-[var(--status-danger-solid)]' : 'border-[var(--brand-ring)]'
                      }`
                }
                onMouseLeave={() => setHoveredModule(null)}
              >
                <div
                  className="re-render relative bg-white overflow-hidden"
                  style={
                    paperView === 'paged'
                      ? { width: paperDim.widthPx, height: pagedTotalH, zoom: effectiveZoom }
                      : paperView === 'stitched'
                        ? { width: paperDim.widthPx, minHeight: stitchedTotalH, zoom: effectiveZoom }
                        : { width: paperDim.widthPx, minHeight: 520, zoom: effectiveZoom }
                  }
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
                      aria-label={isZh ? '正在加载模板样式' : 'Loading template styles'}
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
                </div>

                {/* 模式 A「固定分页」1:1 物理纸张外框 + 多页 Running Header / 页码 + 不透明点阵页间断层桥接 */}
                {paperView === 'paged' && cssReady && (
                  <div className="absolute inset-0 pointer-events-none z-10">
                    {Array.from({ length: metrics.pageCount }, (_, pIdx) => {
                      const topPx = Math.round(pIdx * stridePx * effectiveZoom)
                      const hPx = Math.round(pageH * effectiveZoom)
                      const pageOver = Boolean(targetPages && pIdx + 1 > targetPages)
                      const rh = opts.runningHeader
                      const showRunningOnPage =
                        Boolean(rh?.enabled) &&
                        metrics.pageCount >= 2 &&
                        !(pIdx === 0 && rh?.hideFirstPage !== false)
                      const rhLeft = showRunningOnPage ? sanitizeRunningHeaderText(rh?.left) : ''
                      const rhRight = showRunningOnPage ? sanitizeRunningHeaderText(rh?.right) : ''
                      const rhPageNum = showRunningOnPage
                        ? formatRunningPageNumber(rh?.pageNumbers, pIdx + 1, metrics.pageCount)
                        : ''
                      const rhPadX = Math.max(12, Math.round(36 * effectiveZoom))
                      const rhFontSize = Math.max(8, Math.round(9.5 * effectiveZoom))
                      return (
                        <div
                          key={`sheet-${pIdx}`}
                          data-cv-page-sheet={pIdx + 1}
                          className={`absolute left-0 right-0 border pointer-events-none ${
                            pageOver ? 'border-[1.5px] border-[var(--status-danger-solid)]' : 'border-[var(--border-floating)]'
                          }`}
                          style={{ top: topPx, height: hPx }}
                        >
                          {showRunningOnPage && (rhLeft || rhRight) && (
                            <div
                              data-cv-running-header={pIdx + 1}
                              className="absolute top-0 left-0 right-0 flex items-center justify-between text-zinc-500 border-b border-zinc-200/70 select-none"
                              style={{
                                padding: `${Math.max(4, Math.round(8 * effectiveZoom))}px ${rhPadX}px ${Math.max(2, Math.round(4 * effectiveZoom))}px`,
                                fontSize: `${rhFontSize}px`,
                                lineHeight: 1.2,
                              }}
                            >
                              <span className="truncate">{rhLeft}</span>
                              <span className="truncate shrink-0 ml-2">{rhRight}</span>
                            </div>
                          )}
                          {showRunningOnPage && rhPageNum && (
                            <div
                              data-cv-running-footer={pIdx + 1}
                              className="absolute bottom-0 left-0 right-0 flex items-center justify-center text-zinc-500 font-studio-mono select-none"
                              style={{
                                paddingBottom: `${Math.max(4, Math.round(8 * effectiveZoom))}px`,
                                fontSize: `${rhFontSize}px`,
                                lineHeight: 1.2,
                              }}
                            >
                              <span>{rhPageNum}</span>
                            </div>
                          )}
                          <span
                            className={`absolute bottom-1.5 right-2 px-1.5 py-0.5 rounded-[var(--radius-sm)] font-studio-mono text-[9.5px] select-none ${
                              pageOver
                                ? 'bg-[var(--status-danger-bg)] text-[var(--status-danger-fg)]'
                                : 'bg-[var(--surface-subtle)]/90 text-[var(--ink-muted)]'
                            }`}
                          >
                            {isZh
                              ? `第 ${pIdx + 1} / ${metrics.pageCount} 页 · ${paperDim.label}`
                              : locale === 'ja'
                                ? `${pIdx + 1} / ${metrics.pageCount} ページ · ${paperDim.label}`
                                : `Page ${pIdx + 1} / ${metrics.pageCount} · ${paperDim.label}`}
                          </span>
                        </div>
                      )
                    })}

                    {Array.from({ length: Math.max(0, metrics.pageCount - 1) }, (_, gIdx) => {
                      const gapTopPx = Math.round((gIdx * stridePx + pageH) * effectiveZoom)
                      const gapHPx = Math.max(14, Math.round(PAGE_GAP_PX * effectiveZoom))
                      return (
                        <div
                          key={`gap-${gIdx}`}
                          data-cv-page-gap={gIdx + 1}
                          className="absolute -left-[2px] -right-[2px] bg-[var(--surface-canvas)] canvas-stage flex items-center justify-center pointer-events-none"
                          style={{ top: gapTopPx, height: gapHPx }}
                        >
                          <span className="px-2 py-0.5 rounded-full border border-[var(--border-default)] bg-[var(--surface-card)] font-studio-mono text-[9.5px] text-[var(--ink-muted)] leading-none">
                            {isZh
                              ? `第 ${gIdx + 1} 页结束 · 第 ${gIdx + 2} 页`
                              : locale === 'ja'
                                ? `${gIdx + 1} ページ終 · ${gIdx + 2} ページ`
                                : `End of Page ${gIdx + 1} · Page ${gIdx + 2}`}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                )}

                {/* 模式 B「连续拼接」1:1 锐利 A4 分页底线与页码标尺 + 可选多页 Running Header（仅在真实跨页时显示） */}
                {paperView === 'stitched' && cssReady && metrics.pageCount > 1 && (
                  <div className="absolute inset-0 pointer-events-none z-10">
                    {opts.runningHeader?.enabled &&
                      Array.from({ length: metrics.pageCount }, (_, pIdx) => {
                        if (pIdx === 0 && opts.runningHeader?.hideFirstPage !== false) return null
                        const rhLeft = sanitizeRunningHeaderText(opts.runningHeader?.left)
                        const rhRight = sanitizeRunningHeaderText(opts.runningHeader?.right)
                        const rhPageNum = formatRunningPageNumber(
                          opts.runningHeader?.pageNumbers,
                          pIdx + 1,
                          metrics.pageCount,
                        )
                        if (!rhLeft && !rhRight && !rhPageNum) return null
                        const pageTopPx = Math.round(pIdx * pageH * effectiveZoom)
                        const pageBottomPx = Math.round((pIdx + 1) * pageH * effectiveZoom)
                        const rhPadX = Math.max(12, Math.round(36 * effectiveZoom))
                        const rhFontSize = Math.max(8, Math.round(9.5 * effectiveZoom))
                        return (
                          <div key={`stitched-rh-${pIdx}`}>
                            {(rhLeft || rhRight) && (
                              <div
                                data-cv-running-header={pIdx + 1}
                                className="absolute left-0 right-0 flex items-center justify-between text-zinc-500 border-b border-zinc-200/70 select-none"
                                style={{
                                  top: pageTopPx,
                                  padding: `${Math.max(4, Math.round(8 * effectiveZoom))}px ${rhPadX}px ${Math.max(2, Math.round(4 * effectiveZoom))}px`,
                                  fontSize: `${rhFontSize}px`,
                                  lineHeight: 1.2,
                                }}
                              >
                                <span className="truncate">{rhLeft}</span>
                                <span className="truncate shrink-0 ml-2">{rhRight}</span>
                              </div>
                            )}
                            {rhPageNum && (
                              <div
                                data-cv-running-footer={pIdx + 1}
                                className="absolute left-0 right-0 flex items-center justify-center text-zinc-500 font-studio-mono select-none"
                                style={{
                                  top: Math.max(pageTopPx, pageBottomPx - Math.max(18, Math.round(22 * effectiveZoom))),
                                  fontSize: `${rhFontSize}px`,
                                  lineHeight: 1.2,
                                }}
                              >
                                <span>{rhPageNum}</span>
                              </div>
                            )}
                          </div>
                        )
                      })}
                    {Array.from({ length: metrics.pageCount - 1 }, (_, idx) => {
                      const pageNum = idx + 1
                      const yPx = Math.round(pageNum * pageH * effectiveZoom)
                      const isTarget = targetPages === pageNum
                      const isDanger = isTarget && overTarget
                      return (
                        <div
                          key={`seam-${pageNum}`}
                          data-cv-page-seam={pageNum}
                          className={`absolute left-0 right-0 border-t-2 border-dashed flex items-center justify-center ${
                            isDanger
                              ? 'border-[var(--status-danger-solid)]'
                              : isTarget
                                ? 'border-[var(--status-success-fg)]'
                                : 'border-[var(--brand-ring)]/65'
                          }`}
                          style={{ top: yPx }}
                        >
                          <span
                            className={`-translate-y-1/2 px-2 py-0.5 rounded-full border font-studio-mono text-[9.5px] leading-none ${
                              isDanger
                                ? 'bg-[var(--status-danger-bg)] border-[var(--status-danger-border)] text-[var(--status-danger-fg)]'
                                : 'bg-[var(--surface-card)] border-[var(--border-default)] text-[var(--ink-muted)]'
                            }`}
                          >
                            {isZh
                              ? `第 ${pageNum} 页底线（${paperDim.label === 'A4' ? '297mm' : '11in'}）· 第 ${pageNum + 1} 页起`
                              : `Page ${pageNum} end (${paperDim.label}) · Page ${pageNum + 1}`}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                )}

                {/* 视觉区域框选蒙层：按住拖拽拉出矩形框，自动提取行号、计算样式与局部截图送入 Agent 引用芯片 */}
                {boxSelectMode && cssReady && onQuoteToAgent && (
                  <div
                    role="application"
                    aria-label="在画布上拖拽框选要指给 AI Agent 的区域"
                    className="absolute inset-0 z-30 cursor-crosshair select-none touch-none bg-[#126CE0]/[0.03]"
                    onPointerDown={e => {
                      if (e.button !== 0 || boxCapturing) return
                      e.preventDefault()
                      e.stopPropagation()
                      const boxEl = paperBoxRef.current
                      if (!boxEl) return
                      const r = boxEl.getBoundingClientRect()
                      const x = clamp(e.clientX - r.left, 0, r.width)
                      const y = clamp(e.clientY - r.top, 0, r.height)
                      ;(e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId)
                      setBoxDraft({ startX: x, startY: y, curX: x, curY: y })
                    }}
                    onPointerMove={e => {
                      if (!boxDraft) return
                      const boxEl = paperBoxRef.current
                      if (!boxEl) return
                      const r = boxEl.getBoundingClientRect()
                      const x = clamp(e.clientX - r.left, 0, r.width)
                      const y = clamp(e.clientY - r.top, 0, r.height)
                      setBoxDraft(prev => (prev ? { ...prev, curX: x, curY: y } : null))
                    }}
                    onPointerUp={async e => {
                      if (!boxDraft) return
                      e.stopPropagation()
                      const leftScaled = Math.min(boxDraft.startX, boxDraft.curX)
                      const topScaled = Math.min(boxDraft.startY, boxDraft.curY)
                      const widthScaled = Math.abs(boxDraft.curX - boxDraft.startX)
                      const heightScaled = Math.abs(boxDraft.curY - boxDraft.startY)
                      setBoxDraft(null)
                      if (widthScaled < 18 || heightScaled < 14) return
                      const paper = paperRef.current
                      if (!paper) return
                      setBoxCapturing(true)
                      try {
                        const zoomNow = effectiveZoom > 0 ? effectiveZoom : 1
                        const captured = await captureCanvasBoxRegion({
                          paperEl: paper,
                          md: latestMdRef.current,
                          skinCssUrl: skinCss,
                          opts: optsRef.current,
                          zoom: zoomNow,
                          rectPaper: {
                            left: leftScaled / zoomNow,
                            top: topScaled / zoomNow,
                            width: widthScaled / zoomNow,
                            height: heightScaled / zoomNow,
                          },
                        })
                        const boxRect = paperBoxRef.current?.getBoundingClientRect()
                        const rectPct: LiveGuidanceRect | undefined =
                          boxRect && boxRect.width > 0 && boxRect.height > 0
                            ? {
                                leftPct: Number(((leftScaled / boxRect.width) * 100).toFixed(2)),
                                topPct: Number(((topScaled / boxRect.height) * 100).toFixed(2)),
                                widthPct: Number(((widthScaled / boxRect.width) * 100).toFixed(2)),
                                heightPct: Number(((heightScaled / boxRect.height) * 100).toFixed(2)),
                              }
                            : undefined
                        onQuoteToAgent({
                          kind: 'region',
                          source: 'canvas',
                          text: captured.text,
                          line: captured.line,
                          endLine: captured.endLine,
                          sectionTitle: captured.sectionTitle,
                          cssHint: captured.cssHint,
                          imageDataUrl: captured.imageDataUrl,
                          rectPct,
                        })
                        setBoxSelectMode(false)
                      } finally {
                        setBoxCapturing(false)
                      }
                    }}
                  >
                    {!boxDraft && (
                      <div className="sticky top-12 mx-auto w-fit px-2.5 py-1 rounded-full border border-[var(--brand-ring)] bg-[var(--surface-card)] text-[11px] font-medium text-[var(--accent-fg)] pointer-events-none">
                        {boxCapturing
                          ? '正在截取所选区域与样式…'
                          : boxSelectLabel
                            ? '按住鼠标拖拽框选任意问题区域，松手即可打上交互指导钉'
                            : '按住鼠标拖拽框选任意文字或排版区域，松手即引用给 AI Agent'}
                      </div>
                    )}
                    {boxDraft && (() => {
                      const l = Math.min(boxDraft.startX, boxDraft.curX)
                      const t = Math.min(boxDraft.startY, boxDraft.curY)
                      const w = Math.abs(boxDraft.curX - boxDraft.startX)
                      const h = Math.abs(boxDraft.curY - boxDraft.startY)
                      return (
                        <div
                          className="absolute border-2 border-dashed border-[#126CE0] bg-[#126CE0]/12 pointer-events-none"
                          style={{ left: l, top: t, width: w, height: h }}
                        >
                          <span className="absolute -top-6 left-0 px-1.5 py-0.5 rounded bg-[#126CE0] text-white font-studio-mono text-[10px] whitespace-nowrap">
                            {Math.round(w / effectiveZoom)} × {Math.round(h / effectiveZoom)} px
                          </span>
                        </div>
                      )
                    })()}
                  </div>
                )}

                {/* 交互指导画布标记钉：按 A4 纸百分比精确锚定，任意缩放下 100% 跟随不漂移 */}
                {guidancePins && guidancePins.length > 0 && cssReady && !boxSelectMode && (
                  <div className="absolute inset-0 z-20 pointer-events-none">
                    {guidancePins.map(pin => {
                      const isResolved = pin.status === 'resolved'
                      const isActive = Boolean(pin.active)
                      return (
                        <div
                          key={pin.id}
                          data-cv-guidance-pin={pin.id}
                          className={`absolute rounded-[3px] transition-colors pointer-events-none ${
                            isResolved
                              ? 'border border-dashed border-[var(--status-success-fg)]/60 bg-[var(--status-success-bg)]/15'
                              : isActive
                                ? 'border-2 border-[#126CE0] bg-[#126CE0]/12'
                                : 'border-[1.5px] border-dashed border-[#126CE0]/75 bg-[#126CE0]/[0.05]'
                          }`}
                          style={{
                            left: `${pin.rect.leftPct}%`,
                            top: `${pin.rect.topPct}%`,
                            width: `${pin.rect.widthPct}%`,
                            height: `${pin.rect.heightPct}%`,
                          }}
                        >
                          <button
                            type="button"
                            title={`#${pin.num} ${pin.comment}`}
                            aria-label={`查看第 ${pin.num} 条交互指导：${pin.comment}`}
                            onPointerDown={e => e.stopPropagation()}
                            onClick={e => {
                              e.stopPropagation()
                              onSelectGuidancePin?.(pin.id)
                            }}
                            className={`pointer-events-auto absolute -top-3 -left-3 w-5 h-5 rounded-full font-studio-mono text-[10px] font-bold flex items-center justify-center border cursor-pointer transition-transform ${
                              isActive ? 'scale-115' : 'hover:scale-110'
                            } ${
                              isResolved
                                ? 'bg-[var(--status-success-fg)] text-white border-white'
                                : 'bg-[#126CE0] text-white border-white'
                            }`}
                          >
                            {pin.num}
                          </button>
                        </div>
                      )
                    })}
                  </div>
                )}

          {/* 填表预览与画布直改通用模块悬停浮条：「定位 / 上移 / 下移 / AI 润色 / 删除」 */}
          {showModuleHover && cssReady && hoveredModule && !drag && !activeTextEdit && (() => {
            const left = Math.max(2, Math.round(hoveredModule.left * effectiveZoom) - 4)
            const top = Math.max(2, Math.round(hoveredModule.top * effectiveZoom) - 2)
            const width = Math.min(scaledWidth - left - 2, Math.round(hoveredModule.width * effectiveZoom) + 8)
            const height = Math.max(22, Math.round(hoveredModule.height * effectiveZoom) + 4)
            return (
              <div
                className={`absolute z-15 pointer-events-none border-[1.5px] border-dashed rounded-[var(--radius-sm)] ${
                  canEditCanvas ? 'border-[#126CE0]/45' : 'border-[#126CE0]/70'
                }`}
                style={{ left, top, width, height }}
              >
                <div
                  className="absolute top-0.5 right-0.5 flex items-center gap-0.5 px-1 h-6 rounded-[var(--radius-sm)] bg-[#126CE0] text-white text-[10.5px] font-medium pointer-events-auto whitespace-nowrap"
                  onMouseDown={e => e.stopPropagation()}
                >
                  {onSelectModule ? (
                    <button
                      type="button"
                      title={
                        isZh
                          ? `点击定位左侧编辑区「${hoveredModule.title}」`
                          : `Jump to "${hoveredModule.title}"`
                      }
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
                  ) : (
                    <span className="px-1 max-w-[120px] truncate">{hoveredModule.title}</span>
                  )}
                  {onMoveModule && (
                    <>
                      <button
                        type="button"
                        aria-label={isZh ? '上移模块' : 'Move section up'}
                        title={isZh ? '上移模块' : 'Move section up'}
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
                        aria-label={isZh ? '下移模块' : 'Move section down'}
                        title={isZh ? '下移模块' : 'Move section down'}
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
                  {onAskAiForSelection && (
                    <button
                      type="button"
                      aria-label={isZh ? 'AI 润色此模块' : 'AI polish section'}
                      title={isZh ? '让 AI 深度润色该章节' : 'Ask AI to polish this section'}
                      onClick={e => {
                        e.stopPropagation()
                        setHoveredModule(null)
                        onAskAiForSelection(
                          {
                            text: hoveredModule.title,
                            sectionTitle: hoveredModule.title,
                            line: hoveredModule.mdLine !== null ? hoveredModule.mdLine + 1 : undefined,
                          },
                          isZh
                            ? `请针对「${hoveredModule.title}」这一章节进行深度优化，增强量化成果表达与专业度。`
                            : `Please polish and strengthen the "${hoveredModule.title}" section with concise action verbs and quantified impact.`,
                        )
                      }}
                      className="h-5 w-5 rounded-[3px] flex items-center justify-center hover:bg-white/20 cursor-pointer"
                    >
                      <Icon name="sparkles" size={11} />
                    </button>
                  )}
                  {onDeleteModule && (
                    <button
                      type="button"
                      aria-label={isZh ? '删除模块' : 'Delete section'}
                      title={isZh ? '删除模块（可 Ctrl+Z 撤销）' : 'Delete section (Ctrl+Z to undo)'}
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
                const isWatermarkEditing =
                  !box.isAvatar && box.placement === 'watermark' && editingWatermarkKey === box.canonicalKey
                // 非定位态的底层水印不渲染可点击叠层，确保绝不拦截正文点击与选字
                if (!box.isAvatar && box.placement === 'watermark' && !isWatermarkEditing) {
                  return null
                }

                const isSelected = selectedKey === box.key || isWatermarkEditing
                const isDraggingThis = Boolean(drag && drag.boxKey === box.key)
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
                        aria-label={
                          isZh
                            ? '简历头像（点击选中，拖拽移动，双击替换照片）'
                            : 'Resume photo (click to select, drag to move, double-click to replace)'
                        }
                        className={`absolute inset-0 w-full h-full bg-transparent p-0 pointer-events-auto touch-none ${
                          isDraggingThis
                            ? 'cursor-grabbing border-2 border-[#126CE0] bg-[#126CE0]/10'
                            : isSelected
                              ? 'cursor-grab border-2 border-[#126CE0]'
                              : 'cursor-grab border-[1.5px] border-transparent hover:border-dashed hover:border-[#126CE0] hover:bg-[#126CE0]/5'
                        }`}
                        onPointerDown={e => startImagePointer(e, box, 'move')}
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
                          className={`hidden group-hover/av:flex items-center gap-1 absolute ${alignCls} -bottom-7 whitespace-nowrap px-2 py-0.5 rounded-[var(--radius-sm)] bg-[#126CE0] text-white text-[11px] font-medium pointer-events-none`}
                        >
                          <Icon name="move" size={11} />
                          <span>{isZh ? '拖拽移动 · 双击替换' : 'Drag to move · Double-click to replace'}</span>
                        </div>
                      )}

                      {(isSelected || isDraggingThis) && (
                        <>
                          {(
                            [
                              { c: 'nw', pos: '-top-2.5 -left-2.5', cur: 'cursor-nwse-resize', label: '向左上拖拽缩放头像' },
                              { c: 'ne', pos: '-top-2.5 -right-2.5', cur: 'cursor-nesw-resize', label: '向右上拖拽缩放头像' },
                              { c: 'sw', pos: '-bottom-2.5 -left-2.5', cur: 'cursor-nesw-resize', label: '向左下拖拽缩放头像' },
                              { c: 'se', pos: '-bottom-2.5 -right-2.5', cur: 'cursor-nwse-resize', label: '向右下拖拽缩放头像' },
                            ] as const
                          ).map(h => {
                            const activeHandle = isDraggingThis && drag?.mode === 'resize' && drag.handle === h.c
                            return (
                              <button
                                key={h.c}
                                type="button"
                                aria-label={h.label}
                                title="拖拽四角等比缩放尺寸"
                                className={`absolute ${h.pos} w-5 h-5 flex items-center justify-center bg-transparent p-0 border-0 pointer-events-auto touch-none ${h.cur} z-10`}
                                onPointerDown={e => startImagePointer(e, box, 'resize', h.c)}
                                onClick={e => e.stopPropagation()}
                              >
                                <span
                                  className={`w-2.5 h-2.5 rounded-[2px] border-[1.5px] border-[#126CE0] transition-colors ${
                                    activeHandle ? 'bg-[#126CE0]' : 'bg-white'
                                  }`}
                                />
                              </button>
                            )
                          })}
                        </>
                      )}

                      {isDraggingThis && drag && (
                        <div
                          className={`absolute ${alignCls} -bottom-7 whitespace-nowrap px-2 py-0.5 rounded-[var(--radius-sm)] bg-[#126CE0] text-white font-studio-mono text-[11px] pointer-events-none`}
                        >
                          {drag.mode === 'move'
                            ? `X ${drag.left} · Y ${drag.top}`
                            : `W ${drag.width}px × H ${drag.height}px`}
                        </div>
                      )}

                      {isSelected && !isDraggingThis && (
                        <div
                          className={`absolute flex items-center gap-0.5 p-1 rounded-[var(--radius-md)] bg-[var(--surface-card)] border border-[var(--border-strong)] text-[var(--ink-primary)] whitespace-nowrap pointer-events-auto z-30 ${
                            toolbarBesideRight
                              ? 'left-full ml-2 top-0'
                              : `${alignCls} ${toolbarBelow ? 'top-full mt-2' : 'bottom-full mb-2'}`
                          }`}
                          onPointerDown={e => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            className="inline-flex items-center gap-1 h-6 px-2 rounded-[var(--radius-sm)] text-[11.5px] font-medium hover:bg-[var(--accent-soft)] hover:text-[var(--accent-fg)] cursor-pointer"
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
                              className="inline-flex items-center gap-1 h-6 px-2 rounded-[var(--radius-sm)] text-[11.5px] font-medium hover:bg-[var(--surface-hover)] cursor-pointer"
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
                            className="inline-flex items-center gap-1 h-6 px-2 rounded-[var(--radius-sm)] text-[11.5px] font-medium text-[var(--status-danger-fg)] hover:bg-[var(--status-danger-bg)] cursor-pointer"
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

                const stepImgOpacity = (delta: number) => {
                  const nextOp = clamp(Math.round((box.opacity + delta) * 100) / 100, 0.05, 1)
                  onInlineImageConfigChange?.(box.canonicalKey, { opacity: nextOp })
                }

                const switchLayer = (nextPlacement: ImagePlacement) => {
                  const patch: Partial<InlineImageConfig> = { placement: nextPlacement, width: box.width }
                  if (nextPlacement === 'floating') {
                    patch.left = clamp(box.left, 0, 780)
                    patch.top = clamp(box.top, 0, 3300)
                    if (box.placement === 'watermark') patch.opacity = 1
                  } else if (nextPlacement === 'watermark') {
                    patch.left = clamp(box.left, 0, 780)
                    patch.top = clamp(box.top, 0, 3300)
                    patch.opacity = box.opacity > 0.4 ? DEFAULT_WATERMARK_OPACITY : box.opacity
                    setSelectedKey(null)
                  } else if (box.placement === 'watermark') {
                    patch.opacity = 1
                  }
                  onInlineImageConfigChange?.(box.canonicalKey, patch)
                }

                return (
                  <div
                    key={box.key}
                    className="group/img absolute pointer-events-none select-none"
                    style={{ left, top, width, height }}
                  >
                    <button
                      type="button"
                      aria-label={`正文图片 ${box.alt || '插图'}（点击选中，拖拽自由浮动，拉角缩放）`}
                      className={`absolute inset-0 w-full h-full bg-transparent p-0 pointer-events-auto touch-none ${
                        isDraggingThis
                          ? 'cursor-grabbing border-2 border-[#126CE0] bg-[#126CE0]/10'
                          : isWatermarkEditing
                            ? 'cursor-grab border-2 border-dashed border-[#126CE0] bg-[#126CE0]/5'
                            : isSelected
                              ? 'cursor-grab border-2 border-[#126CE0]'
                              : 'cursor-grab border-[1.5px] border-transparent hover:border-dashed hover:border-[#126CE0] hover:bg-[#126CE0]/5'
                      }`}
                      onPointerDown={e => startImagePointer(e, box, 'move')}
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

                    {!isSelected && !isDraggingThis && (
                      <div
                        className={`hidden group-hover/img:flex items-center gap-1 absolute ${alignCls} -bottom-7 whitespace-nowrap px-2 py-0.5 rounded-[var(--radius-sm)] bg-[#126CE0] text-white text-[11px] font-medium pointer-events-none`}
                      >
                        <Icon name="image" size={11} />
                        <span>点击调节 · 拖拽浮动 · {box.width}×{box.height}px</span>
                      </div>
                    )}

                    {(isSelected || isDraggingThis) && onInlineImageConfigChange && (
                      <>
                        {(
                          [
                            { c: 'nw', pos: '-top-2.5 -left-2.5', cur: 'cursor-nwse-resize', label: '向左上拖拽缩放图片' },
                            { c: 'ne', pos: '-top-2.5 -right-2.5', cur: 'cursor-nesw-resize', label: '向右上拖拽缩放图片' },
                            { c: 'sw', pos: '-bottom-2.5 -left-2.5', cur: 'cursor-nesw-resize', label: '向左下拖拽缩放图片' },
                            { c: 'se', pos: '-bottom-2.5 -right-2.5', cur: 'cursor-nwse-resize', label: '向右下拖拽缩放图片' },
                          ] as const
                        ).map(h => {
                          const activeHandle = isDraggingThis && drag?.mode === 'resize' && drag.handle === h.c
                          return (
                            <button
                              key={h.c}
                              type="button"
                              aria-label={h.label}
                              title="拖拽四角等比缩放图片尺寸"
                              className={`absolute ${h.pos} w-5 h-5 flex items-center justify-center bg-transparent p-0 border-0 pointer-events-auto touch-none ${h.cur} z-10`}
                              onPointerDown={e => startImagePointer(e, box, 'resize', h.c)}
                              onClick={e => e.stopPropagation()}
                            >
                              <span
                                className={`w-2.5 h-2.5 rounded-[2px] border-[1.5px] border-[#126CE0] transition-colors ${
                                  activeHandle ? 'bg-[#126CE0]' : 'bg-white'
                                }`}
                              />
                            </button>
                          )
                        })}
                      </>
                    )}

                    {isDraggingThis && drag && (
                      <div
                        className={`absolute ${alignCls} -bottom-7 whitespace-nowrap px-2 py-0.5 rounded-[var(--radius-sm)] bg-[#126CE0] text-white font-studio-mono text-[11px] pointer-events-none`}
                      >
                        {drag.mode === 'move'
                          ? `X ${drag.left} · Y ${drag.top}`
                          : `W ${drag.width}px × H ${drag.height}px`}
                      </div>
                    )}

                    {isSelected && !isDraggingThis && (
                      <div
                        className={`absolute ${alignCls} flex items-center gap-0.5 p-1 rounded-[var(--radius-md)] bg-[var(--surface-card)] border border-[var(--border-strong)] text-[var(--ink-primary)] whitespace-nowrap pointer-events-auto z-30 ${
                          toolbarBelow ? 'top-full mt-2' : 'bottom-full mb-2'
                        }`}
                        onPointerDown={e => e.stopPropagation()}
                      >
                        {onInlineImageConfigChange && box.placement === 'inline' && (
                          <>
                            {(['left', 'center', 'right'] as const).map(al => (
                              <button
                                key={al}
                                type="button"
                                aria-label={al === 'left' ? '左对齐' : al === 'center' ? '居中对齐' : '右对齐'}
                                aria-pressed={box.align === al}
                                title={al === 'left' ? '左对齐' : al === 'center' ? '居中对齐' : '右对齐'}
                                className={`h-6 w-6 rounded-[var(--radius-sm)] flex items-center justify-center cursor-pointer ${
                                  box.align === al
                                    ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)]'
                                    : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)]'
                                }`}
                                onClick={e => {
                                  e.stopPropagation()
                                  onInlineImageConfigChange(box.canonicalKey, { align: al })
                                }}
                              >
                                <Icon
                                  name={al === 'left' ? 'align-left' : al === 'center' ? 'align-center' : 'align-right'}
                                  size={12}
                                />
                              </button>
                            ))}
                            <span className="h-3.5 w-px bg-[var(--border-default)] mx-0.5" aria-hidden="true" />
                          </>
                        )}

                        {onInlineImageConfigChange && (
                          <>
                            {(
                              [
                                { v: 'inline', label: '正文' },
                                { v: 'floating', label: '浮动' },
                                { v: 'watermark', label: '水印' },
                              ] as const
                            ).map(layer => (
                              <button
                                key={layer.v}
                                type="button"
                                aria-pressed={box.placement === layer.v}
                                className={`h-6 px-1.5 rounded-[var(--radius-sm)] text-[11px] font-medium cursor-pointer ${
                                  box.placement === layer.v
                                    ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)]'
                                    : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)]'
                                }`}
                                onClick={e => {
                                  e.stopPropagation()
                                  switchLayer(layer.v)
                                }}
                              >
                                {layer.label}
                              </button>
                            ))}

                            {(box.placement === 'floating' || box.placement === 'watermark') && (
                              <>
                                <span className="h-3.5 w-px bg-[var(--border-default)] mx-0.5" aria-hidden="true" />
                                <button
                                  type="button"
                                  aria-label="降低透明度"
                                  className="h-6 w-5 rounded-[var(--radius-sm)] flex items-center justify-center text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] cursor-pointer"
                                  onClick={e => {
                                    e.stopPropagation()
                                    stepImgOpacity(-0.05)
                                  }}
                                >
                                  <Icon name="minus" size={11} />
                                </button>
                                <span className="font-studio-mono text-[10.5px] text-[var(--ink-secondary)] px-0.5">
                                  {Math.round(box.opacity * 100)}%
                                </span>
                                <button
                                  type="button"
                                  aria-label="提高透明度"
                                  className="h-6 w-5 rounded-[var(--radius-sm)] flex items-center justify-center text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] cursor-pointer"
                                  onClick={e => {
                                    e.stopPropagation()
                                    stepImgOpacity(0.05)
                                  }}
                                >
                                  <Icon name="plus" size={11} />
                                </button>
                              </>
                            )}
                            <span className="h-3.5 w-px bg-[var(--border-default)] mx-0.5" aria-hidden="true" />
                          </>
                        )}

                        <button
                          type="button"
                          className="inline-flex items-center gap-1 h-6 px-1.5 rounded-[var(--radius-sm)] text-[11px] font-medium hover:bg-[var(--accent-soft)] hover:text-[var(--accent-fg)] cursor-pointer"
                          onClick={e => {
                            e.stopPropagation()
                            onRequestReplaceInlineImage?.({
                              alt: box.alt,
                              src: box.src,
                              occurrence: box.occurrence,
                            })
                          }}
                        >
                          <Icon name="upload" size={11.5} />
                          <span>替换</span>
                        </button>
                        <button
                          type="button"
                          className="inline-flex items-center gap-1 h-6 px-1.5 rounded-[var(--radius-sm)] text-[11px] font-medium text-[var(--status-danger-fg)] hover:bg-[var(--status-danger-bg)] cursor-pointer"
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
                          <Icon name="trash" size={11.5} />
                          <span>删除</span>
                        </button>
                        {isWatermarkEditing && onExitWatermarkEdit && (
                          <button
                            type="button"
                            className="inline-flex items-center gap-1 h-6 px-2 rounded-[var(--radius-sm)] text-[11px] font-medium bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)] hover:bg-[var(--action-primary-hover)] cursor-pointer ml-0.5"
                            onClick={e => {
                              e.stopPropagation()
                              setSelectedKey(null)
                              onExitWatermarkEdit()
                            }}
                          >
                            <Icon name="check" size={11.5} />
                            <span>完成定位</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>
            </>
          )
        })()}
      </div>

      {/* 全视口拖拽隔离盾：移动/缩放头像或图片期间彻底阻断鼠标穿透到底层文字标签与工具栏 */}
      {drag && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-[var(--z-popover)] select-none touch-none"
          style={{
            cursor:
              drag.mode === 'move'
                ? 'grabbing'
                : drag.handle === 'ne' || drag.handle === 'sw'
                  ? 'nesw-resize'
                  : 'nwse-resize',
          }}
        />
      )}

      {/* 画布直改选区自适应悬浮条（B/I/标签/高亮 + 引用到 Agent + 批注） */}
      {canvasSelBubble && canEditCanvas && (
        <SelectionActionBubble
          anchor={canvasSelBubble.anchor}
          lineLabel={`L${canvasSelBubble.line}`}
          showFormat
          onFormat={kind => {
            applyFormatToActive(kind)
          }}
          onQuote={
            onQuoteToAgent
              ? () => {
                  onQuoteToAgent({
                    kind: 'text',
                    source: 'canvas',
                    text: canvasSelBubble.text,
                    line: canvasSelBubble.line,
                    sectionTitle: canvasSelBubble.sectionTitle,
                  })
                }
              : onAskAiForSelection
                ? () => {
                    onAskAiForSelection(
                      {
                        text: canvasSelBubble.text,
                        line: canvasSelBubble.line,
                        sectionTitle: canvasSelBubble.sectionTitle,
                      },
                      '',
                    )
                  }
                : undefined
          }
          onSaveToMaster={
            onSaveToMaster
              ? () => {
                  onSaveToMaster({
                    text: canvasSelBubble.text,
                    sectionTitle: canvasSelBubble.sectionTitle,
                  })
                }
              : undefined
          }
          onSubmitComment={
            onAddReviewComment
              ? comment => {
                  onAddReviewComment({
                    source: 'canvas',
                    line: canvasSelBubble.line,
                    sectionTitle: canvasSelBubble.sectionTitle,
                    excerpt: canvasSelBubble.text.slice(0, 140),
                    comment,
                  })
                }
              : undefined
          }
          onClose={() => setCanvasSelBubble(null)}
        />
      )}

      {/* 固定右下角 1:1 Figma 画布缩放 HUD（支持按钮步进 / 复位适应 / 实时同步百分比） */}
      {onUserZoomChange && (
        <div
          role="toolbar"
          aria-label={isZh ? '画布实时缩放控制' : 'Canvas zoom controls'}
          className="absolute bottom-3 right-3 z-30 flex items-center gap-0.5 p-1 rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--surface-card)] text-[var(--ink-primary)]"
          onPointerDown={e => e.stopPropagation()}
        >
          <button
            type="button"
            aria-label={ec.canvas.zoomOut}
            title={`${ec.canvas.zoomOut} (Ctrl + -)`}
            disabled={effectiveZoom <= MIN_CANVAS_ZOOM}
            onClick={() => stepZoom(-0.1)}
            className="h-6 w-6 rounded-[var(--radius-sm)] flex items-center justify-center text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)] disabled:opacity-40 cursor-pointer"
          >
            <Icon name="zoom-out" size={13} />
          </button>
          <button
            type="button"
            title={`${ec.canvas.zoomAuto} (Ctrl + 0)`}
            onClick={() => onUserZoomChange('auto')}
            className="h-6 min-w-[48px] px-1.5 rounded-[var(--radius-sm)] font-studio-mono text-[11px] font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-hover)] cursor-pointer"
          >
            {Math.round(effectiveZoom * 100)}%
          </button>
          <button
            type="button"
            aria-label={ec.canvas.zoomIn}
            title={`${ec.canvas.zoomIn} (Ctrl + +)`}
            disabled={effectiveZoom >= MAX_CANVAS_ZOOM}
            onClick={() => stepZoom(0.1)}
            className="h-6 w-6 rounded-[var(--radius-sm)] flex items-center justify-center text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)] disabled:opacity-40 cursor-pointer"
          >
            <Icon name="zoom-in" size={13} />
          </button>
          {!autoFit && (
            <>
              <span className="h-4 w-px bg-[var(--border-default)] mx-0.5" aria-hidden="true" />
              <button
                type="button"
                onClick={() => onUserZoomChange('auto')}
                className="h-6 px-2 rounded-[var(--radius-sm)] text-[11px] font-medium text-[var(--accent-fg)] hover:bg-[var(--accent-soft)] cursor-pointer"
              >
                {ec.canvas.zoomAuto}
              </button>
            </>
          )}
        </div>
      )}
    </div>
  )
})

export default PreviewPane
