// 我的简历：Figma File Browser 风格（扁平列表/柔和色块缩略双视图 + 实时搜索 + 行内快捷操作 + 批量管理）
import { useCallback, useEffect, useMemo, useState } from 'react'
import type { ProgressRecord, ResumeSummary } from '../../../../shared/types'
import { useFeedback } from '../../components/Feedback'
import QuickImportButton from '../../components/QuickImportButton'
import { useAuth } from '../../core/auth'
import { useI18n } from '../../core/i18n'
import { isLocalId } from '../../core/localStore'
import { navigate } from '../../core/router'
import { syncSingleResumeToCloud } from '../../core/sync'
import { useRepo } from '../../core/useRepo'
import {
  Alert,
  Badge,
  Button,
  DropdownMenu,
  EmptyState,
  Icon,
  Skeleton,
  Tabs,
} from '../../design-system'
import { coverImgSrc, templateMeta } from './composer'

async function copyTextSafe(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}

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
  const repo = useRepo()
  const { toast, confirm, prompt } = useFeedback()
  const { t } = useI18n()

  const [list, setList] = useState<ResumeSummary[]>([])
  const [progress, setProgress] = useState<ProgressRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [err, setErr] = useState('')
  const [q, setQ] = useState('')
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list')
  const [sel, setSel] = useState<Set<string>>(new Set())
  const [syncingId, setSyncingId] = useState('')

  const tog = (id: string) => {
    setSel(prev => {
      const n = new Set(prev)
      if (n.has(id)) n.delete(id)
      else n.add(id)
      return n
    })
  }

  const load = useCallback(() => {
    setLoading(true)
    Promise.all([repo.resumes(), repo.progressList().catch(() => [] as ProgressRecord[])])
      .then(([rs, ps]) => {
        setList(rs)
        setProgress(ps)
        setErr('')
      })
      .catch((e: unknown) => setErr(e instanceof Error ? e.message : String(e)))
      .finally(() => setLoading(false))
  }, [repo])

  useEffect(() => {
    load()
  }, [load])

  const progressCountByResume = useMemo(() => {
    const map = new Map<string, number>()
    for (const p of progress) {
      if (p.resumeId) map.set(p.resumeId, (map.get(p.resumeId) ?? 0) + 1)
    }
    return map
  }, [progress])

  const filtered = useMemo(() => {
    const kw = q.trim().toLowerCase()
    if (!kw) return list
    return list.filter(r => {
      const tpl = templateMeta(r.templateId)?.name ?? r.templateId
      return (r.title || '').toLowerCase().includes(kw) || tpl.toLowerCase().includes(kw)
    })
  }, [list, q])

  const pickAllowedExtras = (extras?: Array<{ fieldKey: string; valueMd: string }>): Record<string, string> => {
    const out: Record<string, string> = {}
    for (const ex of extras ?? []) {
      if (ex.fieldKey === 'photo' || ex.fieldKey === 'paper_opts' || ex.fieldKey === 'share_on') {
        out[ex.fieldKey] = ex.valueMd
      }
    }
    return out
  }

  const rename = async (r: ResumeSummary) => {
    const fallbackName = templateMeta(r.templateId)?.name ?? r.templateId
    const t = await prompt('重命名简历', r.title || fallbackName, '输入新的简历标题')
    if (t === null || !t.trim()) return
    try {
      await repo.updateResume(r.id, { title: t.trim() })
      toast('已重命名', 'success')
      load()
    } catch (e: unknown) {
      toast(`重命名失败：${e instanceof Error ? e.message : String(e)}`, 'error')
    }
  }

  const copy = async (r: ResumeSummary) => {
    try {
      const src = await repo.resume(r.id)
      const fallbackName = templateMeta(r.templateId)?.name ?? r.templateId
      const n = await repo.createResume({
        templateId: r.templateId,
        title: `${r.title || fallbackName} 副本`,
        masterId: r.masterId ?? undefined,
        targetPages: r.targetPages ?? null,
      })
      if (src.contentMd) await repo.updateResume(n.id, { contentMd: src.contentMd })
      if (src.selections?.length) {
        await repo.saveSelections(
          n.id,
          src.selections.map(x => ({ itemId: x.itemId, variantId: x.variantId, ord: x.ord })),
        )
      }
      const extraMap: Record<string, string> = {}
      for (const ex of src.extras ?? []) {
        if (ex.fieldKey === 'paper_opts' || ex.fieldKey === 'photo') extraMap[ex.fieldKey] = ex.valueMd
      }
      if (Object.keys(extraMap).length) await repo.saveExtras(n.id, extraMap)
      toast('已复制简历副本', 'success')
      load()
    } catch (e: unknown) {
      toast(`复制失败：${e instanceof Error ? e.message : String(e)}`, 'error')
    }
  }

  const del = async (r: ResumeSummary) => {
    const ok = await confirm(`确认删除简历「${r.title || r.templateId}」？删除后无法恢复。`, {
      title: '删除简历',
      danger: true,
    })
    if (!ok) return
    try {
      await repo.deleteResume(r.id)
      toast('已删除简历')
      load()
    } catch (e: unknown) {
      toast(`删除失败：${e instanceof Error ? e.message : String(e)}`, 'error')
    }
  }

  const setShareState = async (r: ResumeSummary, nextOn: boolean) => {
    if (!isAuthed) {
      onRequireLogin?.('生成公开分享链接（/r/:id）需要将简历保存在云端，请先登录 Zalize 账号。')
      return
    }
    if (isLocalId(r.id)) {
      toast('这份简历还在本地草稿中，请先点击「上云」再生成公开链接', 'error')
      return
    }
    try {
      const src = await repo.resume(r.id)
      const map = pickAllowedExtras(src.extras)
      map.share_on = nextOn ? '1' : '0'
      await repo.saveExtras(r.id, map)
      if (nextOn) {
        const link = `${location.origin}/r/${r.id}`
        const copied = await copyTextSafe(link)
        toast(copied ? '已开启公开分享，链接已复制到剪贴板' : `已开启公开分享：${link}`, copied ? 'success' : 'info')
      } else {
        toast('已关闭公开分享，外链将立即失效')
      }
      load()
    } catch (e: unknown) {
      toast(`更新分享状态失败：${e instanceof Error ? e.message : String(e)}`, 'error')
    }
  }

  const copyShareLink = async (r: ResumeSummary) => {
    const link = `${location.origin}/r/${r.id}`
    const ok = await copyTextSafe(link)
    if (ok) toast(`分享链接已复制：${link}`, 'success')
    else toast(`无法自动复制，请手动复制：${link}`, 'error')
  }

  const syncOne = async (r: ResumeSummary) => {
    setSyncingId(r.id)
    setErr('')
    try {
      await syncSingleResumeToCloud(r.id)
      onSynced?.()
      toast('已同步到云端', 'success')
      load()
    } catch (e: unknown) {
      toast(`同步失败：${e instanceof Error ? e.message : String(e)}`, 'error')
    } finally {
      setSyncingId('')
    }
  }

  const buildMenuItems = (r: ResumeSummary, shared: boolean) => [
    { id: 'rename', label: '重命名', icon: 'edit' as const, onSelect: () => void rename(r) },
    { id: 'copy', label: '复制副本', icon: 'copy' as const, onSelect: () => void copy(r) },
    ...(shared
      ? [
          {
            id: 'copy-link',
            label: '复制公开链接',
            icon: 'link' as const,
            onSelect: () => void copyShareLink(r),
          },
          {
            id: 'unshare',
            label: '关闭公开分享',
            icon: 'share' as const,
            onSelect: () => void setShareState(r, false),
          },
        ]
      : [
          {
            id: 'share',
            label: '开启公开分享',
            icon: 'share' as const,
            onSelect: () => void setShareState(r, true),
          },
        ]),
    {
      id: 'delete',
      label: '删除简历',
      icon: 'trash' as const,
      danger: true,
      dividerBefore: true,
      onSelect: () => void del(r),
    },
  ]

  return (
    <div className="max-w-[1260px] mx-auto px-4 sm:px-6 py-6 space-y-5">
      {/* Figma File Browser 顶栏 */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-[var(--border-default)]">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-[20px] sm:text-[22px] font-bold tracking-tight text-[var(--ink-primary)]">
              {t('resumes.title')}
            </h1>
            <Badge tone="neutral" size="md" className="font-studio-mono">
              {t('resumes.count', { count: filtered.length })}
            </Badge>
            {!isAuthed && <Badge tone="accent">{t('resumes.localBadge')}</Badge>}
          </div>
          {!isAuthed && (
            <p className="text-xs text-[var(--ink-secondary)]">
              {t('resumes.localDesc')}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="relative flex-1 sm:flex-none sm:w-56">
            <Icon
              name="search"
              size={13.5}
              className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--ink-muted)] pointer-events-none"
            />
            <input
              type="text"
              aria-label="搜索简历标题或模板"
              placeholder={t('resumes.searchPlaceholder')}
              value={q}
              onChange={e => setQ(e.target.value)}
              className="w-full h-8 pl-8 pr-3 rounded-[var(--radius-md)] border-[1.5px] border-transparent bg-[var(--surface-subtle)] hover:bg-[var(--surface-hover)] focus:bg-[var(--surface-card)] focus:border-[var(--brand-ring)] text-xs text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] transition-colors"
            />
          </div>

          <Tabs
            size="sm"
            ariaLabel="简历列表视图"
            value={viewMode}
            onChange={setViewMode}
            options={[
              { value: 'list', label: t('resumes.viewList'), icon: 'list' },
              { value: 'grid', label: t('resumes.viewGrid'), icon: 'layout-grid' },
            ]}
          />

          <QuickImportButton variant="secondary" size="md" onImported={onEdit} />

          <Button variant="primary" size="md" icon="plus" onClick={() => navigate({ page: 'templates' })}>
            {t('resumes.newBtn')}
          </Button>
        </div>
      </div>

      {/* 批量操作栏 */}
      {sel.size > 0 && (
        <div className="px-3.5 py-2 rounded-[var(--radius-lg)] bg-[var(--accent-soft)] flex items-center justify-between gap-2 flex-wrap">
          <span className="text-xs font-medium text-[var(--accent-fg)]">已选中 {sel.size} 份简历</span>
          <div className="flex items-center gap-1.5 flex-wrap">
            <Button
              variant="secondary"
              size="sm"
              icon="copy"
              onClick={async () => {
                for (const id of sel) {
                  const r = list.find(x => x.id === id)
                  if (r) await copy(r)
                }
                setSel(new Set())
              }}
            >
              批量复制
            </Button>
            <Button
              variant="secondary"
              size="sm"
              icon="share"
              onClick={async () => {
                if (!isAuthed) {
                  onRequireLogin?.('批量开启公开分享需先登录 Zalize 账号。')
                  return
                }
                let okCount = 0
                let failCount = 0
                for (const id of sel) {
                  if (isLocalId(id)) continue
                  try {
                    const src = await repo.resume(id)
                    const map = pickAllowedExtras(src.extras)
                    map.share_on = '1'
                    await repo.saveExtras(id, map)
                    okCount++
                  } catch {
                    failCount++
                  }
                }
                toast(
                  failCount ? `已开启 ${okCount} 份公开分享，${failCount} 份失败` : `已开启 ${okCount} 份公开分享`,
                  failCount ? 'error' : 'success',
                )
                setSel(new Set())
                load()
              }}
            >
              批量分享
            </Button>
            <Button
              variant="danger"
              size="sm"
              icon="trash"
              onClick={async () => {
                const ok = await confirm(`确认删除选中的 ${sel.size} 份简历？`, {
                  title: '批量删除',
                  danger: true,
                })
                if (!ok) return
                let okCount = 0
                for (const id of sel) {
                  try {
                    await repo.deleteResume(id)
                    okCount++
                  } catch {
                    // continue
                  }
                }
                setSel(new Set())
                toast(`已删除 ${okCount} 份简历`, okCount === sel.size ? 'info' : 'error')
                load()
              }}
            >
              删除 ({sel.size})
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setSel(new Set())}>
              取消
            </Button>
          </div>
        </div>
      )}

      {err && <Alert tone="danger">{err}</Alert>}

      {loading ? (
        <div className="space-y-2">
          <Skeleton className="h-12" />
          <Skeleton className="h-12" />
          <Skeleton className="h-12" />
        </div>
      ) : !list.length ? (
        <EmptyState
          icon="file-text"
          title={t('resumes.emptyTitle')}
          description={t('resumes.emptyDesc')}
          action={
            <Button variant="primary" size="md" iconRight="arrow-right" onClick={() => navigate({ page: 'templates' })}>
              {t('resumes.emptyAction')}
            </Button>
          }
        />
      ) : !filtered.length ? (
        <EmptyState
          icon="search"
          title={t('resumes.noMatchTitle')}
          description={t('resumes.noMatchDesc')}
          action={
            <Button variant="secondary" size="sm" onClick={() => setQ('')}>
              {t('resumes.clearSearch')}
            </Button>
          }
        />
      ) : viewMode === 'list' ? (
        /* Figma File Browser 扁平列表视图（零投影、紧凑行、hover 快捷动作） */
        <div className="border border-[var(--border-default)] rounded-[var(--radius-lg)] overflow-hidden bg-[var(--surface-card)]">
          <div className="hidden sm:grid grid-cols-12 px-4 py-2.5 bg-[var(--surface-subtle)] text-[11px] font-medium text-[var(--ink-muted)]">
            <div className="col-span-5">{t('resumes.colName')}</div>
            <div className="col-span-3">{t('resumes.colTemplate')}</div>
            <div className="col-span-2">{t('resumes.colStatus')}</div>
            <div className="col-span-2 text-right">{t('resumes.colAction')}</div>
          </div>

          {filtered.map(r => {
            const local = isLocalId(r.id) || r.storage === 'local'
            const shared = Boolean(r.shared) && !local
            const tpl = templateMeta(r.templateId)
            const tplDisplay = tpl?.name ?? `模板 ${r.templateId}`
            const boundJobs = progressCountByResume.get(r.id) ?? 0
            return (
              <div
                key={r.id}
                className="group grid grid-cols-1 sm:grid-cols-12 items-center gap-2 sm:gap-3 px-4 py-3 border-t border-[var(--border-default)] first:border-t-0 hover:bg-[var(--surface-subtle)] transition-colors"
              >
                <div className="sm:col-span-5 flex items-center gap-2.5 min-w-0">
                  <input
                    type="checkbox"
                    aria-label={`选择简历 ${r.title || tplDisplay}`}
                    className="accent-[var(--action-primary-bg)] shrink-0 cursor-pointer"
                    checked={sel.has(r.id)}
                    onChange={() => tog(r.id)}
                  />
                  <button
                    type="button"
                    onClick={() => onEdit(r.id)}
                    className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
                  >
                    <span className="w-7 h-7 rounded-[6px] bg-[var(--accent-soft)] text-[var(--accent-fg)] flex items-center justify-center shrink-0">
                      <Icon name="file-text" size={14} />
                    </span>
                    <span className="font-medium text-[13px] text-[var(--ink-primary)] truncate group-hover:text-[var(--accent-fg)]">
                      {r.title || tplDisplay}
                    </span>
                  </button>
                </div>

                <div className="sm:col-span-3 flex items-center gap-1.5 text-xs text-[var(--ink-secondary)] pl-7 sm:pl-0">
                  <span className="truncate">{tplDisplay}</span>
                  {r.targetPages && (
                    <Badge tone="neutral" className="font-studio-mono">
                      {r.targetPages}P
                    </Badge>
                  )}
                </div>

                <div className="sm:col-span-2 flex items-center gap-1.5 flex-wrap pl-7 sm:pl-0">
                  {local ? (
                    <Badge tone="neutral">{t('resumes.statusLocal')}</Badge>
                  ) : shared ? (
                    <Badge tone="success">{t('resumes.statusShared')}</Badge>
                  ) : (
                    <Badge tone="accent">{t('resumes.statusCloud')}</Badge>
                  )}
                  {boundJobs > 0 && <Badge tone="component">{boundJobs}</Badge>}
                </div>

                <div className="sm:col-span-2 flex items-center justify-end gap-1.5 pl-7 sm:pl-0">
                  <span className="font-studio-mono text-[11px] text-[var(--ink-muted)] mr-1 hidden xl:inline">
                    {new Date(r.updatedAt || 0).toLocaleDateString()}
                  </span>
                  <Button variant="secondary" size="sm" onClick={() => onEdit(r.id)}>
                    {t('resumes.edit')}
                  </Button>
                  {isAuthed && local && (
                    <Button
                      variant="accent"
                      size="sm"
                      loading={syncingId === r.id}
                      onClick={() => void syncOne(r)}
                    >
                      {t('editor.syncToCloud')}
                    </Button>
                  )}
                  <DropdownMenu
                    align="right"
                    trigger={({ open, toggle }) => (
                      <Button
                        variant="ghost"
                        size="sm"
                        icon="more-horizontal"
                        aria-label={`更多操作：${r.title || tplDisplay}`}
                        aria-expanded={open}
                        aria-haspopup="menu"
                        onClick={toggle}
                      />
                    )}
                    items={buildMenuItems(r, shared)}
                  />
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        /* Figma File Browser 扁平柔和色块缩略图视图（零阴影） */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-5 gap-y-7">
          {filtered.map(r => {
            const local = isLocalId(r.id) || r.storage === 'local'
            const shared = Boolean(r.shared) && !local
            const tpl = templateMeta(r.templateId)
            const tplDisplay = tpl?.name ?? `模板 ${r.templateId}`
            return (
              <div key={r.id} className="group">
                <div className="relative rounded-[10px] p-3.5 pb-2.5 bg-[var(--stage-neutral)] border-[1.5px] border-transparent group-hover:border-[var(--brand-ring)] transition-colors">
                  <button
                    type="button"
                    aria-label={`继续编辑 ${r.title || tplDisplay}`}
                    onClick={() => onEdit(r.id)}
                    className="w-full block cursor-pointer"
                  >
                    <div className="aspect-[210/297] w-full overflow-hidden bg-white border border-[var(--border-default)]">
                      <img
                        src={coverImgSrc(r.templateId, tpl?.slug)}
                        alt={tplDisplay}
                        loading="lazy"
                        className="w-full h-full object-contain object-top"
                      />
                    </div>
                  </button>
                  <div className="absolute top-2.5 left-2.5 flex items-center gap-1">
                    {local && <Badge tone="neutral">本地</Badge>}
                    {shared && <Badge tone="success">已公开</Badge>}
                    {r.targetPages && <Badge tone="accent">{r.targetPages}P</Badge>}
                  </div>
                  <label className="absolute top-2.5 right-2.5 h-6 w-6 rounded-[6px] bg-[var(--surface-card)] border border-[var(--border-default)] flex items-center justify-center cursor-pointer">
                    <input
                      type="checkbox"
                      aria-label={`选择简历 ${r.title || tplDisplay}`}
                      className="accent-[var(--action-primary-bg)]"
                      checked={sel.has(r.id)}
                      onChange={() => tog(r.id)}
                    />
                  </label>
                </div>

                <div className="mt-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[13px] font-semibold text-[var(--ink-primary)] truncate">
                      {r.title || tplDisplay}
                    </div>
                    <div className="text-[11px] text-[var(--ink-muted)] truncate mt-0.5">
                      {tplDisplay} · {new Date(r.updatedAt || 0).toLocaleDateString()}
                    </div>
                  </div>
                  <DropdownMenu
                    align="right"
                    trigger={({ open, toggle }) => (
                      <Button
                        variant="ghost"
                        size="sm"
                        icon="more-horizontal"
                        aria-label={`更多操作：${r.title || tplDisplay}`}
                        aria-expanded={open}
                        aria-haspopup="menu"
                        onClick={toggle}
                      />
                    )}
                    items={buildMenuItems(r, shared)}
                  />
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
