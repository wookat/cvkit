// 可复用母库条目卡片与多版本编辑器：9 大分区、起止时间、通用必带标记、清晰双栏联动卡片（可扫读要点预览 + 高对比激活分支胶囊）与 AI 一键润色
import { useEffect, useState } from 'react'
import type { ItemVariant, MasterItem, SectionKey, VariantKind } from '../../../../shared/types'
import { stripMarkdownForPreview } from '../../components/RichMarkdown'
import { api } from '../../core/api/client'
import { useI18n, type Locale } from '../../core/i18n'
import { WORKSPACE_COPY } from '../../core/workspaceCopy'
import { Badge, Button, Checkbox, Icon, IconButton, Input, Select, Textarea } from '../../design-system'

export const SECTIONS: ReadonlyArray<SectionKey> = [
  'education',
  'work',
  'internship',
  'research',
  'project',
  'award',
  'skill',
  'selfeval',
  'other',
]

export const SEC_LABEL: Readonly<Record<string, string>> = {
  education: '教育背景与成绩',
  work: '工作经历',
  internship: '实习经历',
  research: '科研与学术',
  project: '项目经历',
  award: '荣誉奖项',
  skill: '专业技能',
  selfeval: '个人总结',
  other: '其他经历',
}

export function sectionLabel(section: string, locale: Locale): string {
  const map = (WORKSPACE_COPY[locale] ?? WORKSPACE_COPY.en).master.sections as Record<string, string>
  return map[section] ?? SEC_LABEL[section] ?? section
}

export const SEC_DOT_COLOR: Readonly<Record<string, string>> = {
  education: '#10B981',
  work: '#126CE0',
  internship: '#126CE0',
  research: '#10B981',
  project: '#F59E0B',
  award: '#F59E0B',
  skill: '#64748B',
  selfeval: '#64748B',
  other: '#64748B',
}

/** 将 Markdown 正文提取为最多 2 条可扫读要点，避免卡片正文挤成一整坨圆点段落 */
function extractPreviewBullets(md: string, maxLines = 2): string[] {
  const rawLines = (md || '')
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map(l => l.trim())
    .filter(l => l && !/^:::\b|^:::$|^\|\|\|$/.test(l))

  const cleaned: string[] = []
  for (const line of rawLines) {
    const stripped = stripMarkdownForPreview(line.replace(/^[-*+]\s+/, '').replace(/^\d+\.\s+/, '')).trim()
    if (stripped) cleaned.push(stripped)
    if (cleaned.length >= maxLines) break
  }
  return cleaned
}

