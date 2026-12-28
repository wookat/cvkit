// 完整大简历实时预览与下载窗格：极简纯文档 / 全部官方旗舰皮肤试看与设为默认 + 自动跨版式结构适配 + 移动端双行无重叠工具栏
import { useEffect, useMemo, useRef, useState } from 'react'
import { composeMasterResumeWithLineMap } from '../../../../shared/compose'
import { adaptMarkdownToArchetype } from '../../../../shared/resumeBlocks'
import type { ItemVariant, MasterItem, MasterSummary } from '../../../../shared/types'
import { useFeedback } from '../../components/Feedback'
import { useAuth } from '../../core/auth'
import { useI18n } from '../../core/i18n'
import { Badge, Button, DropdownMenu, Icon, Popover, Slider, Switch, Tabs } from '../../design-system'
import { CATALOG_MAP, skinHref, templateMeta } from '../resume/composer'
import { parseStoredPaperOpts, serializePaperOpts } from '../resume/paperOpts'
import PreviewPane, { type PreviewHandle } from '../resume/PreviewPane'
import type { PaperOptions, TemplateSeed } from '../resume/renderContract'
import { useResumeExport } from '../resume/useResumeExport'
import TemplatePickerDialog from './TemplatePickerDialog'

const PLAIN_SEED: TemplateSeed = {
  primaryColor: '#18181B',
  font: 'Noto Sans SC',
  defaultPaper: 'a4',
}

/** 保护大简历预览中「个人图片与附件」在任意 200 套皮肤下均以规整缩略图呈现，防止 SVG/高清原图撑爆整页 */
const MASTER_MEDIA_GUARD_CSS = `
.head-layout .flex-layout { align-items: flex-start; }
.head-layout img { object-fit: cover; object-position: center 20%; }
img:not([data-cv-avatar="1"]):not([alt*="个人头像"]) {
  max-width: 176px;
  max-height: 132px;
  width: auto;
  height: auto;
  object-fit: contain;
  border-radius: 6px;
  border: 1px solid #e6edf6;
  padding: 4px;
  background: #ffffff;
}
`.trim()

