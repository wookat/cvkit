// 编辑器 52px 静谧单行顶栏：返回 + 行内标题 + 换模板 + 母库开关 + 源码/内容分段 + 排版 Popover + 历史/AI/主题 + 导出 Dropdown
import { useRef } from 'react'
import { isLocalId } from '../../core/localStore'
import { useTheme } from '../../core/theme'
import { Badge, Button, DropdownMenu, Icon, IconButton, Popover, Select, Tabs } from '../../design-system'
import type { PageMetrics } from './PreviewPane'
import type { PaperOptions, TemplateSeed } from './renderContract'

const LINE_HEIGHTS = [1.2, 1.25, 1.3, 1.35, 1.4, 1.45, 1.5, 1.55, 1.6, 1.7, 1.8, 2.0]
const CURATED_COLORS = [
  { hex: '#1C1917', label: '曜石墨' },
  { hex: '#1E40AF', label: '靛青蓝' },
  { hex: '#0F766E', label: '松石青' },
  { hex: '#065F46', label: '森黛绿' },
  { hex: '#7C2D12', label: '胡桃棕' },
  { hex: '#9F1239', label: '绛梅红' },
  { hex: '#4338CA', label: '藏青紫' },
  { hex: '#374151', label: '石板灰' },
] as const

const ZOOM_PRESETS = [
  { value: 'auto', label: '自适应' },
  { value: '0.7', label: '70%' },
  { value: '0.85', label: '85%' },
  { value: '1', label: '100%' },
  { value: '1.25', label: '125%' },
] as const

