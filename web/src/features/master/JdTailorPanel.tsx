// 按 JD 智能定制面板：单 JD 选取/一键成稿、批量海投、差距分析（SPA 无刷新跳转）
import { useState } from 'react'
import type { ItemVariant, MasterItem, SelItem } from '../../../../shared/types'
import RichMarkdown from '../../components/RichMarkdown'
import { api, ApiError, type JdBatchItemResult } from '../../core/api/client'
import { navigate } from '../../core/router'
import { Alert, Badge, Button, Tabs, Textarea } from '../../design-system'

function formatAiErr(e: unknown, prefix: string): string {
  if (e instanceof ApiError) {
    if (e.code === 'llm_not_configured') return '服务端尚未配置 AI 密钥（LLM_API_KEY），请联系管理员'
    if (e.code === 'quota' || e.code === 'quota_exceeded') return e.message || '云端简历额度已达上限'
  }
  const msg = e instanceof Error ? e.message : String(e)
  return `${prefix}：${msg.slice(0, 80)}`
}

export default function JdTailorPanel({
  masterId,
  items,
  variants,
  templateId,
  targetPages,
  onApplySelections,
  onFetchVariants,
  onClose,
}: {
  masterId: string
  items: MasterItem[]
  variants: Record<string, ItemVariant[]>
  templateId?: string
  targetPages?: number | null
  onApplySelections?: (next: SelItem[]) => void
  onFetchVariants: (itemId: string) => Promise<ItemVariant[]>
  onClose: () => void
}) {
  const [jd, setJd] = useState('')
  const [jdBusy, setJdBusy] = useState(false)
  const [jdMsg, setJdMsg] = useState('')
  const [gap, setGap] = useState('')
  const [mode, setMode] = useState<'single' | 'batch'>('single')
  const [batchOut, setBatchOut] = useState<JdBatchItemResult[] | null>(null)

  const applyJd = async () => {
    if (!jd.trim()) return
    setJdBusy(true)
    setJdMsg('')
    try {
      const { selections } = await api.jdSelect(masterId, jd, targetPages)
      if (!selections?.length) {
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
      setJdMsg(formatAiErr(e, '选取失败'))
    } finally {
      setJdBusy(false)
    }
  }

  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-canvas)] p-3 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <Tabs
          size="sm"
          ariaLabel="JD 定制模式"
          value={mode}
          onChange={setMode}
          options={[
            { value: 'single', label: '单 JD' },
            { value: 'batch', label: '批量海投' },
          ]}
        />
        {targetPages && <Badge tone="accent">目标 {targetPages} 页</Badge>}
      </div>

      <Textarea
        aria-label="目标岗位 JD"
        className="h-24 text-xs"
        placeholder={mode === 'batch' ? '每段 JD 之间用单独一行 --- 分隔（最多 5 个）' : '粘贴目标岗位 JD…'}
        value={jd}
        onChange={e => setJd(e.target.value)}
      />

      <div className="flex gap-1.5 items-center flex-wrap">
        {onApplySelections && (
          <Button variant="primary" size="sm" loading={jdBusy} disabled={!jd.trim()} onClick={() => void applyJd()}>
            AI 推荐替换
          </Button>
        )}
        {templateId && mode === 'single' && (
          <Button
            variant={onApplySelections ? 'accent' : 'primary'}
            size="sm"
            loading={!onApplySelections && jdBusy}
            disabled={jdBusy || !jd.trim()}
            onClick={async () => {
              if (!jd.trim()) return
              setJdBusy(true)
              setJdMsg('')
              try {
                const r = await api.jdGenerate(masterId, jd, templateId, targetPages)
                navigate({ page: 'editor', resumeId: r.id })
              } catch (e: unknown) {
                setJdMsg(formatAiErr(e, '成稿失败'))
              } finally {
                setJdBusy(false)
              }
            }}
          >
            一键成稿
          </Button>
        )}
        {templateId && mode === 'batch' && (
          <Button
            variant="accent"
            size="sm"
            disabled={jdBusy || !jd.trim()}
            onClick={async () => {
              const jds = jd
                .split(/\n\s*---\s*\n/)
                .map(x => x.trim())
                .filter(Boolean)
              if (!jds.length) return
              setJdBusy(true)
              setJdMsg('')
              setBatchOut(null)
              try {
                setBatchOut((await api.jdBatch(masterId, templateId, jds, targetPages)).results)
              } catch (e: unknown) {
                setJdMsg(formatAiErr(e, '批量失败'))
              } finally {
                setJdBusy(false)
              }
            }}
          >
            批量生成
          </Button>
        )}
        <Button
          variant="secondary"
          size="sm"
          disabled={jdBusy || !jd.trim()}
          onClick={async () => {
            if (!jd.trim()) return
            setJdBusy(true)
            setGap('')
            setJdMsg('')
            try {
              setGap((await api.jdGap(masterId, jd)).report)
            } catch (e: unknown) {
              setJdMsg(formatAiErr(e, '分析失败'))
            } finally {
              setJdBusy(false)
            }
          }}
        >
          差距分析
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            setGap('')
            onClose()
          }}
        >
          收起
        </Button>
      </div>

      {jdMsg && <Alert tone="danger">{jdMsg}</Alert>}

      {gap && (
        <div className="rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-card)] p-2.5 max-h-60 overflow-auto">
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
    </div>
  )
}
