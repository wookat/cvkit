// 按 JD 智能定制面板：单 JD 选取/一键成稿、批量海投、差距分析
import { useState } from 'react'
import { api } from '../../core/api/client'
import type { ItemVariant, MasterItem, SelItem } from '../../../../shared/types'

function formatAiErr(e: any, prefix: string): string {
  if (e?.code === 'llm_not_configured') return '服务端尚未配置 AI 密钥（LLM_API_KEY），请联系管理员'
  if (e?.code === 'quota' || e?.code === 'quota_exceeded') return String(e.message || '云端简历额度已达上限')
  return `${prefix}：${String(e?.message || e).slice(0, 80)}`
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
  onApplySelections: (next: SelItem[]) => void
  onFetchVariants: (itemId: string) => Promise<ItemVariant[]>
  onClose: () => void
}) {
  const [jd, setJd] = useState('')
  const [jdBusy, setJdBusy] = useState(false)
  const [jdMsg, setJdMsg] = useState('')
  const [gap, setGap] = useState('')
  const [batchMode, setBatchMode] = useState(false)
  const [batchOut, setBatchOut] = useState<any[] | null>(null)

  const applyJd = async () => {
    if (!jd.trim()) return
    setJdBusy(true)
    setJdMsg('')
    try {
      const { selections } = await api.jdSelect(masterId, jd, targetPages)
      if (!selections?.length) {
        setJdMsg('AI 没选出条目，请补充 JD 或先充实大简历')
        setJdBusy(false)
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
      onApplySelections(next)
      onClose()
    } catch (e: any) {
      setJdMsg(formatAiErr(e, '选取失败'))
    }
    setJdBusy(false)
  }

  return (
    <div className="border rounded-lg p-2 bg-blue-50/50 space-y-2">
      <div className="flex gap-2 text-xs flex-wrap">
        <button className={batchMode ? 'text-neutral-400 cursor-pointer' : 'font-semibold cursor-pointer'} onClick={() => setBatchMode(false)}>
          单 JD
        </button>
        <button className={batchMode ? 'font-semibold cursor-pointer' : 'text-neutral-400 cursor-pointer'} onClick={() => setBatchMode(true)}>
          批量海投
        </button>
        {targetPages && <span className="ml-auto text-[11px] text-blue-700">目标 {targetPages} 页</span>}
      </div>
      <textarea
        className="cv-input w-full text-xs h-28"
        placeholder={batchMode ? '每段 JD 之间用单独一行 --- 分隔（最多5个）' : '粘贴目标岗位 JD…'}
        value={jd}
        onChange={e => setJd(e.target.value)}
      />
      <div className="flex gap-1.5 items-center flex-wrap">
        <button
          className="bg-blue-600 text-white text-xs rounded px-2.5 py-1 cursor-pointer disabled:opacity-50"
          disabled={jdBusy}
          onClick={applyJd}
        >
          {jdBusy ? '处理中…' : 'AI 推荐并替换已选'}
        </button>
        {templateId && !batchMode && (
          <button
            className="text-xs bg-green-600 text-white rounded px-2.5 py-1 cursor-pointer disabled:opacity-50"
            disabled={jdBusy}
            onClick={async () => {
              if (!jd.trim()) return
              setJdBusy(true)
              setJdMsg('')
              try {
                const r = await api.jdGenerate(masterId, jd, templateId, targetPages)
                location.href = `/?r=${r.id}`
              } catch (e: any) {
                setJdMsg(formatAiErr(e, '成稿失败'))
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
              setJdBusy(true)
              setJdMsg('')
              setBatchOut(null)
              try {
                setBatchOut((await api.jdBatch(masterId, templateId, jds, targetPages)).results)
              } catch (e: any) {
                setJdMsg(formatAiErr(e, '批量失败'))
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
            setJdBusy(true)
            setGap('')
            setJdMsg('')
            try {
              setGap((await api.jdGap(masterId, jd)).report)
            } catch (e: any) {
              setJdMsg(formatAiErr(e, '分析失败'))
            }
            setJdBusy(false)
          }}
        >
          差距分析
        </button>
        <button className="text-xs text-neutral-400 cursor-pointer" onClick={() => { setGap(''); onClose() }}>
          取消
        </button>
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
  )
}
