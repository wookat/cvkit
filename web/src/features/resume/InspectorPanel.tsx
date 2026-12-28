// Figma UI3 右侧排版属性检查器（248px 桌面常驻可折叠 + 移动端 Popover 复用，含全模板头像与正文图片直控）
import { useEffect, useMemo, useRef, useState } from 'react'
import { useFeedback } from '../../components/Feedback'
import { useI18n } from '../../core/i18n'
import { Button, ColorField, Combobox, Icon, Select, Slider, SwatchPicker, Switch } from '../../design-system'
import AtsCheckPanel from './AtsCheckPanel'
import { enumerateInlineImages } from './imageMarkdown'
import type { AvatarMeasuredBox, InlineImageRef, PageMetrics } from './PreviewPane'
import {
  AVATAR_RADII,
  CURATED_RESUME_FONTS,
  DEFAULT_FLOATING_AVATAR,
  DEFAULT_INLINE_IMAGE_WIDTH,
  DEFAULT_WATERMARK_OPACITY,
  normalizeAvatarShape,
  normalizeAvatarUrl,
  PAPER_DIMENSIONS,
  resolvePaperSize,
  resolvePaperViewMode,
  type AvatarConfig,
  type AvatarShape,
  type ElementStyleKey,
  type ImageAlign,
  type ImagePlacement,
  type ImageShadow,
  type InlineImageConfig,
  type InspectedElementInfo,
  type PaperOptions,
  type PaperSize,
  type PaperViewMode,
  type TemplateSeed,
} from './renderContract'
import CustomCssModal from './CustomCssModal'
import ElementStyleMatrixModal from './ElementStyleMatrixModal'

const LINE_HEIGHTS = [1.2, 1.25, 1.3, 1.35, 1.4, 1.45, 1.5, 1.55, 1.6, 1.7, 1.8, 2.0]

const STUDIO_SWATCHES = [
  { hex: '#126CE0', label: '晴空蓝' },
  { hex: '#141B29', label: '深石板墨' },
  { hex: '#4F46E5', label: '靛青蓝' },
  { hex: '#047857', label: '青翠绿' },
  { hex: '#D93818', label: '珊瑚橙' },
  { hex: '#0F766E', label: '松石青' },
  { hex: '#1E3A8A', label: '深钴蓝' },
  { hex: '#4B586E', label: '石板灰' },
] as const

const ZOOM_PRESETS = [
  { value: 'auto', label: '自适应' },
  { value: '0.7', label: '70%' },
  { value: '0.85', label: '85%' },
  { value: '1', label: '100%' },
] as const

const AVATAR_SHAPE_OPTIONS: ReadonlyArray<{ value: AvatarShape; label: string }> = [
  { value: 'circle', label: '圆形' },
  { value: 'round-square', label: '圆角' },
  { value: 'square', label: '方形' },
]

const AVATAR_BORDER_WIDTHS = [0, 1, 2, 3, 4] as const

const AVATAR_BORDER_COLORS = [
  { value: 'accent', label: '主题色', swatch: 'var(--accent-fg)' },
  { value: '#ffffff', label: '纯白', swatch: '#ffffff' },
  { value: '#e6edf6', label: '浅雾灰', swatch: '#e6edf6' },
  { value: '#141B29', label: '石板墨', swatch: '#141B29' },
] as const

const IMAGE_SHADOW_OPTIONS: ReadonlyArray<{ value: ImageShadow; label: string }> = [
  { value: 'none', label: '无' },
  { value: 'soft', label: '柔和' },
  { value: 'strong', label: '立体' },
]

const IMAGE_LAYER_OPTIONS: ReadonlyArray<{ value: ImagePlacement; label: string }> = [
  { value: 'inline', label: '正文流' },
  { value: 'floating', label: '自由浮动' },
  { value: 'watermark', label: '底层水印' },
]

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v))
}

export interface InspectorPanelProps {
  tplName: string
  onOpenTemplateDrawer: () => void
  opts: PaperOptions
  onOptsChange: (next: PaperOptions) => void
  autoFitZoom: boolean
  onAutoFitZoomChange: (v: boolean) => void
  liveZoom: number
  onUserZoomChange: (v: number | 'auto') => void
  seed?: TemplateSeed
  colorInputVal: string
  targetPages: number | null
  onTargetPagesChange: (v: number | null) => void
  pageMetrics: PageMetrics | null
  fitting: boolean
  onAutoFit: () => void
  hasDefaultAvatar: boolean
  photo: string
  avatarBox: AvatarMeasuredBox | null
  onUploadPhoto: (f: File) => void
  onClearPhoto: () => void
  onInsertImage: (f: File) => void
  onUpdateImageConfig?: (key: string, patch: Partial<InlineImageConfig>) => void
  onReplaceInlineImage?: (img: InlineImageRef, file: File) => void
  onRemoveInlineImage?: (img: InlineImageRef) => void
  editingWatermarkKey?: string | null
  onToggleWatermarkEdit?: (key: string) => void
  onExportMd: () => void
  onExportPng: () => void
  onExportDocx?: () => void
  onInspectElements?: () => Partial<Record<ElementStyleKey, InspectedElementInfo>>
  md?: string
  targetJd?: string
  onTargetJdChange?: (jd: string) => void
  onAskAi?: (prompt: string) => void
  exporting: '' | 'pdf' | 'png'
  compact?: boolean
  activeTab?: 'style' | 'ats'
  onTabChange?: (tab: 'style' | 'ats') => void
  hideHeaderTabs?: boolean
}

