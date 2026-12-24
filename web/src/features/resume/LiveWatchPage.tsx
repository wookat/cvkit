// 零登录实时观摩页面（/live/:id?t=<watchToken>）：Figma Studio UI3 点阵画布 + Agent 实时修改蓝光脉冲 + 操作轨迹时间线 + 一键接管编辑
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ResumeActivityItem, ResumeLiveSnapshot } from '../../../../shared/types'
import { useFeedback } from '../../components/Feedback'
import { api } from '../../core/api/client'
import { useAuth } from '../../core/auth'
import { navigate } from '../../core/router'
import { useTheme } from '../../core/theme'
import { Alert, Badge, BrandMark, Button, DropdownMenu, Icon, IconButton, Skeleton } from '../../design-system'
import { skinHref, templateMeta } from './composer'
import { preloadBaseCss, preloadSkinBundle } from './cssCache'
import PreviewPane, { MAX_CANVAS_ZOOM, MIN_CANVAS_ZOOM, type PageMetrics, type PreviewHandle } from './PreviewPane'
import { PAPER_DIMENSIONS, resolvePaperSize, type PaperOptions } from './renderContract'
import { useResumeExport } from './useResumeExport'
import { useTemplateSeed } from './useTemplateSeed'

const ACTION_META: Readonly<Record<string, { label: string; tone: 'accent' | 'success' | 'neutral' | 'warning' }>> = {
  create: { label: '创建简历', tone: 'accent' },
  select: { label: '母库拼装', tone: 'accent' },
  patch: { label: '精准修改', tone: 'accent' },
  md_set: { label: '整文改写', tone: 'accent' },
  update_md: { label: '正文保存', tone: 'neutral' },
  insert_block: { label: '插入模块', tone: 'success' },
  layout_edit: { label: '多栏 / 表格', tone: 'accent' },
  style_set: { label: '排版样式', tone: 'neutral' },
  avatar_set: { label: '头像调整', tone: 'neutral' },
  image_insert: { label: '插入图片', tone: 'success' },
  update_meta: { label: '属性变更', tone: 'neutral' },
  set_pages: { label: '目标页数', tone: 'neutral' },
  share_set: { label: '分享状态', tone: 'neutral' },
  restore: { label: '版本回滚', tone: 'warning' },
  inspect: { label: '视觉自查', tone: 'success' },
  export: { label: '导出文件', tone: 'success' },
}

