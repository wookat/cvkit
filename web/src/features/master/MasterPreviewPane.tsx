// 完整大简历实时预览与下载窗格：支持极简无模板纯文档 / 200 套官方旗舰皮肤试看与设为默认、版面设置气泡、主本/全分支双视图与 PDF/PNG/MD 下载
import { useEffect, useMemo, useRef, useState } from 'react'
import { composeMasterResumeMd } from '../../../../shared/compose'
import type { ItemVariant, MasterItem, MasterSummary } from '../../../../shared/types'
import { useFeedback } from '../../components/Feedback'
import { useAuth } from '../../core/auth'
import { useI18n } from '../../core/i18n'
import { Badge, Button, DropdownMenu, Icon, Popover, Slider, Switch, Tabs } from '../../design-system'
import { skinHref, templateMeta } from '../resume/composer'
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

export default function MasterPreviewPane({
  master,
  items,
  variants,
  selectedVariantByItem,
  activeItemTitle,
  onSaveDefaultTemplate,
  onSavePaperOpts,
  compact = false,
}: {
  master: MasterSummary | null
  items: MasterItem[]
  variants: Record<string, ItemVariant[]>
  selectedVariantByItem?: Record<string, string>
  activeItemTitle?: string
  onSaveDefaultTemplate: (templateId: string) => Promise<void>
  onSavePaperOpts: (optsJson: string) => Promise<void>
  compact?: boolean
}) {
  const { toast } = useFeedback()
  const { isAuthed, me } = useAuth()
  const { locale } = useI18n()
  const isEn = locale === 'en'
  const previewRef = useRef<PreviewHandle>(null)

  const savedDefaultTpl = master?.defaultTemplateId || 'plain'
  const [previewTpl, setPreviewTpl] = useState<string>(savedDefaultTpl)
  const [branchMode, setBranchMode] = useState<'primary' | 'all_branches'>('primary')
  const [tplPickerOpen, setTplPickerOpen] = useState(false)
  const [opts, setOpts] = useState<PaperOptions>(() => parseStoredPaperOpts(master?.defaultPaperOptsJson))
  const [savingTpl, setSavingTpl] = useState(false)
  const [savingOpts, setSavingOpts] = useState(false)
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

  const masterMd = useMemo(
    () =>
      composeMasterResumeMd({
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
  const tplLabel =
    previewTpl === 'plain'
      ? isEn
        ? 'Clean Document (Plain)'
        : '极简无模板（纯文档）'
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
    title: master?.name || '我的大简历',
    md: masterMd,
    opts,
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
      {/* 实时大简历预览顶栏（Stitch 方案二纸墨联动栏） */}
      <div className="px-3.5 py-2.5 border-b border-[var(--border-default)] bg-[var(--surface-card)] flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 flex-wrap min-w-0">
          {compact && (
            <span className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[var(--ink-primary)] shrink-0">
              <Icon name="file-text" size={14} className="text-[var(--accent-fg)]" />
              <span>{isEn ? 'Live Master Preview' : '实时大简历预览'}</span>
            </span>
          )}
          <Button variant="secondary" size="sm" icon="layout-grid" onClick={() => setTplPickerOpen(true)}>
            <span className={compact ? 'max-w-[96px] truncate' : 'max-w-[130px] truncate'}>{tplLabel}</span>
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

        <div className="flex items-center gap-1.5 flex-wrap">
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

      {/* 实时联动提示条（双栏模式显示当前联动经历） */}
      {compact && activeItemTitle && (
        <div className="px-3.5 py-1.5 bg-[var(--surface-sky)] border-b border-[var(--border-default)] flex items-center justify-between gap-2 text-[11.5px]">
          <span className="text-[var(--accent-fg)] font-medium truncate">
            {isEn ? `Synced: ${activeItemTitle}` : `当前联动：${activeItemTitle}`}
          </span>
          <span className="text-[var(--ink-muted)] shrink-0">
            {isEn ? 'Click branch pills to preview live' : '点击左侧分支实时切换纸面'}
          </span>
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
            md={masterMd}
            skinCss={skinUrl}
            seed={seed}
            opts={opts}
            autoFit
            templateName={tplLabel}
          />
        )}
      </div>

      <TemplatePickerDialog
        open={tplPickerOpen}
        onClose={() => setTplPickerOpen(false)}
        selectedTemplateId={previewTpl}
        includePlain
        title="切换大简历预览 / 默认版式"
        description="默认采用极简无模板纯文档，你也可以随时试看 200 套官方旗舰皮肤并设为当前母库默认模板。"
        onSelect={setPreviewTpl}
      />
    </div>
  )
}