export default function InspectorPanel({
  tplName,
  onOpenTemplateDrawer,
  opts,
  onOptsChange,
  autoFitZoom,
  onAutoFitZoomChange,
  liveZoom,
  onUserZoomChange,
  seed,
  colorInputVal,
  targetPages,
  onTargetPagesChange,
  pageMetrics,
  fitting,
  onAutoFit,
  hasDefaultAvatar,
  photo,
  avatarBox,
  onUploadPhoto,
  onClearPhoto,
  onInsertImage,
  onUpdateImageConfig,
  onReplaceInlineImage,
  onRemoveInlineImage,
  editingWatermarkKey = null,
  onToggleWatermarkEdit,
  onExportMd,
  onExportPng,
  onExportDocx,
  onInspectElements,
  md = '',
  targetJd,
  onTargetJdChange,
  onAskAi,
  exporting,
  compact = false,
  activeTab,
  onTabChange,
  hideHeaderTabs = false,
}: InspectorPanelProps) {
  const { locale, t } = useI18n()
  const { confirm } = useFeedback()
  const [localTab, setLocalTab] = useState<'style' | 'ats'>('style')
  const panelTab = activeTab ?? localTab
  const setPanelTab = (next: 'style' | 'ats') => {
    setLocalTab(next)
    onTabChange?.(next)
  }
  const [matrixOpen, setMatrixOpen] = useState(false)
  const [cssModalOpen, setCssModalOpen] = useState(false)
  const [inspectedElements, setInspectedElements] = useState<Partial<Record<ElementStyleKey, InspectedElementInfo>>>({})
  const avatarFileRef = useRef<HTMLInputElement>(null)
  const inlineImgRef = useRef<HTMLInputElement>(null)
  const inlineReplaceRef = useRef<HTMLInputElement>(null)
  const pendingReplaceTargetRef = useRef<InlineImageRef | null>(null)
  const inlineImages = useMemo(() => enumerateInlineImages(md), [md])
  const [imagesOpen, setImagesOpen] = useState(true)
  const curFontSize = opts.fontSize ?? 14
  const needsFit = Boolean(targetPages && pageMetrics && !pageMetrics.fits)
  const elemOverrideCount = Object.keys(opts.elementStyles ?? {}).length
  const hasCustomCss = Boolean(opts.customCss?.trim())

  const openElementMatrix = () => {
    setInspectedElements(onInspectElements?.() ?? {})
    setMatrixOpen(true)
  }

  const curPaperSize = resolvePaperSize(opts, seed)
  const [intlOpen, setIntlOpen] = useState(
    () => curPaperSize === 'letter' || Boolean(opts.atsBlind) || Boolean(opts.customCss),
  )

  useEffect(() => {
    if (curPaperSize === 'letter' || opts.atsBlind || opts.customCss) setIntlOpen(true)
  }, [curPaperSize, opts.atsBlind, opts.customCss])
  const targetH = (targetPages ?? Math.max(1, pageMetrics?.pageCount ?? 1)) * PAPER_DIMENSIONS[curPaperSize].heightPx
  const fillPct = pageMetrics
    ? Math.min(130, Math.round((pageMetrics.contentHeightPx / targetH) * 100))
    : null

  const hasAnyAvatar = Boolean(photo || hasDefaultAvatar)
  const avatarHidden = Boolean(opts.avatar?.hidden)
  const avatarVisible = hasAnyAvatar && !avatarHidden
  const avatarPreviewSrc =
    photo || (hasDefaultAvatar ? normalizeAvatarUrl(seed?.avatar?.url) || '/images/avatar-placeholder.svg' : '')
  const [avatarImgBroken, setAvatarImgBroken] = useState(false)
  useEffect(() => {
    setAvatarImgBroken(false)
  }, [avatarPreviewSrc])
  const curShape: AvatarShape =
    opts.avatar?.shape ??
    avatarBox?.shape ??
    (seed?.avatar ? normalizeAvatarShape(seed.avatar.type) : DEFAULT_FLOATING_AVATAR.shape)
  const curWidth = clamp(
    Math.round(
      opts.avatar?.width ??
        avatarBox?.width ??
        (seed?.avatar?.width !== undefined ? Number(seed.avatar.width) : DEFAULT_FLOATING_AVATAR.width),
    ),
    48,
    220,
  )
  const curLeft = clamp(
    Math.round(
      opts.avatar?.left ??
        avatarBox?.left ??
        (seed?.avatar ? Number(seed.avatar.left) || 0 : DEFAULT_FLOATING_AVATAR.left),
    ),
    0,
    750,
  )
  const curTop = clamp(
    Math.round(
      opts.avatar?.top ??
        avatarBox?.top ??
        (seed?.avatar ? Number(seed.avatar.top) || 0 : DEFAULT_FLOATING_AVATAR.top),
    ),
    0,
    1080,
  )
  const curBorderWidth = clamp(Math.round(opts.avatar?.borderWidth ?? 0), 0, 6)
  const curBorderColor = opts.avatar?.borderColor || 'accent'
  const curAvatarShadow: ImageShadow = opts.avatar?.shadow ?? 'none'
  const avatarCustomized = Boolean(
    opts.avatar?.floating ||
      opts.avatar?.width !== undefined ||
      opts.avatar?.shape !== undefined ||
      curBorderWidth > 0 ||
      curAvatarShadow !== 'none',
  )

  const patchAvatar = (patch: Partial<AvatarConfig>) => {
    const next: AvatarConfig = { ...opts.avatar, ...patch }
    if (!next.hidden) delete next.hidden
    onOptsChange({ ...opts, avatar: Object.keys(next).length ? next : undefined })
  }

  const moveAvatarCoord = (axis: 'left' | 'top', rawValue: number) => {
    if (!Number.isFinite(rawValue)) return
    const nextLeft = axis === 'left' ? clamp(Math.round(rawValue), 0, 750) : curLeft
    const nextTop = axis === 'top' ? clamp(Math.round(rawValue), 0, 1080) : curTop
    patchAvatar({
      floating: true,
      left: nextLeft,
      top: nextTop,
      width: curWidth,
      shape: curShape,
    })
  }

  const stepFont = (delta: number) => {
    const next = Math.min(24, Math.max(8, Number((curFontSize + delta).toFixed(1))))
    onOptsChange({ ...opts, fontSize: next })
  }

  const stepMargin = (axis: 'marginY' | 'marginX', delta: number) => {
    const base = axis === 'marginY' ? (opts.marginY ?? 36) : (opts.marginX ?? 44)
    const min = axis === 'marginY' ? 12 : 16
    const next = clamp(Math.round(base + delta), min, 72)
    onOptsChange({ ...opts, [axis]: next })
  }

  const stepLetterSpacing = (delta: number) => {
    const base = opts.letterSpacing ?? 0
    const next = clamp(Number((base + delta).toFixed(2)), -1, 4)
    onOptsChange({ ...opts, letterSpacing: next === 0 ? undefined : next })
  }

  const stepSpacing = (field: 'paragraphGap' | 'moduleGap', delta: number) => {
    const base = field === 'paragraphGap' ? (opts.paragraphGap ?? 4) : (opts.moduleGap ?? 10)
    const max = field === 'paragraphGap' ? 24 : 36
    const next = clamp(Math.round(base + delta), 0, max)
    onOptsChange({ ...opts, [field]: next })
  }

  return (
    <div className="h-full flex flex-col bg-[var(--surface-card)] text-[var(--ink-primary)] overflow-y-auto text-xs">
      <input
        ref={avatarFileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={e => {
          const f = e.target.files?.[0]
          if (f) onUploadPhoto(f)
          e.target.value = ''
        }}
      />
      <input
        ref={inlineImgRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={e => {
          const f = e.target.files?.[0]
          if (f) onInsertImage(f)
          e.target.value = ''
        }}
      />
      <input
        ref={inlineReplaceRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={e => {
          const f = e.target.files?.[0]
          const target = pendingReplaceTargetRef.current
          pendingReplaceTargetRef.current = null
          if (f && target) onReplaceInlineImage?.(target, f)
          e.target.value = ''
        }}
      />

      {(!hideHeaderTabs || (!compact && panelTab === 'style')) && (
        <div className="h-9 px-2.5 border-b border-[var(--border-default)] flex items-center justify-between gap-2 shrink-0">
          {!hideHeaderTabs ? (
            <div className="flex items-center gap-1 p-0.5 rounded-[var(--radius-md)] bg-[var(--surface-subtle)]">
              <button
                type="button"
                aria-pressed={panelTab === 'style'}
                onClick={() => setPanelTab('style')}
                className={`h-6 px-2 rounded-[var(--radius-sm)] text-[11px] font-medium cursor-pointer transition-colors ${
                  panelTab === 'style'
                    ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] border border-[var(--border-default)]'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                {t('inspector.tabStyle')}
              </button>
              <button
                type="button"
                aria-pressed={panelTab === 'ats'}
                onClick={() => setPanelTab('ats')}
                className={`h-6 px-2 rounded-[var(--radius-sm)] text-[11px] font-medium cursor-pointer transition-colors ${
                  panelTab === 'ats'
                    ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] border border-[var(--border-default)]'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                {t('inspector.tabAts')}
              </button>
            </div>
          ) : (
            <span className="text-[11px] font-medium text-[var(--ink-muted)]">版面与样式属性</span>
          )}
          {!compact && panelTab === 'style' && (
            <button
              type="button"
              onClick={() => {
                const doReset = () => {
                  onOptsChange({
                    zoom: opts.zoom,
                    showPages: opts.showPages,
                    paperView: opts.paperView,
                    color: '',
                    avatar: undefined,
                    images: opts.images,
                  })
                  onTargetPagesChange(null)
                  onAutoFitZoomChange(true)
                }
                if (elemOverrideCount > 0 || hasCustomCss) {
                  void confirm(
                    locale === 'en'
                      ? 'This will clear your custom element spacing, font sizes, margins, and custom CSS.'
                      : '将清空自定义页边距、逐元素间距/字号微调及自定义 CSS，恢复为模板默认样式。',
                    {
                      title: (locale !== 'zh' && locale !== 'zh-TW') ? 'Reset All Styling?' : '确定重置全部排版样式？',
                      danger: true,
                    },
                  ).then(ok => {
                    if (ok) doReset()
                  })
                } else {
                  doReset()
                }
              }}
              className="text-[11px] text-[var(--accent-fg)] hover:underline cursor-pointer shrink-0"
            >
              {t('inspector.reset')}
            </button>
          )}
        </div>
      )}

      {panelTab === 'ats' ? (
        <AtsCheckPanel
          md={md}
          pageCount={pageMetrics?.pageCount}
          contentHeightPx={pageMetrics?.contentHeightPx}
          overflowPx={pageMetrics?.overflowPx}
          targetPages={targetPages}
          paperSize={curPaperSize}
          hasPhoto={avatarVisible}
          atsBlind={Boolean(opts.atsBlind)}
          onEnableAtsBlind={() => onOptsChange({ ...opts, atsBlind: true })}
          jdText={targetJd}
          onJdChange={onTargetJdChange}
          onAskAi={onAskAi}
        />
      ) : (
        <>

      {/* 1. 版式模板快切（高频 1 键更换皮肤；纸张规格与欧美 ATS 无照片收进底部「海外与高级设置」） */}
      <div className="p-3 border-b border-[var(--border-default)] space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold">{t('inspector.templateAndPaper')}</span>
          <button
            type="button"
            onClick={onOpenTemplateDrawer}
            className="text-[11px] text-[var(--accent-fg)] hover:underline cursor-pointer"
          >
            {t('inspector.changeSkin')}
          </button>
        </div>
        <button
          type="button"
          onClick={onOpenTemplateDrawer}
          className="w-full h-8 px-2.5 rounded-[var(--radius-md)] bg-[var(--surface-subtle)] hover:bg-[var(--surface-hover)] flex items-center justify-between gap-2 cursor-pointer transition-colors"
        >
          <span className="flex items-center gap-1.5 min-w-0">
            <Icon name="layout-grid" size={13} className="text-[var(--accent-fg)]" />
            <span className="font-medium truncate">{tplName}</span>
          </span>
          <Icon name="chevron-right" size={13} className="text-[var(--ink-muted)]" />
        </button>
      </div>

      {/* 2. 字号步进 + 行距 + 字体 */}
      <div className="p-3 border-b border-[var(--border-default)] space-y-2.5">
        <div className="text-[11px] font-semibold">{t('inspector.typography')}</div>

        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1">
            <span className="text-[10.5px] text-[var(--ink-muted)]">{t('inspector.fontSize')}</span>
            <div className="flex items-center h-7 rounded-[var(--radius-md)] bg-[var(--surface-subtle)] px-1 justify-between">
              <button
                type="button"
                aria-label="减小字号"
                onClick={() => stepFont(-0.5)}
                className="h-6 w-6 rounded-[var(--radius-sm)] flex items-center justify-center text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] cursor-pointer"
              >
                <Icon name="minus" size={12} />
              </button>
              <span className="font-studio-mono text-[11.5px] font-medium">{curFontSize}px</span>
              <button
                type="button"
                aria-label="增大字号"
                onClick={() => stepFont(0.5)}
                className="h-6 w-6 rounded-[var(--radius-sm)] flex items-center justify-center text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] cursor-pointer"
              >
                <Icon name="plus" size={12} />
              </button>
            </div>
          </div>

          <Select
            label={t('inspector.lineHeight')}
            controlSize="sm"
            value={opts.lineHeight ?? ''}
            onValueChange={val => onOptsChange({ ...opts, lineHeight: val ? Number(val) : undefined })}
            options={[
              { value: '', label: `${seed?.lineHeight ?? 25}px` },
              ...LINE_HEIGHTS.map(v => ({ value: String(v), label: `${v}×` })),
            ]}
          />
        </div>

        <Combobox
          label={t('inspector.fontFamily')}
          controlSize="sm"
          placeholder={t('inspector.defaultSkin')}
          value={opts.fontFamily || ''}
          onValueChange={val => onOptsChange({ ...opts, fontFamily: val || undefined })}
          options={[
            { value: '', label: t('inspector.defaultSkin') },
            ...CURATED_RESUME_FONTS.map(f => ({ value: f.value, label: (locale !== 'zh' && locale !== 'zh-TW') ? f.en : f.zh })),
          ]}
        />

        {/* 文字间距快捷调节：字间距 / 段落间距 / 模块间距 */}
        <div className="space-y-1.5 pt-0.5">
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[10.5px]">
              <span className="text-[var(--ink-muted)]">{(locale !== 'zh' && locale !== 'zh-TW') ? 'Letter Spacing' : '字间距'}</span>
              {opts.letterSpacing !== undefined && (
                <button
                  type="button"
                  onClick={() => onOptsChange({ ...opts, letterSpacing: undefined })}
                  className="text-[10px] text-[var(--accent-fg)] hover:underline cursor-pointer"
                >
                  {(locale !== 'zh' && locale !== 'zh-TW') ? 'Reset' : '默认'}
                </button>
              )}
            </div>
            <div className="flex items-center h-7 rounded-[var(--radius-md)] bg-[var(--surface-subtle)] px-1 justify-between">
              <button
                type="button"
                aria-label={(locale !== 'zh' && locale !== 'zh-TW') ? 'Decrease letter spacing' : '减小字间距'}
                onClick={() => stepLetterSpacing(-0.2)}
                className="h-6 w-6 rounded-[var(--radius-sm)] flex items-center justify-center text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] cursor-pointer"
              >
                <Icon name="minus" size={11.5} />
              </button>
              <span className="font-studio-mono text-[11px] font-medium">
                {opts.letterSpacing !== undefined
                  ? `${opts.letterSpacing > 0 ? '+' : ''}${opts.letterSpacing}px`
                  : locale === 'en'
                    ? 'Auto'
                    : '默认'}
              </span>
              <button
                type="button"
                aria-label={(locale !== 'zh' && locale !== 'zh-TW') ? 'Increase letter spacing' : '增大字间距'}
                onClick={() => stepLetterSpacing(0.2)}
                className="h-6 w-6 rounded-[var(--radius-sm)] flex items-center justify-center text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] cursor-pointer"
              >
                <Icon name="plus" size={11.5} />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[10.5px]">
                <span className="text-[var(--ink-muted)]">
                  {(locale !== 'zh' && locale !== 'zh-TW') ? 'Paragraph Gap' : '段落间距'}
                </span>
                {opts.paragraphGap !== undefined && (
                  <button
                    type="button"
                    onClick={() => onOptsChange({ ...opts, paragraphGap: undefined })}
                    className="text-[10px] text-[var(--accent-fg)] hover:underline cursor-pointer"
                  >
                    {(locale !== 'zh' && locale !== 'zh-TW') ? 'Reset' : '默认'}
                  </button>
                )}
              </div>
              <div className="flex items-center h-7 rounded-[var(--radius-md)] bg-[var(--surface-subtle)] px-1 justify-between">
                <button
                  type="button"
                  aria-label={(locale !== 'zh' && locale !== 'zh-TW') ? 'Decrease paragraph gap' : '减小段落间距'}
                  onClick={() => stepSpacing('paragraphGap', -1)}
                  className="h-6 w-6 rounded-[var(--radius-sm)] flex items-center justify-center text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] cursor-pointer"
                >
                  <Icon name="minus" size={11.5} />
                </button>
                <span className="font-studio-mono text-[11px] font-medium">
                  {opts.paragraphGap !== undefined ? `${opts.paragraphGap}px` : (locale !== 'zh' && locale !== 'zh-TW') ? 'Auto' : '默认'}
                </span>
                <button
                  type="button"
                  aria-label={(locale !== 'zh' && locale !== 'zh-TW') ? 'Increase paragraph gap' : '增大段落间距'}
                  onClick={() => stepSpacing('paragraphGap', 1)}
                  className="h-6 w-6 rounded-[var(--radius-sm)] flex items-center justify-center text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] cursor-pointer"
                >
                  <Icon name="plus" size={11.5} />
                </button>
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-[10.5px]">
                <span className="text-[var(--ink-muted)]">
                  {(locale !== 'zh' && locale !== 'zh-TW') ? 'Section Gap' : '模块间距'}
                </span>
                {opts.moduleGap !== undefined && (
                  <button
                    type="button"
                    onClick={() => onOptsChange({ ...opts, moduleGap: undefined })}
                    className="text-[10px] text-[var(--accent-fg)] hover:underline cursor-pointer"
                  >
                    {(locale !== 'zh' && locale !== 'zh-TW') ? 'Reset' : '默认'}
                  </button>
                )}
              </div>
              <div className="flex items-center h-7 rounded-[var(--radius-md)] bg-[var(--surface-subtle)] px-1 justify-between">
                <button
                  type="button"
                  aria-label={(locale !== 'zh' && locale !== 'zh-TW') ? 'Decrease section gap' : '减小模块间距'}
                  onClick={() => stepSpacing('moduleGap', -2)}
                  className="h-6 w-6 rounded-[var(--radius-sm)] flex items-center justify-center text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] cursor-pointer"
                >
                  <Icon name="minus" size={11.5} />
                </button>
                <span className="font-studio-mono text-[11px] font-medium">
                  {opts.moduleGap !== undefined ? `${opts.moduleGap}px` : (locale !== 'zh' && locale !== 'zh-TW') ? 'Auto' : '默认'}
                </span>
                <button
                  type="button"
                  aria-label={(locale !== 'zh' && locale !== 'zh-TW') ? 'Increase section gap' : '增大模块间距'}
                  onClick={() => stepSpacing('moduleGap', 2)}
                  className="h-6 w-6 rounded-[var(--radius-sm)] flex items-center justify-center text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] cursor-pointer"
                >
                  <Icon name="plus" size={11.5} />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* 页边距步进（上下 / 左右）+ 正文两端对齐 */}
        <div className="grid grid-cols-2 gap-2 pt-0.5">
          <div className="space-y-1">
            <span className="text-[10.5px] text-[var(--ink-muted)]">
              {(locale !== 'zh' && locale !== 'zh-TW') ? 'Top/Bottom Margin' : '上下页边距'}
            </span>
            <div className="flex items-center h-7 rounded-[var(--radius-md)] bg-[var(--surface-subtle)] px-1 justify-between">
              <button
                type="button"
                aria-label={(locale !== 'zh' && locale !== 'zh-TW') ? 'Decrease vertical page margin' : '减小上下页边距'}
                onClick={() => stepMargin('marginY', -4)}
                className="h-6 w-6 rounded-[var(--radius-sm)] flex items-center justify-center text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] cursor-pointer"
              >
                <Icon name="minus" size={11.5} />
              </button>
              <span className="font-studio-mono text-[11px] font-medium">
                {opts.marginY !== undefined ? `${opts.marginY}px` : (locale !== 'zh' && locale !== 'zh-TW') ? 'Auto' : '默认'}
              </span>
              <button
                type="button"
                aria-label={(locale !== 'zh' && locale !== 'zh-TW') ? 'Increase vertical page margin' : '增大上下页边距'}
                onClick={() => stepMargin('marginY', 4)}
                className="h-6 w-6 rounded-[var(--radius-sm)] flex items-center justify-center text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] cursor-pointer"
              >
                <Icon name="plus" size={11.5} />
              </button>
            </div>
          </div>

          <div className="space-y-1">
            <span className="text-[10.5px] text-[var(--ink-muted)]">
              {(locale !== 'zh' && locale !== 'zh-TW') ? 'Left/Right Margin' : '左右页边距'}
            </span>
            <div className="flex items-center h-7 rounded-[var(--radius-md)] bg-[var(--surface-subtle)] px-1 justify-between">
              <button
                type="button"
                aria-label={(locale !== 'zh' && locale !== 'zh-TW') ? 'Decrease horizontal page margin' : '减小左右页边距'}
                onClick={() => stepMargin('marginX', -4)}
                className="h-6 w-6 rounded-[var(--radius-sm)] flex items-center justify-center text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] cursor-pointer"
              >
                <Icon name="minus" size={11.5} />
              </button>
              <span className="font-studio-mono text-[11px] font-medium">
                {opts.marginX !== undefined ? `${opts.marginX}px` : (locale !== 'zh' && locale !== 'zh-TW') ? 'Auto' : '默认'}
              </span>
              <button
                type="button"
                aria-label={(locale !== 'zh' && locale !== 'zh-TW') ? 'Increase horizontal page margin' : '增大左右页边距'}
                onClick={() => stepMargin('marginX', 4)}
                className="h-6 w-6 rounded-[var(--radius-sm)] flex items-center justify-center text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] cursor-pointer"
              >
                <Icon name="plus" size={11.5} />
              </button>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 pt-0.5">
          <span className="text-[11px] text-[var(--ink-secondary)]">
            {(locale !== 'zh' && locale !== 'zh-TW') ? 'Justify body text' : '正文段落两端对齐'}
          </span>
          <Switch
            checked={Boolean(opts.justify)}
            onCheckedChange={checked => onOptsChange({ ...opts, justify: checked || undefined })}
            label={(locale !== 'zh' && locale !== 'zh-TW') ? 'Justify body text' : '正文段落两端对齐'}
            hideLabel
          />
        </div>

        <Button
          variant={elemOverrideCount > 0 ? 'accent' : 'secondary'}
          size="sm"
          icon="sliders"
          className="w-full"
          onClick={openElementMatrix}
        >
          {locale === 'en'
            ? `Element Spacing & Sizes${elemOverrideCount > 0 ? ` (${elemOverrideCount})` : ''}`
            : `微调元素间距与字号${elemOverrideCount > 0 ? ` (${elemOverrideCount})` : ''}`}
        </Button>
      </div>

      {/* 3. 简历点缀色（带深/浅双主题可见圈边 + 自定义 2D 色盘 ColorField） */}
      <div className="p-3 border-b border-[var(--border-default)] space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold">{t('inspector.accentColor')}</span>
          <ColorField
            ariaLabel="自定义主题色"
            controlSize="xs"
            value={colorInputVal}
            swatches={STUDIO_SWATCHES}
            onChange={hex => onOptsChange({ ...opts, color: hex })}
          />
        </div>
        <SwatchPicker
          columns={4}
          value={colorInputVal}
          options={STUDIO_SWATCHES}
          onChange={hex => onOptsChange({ ...opts, color: hex })}
        />
      </div>

      {/* 4. 头像与图片（全 200 套官方旗舰模板可用：上传、替换、形状、边框/阴影、尺寸、坐标移动与正文插图/水印） */}
      <div className="p-3 border-b border-[var(--border-default)] space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold">{t('inspector.avatarSection')}</span>
          {avatarVisible && avatarCustomized ? (
            <button
              type="button"
              onClick={() => onOptsChange({ ...opts, avatar: undefined })}
              className="text-[11px] text-[var(--accent-fg)] hover:underline cursor-pointer"
            >
              {t('inspector.resetPos')}
            </button>
          ) : avatarHidden ? (
            <span className="text-[10.5px] text-[var(--ink-muted)]">{t('inspector.hidden')}</span>
          ) : null}
        </div>

        {/* 头像缩略图 + 上传/替换/隐藏操作 */}
        <div className="flex items-center gap-2.5">
          <div
            className="w-10 h-10 shrink-0 border border-[var(--border-default)] bg-[var(--surface-subtle)] flex items-center justify-center overflow-hidden"
            style={{ borderRadius: avatarVisible ? AVATAR_RADII[curShape] : '6px' }}
          >
            {avatarVisible && avatarPreviewSrc && !avatarImgBroken ? (
              <img
                src={avatarPreviewSrc}
                alt="当前头像"
                className="w-full h-full object-cover"
                onError={() => setAvatarImgBroken(true)}
              />
            ) : (
              <Icon name="user" size={16} className="text-[var(--ink-muted)]" />
            )}
          </div>

          <div className="flex-1 min-w-0 flex flex-wrap gap-1.5">
            <Button
              variant="secondary"
              size="sm"
              icon="upload"
              className="flex-1"
              onClick={() => avatarFileRef.current?.click()}
            >
              {avatarVisible ? t('inspector.replacePhoto') : t('inspector.uploadPhoto')}
            </Button>

            {avatarVisible && (
              <Button
                variant="ghost"
                size="sm"
                icon={hasDefaultAvatar ? 'eye-off' : 'trash'}
                title={hasDefaultAvatar ? '隐藏简历头像' : '移除已上传头像'}
                onClick={() => {
                  if (hasDefaultAvatar) {
                    patchAvatar({ hidden: true })
                  } else {
                    onClearPhoto()
                  }
                }}
              >
                {hasDefaultAvatar ? t('inspector.hide') : t('inspector.remove')}
              </Button>
            )}

            {avatarHidden && (
              <Button
                variant="accent"
                size="sm"
                icon="eye"
                onClick={() => patchAvatar({ hidden: false })}
              >
                {t('inspector.show')}
              </Button>
            )}
          </div>
        </div>

        {/* 头像形状、尺寸与精确坐标微调 */}
        {avatarVisible && (
          <div className="space-y-2 pt-0.5">
            <div className="grid grid-cols-3 gap-1">
              {AVATAR_SHAPE_OPTIONS.map(opt => {
                const active = curShape === opt.value
                return (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => patchAvatar({ shape: opt.value })}
                    className={`h-7 rounded-[var(--radius-md)] text-[11px] font-medium cursor-pointer transition-colors ${
                      active
                        ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)]'
                        : 'bg-[var(--surface-subtle)] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                )
              })}
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-[10.5px]">
                <span className="text-[var(--ink-muted)]">头像宽度</span>
                <span className="font-studio-mono text-[var(--ink-secondary)]">{curWidth}px</span>
              </div>
              <Slider
                label="头像宽度"
                min={48}
                max={180}
                step={2}
                value={clamp(curWidth, 48, 180)}
                onChange={v => patchAvatar({ width: v, shape: curShape })}
              />
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <label className="flex items-center gap-1.5 h-7 px-2 rounded-[var(--radius-md)] bg-[var(--surface-subtle)] focus-within:outline-1 focus-within:outline-[var(--brand-ring)]">
                <span className="font-studio-mono text-[10.5px] text-[var(--ink-muted)]">X</span>
                <input
                  type="number"
                  aria-label="头像横坐标 X"
                  min={0}
                  max={750}
                  step={4}
                  value={curLeft}
                  onChange={e => moveAvatarCoord('left', Number(e.target.value))}
                  className="w-full min-w-0 bg-transparent font-studio-mono text-[11px] text-[var(--ink-primary)] focus:outline-none"
                />
              </label>
              <label className="flex items-center gap-1.5 h-7 px-2 rounded-[var(--radius-md)] bg-[var(--surface-subtle)] focus-within:outline-1 focus-within:outline-[var(--brand-ring)]">
                <span className="font-studio-mono text-[10.5px] text-[var(--ink-muted)]">Y</span>
                <input
                  type="number"
                  aria-label="头像纵坐标 Y"
                  min={0}
                  max={1080}
                  step={4}
                  value={curTop}
                  onChange={e => moveAvatarCoord('top', Number(e.target.value))}
                  className="w-full min-w-0 bg-transparent font-studio-mono text-[11px] text-[var(--ink-primary)] focus:outline-none"
                />
              </label>
            </div>

            <div className="space-y-1.5 pt-0.5">
              <div className="flex items-center justify-between text-[10.5px]">
                <span className="text-[var(--ink-muted)]">边框粗细</span>
                <span className="font-studio-mono text-[var(--ink-secondary)]">
                  {curBorderWidth === 0 ? '无' : `${curBorderWidth}px`}
                </span>
              </div>
              <div className="grid grid-cols-5 gap-1">
                {AVATAR_BORDER_WIDTHS.map(bw => {
                  const active = curBorderWidth === bw
                  return (
                    <button
                      key={bw}
                      type="button"
                      aria-pressed={active}
                      onClick={() =>
                        patchAvatar({
                          borderWidth: bw,
                          borderColor: bw > 0 ? curBorderColor : undefined,
                        })
                      }
                      className={`h-6 rounded-[var(--radius-sm)] font-studio-mono text-[10.5px] cursor-pointer transition-colors ${
                        active
                          ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)] font-semibold'
                          : 'bg-[var(--surface-subtle)] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)]'
                      }`}
                    >
                      {bw === 0 ? '无' : `${bw}px`}
                    </button>
                  )
                })}
              </div>

              {curBorderWidth > 0 && (
                <div className="flex items-center justify-between gap-1 pt-0.5">
                  <div className="flex items-center gap-1 flex-wrap">
                    {AVATAR_BORDER_COLORS.map(c => {
                      const active = curBorderColor.toLowerCase() === c.value.toLowerCase()
                      return (
                        <button
                          key={c.value}
                          type="button"
                          title={c.label}
                          aria-label={`边框颜色：${c.label}`}
                          aria-pressed={active}
                          onClick={() => patchAvatar({ borderColor: c.value })}
                          className={`inline-flex items-center gap-1 h-6 px-1.5 rounded-[var(--radius-sm)] text-[10.5px] cursor-pointer border ${
                            active
                              ? 'border-[var(--brand-ring)] bg-[var(--accent-soft)] text-[var(--accent-fg)]'
                              : 'border-[var(--border-default)] bg-[var(--surface-subtle)] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)]'
                          }`}
                        >
                          <span
                            className="w-2.5 h-2.5 rounded-full border border-[var(--border-strong)] shrink-0"
                            style={{ backgroundColor: c.swatch }}
                          />
                          {c.value === 'accent' && <span>主题</span>}
                        </button>
                      )
                    })}
                  </div>
                  <ColorField
                    ariaLabel="自定义头像边框颜色"
                    controlSize="xs"
                    value={curBorderColor}
                    swatches={STUDIO_SWATCHES}
                    specialOptions={[{ value: 'accent', label: '跟随主题色', previewColor: colorInputVal }]}
                    onChange={val => patchAvatar({ borderColor: val })}
                  />
                </div>
              )}

              <div className="flex items-center justify-between text-[10.5px] pt-0.5">
                <span className="text-[var(--ink-muted)]">头像阴影</span>
                <div className="grid grid-cols-3 gap-1 w-32">
                  {IMAGE_SHADOW_OPTIONS.map(sOpt => {
                    const active = curAvatarShadow === sOpt.value
                    return (
                      <button
                        key={sOpt.value}
                        type="button"
                        aria-pressed={active}
                        onClick={() => patchAvatar({ shadow: sOpt.value })}
                        className={`h-6 rounded-[var(--radius-sm)] text-[10.5px] font-medium cursor-pointer transition-colors ${
                          active
                            ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)]'
                            : 'bg-[var(--surface-subtle)] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)]'
                        }`}
                      >
                        {sOpt.label}
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>

            {photo && hasDefaultAvatar && (
              <button
                type="button"
                onClick={onClearPhoto}
                className="text-[10.5px] text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:underline cursor-pointer"
              >
                清除自定义照片，还原模板占位图
              </button>
            )}

            <p className="text-[10.5px] leading-relaxed text-[var(--ink-muted)]">
              画布上可直接点击头像拖拽移动、拉右下角缩放或双击替换
            </p>
          </div>
        )}

        <Button
          variant="secondary"
          size="sm"
          icon="image"
          className="w-full"
          onClick={() => inlineImgRef.current?.click()}
        >
          {t('inspector.insertImage')}
        </Button>

        <p className="text-[10px] leading-relaxed text-[var(--ink-muted)]">
          图片采用公开短链托管，请勿上传证件原件
        </p>

        {inlineImages.length > 0 && onUpdateImageConfig && (
          <div className="pt-2 border-t border-[var(--border-default)] space-y-2">
            <button
              type="button"
              aria-expanded={imagesOpen}
              onClick={() => setImagesOpen(v => !v)}
              className="w-full flex items-center justify-between text-left cursor-pointer"
            >
              <span className="text-[11px] font-semibold text-[var(--ink-primary)]">
                正文插图与水印 ({inlineImages.length})
              </span>
              <Icon name={imagesOpen ? 'chevron-down' : 'chevron-right'} size={13} className="text-[var(--ink-muted)]" />
            </button>

            {imagesOpen && (
              <div className="space-y-2">
                {inlineImages.map(item => {
                  const cfg = opts.images?.[item.key] ?? {}
                  const placement: ImagePlacement = cfg.placement ?? 'inline'
                  const align: ImageAlign = cfg.align ?? 'center'
                  const width = clamp(Math.round(cfg.width ?? DEFAULT_INLINE_IMAGE_WIDTH), 40, 720)
                  const opacity = cfg.opacity ?? (placement === 'watermark' ? DEFAULT_WATERMARK_OPACITY : 1)
                  const left = clamp(Math.round(cfg.left ?? (placement === 'watermark' ? 220 : 520)), 0, 780)
                  const top = clamp(Math.round(cfg.top ?? (placement === 'watermark' ? 320 : 120)), 0, 3300)
                  const isEditingWm = editingWatermarkKey === item.key

                  const switchPlacement = (nextP: ImagePlacement) => {
                    const patch: Partial<InlineImageConfig> = { placement: nextP, width }
                    if (nextP === 'watermark') {
                      patch.left = cfg.left ?? 220
                      patch.top = cfg.top ?? 320
                      patch.opacity = opacity > 0.4 ? DEFAULT_WATERMARK_OPACITY : opacity
                    } else if (nextP === 'floating') {
                      patch.left = cfg.left ?? 520
                      patch.top = cfg.top ?? 120
                      if (placement === 'watermark') patch.opacity = 1
                    } else if (placement === 'watermark') {
                      patch.opacity = 1
                    }
                    onUpdateImageConfig(item.key, patch)
                  }

                  return (
                    <div
                      key={item.key}
                      className={`p-2 rounded-[var(--radius-md)] border space-y-2 ${
                        isEditingWm
                          ? 'border-[var(--brand-ring)] bg-[var(--accent-soft)]/35'
                          : 'border-[var(--border-default)] bg-[var(--surface-subtle)]/50'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-white overflow-hidden shrink-0 flex items-center justify-center">
                          <img src={item.src} alt={item.alt || '插图'} className="w-full h-full object-contain" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-[11px] font-medium text-[var(--ink-primary)] truncate">
                            {item.alt || `插图 #${item.occurrence + 1}`}
                          </div>
                          <div className="font-studio-mono text-[10px] text-[var(--ink-muted)]">
                            {width}px · {placement === 'watermark' ? '水印' : placement === 'floating' ? '浮动' : '正文'}
                          </div>
                        </div>
                        <div className="flex items-center gap-0.5 shrink-0">
                          {onReplaceInlineImage && (
                            <button
                              type="button"
                              title="替换图片"
                              aria-label="替换图片"
                              onClick={() => {
                                pendingReplaceTargetRef.current = {
                                  alt: item.alt,
                                  src: item.src,
                                  occurrence: item.occurrence,
                                }
                                inlineReplaceRef.current?.click()
                              }}
                              className="h-6 w-6 rounded-[var(--radius-sm)] flex items-center justify-center text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)] cursor-pointer"
                            >
                              <Icon name="upload" size={12} />
                            </button>
                          )}
                          {onRemoveInlineImage && (
                            <button
                              type="button"
                              title="删除图片"
                              aria-label="删除图片"
                              onClick={() =>
                                onRemoveInlineImage({
                                  alt: item.alt,
                                  src: item.src,
                                  occurrence: item.occurrence,
                                })
                              }
                              className="h-6 w-6 rounded-[var(--radius-sm)] flex items-center justify-center text-[var(--status-danger-fg)] hover:bg-[var(--status-danger-bg)] cursor-pointer"
                            >
                              <Icon name="trash" size={12} />
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-1">
                        {IMAGE_LAYER_OPTIONS.map(opt => {
                          const active = placement === opt.value
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              aria-pressed={active}
                              onClick={() => switchPlacement(opt.value)}
                              className={`h-6 rounded-[var(--radius-sm)] text-[10.5px] font-medium cursor-pointer transition-colors ${
                                active
                                  ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)]'
                                  : 'bg-[var(--surface-card)] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)]'
                              }`}
                            >
                              {opt.label}
                            </button>
                          )
                        })}
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[10px]">
                          <span className="text-[var(--ink-muted)]">宽度</span>
                          <span className="font-studio-mono text-[var(--ink-secondary)]">{width}px</span>
                        </div>
                        <Slider
                          label="图片宽度"
                          min={40}
                          max={720}
                          step={4}
                          value={width}
                          onChange={v => onUpdateImageConfig(item.key, { width: v })}
                        />
                      </div>

                      {placement === 'inline' ? (
                        <div className="grid grid-cols-3 gap-1">
                          {(['left', 'center', 'right'] as const).map(al => (
                            <button
                              key={al}
                              type="button"
                              aria-pressed={align === al}
                              onClick={() => onUpdateImageConfig(item.key, { align: al })}
                              className={`h-6 rounded-[var(--radius-sm)] inline-flex items-center justify-center gap-1 text-[10.5px] cursor-pointer ${
                                align === al
                                  ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)] font-medium'
                                  : 'bg-[var(--surface-card)] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)]'
                              }`}
                            >
                              <Icon
                                name={al === 'left' ? 'align-left' : al === 'center' ? 'align-center' : 'align-right'}
                                size={11}
                              />
                              <span>{al === 'left' ? '左' : al === 'center' ? '中' : '右'}</span>
                            </button>
                          ))}
                        </div>
                      ) : (
                        <div className="space-y-1.5">
                          <div className="grid grid-cols-2 gap-1.5">
                            <label className="flex items-center gap-1 h-6 px-1.5 rounded-[var(--radius-sm)] bg-[var(--surface-card)] border border-[var(--border-default)]">
                              <span className="font-studio-mono text-[10px] text-[var(--ink-muted)]">X</span>
                              <input
                                type="number"
                                aria-label="图片横坐标 X"
                                min={0}
                                max={780}
                                step={4}
                                value={left}
                                onChange={e =>
                                  onUpdateImageConfig(item.key, {
                                    left: clamp(Math.round(Number(e.target.value) || 0), 0, 780),
                                  })
                                }
                                className="w-full min-w-0 bg-transparent font-studio-mono text-[10.5px] text-[var(--ink-primary)] focus:outline-none"
                              />
                            </label>
                            <label className="flex items-center gap-1 h-6 px-1.5 rounded-[var(--radius-sm)] bg-[var(--surface-card)] border border-[var(--border-default)]">
                              <span className="font-studio-mono text-[10px] text-[var(--ink-muted)]">Y</span>
                              <input
                                type="number"
                                aria-label="图片纵坐标 Y"
                                min={0}
                                max={3300}
                                step={4}
                                value={top}
                                onChange={e =>
                                  onUpdateImageConfig(item.key, {
                                    top: clamp(Math.round(Number(e.target.value) || 0), 0, 3300),
                                  })
                                }
                                className="w-full min-w-0 bg-transparent font-studio-mono text-[10.5px] text-[var(--ink-primary)] focus:outline-none"
                              />
                            </label>
                          </div>

                          <div className="space-y-1">
                            <div className="flex items-center justify-between text-[10px]">
                              <span className="text-[var(--ink-muted)]">不透明度</span>
                              <span className="font-studio-mono text-[var(--ink-secondary)]">
                                {Math.round(opacity * 100)}%
                              </span>
                            </div>
                            <Slider
                              label="图片不透明度"
                              min={5}
                              max={100}
                              step={1}
                              value={Math.round(opacity * 100)}
                              onChange={pct => onUpdateImageConfig(item.key, { opacity: Number((pct / 100).toFixed(2)) })}
                            />
                          </div>

                          {placement === 'watermark' && onToggleWatermarkEdit && (
                            <Button
                              variant={isEditingWm ? 'primary' : 'secondary'}
                              size="sm"
                              icon={isEditingWm ? 'check' : 'move'}
                              className="w-full"
                              onClick={() => onToggleWatermarkEdit(item.key)}
                            >
                              {isEditingWm ? '完成画布定位' : '画布拖动定位'}
                            </Button>
                          )}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* 5. 目标页数与智能控页 + 健康度 */}
      <div className="p-3 border-b border-[var(--border-default)] space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold">{t('inspector.targetPages')}</span>
          <span
            className={`font-studio-mono text-[11px] font-medium ${
              fillPct === null
                ? 'text-[var(--ink-muted)]'
                : needsFit
                  ? 'text-[var(--status-danger-fg)]'
                  : 'text-[var(--status-success-fg)]'
            }`}
          >
            {fillPct === null ? '—' : `${fillPct}%${needsFit ? ` ${t('inspector.overflow')}` : ''}`}
          </span>
        </div>

        <div className="h-1.5 rounded-full bg-[var(--surface-subtle)] overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-150"
            style={{
              width: `${fillPct === null ? 0 : Math.min(100, fillPct)}%`,
              backgroundColor: needsFit ? 'var(--status-danger-solid)' : 'var(--status-success-fg)',
            }}
          />
        </div>

        <div className="grid grid-cols-4 gap-1">
          {([null, 1, 2, 3] as const).map(n => {
            const active = targetPages === n
            return (
              <button
                key={String(n)}
                type="button"
                onClick={() => onTargetPagesChange(n)}
                className={`h-7 rounded-[var(--radius-md)] text-[11.5px] font-medium cursor-pointer transition-colors ${
                  active
                    ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)]'
                    : 'bg-[var(--surface-subtle)] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
                }`}
              >
                {n === null ? t('inspector.auto') : `${n}${t('editor.pagesUnit')}`}
              </button>
            )
          })}
        </div>

        <div className="space-y-1 pt-0.5">
          <div className="flex items-center justify-between text-[10.5px] text-[var(--ink-muted)]">
            <span>{(locale !== 'zh' && locale !== 'zh-TW') ? 'Canvas Page Mode' : '画板分页模式'}</span>
            <span className="font-studio-mono">
              {PAPER_DIMENSIONS[curPaperSize].label} · {PAPER_DIMENSIONS[curPaperSize].dimLabel}
            </span>
          </div>
          <div
            role="toolbar"
            aria-label={(locale !== 'zh' && locale !== 'zh-TW') ? 'Canvas Page Mode' : '画板分页模式'}
            className="grid grid-cols-3 gap-1 p-0.5 rounded-[var(--radius-md)] bg-[var(--surface-subtle)]"
          >
            {(
              [
                { id: 'paged', zh: '固定分页', en: 'Paged' },
                { id: 'stitched', zh: '连续拼接', en: 'Stitched' },
                { id: 'infinite', zh: '无限高度', en: 'Infinite' },
              ] as const
            ).map(item => {
              const active = resolvePaperViewMode(opts) === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    onOptsChange({
                      ...opts,
                      paperView: item.id as PaperViewMode,
                      showPages: item.id !== 'infinite',
                    })
                  }
                  className={`h-6 rounded-[var(--radius-md)] text-[11px] font-medium cursor-pointer transition-colors ${
                    active
                      ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] border border-[var(--border-default)]'
                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  {(locale !== 'zh' && locale !== 'zh-TW') ? item.en : item.zh}
                </button>
              )
            })}
          </div>
        </div>

        {needsFit && (
          <Button
            variant="primary"
            size="sm"
            icon="wand"
            loading={fitting}
            className="w-full"
            onClick={onAutoFit}
          >
            {t('inspector.autoFitBtn', { pages: targetPages ?? 1 })}
          </Button>
        )}
      </div>

      {/* 6. 海外与高级设置（默认折叠，选 Letter 或开启无照片 ATS 时自动展开；缩放与导出统一归位至画布 HUD 与顶栏主菜单） */}
      <div className="p-3 space-y-2.5">
        <button
          type="button"
          aria-expanded={intlOpen}
          onClick={() => setIntlOpen(v => !v)}
          className="w-full flex items-center justify-between gap-2 text-left cursor-pointer"
        >
          <span className="text-[11px] font-semibold text-[var(--ink-primary)]">{t('inspector.advancedIntl')}</span>
          <span className="inline-flex items-center gap-1 text-[10.5px] text-[var(--ink-muted)]">
            <span className="font-studio-mono">{curPaperSize === 'letter' ? 'Letter' : 'A4'}</span>
            <Icon name={intlOpen ? 'chevron-down' : 'chevron-right'} size={13} />
          </span>
        </button>

        {intlOpen && (
          <div className="space-y-2.5 pt-0.5">
            <div className="space-y-1">
              <span className="text-[10.5px] text-[var(--ink-muted)]">{t('inspector.paperLabel')}</span>
              <div className="grid grid-cols-2 gap-1 p-0.5 rounded-[var(--radius-md)] bg-[var(--surface-subtle)]">
                {(['a4', 'letter'] as const).map((sz: PaperSize) => {
                  const active = curPaperSize === sz
                  return (
                    <button
                      key={sz}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onOptsChange({ ...opts, paperSize: sz })}
                      className={`h-6 rounded-[var(--radius-md)] text-[11px] font-medium cursor-pointer transition-colors ${
                        active
                          ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] border border-[var(--border-default)]'
                          : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                      }`}
                    >
                      {sz === 'a4' ? t('inspector.paperA4') : t('inspector.paperLetter')}
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[11px] font-medium text-[var(--ink-primary)]">{t('inspector.atsBlindTitle')}</div>
                <div className="text-[10px] text-[var(--ink-muted)]">{t('inspector.atsBlindDesc')}</div>
              </div>
              <Switch
                checked={Boolean(opts.atsBlind)}
                onCheckedChange={checked => onOptsChange({ ...opts, atsBlind: checked || undefined })}
                label={t('inspector.atsBlindTitle')}
                hideLabel
              />
            </div>

            <div className="pt-1 border-t border-[var(--border-default)]">
              <Button
                variant={hasCustomCss ? 'accent' : 'secondary'}
                size="sm"
                icon="code"
                className="w-full"
                onClick={() => setCssModalOpen(true)}
              >
                {locale === 'en'
                  ? hasCustomCss
                    ? 'Custom CSS (Active)'
                    : 'Custom Scoped CSS'
                  : hasCustomCss
                    ? '自定义样式 CSS（已生效）'
                    : '自定义样式 CSS'}
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* 移动端紧凑 Popover 内保留快捷缩放与次要格式导出；桌面端统一使用画布 HUD 与顶栏导出菜单 */}
      {compact && (
        <div className="p-3 border-t border-[var(--border-default)] space-y-2.5">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold">{t('inspector.canvasZoom')}</span>
              <span className="font-studio-mono text-[11px] text-[var(--ink-muted)]">
                {Math.round(liveZoom * 100)}%
              </span>
            </div>
            <div className="grid grid-cols-4 gap-1">
              {ZOOM_PRESETS.map(z => {
                const active =
                  z.value === 'auto'
                    ? autoFitZoom
                    : !autoFitZoom && Math.abs((opts.zoom ?? 1) - Number(z.value)) < 0.015
                return (
                  <button
                    key={z.value}
                    type="button"
                    onClick={() => onUserZoomChange(z.value === 'auto' ? 'auto' : Number(z.value))}
                    className={`h-7 rounded-[var(--radius-md)] text-[11px] font-medium cursor-pointer transition-colors ${
                      active
                        ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)]'
                        : 'bg-[var(--surface-subtle)] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)]'
                    }`}
                  >
                    {z.label}
                  </button>
                )
              })}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {onExportDocx && (
              <Button variant="secondary" size="sm" icon="file-text" className="col-span-2" onClick={onExportDocx}>
                {t('inspector.downloadDocx')}
              </Button>
            )}
            <Button variant="secondary" size="sm" icon="file-text" onClick={onExportMd}>
              {t('inspector.downloadMd')}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              icon="image"
              disabled={Boolean(exporting)}
              onClick={onExportPng}
            >
              {t('inspector.exportPngShort')}
            </Button>
          </div>
        </div>
      )}
        </>
      )}

      <ElementStyleMatrixModal
        open={matrixOpen}
        onClose={() => setMatrixOpen(false)}
        value={opts.elementStyles}
        inspected={inspectedElements}
        onChange={nextStyles => onOptsChange({ ...opts, elementStyles: nextStyles })}
      />

      <CustomCssModal
        open={cssModalOpen}
        onClose={() => setCssModalOpen(false)}
        value={opts.customCss}
        onSave={nextCss => onOptsChange({ ...opts, customCss: nextCss })}
      />
    </div>
  )
}
