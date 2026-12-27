// 人生经历修改时间线视图：按月分组、正/倒序切换、按操作来源筛选（手动 / 网页 Agent / 本地 Agent）、展开改前/改后快照与一键定位
import { useMemo, useState } from 'react'
import type { MasterActivityActor, MasterActivityItem } from '../../../../shared/types'
import { useI18n } from '../../core/i18n'
import { navigate } from '../../core/router'
import { Badge, Button, EmptyState, Skeleton, Tabs } from '../../design-system'

const ACTOR_META: Readonly<
  Record<MasterActivityActor, { label: string; tone: 'neutral' | 'accent' | 'component'; icon: 'user' | 'sparkles' | 'wand' }>
> = {
  user: { label: '手动编辑', tone: 'neutral', icon: 'user' },
  web_agent: { label: '网页 Agent', tone: 'accent', icon: 'sparkles' },
  mcp_agent: { label: '本地 Agent', tone: 'component', icon: 'wand' },
}

const ACTION_LABEL: Readonly<Record<string, string>> = {
  create_master: '新建母库',
  clone_master: '复制整库',
  update_settings: '修改设置',
  add_item: '新增经历',
  update_item: '更新经历',
  delete_item: '删除经历',
  add_variant: '新增分支',
  update_variant: '修改表述',
  delete_variant: '删除分支',
  derive_variant: 'AI 派生分支',
  notes_ingest: '口语 AI 入库',
  import_file: '文件导入',
  generate_resume: '派生岗位简历',
  save_from_resume: '成品回存母库',
}

function monthKey(ts: number): string {
  const d = new Date(ts || Date.now())
  return `${d.getFullYear()} 年 ${String(d.getMonth() + 1).padStart(2, '0')} 月`
}

