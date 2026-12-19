// 编辑器左侧大简历母库与选取面板：单次 bundle 拉取消除 N+1、dnd-kit 拖拽排序、复用 MasterItemCard 与 JdTailorPanel
import { useEffect, useState } from 'react'
import { useAuth } from '../../core/auth'
import { useRepo } from '../../core/useRepo'
import { useFeedback } from '../../components/Feedback'
import { hydrateSelections } from '../resume/editorSelection'
import type { ItemVariant, MasterItem, SelectionRef, SelItem } from '../../../../shared/types'
import { DndContext, pointerWithin, PointerSensor, KeyboardSensor, useSensor, useSensors } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy, useSortable, arrayMove, sortableKeyboardCoordinates } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import MasterItemCard, { SECTIONS, SEC_LABEL } from './MasterItemCard'
import JdTailorPanel from './JdTailorPanel'

function SortableRow({
  sel,
  variants,
  onVariant,
  onRemove,
}: {
  sel: SelItem
  variants: ItemVariant[]
  onVariant: (v: string) => void
  onRemove: () => void
}) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: sel.itemId })
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className="flex items-center gap-1 bg-white rounded px-2 py-1.5 mb-1 border max-w-full overflow-hidden"
    >
      <span {...attributes} {...listeners} className="cursor-grab text-neutral-400 select-none">⠿</span>
      <span className="flex-1 text-xs truncate">{sel.title}</span>
      <select
        aria-label="条目版本"
        className="cv-input text-xs px-1 py-0.5 max-w-[92px]"
        value={sel.variantId ?? ''}
        onChange={e => onVariant(e.target.value)}
      >
        {variants.map(v => <option key={v.id} value={v.id}>{v.label}</option>)}
      </select>
      <button className="text-neutral-400 hover:text-red-500 text-xs cursor-pointer" onClick={onRemove}>×</button>
    </div>
  )
}

