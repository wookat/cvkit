// 按 JD 智能定制面板：支持自选 200 套官方旗舰模板、云端 & 访客/本地母库双模一键成稿、通用块优先、批量海投与差距分析
import { useEffect, useRef, useState } from 'react'
import { stripSensitiveHeaderForResume } from '../../../../shared/masterProfile'
import type { ItemVariant, MasterItem, MasterSnapshotPayload, MasterSummary, SelItem } from '../../../../shared/types'
import RichMarkdown from '../../components/RichMarkdown'
import { api, ApiError, type JdBatchItemResult } from '../../core/api/client'
import { useAuth } from '../../core/auth'
import { useI18n } from '../../core/i18n'
import { isLocalId, localStore } from '../../core/localStore'
import { navigate } from '../../core/router'
import { Alert, Badge, Button, Switch, Tabs, Textarea } from '../../design-system'
import { SORTED_CATALOG_ENTRIES, templateMeta } from '../resume/composer'
import TemplatePickerDialog from './TemplatePickerDialog'

function formatAiErr(e: unknown, prefix: string): { msg: string; code: string } {
  if (e instanceof ApiError) {
    if (e.code === 'llm_not_configured') {
      return { msg: '服务端尚未配置默认模型，可在「账号设置」接入自己的模型（BYOK）', code: e.code }
    }
    if (e.code === 'guest_quota_exceeded') {
      return { msg: e.message || '免登录免费体验次数已用完，登录账号立领 10 次免费 AI 额度，或自接模型继续使用', code: e.code }
    }
    if (e.code === 'quota' || e.code === 'quota_exceeded') {
      return { msg: e.message || '云端简历额度已达上限', code: e.code }
    }
    return { msg: `${prefix}：${e.message.slice(0, 100)}`, code: e.code }
  }
  const msg = e instanceof Error ? e.message : String(e)
  return { msg: `${prefix}：${msg.slice(0, 100)}`, code: '' }
}

