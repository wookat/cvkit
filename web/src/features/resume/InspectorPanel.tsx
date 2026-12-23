// Figma UI3 右侧排版属性检查器（248px 桌面常驻可折叠 + 移动端 Popover 复用，零死空洞）
import { useRef } from 'react'
import { Button, Icon, Select, SwatchPicker } from '../../design-system'
import { A4_HEIGHT_PX, type PageMetrics } from './PreviewPane'
import type { PaperOptions, TemplateSeed } from './renderContract'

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

export interface InspectorPanelProps {
  tplName: string
  onOpenTemplateDrawer: () => void
  opts: PaperOptions
  onOptsChange: (next: PaperOptions) => void
  autoFitZoom: boolean
  onAutoFitZoomChange: (v: boolean) => void
  seed?: TemplateSeed
  colorInputVal: string
  targetPages: number | null
  onTargetPagesChange: (v: number | null) => void
  pageMetrics: PageMetrics | null
  fitting: boolean
  onAutoFit: () => void
  hasAvatar: boolean
  hasPhoto: boolean
  onUploadPhoto: (f: File) => void
  onExportMd: () => void
  onExportPng: () => void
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
  seed,
  colorInputVal,
  targetPages,
  onTargetPagesChange,
  pageMetrics,
  fitting,
  onAutoFit,
  hasAvatar,
  hasPhoto,
  onUploadPhoto,
  onExportMd,
  onExportPng,
  exporting,
  compact = false,
}: InspectorPanelProps) {
  const fileRef = useRef<HTMLInputElement>(null)
  const curFontSize = opts.fontSize ?? 14
  const needsFit = Boolean(targetPages && pageMetrics && !pageMetrics.fits)

  const targetH = (targetPages ?? Math.max(1, pageMetrics?.pageCount ?? 1)) * A4_HEIGHT_PX
  const fillPct = pageMetrics
    ? Math.min(130, Math.round((pageMetrics.contentHeightPx / targetH) * 100))
    : null

  const stepFont = (delta: number) => {
    const next = Math.min(24, Math.max(8, Number((curFontSize + delta).toFixed(1))))
    onOptsChange({ ...opts, fontSize: next })
  }

  return (
    <div className="h-full flex flex-col bg-[var(--surface-card)] text-[var(--ink-primary)] overflow-y-auto text-xs">
      {hasAvatar && (
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={e => {
            const f = e.target.files?.[0]
            if (f) onUploadPhoto(f)
            e.target.value = ''
          }}
        />
      )}

      {!compact && (
        <div className="h-9 px-3 border-b border-[var(--border-default)] flex items-center justify-between shrink-0">
          <span className="text-xs font-semibold">排版属性</span>
          <button
            type="button"
            onClick={() => {
              onOptsChange({ zoom: opts.zoom, showPages: opts.showPages, color: '' })
              onTargetPagesChange(null)
              onAutoFitZoomChange(true)
            }}
            className="text-[11px] text-[var(--accent-fg)] hover:underline cursor-pointer"
          >
            重置
          </button>
        </div>
      )}

      {/* 1. 版式模板快切 */}
      <div className="p-3 border-b border-[var(--border-default)] space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold">版式模板</span>
          <button
            type="button"
            onClick={onOpenTemplateDrawer}
            className="text-[11px] text-[var(--accent-fg)] hover:underline cursor-pointer"
          >
            更换皮肤 →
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
        <div className="text-[11px] font-semibold">字号与排版密度</div>

        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1">
            <span className="text-[10.5px] text-[var(--ink-muted)]">正文字号</span>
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
            label="行距"
            controlSize="sm"
            value={opts.lineHeight ?? ''}
            onChange={e =>
              onOptsChange({ ...opts, lineHeight: e.target.value ? Number(e.target.value) : undefined })
            }
          >
            <option value="">默认 {seed?.lineHeight ?? 25}px</option>
            {LINE_HEIGHTS.map(v => (
              <option key={v} value={v}>
                {v} 倍
              </option>
            ))}
          </Select>
        </div>

        <Select
          label="正文字体"
          controlSize="sm"
          value={opts.fontFamily || ''}
          onChange={e => onOptsChange({ ...opts, fontFamily: e.target.value || undefined })}
        >
          <option value="">模板默认</option>
          <option value="'Noto Sans SC', sans-serif">思源黑体（现代无衬线）</option>
          <option value="'Noto Serif SC', serif">思源宋体（人文衬线）</option>
          <option value="'LXGW WenKai', 'Kaiti SC', serif">楷体（手写温润）</option>
          <option value="Arial, 'Helvetica Neue', sans-serif">英文无衬线</option>
          <option value="Georgia, 'Times New Roman', serif">英文衬线</option>
        </Select>
      </div>

      {/* 3. 简历点缀色（带深/浅双主题可见圈边） */}
      <div className="p-3 border-b border-[var(--border-default)] space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold">简历点缀色</span>
          <label className="inline-flex items-center gap-1 px-1.5 h-6 rounded-[var(--radius-sm)] bg-[var(--surface-subtle)] hover:bg-[var(--surface-hover)] text-[10.5px] text-[var(--ink-secondary)] cursor-pointer">
            <span>自选</span>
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

      {/* 4. 目标页数与智能控页 + A4 健康度 */}
      <div className="p-3 border-b border-[var(--border-default)] space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold">目标页数与控页</span>
          <span
            className={`font-studio-mono text-[11px] font-medium ${
              fillPct === null
                ? 'text-[var(--ink-muted)]'
                : needsFit
                  ? 'text-[var(--status-danger-fg)]'
                  : 'text-[var(--status-success-fg)]'
            }`}
          >
            {fillPct === null ? '—' : `${fillPct}%${needsFit ? ' 超页' : ''}`}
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
                {n === null ? '自适应' : `${n} 页`}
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
            智能压至 {targetPages} 页
          </Button>
        )}
      </div>

      {/* 5. 画布缩放 + 头像 + 快捷交付 */}
      <div className="p-3 space-y-2.5">
        <div className="space-y-1.5">
          <span className="text-[11px] font-semibold">画布缩放</span>
          <div className="grid grid-cols-4 gap-1">
            {ZOOM_PRESETS.map(z => {
              const active =
                z.value === 'auto' ? autoFitZoom : !autoFitZoom && String(opts.zoom ?? 1) === z.value
              return (
                <button
                  key={z.value}
                  type="button"
                  onClick={() => {
                    if (z.value === 'auto') {
                      onAutoFitZoomChange(true)
                    } else {
                      onAutoFitZoomChange(false)
                      onOptsChange({ ...opts, zoom: Number(z.value) })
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

        {hasAvatar && (
          <Button
            variant="secondary"
            size="sm"
            icon="image"
            className="w-full"
            onClick={() => fileRef.current?.click()}
          >
            {hasPhoto ? '更换证件照' : '上传证件照'}
          </Button>
        )}

        <div className="grid grid-cols-2 gap-1.5 pt-1">
          <Button variant="secondary" size="sm" icon="file-text" onClick={onExportMd}>
            下载 .md
          </Button>
          <Button
            variant="secondary"
            size="sm"
            icon="image"
            disabled={Boolean(exporting)}
            onClick={onExportPng}
          >
            导出 PNG
          </Button>
        </div>
      </div>
    </div>
  )
}