function formatTime(ts: number): string {
  const d = new Date(ts || Date.now())
  return `${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(
    d.getHours(),
  ).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

export default function MasterTimelinePane({
  activities,
  loading,
  order,
  actorFilter,
  onOrderChange,
  onActorFilterChange,
  onRefresh,
  onJumpItem,
}: {
  activities: MasterActivityItem[]
  loading: boolean
  order: 'desc' | 'asc'
  actorFilter: MasterActivityActor | 'all'
  onOrderChange: (next: 'desc' | 'asc') => void
  onActorFilterChange: (next: MasterActivityActor | 'all') => void
  onRefresh: () => void
  onJumpItem?: (itemId: string) => void
}) {
  const { locale } = useI18n()
  const isEn = locale !== 'zh' && locale !== 'zh-TW'
  const [expandedId, setExpandedId] = useState<string | number | null>(null)

  const grouped = useMemo(() => {
    const map = new Map<string, MasterActivityItem[]>()
    for (const a of activities) {
      const k = monthKey(a.createdAt)
      const list = map.get(k) ?? []
      list.push(a)
      map.set(k, list)
    }
    return [...map.entries()]
  }, [activities])

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3 border-b border-[var(--border-default)]">
        <div className="flex items-center gap-2 flex-wrap">
          <Tabs
            size="sm"
            ariaLabel={isEn ? 'Filter history by source' : '按操作来源筛选修改历史'}
            value={actorFilter}
            onChange={onActorFilterChange}
            options={[
              { value: 'all', label: isEn ? 'All Sources' : '全部来源' },
              { value: 'user', label: isEn ? 'Manual' : '手动编辑' },
              { value: 'web_agent', label: isEn ? 'Web Agent' : '网页 Agent' },
              { value: 'mcp_agent', label: isEn ? 'Local Agent' : '本地 Agent' },
            ]}
          />
          <Tabs
            size="sm"
            ariaLabel={isEn ? 'Timeline order' : '时间线排序方式'}
            value={order}
            onChange={onOrderChange}
            options={[
              { value: 'desc', label: isEn ? 'Newest First' : '最新优先' },
              { value: 'asc', label: isEn ? 'Chronological' : '从头回顾' },
            ]}
          />
        </div>

        <Button variant="secondary" size="sm" icon="refresh" onClick={onRefresh}>
          {isEn ? 'Refresh' : '刷新历史'}
        </Button>
      </div>

      {loading ? (
        <div className="space-y-2.5">
          <Skeleton className="h-14" />
          <Skeleton className="h-14" />
          <Skeleton className="h-14" />
        </div>
      ) : grouped.length === 0 ? (
        <EmptyState
          icon="history"
          title={isEn ? 'No timeline entries yet' : '暂无修改时间线记录'}
          description={
            isEn
              ? 'Every edit, spoken capture, branch derivation, or tailored resume you create is recorded here chronologically.'
              : '你在大简历母库中新增经历、口语入库、派生分支或生成定制简历时，这里会自动按时间顺序沉淀完整成长轨迹。'
          }
        />
      ) : (
        <div className="space-y-5">
          {grouped.map(([month, rows]) => (
            <div key={month} className="space-y-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-[var(--ink-primary)]">{month}</span>
                <span className="font-studio-mono text-[11px] text-[var(--ink-muted)]">{rows.length} 条记录</span>
                <span className="flex-1 h-px bg-[var(--border-default)]" />
              </div>

              <div className="relative pl-5 space-y-2 before:content-[''] before:absolute before:left-[7px] before:top-2 before:bottom-2 before:w-px before:bg-[var(--border-default)]">
                {rows.map(act => {
                  const meta = ACTOR_META[act.actor] ?? ACTOR_META.user
                  const hasDetail = Boolean(act.detail && Object.keys(act.detail).length > 0)
                  const isOpen = expandedId === act.id
                  const beforeTxt = typeof act.detail?.before === 'string' ? act.detail.before : ''
                  const afterTxt = typeof act.detail?.after === 'string' ? act.detail.after : ''
                  const jdTxt = typeof act.detail?.jd === 'string' ? act.detail.jd : ''
                  return (
                    <div
                      key={String(act.id)}
                      className="relative rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] px-3.5 py-3 space-y-1.5"
                    >
                      <span
                        aria-hidden="true"
                        className="absolute -left-[17px] top-4 w-2.5 h-2.5 rounded-full border-2 border-[var(--surface-card)] bg-[var(--accent-fg)]"
                      />
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                          <Badge tone={meta.tone}>{meta.label}</Badge>
                          <Badge tone="neutral">{ACTION_LABEL[act.action] || act.action}</Badge>
                          <span className="text-[12.5px] font-medium text-[var(--ink-primary)] truncate">
                            {act.summary}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="font-studio-mono text-[11px] text-[var(--ink-muted)]">
                            {formatTime(act.createdAt)}
                          </span>
                          {act.targetItemId && onJumpItem && act.action !== 'delete_item' && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => onJumpItem(act.targetItemId!)}
                            >
                              查看经历
                            </Button>
                          )}
                          {act.targetResumeId && (
                            <Button
                              variant="accent"
                              size="sm"
                              onClick={() => navigate({ page: 'editor', resumeId: act.targetResumeId! })}
                            >
                              打开简历
                            </Button>
                          )}
                          {hasDetail && (
                            <Button
                              variant="ghost"
                              size="sm"
                              icon={isOpen ? 'chevron-up' : 'chevron-down'}
                              onClick={() => setExpandedId(cur => (cur === act.id ? null : act.id))}
                            >
                              详情
                            </Button>
                          )}
                        </div>
                      </div>

                      {isOpen && act.detail && (
                        <div className="pt-2 mt-1 border-t border-[var(--border-default)] space-y-1.5 text-[11.5px]">
                          {jdTxt && (
                            <div className="rounded-[var(--radius-sm)] bg-[var(--surface-subtle)] p-2 text-[var(--ink-secondary)]">
                              <span className="font-semibold text-[var(--ink-primary)]">目标 JD 摘要：</span>
                              {jdTxt}
                            </div>
                          )}
                          {beforeTxt && (
                            <div className="rounded-[var(--radius-sm)] bg-[var(--status-danger-bg)]/60 p-2 font-studio-mono whitespace-pre-wrap text-[var(--status-danger-fg)]">
                              - 改前：{beforeTxt}
                            </div>
                          )}
                          {afterTxt && (
                            <div className="rounded-[var(--radius-sm)] bg-[var(--status-success-bg)]/60 p-2 font-studio-mono whitespace-pre-wrap text-[var(--status-success-fg)]">
                              + 改后：{afterTxt}
                            </div>
                          )}
                          {!beforeTxt && !afterTxt && !jdTxt && (
                            <pre className="rounded-[var(--radius-sm)] bg-[var(--surface-subtle)] p-2 font-studio-mono text-[11px] text-[var(--ink-secondary)] overflow-x-auto">
                              {JSON.stringify(act.detail, null, 2)}
                            </pre>
                          )}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
