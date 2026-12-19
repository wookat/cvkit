// 投递进度看板：免登录本地可用 + 登录后云端同步
import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../../core/auth'
import { isLocalId } from '../../core/localStore'
import { createRepo } from '../../core/repo'

const STAGES = ['已投递', '筛选中', '笔试', '一面', '二面', '三面', 'Offer', '流程终止']

export default function ProgressPage() {
  const { isAuthed } = useAuth()
  const repo = useMemo(() => createRepo(isAuthed), [isAuthed])

  const [list, setList] = useState<any[]>([])
  const [f, setF] = useState<any>({ name: '', post: '', workLocation: '', channel: '', status: '已投递', resumeId: '' })
  const [resumes, setResumes] = useState<any[]>([])

  const load = () => repo.progressList().then(setList).catch(() => {})
  useEffect(() => {
    load()
    repo.resumes().then(setResumes).catch(() => {})
  }, [repo])

  const rTitle = (id: string) => resumes.find(r => r.id === id)?.title

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="flex items-center gap-3 mb-4">
        <h2 className="text-lg font-semibold">投递进度（{list.length}）</h2>
        {!isAuthed && <span className="text-xs cv-sub">本地模式 · 登录后可同步到云端</span>}
      </div>
      <div className="flex gap-2 mb-4 text-xs flex-wrap">
        <input className="cv-input flex-1 min-w-[140px]" aria-label="公司" placeholder="公司" value={f.name} onChange={e => setF({ ...f, name: e.target.value })} />
        <input className="cv-input flex-1 min-w-[140px]" aria-label="岗位" placeholder="岗位" value={f.post} onChange={e => setF({ ...f, post: e.target.value })} />
        <input className="cv-input flex-1 min-w-[140px]" aria-label="工作地点" placeholder="工作地点" value={f.workLocation} onChange={e => setF({ ...f, workLocation: e.target.value })} />
        <input className="cv-input flex-1 min-w-[140px]" aria-label="渠道" placeholder="渠道" value={f.channel} onChange={e => setF({ ...f, channel: e.target.value })} />
        <select aria-label="绑定简历" className="cv-input flex-1 min-w-[140px]" value={f.resumeId || ''} onChange={e => setF({ ...f, resumeId: e.target.value })}>
          <option value="">绑定简历…</option>
          {resumes.map(r => <option key={r.id} value={r.id}>{r.title || r.templateId}</option>)}
        </select>
        <button
          className="cv-btn cv-btn-primary"
          onClick={async () => {
            if (!f.name.trim() && !f.post.trim()) return
            await repo.addProgress(f)
            setF({ name: '', post: '', workLocation: '', channel: '', status: '已投递', resumeId: '' })
            load()
          }}
        >
          + 投递
        </button>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {list.map(p => (
          <div key={p.id} className="cv-card p-3 text-sm">
            <div className="font-medium flex items-center gap-1.5">
              <span className="truncate">{p.name || '未填公司'}</span>
              {isLocalId(p.id) && <span className="cv-chip text-[10px]">本地</span>}
            </div>
            <div className="text-xs text-neutral-500">{p.post} · {p.workLocation}</div>
            <div className="text-[10px] text-neutral-400">{p.channel} · 更新 {new Date(p.update_time || Date.now()).toLocaleDateString()}</div>
            <select
              aria-label="投递状态"
              className="cv-input mt-2 text-xs w-full"
              value={p.status}
              onChange={async e => { await repo.updateProgress(p.id, { status: e.target.value }); load() }}
            >
              {STAGES.map(x => <option key={x}>{x}</option>)}
            </select>
            <select
              aria-label="绑定简历"
              className="cv-input mt-1 text-xs w-full"
              value={p.resumeId || ''}
              onChange={async e => { await repo.updateProgress(p.id, { resumeId: e.target.value || null }); load() }}
            >
              <option value="">未绑定简历</option>
              {resumes.map(r => <option key={r.id} value={r.id}>{r.title || r.templateId}</option>)}
            </select>
            {p.resumeId && (
              <a className="text-[10px] text-blue-500 block mt-1 truncate" href={`/?r=${p.resumeId}`}>
                打开绑定简历：{rTitle(p.resumeId) || String(p.resumeId).slice(0, 8)}
              </a>
            )}
            <button className="text-[10px] text-red-400 mt-1 block cursor-pointer" onClick={async () => { await repo.delProgress(p.id); load() }}>
              删除
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
