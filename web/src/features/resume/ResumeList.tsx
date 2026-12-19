// 我的简历：WebP 缩略封面 + 可读皮肤名 + 关联投递数 + 主操作继续编辑 + ••• 溢出菜单 + 剪贴板准确反馈
import { useCallback, useEffect, useMemo, useState } from 'react'
import type { ProgressRecord, ResumeSummary } from '../../../../shared/types'
import { useFeedback } from '../../components/Feedback'
import { useAuth } from '../../core/auth'
import { isLocalId } from '../../core/localStore'
import { navigate } from '../../core/router'
import { syncSingleResumeToCloud } from '../../core/sync'
import { useRepo } from '../../core/useRepo'
import {
  Alert,
  Badge,
  Button,
  Card,
  DropdownMenu,
  EmptyState,
  Icon,
  Skeleton,
} from '../../design-system'
import { coverHref, templateMeta } from './composer'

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

  const [list, setList] = useState<ResumeSummary[]>([])
  const [progress, setProgress] = useState<ProgressRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [err, setErr] = useState('')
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
      if (src.contentMd) {
        await repo.updateResume(n.id, { contentMd: src.contentMd })
      }
      if (src.selections?.length) {
        await repo.saveSelections(
          n.id,
          src.selections.map(x => ({ itemId: x.itemId, variantId: x.variantId, ord: x.ord })),
        )
      }
      const extraMap: Record<string, string> = {}
      for (const ex of src.extras ?? []) {
        if (ex.fieldKey === 'paper_opts' || ex.fieldKey === 'photo') {
          extraMap[ex.fieldKey] = ex.valueMd
        }
      }
      if (Object.keys(extraMap).length) {
        await repo.saveExtras(n.id, extraMap)
      }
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

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 sm:py-6 space-y-5">
      {/* 页头 */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="font-atelier-serif font-bold text-xl sm:text-2xl text-[var(--ink-primary)] tracking-tight">
              我的简历
            </h1>
            <Badge tone="neutral" size="md">
              {list.length} 份
            </Badge>
            {!isAuthed && <Badge tone="neutral">本地草稿模式</Badge>}
          </div>
          {!isAuthed && (
            <p className="text-xs text-[var(--ink-secondary)]">
              免登录状态下草稿保存在当前浏览器，登录 Zalize 账号即可一键多端同步。
            </p>
          )}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {sel.size > 0 && (
            <>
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
                批量复制 ({sel.size})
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
                  if (failCount) {
                    toast(`已开启 ${okCount} 份公开分享，${failCount} 份失败`, 'error')
                  } else {
                    toast(`已开启 ${okCount} 份云端简历公开分享`, 'success')
                  }
                  setSel(new Set())
                  load()
                }}
              >
                批量分享 ({sel.size})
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
                      // continue remaining deletions
                    }
                  }
                  setSel(new Set())
                  toast(okCount === sel.size ? `已删除 ${okCount} 份简历` : `已删除 ${okCount}/${sel.size} 份简历`, okCount === sel.size ? 'info' : 'error')
                  load()
                }}
              >
                删除 ({sel.size})
              </Button>
            </>
          )}
          <Button
            variant="primary"
            size="md"
            icon="plus"
            onClick={() => navigate({ page: 'templates' })}
          >
            从模板新建
          </Button>
        </div>
      </div>

      {err && <Alert tone="danger">{err}</Alert>}

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <Skeleton className="h-64" />
          <Skeleton className="h-64" />
          <Skeleton className="h-64" />
        </div>
      ) : !list.length ? (
        <EmptyState
          icon="file-text"
          title="还没有简历草稿"
          description="从 114 套中文排版皮肤里挑一套顺眼的，打开即写，随时免费导出 PDF。"
          action={
            <Button variant="primary" size="md" iconRight="arrow-right" onClick={() => navigate({ page: 'templates' })}>
              去模板中心挑选皮肤
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {list.map(r => {
            const local = isLocalId(r.id) || r.storage === 'local'
            const shared = Boolean(r.shared) && !local
            const tpl = templateMeta(r.templateId)
            const tplDisplay = tpl?.name ?? `模板 ${r.templateId}`
            const boundJobs = progressCountByResume.get(r.id) ?? 0
            return (
              <Card key={r.id} interactive padding="none" className="flex flex-col">
                {/* 顶部 WebP 缩略封面 + 状态 Badge + 批量勾选（仅封面区域 overflow-hidden，不裁切底部 ••• 菜单） */}
                <div className="relative h-44 bg-[var(--surface-subtle)] border-b border-[var(--border-default)] overflow-hidden rounded-t-[var(--radius-lg)]">
                  <button
                    type="button"
                    aria-label={`继续编辑 ${r.title || tplDisplay}`}
                    onClick={() => onEdit(r.id)}
                    className="w-full h-full block cursor-pointer"
                  >
                    <img
                      src={coverHref(r.templateId, tpl?.slug)}
                      alt={tplDisplay}
                      loading="lazy"
                      className="w-full h-full object-cover object-top hover:scale-[1.02] transition-transform duration-300"
                    />
                  </button>
                  <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                    {local && <Badge tone="neutral">本地</Badge>}
                    {shared && <Badge tone="success">已公开</Badge>}
                    {r.targetPages && <Badge tone="accent">{r.targetPages} 页</Badge>}
                  </div>
                  <label className="absolute top-2.5 right-2.5 h-7 w-7 rounded-full bg-[var(--surface-card)]/90 border border-[var(--border-default)] flex items-center justify-center cursor-pointer shadow-[var(--shadow-sm)]">
                    <input
                      type="checkbox"
                      aria-label={`选择简历 ${r.title || tplDisplay}`}
                      className="accent-[var(--accent-fg)]"
                      checked={sel.has(r.id)}
                      onChange={() => tog(r.id)}
                    />
                  </label>
                </div>

                {/* 正文元数据 */}
                <div className="p-4 flex-1 flex flex-col gap-3">
                  <div className="space-y-1 min-w-0">
                    <h2 className="text-sm font-semibold text-[var(--ink-primary)] truncate">
                      {r.title || tplDisplay}
                    </h2>
                    <div className="flex items-center gap-2 text-xs text-[var(--ink-muted)] flex-wrap">
                      <span className="truncate">{tplDisplay}</span>
                      <span>·</span>
                      <span>{new Date(r.updatedAt || 0).toLocaleDateString()}</span>
                    </div>
                    {boundJobs > 0 && (
                      <div className="pt-1">
                        <Badge tone="neutral">
                          <Icon name="briefcase" size={11} />
                          关联 {boundJobs} 条投递
                        </Badge>
                      </div>
                    )}
                  </div>

                  {/* 底部行动行：主按钮继续编辑 + 同步（按需） + ••• 菜单 */}
                  <div className="mt-auto flex items-center gap-2 pt-2 border-t border-[var(--border-default)]">
                    <Button variant="primary" size="sm" icon="edit" className="flex-1" onClick={() => onEdit(r.id)}>
                      继续编辑
                    </Button>
                    {isAuthed && local && (
                      <Button
                        variant="accent"
                        size="sm"
                        icon="cloud"
                        loading={syncingId === r.id}
                        onClick={() => void syncOne(r)}
                      >
                        上云
                      </Button>
                    )}
                    <DropdownMenu
                      align="right"
                      trigger={({ open, toggle }) => (
                        <Button
                          variant="secondary"
                          size="sm"
                          icon="more-horizontal"
                          aria-label={`更多操作：${r.title || tplDisplay}`}
                          aria-expanded={open}
                          aria-haspopup="menu"
                          onClick={toggle}
                        />
                      )}
                      items={[
                        { id: 'rename', label: '重命名', icon: 'edit', onSelect: () => void rename(r) },
                        { id: 'copy', label: '复制副本', icon: 'copy', onSelect: () => void copy(r) },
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
                          icon: 'trash',
                          danger: true,
                          dividerBefore: true,
                          onSelect: () => void del(r),
                        },
                      ]}
                    />
                  </div>
                </div>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