export function VariantInlineEditor({
  variant,
  canDelete,
  onSave,
  onDelete,
  tall = false,
  spacious = false,
}: {
  variant: ItemVariant
  canDelete: boolean
  onSave: (label: string, contentMd: string, kind?: VariantKind) => Promise<void>
  onDelete: () => Promise<void>
  tall?: boolean
  spacious?: boolean
}) {
  const { isZh } = useI18n()
  const [label, setLabel] = useState(variant.label)
  const [kind, setKind] = useState<VariantKind>(variant.kind === 'origin' ? 'origin' : 'branch')
  const [contentMd, setContentMd] = useState(variant.contentMd)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [polishing, setPolishing] = useState(false)
  const [prevBeforePolish, setPrevBeforePolish] = useState<string | null>(null)
  const [polishErr, setPolishErr] = useState('')

  useEffect(() => {
    setLabel(variant.label)
    setKind(variant.kind === 'origin' ? 'origin' : 'branch')
    setContentMd(variant.contentMd)
    setPrevBeforePolish(null)
    setPolishErr('')
  }, [variant.id, variant.label, variant.kind, variant.contentMd, variant.updatedAt])

  const isDirty =
    label !== variant.label ||
    kind !== (variant.kind === 'origin' ? 'origin' : 'branch') ||
    contentMd !== variant.contentMd

  const handleSave = async () => {
    setSaving(true)
    try {
      await onSave(label.trim() || variant.label, contentMd, kind)
      setPrevBeforePolish(null)
      setSaved(true)
      setTimeout(() => setSaved(false), 1400)
    } finally {
      setSaving(false)
    }
  }

  const handleAiPolish = async () => {
    if (!contentMd.trim() || polishing) return
    setPolishing(true)
    setPolishErr('')
    const before = contentMd
    try {
      const res = await api.ai('polish_block', contentMd, `版本标签：${label || variant.label}`)
      if (res.text.trim()) {
        setPrevBeforePolish(before)
        setContentMd(res.text.trim())
      }
    } catch (e: unknown) {
      setPolishErr(e instanceof Error ? e.message : String(e))
    } finally {
      setPolishing(false)
    }
  }

  return (
    <div
      className={`rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] ${
        spacious ? 'p-4 space-y-3' : 'p-2.5 space-y-2'
      }`}
    >
      <div className="flex items-center gap-2 flex-wrap">
        <button
          type="button"
          title={isZh ? '切换为原始母本或岗位派生分支' : 'Toggle between Origin and Role Branch'}
          onClick={() => setKind(cur => (cur === 'origin' ? 'branch' : 'origin'))}
          className={`h-8 px-2.5 rounded-full text-[11.5px] font-semibold cursor-pointer transition-colors shrink-0 ${
            kind === 'origin'
              ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)]'
              : 'bg-[var(--surface-subtle)] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)]'
          }`}
        >
          {kind === 'origin' ? (isZh ? '原始母本' : 'Origin') : isZh ? '岗位分支' : 'Branch'}
        </button>
        <Input
          controlSize="sm"
          aria-label={isZh ? '版本名称' : 'Branch name'}
          wrapperClassName="flex-1 min-w-[140px]"
          value={label}
          onChange={e => setLabel(e.target.value)}
        />
        <Button
          variant="accent"
          size="sm"
          icon="sparkles"
          loading={polishing}
          disabled={!contentMd.trim()}
          onClick={() => void handleAiPolish()}
        >
          {isZh ? 'AI 润色' : 'AI Polish'}
        </Button>
        {prevBeforePolish !== null && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setContentMd(prevBeforePolish)
              setPrevBeforePolish(null)
            }}
          >
            {isZh ? '撤销润色' : 'Undo'}
          </Button>
        )}
        <Button
          variant={isDirty ? 'primary' : saved ? 'accent' : 'secondary'}
          size="sm"
          icon={saved ? 'check' : undefined}
          loading={saving}
          onClick={() => void handleSave()}
        >
          {saved ? (isZh ? '已保存' : 'Saved') : isDirty ? (isZh ? '保存改动' : 'Save changes') : isZh ? '保存' : 'Save'}
        </Button>
        {canDelete && (
          <IconButton
            icon="trash"
            label={isZh ? `删除版本 ${variant.label}` : `Delete branch ${variant.label}`}
            variant="ghost"
            size="sm"
            className="text-[var(--status-danger-fg)] hover:bg-[var(--status-danger-bg)]"
            onClick={() => void onDelete()}
          />
        )}
      </div>
      {polishErr && <div className="text-[11.5px] text-[var(--status-danger-fg)]">{polishErr}</div>}
      <Textarea
        aria-label={isZh ? '版本 Markdown 正文' : 'Branch Markdown content'}
        className={`font-studio-mono text-[12.5px] leading-relaxed ${
          spacious ? 'h-56' : tall ? 'h-32' : 'h-20'
        }`}
        value={contentMd}
        onChange={e => setContentMd(e.target.value)}
      />
    </div>
  )
}

