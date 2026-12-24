// 编辑器 44px Figma UI3 紧凑工作室顶栏：默认「填表编辑 / 画布直改」双主态 + 渐进式「专业模式 ▾」下拉 + 撤销重做 + 唯一主导出菜单
import { useI18n } from '../../core/i18n'
import { isLocalId } from '../../core/localStore'
import { useTheme } from '../../core/theme'
import { Button, DropdownMenu, Icon, IconButton, Popover } from '../../design-system'
import { INSERT_SNIPPETS, type InsertSnippet } from './insertSnippets'
import InspectorPanel from './InspectorPanel'
import type { AvatarMeasuredBox, InlineImageRef, PageMetrics } from './PreviewPane'
import type {
  ElementStyleKey,
  InlineImageConfig,
  InspectedElementInfo,
  PaperOptions,
  TemplateSeed,
} from './renderContract'
import { isProMode, type StudioEditMode } from './studioMode'

export type { StudioEditMode }

export default function EditorToolbar({
  title,
  onTitleChange,
  onTitleCommit,
  tplName,
  onOpenTemplateDrawer,
  libOpen,
  onToggleLib,
  inspectorOpen,
  onToggleInspector,
  editMode,
  onEditModeChange,
  splitPreview,
  onToggleSplitPreview,
  onInsertSnippet,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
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
  editingWatermarkKey,
  onToggleWatermarkEdit,
  rid,
  onOpenHistory,
  onCopyLiveLink,
  aiOpen,
  onToggleAi,
  saveErr,
  isAuthed,
  onLogin,
  syncingOne,
  onSyncOne,
  exporting,
  md = '',
  targetJd,
  onTargetJdChange,
  onAskAi,
  onPrintPdf,
  onExportCloud,
  onExportMd,
  onExportDocx,
  onInspectElements,
  onBack,
}: {
  title: string
  onTitleChange: (v: string) => void
  onTitleCommit: () => void
  tplName: string
  onOpenTemplateDrawer: () => void
  libOpen: boolean
  onToggleLib: () => void
  inspectorOpen: boolean
  onToggleInspector: () => void
  editMode: StudioEditMode
  onEditModeChange: (m: StudioEditMode) => void
  splitPreview: boolean
  onToggleSplitPreview: () => void
  onInsertSnippet: (snippet: InsertSnippet) => void
  canUndo: boolean
  canRedo: boolean
  onUndo: () => void
  onRedo: () => void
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
  rid?: string
  onOpenHistory: () => void
  onCopyLiveLink?: () => void
  aiOpen: boolean
  onToggleAi: () => void
  saveErr: string
  isAuthed: boolean
  onLogin: () => void
  syncingOne: boolean
  onSyncOne: () => void
  exporting: '' | 'pdf' | 'png'
  md?: string
  targetJd?: string
  onTargetJdChange?: (jd: string) => void
  onAskAi?: (prompt: string) => void
  onPrintPdf: () => void
  onExportCloud: (kind: 'pdf' | 'png') => void
  onExportMd: () => void
  onExportDocx?: () => void
  onInspectElements?: () => Partial<Record<ElementStyleKey, InspectedElementInfo>>
  onBack: () => void
}) {
  const { dark, toggleDark } = useTheme()
  const { locale, toggleLocale, t } = useI18n()
  const needsFit = Boolean(targetPages && pageMetrics && !pageMetrics.fits)
  const paperLabel = (opts.paperSize ?? seed?.defaultPaper) === 'letter' ? 'US Letter' : 'A4'
  const proActive = isProMode(editMode)
  const proButtonLabel =
    editMode === 'md'
      ? `${t('editor.mode.proMenu')} · MD`
      : editMode === 'source'
        ? `${t('editor.mode.proMenu')} · ${locale === 'en' ? 'Src' : '源码'}`
        : t('editor.mode.proMenu')

  return (
    <header className="h-11 shrink-0 border-b border-[var(--border-default)] bg-[var(--surface-card)] px-2.5 sm:px-3.5 flex items-center gap-1.5 sm:gap-2">
      {/* 左区：返回 + 左侧栏切换 + 填充态行内标题 + 保存态 */}
      <IconButton icon="arrow-left" label={t('editor.back')} size="sm" onClick={onBack} />
      <IconButton
        icon="panel-left"
        label={libOpen ? '收起大纲与母库面板' : '展开大纲与母库面板'}
        variant={libOpen ? 'accent' : 'ghost'}
        size="sm"
        className="hidden lg:inline-flex"
        onClick={onToggleLib}
      />

      <input
        aria-label="简历标题"
        placeholder={t('editor.titlePlaceholder')}
        value={title}
        onChange={e => onTitleChange(e.target.value)}
        onBlur={onTitleCommit}
        onKeyDown={e => e.key === 'Enter' && e.currentTarget.blur()}
        className="h-7 min-w-0 flex-1 sm:flex-none sm:w-36 md:w-40 px-2 rounded-[var(--radius-md)] border-[1.5px] border-transparent hover:bg-[var(--surface-subtle)] focus:border-[var(--brand-ring)] focus:bg-[var(--surface-card)] bg-transparent text-[12.5px] font-semibold text-[var(--ink-primary)] truncate transition-colors"
      />

      {!saveErr && rid && (
        <span
          className="hidden xl:inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[4px] bg-[var(--status-success-bg)] text-[var(--status-success-fg)] text-[10.5px] font-medium shrink-0"
          title="按 Ctrl/Cmd + S 立即保存"
        >
          <Icon name="check" size={11} />
          {isLocalId(rid) ? t('editor.savedLocal') : t('editor.savedCloud')}
        </span>
      )}

      {/* 中区（桌面）：默认「填表编辑 | 画布直改」双主态 + 渐进式「专业模式 ▾」下拉 + 插入 + 撤销重做 */}
      <div className="hidden lg:flex flex-1 items-center justify-center gap-1.5">
        <fieldset
          aria-label={locale === 'en' ? 'Primary resume editing mode' : '简历编辑模式'}
          className="inline-flex items-center gap-0.5 rounded-[7px] bg-[var(--surface-subtle)] p-0.5 border-0 m-0"
        >
          {(
            [
              { value: 'form', label: t('editor.mode.form'), icon: 'list' },
              { value: 'canvas', label: t('editor.mode.canvas'), icon: 'edit' },
            ] as const
          ).map(opt => {
            const active = editMode === opt.value
            return (
              <button
                key={opt.value}
                type="button"
                aria-pressed={active}
                onClick={() => onEditModeChange(opt.value)}
                className={`inline-flex items-center justify-center gap-1.5 h-6 px-2.5 rounded-[5px] text-[11.5px] font-medium cursor-pointer transition-colors whitespace-nowrap border ${
                  active
                    ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] border-[var(--border-default)]'
                    : 'border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                <Icon name={opt.icon} size={12.5} />
                <span>{opt.label}</span>
              </button>
            )
          })}
        </fieldset>

        <DropdownMenu
          align="left"
          widthClass="min-w-[228px]"
          trigger={({ open, toggle }) => (
            <Button
              variant={proActive || open ? 'accent' : 'ghost'}
              size="sm"
              icon="code"
              iconRight="chevron-down"
              className="shrink-0 whitespace-nowrap"
              aria-expanded={open}
              aria-haspopup="menu"
              onClick={toggle}
            >
              {proButtonLabel}
            </Button>
          )}
          items={[
            {
              id: 'mode-md',
              label: t('editor.mode.md'),
              hint: editMode === 'md' ? (locale === 'en' ? 'Active' : '当前') : 'Markdown',
              icon: 'edit',
              onSelect: () => onEditModeChange('md'),
            },
            {
              id: 'mode-source',
              label: t('editor.mode.source'),
              hint: editMode === 'source' ? (locale === 'en' ? 'Active' : '当前') : 'Code',
              icon: 'code',
              onSelect: () => onEditModeChange('source'),
            },
            ...(proActive
              ? [
                  {
                    id: 'toggle-split',
                    label: t('editor.splitPreview'),
                    hint: splitPreview ? (locale === 'en' ? 'On' : '已开') : locale === 'en' ? 'Off' : '已关',
                    icon: 'columns' as const,
                    dividerBefore: true,
                    onSelect: onToggleSplitPreview,
                  },
                ]
              : []),
            {
              id: 'toggle-master-lib',
              label: t('editor.mode.proMaster'),
              hint: libOpen ? (locale === 'en' ? 'Hide' : '收起') : t('editor.mode.proMasterHint'),
              icon: 'layers',
              dividerBefore: true,
              onSelect: onToggleLib,
            },
          ]}
        />

        {editMode !== 'form' && (
          <DropdownMenu
            align="left"
            widthClass="min-w-[236px]"
            trigger={({ open, toggle }) => (
              <Button
                variant={open ? 'accent' : 'secondary'}
                size="sm"
                icon="plus"
                iconRight="chevron-down"
                className="shrink-0 whitespace-nowrap"
                aria-expanded={open}
                title="一键在当前行下方插入实习/项目/教育/多栏对齐行/表格/分割线"
                onClick={toggle}
              >
                {t('editor.insert')}
              </Button>
            )}
            items={INSERT_SNIPPETS.map((s, idx) => ({
              id: s.id,
              label: s.label,
              hint: s.category === 'section' ? '经历' : '排版',
              dividerBefore: idx > 0 && INSERT_SNIPPETS[idx - 1].category !== s.category,
              onSelect: () => onInsertSnippet(s),
            }))}
          />
        )}

        {(canUndo || canRedo) && (
          <div className="flex items-center gap-0.5 pl-1 border-l border-[var(--border-default)]">
            <IconButton
              icon="undo"
              label={locale === 'en' ? 'Undo (Ctrl+Z)' : '撤销（Ctrl+Z）'}
              size="sm"
              disabled={!canUndo}
              onClick={onUndo}
            />
            <IconButton
              icon="redo"
              label={locale === 'en' ? 'Redo (Ctrl+Shift+Z)' : '重做（Ctrl+Shift+Z）'}
              size="sm"
              disabled={!canRedo}
              onClick={onRedo}
            />
          </div>
        )}
      </div>

      <div className="flex-1 lg:hidden" />

      {/* 移动端与平板（<1024px）：排版设置 Popover（复用 InspectorPanel） */}
      <div className="lg:hidden">
        <Popover
          align="right"
          mobileSheet
          panelClassName="p-0"
          trigger={({ open, toggle }) => (
            <Button
              variant={needsFit ? 'accent' : open ? 'secondary' : 'ghost'}
              size="sm"
              icon="sliders"
              aria-expanded={open}
              onClick={toggle}
            >
              <span>{t('editor.layout')}</span>
            </Button>
          )}
        >
          {close => (
            <div>
              <div className="px-3 py-2 border-b border-[var(--border-default)] flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[var(--ink-primary)]">{t('editor.layoutTools')}</span>
                <IconButton icon="x" label="关闭排版面板" size="sm" onClick={close} />
              </div>
              <div className="p-2.5 border-b border-[var(--border-default)] grid grid-cols-3 gap-1.5">
                <Button
                  variant={aiOpen ? 'accent' : 'secondary'}
                  size="sm"
                  icon="sparkles"
                  onClick={() => {
                    close()
                    onToggleAi()
                  }}
                >
                  AI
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
                    历史
                  </Button>
                )}
                <Button variant="secondary" size="sm" icon={dark ? 'sun' : 'moon'} onClick={toggleDark}>
                  {dark ? '浅色' : '深色'}
                </Button>
              </div>
              <InspectorPanel
                compact
                tplName={tplName}
                onOpenTemplateDrawer={() => {
                  close()
                  onOpenTemplateDrawer()
                }}
                opts={opts}
                onOptsChange={onOptsChange}
                autoFitZoom={autoFitZoom}
                onAutoFitZoomChange={onAutoFitZoomChange}
                liveZoom={liveZoom}
                onUserZoomChange={onUserZoomChange}
                seed={seed}
                colorInputVal={colorInputVal}
                targetPages={targetPages}
                onTargetPagesChange={onTargetPagesChange}
                pageMetrics={pageMetrics}
                fitting={fitting}
                onAutoFit={() => {
                  close()
                  onAutoFit()
                }}
                hasDefaultAvatar={hasDefaultAvatar}
                photo={photo}
                avatarBox={avatarBox}
                onUploadPhoto={onUploadPhoto}
                onClearPhoto={onClearPhoto}
                onInsertImage={onInsertImage}
                onUpdateImageConfig={onUpdateImageConfig}
                onReplaceInlineImage={onReplaceInlineImage}
                onRemoveInlineImage={onRemoveInlineImage}
                editingWatermarkKey={editingWatermarkKey}
                onToggleWatermarkEdit={onToggleWatermarkEdit}
                onExportMd={() => {
                  close()
                  onExportMd()
                }}
                onExportPng={() => {
                  close()
                  onExportCloud('png')
                }}
                onExportDocx={
                  onExportDocx
                    ? () => {
                        close()
                        onExportDocx()
                      }
                    : undefined
                }
                onInspectElements={onInspectElements}
                md={md}
                targetJd={targetJd}
                onTargetJdChange={onTargetJdChange}
                onAskAi={
                  onAskAi
                    ? prompt => {
                        close()
                        onAskAi(prompt)
                      }
                    : undefined
                }
                exporting={exporting}
              />
            </div>
          )}
        </Popover>
      </div>

      {/* 桌面右区：诚实页数/缩放指示 + 历史 + AI + 深浅 + 同步 + 右侧属性栏开关 + 唯一主导出菜单 */}
      <div className="hidden 2xl:flex items-center gap-1.5 h-7 px-2 rounded-[var(--radius-md)] bg-[var(--surface-subtle)] font-studio-mono text-[11px] text-[var(--ink-secondary)] whitespace-nowrap shrink-0">
        <span
          className="w-1.5 h-1.5 rounded-full"
          style={{ backgroundColor: needsFit ? 'var(--status-danger-solid)' : 'var(--status-success-fg)' }}
        />
        <span>
          {paperLabel} · {pageMetrics?.pageCount ?? 1}
          {targetPages ? `/${targetPages}` : ''} {t('editor.pagesUnit')} · {Math.round(liveZoom * 100)}%
        </span>
      </div>

      {rid && !isLocalId(rid) && onCopyLiveLink && (
        <IconButton
          icon="eye"
          label="复制 Agent 实时观摩链接（免登录实时看 Agent 改简历）"
          size="sm"
          className="hidden sm:inline-flex"
          onClick={onCopyLiveLink}
        />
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
        variant={aiOpen ? 'primary' : 'accent'}
        size="sm"
        icon="sparkles"
        aria-pressed={aiOpen}
        title={locale === 'en' ? 'Open AI Resume Agent (Ctrl+I)' : '打开 AI 简历 Agent（快捷键 Ctrl+I）'}
        className="hidden sm:inline-flex"
        onClick={onToggleAi}
      >
        <span className="hidden lg:inline">AI Agent</span>
      </Button>

      <a
        href="/docs/cvmd-syntax"
        target="_blank"
        rel="noopener noreferrer"
        title={locale === 'en' ? 'Open CVMD & Agent User Guide' : '查看 CVMD 语法与使用指南（新标签页）'}
        aria-label={locale === 'en' ? 'User Guide' : '使用指南'}
        className="hidden sm:inline-flex items-center gap-1 h-7 px-2 rounded-[var(--radius-md)] text-[11.5px] font-medium text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)] transition-colors shrink-0"
      >
        <Icon name="book-open" size={13} />
        <span className="hidden xl:inline">{locale === 'en' ? 'Guide' : '指南'}</span>
      </a>

      <button
        type="button"
        onClick={toggleLocale}
        aria-label={t('nav.langSwitch')}
        title={t('nav.langSwitch')}
        className="hidden sm:inline-flex items-center justify-center h-7 px-2 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-subtle)] hover:bg-[var(--surface-hover)] font-studio-mono text-[11px] font-semibold text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer transition-colors"
      >
        {t('nav.langBadge')}
      </button>

      <IconButton
        icon={dark ? 'sun' : 'moon'}
        label={dark ? t('nav.themeToLight') : t('nav.themeToDark')}
        size="sm"
        className="hidden sm:inline-flex"
        onClick={toggleDark}
      />

      {!isAuthed && (
        <Button variant="ghost" size="sm" icon="cloud" className="hidden xl:inline-flex" onClick={onLogin}>
          {t('editor.loginSync')}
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
          {t('editor.syncToCloud')}
        </Button>
      )}

      <IconButton
        icon="panel-right"
        label={inspectorOpen ? '收起右侧排版属性栏' : '展开右侧排版属性栏'}
        variant={inspectorOpen ? 'accent' : 'ghost'}
        size="sm"
        className="hidden lg:inline-flex"
        onClick={onToggleInspector}
      />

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
            {exporting ? t('editor.rendering') : t('editor.exportPdf')}
          </Button>
        )}
        items={[
          {
            id: 'print-pdf',
            label: t('editor.exportPrintPdf'),
            hint: t('editor.exportRecommended'),
            icon: 'printer',
            onSelect: onPrintPdf,
          },
          {
            id: 'cloud-pdf',
            label: t('editor.exportCloudPdf'),
            icon: 'download',
            disabled: Boolean(exporting),
            onSelect: () => onExportCloud('pdf'),
          },
          ...(onExportDocx
            ? [
                {
                  id: 'docx',
                  label: t('editor.exportDocx'),
                  hint: t('editor.exportDocxHint'),
                  icon: 'file-text' as const,
                  onSelect: onExportDocx,
                },
              ]
            : []),
          {
            id: 'cloud-png',
            label: t('editor.exportPng'),
            icon: 'image',
            disabled: Boolean(exporting),
            onSelect: () => onExportCloud('png'),
          },
          {
            id: 'md',
            label: t('editor.exportMd'),
            icon: 'file-text',
            dividerBefore: true,
            onSelect: onExportMd,
          },
        ]}
      />
    </header>
  )
}
