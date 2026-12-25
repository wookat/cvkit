// Admin 后台：Z Account Staff RBAC + Figma Studio UI3 原语与零 any
import { useEffect, useState } from 'react'
import type { AdminEvent, AdminStats, AdminUser } from '../../../../shared/types'
import { useFeedback } from '../../components/Feedback'
import { api } from '../../core/api/client'
import { useAuth } from '../../core/auth'
import { Alert, Badge, Button, Card, Icon, PageHeader, PageShell, Skeleton, Tabs } from '../../design-system'

export default function AdminPage() {
  const { me } = useAuth()
  const { toast } = useFeedback()
  const [tab, setTab] = useState<'stats' | 'users' | 'events'>('stats')
  const [stats, setStats] = useState<AdminStats | null>(null)
  const [users, setUsers] = useState<AdminUser[] | null>(null)
  const [events, setEvents] = useState<AdminEvent[] | null>(null)
  const [denied, setDenied] = useState(false)

  useEffect(() => {
    api
      .adminStats()
      .then(setStats)
      .catch(() => setDenied(true))
  }, [])

  useEffect(() => {
    if (denied) return
    if (tab === 'users' && users === null) {
      api
        .adminUsers()
        .then(setUsers)
        .catch(() => setUsers([]))
    } else if (tab === 'events' && events === null) {
      api
        .adminEvents()
        .then(setEvents)
        .catch(() => setEvents([]))
    }
  }, [tab, denied, users, events])

  if (denied || !me?.canReadAdmin) {
    return (
      <div className="max-w-3xl mx-auto p-6">
        <Alert tone="warning" title="无管理后台访问权限">
          当前 Zalize 账号未配置 Z Account Staff RBAC 角色。
        </Alert>
      </div>
    )
  }

  const canWrite = Boolean(me.canWriteAdmin)

  const addCredits = async (u: AdminUser, delta: number) => {
    if (!canWrite) return
    try {
      await api.adminUpdateUser(u.userId, { aiCredits: Math.max(0, Number(u.aiCredits || 0) + delta) })
      setUsers(await api.adminUsers())
      toast(`已为 ${u.email || u.userId} 增加 ${delta} 次 AI 额度`, 'success')
    } catch (e: unknown) {
      toast(`调整额度失败：${e instanceof Error ? e.message : String(e)}`, 'error')
    }
  }

  return (
    <PageShell tier="workspace" className="space-y-5">
      <PageHeader
        title="管理后台"
        badge={!canWrite ? <Badge tone="neutral">只读视图</Badge> : undefined}
        actions={
          <>
            <Tabs
              size="sm"
              ariaLabel="后台模块"
              value={tab}
              onChange={setTab}
              options={[
                { value: 'stats', label: '数据看板' },
                { value: 'users', label: '活跃用户' },
                { value: 'events', label: '告警事件' },
              ]}
            />
            <a
              href="https://account.zalize.com/admin"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-[var(--radius-md)] border border-[var(--border-control)] bg-[var(--surface-subtle)] text-[12px] font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-hover)] hover:border-[var(--border-strong)]"
            >
              <span>Z Account 控制台</span>
              <Icon name="external-link" size={12} />
            </a>
          </>
        }
      />

      {tab === 'stats' &&
        (stats ? (
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
            {(
              [
                ['活跃用户', stats.users],
                ['云端简历', stats.resumes],
                ['大简历母库', stats.masters],
                ['投递记录', stats.progress],
                ['MCP 令牌', stats.mcpTokens],
                ['社区帖子', stats.posts],
                ['面经投稿', stats.mianjing],
              ] as const
            ).map(([label, val]) => (
              <Card key={label} padding="md" className="text-center">
                <div className="text-2xl font-bold text-[var(--ink-primary)]">{val}</div>
                <div className="text-xs text-[var(--ink-muted)] mt-1">{label}</div>
              </Card>
            ))}
          </div>
        ) : (
          <Skeleton className="h-24" />
        ))}

      {tab === 'users' && (
        <Card padding="none" className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--border-default)] bg-[var(--surface-subtle)] text-[var(--ink-secondary)]">
                  <th className="p-3 font-semibold">用户</th>
                  <th className="p-3 font-semibold">Z Account ID</th>
                  <th className="p-3 font-semibold">缓存等级</th>
                  <th className="p-3 font-semibold">免费 AI 余额</th>
                  {canWrite && <th className="p-3 font-semibold text-right">操作</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-default)]">
                {users === null ? (
                  <tr>
                    <td colSpan={5} className="p-4">
                      <Skeleton lines={3} />
                    </td>
                  </tr>
                ) : (
                  users.map(u => (
                    <tr key={u.userId}>
                      <td className="p-3 font-medium">{u.email || u.name || '—'}</td>
                      <td className="p-3 font-studio-mono text-[11px] text-[var(--ink-muted)]">{u.userId}</td>
                      <td className="p-3">
                        <Badge tone={u.cachedTier === 'free' ? 'neutral' : 'accent'}>{u.cachedTier}</Badge>
                      </td>
                      <td className="p-3">{u.aiCredits}</td>
                      {canWrite && (
                        <td className="p-2.5 text-right">
                          <Button variant="secondary" size="sm" onClick={() => void addCredits(u, 50)}>
                            +50 AI
                          </Button>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {tab === 'events' && (
        <Card padding="none" className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--border-default)] bg-[var(--surface-subtle)] text-[var(--ink-secondary)]">
                  <th className="p-3 font-semibold">类型</th>
                  <th className="p-3 font-semibold">详情</th>
                  <th className="p-3 font-semibold">用户</th>
                  <th className="p-3 font-semibold">时间</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-default)]">
                {events === null ? (
                  <tr>
                    <td colSpan={4} className="p-4">
                      <Skeleton lines={3} />
                    </td>
                  </tr>
                ) : (
                  events.map((e, i) => (
                    <tr key={`${e.createdAt}-${i}`}>
                      <td className="p-3">
                        <Badge tone="warning">{e.kind}</Badge>
                      </td>
                      <td className="p-3 max-w-md truncate font-studio-mono text-[11px]">{e.detail}</td>
                      <td className="p-3 font-studio-mono text-[11px] text-[var(--ink-muted)]">{e.username}</td>
                      <td className="p-3 text-[var(--ink-muted)] whitespace-nowrap">
                        {new Date(e.createdAt).toLocaleString()}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </PageShell>
  )
}
