// 可复用母库条目卡片：同时服务编辑器左侧边栏（带勾选）与独立母库管理页（全宽编辑）
import { useState } from 'react'
import type { ItemVariant, MasterItem, SectionKey } from '../../../../shared/types'

export const SECTIONS: SectionKey[] = ['education', 'internship', 'project', 'award', 'skill', 'selfeval', 'other']

export const SEC_LABEL: Record<string, string> = {
  education: '教育',
  internship: '实习',
  project: '项目',
  award: '奖项',
  skill: '技能',
  selfeval: '自评',
  other: '其他',
}

export function VariantInlineEditor({
  variant,
  canDelete,
  onSave,
  onDelete,
}: {
  variant: ItemVariant
  canDelete: boolean
  onSave: (label: string, contentMd: string) => Promise<void>
  onDelete: () => Promise<void>
}) {
  const [label, setLabel] = useState(variant.label)
  const [contentMd, setContentMd] = useState(variant.contentMd)
  const [saved, setSaved] = useState(false)

  return (
    <div className="bg-neutral-50 rounded p-2 space-y-1.5 border border-neutral-200/70">
      <div className="flex gap-1.5 items-center">
        <input
          aria-label="版本名称"
          className="cv-input text-xs flex-1 py-0.5"
          value={label}
          onChange={e => setLabel(e.target.value)}
        />
        <button
          className="text-[11px] text-blue-600 hover:underline px-1 cursor-pointer"
          onClick={async () => {
            await onSave(label.trim() || variant.label, contentMd)
            setSaved(true)
            setTimeout(() => setSaved(false), 1200)
          }}
        >
          {saved ? '已存' : '保存'}
        </button>
        {canDelete && (
          <button className="text-[11px] text-red-500 hover:underline px-1 cursor-pointer" onClick={onDelete}>
            删
          </button>
        )}
      </div>
      <textarea
        aria-label="版本 Markdown 正文"
        className="cv-input w-full text-xs h-20 font-mono"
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
  onToggle,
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
  onToggle?: (on: boolean) => void
  onSaveItem: (title: string, section: string) => Promise<void>
  onDeleteItem: () => Promise<void>
  onAddVariant: (label: string, contentMd: string) => Promise<void>
  onSaveVariant: (v: ItemVariant, label: string, contentMd: string) => Promise<void>
  onDeleteVariant: (variantId: string) => Promise<void>
}) {
  const [expanded, setExpanded] = useState(false)
  const [editTitle, setEditTitle] = useState(item.title)
  const [editSec, setEditSec] = useState(item.section)
  const [newVarLabel, setNewVarLabel] = useState('')
  const [newVarMd, setNewVarMd] = useState('')

  const toggleExpand = () => {
    if (!expanded) {
      setEditTitle(item.title)
      setEditSec(item.section)
      setNewVarLabel('')
      setNewVarMd('')
    }
    setExpanded(!expanded)
  }

  return (
    <div className={compact ? 'rounded hover:bg-neutral-100/80' : 'cv-card p-3 space-y-2'}>
      <div className={`flex items-center gap-1.5 ${compact ? 'px-1.5 py-1' : ''}`}>
        {onToggle ? (
          <label className="flex items-center gap-2 flex-1 min-w-0 cursor-pointer">
            <input type="checkbox" checked={Boolean(checked)} onChange={e => onToggle(e.target.checked)} />
            <span className="text-xs truncate">{item.title}</span>
            <span className="text-[10px] text-neutral-400 shrink-0">({variants.length}版)</span>
          </label>
        ) : (
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <span className="cv-chip text-[11px] shrink-0">{SEC_LABEL[item.section] || item.section}</span>
            <span className="font-medium text-sm truncate">{item.title}</span>
            <span className="text-xs text-neutral-400 shrink-0">({variants.length} 个写法版本)</span>
          </div>
        )}
        <button
          className="text-[11px] text-neutral-500 hover:text-blue-600 px-1.5 py-0.5 cursor-pointer shrink-0"
          title="编辑条目与多版本"
          onClick={toggleExpand}
        >
          {expanded ? '收起' : compact ? '✎' : '编辑 / 版本'}
        </button>
      </div>

      {!compact && !expanded && variants[0]?.contentMd && (
        <div className="text-xs text-neutral-500 line-clamp-2 whitespace-pre-wrap pl-1">
          {variants[0].contentMd}
        </div>
      )}

      {expanded && (
        <div className={`${compact ? 'bg-white border rounded-lg p-2 mx-1 mb-1.5' : 'border-t pt-2.5'} space-y-2 text-xs`}>
          <div className="flex gap-1.5">
            <select
              aria-label="条目分类"
              className="cv-input text-xs px-1.5 py-1"
              value={editSec}
              onChange={e => setEditSec(e.target.value)}
            >
              {SECTIONS.map(s2 => (
                <option key={s2} value={s2}>{SEC_LABEL[s2]}</option>
              ))}
            </select>
            <input
              aria-label="条目标题"
              className="cv-input text-xs flex-1 min-w-0"
              value={editTitle}
              onChange={e => setEditTitle(e.target.value)}
            />
          </div>
          <div className="flex gap-1.5">
            <button
              className="cv-btn cv-btn-primary text-xs py-1"
              onClick={() => onSaveItem(editTitle.trim() || item.title, editSec)}
            >
              保存标题
            </button>
            <button className="cv-btn cv-btn-ghost text-xs py-1 text-red-500 ml-auto" onClick={onDeleteItem}>
              删除条目
            </button>
          </div>
          <div className="border-t pt-2 space-y-1.5">
            <div className="font-semibold text-[11px] text-neutral-500">写法版本</div>
            {variants.map(v => (
              <VariantInlineEditor
                key={v.id}
                variant={v}
                canDelete={variants.length > 1}
                onSave={(l, m) => onSaveVariant(v, l, m)}
                onDelete={() => onDeleteVariant(v.id)}
              />
            ))}
            <div className="border-t pt-2 space-y-1.5">
              <input
                className="cv-input w-full text-xs"
                placeholder="新版本名（如 前端版 / 后端版 / 精简版）"
                value={newVarLabel}
                onChange={e => setNewVarLabel(e.target.value)}
              />
              <textarea
                className="cv-input w-full text-xs h-16 font-mono"
                placeholder="该版本的 Markdown 内容…"
                value={newVarMd}
                onChange={e => setNewVarMd(e.target.value)}
              />
              <button
                className="cv-btn cv-btn-ghost text-xs py-1"
                onClick={async () => {
                  if (!newVarLabel.trim() || !newVarMd.trim()) return
                  await onAddVariant(newVarLabel.trim(), newVarMd.trim())
                  setNewVarLabel('')
                  setNewVarMd('')
                }}
              >
                + 添加版本
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
