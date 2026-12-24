// Figma UI3 右侧排版属性检查器（248px 桌面常驻可折叠 + 移动端 Popover 复用，含全模板头像与正文图片直控）
import { useEffect, useRef, useState } from 'react'
import { useFeedback } from '../../components/Feedback'
import { useI18n } from '../../core/i18n'
import { Button, Icon, Select, Slider, SwatchPicker, Switch } from '../../design-system'
import AtsCheckPanel from './AtsCheckPanel'
import type { AvatarMeasuredBox, PageMetrics } from './PreviewPane'
import {
  AVATAR_RADII,
  CURATED_RESUME_FONTS,
  DEFAULT_FLOATING_AVATAR,
  normalizeAvatarShape,
  normalizeAvatarUrl,
  PAPER_DIMENSIONS,
  resolvePaperSize,
  type AvatarConfig,
  type AvatarShape,
  type ElementStyleKey,
  type InspectedElementInfo,
  type PaperOptions,
  type PaperSize,
  type TemplateSeed,
} from './renderContract'
import CustomCssModal from './CustomCssModal'
import ElementStyleMatrixModal from './ElementStyleMatrixModal'

const LINE_HEIGHTS = [1.2, 1.25, 1.3, 1.35, 1.4, 1.45, 1.5, 1.55, 1.6, 1.7, 1.8, 2.0]