export default function EditorToolbar({
  title,
  onTitleChange,
  onTitleCommit,
  tplName,
  onOpenTemplateDrawer,
  libOpen,
  onToggleLib,
  mode,
  onModeChange,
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
  rid,
  onOpenHistory,
  aiOpen,
  onToggleAi,
  saveErr,
  isAuthed,
  onLogin,
  syncingOne,
  onSyncOne,
  exporting,
  onPrintPdf,
  onExportCloud,
  onExportMd,
  onBack,
}: {
  title: string
  onTitleChange: (v: string) => void
  onTitleCommit: () => void
  tplName: string
  onOpenTemplateDrawer: () => void
  libOpen: boolean
  onToggleLib: () => void
  mode: 'md' | 'rich'
  onModeChange: (m: 'md' | 'rich') => void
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
  rid?: string
  onOpenHistory: () => void
  aiOpen: boolean
  onToggleAi: () => void
  saveErr: string
  isAuthed: boolean
  onLogin: () => void
  syncingOne: boolean
  onSyncOne: () => void
  exporting: '' | 'pdf' | 'png'
  onPrintPdf: () => void
  onExportCloud: (kind: 'pdf' | 'png') => void
  onExportMd: () => void
  onBack: () => void
}) {
  const { dark, toggleDark } = useTheme()
  const fileRef = useRef<HTMLInputElement>(null)
  const curFontSize = opts.fontSize ?? 14
  const needsFit = Boolean(targetPages && pageMetrics && !pageMetrics.fits)

  const stepFont = (delta: number) => {
    const next = Math.min(24, Math.max(8, Number((curFontSize + delta).toFixed(1))))
    onOptsChange({ ...opts, fontSize: next })
  }

  return (
    <header className="h-[52px] shrink-0 border-b border-[var(--border-default)] bg-[var(--surface-card)] px-2.5 sm:px-4 flex items-center gap-1.5 sm:gap-2">
      {/* 隐藏照片上传 input（选中后重置 value 保证可重复上传同名文件） */}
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

      {/* 左区：返回 + 弹性标题（390px 绝不溢出） + 换模板 */}
      <IconButton icon="arrow-left" label="返回上一页" size="sm" onClick={onBack} />
      <input
        aria-label="简历标题"
        placeholder="未命名简历"
        value={title}
        onChange={e => onTitleChange(e.target.value)}
        onBlur={onTitleCommit}
        onKeyDown={e => e.key === 'Enter' && e.currentTarget.blur()}
        className="h-8 min-w-0 flex-1 sm:flex-none sm:w-36 md:w-40 px-2 rounded-[var(--radius-md)] border border-transparent hover:border-[var(--border-default)] focus:border-[var(--accent-fg)] focus:bg-[var(--surface-card)] bg-transparent text-[13px] font-semibold text-[var(--ink-primary)] truncate focus:outline-none transition-colors"
      />
      <Button
        variant="secondary"
        size="sm"
        icon="layout-grid"
        className="hidden sm:inline-flex max-w-[132px]"
        onClick={onOpenTemplateDrawer}
      >
        <span className="truncate">{tplName}</span>
      </Button>

      {/* 中区（桌面）：母库折叠开关 + 源码/内容切换 */}
      <div className="hidden md:flex items-center gap-1.5 pl-1 border-l border-[var(--border-default)]">
        <Button
          variant={libOpen ? 'accent' : 'ghost'}
          size="sm"
          icon="sidebar"
          aria-pressed={libOpen}
          onClick={onToggleLib}
        >
          母库
        </Button>

        <Tabs
          size="sm"
          ariaLabel="编辑模式"
          value={mode}
          onChange={onModeChange}
          options={[
            { value: 'md', label: '源码' },
            { value: 'rich', label: '内容模式' },
          ]}
        />
      </div>

      {/* 排版 Popover（移动端自动使用安全全宽浮层，绝不裁切左右边缘） */}
      <Popover
        align="right"
        mobileSheet
        panelClassName="sm:w-[336px] p-4 space-y-4"
        trigger={({ open, toggle }) => (
          <Button
            variant={needsFit ? 'accent' : open ? 'secondary' : 'ghost'}
            size="sm"
            icon="sliders"
            iconRight="chevron-down"
            aria-expanded={open}
            onClick={toggle}
          >
            <span>排版</span>
            {needsFit && <span className="w-1.5 h-1.5 rounded-full bg-[var(--status-warning-fg)]" />}
          </Button>
        )}
      >
        {close => (
          <div className="space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-[var(--ink-primary)] text-[13px]">排版与工具</span>
              <button
                type="button"
                className="text-[11px] text-[var(--accent-fg)] hover:underline cursor-pointer"
                onClick={() => {
                  onOptsChange({ zoom: opts.zoom, color: '' })
                  onTargetPagesChange(null)
                  onAutoFitZoomChange(true)
                }}
              >
                恢复默认
              </button>
            </div>

            {/* 移动端快捷工具条：换模板 / 传照片 / 历史 / AI / 明暗切换 / 同步云端 */}
            <div className="grid grid-cols-2 gap-2 sm:hidden pb-2 border-b border-[var(--border-default)]">
              <Button
                variant="secondary"
                size="sm"
                icon="layout-grid"
                onClick={() => {
                  close()
                  onOpenTemplateDrawer()
                }}
              >
                换模板
              </Button>
              <Button
                variant={aiOpen ? 'accent' : 'secondary'}
                size="sm"
                icon="sparkles"
                onClick={() => {
                  close()
                  onToggleAi()
                }}
              >
                AI 助手
              </Button>
              {rid && (
                <Button
                  variant="secondary"
                  size="sm"
                  icon="history"
                  onClick={() => {
                    close()
                    onOpenHistory()
                  }}
                >
                  版本历史
                </Button>
              )}
              <Button
                variant="secondary"
                size="sm"
                icon={dark ? 'sun' : 'moon'}
                onClick={toggleDark}
              >
                {dark ? '浅色模式' : '深色模式'}
              </Button>
              {hasAvatar && (
                <Button
                  variant="secondary"
                  size="sm"
                  icon="image"
                  onClick={() => {
                    close()
                    fileRef.current?.click()
                  }}
                >
                  {hasPhoto ? '更换照片' : '上传照片'}
                </Button>
              )}
              {isAuthed && rid && isLocalId(rid) && (
                <Button
                  variant="accent"
                  size="sm"
                  icon="cloud"
                  loading={syncingOne}
                  onClick={() => {
                    close()
                    onSyncOne()
                  }}
                >
                  同步云端
                </Button>
              )}
            </div>

            {/* 字号步进器 + 行距 */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <span className="text-[11px] font-medium text-[var(--ink-secondary)]">正文字号</span>
                <div className="flex items-center rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--surface-canvas)] overflow-hidden">
                  <button
                    type="button"
                    aria-label="减小字号"
                    onClick={() => stepFont(-0.5)}
                    className="h-8 w-8 flex items-center justify-center hover:bg-[var(--surface-hover)] cursor-pointer"
                  >
                    <Icon name="minus" size={13} />
                  </button>
                  <span className="flex-1 text-center font-atelier-mono text-xs font-medium">
                    {curFontSize}px
                  </span>
                  <button
                    type="button"
                    aria-label="增大字号"
                    onClick={() => stepFont(0.5)}
                    className="h-8 w-8 flex items-center justify-center hover:bg-[var(--surface-hover)] cursor-pointer"
                  >
                    <Icon name="plus" size={13} />
                  </button>
                </div>
              </div>

              <Select
                label="行距"
                value={opts.lineHeight ?? ''}
                onChange={e =>
                  onOptsChange({ ...opts, lineHeight: e.target.value ? Number(e.target.value) : undefined })
                }
              >
                <option value="">默认 ({seed?.lineHeight ?? 25}px)</option>
                {LINE_HEIGHTS.map(v => (
                  <option key={v} value={v}>
                    {v} 倍
                  </option>
                ))}
              </Select>
            </div>

            {/* 字体 */}
            <Select
              label="正文字体"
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

            {/* 精选 8 色 + 自定义取色器 */}
            <div className="space-y-1.5">
              <span className="text-[11px] font-medium text-[var(--ink-secondary)]">主题色</span>
              <div className="flex items-center gap-1.5 flex-wrap">
                {CURATED_COLORS.map(c => {
                  const active = colorInputVal.toLowerCase() === c.hex.toLowerCase()
                  return (
                    <button
                      key={c.hex}
                      type="button"
                      aria-label={`选择主题色 ${c.label}`}
                      title={c.label}
                      onClick={() => onOptsChange({ ...opts, color: c.hex })}
                      className={`w-6 h-6 rounded-full border-2 cursor-pointer transition-transform ${
                        active ? 'scale-110 border-[var(--accent-fg)]' : 'border-transparent hover:scale-105'
                      }`}
                      style={{ backgroundColor: c.hex }}
                    />
                  )
                })}
                <label
                  title="自定义主题色"
                  className="inline-flex items-center gap-1 px-2 h-6 rounded-full border border-[var(--border-strong)] bg-[var(--surface-canvas)] text-[11px] text-[var(--ink-secondary)] cursor-pointer"
                >
                  <span>自选</span>
                  <input
                    type="color"
                    aria-label="自定义主题色"
                    className="w-4 h-4 border-0 p-0 bg-transparent cursor-pointer"
                    value={colorInputVal}
                    onChange={e => onOptsChange({ ...opts, color: e.target.value })}
                  />
                </label>
              </div>
            </div>

            {/* 目标页数 + 一键适配 */}
            <div className="space-y-1.5 pt-2 border-t border-[var(--border-default)]">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-[var(--ink-secondary)]">目标页数控制</span>
                {targetPages && pageMetrics && (
                  <Badge tone={pageMetrics.fits ? 'success' : 'warning'}>
                    {pageMetrics.fits ? '已贴合' : `超出 ${pageMetrics.overflowPx}px`}
                  </Badge>
                )}
              </div>
              <div className="grid grid-cols-4 gap-1">
                {([null, 1, 2, 3] as const).map(n => {
                  const active = targetPages === n
                  return (
                    <button
                      key={String(n)}
                      type="button"
                      onClick={() => onTargetPagesChange(n)}
                      className={`h-8 rounded-[var(--radius-md)] border text-xs font-medium cursor-pointer transition-colors ${
                        active
                          ? 'bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)] border-transparent'
                          : 'bg-[var(--surface-canvas)] text-[var(--ink-secondary)] border-[var(--border-default)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      {n === null ? '自适应' : `${n} 页`}
                    </button>
                  )
                })}
              </div>
              {needsFit && (
                <Button
                  variant="accent"
                  size="sm"
                  icon="wand"
                  loading={fitting}
                  className="w-full mt-1"
                  onClick={() => {
                    close()
                    onAutoFit()
                  }}
                >
                  一键自动适配 {targetPages} 页
                </Button>
              )}
            </div>

            {/* 预览缩放 */}
            <div className="space-y-1.5 pt-2 border-t border-[var(--border-default)]">
              <span className="text-[11px] font-medium text-[var(--ink-secondary)]">预览缩放</span>
              <div className="grid grid-cols-5 gap-1">
                {ZOOM_PRESETS.map(z => {
                  const active = z.value === 'auto' ? autoFitZoom : !autoFitZoom && String(opts.zoom ?? 1) === z.value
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
                      className={`h-7 rounded-[var(--radius-sm)] border text-[11px] font-medium cursor-pointer transition-colors ${
                        active
                          ? 'bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)] border-transparent'
                          : 'bg-[var(--surface-canvas)] text-[var(--ink-secondary)] border-[var(--border-default)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      {z.label}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        )}
      </Popover>

      <div className="hidden sm:block flex-1" />

      {/* 右区：静默保存态 + 照片 + 历史 + AI + 明暗切换 + 同步 + 主导出 Dropdown（sm 以下仅保留主导出，其余收进排版浮层） */}
      {!saveErr && rid ? (
        <span
          className="hidden xl:inline-flex items-center gap-1 text-[11px] text-[var(--ink-muted)] mr-1"
          title="按 Ctrl/Cmd + S 立即保存"
        >
          <Icon name="check" size={12} />
          {isLocalId(rid) ? '本地自动保存' : '云端已保存'}
        </span>
      ) : null}

      {hasAvatar && (
        <Button
          variant="ghost"
          size="sm"
          icon="image"
          className="hidden xl:inline-flex"
          onClick={() => fileRef.current?.click()}
        >
          {hasPhoto ? '换照片' : '照片'}
        </Button>
      )}

      {rid && (
        <IconButton
          icon="history"
          label="版本历史"
          size="sm"
          className="hidden sm:inline-flex"
          onClick={onOpenHistory}
        />
      )}

      <Button
        variant={aiOpen ? 'accent' : 'ghost'}
        size="sm"
        icon="sparkles"
        aria-pressed={aiOpen}
        className="hidden sm:inline-flex"
        onClick={onToggleAi}
      >
        <span className="hidden lg:inline">AI</span>
      </Button>

      <IconButton
        icon={dark ? 'sun' : 'moon'}
        label={dark ? '切换至浅色暖纸模式' : '切换至深色曜石模式'}
        size="sm"
        className="hidden sm:inline-flex"
        onClick={toggleDark}
      />

      {!isAuthed && (
        <Button variant="ghost" size="sm" icon="cloud" className="hidden xl:inline-flex" onClick={onLogin}>
          登录同步
        </Button>
      )}
      {isAuthed && rid && isLocalId(rid) && (
        <Button
          variant="secondary"
          size="sm"
          icon="cloud"
          loading={syncingOne}
          className="hidden xl:inline-flex"
          onClick={onSyncOne}
        >
          同步云端
        </Button>
      )}

      <DropdownMenu
        align="right"
        widthClass="min-w-[200px]"
        trigger={({ open, toggle }) => (
          <Button
            variant="primary"
            size="sm"
            icon="download"
            iconRight="chevron-down"
            loading={Boolean(exporting)}
            aria-expanded={open}
            aria-haspopup="menu"
            onClick={toggle}
          >
            {exporting ? '渲染中' : '导出'}
          </Button>
        )}
        items={[
          {
            id: 'print-pdf',
            label: '打印 / 导出 PDF',
            hint: '推荐',
            icon: 'printer',
            onSelect: onPrintPdf,
          },
          {
            id: 'cloud-pdf',
            label: '云端高清 PDF',
            icon: 'download',
            disabled: Boolean(exporting),
            onSelect: () => onExportCloud('pdf'),
          },
          {
            id: 'cloud-png',
            label: '导出高清 PNG',
            icon: 'image',
            disabled: Boolean(exporting),
            onSelect: () => onExportCloud('png'),
          },
          {
            id: 'md',
            label: '下载 Markdown (.md)',
            icon: 'file-text',
            dividerBefore: true,
            onSelect: onExportMd,
          },
        ]}
      />
    </header>
  )
}
