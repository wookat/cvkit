// 编辑器 44px Figma UI3 紧凑工作室顶栏：默认「填表编辑 / 画布直改」双主态 + 渐进式「专业模式 ▾」下拉 + 撤销重做 + 唯一主导出菜单
import type { AtsTier } from '../../../../shared/templateCatalogMeta'
import LanguageSwitcher from '../../components/LanguageSwitcher'
import { getEditorCopy } from '../../core/editorCopy'
import { useI18n } from '../../core/i18n'
import { isLocalId } from '../../core/localStore'
import { useTheme } from '../../core/theme'
import { Button, DropdownMenu, Icon, IconButton, Popover } from '../../design-system'
import { getInsertSnippets, type InsertSnippet } from './insertSnippets'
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
  undoLabel,
  redoLabel,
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
  onOpenSubmitTemplate,
  onOpenCritiqueShare,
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
  onExportDualPdf,
  templateAtsTier,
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
  undoLabel?: string
  redoLabel?: string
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
  onOpenSubmitTemplate?: () => void
  onOpenCritiqueShare?: () => void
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
  onExportDualPdf?: () => void
  templateAtsTier?: AtsTier
  onExportMd: () => void
  onExportDocx?: () => void
  onInspectElements?: () => Partial<Record<ElementStyleKey, InspectedElementInfo>>
  onBack: () => void
}) {
  const { dark, toggleDark } = useTheme()
  const { locale, isZh, t } = useI18n()
  const ec = getEditorCopy(locale)
  const snippets = getInsertSnippets(locale)
  const needsFit = Boolean(targetPages && pageMetrics && !pageMetrics.fits)
  const mdModeActive = isProMode(editMode)
  const dualExportProminent = templateAtsTier === 'visual' || templateAtsTier === 'compatible'

  return (
    <header className="h-[52px] sm:h-[56px] shrink-0 border-b border-[var(--border-default)] bg-[var(--surface-card)] px-2 sm:px-5 flex items-center gap-1 sm:gap-2 overflow-hidden">
      {/* 左区：返回 + 左侧栏切换 + 填充态行内标题 + 保存态 */}
      <IconButton icon="arrow-left" label={t('editor.back')} size="sm" onClick={onBack} />
      <IconButton
        icon="panel-left"
        label={libOpen ? ec.toolbar.toggleLeftCollapse : ec.toolbar.toggleLeftExpand}
        variant={libOpen ? 'accent' : 'ghost'}
        size="sm"
        className="hidden lg:inline-flex"
        onClick={onToggleLib}
      />

      <input
        aria-label={t('editor.titlePlaceholder')}
        placeholder={t('editor.titlePlaceholder')}
        value={title}
        onChange={e => onTitleChange(e.target.value)}
        onBlur={onTitleCommit}
        onKeyDown={e => e.key === 'Enter' && e.currentTarget.blur()}
        className="h-7 min-w-0 flex-1 sm:flex-none sm:w-32 lg:w-32 xl:w-36 2xl:w-44 px-1.5 sm:px-2 rounded-[var(--radius-md)] border border-transparent hover:bg-[var(--surface-subtle)] focus:border-[var(--brand-ring)] focus:bg-[var(--surface-card)] bg-transparent text-[13px] font-semibold text-[var(--ink-primary)] truncate transition-colors"
      />

      {!saveErr && rid && (
        <span
          className="hidden 2xl:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[var(--status-success-bg)] text-[var(--status-success-fg)] text-[11px] font-medium shrink-0"
          title={ec.toolbar.saveShortcutTitle}
        >
          <Icon name="check" size={12} />
          {isLocalId(rid) ? t('editor.savedLocal') : t('editor.savedCloud')}
        </span>
      )}

      {/* 中区（桌面）：纯白晴蓝胶囊分段模式切换「填表编辑 | 画布直改 | Markdown」 */}
      <div className="hidden lg:flex flex-1 min-w-0 items-center justify-center gap-1.5">
        <fieldset
          aria-label={ec.toolbar.editModeAria}
          className="inline-flex items-center gap-0.5 rounded-full bg-[var(--surface-subtle)] border border-[var(--border-default)] p-0.5 m-0 shrink-0"
        >
          {(
            [
              { value: 'form', label: t('editor.mode.form'), icon: 'list', active: editMode === 'form' },
              { value: 'canvas', label: t('editor.mode.canvas'), icon: 'edit', active: editMode === 'canvas' },
              {
                value: 'md',
                label: 'Markdown',
                icon: 'code',
                active: mdModeActive,
              },
            ] as const
          ).map(opt => (
            <button
              key={opt.value}
              type="button"
              aria-pressed={opt.active}
              onClick={() => {
                if (opt.value === 'md' && mdModeActive) return
                onEditModeChange(opt.value)
              }}
              className={`inline-flex items-center justify-center gap-1.5 h-7 px-2.5 xl:px-3 rounded-full text-[12px] font-medium cursor-pointer transition-colors whitespace-nowrap border ${
                opt.active
                  ? 'bg-[var(--surface-card)] text-[var(--accent-fg)] border-[var(--border-control)]'
                  : 'border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              }`}
            >
              <Icon name={opt.icon} size={13.5} />
              <span>{opt.label}</span>
            </button>
          ))}
        </fieldset>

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
                title={ec.toolbar.insertTooltip}
                onClick={toggle}
              >
                {t('editor.insert')}
              </Button>
            )}
            items={snippets.map((s, idx) => ({
              id: s.id,
              label: s.label,
              hint: s.category === 'section' ? ec.toolbar.snippetSection : ec.toolbar.snippetLayout,
              dividerBefore: idx > 0 && snippets[idx - 1].category !== s.category,
              onSelect: () => onInsertSnippet(s),
            }))}
          />
        )}

        {/* 常驻 Word 风格「撤回 / 回放」+ 版本历史快照按钮 */}
        <div className="flex items-center gap-0.5 pl-1 border-l border-[var(--border-default)] shrink-0">
          <button
            type="button"
            disabled={!canUndo}
            title={`${ec.toolbar.undo}${undoLabel ? `: ${undoLabel}` : ''} (Ctrl+Z)`}
            aria-label={`${ec.toolbar.undo} (Ctrl+Z)`}
            onClick={onUndo}
            className="inline-flex items-center gap-1 h-7 px-1.5 2xl:px-2 rounded-[var(--radius-md)] text-[12px] font-medium text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)] disabled:opacity-35 disabled:pointer-events-none cursor-pointer transition-colors whitespace-nowrap"
          >
            <Icon name="undo" size={14} />
            <span className="hidden 2xl:inline">{ec.toolbar.undo}</span>
          </button>
          <button
            type="button"
            disabled={!canRedo}
            title={`${ec.toolbar.redo}${redoLabel ? `: ${redoLabel}` : ''} (Ctrl+Y)`}
            aria-label={`${ec.toolbar.redo} (Ctrl+Y)`}
            onClick={onRedo}
            className="inline-flex items-center gap-1 h-7 px-1.5 2xl:px-2 rounded-[var(--radius-md)] text-[12px] font-medium text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)] disabled:opacity-35 disabled:pointer-events-none cursor-pointer transition-colors whitespace-nowrap"
          >
            <Icon name="redo" size={14} />
            <span className="hidden 2xl:inline">{ec.toolbar.redo}</span>
          </button>
          {rid && (
            <IconButton
              icon="history"
              label={ec.toolbar.historyTooltip}
              size="sm"
              onClick={onOpenHistory}
            />
          )}
        </div>
      </div>

      <div className="hidden sm:block flex-1 lg:hidden" />

      {/* 移动端快捷撤回 / 回放（<640px 仅保留撤回，避免挤压主导出按钮） */}
      <div className="flex lg:hidden items-center gap-0.5 shrink-0">
        <IconButton
          icon="undo"
          label={ec.toolbar.undo}
          size="sm"
          disabled={!canUndo}
          onClick={onUndo}
        />
        <IconButton
          icon="redo"
          label={ec.toolbar.redo}
          size="sm"
          className="hidden sm:inline-flex"
          disabled={!canRedo}
          onClick={onRedo}
        />
      </div>

      {/* 移动端与平板（<1024px）：排版设置 Popover（复用 InspectorPanel） */}
      <div className="lg:hidden shrink-0">
        <Popover
          align="right"
          mobileSheet
          panelClassName="p-0"
          trigger={({ open, toggle }) => (
            <Button
              variant={needsFit ? 'accent' : open ? 'secondary' : 'ghost'}
              size="sm"
              icon="sliders"
              aria-label={t('editor.layout')}
              aria-expanded={open}
              onClick={toggle}
            >
              <span className="hidden sm:inline">{t('editor.layout')}</span>
            </Button>
          )}
        >
          {close => (
            <div>
              <div className="px-3 py-2 border-b border-[var(--border-default)] flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[var(--ink-primary)]">{t('editor.layoutTools')}</span>
                <div className="flex items-center gap-1">
                  <LanguageSwitcher className="md:hidden" />
                  <IconButton icon="x" label={ec.toolbar.closeLayoutPanel} size="sm" onClick={close} />
                </div>
              </div>
              <div className="p-2.5 border-b border-[var(--border-default)] grid grid-cols-2 gap-1.5">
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
                    {t('editor.history')}
                  </Button>
                )}
                <Button variant="secondary" size="sm" icon={dark ? 'sun' : 'moon'} onClick={toggleDark}>
                  {dark ? t('nav.themeToLight') : t('nav.themeToDark')}
                </Button>
                {!isAuthed ? (
                  <Button
                    variant="accent"
                    size="sm"
                    icon="user"
                    className="col-span-2"
                    onClick={() => {
                      close()
                      onLogin()
                    }}
                  >
                    {t('editor.loginSync')}
                  </Button>
                ) : rid && isLocalId(rid) ? (
                  <Button
                    variant="accent"
                    size="sm"
                    icon="cloud"
                    loading={syncingOne}
                    className="col-span-2"
                    onClick={() => {
                      close()
                      onSyncOne()
                    }}
                  >
                    {t('editor.syncToCloud')}
                  </Button>
                ) : null}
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

      {/* 桌面右区：7 语种切换 + AI Agent（移动端也常驻 1 键触达）+ 右侧工作坞开关 + ··· 更多工具菜单 + 唯一主导出按钮 */}
      <LanguageSwitcher className="hidden md:inline-flex shrink-0" />

      <Button
        variant={aiOpen ? 'primary' : 'accent'}
        size="sm"
        icon="sparkles"
        aria-pressed={aiOpen}
        aria-label={ec.tabs.ai}
        title={ec.toolbar.aiOpenTooltip}
        className="inline-flex shrink-0"
        onClick={onToggleAi}
      >
        <span className="hidden xl:inline">{ec.tabs.ai}</span>
      </Button>

      <IconButton
        icon="panel-right"
        label={inspectorOpen ? ec.toolbar.toggleRightCollapse : ec.toolbar.toggleRightExpand}
        variant={inspectorOpen ? 'accent' : 'ghost'}
        size="sm"
        className="hidden lg:inline-flex"
        onClick={onToggleInspector}
      />

      <DropdownMenu
        align="right"
        widthClass="min-w-[208px]"
        trigger={({ open, toggle }) => (
          <IconButton
            icon="more-horizontal"
            label={ec.toolbar.moreToolsLabel}
            variant={open ? 'secondary' : 'ghost'}
            size="sm"
            className="hidden sm:inline-flex"
            aria-expanded={open}
            aria-haspopup="menu"
            onClick={toggle}
          />
        )}
        items={[
          {
            id: 'toggle-master-lib',
            label: t('editor.mode.proMaster'),
            hint: libOpen ? ec.toolbar.hide : t('editor.mode.proMasterHint'),
            icon: 'layers' as const,
            onSelect: onToggleLib,
          },
          ...(mdModeActive
            ? [
                {
                  id: 'toggle-split',
                  label: t('editor.splitPreview'),
                  hint: splitPreview ? ec.toolbar.on : ec.toolbar.off,
                  icon: 'columns' as const,
                  onSelect: onToggleSplitPreview,
                },
              ]
            : []),
          ...(rid
            ? [
                {
                  id: 'history',
                  label: ec.toolbar.versionHistory,
                  icon: 'history' as const,
                  dividerBefore: true,
                  onSelect: onOpenHistory,
                },
              ]
            : []),
          ...(rid && onCopyLiveLink
            ? [
                {
                  id: 'live-link',
                  label: ec.toolbar.copyLiveLink,
                  hint: isLocalId(rid) ? (!isAuthed ? t('nav.login') : t('editor.syncToCloud')) : undefined,
                  icon: 'eye' as const,
                  onSelect: () => {
                    if (!isLocalId(rid)) onCopyLiveLink()
                    else if (!isAuthed) onLogin()
                    else onSyncOne()
                  },
                },
              ]
            : []),
          ...(!isAuthed
            ? [
                {
                  id: 'login-sync',
                  label: t('editor.loginSync'),
                  icon: 'cloud' as const,
                  dividerBefore: Boolean(rid),
                  onSelect: onLogin,
                },
              ]
            : rid && isLocalId(rid)
              ? [
                  {
                    id: 'sync-cloud',
                    label: syncingOne ? ec.toolbar.syncingCloud : t('editor.syncToCloud'),
                    icon: 'cloud' as const,
                    disabled: syncingOne,
                    dividerBefore: true,
                    onSelect: onSyncOne,
                  },
                ]
              : []),
          ...(onOpenSubmitTemplate
            ? [
                {
                  id: 'submit-template',
                  label: ec.toolbar.submitTemplate,
                  icon: 'palette' as const,
                  dividerBefore: true,
                  onSelect: onOpenSubmitTemplate,
                },
              ]
            : []),
          {
            id: 'theme',
            label: dark ? t('nav.themeToLight') : t('nav.themeToDark'),
            icon: dark ? 'sun' : 'moon',
            dividerBefore: true,
            onSelect: toggleDark,
          },
          {
            id: 'docs',
            label: ec.toolbar.docsGuide,
            icon: 'book-open',
            href: '/docs/cvmd-syntax',
            external: true,
            dividerBefore: true,
          },
        ]}
      />

      {onOpenCritiqueShare && (
        <Button
          variant="secondary"
          size="sm"
          icon="share"
          className="hidden sm:inline-flex shrink-0 whitespace-nowrap"
          onClick={onOpenCritiqueShare}
        >
          {isZh ? '求诊 / 分享' : 'Critique'}
        </Button>
      )}

      <DropdownMenu
        align="right"
        widthClass="min-w-[276px]"
        trigger={({ open, toggle }) => (
          <Button
            variant="primary"
            size="sm"
            icon="download"
            iconRight="chevron-down"
            className="shrink-0 whitespace-nowrap"
            loading={Boolean(exporting)}
            aria-expanded={open}
            aria-haspopup="menu"
            onClick={toggle}
          >
            <span className="sm:hidden">{exporting ? '…' : 'PDF'}</span>
            <span className="hidden sm:inline">{exporting ? t('editor.rendering') : t('editor.exportPdf')}</span>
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
          ...(onExportDualPdf && dualExportProminent
            ? [
                {
                  id: 'dual-pdf',
                  label: isZh
                    ? '一源双生导出（视觉版 + 纯 ATS 单栏版）'
                    : 'Dual Export (Visual + Strict ATS PDF)',
                  hint: isZh ? '推荐双投' : 'Visual + ATS',
                  icon: 'layers' as const,
                  disabled: Boolean(exporting),
                  onSelect: onExportDualPdf,
                },
              ]
            : []),
          {
            id: 'cloud-pdf',
            label: t('editor.exportCloudPdf'),
            icon: 'download',
            disabled: Boolean(exporting),
            onSelect: () => onExportCloud('pdf'),
          },
          ...(onExportDualPdf && !dualExportProminent
            ? [
                {
                  id: 'dual-pdf',
                  label: isZh
                    ? '一源双生导出（视觉版 + 纯 ATS 单栏版）'
                    : 'Dual Export (Visual + Strict ATS PDF)',
                  hint: '2 PDFs',
                  icon: 'layers' as const,
                  disabled: Boolean(exporting),
                  onSelect: onExportDualPdf,
                },
              ]
            : []),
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
