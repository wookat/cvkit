// 编辑器左侧大简历母库与选取面板：语义拖拽按钮、单次 bundle 拉取、Atelier 令牌与明确错误反馈
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  pointerWithin,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { useEffect, useState } from 'react'
import type { ItemVariant, MasterItem, MasterSummary, SectionKey, SelectionRef, SelItem } from '../../../../shared/types'
import { useFeedback } from '../../components/Feedback'
import { useI18n } from '../../core/i18n'
import { navigate } from '../../core/router'
import { useRepo } from '../../core/useRepo'
import { Alert, Button, Icon, IconButton, Input, Select } from '../../design-system'
import { hydrateSelections } from '../resume/editorSelection'
import JdTailorPanel from './JdTailorPanel'
import MasterItemCard, { sectionLabel, SECTIONS } from './MasterItemCard'

function SortableRow({
  sel,
  variants,
  isZh,
  onVariant,
  onRemove,
}: {
  sel: SelItem
  variants: ItemVariant[]
  isZh: boolean
  onVariant: (v: string) => void
  onRemove: () => void
}) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: sel.itemId })
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className="flex items-center gap-1.5 rounded-[var(--radius-md)] border border-l-2 border-l-[var(--accent-fg)] border-y-0 border-r-0 bg-[var(--surface-sky)] px-2 py-1.5 mb-1.5 max-w-full overflow-hidden"
    >
      <button
        type="button"
        aria-label={isZh ? `拖拽调整「${sel.title}」顺序` : `Drag to reorder ${sel.title}`}
        {...attributes}
        {...listeners}
        className="p-0.5 text-[var(--ink-muted)] hover:text-[var(--ink-primary)] cursor-grab active:cursor-grabbing shrink-0"
      >
        <Icon name="grip" size={14} />
      </button>
      <span className="flex-1 text-xs text-[var(--ink-primary)] truncate">{sel.title}</span>
      <Select
        ariaLabel={isZh ? `选择「${sel.title}」的版本` : `Choose branch for ${sel.title}`}
        controlSize="xs"
        wrapperClassName="max-w-[98px] shrink-0"
        value={sel.variantId ?? ''}
        onValueChange={onVariant}
        options={variants.map(v => ({ value: v.id, label: v.label }))}
      />
      <IconButton
        icon="x"
        label={isZh ? `移出「${sel.title}」` : `Remove ${sel.title}`}
        size="sm"
        className="h-6 w-6 min-h-[24px] min-w-[24px] text-[var(--ink-muted)] hover:text-[var(--status-danger-fg)]"
        onClick={onRemove}
      />
    </div>
  )
}

