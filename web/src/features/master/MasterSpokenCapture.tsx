// 口语 AI 补充条：随手输入/粘贴大白话（支持系统语音输入法）→ AI 拆解预览 → 保留原始母本 + 生成专业表达版一键入库
import { useEffect, useRef, useState } from 'react'
import type { ItemVariant, MasterItem, MasterSnapshotPayload, MasterSummary, SectionKey } from '../../../../shared/types'
import { useFeedback } from '../../components/Feedback'
import { api, ApiError } from '../../core/api/client'
import { isLocalId, localStore } from '../../core/localStore'
import { navigate } from '../../core/router'
import { Alert, Badge, Button, Icon, Input, Select, Switch, Textarea } from '../../design-system'
import { SEC_LABEL, SECTIONS } from './MasterItemCard'

interface DraftState {
  action: 'new_item' | 'append_branch'
  targetItemId?: string
  section: SectionKey
  title: string
  period: string
  unified: boolean
  originLabel: string
  originContentMd: string
  proLabel: string
  proContentMd: string
  summary: string
}

export default function MasterSpokenCapture({
  masterId,
  master,
  items,
  variants,
  autoFocus = false,
  onCommitted,
  onOpenManualAdd,
}: {
  masterId: string
  master: MasterSummary | null
  items: MasterItem[]
  variants: Record<string, ItemVariant[]>
  autoFocus?: boolean
  onCommitted: () => void
  onOpenManualAdd: () => void
}) {
  const { toast } = useFeedback()
  const inputRef = useRef<HTMLTextAreaElement>(null)

  const [notes, setNotes] = useState('')
  const [busy, setBusy] = useState(false)
  const [saving, setSaving] = useState(false)
  const [err, setErr] = useState('')
  const [keepOrigin, setKeepOrigin] = useState(true)
  const [draft, setDraft] = useState<DraftState | null>(null)

  useEffect(() => {
    if (autoFocus) inputRef.current?.focus()
  }, [autoFocus])

  const buildSnapshot = (): MasterSnapshotPayload => ({
    name: master?.name || '我的大简历',
    defaultTemplateId: master?.defaultTemplateId || 'plain',
    headerMd: master?.headerMd || '',
    defaultPaperOptsJson: master?.defaultPaperOptsJson || '{}',
    items: items.map(it => ({
      id: it.id,
      section: it.section,
      title: it.title,
      period: it.period || '',
      unified: Boolean(it.unified),
      sort: it.sort,
      variants: (variants[it.id] ?? []).map(v => ({
        id: v.id,
        label: v.label,
        kind: v.kind,
        contentMd: v.contentMd,
      })),
    })),
  })

  const handleAnalyze = async () => {
    const clean = notes.trim()
    if (clean.length < 4 || busy) return
    setBusy(true)
    setErr('')
    try {
      const local = !masterId || isLocalId(masterId)
      const res = await api.ingestMasterNotes({
        ...(local ? { snapshot: buildSnapshot() } : { masterId }),
        notes: clean,
        keepOriginNotes: keepOrigin,
        dryRun: true,
      })
      const d = res.draft
      setDraft({
        action: d.action,
        targetItemId: d.targetItemId,
        section: (SECTIONS.includes(d.section as SectionKey) ? d.section : 'other') as SectionKey,
        title: d.title,
        period: d.period,
        unified: d.unified,
        originLabel: d.originLabel,
        originContentMd: d.originContentMd,
        proLabel: d.proLabel,
        proContentMd: d.proContentMd,
        summary: d.summary,
      })
    } catch (e: unknown) {
      if (e instanceof ApiError && e.code === 'llm_not_configured') {
        setErr('服务端未配置默认模型，可在「账号设置」接入自己的模型（BYOK）后直接使用。')
      } else {
        setErr(e instanceof Error ? e.message : String(e))
      }
    } finally {
      setBusy(false)
    }
  }

  const handleCommit = async () => {
    if (!draft || !masterId || saving) return
    setSaving(true)
    setErr('')
    try {
      const local = isLocalId(masterId)
      if (!local) {
        await api.commitMasterNotes(masterId, {
          action: draft.action,
          ...(draft.action === 'append_branch' && draft.targetItemId ? { targetItemId: draft.targetItemId } : {}),
          section: draft.section,
          title: draft.title.trim() || '新增经历',
          period: draft.period.trim(),
          unified: draft.unified,
          keepOriginNotes: keepOrigin,
          originLabel: draft.originLabel.trim() || '原始口语母本',
          originContentMd: draft.originContentMd.trim(),
          proLabel: draft.proLabel.trim() || '专业表达版',
          proContentMd: draft.proContentMd.trim(),
          summary: draft.summary,
        })
        toast(
          draft.action === 'append_branch' ? '已将口语内容整理并追加为新分支' : `已整理入库「${draft.title}」`,
          'success',
        )
      } else if (draft.action === 'append_branch' && draft.targetItemId) {
        localStore.createVariant(
          draft.targetItemId,
          { label: draft.proLabel.trim() || '专业表达版', kind: 'branch', contentMd: draft.proContentMd.trim() },
          'web_agent',
          'notes_ingest',
        )
        toast('已将口语内容整理并追加为新分支', 'success')
      } else {
        const it = localStore.createItem(
          masterId,
          { section: draft.section, title: draft.title.trim() || '新增经历', period: draft.period.trim(), unified: draft.unified },
          'web_agent',
        )
        if (keepOrigin && draft.originContentMd.trim()) {
          localStore.createVariant(
            it.id,
            { label: draft.originLabel.trim() || '原始口语母本', kind: 'origin', contentMd: draft.originContentMd.trim() },
            'web_agent',
            'notes_ingest',
          )
        }
        localStore.createVariant(
          it.id,
          {
            label: draft.proLabel.trim() || '专业表达版',
            kind: keepOrigin ? 'branch' : 'origin',
            contentMd: draft.proContentMd.trim(),
          },
          'web_agent',
          'notes_ingest',
        )
        toast(`已整理入库「${draft.title}」`, 'success')
      }
      setNotes('')
      setDraft(null)
      onCommitted()
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : String(e))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] p-3 space-y-2.5">
      <div className="flex flex-col sm:flex-row sm:items-start gap-2">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 mb-1.5">
            <Icon name="sparkles" size={14} className="text-[var(--comp-fg)]" />
            <span className="text-[12px] font-semibold text-[var(--ink-primary)]">口语 AI 补充新经历</span>
            <span className="text-[11px] text-[var(--ink-muted)] hidden md:inline">
              直接输入、粘贴大白话或用系统语音输入法口述，AI 自动拆解归类并生成专业 STAR 表达
            </span>
          </div>
          <textarea
            ref={inputRef}
            aria-label="口语补充经历"
            rows={2}
            placeholder="例如：去年暑假在字节做推荐系统召回优化，改了多路召回和缓存策略，接口延迟从 80ms 降到 35ms，日均请求 2000 万…"
            value={notes}
            onChange={e => setNotes(e.target.value)}
            onKeyDown={e => {
              if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && notes.trim().length >= 4) {
                e.preventDefault()
                void handleAnalyze()
              }
            }}
            className="w-full rounded-[var(--radius-md)] border border-[var(--border-control)] bg-[var(--surface-subtle)] focus:bg-[var(--surface-card)] focus:border-[var(--brand-ring)] px-3 py-2 text-[12.5px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] outline-none resize-none leading-relaxed"
          />
        </div>

        <div className="flex sm:flex-col items-center sm:items-stretch gap-1.5 shrink-0 sm:pt-6">
          <Button
            variant="primary"
            size="sm"
            icon="sparkles"
            loading={busy}
            disabled={notes.trim().length < 4}
            onClick={() => void handleAnalyze()}
          >
            AI 整理入库
          </Button>
          <Button variant="secondary" size="sm" icon="plus" onClick={onOpenManualAdd}>
            手动添加
          </Button>
        </div>
      </div>

      {err && (
        <Alert
          tone="danger"
          action={
            err.includes('BYOK') || err.includes('额度') || err.includes('体验已用完') ? (
              <Button variant="secondary" size="sm" icon="key" onClick={() => navigate({ page: 'account' }, { hash: 'security' })}>
                配置自接模型
              </Button>
            ) : undefined
          }
        >
          {err}
        </Alert>
      )}

      {draft && (
        <div className="rounded-[var(--radius-md)] border border-[var(--comp-fg)]/35 bg-[var(--comp-soft)]/35 p-3 space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 flex-wrap">
              <Badge tone="component">AI 拆解预览</Badge>
              <span className="text-[12px] font-medium text-[var(--ink-primary)]">{draft.summary}</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setDraft(prev => (prev ? { ...prev, action: 'new_item', targetItemId: undefined } : prev))}
                className={`h-6 px-2 rounded-[var(--radius-sm)] text-[11px] font-medium cursor-pointer ${
                  draft.action === 'new_item'
                    ? 'bg-[var(--action-primary-bg)] text-white'
                    : 'bg-[var(--surface-card)] text-[var(--ink-secondary)] border border-[var(--border-default)]'
                }`}
              >
                新建经历
              </button>
              {items.length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    setDraft(prev =>
                      prev
                        ? { ...prev, action: 'append_branch', targetItemId: prev.targetItemId || items[0]?.id }
                        : prev,
                    )
                  }
                  className={`h-6 px-2 rounded-[var(--radius-sm)] text-[11px] font-medium cursor-pointer ${
                    draft.action === 'append_branch'
                      ? 'bg-[var(--action-primary-bg)] text-white'
                      : 'bg-[var(--surface-card)] text-[var(--ink-secondary)] border border-[var(--border-default)]'
                  }`}
                >
                  追加为已有经历分支
                </button>
              )}
            </div>
          </div>

          {draft.action === 'append_branch' ? (
            <Select
              label="归入哪条已有经历"
              value={draft.targetItemId || ''}
              onChange={e => setDraft(prev => (prev ? { ...prev, targetItemId: e.target.value } : prev))}
            >
              {items.map(it => (
                <option key={it.id} value={it.id}>
                  [{SEC_LABEL[it.section] || it.section}] {it.title}
                </option>
              ))}
            </Select>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-[135px_1fr_140px] gap-2">
              <Select
                label="所属分区"
                value={draft.section}
                onChange={e => setDraft(prev => (prev ? { ...prev, section: e.target.value as SectionKey } : prev))}
              >
                {SECTIONS.map(s => (
                  <option key={s} value={s}>
                    {SEC_LABEL[s]}
                  </option>
                ))}
              </Select>
              <Input
                label="条目标题"
                value={draft.title}
                onChange={e => setDraft(prev => (prev ? { ...prev, title: e.target.value } : prev))}
              />
              <Input
                label="起止时间"
                placeholder="如 2024.06 - 2024.09"
                value={draft.period}
                onChange={e => setDraft(prev => (prev ? { ...prev, period: e.target.value } : prev))}
              />
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            <div className="space-y-1.5">
              <Input
                label="专业表达分支名"
                value={draft.proLabel}
                onChange={e => setDraft(prev => (prev ? { ...prev, proLabel: e.target.value } : prev))}
              />
              <Textarea
                label="AI 生成专业要点（可直接微调）"
                className="h-28 font-studio-mono text-xs"
                value={draft.proContentMd}
                onChange={e => setDraft(prev => (prev ? { ...prev, proContentMd: e.target.value } : prev))}
              />
            </div>

            {draft.action === 'new_item' && (
              <div className="space-y-2">
                <div className="flex items-center justify-between pt-1">
                  <Switch
                    checked={keepOrigin}
                    onCheckedChange={setKeepOrigin}
                    label="同时保留原始口语作为母本（推荐）"
                  />
                </div>
                {keepOrigin && (
                  <Textarea
                    label="原始口语母本（方便后续再派生不同岗位版本）"
                    className="h-28 font-studio-mono text-xs"
                    value={draft.originContentMd}
                    onChange={e => setDraft(prev => (prev ? { ...prev, originContentMd: e.target.value } : prev))}
                  />
                )}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between gap-2 flex-wrap pt-1 border-t border-[var(--border-default)]">
            {draft.action === 'new_item' ? (
              <Switch
                checked={draft.unified}
                onCheckedChange={v => setDraft(prev => (prev ? { ...prev, unified: v } : prev))}
                label="标记为「通用必带」（如教育背景/基础技能）"
              />
            ) : (
              <span />
            )}
            <div className="flex items-center gap-1.5">
              <Button variant="ghost" size="sm" onClick={() => setDraft(null)}>
                取消
              </Button>
              <Button variant="primary" size="sm" icon="check" loading={saving} onClick={() => void handleCommit()}>
                确认写入母库
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