export default function MasterPreviewPane({
  master,
  items,
  variants,
  selectedVariantByItem,
  activeItemId,
  activeItemTitle,
  activeBranchLabel,
  scrollTriggerSeq = 0,
  onSaveDefaultTemplate,
  onSavePaperOpts,
  compact = false,
}: {
  master: MasterSummary | null
  items: MasterItem[]
  variants: Record<string, ItemVariant[]>
  selectedVariantByItem?: Record<string, string>
  activeItemId?: string | null
  activeItemTitle?: string
  activeBranchLabel?: string
  scrollTriggerSeq?: number
  onSaveDefaultTemplate: (templateId: string) => Promise<void>
  onSavePaperOpts: (optsJson: string) => Promise<void>
  compact?: boolean
}) {
  const { toast } = useFeedback()
  const { isAuthed, me } = useAuth()
  const { locale } = useI18n()
  const isEn = locale !== 'zh' && locale !== 'zh-TW'
  const previewRef = useRef<PreviewHandle>(null)

  const savedDefaultTpl = master?.defaultTemplateId || 'plain'
  const [previewTpl, setPreviewTpl] = useState<string>(savedDefaultTpl)
  const [branchMode, setBranchMode] = useState<'primary' | 'all_branches'>('primary')
  const [tplPickerOpen, setTplPickerOpen] = useState(false)
  const [opts, setOpts] = useState<PaperOptions>(() => parseStoredPaperOpts(master?.defaultPaperOptsJson))
  const [savingTpl, setSavingTpl] = useState(false)
  const [savingOpts, setSavingOpts] = useState(false)
  const [manualLocateSeq, setManualLocateSeq] = useState(0)
  const optsSaveTimerRef = useRef<number | null>(null)
  const pendingOptsRef = useRef<PaperOptions | null>(null)

  useEffect(() => {
    setPreviewTpl(savedDefaultTpl)
  }, [master?.id, savedDefaultTpl])

  useEffect(() => {
    setOpts(parseStoredPaperOpts(master?.defaultPaperOptsJson))
  }, [master?.id, master?.defaultPaperOptsJson])

  useEffect(() => {
    return () => {
      if (optsSaveTimerRef.current !== null) {
        window.clearTimeout(optsSaveTimerRef.current)
        optsSaveTimerRef.current = null
        if (pendingOptsRef.current) {
          void onSavePaperOpts(serializePaperOpts(pendingOptsRef.current))
          pendingOptsRef.current = null
        }
      }
    }
  }, [onSavePaperOpts])

  const { md: masterMd, itemLineRanges } = useMemo(
    () =>
      composeMasterResumeWithLineMap({
        masterName: master?.name || '我的大简历',
        headerMd: master?.headerMd || '',
        items,
        variantsByItem: variants,
        mode: branchMode,
        selectedVariantByItem,
      }),
    [master?.name, master?.headerMd, items, variants, branchMode, selectedVariantByItem],
  )

  const tplMetaObj = previewTpl === 'plain' ? null : templateMeta(previewTpl)
  const totalOfficialSkins = Object.keys(CATALOG_MAP).length
  const adaptedMasterMd = useMemo(
    () => (previewTpl === 'plain' ? masterMd : adaptMarkdownToArchetype(masterMd, tplMetaObj?.archetype)),
    [masterMd, previewTpl, tplMetaObj?.archetype],
  )

  // 计算左侧选中分块在右侧纸面上的精确 0-based 行号集合（兼容跨版式重排后的动态定位）
  const activeBlockLines = useMemo(() => {
    if (!activeItemId) return []
    if (adaptedMasterMd === masterMd) {
      const range = itemLineRanges[activeItemId]
      if (!range) return []
      const lines: number[] = []
      for (let ln = range.startLine; ln <= range.endLine; ln++) lines.push(ln)
      return lines
    }
    const needle = (activeItemTitle || items.find(it => it.id === activeItemId)?.title || '').trim()
    if (!needle) return []
    const idx = adaptedMasterMd.split('\n').findIndex(l => l.includes(needle))
    return idx >= 0 ? [idx] : []
  }, [activeItemId, activeItemTitle, adaptedMasterMd, items, itemLineRanges, masterMd])

  const effectiveHighlightKey = scrollTriggerSeq + manualLocateSeq

  const effectiveOpts = useMemo<PaperOptions>(() => {
    const mergedCss = [MASTER_MEDIA_GUARD_CSS, opts.customCss?.trim()].filter(Boolean).join('\n')
    return { ...opts, customCss: mergedCss }
  }, [opts])

  const tplLabel =
    previewTpl === 'plain'
      ? isEn
        ? 'Clean Document'
        : '极简纯文档'
      : isEn
        ? (tplMetaObj?.nameEn?.replace(/^(?:EN|JP|KR|DE|FR|CN|DACH)\s+/i, '') ?? tplMetaObj?.name ?? previewTpl)
        : (tplMetaObj?.name ?? previewTpl)
  const isDirtyDefault = previewTpl !== savedDefaultTpl
  const seed: TemplateSeed = useMemo(() => {
    if (previewTpl === 'plain') return PLAIN_SEED
    return {
      primaryColor: tplMetaObj?.primaryColor,
      primaryBgColor: tplMetaObj?.primaryBgColor,
      font: tplMetaObj?.font,
      lineHeight: tplMetaObj?.lineHeight,
      defaultPaper: tplMetaObj?.defaultPaper,
    }
  }, [previewTpl, tplMetaObj])

  const { exporting, exportCloud, printPdf, exportMarkdown } = useResumeExport({
    previewRef,
    tplId: previewTpl,
    meta: tplMetaObj,
    seed,
    title: master?.name || (isEn ? 'My Master CV' : '我的大简历'),
    md: adaptedMasterMd,
    opts: effectiveOpts,
    photo: '',
    targetPages: null,
    isPro: Boolean(isAuthed && me?.isPro),
  })

  const handleSetDefault = async () => {
    setSavingTpl(true)
    try {
      await onSaveDefaultTemplate(previewTpl)
      toast(`已将「${tplLabel}」设为该母库默认版式`, 'success')
    } finally {
      setSavingTpl(false)
    }
  }

  const skinUrl = skinHref(previewTpl)

  const updatePaperOpts = (next: PaperOptions, immediate = false) => {
    setOpts(next)
    pendingOptsRef.current = next
    if (optsSaveTimerRef.current !== null) {
      window.clearTimeout(optsSaveTimerRef.current)
      optsSaveTimerRef.current = null
    }
    const flush = async () => {
      const target = pendingOptsRef.current
      pendingOptsRef.current = null
      if (!target) return
      setSavingOpts(true)
      try {
        await onSavePaperOpts(serializePaperOpts(target))
      } finally {
        setSavingOpts(false)
      }
    }
    if (immediate) {
      void flush()
    } else {
      optsSaveTimerRef.current = window.setTimeout(() => {
        optsSaveTimerRef.current = null
        void flush()
      }, 500)
    }
  }

  return (
    <div className="flex flex-col h-full min-h-[560px] rounded-[var(--radius-xl)] border border-[var(--border-default)] bg-[var(--surface-card)] overflow-hidden">
      {/* 实时大简历预览顶栏（响应式折行，移动端双行清爽绝不重叠） */}
      <div className="px-3.5 py-2.5 border-b border-[var(--border-default)] bg-[var(--surface-card)] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
          <Button variant="secondary" size="sm" icon="layout-grid" onClick={() => setTplPickerOpen(true)}>
            <span className={compact ? 'max-w-[116px] truncate' : 'max-w-[150px] truncate'}>{tplLabel}</span>
          </Button>
          {isDirtyDefault ? (
            <Button variant="accent" size="sm" loading={savingTpl} onClick={() => void handleSetDefault()}>
              {isEn ? 'Set Default' : '设为默认'}
            </Button>
          ) : !compact ? (
            <Badge tone="accent">{isEn ? 'Default' : '当前默认'}</Badge>
          ) : null}

          <Popover
            align="left"
            trigger={({ open, toggle }) => (
              <Button
                variant="ghost"
                size="sm"
                icon="sliders"
                aria-label={isEn ? 'Layout settings' : '版面设置'}
                aria-expanded={open}
                loading={savingOpts}
                onClick={toggle}
              >
                {compact ? null : isEn ? 'Layout' : '版面'}
              </Button>
            )}
          >
            {() => (
              <div className="w-64 p-3 space-y-3 text-xs">
                <div className="font-semibold text-[var(--ink-primary)]">大简历默认版面参数</div>
                <div className="space-y-1">
                  <span className="text-[11px] text-[var(--ink-secondary)]">纸张规格（派生简历自动继承）</span>
                  <div className="flex gap-1">
                    {(['a4', 'letter'] as const).map(sz => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => updatePaperOpts({ ...opts, paperSize: sz }, true)}
                        aria-pressed={(opts.paperSize || 'a4') === sz}
                        className={`flex-1 h-7 rounded-[var(--radius-md)] text-[11px] font-medium cursor-pointer ${
                          (opts.paperSize || 'a4') === sz
                            ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)]'
                            : 'bg-[var(--surface-subtle)] text-[var(--ink-secondary)]'
                        }`}
                      >
                        {sz === 'a4' ? 'A4 标准' : 'US Letter'}
                      </button>
                    ))}
                  </div>
                </div>
                <Slider
                  label="正文字号"
                  showHeader
                  valueText={`${opts.fontSize ?? 13.5}px`}
                  min={11.5}
                  max={16}
                  step={0.5}
                  value={opts.fontSize ?? 13.5}
                  onChange={v => updatePaperOpts({ ...opts, fontSize: v })}
                />
                <Slider
                  label="正文行距"
                  showHeader
                  valueText={String(opts.lineHeight ?? 1.6)}
                  min={1.25}
                  max={1.9}
                  step={0.05}
                  value={opts.lineHeight ?? 1.6}
                  onChange={v => updatePaperOpts({ ...opts, lineHeight: v })}
                />
                <Switch
                  checked={Boolean(opts.atsBlind)}
                  onCheckedChange={v => updatePaperOpts({ ...opts, atsBlind: v }, true)}
                  label="欧美无照片模式（派生继承）"
                />
                <Switch
                  checked={Boolean(opts.justify)}
                  onCheckedChange={v => updatePaperOpts({ ...opts, justify: v }, true)}
                  label="正文两端对齐（派生继承）"
                />
              </div>
            )}
          </Popover>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap shrink-0 max-w-full">
          <Tabs
            size="sm"
            ariaLabel={isEn ? 'Master CV branch display mode' : '大简历分支展示模式'}
            value={branchMode}
            onChange={setBranchMode}
            options={[
              { value: 'primary', label: compact ? (isEn ? 'Primary' : '主本') : isEn ? 'Primary View' : '主本阅读版' },
              {
                value: 'all_branches',
                label: compact ? (isEn ? 'All' : '全分支') : isEn ? 'All Branches' : '全分支盘点',
              },
            ]}
          />

          <DropdownMenu
            align="right"
            trigger={({ open, toggle }) => (
              <Button
                variant="primary"
                size="sm"
                icon="download"
                loading={Boolean(exporting)}
                aria-expanded={open}
                aria-haspopup="menu"
                onClick={toggle}
              >
                {compact ? (isEn ? 'Export' : '下载') : isEn ? 'Export CV' : '下载大简历'}
              </Button>
            )}
            items={[
              {
                id: 'pdf-print',
                label: isEn ? 'Vector PDF (Browser Print)' : '矢量 PDF（浏览器打印）',
                icon: 'printer',
                onSelect: () => void printPdf(),
              },
              {
                id: 'pdf-cloud',
                label: isEn ? 'Cloud HD PDF' : '云端高清 PDF',
                icon: 'file-text',
                onSelect: () => void exportCloud('pdf'),
              },
              {
                id: 'png-cloud',
                label: isEn ? 'Cloud HD PNG' : '云端高清 PNG 长图',
                icon: 'image',
                onSelect: () => void exportCloud('png'),
              },
              {
                id: 'md',
                label: isEn ? 'Download Markdown (.md)' : '下载 Markdown 源码（.md）',
                icon: 'code',
                dividerBefore: true,
                onSelect: () => exportMarkdown(),
              },
            ]}
          />
        </div>
      </div>

      {/* 实时定位状态带：点击左侧分块即平滑滚至纸面位置，也可点右侧按钮随时回中 */}
      {compact && activeItemTitle && (
        <div className="px-3.5 py-2 bg-[var(--surface-sky)] border-b border-[var(--border-default)] flex items-center justify-between gap-2 text-[11.5px]">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--action-primary-bg)] shrink-0" />
            <span className="text-[var(--ink-primary)] font-medium truncate">
              {activeItemTitle}
            </span>
            {activeBranchLabel && (
              <span className="px-2 py-0.5 rounded-full bg-[var(--accent-soft)] text-[var(--accent-fg)] text-[10.5px] font-medium shrink-0">
                {activeBranchLabel}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => setManualLocateSeq(n => n + 1)}
            className="text-[11px] font-medium text-[var(--accent-fg)] hover:underline cursor-pointer shrink-0 inline-flex items-center gap-1"
          >
            <Icon name="eye" size={11.5} />
            <span>{isEn ? 'Locate' : '定位到此处'}</span>
          </button>
        </div>
      )}

      {/* 纯扁平晴雾画板只读预览 */}
      <div className="flex-1 min-h-0 overflow-hidden bg-[var(--surface-canvas)]">
        {items.length === 0 && !(master?.headerMd || '').trim() ? (
          <div className="h-full flex flex-col items-center justify-center p-8 text-center space-y-2 text-[var(--ink-secondary)]">
            <Icon name="file-text" size={28} className="text-[var(--ink-muted)]" />
            <div className="text-sm font-medium text-[var(--ink-primary)]">大简历还没有内容</div>
            <p className="text-xs max-w-sm">
              先在上方口语补充几段经历，或编辑个人名片头、导入已有简历，这里会即时排版渲染你的完整“大简历”。
            </p>
          </div>
        ) : (
          <PreviewPane
            ref={previewRef}
            md={adaptedMasterMd}
            skinCss={skinUrl}
            seed={seed}
            opts={effectiveOpts}
            autoFit
            templateName={tplLabel}
            activeBlockLines={compact ? activeBlockLines : undefined}
            highlightLines={compact ? activeBlockLines : undefined}
            highlightKey={compact ? effectiveHighlightKey : 0}
          />
        )}
      </div>

      <TemplatePickerDialog
        open={tplPickerOpen}
        onClose={() => setTplPickerOpen(false)}
        selectedTemplateId={previewTpl}
        includePlain
        title={isEn ? 'Switch Master CV Preview / Default Layout' : '切换大简历预览 / 默认版式'}
        description={
          isEn
            ? `Defaults to a clean single-column document, or preview any of ${totalOfficialSkins} official multi-layout skins.`
            : `默认采用极简无模板纯文档，也可随时试看全部 ${totalOfficialSkins} 套官方旗舰皮肤（自动适配侧边栏与分栏）并设为默认版式。`
        }
        onSelect={setPreviewTpl}
      />
    </div>
  )
}
