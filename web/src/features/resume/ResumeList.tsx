// 我的简历：本地 + 云端混合列表、改名、复制、单份同步上云、分享与批量操作
import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../../core/auth'
import { isLocalId } from '../../core/localStore'
import { createRepo } from '../../core/repo'
import { syncSingleResumeToCloud } from '../../core/sync'

export default function ResumeList({
  onEdit,
  onRequireLogin,
  onSynced,
}: {
  onEdit: (resumeId: string) => void
  onRequireLogin?: (reason: string) => void
  onSynced?: () => void
}) {
  const { isAuthed } = useAuth()
  const repo = useMemo(() => createRepo(isAuthed), [isAuthed])

  const [list, setList] = useState<any[]>([])
  const [err, setErr] = useState('')
  const [sel, setSel] = useState<Set<string>>(new Set())
  const [syncingId, setSyncingId] = useState('')

  const tog = (id: string) => {
    const n = new Set(sel)
    n.has(id) ? n.delete(id) : n.add(id)
    setSel(n)
  }

  const load = () => repo.resumes().then(setList).catch(e => setErr(String(e?.message || e)))
  useEffect(() => { load() }, [repo])

  const rename = async (r: any) => {
    const t = prompt('简历标题', r.title)
    if (t === null) return
    await repo.updateResume(r.id, { title: t })
    load()
  }

  const copy = async (r: any) => {
    try {
      const src = await repo.resume(r.id)
      const n = await repo.createResume({
        templateId: r.templateId,
        title: (r.title || r.templateId) + ' 副本',
        masterId: r.masterId ?? undefined,
        targetPages: r.targetPages ?? null,
      })
      if (src.content_md || src.contentMd) {
        await repo.updateResume(n.id, { contentMd: src.content_md ?? src.contentMd })
      }
      if (src.selections?.length) {
        await repo.saveSelections(n.id, src.selections.map((x: any) => ({ itemId: x.itemId, variantId: x.variantId, ord: x.ord })))
      }
      load()
    } catch (e: any) {
      setErr('复制失败：' + String(e?.message || e))
    }
  }

  const del = async (r: any) => {
    if (!confirm(`删除「${r.title || r.templateId}」？`)) return
    await repo.deleteResume(r.id)
    load()
  }

  const shareResume = async (r: any) => {
    if (!isAuthed) {
      onRequireLogin?.('生成公开分享链接（/r/:id）需要将简历保存在云端，请先登录 Zalize 账号。')
      return
    }
    if (isLocalId(r.id)) {
      alert('这份简历还在本地草稿中，请先点击「同步到云端」再生成公开分享链接。')
      return
    }
    const src = await repo.resume(r.id)
    const map = Object.fromEntries((src.extras ?? []).map((e: any) => [e.fieldKey, e.valueMd]))
    map.share_on = '1'
    await repo.saveExtras(r.id, map)
    const link = location.origin + '/r/' + r.id
    await navigator.clipboard.writeText(link).catch(() => {})
    alert('已开启分享，链接已复制：' + link)
  }

  const syncOne = async (r: any) => {
    setSyncingId(r.id); setErr('')
    try {
      await syncSingleResumeToCloud(r.id)
      onSynced?.()
      load()
    } catch (e: any) {
      setErr('同步失败：' + String(e?.message || e))
    }
    setSyncingId('')
  }

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="flex items-center gap-3 mb-4 flex-wrap">
        <h2 className="text-lg font-semibold">我的简历（{list.length}）</h2>
        {!isAuthed && (
          <span className="text-xs cv-sub">免登录状态下简历自动保存在当前浏览器本地</span>
        )}
        {sel.size > 0 && (
          <div className="flex gap-2 text-xs flex-wrap">
            <button
              className="cv-btn cv-btn-ghost"
              onClick={async () => {
                for (const id of sel) {
                  const r = list.find(x => x.id === id)
                  if (r) await copy(r)
                }
                setSel(new Set())
              }}
            >
              批量复制({sel.size})
            </button>
            <button
              className="cv-btn cv-btn-ghost"
              onClick={async () => {
                if (!isAuthed) {
                  onRequireLogin?.('批量开启公开分享需先登录 Zalize 账号。')
                  return
                }
                let okCount = 0
                for (const id of sel) {
                  if (isLocalId(id)) continue
                  const src = await repo.resume(id)
                  const map = Object.fromEntries((src.extras ?? []).map((e: any) => [e.fieldKey, e.valueMd]))
                  map.share_on = '1'
                  await repo.saveExtras(id, map)
                  okCount++
                }
                alert(`已开启 ${okCount} 份云端简历分享`)
                setSel(new Set())
                load()
              }}
            >
              批量分享({sel.size})
            </button>
            <button
              className="cv-btn cv-btn-ghost text-red-500"
              onClick={async () => {
                if (!confirm(`删除选中的 ${sel.size} 份简历？`)) return
                for (const id of sel) await repo.deleteResume(id)
                setSel(new Set())
                load()
              }}
            >
              批量删除({sel.size})
            </button>
          </div>
        )}
      </div>

      {err && <div className="text-red-500 text-sm mb-2">{err}</div>}
      {!list.length && <div className="text-neutral-400 text-sm">还没有简历——去模板中心挑一套皮肤直接开写</div>}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {list.map(r => {
          const local = isLocalId(r.id) || r.storage === 'local'
          return (
            <div key={r.id} className="cv-card cv-card-hover p-4 relative">
              <input type="checkbox" aria-label="选择这份简历" className="absolute top-3 right-3" checked={sel.has(r.id)} onChange={() => tog(r.id)} />
              <div className="font-medium truncate pr-6 flex items-center gap-1.5">
                <span className="truncate">{r.title || r.templateId}</span>
                {local && <span className="cv-chip shrink-0">本地</span>}
              </div>
              <div className="text-xs text-neutral-400 mt-1">
                {r.templateId} · {new Date(r.updatedAt || r.updated_at || 0).toLocaleString()}
              </div>
              <div className="flex gap-1.5 mt-3 text-xs flex-wrap">
                <button className="cv-btn cv-btn-primary" onClick={() => onEdit(r.id)}>继续编辑</button>
                {isAuthed && local && (
                  <button
                    className="cv-btn cv-btn-ghost text-[var(--cv-brand)]"
                    disabled={syncingId === r.id}
                    onClick={() => syncOne(r)}
                  >
                    {syncingId === r.id ? '同步中…' : '同步到云端'}
                  </button>
                )}
                <button className="cv-btn cv-btn-ghost" onClick={() => rename(r)}>改名</button>
                <button className="cv-btn cv-btn-ghost" onClick={() => copy(r)}>复制</button>
                <button className="cv-btn cv-btn-ghost" onClick={() => shareResume(r)}>分享</button>
                <button className="cv-btn cv-btn-ghost text-red-500" onClick={() => del(r)}>删除</button>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