export default function MasterItemCard({
  item,
  variants,
  compact = false,
  checked,
  active = false,
  splitLinked = false,
  selectedVariantId,
  onActivate,
  onSelectVariant,
  onToggle,
  onOpenDrawer,
  onOpenDerive,
  onSaveItem,
  onDeleteItem,
  onAddVariant,
  onSaveVariant,
  onDeleteVariant,
}: {
  item: MasterItem
  variants: ItemVariant[]
  compact?: boolean
  checked?: boolean
  active?: boolean
  splitLinked?: boolean
  selectedVariantId?: string
  onActivate?: () => void
  onSelectVariant?: (variantId: string) => void
  onToggle?: (on: boolean) => void
  onOpenDrawer?: () => void
  onOpenDerive?: () => void
  onSaveItem: (title: string, section: SectionKey, period?: string, unified?: boolean) => Promise<void>
  onDeleteItem: () => Promise<void>
  onAddVariant: (label: string, contentMd: string, kind?: VariantKind) => Promise<void>
  onSaveVariant: (v: ItemVariant, label: string, contentMd: string, kind?: VariantKind) => Promise<void>
  onDeleteVariant: (variantId: string) => Promise<void>
}) {
  const { locale, isZh } = useI18n()
  const wc = WORKSPACE_COPY[locale] ?? WORKSPACE_COPY.en
  const [expanded, setExpanded] = useState(false)
  const [editTitle, setEditTitle] = useState(item.title)
  const [editSec, setEditSec] = useState<SectionKey>((item.section as SectionKey) || 'other')
  const [newVarLabel, setNewVarLabel] = useState('')
  const [newVarMd, setNewVarMd] = useState('')

  // 母库工作台主卡片：清爽分层 + 可扫读双行要点 + 高对比实蓝激活分支胶囊 + 卡片点击即定位右侧纸面
  if (!compact && onOpenDrawer) {
    const activeVar =
      (selectedVariantId ? variants.find(v => v.id === selectedVariantId) : undefined) ??
      variants.find(v => v.kind === 'origin') ??
      variants[0]
    const dotHex = SEC_DOT_COLOR[item.section] ?? '#64748B'
    const previewBullets = activeVar?.contentMd ? extractPreviewBullets(activeVar.contentMd, 2) : []

    return (
      <article
        onClick={() => onActivate?.()}
        className={`group rounded-[var(--radius-xl)] border p-4 flex flex-col gap-3 cursor-pointer transition-colors ${
          active
            ? 'border-[var(--brand-ring)] bg-[var(--surface-sky)]/40'
            : 'border-[var(--border-default)] bg-[var(--surface-card)] hover:border-[var(--border-floating)]'
        }`}
      >
        {/* 顶行：语义微色点 + 分类 + 时间 + 轻量化操作 */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0 flex-wrap text-[11.5px]">
            <span className="inline-flex items-center gap-1.5 font-medium text-[var(--ink-secondary)]">
              <span
                aria-hidden="true"
                className="w-1.5 h-1.5 rounded-full shrink-0"
                style={{ backgroundColor: dotHex }}
              />
              <span>{sectionLabel(item.section, locale)}</span>
            </span>
            {item.period && (
              <>
                <span className="text-[var(--border-strong)]">·</span>
                <span className="font-studio-mono text-[11.5px] text-[var(--ink-muted)]">{item.period}</span>
              </>
            )}
            {item.unified && <Badge tone="success">{locale === 'zh' || locale === 'zh-TW' ? '通用必带' : 'Core'}</Badge>}
            {active && splitLinked && (
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--accent-fg)]">
                <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-[var(--action-primary-bg)]" />
                <span>{locale === 'zh' || locale === 'zh-TW' ? '右侧定位中' : 'Synced'}</span>
              </span>
            )}
          </div>

          <div className="flex items-center gap-1 shrink-0" onClick={e => e.stopPropagation()}>
            <Button variant="secondary" size="xs" icon="edit" onClick={onOpenDrawer}>
              {wc.common.edit}
            </Button>
          </div>
        </div>

        {/* 标题 */}
        <h3 className="text-[15px] font-semibold tracking-normal text-[var(--ink-primary)] leading-snug">
          {item.title}
        </h3>

        {/* 可扫读 2 行要点预览 */}
        {previewBullets.length > 0 && (
          <ul className="space-y-1 text-[12.5px] text-[var(--ink-secondary)] leading-relaxed">
            {previewBullets.map((line, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span
                  aria-hidden="true"
                  className="mt-2 w-1 h-1 rounded-full bg-[var(--ink-muted)] shrink-0"
                />
                <span className="line-clamp-2">{line}</span>
              </li>
            ))}
          </ul>
        )}

        {/* 底部分支切换条（高对比实蓝当前分支 + 清晰白底未选分支 + 1 键派生入口） */}
        <div
          className="flex items-center gap-1.5 flex-wrap pt-2.5 border-t border-[var(--border-default)]/80"
          onClick={e => e.stopPropagation()}
        >
          <span className="text-[11px] text-[var(--ink-muted)] mr-0.5 shrink-0">
            {isZh ? `分支（${variants.length}）` : `Branches (${variants.length})`}
          </span>
          {variants.slice(0, 6).map(v => {
            const isSelected = activeVar?.id === v.id
            return (
              <button
                key={v.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => {
                  onSelectVariant?.(v.id)
                  onActivate?.()
                }}
                className={`h-7 px-3 rounded-full text-[11.5px] font-medium truncate max-w-[160px] cursor-pointer transition-colors ${
                  isSelected
                    ? 'bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)]'
                    : 'bg-[var(--surface-card)] border border-[var(--border-default)] text-[var(--ink-secondary)] hover:border-[var(--brand-ring)] hover:text-[var(--accent-fg)]'
                }`}
              >
                {v.kind === 'origin' ? `${isZh ? '母本' : 'Origin'} · ${v.label}` : v.label}
              </button>
            )
          })}
          {variants.length > 6 && (
            <button
              type="button"
              onClick={onOpenDrawer}
              className="h-7 px-2.5 rounded-full bg-[var(--surface-subtle)] text-[11px] font-studio-mono text-[var(--ink-secondary)] hover:text-[var(--accent-fg)] cursor-pointer"
            >
              +{variants.length - 6}
            </button>
          )}
          {onOpenDerive && (
            <button
              type="button"
              onClick={onOpenDerive}
              className="h-7 px-2.5 rounded-full border border-dashed border-[var(--border-floating)] text-[11.5px] font-medium text-[var(--accent-fg)] hover:border-[var(--brand-ring)] hover:bg-[var(--accent-soft)] inline-flex items-center gap-1 cursor-pointer transition-colors"
            >
              <Icon name="sparkles" size={11.5} />
              <span>{isZh ? '派生分支' : 'Derive Branch'}</span>
            </button>
          )}
        </div>
      </article>
    )
  }

  // 编辑器侧栏紧凑模式（带勾选 + 行内展开）
  const toggleExpand = () => {
    if (!expanded) {
      setEditTitle(item.title)
      setEditSec((item.section as SectionKey) || 'other')
      setNewVarLabel('')
      setNewVarMd('')
    }
    setExpanded(v => !v)
  }

  return (
    <div className="rounded-[var(--radius-md)] hover:bg-[var(--surface-subtle)]/70 transition-colors">
      <div className="flex items-center gap-1.5 px-1.5 py-1">
        {onToggle ? (
          <Checkbox
            checked={Boolean(checked)}
            onCheckedChange={onToggle}
            className="flex-1 min-w-0"
            label={
              <span className="inline-flex items-center gap-1.5 min-w-0">
                <span className="text-xs text-[var(--ink-primary)] truncate">{item.title}</span>
                <span className="text-[11px] text-[var(--ink-muted)] shrink-0">
                  {isZh ? `(${variants.length}版)` : `(${variants.length})`}
                </span>
              </span>
            }
          />
        ) : (
          <span className="text-xs text-[var(--ink-primary)] truncate flex-1">{item.title}</span>
        )}
        <IconButton
          icon={expanded ? 'chevron-up' : 'edit'}
          label={expanded ? '收起条目编辑' : `编辑条目 ${item.title}`}
          size="sm"
          className="h-7 w-7 min-h-[28px] min-w-[28px]"
          onClick={toggleExpand}
        />
      </div>

      {expanded && (
        <div className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] p-2.5 mx-1 mb-2 space-y-2.5 text-xs">
          <div className="flex gap-1.5">
            <Select
              aria-label="条目分类"
              className="h-8 py-1 text-xs"
              value={editSec}
              onChange={e => setEditSec(e.target.value as SectionKey)}
            >
              {SECTIONS.map(s2 => (
                <option key={s2} value={s2}>
                  {SEC_LABEL[s2]}
                </option>
              ))}
            </Select>
            <Input
              aria-label="条目标题"
              wrapperClassName="flex-1 min-w-0"
              className="h-8 py-1 text-xs"
              value={editTitle}
              onChange={e => setEditTitle(e.target.value)}
            />
          </div>
          <div className="flex items-center gap-1.5">
            <Button
              variant="primary"
              size="sm"
              onClick={() => void onSaveItem(editTitle.trim() || item.title, editSec)}
            >
              保存标题
            </Button>
            <Button
              variant="ghost"
              size="sm"
              icon="trash"
              className="ml-auto text-[var(--status-danger-fg)] hover:bg-[var(--status-danger-bg)]"
              onClick={() => void onDeleteItem()}
            >
              删除
            </Button>
          </div>
          <div className="border-t border-[var(--border-default)] pt-2 space-y-2">
            <div className="flex items-center gap-1 text-[11px] font-semibold text-[var(--ink-secondary)]">
              <Icon name="layers" size={12} />
              <span>写法版本（{variants.length}）</span>
            </div>
            {variants.map(v => (
              <VariantInlineEditor
                key={v.id}
                variant={v}
                canDelete={variants.length > 1}
                onSave={(l, m, k) => onSaveVariant(v, l, m, k)}
                onDelete={() => onDeleteVariant(v.id)}
              />
            ))}
            <div className="border-t border-[var(--border-default)] pt-2 space-y-1.5">
              <Input
                aria-label="新版本名称"
                className="h-8 py-1 text-xs"
                placeholder="新版本名（如 前端版 / 精简版）"
                value={newVarLabel}
                onChange={e => setNewVarLabel(e.target.value)}
              />
              <Textarea
                aria-label="新版本正文"
                className="h-16 text-xs font-studio-mono"
                placeholder="该版本的 Markdown 内容…"
                value={newVarMd}
                onChange={e => setNewVarMd(e.target.value)}
              />
              <Button
                variant="secondary"
                size="sm"
                icon="plus"
                disabled={!newVarLabel.trim() || !newVarMd.trim()}
                onClick={async () => {
                  if (!newVarLabel.trim() || !newVarMd.trim()) return
                  await onAddVariant(newVarLabel.trim(), newVarMd.trim(), 'branch')
                  setNewVarLabel('')
                  setNewVarMd('')
                }}
              >
                添加版本
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
