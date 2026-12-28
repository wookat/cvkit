// 官方旗舰简历模板可视化选择弹窗（支持搜索、版式结构筛选、语种/场景快捷筛选、全部展开与母库专属「极简无模板纯文档」选项）
import { useEffect, useMemo, useState } from 'react'
import ResumeThumb from '../../components/ResumeThumb'
import { useI18n } from '../../core/i18n'
import { WORKSPACE_COPY } from '../../core/workspaceCopy'
import { Badge, Button, Dialog, Icon, SearchInput } from '../../design-system'
import { coverImgSrc, SORTED_CATALOG_ENTRIES } from '../resume/composer'
import { getLayoutFamily, LAYOUT_FAMILY_IDS, type LayoutFamilyId } from '../templates/taxonomy'

type QuickTagId = 'all' | 'campus' | 'social' | 'academic' | 'en' | 'ja' | 'ko' | 'minimal'

const QUICK_TAGS: ReadonlyArray<{ id: QuickTagId; zh: string; en: string }> = [
  { id: 'all', zh: '全部', en: 'All' },
  { id: 'campus', zh: '校招', en: 'Campus' },
  { id: 'social', zh: '社招', en: 'Experienced' },
  { id: 'academic', zh: '科研', en: 'Academic' },
  { id: 'en', zh: '英文', en: 'English' },
  { id: 'ja', zh: '日本語', en: '日本語' },
  { id: 'ko', zh: '한국어', en: '한국어' },
  { id: 'minimal', zh: '极简', en: 'Minimal' },
]

function stripLangPrefix(name: string): string {
  return name.replace(/^(?:EN|JP|JA|KR|KO|DE|FR|CN|DACH)\s+/i, '').trim()
}

