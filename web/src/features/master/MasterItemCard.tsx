// 可复用母库条目卡片与多版本行内编辑器：支持 9 大分区、起止时间、通用必带标记、母本/派生分支区分与 AI 一键润色/派生
import { useEffect, useState } from 'react'
import type { ItemVariant, MasterItem, SectionKey, VariantKind } from '../../../../shared/types'
import { stripMarkdownForPreview } from '../../components/RichMarkdown'
import { api } from '../../core/api/client'
import { Badge, Button, Card, Checkbox, Icon, IconButton, Input, Select, Textarea } from '../../design-system'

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

export function VariantInlineEditor({
  variant,
  canDelete,
  onSave,
  onDelete,
  tall = false,
}: {
  variant: ItemVariant
  canDelete: boolean
  onSave: (label: string, contentMd: string, kind?: VariantKind) => Promise<void>
  onDelete: () => Promise<void>
  tall?: boolean
}) {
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
  }, [variant.id, variant.label, variant.kind, variant.contentMd, variant.updatedAt])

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
    <div className="rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-canvas)] p-2.5 space-y-2">
      <div className="flex items-center gap-1.5 flex-wrap">
        <button
          type="button"
          title="切换为原始母本或岗位派生分支"
          onClick={() => setKind(cur => (cur === 'origin' ? 'branch' : 'origin'))}
          className={`h-7 px-2 rounded-[var(--radius-sm)] text-[11px] font-semibold cursor-pointer transition-colors shrink-0 ${
            kind === 'origin'
              ? 'bg-[var(--comp-soft)] text-[var(--comp-fg)] border border-[var(--comp-fg)]/35'
              : 'bg-[var(--surface-subtle)] text-[var(--ink-secondary)] border border-[var(--border-default)]'
          }`}
        >
          {kind === 'origin' ? '母本' : '分支'}
        </button>
        <Input
          aria-label="版本名称"
          wrapperClassName="flex-1 min-w-[110px]"
          className="h-8 py-1 text-[12px]"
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
          AI 润色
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
            撤销润色
          </Button>
        )}
        <Button
          variant={saved ? 'accent' : 'secondary'}
          size="sm"
          icon={saved ? 'check' : undefined}
          loading={saving}
          onClick={() => void handleSave()}
        >
          {saved ? '已保存' : '保存'}
        </Button>
        {canDelete && (
          <IconButton
            icon="trash"
            label={`删除版本 ${variant.label}`}
            variant="ghost"
            size="sm"
            className="text-[var(--status-danger-fg)] hover:bg-[var(--status-danger-bg)]"
            onClick={() => void onDelete()}
          />
        )}
      </div>
      {polishErr && <div className="text-[11px] text-[var(--status-danger-fg)]">{polishErr}</div>}
      <Textarea
        aria-label="版本 Markdown 正文"
        className={`font-studio-mono text-xs ${tall ? 'h-32' : 'h-20'}`}
        value={contentMd}
        onChange={e => setContentMd(e.target.value)}
      />
    </div>
  )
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
  const [expanded, setExpanded] = useState(false)
  const [editTitle, setEditTitle] = useState(item.title)
  const [editSec, setEditSec] = useState<SectionKey>((item.section as SectionKey) || 'other')
  const [newVarLabel, setNewVarLabel] = useState('')
  const [newVarMd, setNewVarMd] = useState('')

  // 母库工作台：方案 C 语义微色点 + Stitch 方案二 纯白双栏实时联动卡片（点击分支即时切换正文并同步右侧 A4 预览）
  if (!compact && onOpenDrawer) {
    const activeVar =
      (selectedVariantId ? variants.find(v => v.id === selectedVariantId) : undefined) ??
      variants.find(v => v.kind === 'origin') ??
      variants[0]
    const dotHex = SEC_DOT_COLOR[item.section] ?? '#64748B'

    return (
      <Card
        interactive
        padding="md"
        onClick={() => onActivate?.()}
        className={`flex flex-col gap-3 transition-colors ${
          active ? 'border-[var(--brand-ring)] bg-[var(--surface-card)]' : ''
        }`}
      >
        <div className="flex items-start justify-between gap-2.5">
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-[var(--surface-subtle)] text-[11px] font-medium text-[var(--ink-secondary)]">
                <span
                  aria-hidden="true"
                  className="w-1.5 h-1.5 rounded-full shrink-0"
                  style={{ backgroundColor: dotHex }}
                />
                <span>{SEC_LABEL[item.section] || item.section}</span>
              </span>
              {item.period && (
                <span className="font-studio-mono text-[11.5px] text-[var(--ink-muted)]">{item.period}</span>
              )}
              {item.unified && <Badge tone="success">通用必带</Badge>}
            </div>
            <h3 className="text-[14.5px] font-semibold text-[var(--ink-primary)] leading-snug">{item.title}</h3>
          </div>

          <div className="flex items-center gap-1 shrink-0" onClick={e => e.stopPropagation()}>
            {onOpenDerive && (
              <Button variant="accent" size="sm" icon="sparkles" onClick={onOpenDerive}>
                派生分支
              </Button>
            )}
            <Button variant="ghost" size="sm" icon="edit" onClick={onOpenDrawer}>
              编辑
            </Button>
          </div>
        </div>

        {activeVar?.contentMd && (
          <p className="text-[12.5px] text-[var(--ink-secondary)] line-clamp-3 leading-relaxed">
            {stripMarkdownForPreview(activeVar.contentMd)}
          </p>
        )}

        <div className="flex items-center justify-between gap-2 flex-wrap pt-1 border-t border-[var(--border-default)]/70">
          {variants.length > 0 ? (
            <div className="flex items-center gap-1 flex-wrap" onClick={e => e.stopPropagation()}>
              {variants.slice(0, 6).map(v => {
                const isSelected = activeVar?.id === v.id
                return (
                  <button
                    key={v.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => {
                      onActivate?.()
                      onSelectVariant?.(v.id)
                    }}
                    className={`h-6 px-2.5 rounded-full text-[11.5px] font-medium truncate max-w-[150px] cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)] font-semibold'
                        : 'bg-[var(--surface-subtle)] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    {v.kind === 'origin' ? `母本 · ${v.label}` : v.label}
                  </button>
                )
              })}
              {variants.length > 6 && (
                <span className="text-[11px] font-studio-mono text-[var(--ink-muted)] px-1">
                  +{variants.length - 6}
                </span>
              )}
            </div>
          ) : (
            <span className="text-[11px] text-[var(--ink-muted)]">暂无分支内容</span>
          )}

          {active && splitLinked && (
            <span className="text-[11.5px] font-medium text-[var(--accent-fg)] shrink-0">已在右侧联动预览</span>
          )}
        </div>
      </Card>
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
                <span className="text-[11px] text-[var(--ink-muted)] shrink-0">({variants.length}版)</span>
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
