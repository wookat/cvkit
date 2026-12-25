// 从简历编辑器一键「回存到母库」弹窗：支持新建母库经历条目，或作为已有经历的新岗位表达分支沉淀
import { useEffect, useState } from 'react'
import type { MasterItem, MasterSummary, SectionKey } from '../../../../shared/types'
import { useFeedback } from '../../components/Feedback'
import { useRepo } from '../../core/useRepo'
import { Button, Dialog, Input, Select, Tabs, Textarea } from '../../design-system'
import { SEC_LABEL, SECTIONS } from './MasterItemCard'

export default function SaveToMasterDialog({
  open,
  onClose,
  masters,
  defaultMasterId,
  initialSection = 'project',
  initialTitle = '',
  initialContentMd = '',
  onSaved,
}: {
  open: boolean
  onClose: () => void
  masters: MasterSummary[]
  defaultMasterId?: string
  initialSection?: SectionKey
  initialTitle?: string
  initialContentMd?: string
  onSaved?: (info: { masterId: string; itemId: string; variantId: string }) => void
}) {
  const repo = useRepo()
  const { toast } = useFeedback()

  const [targetMasterId, setTargetMasterId] = useState(defaultMasterId || masters[0]?.id || '')
  const [mode, setMode] = useState<'new_item' | 'append_branch'>('new_item')
  const [existingItems, setExistingItems] = useState<MasterItem[]>([])
  const [targetItemId, setTargetItemId] = useState('')
  const [section, setSection] = useState<SectionKey>(initialSection)
  const [title, setTitle] = useState(initialTitle)
  const [period, setPeriod] = useState('')
  const [branchLabel, setBranchLabel] = useState('精选表达版')
  const [contentMd, setContentMd] = useState(initialContentMd)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) return
    const nextMid = defaultMasterId && masters.some(m => m.id === defaultMasterId) ? defaultMasterId : (masters[0]?.id ?? '')
    setTargetMasterId(nextMid)
    setSection(initialSection)
    setTitle(initialTitle)
    setContentMd(initialContentMd)
    setBranchLabel('精选表达版')
    setMode('new_item')
  }, [open, defaultMasterId, masters, initialSection, initialTitle, initialContentMd])

  useEffect(() => {
    if (!open || !targetMasterId) {
      setExistingItems([])
      return
    }
    let active = true
    repo
      .items(targetMasterId)
      .then(list => {
        if (!active) return
        setExistingItems(list)
        setTargetItemId(cur => (list.some(x => x.id === cur) ? cur : (list[0]?.id ?? '')))
      })
      .catch(() => {
        if (active) setExistingItems([])
      })
    return () => {
      active = false
    }
  }, [open, targetMasterId, repo])

  const handleSave = async () => {
    if (!targetMasterId || !contentMd.trim()) return
    setSaving(true)
    try {
      if (mode === 'append_branch' && targetItemId) {
        const v = await repo.createVariant(targetItemId, {
          label: branchLabel.trim() || '简历回存版',
          kind: 'branch',
          contentMd: contentMd.trim(),
        })
        toast('已沉淀为母库新表达分支', 'success')
        onSaved?.({ masterId: targetMasterId, itemId: targetItemId, variantId: v.id })
        onClose()
      } else {
        const cleanTitle = title.trim() || '简历精选经历'
        const it = await repo.createItem(targetMasterId, {
          section,
          title: cleanTitle,
          period: period.trim(),
        })
        const v = await repo.createVariant(it.id, {
          label: branchLabel.trim() || '原始母本',
          kind: 'origin',
          contentMd: contentMd.trim(),
        })
        toast(`已存入母库「${cleanTitle}」`, 'success')
        onSaved?.({ masterId: targetMasterId, itemId: it.id, variantId: v.id })
        onClose()
      }
    } catch (e: unknown) {
      toast(`存入母库失败：${e instanceof Error ? e.message : String(e)}`, 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="回存到经历复用母库"
      description="把打磨好的优质经历沉淀回个人大简历母库，以后投递其他岗位可直接复用或继续派生。"
      footer={
        <>
          <Button variant="ghost" size="sm" onClick={onClose}>
            取消
          </Button>
          <Button
            variant="primary"
            size="sm"
            icon="layers"
            loading={saving}
            disabled={
              !targetMasterId ||
              !contentMd.trim() ||
              (mode === 'new_item' ? !title.trim() : !targetItemId)
            }
            onClick={() => void handleSave()}
          >
            确认存入母库
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <Select
            label="目标母库"
            value={targetMasterId}
            onChange={e => setTargetMasterId(e.target.value)}
          >
            {masters.map(m => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </Select>

          <div className="space-y-1">
            <span className="block text-[12px] font-medium text-[var(--ink-secondary)]">写入方式</span>
            <Tabs
              size="sm"
              fullWidth
              ariaLabel="母库写入方式"
              value={mode}
              onChange={setMode}
              options={[
                { value: 'new_item', label: '新建经历' },
                { value: 'append_branch', label: '追加分支' },
              ]}
            />
          </div>
        </div>

        {mode === 'new_item' ? (
          <div className="grid grid-cols-1 sm:grid-cols-[130px_1fr_130px] gap-2">
            <Select
              label="所属分区"
              value={section}
              onChange={e => setSection(e.target.value as SectionKey)}
            >
              {SECTIONS.map(s => (
                <option key={s} value={s}>
                  {SEC_LABEL[s]}
                </option>
              ))}
            </Select>
            <Input
              label="经历标题"
              placeholder="如：字节跳动 · 前端架构"
              value={title}
              onChange={e => setTitle(e.target.value)}
            />
            <Input
              label="时间段（可选）"
              placeholder="2024.06 - 至今"
              value={period}
              onChange={e => setPeriod(e.target.value)}
            />
          </div>
        ) : (
          <Select
            label="追加到已有经历"
            value={targetItemId}
            onChange={e => setTargetItemId(e.target.value)}
          >
            {existingItems.length === 0 ? (
              <option value="">当前母库暂无经历，请切换「新建经历」</option>
            ) : (
              existingItems.map(it => (
                <option key={it.id} value={it.id}>
                  [{SEC_LABEL[it.section] || it.section}] {it.title}
                </option>
              ))
            )}
          </Select>
        )}

        <Input
          label="版本/分支名称"
          placeholder="如：架构师版 / 后端高并发版 / 原始母本"
          value={branchLabel}
          onChange={e => setBranchLabel(e.target.value)}
        />

        <Textarea
          label="沉淀内容（Markdown）"
          className="h-32 font-studio-mono text-xs"
          value={contentMd}
          onChange={e => setContentMd(e.target.value)}
        />
      </div>
    </Dialog>
  )
}