export default function JdTailorPanel({
  masterId,
  master,
  items,
  variants,
  templateId: propTemplateId,
  allowTemplatePick = false,
  showClose = true,
  targetPages,
  onApplySelections,
  onFetchVariants,
  onGenerated,
  onClose,
}: {
  masterId: string
  master?: MasterSummary | null
  items: MasterItem[]
  variants: Record<string, ItemVariant[]>
  templateId?: string
  allowTemplatePick?: boolean
  showClose?: boolean
  targetPages?: number | null
  onApplySelections?: (next: SelItem[]) => void
  onFetchVariants: (itemId: string) => Promise<ItemVariant[]>
  onGenerated?: () => void
  onClose: () => void
}) {
  const { isAuthed, login } = useAuth()
  const { isZh } = useI18n()
  const gapRef = useRef<HTMLDivElement>(null)
  const initialTpl =
    propTemplateId && propTemplateId !== 'plain'
      ? propTemplateId
      : master?.defaultTemplateId && master.defaultTemplateId !== 'plain'
        ? master.defaultTemplateId
        : isZh
          ? 'fg_26_cn_tech_senior'
          : 'fg_01_ivy_classic'

  const [pickedTemplateId, setPickedTemplateId] = useState(initialTpl)
  const [tplPickerOpen, setTplPickerOpen] = useState(false)
  const [includeUnified, setIncludeUnified] = useState(true)
  const [jd, setJd] = useState('')
  const [busyAction, setBusyAction] = useState<'' | 'select' | 'generate' | 'gap' | 'batch'>('')
  const jdBusy = busyAction !== ''
  const [jdMsg, setJdMsg] = useState('')
  const [jdErrCode, setJdErrCode] = useState('')
  const [gap, setGap] = useState('')
  const [mode, setMode] = useState<'single' | 'batch'>('single')
  const [batchOut, setBatchOut] = useState<JdBatchItemResult[] | null>(null)

  useEffect(() => {
    setPickedTemplateId(initialTpl)
  }, [initialTpl])

  const isLocalMaster = !isAuthed || !masterId || isLocalId(masterId)
  const unifiedCount = items.filter(it => it.unified).length
  const effectiveTplId = allowTemplatePick ? pickedTemplateId : (propTemplateId || pickedTemplateId)
  const tplObj = templateMeta(effectiveTplId)
  const effectiveTplName = !isZh && tplObj?.nameEn ? tplObj.nameEn : tplObj?.name ?? effectiveTplId
  const totalTemplates = SORTED_CATALOG_ENTRIES.length

  const buildSnapshot = (includeHeader: boolean): MasterSnapshotPayload => ({
    name: master?.name || '我的大简历',
    defaultTemplateId: master?.defaultTemplateId || 'plain',
    headerMd: includeHeader ? stripSensitiveHeaderForResume(master?.headerMd || '') : '',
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

  const applyJd = async () => {
    if (!jd.trim()) return
    setBusyAction('select')
    setJdMsg('')
    setJdErrCode('')
    try {
      const res = await api.jdTailorMaster({
        mode: 'select',
        ...(isLocalMaster ? { snapshot: buildSnapshot(false) } : { masterId }),
        jd,
        targetPages,
        includeUnified,
      })
      const selections = res.selections ?? []
      if (!selections.length) {
        setJdMsg('AI 没选出条目，请补充 JD 或先充实大简历')
        return
      }
      const next: SelItem[] = []
      for (const p of selections) {
        const it = items.find(x => x.id === p.itemId)
        if (!it) continue
        let vs = variants[it.id]
        if (!vs) vs = await onFetchVariants(it.id)
        const v = (vs ?? []).find(x => x.id === p.variantId) ?? (vs ?? [])[0]
        next.push({
          itemId: it.id,
          variantId: v?.id ?? null,
          ord: next.length,
          contentMd: v?.contentMd ?? '',
          section: it.section,
          title: it.title,
        })
      }
      const reasons = selections
        .map(p => (p.reason ? `• ${items.find(x => x.id === p.itemId)?.title || ''}: ${p.reason}` : ''))
        .filter(Boolean)
      if (reasons.length) {
        setGap(`### AI 选品理由\n${reasons.join('\n')}`)
      }
      onApplySelections?.(next)
      if (!reasons.length) onClose()
    } catch (e: unknown) {
      const info = formatAiErr(e, '选取失败')
      setJdMsg(info.msg)
      setJdErrCode(info.code)
    } finally {
      setBusyAction('')
    }
  }

  const handleSingleGenerate = async () => {
    if (!jd.trim()) return
    setBusyAction('generate')
    setJdMsg('')
    setJdErrCode('')
    try {
      const res = await api.jdTailorMaster({
        mode: 'generate',
        ...(isLocalMaster ? { snapshot: buildSnapshot(true) } : { masterId }),
        jd,
        templateId: effectiveTplId,
        targetPages,
        includeUnified,
      })
      if (res.mode === 'cloud' && res.resume?.id) {
        onGenerated?.()
        navigate({ page: 'editor', resumeId: res.resume.id })
        return
      }
      if (res.localResumeDraft) {
        const d = res.localResumeDraft
        const created = localStore.createResume({
          masterId: masterId || null,
          originKind: 'master_derived',
          templateId: d.templateId,
          title: d.title,
          targetJd: d.targetJd,
          contentMd: d.contentMd,
          targetPages: d.targetPages,
        })
        if (d.selections.length) localStore.saveSelections(created.id, d.selections)
        if (d.neutralPaperOpts && Object.keys(d.neutralPaperOpts).length > 0) {
          localStore.saveExtras(created.id, { paper_opts: JSON.stringify(d.neutralPaperOpts) })
        }
        onGenerated?.()
        navigate({ page: 'editor', resumeId: created.id })
      }
    } catch (e: unknown) {
      const info = formatAiErr(e, '成稿失败')
      setJdMsg(info.msg)
      setJdErrCode(info.code)
    } finally {
      setBusyAction('')
    }
  }

  return (
    <div className="rounded-[var(--radius-xl)] border border-[var(--border-default)] bg-[var(--surface-sky)] p-3.5 space-y-3">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        {!isLocalMaster ? (
          <Tabs
            size="sm"
            ariaLabel={isZh ? 'JD 定制模式' : 'JD tailoring mode'}
            value={mode}
            onChange={setMode}
            options={[
              { value: 'single', label: isZh ? '单 JD 派生' : 'Single JD' },
              { value: 'batch', label: isZh ? '批量海投' : 'Batch JDs' },
            ]}
          />
        ) : (
          <span className="text-[12px] font-semibold text-[var(--ink-primary)]">
            {isZh ? '单 JD 派生' : 'Tailor to Job Description'}
          </span>
        )}
        <div className="flex items-center gap-1.5">
          {targetPages && <Badge tone="accent">{isZh ? `目标 ${targetPages} 页` : `Target ${targetPages}P`}</Badge>}
          {isLocalMaster && <Badge tone="neutral">{isZh ? '本地直出' : 'Local Mode'}</Badge>}
        </div>
      </div>

      {allowTemplatePick && (
        <div className="flex items-center justify-between gap-2 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-card)] px-2.5 py-2">
          <div className="min-w-0">
            <div className="text-[11px] text-[var(--ink-muted)]">
              {isZh ? `目标简历模板（${totalTemplates} 套官方旗舰任选）` : `Target Template (${totalTemplates} official layouts)`}
            </div>
            <div className="text-[12.5px] font-semibold text-[var(--ink-primary)] truncate">{effectiveTplName}</div>
          </div>
          <Button variant="secondary" size="sm" icon="layout-grid" onClick={() => setTplPickerOpen(true)}>
            {isZh ? '更换模板' : 'Change Template'}
          </Button>
        </div>
      )}

      {unifiedCount > 0 && (
        <Switch
          checked={includeUnified}
          onCheckedChange={setIncludeUnified}
          label={
            isZh
              ? `优先带入已标记「通用必带」的 ${unifiedCount} 条基础经历`
              : `Prioritize ${unifiedCount} core experience(s)`
          }
        />
      )}

      <Textarea
        aria-label={isZh ? '目标岗位 JD' : 'Target Job Description'}
        className="h-28 text-xs"
        placeholder={
          mode === 'batch'
            ? isZh
              ? '每段 JD 之间用单独一行 --- 分隔（最多 5 个）'
              : 'Separate up to 5 JDs with a line containing ---'
            : isZh
              ? '粘贴目标岗位 JD（职位描述、任职要求与加分项）…'
              : 'Paste the target job description (responsibilities, requirements, preferred skills)…'
        }
        value={jd}
        onChange={e => setJd(e.target.value)}
      />

      <div className="flex gap-1.5 items-center flex-wrap">
        {onApplySelections && (
          <Button
            variant="primary"
            size="sm"
            loading={busyAction === 'select'}
            disabled={jdBusy || !jd.trim()}
            onClick={() => void applyJd()}
          >
            {isZh ? 'AI 推荐替换' : 'AI Recommend'}
          </Button>
        )}
        {effectiveTplId && mode === 'single' && (
          <Button
            variant={onApplySelections ? 'accent' : 'primary'}
            size="sm"
            icon="wand"
            loading={busyAction === 'generate'}
            disabled={jdBusy || !jd.trim()}
            onClick={() => void handleSingleGenerate()}
          >
            {isZh ? '一键派生简历' : 'Generate Tailored Resume'}
          </Button>
        )}
        {effectiveTplId && mode === 'batch' && !isLocalMaster && (
          <Button
            variant="accent"
            size="sm"
            loading={busyAction === 'batch'}
            disabled={jdBusy || !jd.trim()}
            onClick={async () => {
              const jds = jd
                .split(/\n\s*---\s*\n/)
                .map(x => x.trim())
                .filter(Boolean)
              if (!jds.length) return
              setBusyAction('batch')
              setJdMsg('')
              setJdErrCode('')
              setBatchOut(null)
              try {
                setBatchOut((await api.jdBatch(masterId, effectiveTplId, jds, targetPages)).results)
                onGenerated?.()
              } catch (e: unknown) {
                const info = formatAiErr(e, isZh ? '批量失败' : 'Batch failed')
                setJdMsg(info.msg)
                setJdErrCode(info.code)
              } finally {
                setBusyAction('')
              }
            }}
          >
            {isZh ? '批量生成' : 'Batch Generate'}
          </Button>
        )}
        <Button
          variant="secondary"
          size="sm"
          loading={busyAction === 'gap'}
          disabled={jdBusy || !jd.trim()}
          onClick={async () => {
            if (!jd.trim()) return
            setBusyAction('gap')
            setGap('')
            setJdMsg('')
            setJdErrCode('')
            try {
              const res = await api.jdTailorMaster({
                mode: 'gap',
                ...(isLocalMaster ? { snapshot: buildSnapshot(false) } : { masterId }),
                jd,
              })
              setGap(res.report || '')
              requestAnimationFrame(() => gapRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }))
            } catch (e: unknown) {
              const info = formatAiErr(e, isZh ? '分析失败' : 'Analysis failed')
              setJdMsg(info.msg)
              setJdErrCode(info.code)
            } finally {
              setBusyAction('')
            }
          }}
        >
          {busyAction === 'gap' ? (isZh ? '分析中…' : 'Analyzing…') : isZh ? '差距分析' : 'Gap Analysis'}
        </Button>
        {showClose && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setGap('')
              onClose()
            }}
          >
            {isZh ? '收起' : 'Hide'}
          </Button>
        )}
      </div>

      {jdMsg && (
        <Alert
          tone="danger"
          action={
            jdErrCode === 'guest_quota_exceeded' && !isAuthed ? (
              <div className="flex items-center gap-1.5 flex-wrap">
                <Button variant="primary" size="sm" onClick={() => login()}>
                  登录领 10 次免费额度
                </Button>
                <Button variant="secondary" size="sm" icon="key" onClick={() => navigate({ page: 'account' }, { hash: 'security' })}>
                  自接模型
                </Button>
              </div>
            ) : jdErrCode === 'llm_not_configured' || jdMsg.includes('BYOK') || jdMsg.includes('额度') ? (
              <Button variant="secondary" size="sm" icon="key" onClick={() => navigate({ page: 'account' }, { hash: 'security' })}>
                配置自接模型
              </Button>
            ) : undefined
          }
        >
          {jdMsg}
        </Alert>
      )}

      {gap && (
        <div
          ref={gapRef}
          className="rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-card)] p-2.5 max-h-60 overflow-auto"
        >
          <RichMarkdown text={gap} compact />
        </div>
      )}

      {batchOut && (
        <div className="text-xs space-y-1.5 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-card)] p-2.5 max-h-40 overflow-auto">
          {batchOut.map((r, i) =>
            r.ok && r.id ? (
              <div key={r.id} className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => navigate({ page: 'editor', resumeId: r.id })}
                  className="text-[var(--accent-fg)] hover:underline truncate cursor-pointer text-left"
                >
                  {r.title}
                </button>
                <span className="text-[var(--ink-muted)] shrink-0">{r.count} 条</span>
              </div>
            ) : (
              <div key={i} className="text-[var(--status-danger-fg)]">
                {r.jd}… — {r.error}
              </div>
            ),
          )}
        </div>
      )}

      {allowTemplatePick && (
        <TemplatePickerDialog
          open={tplPickerOpen}
          onClose={() => setTplPickerOpen(false)}
          selectedTemplateId={pickedTemplateId}
          includePlain={false}
          title={isZh ? '选择派生简历的目标模板' : 'Choose Target Resume Template'}
          description={
            isZh
              ? `从 ${totalTemplates} 套官方旗舰简历皮肤中任选一套，AI 会自动把母库经历与该模板版式结合成稿。`
              : `Pick from ${totalTemplates} official flagship layouts; AI adapts your Master CV directly into that template structure.`
          }
          onSelect={setPickedTemplateId}
        />
      )}
    </div>
  )
}
