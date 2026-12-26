// Admin 后台：Z Account Staff RBAC + Figma Studio UI3 原语与零 any
import { useEffect, useState } from 'react'
import type {
  AdminCommunityPayload,
  AdminEvent,
  AdminStats,
  AdminUser,
  CommunityTemplateItem,
} from '../../../../shared/types'
import { useFeedback } from '../../components/Feedback'
import { api } from '../../core/api/client'
import { useAuth } from '../../core/auth'
import { Alert, Badge, Button, Card, DataTable, Icon, PageHeader, PageShell, SectionHeader, Skeleton, Tabs } from '../../design-system'

export default function AdminPage() {
  const { me, status } = useAuth()
  const { toast } = useFeedback()
  const [tab, setTab] = useState<'stats' | 'users' | 'templates' | 'community' | 'events'>('stats')
  const [stats, setStats] = useState<AdminStats | null>(null)
  const [users, setUsers] = useState<AdminUser[] | null>(null)
  const [tplSubs, setTplSubs] = useState<CommunityTemplateItem[] | null>(null)
  const [communityMod, setCommunityMod] = useState<AdminCommunityPayload | null>(null)
  const [expandedSubId, setExpandedSubId] = useState<string | null>(null)
  const [events, setEvents] = useState<AdminEvent[] | null>(null)
  const [denied, setDenied] = useState(false)

  useEffect(() => {
    if (status === 'loading') return
    if (!me?.canReadAdmin) return
    setDenied(false)
    api
      .adminStats()
      .then(setStats)
      .catch(() => setDenied(true))
  }, [status, me?.canReadAdmin])

  useEffect(() => {
    if (denied) return
    if (tab === 'users' && users === null) {
      api
        .adminUsers()
        .then(setUsers)
        .catch(() => setUsers([]))
    } else if (tab === 'templates' && tplSubs === null) {
      api
        .adminTemplateSubmissions()
        .then(setTplSubs)
        .catch(() => setTplSubs([]))
    } else if (tab === 'community' && communityMod === null) {
      api
        .adminCommunity()
        .then(setCommunityMod)
        .catch(() => setCommunityMod({ posts: [], mianjing: [], reports: [] }))
    } else if (tab === 'events' && events === null) {
      api
        .adminEvents()
        .then(setEvents)
        .catch(() => setEvents([]))
    }
  }, [tab, denied, users, tplSubs, communityMod, events])

  if (status === 'loading') {
    return (
      <PageShell>
        <div className="space-y-4">
          <Skeleton className="h-8 w-48" />
          <Skeleton lines={5} />
        </div>
      </PageShell>
    )
  }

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

  const giftMembership = async (u: AdminUser, tier: 'free' | 'pro' | 'max') => {
    if (!canWrite) return
    try {
      await api.adminUpdateUser(u.userId, { betaGiftTier: tier })
      setUsers(await api.adminUsers())
      toast(
        tier === 'free'
          ? `已取消 ${u.email || u.userId} 的测试赠送会员`
          : `已为 ${u.email || u.userId} 免费赠送测试期 ${tier.toUpperCase()} 会员`,
        'success',
      )
    } catch (e: unknown) {
      toast(`赠送失败：${e instanceof Error ? e.message : String(e)}`, 'error')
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
                { value: 'templates', label: '模板审核' },
                { value: 'community', label: '社区治理' },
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
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
            {(
              [
                ['活跃用户', stats.users],
                ['云端简历', stats.resumes],
                ['大简历母库', stats.masters],
                ['投递记录', stats.progress],
                ['MCP 令牌', stats.mcpTokens],
                ['社区帖子', stats.posts],
                ['面经投稿', stats.mianjing],
                ['待处理举报', stats.openReports ?? 0],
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
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <Badge tone={u.cachedTier === 'free' ? 'neutral' : 'accent'}>{u.cachedTier}</Badge>
                          {u.betaGiftTier && (
                            <Badge tone="success">公测赠 {u.betaGiftTier.toUpperCase()}</Badge>
                          )}
                        </div>
                      </td>
                      <td className="p-3">{u.aiCredits}</td>
                      {canWrite && (
                        <td className="p-2.5 text-right">
                          <div className="inline-flex items-center gap-1 flex-wrap justify-end">
                            <Button variant="secondary" size="sm" onClick={() => void giftMembership(u, 'pro')}>
                              赠 Pro
                            </Button>
                            <Button variant="accent" size="sm" onClick={() => void giftMembership(u, 'max')}>
                              赠 Max
                            </Button>
                            {u.betaGiftTier && (
                              <Button variant="ghost" size="sm" onClick={() => void giftMembership(u, 'free')}>
                                取消赠送
                              </Button>
                            )}
                            <Button variant="secondary" size="sm" onClick={() => void addCredits(u, 50)}>
                              +50 AI
                            </Button>
                          </div>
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

      {tab === 'templates' && (
        <div className="space-y-3">
          {tplSubs === null ? (
            <Skeleton className="h-32" />
          ) : tplSubs.length === 0 ? (
            <Card padding="lg" className="text-center text-xs text-[var(--ink-muted)]">
              暂无用户投稿的自定义模板。
            </Card>
          ) : (
            tplSubs.map(item => {
              const expanded = expandedSubId === item.id
              return (
                <Card key={item.id} padding="md" className="space-y-2.5 text-xs">
                  <div className="flex items-start justify-between gap-3 flex-wrap">
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-[13px] text-[var(--ink-primary)]">{item.name}</span>
                        <Badge
                          tone={
                            item.status === 'approved'
                              ? 'success'
                              : item.status === 'rejected'
                                ? 'danger'
                                : 'warning'
                          }
                        >
                          {item.status === 'approved' ? '已上架' : item.status === 'rejected' ? '已退回' : '待审核'}
                        </Badge>
                        <Badge tone="neutral">{item.category}</Badge>
                        <span className="font-studio-mono text-[11px] text-[var(--ink-muted)]">
                          基底 {item.baseTemplateId} · {item.paperSize.toUpperCase()} · 使用 {item.usesCount} 次
                        </span>
                      </div>
                      <div className="text-[var(--ink-secondary)]">
                        作者：{item.authorName} · {new Date(item.createdAt).toLocaleString()}
                        {item.description ? ` · ${item.description}` : ''}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setExpandedSubId(expanded ? null : item.id)}
                      >
                        {expanded ? '收起源码/CSS' : '查看源码与 CSS'}
                      </Button>
                      {canWrite && item.status !== 'approved' && (
                        <Button
                          variant="primary"
                          size="sm"
                          icon="check"
                          onClick={async () => {
                            try {
                              await api.adminReviewTemplate(item.id, { status: 'approved', reviewNote: '已通过审核上架模板库' })
                              setTplSubs(await api.adminTemplateSubmissions())
                              toast(`模板「${item.name}」已审核通过并上架模板广场`, 'success')
                            } catch (e: unknown) {
                              toast(`审核失败：${e instanceof Error ? e.message : String(e)}`, 'error')
                            }
                          }}
                        >
                          通过上架
                        </Button>
                      )}
                      {canWrite && item.status !== 'rejected' && (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={async () => {
                            try {
                              await api.adminReviewTemplate(item.id, { status: 'rejected', reviewNote: '请补充脱敏示例或优化版面样式后重新提交' })
                              setTplSubs(await api.adminTemplateSubmissions())
                              toast(`已退回模板「${item.name}」`)
                            } catch (e: unknown) {
                              toast(`操作失败：${e instanceof Error ? e.message : String(e)}`, 'error')
                            }
                          }}
                        >
                          退回
                        </Button>
                      )}
                    </div>
                  </div>

                  {expanded && (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 pt-2 border-t border-[var(--border-default)]">
                      <div className="space-y-1">
                        <div className="text-[11px] font-semibold text-[var(--ink-secondary)]">自定义 CSS</div>
                        <pre className="p-2.5 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-canvas)] font-studio-mono text-[11px] max-h-56 overflow-auto whitespace-pre-wrap">
                          {item.customCss || '（无自定义 CSS）'}
                        </pre>
                      </div>
                      <div className="space-y-1">
                        <div className="text-[11px] font-semibold text-[var(--ink-secondary)]">示例 CVMD 正文</div>
                        <pre className="p-2.5 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-canvas)] font-studio-mono text-[11px] max-h-56 overflow-auto whitespace-pre-wrap">
                          {item.sampleMd.slice(0, 2000)}
                        </pre>
                      </div>
                    </div>
                  )}
                </Card>
              )
            })
          )}
        </div>
      )}

      {tab === 'community' && (
        <div className="space-y-6">
          {communityMod === null ? (
            <Skeleton className="h-36" />
          ) : (
            <>
              <section className="space-y-2.5">
                <SectionHeader
                  title="内容举报队列"
                  badge={`待处理 ${communityMod.reports.filter(r => r.status === 'open').length}`}
                />
                <DataTable
                  empty={
                    communityMod.reports.length === 0 ? (
                      <Card padding="md" className="text-center text-xs text-[var(--ink-muted)]">
                        暂无社区举报记录。
                      </Card>
                    ) : undefined
                  }
                >
                  <thead>
                    <tr>
                      <th className="p-3">类型 / 目标 ID</th>
                      <th className="p-3">举报原因</th>
                      <th className="p-3">状态</th>
                      <th className="p-3">时间</th>
                      {canWrite && <th className="p-3 text-right">操作</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {communityMod.reports.map(r => (
                      <tr key={r.id}>
                        <td className="p-3 font-studio-mono text-[11px]">
                          <Badge tone="neutral">{r.targetType}</Badge> {r.targetId}
                        </td>
                        <td className="p-3 text-[var(--ink-primary)]">{r.reason}</td>
                        <td className="p-3">
                          <Badge
                            tone={r.status === 'open' ? 'warning' : r.status === 'resolved' ? 'success' : 'neutral'}
                          >
                            {r.status}
                          </Badge>
                        </td>
                        <td className="p-3 font-studio-mono text-[11px] text-[var(--ink-muted)]">
                          {new Date(r.createdAt).toLocaleString()}
                        </td>
                        {canWrite && (
                          <td className="p-2.5 text-right">
                            <div className="inline-flex items-center gap-1 flex-wrap justify-end">
                              {r.targetType === 'comment' && r.status === 'open' && (
                                <Button
                                  variant="danger"
                                  size="xs"
                                  onClick={async () => {
                                    try {
                                      await api.adminDeleteComment(r.targetId)
                                      await api.adminUpdateReport(r.id, { status: 'resolved' })
                                      setCommunityMod(await api.adminCommunity())
                                      toast('已删除被举报评论并完结举报', 'success')
                                    } catch (e: unknown) {
                                      toast(`删除评论失败：${e instanceof Error ? e.message : String(e)}`, 'error')
                                    }
                                  }}
                                >
                                  删除评论
                                </Button>
                              )}
                              {r.status !== 'resolved' && (
                                <Button
                                  variant="primary"
                                  size="xs"
                                  onClick={async () => {
                                    try {
                                      await api.adminUpdateReport(r.id, { status: 'resolved' })
                                      setCommunityMod(await api.adminCommunity())
                                      toast('已标记举报为已处理', 'success')
                                    } catch (e: unknown) {
                                      toast(`更新举报状态失败：${e instanceof Error ? e.message : String(e)}`, 'error')
                                    }
                                  }}
                                >
                                  已处理
                                </Button>
                              )}
                              {r.status !== 'dismissed' && (
                                <Button
                                  variant="ghost"
                                  size="xs"
                                  onClick={async () => {
                                    try {
                                      await api.adminUpdateReport(r.id, { status: 'dismissed' })
                                      setCommunityMod(await api.adminCommunity())
                                      toast('已忽略该举报')
                                    } catch (e: unknown) {
                                      toast(`更新举报状态失败：${e instanceof Error ? e.message : String(e)}`, 'error')
                                    }
                                  }}
                                >
                                  忽略
                                </Button>
                              )}
                            </div>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </DataTable>
              </section>

              <section className="space-y-2.5">
                <SectionHeader title="实战广场帖子管理" badge={communityMod.posts.length} />
                <DataTable>
                  <thead>
                    <tr>
                      <th className="p-3">标题 / 作者</th>
                      <th className="p-3">状态</th>
                      <th className="p-3">阅读</th>
                      {canWrite && <th className="p-3 text-right">治理操作</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {communityMod.posts.map(p => (
                      <tr key={p.id}>
                        <td className="p-3">
                          <div className="font-medium text-[var(--ink-primary)]">{p.title}</div>
                          <div className="text-[11px] text-[var(--ink-muted)]">
                            {p.author} · {p.postType} · {new Date(p.createdAt).toLocaleDateString()}
                          </div>
                        </td>
                        <td className="p-3">
                          <div className="flex items-center gap-1 flex-wrap">
                            {p.pinned && <Badge tone="warning">置顶</Badge>}
                            <Badge tone={p.deleted ? 'danger' : p.status === 'published' ? 'success' : 'neutral'}>
                              {p.deleted ? '已删除' : p.status}
                            </Badge>
                          </div>
                        </td>
                        <td className="p-3 font-studio-mono text-[11px]">{p.viewCount}</td>
                        {canWrite && (
                          <td className="p-2.5 text-right">
                            <div className="inline-flex items-center gap-1 flex-wrap justify-end">
                              <Button
                                variant="secondary"
                                size="xs"
                                onClick={async () => {
                                  try {
                                    await api.adminUpdatePost(p.id, { pinned: !p.pinned })
                                    setCommunityMod(await api.adminCommunity())
                                    toast(p.pinned ? '已取消置顶' : '已置顶帖子', 'success')
                                  } catch (e: unknown) {
                                    toast(`操作失败：${e instanceof Error ? e.message : String(e)}`, 'error')
                                  }
                                }}
                              >
                                {p.pinned ? '取消置顶' : '置顶'}
                              </Button>
                              <Button
                                variant="secondary"
                                size="xs"
                                onClick={async () => {
                                  try {
                                    const nextStatus = p.status === 'published' ? 'hidden' : 'published'
                                    await api.adminUpdatePost(p.id, { status: nextStatus })
                                    setCommunityMod(await api.adminCommunity())
                                    toast(nextStatus === 'hidden' ? '已隐藏帖子' : '已恢复公开', 'success')
                                  } catch (e: unknown) {
                                    toast(`操作失败：${e instanceof Error ? e.message : String(e)}`, 'error')
                                  }
                                }}
                              >
                                {p.status === 'published' ? '隐藏' : '公开'}
                              </Button>
                              <Button
                                variant={p.deleted ? 'secondary' : 'danger'}
                                size="xs"
                                onClick={async () => {
                                  try {
                                    await api.adminUpdatePost(p.id, { deleted: !p.deleted })
                                    setCommunityMod(await api.adminCommunity())
                                    toast(p.deleted ? '已恢复帖子' : '已软删除帖子', 'success')
                                  } catch (e: unknown) {
                                    toast(`操作失败：${e instanceof Error ? e.message : String(e)}`, 'error')
                                  }
                                }}
                              >
                                {p.deleted ? '恢复' : '删除'}
                              </Button>
                            </div>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </DataTable>
              </section>

              <section className="space-y-2.5">
                <SectionHeader title="面经反哺库管理" badge={communityMod.mianjing.length} />
                <DataTable
                  empty={
                    communityMod.mianjing.length === 0 ? (
                      <Card padding="md" className="text-center text-xs text-[var(--ink-muted)]">
                        暂无面经记录。
                      </Card>
                    ) : undefined
                  }
                >
                  <thead>
                    <tr>
                      <th className="p-3">标题 / 公司岗位</th>
                      <th className="p-3">状态</th>
                      {canWrite && <th className="p-3 text-right">治理操作</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {communityMod.mianjing.map(m => (
                      <tr key={m.id}>
                        <td className="p-3">
                          <div className="font-medium text-[var(--ink-primary)]">{m.title}</div>
                          <div className="text-[11px] text-[var(--ink-muted)]">
                            {m.companyName || '—'} · {m.roleName || m.track} · {new Date(m.createdAt).toLocaleDateString()}
                          </div>
                        </td>
                        <td className="p-3">
                          <Badge tone={m.deleted ? 'danger' : m.status === 'published' ? 'success' : 'neutral'}>
                            {m.deleted ? '已删除' : m.status}
                          </Badge>
                        </td>
                        {canWrite && (
                          <td className="p-2.5 text-right">
                            <div className="inline-flex items-center gap-1">
                              <Button
                                variant="secondary"
                                size="xs"
                                onClick={async () => {
                                  try {
                                    const nextStatus = m.status === 'published' ? 'hidden' : 'published'
                                    await api.adminUpdateMianjing(m.id, { status: nextStatus })
                                    setCommunityMod(await api.adminCommunity())
                                    toast(nextStatus === 'hidden' ? '已隐藏面经' : '已恢复公开', 'success')
                                  } catch (e: unknown) {
                                    toast(`操作失败：${e instanceof Error ? e.message : String(e)}`, 'error')
                                  }
                                }}
                              >
                                {m.status === 'published' ? '隐藏' : '公开'}
                              </Button>
                              <Button
                                variant={m.deleted ? 'secondary' : 'danger'}
                                size="xs"
                                onClick={async () => {
                                  try {
                                    await api.adminUpdateMianjing(m.id, { deleted: !m.deleted })
                                    setCommunityMod(await api.adminCommunity())
                                    toast(m.deleted ? '已恢复面经' : '已软删除面经', 'success')
                                  } catch (e: unknown) {
                                    toast(`操作失败：${e instanceof Error ? e.message : String(e)}`, 'error')
                                  }
                                }}
                              >
                                {m.deleted ? '恢复' : '删除'}
                              </Button>
                            </div>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </DataTable>
              </section>
            </>
          )}
        </div>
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