export default function MasterLibrary({
  masterId,
  initialSelections,
  pendingRecompose,
  onRecompose,
  onSelect,
  onRequireLogin,
  templateId,
  targetPages,
}: {
  masterId: string
  initialSelections?: SelectionRef[]
  pendingRecompose?: boolean
  onRecompose?: () => void
  onSelect: (sel: SelItem[], userInitiated: boolean) => void
  onRequireLogin?: (reason: string) => void
  templateId?: string
  targetPages?: number | null
}) {
  const { isAuthed } = useAuth()
  const repo = useRepo()
  const { confirm, toast } = useFeedback()

  const [items, setItems] = useState<MasterItem[]>([])
  const [variants, setVariants] = useState<Record<string, ItemVariant[]>>({})
  const [sels, setSels] = useState<SelItem[]>([])
  const [hydratedKey, setHydratedKey] = useState('')
  const [newItem, setNewItem] = useState({ section: 'project', title: '' })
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
    repo.masterBundle(masterId).then(bundle => {
      if (!active) return
      setItems(bundle.items ?? [])
      setVariants(bundle.variantsByItem ?? {})
    }).catch(() => {})
    return () => { active = false }
  }, [masterId, repo])

  const initSig = JSON.stringify(initialSelections ?? [])
  useEffect(() => {
    if (!initialSelections?.length || !items.length) return
    const key = `${masterId}:${initSig}`
    if (hydratedKey === key) return
    const restored = hydrateSelections(initialSelections, items, variants)
    if (!restored || !restored.length) return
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
      emit([...sels, {
        itemId: it.id,
        variantId: v?.id ?? null,
        ord: sels.length,
        contentMd: v?.contentMd ?? '',
        section: it.section || 'other',
        title: it.title || '',
      }])
    } else {
      emit(sels.filter(s => s.itemId !== it.id))
    }
  }

  const setVariant = (itemId: string, variantId: string) => {
    emit(sels.map(s => {
      if (s.itemId !== itemId) return s
      const v = (variants[itemId] ?? []).find(x => x.id === variantId)
      return { ...s, variantId, contentMd: v?.contentMd ?? s.contentMd }
    }))
  }

  const onDragEnd = (e: any) => {
    const { active, over } = e
    if (!over || active.id === over.id) return
    const oldIdx = sels.findIndex(s => s.itemId === active.id)
    const newIdx = sels.findIndex(s => s.itemId === over.id)
    emit(arrayMove(sels, oldIdx, newIdx))
  }

  const saveEditItem = async (it: MasterItem, title: string, section: string) => {
    await repo.updateItem(it.id, { title, section })
    setItems(prev => prev.map(x => (x.id === it.id ? { ...x, title, section } : x)))
    setSels(prev => prev.map(s => (s.itemId === it.id ? { ...s, title, section } : s)))
    toast('已保存条目标题', 'success')
  }

  const removeItem = async (it: MasterItem) => {
    const ok = await confirm(`确认删除条目「${it.title}」及其全部写法版本？`, { title: '删除母库条目', danger: true })
    if (!ok) return
    await repo.deleteItem(it.id)
    setItems(prev => prev.filter(x => x.id !== it.id))
    if (sels.some(s => s.itemId === it.id)) emit(sels.filter(s => s.itemId !== it.id))
    toast('已删除条目')
  }

  const addVariantToItem = async (itemId: string, label: string, contentMd: string) => {
    const v = await repo.createVariant(itemId, { label, contentMd })
    setVariants(prev => ({ ...prev, [itemId]: [...(prev[itemId] ?? []), v] }))
    toast('已添加写法版本', 'success')
  }

  const saveVariant = async (itemId: string, v: ItemVariant, nextLabel: string, nextMd: string) => {
    await repo.updateVariant(v.id, { label: nextLabel, contentMd: nextMd })
    setVariants(prev => ({
      ...prev,
      [itemId]: (prev[itemId] ?? []).map(x => (x.id === v.id ? { ...x, label: nextLabel, contentMd: nextMd } : x)),
    }))
    if (sels.some(s => s.itemId === itemId && s.variantId === v.id)) {
      emit(sels.map(s => (s.itemId === itemId && s.variantId === v.id ? { ...s, contentMd: nextMd } : s)))
    }
  }

  const removeVariant = async (itemId: string, variantId: string) => {
    await repo.deleteVariant(variantId)
    const remaining = (variants[itemId] ?? []).filter(x => x.id !== variantId)
    setVariants(prev => ({ ...prev, [itemId]: remaining }))
    if (sels.some(s => s.itemId === itemId && s.variantId === variantId)) {
      const fallback = remaining[0]
      emit(sels.map(s => (
        s.itemId === itemId && s.variantId === variantId
          ? { ...s, variantId: fallback?.id ?? null, contentMd: fallback?.contentMd ?? '' }
          : s
      )))
    }
  }

  return (
    <div className="h-full overflow-auto p-3 space-y-3 text-sm">
      <button
        className="w-full text-xs border rounded py-1.5 bg-blue-50 border-blue-200 text-blue-700 hover:bg-blue-100 cursor-pointer"
        onClick={() => {
          if (!isAuthed) {
            onRequireLogin?.('「按 JD 智能定制」需要调用云端 AI 能力，登录 Zalize 账号即可使用。')
            return
          }
          setJdOpen(!jdOpen)
        }}
      >
        ✨ 按 JD 一键选取 / 成稿
      </button>

      {jdOpen && (
        <JdTailorPanel
          masterId={masterId}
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
        <div className="border border-amber-300 bg-amber-50 rounded-lg p-2 text-xs space-y-1.5">
          <div className="text-amber-900">左侧条目勾选已保存。为保护你的手工 / AI 改稿，正文未自动覆盖：</div>
          <button className="cv-btn cv-btn-primary text-xs w-full justify-center py-1" onClick={onRecompose}>
            重新拼装正文
          </button>
        </div>
      )}

      <div>
        <div className="font-semibold mb-1 text-xs">已选（拖拽排序 = 简历顺序）</div>
        <DndContext sensors={sensors} collisionDetection={pointerWithin} onDragEnd={onDragEnd}>
          <SortableContext items={sels.map(s => s.itemId)} strategy={verticalListSortingStrategy}>
            {sels.length === 0 && <div className="text-xs text-neutral-400">从下方勾选母库条目</div>}
            {sels.map(s => (
              <SortableRow
                key={s.itemId}
                sel={s}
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
            <div className="text-xs font-semibold text-neutral-500">{SEC_LABEL[sec]}</div>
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

      <div className="pt-2 border-t">
        <div className="text-xs font-semibold mb-1">+ 新条目</div>
        <div className="flex gap-1 flex-wrap">
          <select
            aria-label="新条目类别"
            className="cv-input text-xs px-1 py-0.5"
            value={newItem.section}
            onChange={e => setNewItem({ ...newItem, section: e.target.value })}
          >
            {SECTIONS.map(s2 => <option key={s2} value={s2}>{SEC_LABEL[s2]}</option>)}
          </select>
          <input
            className="cv-input text-xs flex-1 min-w-0"
            placeholder="条目标题"
            value={newItem.title}
            onChange={e => setNewItem({ ...newItem, title: e.target.value })}
          />
          <button
            className="bg-black text-white text-xs rounded px-2.5 py-1 cursor-pointer"
            onClick={async () => {
              if (!masterId || !newItem.title.trim()) return
              const it = await repo.createItem(masterId, { section: newItem.section, title: newItem.title.trim() })
              const v = await repo.createVariant(it.id, { label: '默认', contentMd: '- 核心职责与量化成果…' })
              setItems(prev => [...prev, it])
              setVariants(prev => ({ ...prev, [it.id]: [v] }))
              setNewItem({ ...newItem, title: '' })
              toast('已添加母库条目', 'success')
            }}
          >
            加
          </button>
        </div>
      </div>
    </div>
  )
}
