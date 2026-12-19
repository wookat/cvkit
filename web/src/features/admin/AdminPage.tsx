// Admin 后台：按 Tab 懒拉取数据 + 基于 Z Account Staff RBAC（viewer/operator 只读，admin/super_admin 可写 AI 额度）
import { useEffect, useState } from 'react'
import { api } from '../../core/api/client'
import { useAuth } from '../../core/auth'
import { useFeedback } from '../../components/Feedback'

export default function AdminPage() {
  const { me } = useAuth()
  const { toast } = useFeedback()
  const [tab, setTab] = useState<'stats' | 'users' | 'events'>('stats')
  const [stats, setStats] = useState<any>(null)
  const [users, setUsers] = useState<any[] | null>(null)
  const [events, setEvents] = useState<any[] | null>(null)
  const [denied, setDenied] = useState(false)

  useEffect(() => {
    api.adminStats().then(setStats).catch(() => setDenied(true))
  }, [])

  useEffect(() => {
    if (denied) return
    if (tab === 'users' && users === null) {
      api.adminUsers().then(setUsers).catch(() => setUsers([]))
    } else if (tab === 'events' && events === null) {
      api.adminEvents().then(setEvents).catch(() => setEvents([]))
    }
  }, [tab, denied, users, events])

  if (denied || !me?.canReadAdmin) {
    return <div className="p-8 text-neutral-400 text-sm">当前 Zalize 账号无后台访问权限（需具备 Z Account Staff RBAC 角色）。</div>
  }

  const canWrite = Boolean(me?.canWriteAdmin)

  const addCredits = async (u: any, delta: number) => {
    if (!canWrite) return
    await api.adminUpdateUser(u.userId, { aiCredits: Math.max(0, Number(u.aiCredits || 0) + delta) })
    setUsers(await api.adminUsers())
    toast(`已为 ${u.email || u.userId} 增加 ${delta} 次 AI 额度`, 'success')
  }

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-4">
      <div className="flex items-center gap-2 flex-wrap">
        {([['stats', '数据看板'], ['users', '活跃用户'], ['events', '告警事件']] as const).map(([k, l]) => (
          <button key={k} className={`cv-nav ${tab === k ? 'cv-nav-on' : ''}`} onClick={() => setTab(k)}>{l}</button>
        ))}
        {!canWrite && <span className="cv-chip">只读视图（viewer/operator）</span>}
        <a
          href="https://account.zalize.com/admin"
          target="_blank"
          rel="noreferrer"
          className="cv-btn cv-btn-ghost text-xs ml-auto"
        >
          前往 Z Account 控制台管理角色 / 会员 / 兑换码 ↗
        </a>
      </div>

      {tab === 'stats' && stats && (
        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-3 text-center">
          {[
            ['活跃用户', stats.users],
            ['云端简历', stats.resumes],
            ['大简历母库', stats.masters],
            ['投递记录', stats.progress],
            ['MCP 令牌', stats.mcpTokens],
            ['社区帖子', stats.posts],
            ['面经投稿', stats.mianjing],
          ].map(([l, v]) => (
            <div key={String(l)} className="cv-card p-3">
              <div className="text-xl font-bold">{v}</div>
              <div className="text-xs text-neutral-400">{l}</div>
            </div>
          ))}
        </div>
      )}

      {tab === 'users' && (
        <div className="overflow-x-auto">
          <table className="w-full text-xs border bg-white">
            <thead>
              <tr className="bg-neutral-50">
                <th className="p-2 text-left">用户</th>
                <th className="p-2 text-left">Z Account ID</th>
                <th className="p-2">缓存等级</th>
                <th className="p-2">免费 AI 余额</th>
                {canWrite && <th className="p-2 text-left">操作</th>}
              </tr>
            </thead>
            <tbody>
              {(users ?? []).map(u => (
                <tr key={u.userId} className="border-t">
                  <td className="p-2">{u.email || u.name || '-'}</td>
                  <td className="p-2 font-mono text-[11px] cv-sub">{u.userId}</td>
                  <td className="p-2 text-center">{u.cachedTier}</td>
                  <td className="p-2 text-center">{u.aiCredits}</td>
                  {canWrite && (
                    <td className="p-1.5 space-x-1">
                      <button className="cv-btn cv-btn-ghost text-xs" onClick={() => addCredits(u, 50)}>+50 AI</button>
                    </td>
                  )}
                </tr>
              ))}
              {users === null && <tr><td colSpan={5} className="p-4 text-center text-neutral-400">加载中…</td></tr>}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'events' && (
        <div className="overflow-x-auto">
          <table className="w-full text-xs border bg-white">
            <thead>
              <tr className="bg-neutral-50">
                <th className="p-2 text-left">类型</th>
                <th className="p-2 text-left">详情</th>
                <th className="p-2">用户</th>
                <th className="p-2">时间</th>
              </tr>
            </thead>
            <tbody>
              {(events ?? []).map((e, i) => (
                <tr key={i} className="border-t">
                  <td className="p-2">{e.kind}</td>
                  <td className="p-2 max-w-xs truncate">{e.detail}</td>
                  <td className="p-2 text-center font-mono text-[11px]">{e.username}</td>
                  <td className="p-2 text-center">{new Date(e.created_at).toLocaleString()}</td>
                </tr>
              ))}
              {events === null && <tr><td colSpan={4} className="p-4 text-center text-neutral-400">加载中…</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