const STUDIO_SWATCHES = [
  { hex: '#0072E5', label: '电光蓝' },
  { hex: '#18181B', label: '纯墨黑' },
  { hex: '#7B2CBF', label: '组件紫' },
  { hex: '#0D7A40', label: '祖母绿' },
  { hex: '#D93818', label: '珊瑚橙' },
  { hex: '#0F766E', label: '松石青' },
  { hex: '#1E3A8A', label: '深钴蓝' },
  { hex: '#4B5563', label: '石板灰' },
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
  onExportMd: () => void
  onExportPng: () => void
  onExportDocx?: () => void
  onInspectElements?: () => Partial<Record<ElementStyleKey, InspectedElementInfo>>
  md?: string
  exporting: '' | 'pdf' | 'png'
  compact?: boolean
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
  onExportMd,
  onExportPng,
  onExportDocx,
  onInspectElements,
  md = '',
  exporting,
  compact = false,
}: InspectorPanelProps) {
  const { locale, t } = useI18n()
  const { confirm } = useFeedback()
  const [panelTab, setPanelTab] = useState<'style' | 'ats'>('style')
  const [matrixOpen, setMatrixOpen] = useState(false)
  const [cssModalOpen, setCssModalOpen] = useState(false)
  const [inspectedElements, setInspectedElements] = useState<Partial<Record<ElementStyleKey, InspectedElementInfo>>>({})
  const avatarFileRef = useRef<HTMLInputElement>(null)
  const inlineImgRef = useRef<HTMLInputElement>(null)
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
  const avatarCustomized = Boolean(
    opts.avatar?.floating || opts.avatar?.width !== undefined || opts.avatar?.shape !== undefined,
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

      <div className="h-9 px-2.5 border-b border-[var(--border-default)] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-1 p-0.5 rounded-[var(--radius-md)] bg-[var(--surface-subtle)]">
          <button
            type="button"
            aria-pressed={panelTab === 'style'}
            onClick={() => setPanelTab('style')}
            className={`h-6 px-2 rounded-[5px] text-[11px] font-medium cursor-pointer transition-colors ${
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
            className={`h-6 px-2 rounded-[5px] text-[11px] font-medium cursor-pointer transition-colors ${
              panelTab === 'ats'
                ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] border border-[var(--border-default)]'
                : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
            }`}
          >
            {t('inspector.tabAts')}
          </button>
        </div>
        {!compact && panelTab === 'style' && (
          <button
            type="button"
            onClick={() => {
              const doReset = () => {
                onOptsChange({ zoom: opts.zoom, showPages: opts.showPages, color: '', avatar: undefined })
                onTargetPagesChange(null)
                onAutoFitZoomChange(true)
              }
              if (elemOverrideCount > 0 || hasCustomCss) {
                void confirm(
                  locale === 'en'
                    ? 'This will clear your custom element spacing, font sizes, margins, and custom CSS.'
                    : '将清空自定义页边距、逐元素间距/字号微调及自定义 CSS，恢复为模板默认样式。',
                  {
                    title: locale === 'en' ? 'Reset All Styling?' : '确定重置全部排版样式？',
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

      {panelTab === 'ats' ? (
        <AtsCheckPanel
          md={md}
          pageCount={pageMetrics?.pageCount}
          targetPages={targetPages}
          paperSize={curPaperSize}
          hasPhoto={avatarVisible}
          atsBlind={Boolean(opts.atsBlind)}
          onEnableAtsBlind={() => onOptsChange({ ...opts, atsBlind: true })}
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
                className="h-6 w-6 rounded-[4px] flex items-center justify-center text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] cursor-pointer"
              >
                <Icon name="minus" size={12} />
              </button>
              <span className="font-studio-mono text-[11.5px] font-medium">{curFontSize}px</span>
              <button
                type="button"
                aria-label="增大字号"
                onClick={() => stepFont(0.5)}
                className="h-6 w-6 rounded-[4px] flex items-center justify-center text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] cursor-pointer"
              >
                <Icon name="plus" size={12} />
              </button>
            </div>
          </div>

          <Select
            label={t('inspector.lineHeight')}
            controlSize="sm"
            value={opts.lineHeight ?? ''}
            onChange={e =>
              onOptsChange({ ...opts, lineHeight: e.target.value ? Number(e.target.value) : undefined })
            }
          >
            <option value="">{seed?.lineHeight ?? 25}px</option>
            {LINE_HEIGHTS.map(v => (
              <option key={v} value={v}>
                {v}×
              </option>
            ))}
          </Select>
        </div>

        <Select
          label={t('inspector.fontFamily')}
          controlSize="sm"
          value={opts.fontFamily || ''}
          onChange={e => onOptsChange({ ...opts, fontFamily: e.target.value || undefined })}
        >
          <option value="">{t('inspector.defaultSkin')}</option>
          {CURATED_RESUME_FONTS.map(f => (
            <option key={f.value} value={f.value}>
              {locale === 'en' ? f.en : f.zh}
            </option>
          ))}
        </Select>

        {/* 文字间距快捷调节：字间距 / 段落间距 / 模块间距 */}
        <div className="space-y-1.5 pt-0.5">
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[10.5px]">
              <span className="text-[var(--ink-muted)]">{locale === 'en' ? 'Letter Spacing' : '字间距'}</span>
              {opts.letterSpacing !== undefined && (
                <button
                  type="button"
                  onClick={() => onOptsChange({ ...opts, letterSpacing: undefined })}
                  className="text-[10px] text-[var(--accent-fg)] hover:underline cursor-pointer"
                >
                  {locale === 'en' ? 'Reset' : '默认'}
                </button>
              )}
            </div>
            <div className="flex items-center h-7 rounded-[var(--radius-md)] bg-[var(--surface-subtle)] px-1 justify-between">
              <button
                type="button"
                aria-label={locale === 'en' ? 'Decrease letter spacing' : '减小字间距'}
                onClick={() => stepLetterSpacing(-0.2)}
                className="h-6 w-6 rounded-[4px] flex items-center justify-center text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] cursor-pointer"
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
                aria-label={locale === 'en' ? 'Increase letter spacing' : '增大字间距'}
                onClick={() => stepLetterSpacing(0.2)}
                className="h-6 w-6 rounded-[4px] flex items-center justify-center text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] cursor-pointer"
              >
                <Icon name="plus" size={11.5} />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[10.5px]">
                <span className="text-[var(--ink-muted)]">
                  {locale === 'en' ? 'Paragraph Gap' : '段落间距'}
                </span>
                {opts.paragraphGap !== undefined && (
                  <button
                    type="button"
                    onClick={() => onOptsChange({ ...opts, paragraphGap: undefined })}
                    className="text-[10px] text-[var(--accent-fg)] hover:underline cursor-pointer"
                  >
                    {locale === 'en' ? 'Reset' : '默认'}
                  </button>
                )}
              </div>
              <div className="flex items-center h-7 rounded-[var(--radius-md)] bg-[var(--surface-subtle)] px-1 justify-between">
                <button
                  type="button"
                  aria-label={locale === 'en' ? 'Decrease paragraph gap' : '减小段落间距'}
                  onClick={() => stepSpacing('paragraphGap', -1)}
                  className="h-6 w-6 rounded-[4px] flex items-center justify-center text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] cursor-pointer"
                >
                  <Icon name="minus" size={11.5} />
                </button>
                <span className="font-studio-mono text-[11px] font-medium">
                  {opts.paragraphGap !== undefined ? `${opts.paragraphGap}px` : locale === 'en' ? 'Auto' : '默认'}
                </span>
                <button
                  type="button"
                  aria-label={locale === 'en' ? 'Increase paragraph gap' : '增大段落间距'}
                  onClick={() => stepSpacing('paragraphGap', 1)}
                  className="h-6 w-6 rounded-[4px] flex items-center justify-center text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] cursor-pointer"
                >
                  <Icon name="plus" size={11.5} />
                </button>
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-[10.5px]">
                <span className="text-[var(--ink-muted)]">
                  {locale === 'en' ? 'Section Gap' : '模块间距'}
                </span>
                {opts.moduleGap !== undefined && (
                  <button
                    type="button"
                    onClick={() => onOptsChange({ ...opts, moduleGap: undefined })}
                    className="text-[10px] text-[var(--accent-fg)] hover:underline cursor-pointer"
                  >
                    {locale === 'en' ? 'Reset' : '默认'}
                  </button>
                )}
              </div>
              <div className="flex items-center h-7 rounded-[var(--radius-md)] bg-[var(--surface-subtle)] px-1 justify-between">
                <button
                  type="button"
                  aria-label={locale === 'en' ? 'Decrease section gap' : '减小模块间距'}
                  onClick={() => stepSpacing('moduleGap', -2)}
                  className="h-6 w-6 rounded-[4px] flex items-center justify-center text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] cursor-pointer"
                >
                  <Icon name="minus" size={11.5} />
                </button>
                <span className="font-studio-mono text-[11px] font-medium">
                  {opts.moduleGap !== undefined ? `${opts.moduleGap}px` : locale === 'en' ? 'Auto' : '默认'}
                </span>
                <button
                  type="button"
                  aria-label={locale === 'en' ? 'Increase section gap' : '增大模块间距'}
                  onClick={() => stepSpacing('moduleGap', 2)}
                  className="h-6 w-6 rounded-[4px] flex items-center justify-center text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] cursor-pointer"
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
              {locale === 'en' ? 'Top/Bottom Margin' : '上下页边距'}
            </span>
            <div className="flex items-center h-7 rounded-[var(--radius-md)] bg-[var(--surface-subtle)] px-1 justify-between">
              <button
                type="button"
                aria-label={locale === 'en' ? 'Decrease vertical page margin' : '减小上下页边距'}
                onClick={() => stepMargin('marginY', -4)}
                className="h-6 w-6 rounded-[4px] flex items-center justify-center text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] cursor-pointer"
              >
                <Icon name="minus" size={11.5} />
              </button>
              <span className="font-studio-mono text-[11px] font-medium">
                {opts.marginY !== undefined ? `${opts.marginY}px` : locale === 'en' ? 'Auto' : '默认'}
              </span>
              <button
                type="button"
                aria-label={locale === 'en' ? 'Increase vertical page margin' : '增大上下页边距'}
                onClick={() => stepMargin('marginY', 4)}
                className="h-6 w-6 rounded-[4px] flex items-center justify-center text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] cursor-pointer"
              >
                <Icon name="plus" size={11.5} />
              </button>
            </div>
          </div>

          <div className="space-y-1">
            <span className="text-[10.5px] text-[var(--ink-muted)]">
              {locale === 'en' ? 'Left/Right Margin' : '左右页边距'}
            </span>
            <div className="flex items-center h-7 rounded-[var(--radius-md)] bg-[var(--surface-subtle)] px-1 justify-between">
              <button
                type="button"
                aria-label={locale === 'en' ? 'Decrease horizontal page margin' : '减小左右页边距'}
                onClick={() => stepMargin('marginX', -4)}
                className="h-6 w-6 rounded-[4px] flex items-center justify-center text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] cursor-pointer"
              >
                <Icon name="minus" size={11.5} />
              </button>
              <span className="font-studio-mono text-[11px] font-medium">
                {opts.marginX !== undefined ? `${opts.marginX}px` : locale === 'en' ? 'Auto' : '默认'}
              </span>
              <button
                type="button"
                aria-label={locale === 'en' ? 'Increase horizontal page margin' : '增大左右页边距'}
                onClick={() => stepMargin('marginX', 4)}
                className="h-6 w-6 rounded-[4px] flex items-center justify-center text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] cursor-pointer"
              >
                <Icon name="plus" size={11.5} />
              </button>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 pt-0.5">
          <span className="text-[11px] text-[var(--ink-secondary)]">
            {locale === 'en' ? 'Justify body text' : '正文段落两端对齐'}
          </span>
          <Switch
            checked={Boolean(opts.justify)}
            onCheckedChange={checked => onOptsChange({ ...opts, justify: checked || undefined })}
            label={locale === 'en' ? 'Justify body text' : '正文段落两端对齐'}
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

      {/* 3. 简历点缀色（带深/浅双主题可见圈边） */}
      <div className="p-3 border-b border-[var(--border-default)] space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold">{t('inspector.accentColor')}</span>
          <label className="inline-flex items-center gap-1 px-1.5 h-6 rounded-[var(--radius-sm)] bg-[var(--surface-subtle)] hover:bg-[var(--surface-hover)] text-[10.5px] text-[var(--ink-secondary)] cursor-pointer">
            <span>{t('inspector.customColor')}</span>
            <input
              type="color"
              aria-label="自定义主题色"
              className="w-3.5 h-3.5 border-0 p-0 bg-transparent cursor-pointer"
              value={colorInputVal}
              onChange={e => onOptsChange({ ...opts, color: e.target.value })}
            />
          </label>
        </div>
        <SwatchPicker
          columns={4}
          value={colorInputVal}
          options={STUDIO_SWATCHES}
          onChange={hex => onOptsChange({ ...opts, color: hex })}
        />
      </div>

      {/* 4. 头像与图片（全 114 套模板可用：上传、替换、形状、尺寸、坐标移动、隐藏与正文插图） */}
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
            {avatarVisible && avatarPreviewSrc ? (
              <img src={avatarPreviewSrc} alt="当前头像" className="w-full h-full object-cover" />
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

      {/* 6. 海外与高级设置（默认折叠，选 Letter 或开启无照片 ATS 时自动展开） */}
      <div className="p-3 border-b border-[var(--border-default)] space-y-2.5">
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
                      className={`h-6 rounded-[5px] text-[11px] font-medium cursor-pointer transition-colors ${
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

      {/* 7. 画布缩放 + 快捷交付 */}
      <div className="p-3 space-y-2.5">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold">{t('inspector.canvasZoom')}</span>
            <span className="font-studio-mono text-[10.5px] text-[var(--ink-muted)]">
              {Math.round(liveZoom * 100)}%
            </span>
          </div>
          <Slider
            label="画布缩放比例"
            min={30}
            max={200}
            step={5}
            value={clamp(Math.round(liveZoom * 100), 30, 200)}
            onChange={pct => onUserZoomChange(Number((pct / 100).toFixed(2)))}
          />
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
                  onClick={() => {
                    if (z.value === 'auto') {
                      onUserZoomChange('auto')
                    } else {
                      onUserZoomChange(Number(z.value))
                    }
                  }}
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

        <div className="grid grid-cols-2 gap-1.5 pt-1">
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