export default function TemplatePickerDialog({
  open,
  onClose,
  selectedTemplateId,
  includePlain = false,
  title,
  description,
  onSelect,
}: {
  open: boolean
  onClose: () => void
  selectedTemplateId: string
  includePlain?: boolean
  title?: string
  description?: string
  onSelect: (templateId: string) => void
}) {
  const { locale, isZh } = useI18n()
  const wc = WORKSPACE_COPY[locale] ?? WORKSPACE_COPY.en
  const isEn = !isZh
  const [q, setQ] = useState('')
  const [tag, setTag] = useState<QuickTagId>('all')
  const [layoutFilter, setLayoutFilter] = useState<LayoutFamilyId | 'all'>('all')
  const [showAll, setShowAll] = useState(false)

  // Reset transient search/filters cleanly every time the picker opens
  useEffect(() => {
    if (open) {
      setQ('')
      setTag('all')
      setLayoutFilter('all')
      setShowAll(false)
    }
  }, [open])

  const filtered = useMemo(() => {
    const kw = q.trim().toLowerCase()
    return SORTED_CATALOG_ENTRIES.filter(([id, meta]) => {
      if (tag === 'en' && meta.lang !== 'en') return false
      if (tag === 'ja' && meta.lang !== 'ja') return false
      if (tag === 'ko' && meta.lang !== 'ko') return false
      if (tag === 'campus' && meta.scenarioGroup !== 'campus-intern') return false
      if (tag === 'social' && meta.scenarioGroup !== 'social') return false
      if (tag === 'academic' && meta.scenarioGroup !== 'grad-school' && meta.scenarioGroup !== 'phd-academic') return false
      if (tag === 'minimal' && meta.style !== 'minimal') return false
      if (layoutFilter !== 'all' && getLayoutFamily(meta.archetype) !== layoutFilter) return false
      if (!kw) return true
      return (
        id.toLowerCase().includes(kw) ||
        meta.name.toLowerCase().includes(kw) ||
        (meta.nameEn ?? '').toLowerCase().includes(kw) ||
        (meta.tags ?? []).some(t => t.toLowerCase().includes(kw))
      )
    })
  }, [q, tag, layoutFilter])

  const visibleEntries = showAll ? filtered : filtered.slice(0, 64)

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={title ?? (isEn ? 'Choose a Resume Template' : '选择简历模板')}
      description={
        description ??
        (isEn
          ? `Pick from all ${SORTED_CATALOG_ENTRIES.length} official flagship templates; preview renders live.`
          : `从全部 ${SORTED_CATALOG_ENTRIES.length} 套官方旗舰皮肤中任选一套；预览效果所见即所得。`)
      }
      size="xl"
      footer={
        <Button variant="secondary" size="sm" onClick={onClose}>
          {wc.common.close}
        </Button>
      }
    >
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center gap-2">
          <SearchInput
            value={q}
            onChange={v => {
              setQ(v)
              setShowAll(false)
            }}
            ariaLabel={isEn ? 'Search templates' : '搜索模板名称或行业标签'}
            placeholder={isEn ? 'Search industry, style, or ID…' : '搜索行业、风格或编号（极简 / 前端 / 科研 / 英文）…'}
            className="sm:w-72"
          />
          <div className="flex items-center gap-1.5 flex-wrap">
            {QUICK_TAGS.map(t => (
              <button
                key={t.id}
                type="button"
                aria-pressed={tag === t.id}
                onClick={() => {
                  setTag(t.id)
                  setShowAll(false)
                }}
                className={`h-8 px-3 rounded-full text-[12px] font-medium cursor-pointer transition-colors ${
                  tag === t.id
                    ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)]'
                    : 'bg-[var(--surface-subtle)] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
                }`}
              >
                {isEn ? t.en : t.zh}
              </button>
            ))}
            <span className="text-[11px] font-studio-mono text-[var(--ink-muted)] ml-1">
              {filtered.length}/{SORTED_CATALOG_ENTRIES.length}
            </span>
          </div>
        </div>

        {/* 版式结构快捷筛选（双栏侧边栏 / 通栏卡片 / 瑞士左栏 / 时间轴 / 日韩表格 / 单栏） */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-[11px] font-medium text-[var(--ink-muted)] mr-0.5">{wc.templates.layoutAxis}:</span>
          <button
            type="button"
            aria-pressed={layoutFilter === 'all'}
            onClick={() => {
              setLayoutFilter('all')
              setShowAll(false)
            }}
            className={`h-7 px-2.5 rounded-full text-[11.5px] font-medium cursor-pointer transition-colors ${
              layoutFilter === 'all'
                ? 'bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)]'
                : 'bg-[var(--surface-subtle)] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
            }`}
          >
            {wc.common.all}
          </button>
          {LAYOUT_FAMILY_IDS.map(lid => (
            <button
              key={lid}
              type="button"
              aria-pressed={layoutFilter === lid}
              onClick={() => {
                setLayoutFilter(prev => (prev === lid ? 'all' : lid))
                setShowAll(false)
              }}
              className={`h-7 px-2.5 rounded-full text-[11.5px] font-medium cursor-pointer transition-colors ${
                layoutFilter === lid
                  ? 'bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)]'
                  : 'bg-[var(--surface-subtle)] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
              }`}
            >
              {wc.templates.layouts[lid]}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 max-h-[54vh] overflow-y-auto pr-1">
          {includePlain && layoutFilter === 'all' && (!q.trim() || '极简纯文档无模板plain'.includes(q.trim().toLowerCase())) && (
            <button
              type="button"
              onClick={() => {
                onSelect('plain')
                onClose()
              }}
              className={`group text-left rounded-[var(--radius-lg)] border p-2.5 flex flex-col gap-2 cursor-pointer transition-colors ${
                selectedTemplateId === 'plain'
                  ? 'border-[var(--brand-ring)] bg-[var(--accent-soft)]/45'
                  : 'border-[var(--border-default)] bg-[var(--surface-card)] hover:border-[var(--border-strong)]'
              }`}
            >
              <div className="aspect-[210/297] w-full rounded-[var(--radius-md)] border border-[var(--border-default)] bg-white p-3 flex flex-col justify-between text-[#18181B]">
                <div className="space-y-1.5">
                  <div className="h-2.5 w-1/2 rounded-[2px] bg-[#18181B]" />
                  <div className="h-1.5 w-3/4 rounded-[2px] bg-[#a1a1aa]" />
                  <div className="h-px w-full bg-[#e4e4e7] my-2" />
                  <div className="h-1.5 w-1/3 rounded-[2px] bg-[#3f3f46]" />
                  <div className="h-1.5 w-full rounded-[2px] bg-[#e4e4e7]" />
                  <div className="h-1.5 w-5/6 rounded-[2px] bg-[#e4e4e7]" />
                  <div className="h-1.5 w-1/3 rounded-[2px] bg-[#3f3f46] mt-2" />
                  <div className="h-1.5 w-full rounded-[2px] bg-[#e4e4e7]" />
                  <div className="h-1.5 w-4/5 rounded-[2px] bg-[#e4e4e7]" />
                </div>
                <span className="text-[10px] font-medium text-[#52525B]">
                  {isEn ? 'Plain Clean Document' : '纯白档案文档'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-1">
                <span className="text-[12px] font-semibold text-[var(--ink-primary)] truncate">
                  {isEn ? 'Minimal Plain Document' : '极简无模板（纯文档）'}
                </span>
                {selectedTemplateId === 'plain' && <Icon name="check" size={13} className="text-[var(--accent-fg)] shrink-0" />}
              </div>
              <Badge tone="accent">{isEn ? 'Recommended default' : '大简历推荐默认'}</Badge>
            </button>
          )}

          {visibleEntries.map(([id, meta]) => {
            const active = selectedTemplateId === id
            const displayName = isEn && meta.nameEn ? stripLangPrefix(meta.nameEn) : meta.name
            const layoutLabel = wc.templates.layouts[getLayoutFamily(meta.archetype)]
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  onSelect(id)
                  onClose()
                }}
                className={`group text-left rounded-[var(--radius-lg)] border p-2 flex flex-col gap-1.5 cursor-pointer transition-colors ${
                  active
                    ? 'border-[var(--brand-ring)] bg-[var(--accent-soft)]/45'
                    : 'border-[var(--border-default)] bg-[var(--surface-card)] hover:border-[var(--border-strong)]'
                }`}
              >
                <div className="rounded-[var(--radius-md)] p-2 bg-[var(--stage-neutral)]">
                  <ResumeThumb src={coverImgSrc(id, meta.slug)} alt={displayName} />
                </div>
                <div className="flex items-center justify-between gap-1 px-0.5">
                  <span className="text-[12px] font-medium text-[var(--ink-primary)] truncate">{displayName}</span>
                  {active && <Icon name="check" size={13} className="text-[var(--accent-fg)] shrink-0" />}
                </div>
                <div className="flex items-center gap-1 flex-wrap px-0.5">
                  {meta.lang !== 'zh' && <Badge tone="accent">{meta.lang.toUpperCase()}</Badge>}
                  {(meta.pages ?? 1) >= 2 && <Badge tone="neutral">{meta.pages}P</Badge>}
                  {isEn ? (
                    <Badge tone="neutral">{layoutLabel}</Badge>
                  ) : (
                    (meta.tags ?? []).slice(0, 1).map(t => (
                      <Badge key={t} tone="neutral">
                        {t}
                      </Badge>
                    ))
                  )}
                </div>
              </button>
            )
          })}

          {!showAll && filtered.length > 64 && (
            <div className="col-span-full flex items-center justify-center pt-1 pb-2">
              <Button variant="secondary" size="sm" onClick={() => setShowAll(true)}>
                {isEn
                  ? `Show all ${filtered.length} templates (+${filtered.length - 64} more)`
                  : `展开全部 ${filtered.length} 套官方旗舰模板（剩余 ${filtered.length - 64} 套）`}
              </Button>
            </div>
          )}
        </div>
      </div>
    </Dialog>
  )
}
