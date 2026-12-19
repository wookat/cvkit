// 大简历母库 + 选取面板：支持本地/云端双源、条目与多版本完整 CRUD、dnd-kit 拖拽排序与按 JD 智能选取
import { useEffect, useMemo, useState } from 'react'
import { api } from '../../core/api/client'
import { useAuth } from '../../core/auth'
import { createRepo } from '../../core/repo'
import { hydrateSelections } from '../resume/editorSelection'
import { DndContext, pointerWithin, PointerSensor, KeyboardSensor, useSensor, useSensors } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy, useSortable, arrayMove, sortableKeyboardCoordinates } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'

const SECTIONS = ['education', 'internship', 'project', 'award', 'skill', 'selfeval', 'other']
const SEC_LABEL: Record<string, string> = {
  education: '教育', internship: '实习', project: '项目', award: '奖项', skill: '技能', selfeval: '自评', other: '其他',
}

interface Sel {
  itemId: string
  variantId: string | null
  ord: number
  contentMd: string
  section: string
  title: string
}

function SortableRow({
  sel,
  variants,
  onVariant,
  onRemove,
}: {
  sel: Sel
  variants: any[]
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
  initialSelections?: Array<{ itemId: string; variantId: string | null; ord: number }>
  pendingRecompose?: boolean
  onRecompose?: () => void
  onSelect: (sel: Sel[], userInitiated: boolean) => void
  onRequireLogin?: (reason: string) => void
  templateId?: string
  targetPages?: number | null
}) {
  const { isAuthed } = useAuth()
  const repo = useMemo(() => createRepo(isAuthed), [isAuthed])

  const [items, setItems] = useState<any[]>([])
  const [variants, setVariants] = useState<Record<string, any[]>>({})
  const [sels, setSels] = useState<Sel[]>([])
  const [hydratedKey, setHydratedKey] = useState('')
  const [newItem, setNewItem] = useState({ section: 'project', title: '' })
  const [editingItemId, setEditingItemId] = useState<string | null>(null)
  const [editTitle, setEditTitle] = useState('')
  const [editSec, setEditSec] = useState('project')
  const [newVarLabel, setNewVarLabel] = useState('')
  const [newVarMd, setNewVarMd] = useState('')

  const [jdOpen, setJdOpen] = useState(false)
  const [jd, setJd] = useState('')
  const [jdBusy, setJdBusy] = useState(false)
  const [jdMsg, setJdMsg] = useState('')
  const [gap, setGap] = useState('')
  const [batchMode, setBatchMode] = useState(false)
  const [batchOut, setBatchOut] = useState<any[] | null>(null)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  useEffect(() => {
    if (!masterId) { setItems([]); setVariants({}); return }
    let active = true
    repo.items(masterId).then(async list => {
      if (!active) return
      const map: Record<string, any[]> = {}
      await Promise.all(list.map(async (it: any) => {
        map[it.id] = await repo.variants(it.id).catch(() => [])
      }))
      if (!active) return
      setItems(list)
      setVariants(map)
    }).catch(() => {})
    return () => { active = false }
  }, [masterId, repo])

  // 回显已有简历已保存的 selections（等待所有关联条目的 variants 加载完成后再锁定 hydratedKey）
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

  const emit = (list: Sel[]) => {
    const re = list.map((s, i) => ({ ...s, ord: i }))
    setSels(re)
    onSelect(re, true)
  }

  const toggle = (it: any, on: boolean) => {
    if (on) {
      const v = (variants[it.id] ?? [])[0]
      emit([...sels, {
        itemId: it.id,
        variantId: v?.id ?? null,
        ord: sels.length,
        contentMd: v?.contentMd ?? '',
        section: it.section,
        title: it.title,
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

  const requireAuthedJd = (actionLabel: string): boolean => {
    if (isAuthed) return true
    onRequireLogin?.(`「${actionLabel}」需要调用云端 AI 能力，登录 Zalize 账号即可使用。`)
    return false
  }

  const applyJd = async () => {
    if (!requireAuthedJd('按 JD 智能选取') || !jd.trim()) return
    setJdBusy(true); setJdMsg('')
    try {
      const { selections } = await api.jdSelect(masterId, jd, targetPages)
      if (!selections?.length) { setJdMsg('AI 没选出条目，请补充 JD 或先充实大简历'); setJdBusy(false); return }
      const next: Sel[] = []
      for (const p of selections) {
        const it = items.find(x => x.id === p.itemId)
        if (!it) continue
        let vs = variants[it.id]
        if (!vs) { vs = await repo.variants(it.id); setVariants(s => ({ ...s, [it.id]: vs })) }
        const v = (vs ?? []).find((x: any) => x.id === p.variantId) ?? (vs ?? [])[0]
        next.push({ itemId: it.id, variantId: v?.id ?? null, ord: next.length, contentMd: v?.contentMd ?? '', section: it.section, title: it.title })
      }
      emit(next); setJdOpen(false)
    } catch (e: any) {
      setJdMsg('选取失败：' + String(e?.message || e).slice(0, 80))
    }
    setJdBusy(false)
  }

  const startEditItem = (it: any) => {
    if (editingItemId === it.id) { setEditingItemId(null); return }
    setEditingItemId(it.id)
    setEditTitle(it.title)
    setEditSec(it.section)
    setNewVarLabel('')
    setNewVarMd('')
  }

  const saveEditItem = async (it: any) => {
    const title = editTitle.trim() || it.title
    await repo.updateItem(it.id, { title, section: editSec })
    setItems(items.map(x => (x.id === it.id ? { ...x, title, section: editSec } : x)))
    setSels(sels.map(s => (s.itemId === it.id ? { ...s, title, section: editSec } : s)))
  }

  const removeItem = async (it: any) => {
    if (!confirm(`确认删除条目「${it.title}」及其全部写法版本？`)) return
    await repo.deleteItem(it.id)
    setItems(items.filter(x => x.id !== it.id))
    if (sels.some(s => s.itemId === it.id)) emit(sels.filter(s => s.itemId !== it.id))
    if (editingItemId === it.id) setEditingItemId(null)
  }

  const addVariantToItem = async (itemId: string) => {
    if (!newVarLabel.trim() || !newVarMd.trim()) return
    const v = await repo.createVariant(itemId, { label: newVarLabel.trim(), contentMd: newVarMd.trim() })
    setVariants(prev => ({ ...prev, [itemId]: [...(prev[itemId] ?? []), v] }))
    setNewVarLabel(''); setNewVarMd('')
  }

  const saveVariant = async (itemId: string, v: any, nextLabel: string, nextMd: string) => {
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
    setVariants(prev => ({
      ...prev,
      [itemId]: remaining,
    }))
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
          if (!requireAuthedJd('按 JD 智能定制')) return
          setJdOpen(!jdOpen)
        }}
      >
        ✨ 按 JD 一键选取 / 成稿
      </button>

      {jdOpen && (
        <div className="border rounded-lg p-2 bg-blue-50/50 space-y-2">
          <div className="flex gap-2 text-xs flex-wrap">
            <button className={batchMode ? 'text-neutral-400' : 'font-semibold'} onClick={() => setBatchMode(false)}>单 JD</button>
            <button className={batchMode ? 'font-semibold' : 'text-neutral-400'} onClick={() => setBatchMode(true)}>批量海投</button>
            {targetPages && <span className="ml-auto text-[11px] text-blue-700">目标 {targetPages} 页</span>}
          </div>
          <textarea
            className="cv-input w-full text-xs h-28"
            placeholder={batchMode ? '每段 JD 之间用单独一行 --- 分隔（最多5个）' : '粘贴目标岗位 JD…'}
            value={jd}
            onChange={e => setJd(e.target.value)}
          />
          <div className="flex gap-1.5 items-center flex-wrap">
            <button className="bg-blue-600 text-white text-xs rounded px-2.5 py-1 cursor-pointer disabled:opacity-50" disabled={jdBusy} onClick={applyJd}>
              {jdBusy ? '处理中…' : 'AI 推荐并替换已选'}
            </button>
            {templateId && !batchMode && (
              <button
                className="text-xs bg-green-600 text-white rounded px-2.5 py-1 cursor-pointer disabled:opacity-50"
                disabled={jdBusy}
                onClick={async () => {
                  if (!jd.trim()) return
                  setJdBusy(true); setJdMsg('')
                  try {
                    const r = await api.jdGenerate(masterId, jd, templateId, targetPages)
                    location.href = `/?r=${r.id}`
                  } catch (e: any) {
                    setJdMsg(e?.code === 'quota' ? String(e.message) : '成稿失败：' + String(e?.message || e).slice(0, 80))
                  }
                  setJdBusy(false)
                }}
              >
                一键成稿
              </button>
            )}
            {templateId && batchMode && (
              <button
                className="text-xs bg-green-600 text-white rounded px-2.5 py-1 cursor-pointer disabled:opacity-50"
                disabled={jdBusy}
                onClick={async () => {
                  const jds = jd.split(/\n\s*---\s*\n/).map(x => x.trim()).filter(Boolean)
                  if (!jds.length) return
                  setJdBusy(true); setJdMsg(''); setBatchOut(null)
                  try {
                    setBatchOut((await api.jdBatch(masterId, templateId, jds, targetPages)).results)
                  } catch (e: any) {
                    setJdMsg('批量失败：' + String(e?.message || e).slice(0, 80))
                  }
                  setJdBusy(false)
                }}
              >
                {jdBusy ? '生成中…' : '批量生成 N 份'}
              </button>
            )}
            <button
              className="text-xs border border-blue-300 text-blue-600 rounded px-2.5 py-1 cursor-pointer disabled:opacity-50"
              disabled={jdBusy}
              onClick={async () => {
                if (!jd.trim()) return
                setJdBusy(true); setGap('')
                try { setGap((await api.jdGap(masterId, jd)).report) }
                catch (e: any) { setJdMsg('分析失败：' + String(e?.message || e).slice(0, 80)) }
                setJdBusy(false)
              }}
            >
              差距分析
            </button>
            <button className="text-xs text-neutral-400 cursor-pointer" onClick={() => { setJdOpen(false); setGap('') }}>取消</button>
          </div>
          {jdMsg && <div className="text-xs text-red-500">{jdMsg}</div>}
          {gap && <pre className="text-xs whitespace-pre-wrap cv-card p-2 max-h-56 overflow-auto">{gap}</pre>}
          {batchOut && (
            <div className="text-xs space-y-1 cv-card p-2 max-h-40 overflow-auto">
              {batchOut.map((r, i) =>
                r.ok ? (
                  <div key={i}>
                    <a className="text-blue-600 underline" href={`/?r=${r.id}`}>{r.title}</a>{' '}
                    <span className="text-neutral-400">({r.count} 条目)</span>
                  </div>
                ) : (
                  <div key={i} className="text-red-500">{r.jd}… — {r.error}</div>
                ),
              )}
            </div>
          )}
        </div>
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
            {list.map(it => {
              const isEditing = editingItemId === it.id
              const vs = variants[it.id] ?? []
              return (
                <div key={it.id} className="rounded hover:bg-neutral-100/80">
                  <div className="flex items-center gap-1.5 px-1.5 py-1">
                    <label className="flex items-center gap-2 flex-1 min-w-0 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={sels.some(s => s.itemId === it.id)}
                        onChange={e => toggle(it, e.target.checked)}
                      />
                      <span className="text-xs truncate">{it.title}</span>
                      <span className="text-[10px] text-neutral-400 shrink-0">({vs.length}版)</span>
                    </label>
                    <button
                      className="text-[11px] text-neutral-400 hover:text-blue-600 px-1 cursor-pointer"
                      title="编辑条目与多版本"
                      onClick={() => startEditItem(it)}
                    >
                      {isEditing ? '收起' : '✎'}
                    </button>
                  </div>
                  {isEditing && (
                    <div className="bg-white border rounded-lg p-2 mx-1 mb-1.5 space-y-2 text-xs">
                      <div className="flex gap-1">
                        <select className="cv-input text-xs px-1 py-0.5" value={editSec} onChange={e => setEditSec(e.target.value)}>
                          {SECTIONS.map(s2 => <option key={s2} value={s2}>{SEC_LABEL[s2]}</option>)}
                        </select>
                        <input className="cv-input text-xs flex-1 min-w-0" value={editTitle} onChange={e => setEditTitle(e.target.value)} />
                      </div>
                      <div className="flex gap-1.5">
                        <button className="cv-btn cv-btn-primary text-xs py-1" onClick={() => saveEditItem(it)}>保存标题</button>
                        <button className="cv-btn cv-btn-ghost text-xs py-1 text-red-500 ml-auto" onClick={() => removeItem(it)}>删除条目</button>
                      </div>
                      <div className="border-t pt-1.5 space-y-1.5">
                        <div className="font-semibold text-[11px] text-neutral-500">写法版本</div>
                        {vs.map(v => (
                          <VariantInlineEditor
                            key={v.id}
                            variant={v}
                            canDelete={vs.length > 1}
                            onSave={(l, m) => saveVariant(it.id, v, l, m)}
                            onDelete={() => removeVariant(it.id, v.id)}
                          />
                        ))}
                        <div className="border-t pt-1.5 space-y-1">
                          <input
                            className="cv-input w-full text-xs"
                            placeholder="新版本名（如 前端版 / 精简版）"
                            value={newVarLabel}
                            onChange={e => setNewVarLabel(e.target.value)}
                          />
                          <textarea
                            className="cv-input w-full text-xs h-16"
                            placeholder="该版本的 Markdown 内容…"
                            value={newVarMd}
                            onChange={e => setNewVarMd(e.target.value)}
                          />
                          <button className="cv-btn cv-btn-ghost text-xs py-1" onClick={() => addVariantToItem(it.id)}>+ 添加版本</button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )
      })}

      <div className="pt-2 border-t">
        <div className="text-xs font-semibold mb-1">+ 新条目</div>
        <div className="flex gap-1 flex-wrap">
          <select aria-label="新条目类别" className="cv-input text-xs px-1 py-0.5" value={newItem.section} onChange={e => setNewItem({ ...newItem, section: e.target.value })}>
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
              setItems([...items, it])
              setVariants(prev => ({ ...prev, [it.id]: [v] }))
              setNewItem({ ...newItem, title: '' })
            }}
          >
            加
          </button>
        </div>
      </div>
    </div>
  )
}

function VariantInlineEditor({
  variant,
  canDelete,
  onSave,
  onDelete,
}: {
  variant: any
  canDelete: boolean
  onSave: (label: string, contentMd: string) => Promise<void>
  onDelete: () => Promise<void>
}) {
  const [label, setLabel] = useState(variant.label)
  const [contentMd, setContentMd] = useState(variant.contentMd)
  const [saved, setSaved] = useState(false)
  return (
    <div className="bg-neutral-50 rounded p-1.5 space-y-1">
      <div className="flex gap-1 items-center">
        <input className="cv-input text-xs flex-1 py-0.5" value={label} onChange={e => setLabel(e.target.value)} />
        <button
          className="text-[11px] text-blue-600 px-1 cursor-pointer"
          onClick={async () => {
            await onSave(label, contentMd)
            setSaved(true)
            setTimeout(() => setSaved(false), 1200)
          }}
        >
          {saved ? '已存' : '保存'}
        </button>
        {canDelete && (
          <button className="text-[11px] text-red-500 px-1 cursor-pointer" onClick={onDelete}>删</button>
        )}
      </div>
      <textarea className="cv-input w-full text-xs h-16" value={contentMd} onChange={e => setContentMd(e.target.value)} />
    </div>
  )
}