function formatClock(ts: number): string {
  try {
    return new Date(ts).toLocaleTimeString('zh-CN', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' })
  } catch {
    return ''
  }
}

export default function LiveWatchPage({
  resumeId,
  watchToken,
}: {
  resumeId: string
  watchToken?: string
}) {
  const { isAuthed, me } = useAuth()
  const { toast } = useFeedback()
  const { dark, toggleDark } = useTheme()

  const [snap, setSnap] = useState<ResumeLiveSnapshot | null>(null)
  const [activities, setActivities] = useState<ResumeActivityItem[]>([])
  const [rev, setRev] = useState(0)
  const [status, setStatus] = useState<'loading' | 'live' | 'paused' | 'error'>('loading')
  const [errMsg, setErrMsg] = useState('')
  const [lastUpdatedAt, setLastUpdatedAt] = useState(0)
  const [pulseLines, setPulseLines] = useState<number[]>([])
  const [pulseKey, setPulseKey] = useState(0)
  const [timelineOpen, setTimelineOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true,
  )
  const [autoFit, setAutoFit] = useState(true)
  const [zoom, setZoom] = useState(0.85)
  const [pageMetrics, setPageMetrics] = useState<PageMetrics | null>(null)

  const revRef = useRef<number | undefined>(undefined)
  const updatedAtRef = useRef<number | undefined>(undefined)
  const initialHydratedRef = useRef(false)
  const previewRef = useRef<PreviewHandle>(null)

  const tplId = snap?.templateId || '22'
  const meta = templateMeta(tplId)
  const { seed } = useTemplateSeed(tplId)

  useEffect(() => {
    void preloadBaseCss()
  }, [])

  useEffect(() => {
    if (snap?.templateId) {
      preloadSkinBundle(skinHref(templateMeta(snap.templateId)?.slug ?? snap.templateId))
    }
  }, [snap?.templateId])

  const pollOnce = useCallback(
    async (signal?: AbortSignal) => {
      try {
        const res = await api.liveResume(resumeId, {
          token: watchToken,
          since: revRef.current,
          updatedAt: updatedAtRef.current,
          signal,
        })
        if (signal?.aborted) return
        setStatus(document.visibilityState === 'visible' ? 'live' : 'paused')
        setErrMsg('')

        if (res.changed && res.resume) {
          const wasHydrated = initialHydratedRef.current
          initialHydratedRef.current = true
          revRef.current = res.rev
          updatedAtRef.current = res.updatedAt
          setRev(res.rev)
          setLastUpdatedAt(res.updatedAt)
          setSnap(res.resume)
          const nextActs = res.activities ?? []
          setActivities(nextActs)

          if (wasHydrated && nextActs[0]) {
            if (nextActs[0].changedLines.length > 0) {
              setPulseLines(nextActs[0].changedLines)
              setPulseKey(k => k + 1)
            }
            toast(`已同步最新变更：${nextActs[0].summary}`, 'success')
          }
        }
      } catch (e: unknown) {
        if (signal?.aborted) return
        if (!initialHydratedRef.current) {
          setStatus('error')
          setErrMsg(e instanceof Error ? e.message : '实时观摩链接无效或已过期')
        }
      }
    },
    [resumeId, watchToken, toast],
  )

  useEffect(() => {
    revRef.current = undefined
    updatedAtRef.current = undefined
    initialHydratedRef.current = false
    const ac = new AbortController()
    void pollOnce(ac.signal)

    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        void pollOnce(ac.signal)
      } else {
        setStatus(s => (s === 'live' ? 'paused' : s))
      }
    }, 1200)

    const onVis = () => {
      if (document.visibilityState === 'visible') {
        void pollOnce(ac.signal)
      } else {
        setStatus(s => (s === 'live' ? 'paused' : s))
      }
    }
    document.addEventListener('visibilitychange', onVis)
    return () => {
      ac.abort()
      clearInterval(timer)
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [pollOnce])

  const paperOpts = useMemo<PaperOptions>(() => ({
    ...(snap?.opts as PaperOptions | undefined),
    zoom,
  }), [snap?.opts, zoom])

  const { exporting, exportCloud, exportMarkdown, printPdf } = useResumeExport({
    md: snap?.contentMd ?? '',
    tplId,
    meta,
    title: snap?.title || meta?.name || '简历',
    opts: paperOpts,
    photo: snap?.photo ?? '',
    targetPages: snap?.targetPages ?? null,
    isPro: Boolean(isAuthed && me?.isPro),
    previewRef,
  })

  const handleUserZoomChange = useCallback((next: number | 'auto') => {
    if (next === 'auto') {
      setAutoFit(true)
    } else {
      setAutoFit(false)
      setZoom(Math.min(MAX_CANVAS_ZOOM, Math.max(MIN_CANVAS_ZOOM, Number(next.toFixed(2)))))
    }
  }, [])

  const copyWatchUrl = async () => {
    try {
      await navigator.clipboard.writeText(location.href)
      toast('已复制实时观摩链接', 'success')
    } catch {
      toast('请从浏览器地址栏复制链接', 'error')
    }
  }

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-[var(--surface-canvas)] text-[var(--ink-primary)]">
      {/* 44px Figma Studio UI3 实时观摩顶栏 */}
      <header className="h-11 shrink-0 border-b border-[var(--border-default)] bg-[var(--surface-card)] px-3 sm:px-4 flex items-center gap-2">
        <button
          type="button"
          onClick={() => navigate({ page: 'templates' })}
          className="inline-flex items-center gap-2 font-semibold text-[13.5px] tracking-tight text-[var(--ink-primary)] cursor-pointer shrink-0"
        >
          <BrandMark size={18} />
          <span>cvkit</span>
        </button>

        <Badge tone="accent">LIVE</Badge>

        <span className="hidden sm:inline text-xs font-medium text-[var(--ink-primary)] truncate max-w-[200px]">
          {snap?.title || '加载简历中…'}
        </span>

        {meta?.name && (
          <span className="hidden md:inline text-[11px] text-[var(--ink-muted)] truncate max-w-[160px]">
            · {meta.name}
          </span>
        )}

        <div className="flex-1 flex items-center justify-center">
          <div className="inline-flex items-center gap-1.5 h-6 px-2.5 rounded-full border border-[var(--border-default)] bg-[var(--surface-subtle)] text-[11px] font-medium text-[var(--ink-secondary)]">
            <span
              className={`w-2 h-2 rounded-full ${
                status === 'live'
                  ? 'bg-[var(--status-success-fg)] animate-pulse'
                  : status === 'error'
                    ? 'bg-[var(--status-danger-solid)]'
                    : 'bg-[var(--ink-muted)]'
              }`}
            />
            <span>
              {status === 'live'
                ? `实时监听 Agent 编辑中 · rev #${rev}`
                : status === 'paused'
                  ? '后台已暂停（切回即同步）'
                  : status === 'error'
                    ? '连接已断开'
                    : '连接实时流…'}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {pageMetrics && (
            <span className="hidden xl:inline-flex items-center h-7 px-2 rounded-[var(--radius-md)] bg-[var(--surface-subtle)] font-studio-mono text-[11px] text-[var(--ink-secondary)]">
              {PAPER_DIMENSIONS[resolvePaperSize(paperOpts, seed)].label} · {pageMetrics.pageCount}
              {snap?.targetPages ? `/${snap.targetPages}` : ''} 页
            </span>
          )}

          <Button
            variant={timelineOpen ? 'accent' : 'secondary'}
            size="sm"
            icon="history"
            onClick={() => setTimelineOpen(v => !v)}
          >
            <span className="hidden sm:inline">操作轨迹</span>
            <span className="font-studio-mono text-[10.5px] opacity-80">{activities.length}</span>
          </Button>

          <IconButton
            icon="link"
            label="复制当前实时观摩链接"
            size="sm"
            onClick={() => void copyWatchUrl()}
          />

          <IconButton
            icon={dark ? 'sun' : 'moon'}
            label={dark ? '切换浅色画布' : '切换深色画布'}
            size="sm"
            onClick={toggleDark}
          />

          {snap && (
            <DropdownMenu
              align="right"
              widthClass="min-w-[190px]"
              trigger={({ open, toggle }) => (
                <Button
                  variant="secondary"
                  size="sm"
                  icon="download"
                  iconRight="chevron-down"
                  loading={Boolean(exporting)}
                  aria-expanded={open}
                  onClick={toggle}
                >
                  <span className="hidden sm:inline">导出</span>
                </Button>
              )}
              items={[
                { id: 'print', label: '矢量打印 / 导出 PDF', icon: 'printer', onSelect: printPdf },
                { id: 'pdf', label: '云端高清 PDF', icon: 'download', onSelect: () => void exportCloud('pdf') },
                { id: 'png', label: '导出高清 PNG', icon: 'image', onSelect: () => void exportCloud('png') },
                { id: 'md', label: '下载 Markdown (.md)', icon: 'file-text', dividerBefore: true, onSelect: exportMarkdown },
              ]}
            />
          )}

          <Button
            variant="primary"
            size="sm"
            icon="edit"
            onClick={() => navigate({ page: 'editor', resumeId })}
          >
            <span className="hidden sm:inline">进入编辑器接管</span>
            <span className="sm:hidden">接管</span>
          </Button>
        </div>
      </header>

      {/* 主区域：点阵 A4 实时画布 + 可折叠 Agent 操作轨迹右栏 */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        <main className="flex-1 min-w-0 h-full overflow-hidden">
          {status === 'error' ? (
            <div className="max-w-lg mx-auto mt-16 px-4 space-y-4">
              <Alert tone="danger" title="无法加载实时观摩流">
                {errMsg || '该实时观摩链接可能已过期（24 小时有效）或简历已被删除。'}
              </Alert>
              <div className="flex items-center gap-2">
                <Button variant="primary" size="sm" onClick={() => navigate({ page: 'editor', resumeId })}>
                  在编辑器中打开
                </Button>
                <Button variant="secondary" size="sm" onClick={() => navigate({ page: 'templates' })}>
                  返回模板社区
                </Button>
              </div>
            </div>
          ) : !snap ? (
            <div className="max-w-2xl mx-auto mt-12 px-6 space-y-4">
              <Skeleton className="h-8 w-56" />
              <Skeleton className="h-[520px] w-full" />
            </div>
          ) : (
            <PreviewPane
              ref={previewRef}
              md={snap.contentMd}
              skinCss={skinHref(meta?.slug ?? tplId)}
              seed={seed}
              opts={paperOpts}
              autoFit={autoFit}
              photo={snap.photo}
              targetPages={snap.targetPages}
              templateName={meta?.name ?? tplId}
              highlightLines={pulseLines}
              highlightKey={pulseKey}
              onMetrics={setPageMetrics}
              onZoomChange={setZoom}
              onUserZoomChange={handleUserZoomChange}
            />
          )}
        </main>

        {timelineOpen && (
          <aside
            aria-label="Agent 实时操作轨迹"
            className="w-[296px] shrink-0 border-l border-[var(--border-default)] bg-[var(--surface-card)] flex flex-col overflow-hidden"
          >
            <div className="h-10 px-3 border-b border-[var(--border-default)] flex items-center justify-between shrink-0">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-primary)]">
                <Icon name="wand" size={14} className="text-[var(--accent-fg)]" />
                <span>Agent 实时操作轨迹</span>
              </div>
              <IconButton
                icon="x"
                label="收起操作轨迹"
                size="sm"
                onClick={() => setTimelineOpen(false)}
              />
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              {activities.length === 0 ? (
                <div className="py-10 text-center space-y-1.5 text-xs text-[var(--ink-muted)]">
                  <Icon name="sparkles" size={18} className="mx-auto text-[var(--accent-fg)]" />
                  <p>等待 Agent 发起第一次修改…</p>
                  <p className="text-[11px]">每次 MCP 工具调用都会在这里实时出现，并在画布高亮对应改动行。</p>
                </div>
              ) : (
                activities.map((item, idx) => {
                  const metaTag = ACTION_META[item.action] ?? { label: item.action, tone: 'neutral' as const }
                  return (
                    <div
                      key={item.id}
                      className={`rounded-[var(--radius-md)] border p-2.5 space-y-1.5 transition-colors ${
                        idx === 0
                          ? 'border-[var(--accent-fg)] bg-[var(--accent-soft)]/35'
                          : 'border-[var(--border-default)] bg-[var(--surface-subtle)]/50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <Badge tone={metaTag.tone}>{metaTag.label}</Badge>
                          <span className="text-[10.5px] text-[var(--ink-muted)]">
                            {item.actor === 'agent' ? 'Agent' : '网页编辑'}
                          </span>
                        </div>
                        <span className="font-studio-mono text-[10px] text-[var(--ink-muted)] shrink-0">
                          {formatClock(item.createdAt)}
                        </span>
                      </div>
                      <p className="text-xs text-[var(--ink-primary)] leading-snug break-words">
                        {item.summary || metaTag.label}
                      </p>
                      {item.changedLines.length > 0 && (
                        <div className="flex items-center gap-1 flex-wrap">
                          {item.changedLines.slice(0, 6).map(ln => (
                            <button
                              key={ln}
                              type="button"
                              onClick={() => {
                                setPulseLines([ln])
                                setPulseKey(k => k + 1)
                              }}
                              className="font-studio-mono text-[10px] px-1.5 py-0.5 rounded bg-[var(--surface-card)] border border-[var(--border-default)] text-[var(--accent-fg)] hover:border-[var(--accent-fg)] cursor-pointer"
                            >
                              L{ln + 1}
                            </button>
                          ))}
                          {item.changedLines.length > 6 && (
                            <span className="font-studio-mono text-[10px] text-[var(--ink-muted)]">
                              +{item.changedLines.length - 6}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  )
                })
              )}
            </div>

            <div className="px-3 py-2 border-t border-[var(--border-default)] bg-[var(--surface-subtle)] text-[10.5px] text-[var(--ink-muted)] flex items-center justify-between gap-2 shrink-0">
              <span className="font-studio-mono">
                rev #{rev} {lastUpdatedAt ? `· ${formatClock(lastUpdatedAt)}` : ''}
              </span>
              <span>每 1.2s 自动同步</span>
            </div>
          </aside>
        )}
      </div>
    </div>
  )
}
