// 口语 AI 补充条：随手输入/粘贴大白话（支持系统语音输入法）→ AI 拆解预览 → 保留原始母本 + 生成专业表达版一键入库
import { useEffect, useRef, useState } from 'react'
import type { ItemVariant, MasterItem, MasterSnapshotPayload, MasterSummary, SectionKey } from '../../../../shared/types'
import { useFeedback } from '../../components/Feedback'
import { api, ApiError } from '../../core/api/client'
import { useAuth } from '../../core/auth'
import { useI18n } from '../../core/i18n'
import { isLocalId, localStore } from '../../core/localStore'
import { navigate } from '../../core/router'
import { WORKSPACE_COPY } from '../../core/workspaceCopy'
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
  initialPrefill,
  onCommitted,
  onOpenManualAdd,
}: {
  masterId: string
  master: MasterSummary | null
  items: MasterItem[]
  variants: Record<string, ItemVariant[]>
  autoFocus?: boolean
  initialPrefill?: string
  onCommitted: () => void
  onOpenManualAdd: () => void
}) {
  const { isAuthed, login } = useAuth()
  const { locale } = useI18n()
  const wc = WORKSPACE_COPY[locale] ?? WORKSPACE_COPY.en
  const isEn = locale !== 'zh' && locale !== 'zh-TW'
  const { toast } = useFeedback()
  const inputRef = useRef<HTMLTextAreaElement>(null)

  const [notes, setNotes] = useState(initialPrefill || '')
  const [focused, setFocused] = useState(Boolean(autoFocus || initialPrefill))
  const [busy, setBusy] = useState(false)
  const [saving, setSaving] = useState(false)
  const [err, setErr] = useState('')
  const [errCode, setErrCode] = useState('')
  const [keepOrigin, setKeepOrigin] = useState(true)
  const [draft, setDraft] = useState<DraftState | null>(null)

  useEffect(() => {
    if (initialPrefill) {
      setNotes(initialPrefill)
      setFocused(true)
    }
  }, [initialPrefill])

  useEffect(() => {
    if (autoFocus || initialPrefill) inputRef.current?.focus()
  }, [autoFocus, initialPrefill])

  const buildSnapshot = (): MasterSnapshotPayload => ({
    name: master?.name || '我的大简历',
    defaultTemplateId: master?.defaultTemplateId || 'plain',
    headerMd: '',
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
    setErrCode('')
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
      if (e instanceof ApiError) {
        setErrCode(e.code)
        if (e.code === 'llm_not_configured') {
          setErr(
            isEn
              ? 'Default AI model is not configured on this server. Connect your own model (BYOK) in Account Settings.'
              : '服务端未配置默认模型，可在「账号设置」接入自己的模型（BYOK）后直接使用。',
          )
        } else if (e.code === 'guest_quota_exceeded') {
          setErr(
            e.message ||
              (isEn
                ? 'Free guest quota used up. Sign in for 10 free AI runs or connect your own model (BYOK).'
                : '免登录免费体验已用完，登录账号立领 10 次免费 AI 额度，或自接模型继续使用。'),
          )
        } else {
          setErr(e.message)
        }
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

  const expandedBox = focused || notes.trim().length > 0

  return (
    <div className="rounded-[var(--radius-xl)] border border-[var(--border-control)] bg-[var(--surface-card)] focus-within:border-[var(--brand-ring)] p-3 sm:px-4 sm:py-3 space-y-2.5 transition-colors">
      <div className="flex flex-col sm:flex-row sm:items-start gap-2.5">
        <div className="flex items-start gap-2.5 flex-1 min-w-0">
          <span className="w-8 h-8 rounded-full bg-[var(--accent-soft)] text-[var(--accent-fg)] flex items-center justify-center shrink-0 mt-0.5">
            <Icon name="sparkles" size={15} />
          </span>
          <div className="flex-1 min-w-0">
            <textarea
              ref={inputRef}
              aria-label={wc.master.capturePlaceholder}
              rows={expandedBox ? 3 : 2}
              maxLength={8000}
              placeholder={wc.master.capturePlaceholder}
              value={notes}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              onChange={e => setNotes(e.target.value)}
              onKeyDown={e => {
                if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && notes.trim().length >= 4) {
                  e.preventDefault()
                  void handleAnalyze()
                }
              }}
              className={`w-full bg-transparent px-1 py-1 text-[13px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] outline-none resize-none leading-relaxed ${
                expandedBox ? '' : 'overflow-hidden'
              }`}
            />
            {notes.trim().length > 0 && notes.trim().length < 4 && (
              <div className="text-[11px] text-[var(--ink-muted)] px-1">
                {isEn
                  ? `Type at least 4 characters to enable AI structuring (${notes.trim().length}/4)`
                  : `再输入 ${4 - notes.trim().length} 个字即可点击「AI 整理入库」`}
              </div>
            )}
            {notes.length > 5000 && (
              <div className="text-[11px] font-studio-mono text-[var(--ink-muted)] mt-0.5 text-right">
                {notes.length} / 8000
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
          <Button variant="ghost" size="sm" icon="plus" onClick={onOpenManualAdd}>
            {wc.master.manualAdd}
          </Button>
          <Button
            variant="accent"
            size="sm"
            icon="sparkles"
            loading={busy}
            disabled={notes.trim().length < 4}
            onClick={() => void handleAnalyze()}
          >
            {wc.master.aiStructure}
          </Button>
        </div>
      </div>

      {err && (
        <Alert
          tone="danger"
          action={
            errCode === 'guest_quota_exceeded' && !isAuthed ? (
              <div className="flex items-center gap-1.5 flex-wrap">
                <Button variant="primary" size="sm" onClick={() => login()}>
                  {isEn ? 'Sign in for 10 Free AI' : '登录领 10 次免费额度'}
                </Button>
                <Button variant="secondary" size="sm" icon="key" onClick={() => navigate({ page: 'account' }, { hash: 'security' })}>
                  {isEn ? 'BYOK' : '自接模型'}
                </Button>
              </div>
            ) : errCode === 'llm_not_configured' || err.includes('BYOK') || err.includes('额度') ? (
              <Button variant="secondary" size="sm" icon="key" onClick={() => navigate({ page: 'account' }, { hash: 'security' })}>
                {isEn ? 'Configure BYOK' : '配置自接模型'}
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