export default function MasterLibrary({
  masterId,
  masters = [],
  onSelectMaster,
  onOpenSaveBack,
  initialSelections,
  pendingRecompose,
  onRecompose,
  onSelect,
  onRequireLogin,
  templateId,
  targetPages,
}: {
  masterId: string
  masters?: MasterSummary[]
  onSelectMaster?: (id: string) => void
  onOpenSaveBack?: () => void
  initialSelections?: SelectionRef[]
  pendingRecompose?: boolean
  onRecompose?: () => void
  onSelect: (sel: SelItem[], userInitiated: boolean) => void
  onRequireLogin?: (reason: string) => void
  templateId?: string
  targetPages?: number | null
}) {
  const repo = useRepo()
  const { confirm, toast } = useFeedback()
  const { locale, isZh } = useI18n()
  void onRequireLogin

  const [items, setItems] = useState<MasterItem[]>([])
  const [variants, setVariants] = useState<Record<string, ItemVariant[]>>({})
  const [sels, setSels] = useState<SelItem[]>([])
  const [hydratedKey, setHydratedKey] = useState('')
  const [newItem, setNewItem] = useState<{ section: SectionKey; title: string }>({
    section: 'project',
    title: '',
  })
  const [jdOpen, setJdOpen] = useState(false)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  useEffect(() => {
    if (!masterId) {
      setItems([])
      setVariants({})
      return
    }
    let active = true
    repo
      .masterBundle(masterId)
      .then(bundle => {
        if (!active) return
        setItems(bundle.items ?? [])
        setVariants(bundle.variantsByItem ?? {})
      })
      .catch((e: unknown) => {
        if (active) toast(`加载母库失败：${e instanceof Error ? e.message : String(e)}`, 'error')
      })
    return () => {
      active = false
    }
  }, [masterId, repo, toast])

  const initSig = JSON.stringify(initialSelections ?? [])
  useEffect(() => {
    if (!initialSelections?.length || !items.length) return
    const key = `${masterId}:${initSig}`
    if (hydratedKey === key) return
    const restored = hydrateSelections(initialSelections, items, variants)
    if (!restored?.length) return
    setHydratedKey(key)
    setSels(restored)
    onSelect(restored, false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, variants, initSig, masterId])

  const emit = (list: SelItem[]) => {
    const re = list.map((s, i) => ({ ...s, ord: i }))
    setSels(re)
    onSelect(re, true)
  }

  const toggle = (it: Pick<MasterItem, 'id'> & Partial<MasterItem>, on: boolean) => {
    if (on) {
      const v = (variants[it.id] ?? [])[0]
      emit([
        ...sels,
        {
          itemId: it.id,
          variantId: v?.id ?? null,
          ord: sels.length,
          contentMd: v?.contentMd ?? '',
          section: it.section || 'other',
          title: it.title || '',
        },
      ])
    } else {
      emit(sels.filter(s => s.itemId !== it.id))
    }
  }

  const setVariant = (itemId: string, variantId: string) => {
    emit(
      sels.map(s => {
        if (s.itemId !== itemId) return s
        const v = (variants[itemId] ?? []).find(x => x.id === variantId)
        return { ...s, variantId, contentMd: v?.contentMd ?? s.contentMd }
      }),
    )
  }

  const onDragEnd = (e: DragEndEvent) => {
    const { active, over } = e
    if (!over || active.id === over.id) return
    const oldIdx = sels.findIndex(s => s.itemId === String(active.id))
    const newIdx = sels.findIndex(s => s.itemId === String(over.id))
    if (oldIdx < 0 || newIdx < 0) return
    emit(arrayMove(sels, oldIdx, newIdx))
  }

  const saveEditItem = async (it: MasterItem, title: string, section: SectionKey) => {
    try {
      await repo.updateItem(it.id, { title, section })
      setItems(prev => prev.map(x => (x.id === it.id ? { ...x, title, section } : x)))
      setSels(prev => prev.map(s => (s.itemId === it.id ? { ...s, title, section } : s)))
      toast('已保存条目标题', 'success')
    } catch (e: unknown) {
      toast(`保存失败：${e instanceof Error ? e.message : String(e)}`, 'error')
    }
  }

  const removeItem = async (it: MasterItem) => {
    const ok = await confirm(`确认删除条目「${it.title}」及其全部写法版本？`, {
      title: '删除母库条目',
      danger: true,
    })
    if (!ok) return
    try {
      await repo.deleteItem(it.id)
      setItems(prev => prev.filter(x => x.id !== it.id))
      if (sels.some(s => s.itemId === it.id)) emit(sels.filter(s => s.itemId !== it.id))
      toast('已删除条目')
    } catch (e: unknown) {
      toast(`删除失败：${e instanceof Error ? e.message : String(e)}`, 'error')
    }
  }

  const addVariantToItem = async (itemId: string, label: string, contentMd: string) => {
    try {
      const v = await repo.createVariant(itemId, { label, contentMd })
      setVariants(prev => ({ ...prev, [itemId]: [...(prev[itemId] ?? []), v] }))
      toast('已添加写法版本', 'success')
    } catch (e: unknown) {
      toast(`添加版本失败：${e instanceof Error ? e.message : String(e)}`, 'error')
    }
  }

  const saveVariant = async (itemId: string, v: ItemVariant, nextLabel: string, nextMd: string) => {
    try {
      await repo.updateVariant(v.id, { label: nextLabel, contentMd: nextMd })
      setVariants(prev => ({
        ...prev,
        [itemId]: (prev[itemId] ?? []).map(x => (x.id === v.id ? { ...x, label: nextLabel, contentMd: nextMd } : x)),
      }))
      if (sels.some(s => s.itemId === itemId && s.variantId === v.id)) {
        emit(sels.map(s => (s.itemId === itemId && s.variantId === v.id ? { ...s, contentMd: nextMd } : s)))
      }
    } catch (e: unknown) {
      toast(`保存版本失败：${e instanceof Error ? e.message : String(e)}`, 'error')
    }
  }

  const removeVariant = async (itemId: string, variantId: string) => {
    try {
      await repo.deleteVariant(variantId)
      const remaining = (variants[itemId] ?? []).filter(x => x.id !== variantId)
      setVariants(prev => ({ ...prev, [itemId]: remaining }))
      if (sels.some(s => s.itemId === itemId && s.variantId === variantId)) {
        const fallback = remaining[0]
        emit(
          sels.map(s =>
            s.itemId === itemId && s.variantId === variantId
              ? { ...s, variantId: fallback?.id ?? null, contentMd: fallback?.contentMd ?? '' }
              : s,
          ),
        )
      }
    } catch (e: unknown) {
      toast(`删除版本失败：${e instanceof Error ? e.message : String(e)}`, 'error')
    }
  }

  return (
    <div className="h-full overflow-auto p-3 space-y-3.5 text-sm bg-[var(--surface-card)]">
      {/* 母库切换 + 跳转大简历工作台 + 成品回存母库 */}
      <div className="space-y-1.5 pb-2.5 border-b border-[var(--border-default)]">
        <div className="flex items-center gap-1.5">
          {masters.length > 0 && onSelectMaster ? (
            <Select
              aria-label={isZh ? '切换复用母库' : 'Switch Master CV'}
              controlSize="sm"
              wrapperClassName="flex-1 min-w-0"
              value={masterId}
              onChange={e => onSelectMaster(e.target.value)}
            >
              {masters.map(m => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </Select>
          ) : (
            <span className="text-xs font-semibold text-[var(--accent-fg)] flex-1 truncate">
              {isZh ? '大简历母库' : 'Master CV'}
            </span>
          )}
          <Button
            variant="ghost"
            size="sm"
            icon="external-link"
            title={isZh ? '打开大简历母库工作台（预览/时间线/多分支）' : 'Open Master CV workspace (preview, timeline, branches)'}
            onClick={() => navigate({ page: 'master', masterId })}
          >
            {isZh ? '工作台' : 'Open'}
          </Button>
        </div>
        {onOpenSaveBack && (
          <Button
            variant="secondary"
            size="sm"
            icon="layers"
            className="w-full"
            onClick={onOpenSaveBack}
          >
            {isZh ? '将当前简历经历回存母库' : 'Save Resume Entries to Master'}
          </Button>
        )}
      </div>

      <Button
        variant="accent"
        size="sm"
        icon="sparkles"
        className="w-full"
        onClick={() => {
          setJdOpen(v => !v)
        }}
      >
        {isZh ? '按 JD 一键选取 / 成稿' : 'Tailor / Generate by JD'}
      </Button>

      {jdOpen && (
        <JdTailorPanel
          masterId={masterId}
          master={masters.find(m => m.id === masterId) ?? null}
          items={items}
          variants={variants}
          templateId={templateId}
          targetPages={targetPages}
          onApplySelections={emit}
          onFetchVariants={async itemId => {
            const vs = await repo.variants(itemId)
            setVariants(prev => ({ ...prev, [itemId]: vs }))
            return vs
          }}
          onClose={() => setJdOpen(false)}
        />
      )}

      {pendingRecompose && onRecompose && (
        <Alert
          tone="warning"
          action={
            <Button variant="primary" size="sm" onClick={onRecompose}>
              {isZh ? '重拼正文' : 'Recompose'}
            </Button>
          }
        >
          {isZh
            ? '条目勾选已保存，为保护你的手工改稿暂未自动覆盖正文。'
            : 'Selection saved. Manual edits are preserved until you recompose.'}
        </Alert>
      )}

      <div>
        <div className="text-[11.5px] font-semibold text-[var(--ink-secondary)] mb-1.5">
          {isZh ? '已选条目（拖拽排序）' : 'Selected Entries (drag to reorder)'}
        </div>
        <DndContext sensors={sensors} collisionDetection={pointerWithin} onDragEnd={onDragEnd}>
          <SortableContext items={sels.map(s => s.itemId)} strategy={verticalListSortingStrategy}>
            {sels.length === 0 && (
              <div className="text-xs text-[var(--ink-muted)] rounded-[var(--radius-md)] border border-dashed border-[var(--border-default)] p-2.5 text-center">
                {isZh ? '从下方勾选母库条目' : 'Check Master CV entries below'}
              </div>
            )}
            {sels.map(s => (
              <SortableRow
                key={s.itemId}
                sel={s}
                isZh={isZh}
                variants={variants[s.itemId] ?? []}
                onVariant={v => setVariant(s.itemId, v)}
                onRemove={() => toggle({ id: s.itemId }, false)}
              />
            ))}
          </SortableContext>
        </DndContext>
      </div>

      {SECTIONS.map(sec => {
        const list = items.filter(i => i.section === sec)
        if (!list.length) return null
        return (
          <div key={sec} className="space-y-1">
            <div className="text-[11px] font-semibold text-[var(--ink-muted)] px-1">{sectionLabel(sec, locale)}</div>
            {list.map(it => (
              <MasterItemCard
                key={it.id}
                compact
                item={it}
                variants={variants[it.id] ?? []}
                checked={sels.some(s => s.itemId === it.id)}
                onToggle={on => toggle(it, on)}
                onSaveItem={(title, section) => saveEditItem(it, title, section)}
                onDeleteItem={() => removeItem(it)}
                onAddVariant={(label, contentMd) => addVariantToItem(it.id, label, contentMd)}
                onSaveVariant={(v, l, m) => saveVariant(it.id, v, l, m)}
                onDeleteVariant={vid => removeVariant(it.id, vid)}
              />
            ))}
          </div>
        )
      })}

      <div className="pt-3 border-t border-[var(--border-default)] space-y-2">
        <div className="text-[11px] font-semibold text-[var(--ink-secondary)]">
          {isZh ? '快速新增条目' : 'Quick Add Entry'}
        </div>
        <div className="space-y-1.5">
          <Select
            aria-label={isZh ? '新条目类别' : 'Entry category'}
            controlSize="sm"
            value={newItem.section}
            onChange={e => setNewItem({ ...newItem, section: e.target.value as SectionKey })}
          >
            {SECTIONS.map(s2 => (
              <option key={s2} value={s2}>
                {sectionLabel(s2, locale)}
              </option>
            ))}
          </Select>
          <Input
            aria-label={isZh ? '新条目标题' : 'Entry title'}
            controlSize="sm"
            placeholder={isZh ? '输入条目标题…' : 'Enter entry title…'}
            value={newItem.title}
            onChange={e => setNewItem({ ...newItem, title: e.target.value })}
          />
        </div>
        <Button
          variant="primary"
          size="sm"
          icon="plus"
          className="w-full"
          disabled={!masterId || !newItem.title.trim()}
          onClick={async () => {
            if (!masterId || !newItem.title.trim()) return
            try {
              const it = await repo.createItem(masterId, {
                section: newItem.section,
                title: newItem.title.trim(),
              })
              const v = await repo.createVariant(it.id, {
                label: isZh ? '默认' : 'Origin',
                contentMd: isZh ? '- 核心职责与量化成果…' : '- Key impact and quantified results…',
              })
              setItems(prev => [...prev, it])
              setVariants(prev => ({ ...prev, [it.id]: [v] }))
              setNewItem({ ...newItem, title: '' })
              toast(isZh ? '已添加母库条目' : 'Added entry to Master CV', 'success')
            } catch (e: unknown) {
              toast(`${isZh ? '添加失败' : 'Failed to add'}: ${e instanceof Error ? e.message : String(e)}`, 'error')
            }
          }}
        >
          {isZh ? '添加到母库' : 'Add to Master CV'}
        </Button>
      </div>
    </div>
  )
}
