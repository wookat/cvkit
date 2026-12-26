// Agent 实时协作导演台（/live/:id?t=<watchToken>）：过程可视化脉冲 + 电影式轨迹回放 + 任意阶段并排/卷帘视觉对比 + 单步精准撤回 + 画布框选交互指导与现场直驱修改
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { compactDiffLines, computeSimpleLineDiff } from '../../../../shared/cvmdPrompt'
import type {
  AgentQuoteItem,
  AgentSseEvent,
  LiveAgentStatus,
  LiveStepState,
  LiveVersionSnapshot,
  ResumeActivityItem,
  ResumeLiveGuidanceItem,
  ResumeLiveSnapshot,
} from '../../../../shared/types'
import { useFeedback } from '../../components/Feedback'
import { DEFAULT_TEMPLATE_ID } from '../../../../shared/templateCatalogMeta'
import { api } from '../../core/api/client'
import { useAuth } from '../../core/auth'
import { useI18n } from '../../core/i18n'
import { navigate } from '../../core/router'
import { useTheme } from '../../core/theme'
import {
  Alert,
  Badge,
  BrandMark,
  Button,
  Dialog,
  DropdownMenu,
  Icon,
  IconButton,
  Skeleton,
  Slider,
  Textarea,
} from '../../design-system'
import { skinHref, templateMeta } from './composer'
import { preloadBaseCss, preloadSkinBundle } from './cssCache'
import LiveVisualCompare, { type CompareStageOption } from './LiveVisualCompare'
import { serializePaperOpts } from './paperOpts'
import PreviewPane, {
  MAX_CANVAS_ZOOM,
  MIN_CANVAS_ZOOM,
  type CanvasGuidancePin,
  type PageMetrics,
  type PreviewHandle,
} from './PreviewPane'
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
  update_extras: { label: '样式 / 媒体', tone: 'neutral' },
  avatar_set: { label: '头像调整', tone: 'neutral' },
  image_insert: { label: '插入图片', tone: 'success' },
  image_style: { label: '图片 / 水印', tone: 'neutral' },
  update_meta: { label: '属性变更', tone: 'neutral' },
  set_pages: { label: '目标页数', tone: 'neutral' },
  share_set: { label: '分享状态', tone: 'neutral' },
  restore: { label: '撤回 / 回滚', tone: 'warning' },
  inspect: { label: '视觉自查', tone: 'success' },
  export: { label: '导出文件', tone: 'success' },
}

function formatClock(ts: number): string {
  try {
    return new Date(ts).toLocaleTimeString('zh-CN', {
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    })
  } catch {
    return ''
  }
}

interface PendingBoxDraft {
  quote: Omit<AgentQuoteItem, 'id'>
  comment: string
}

interface RevertConflictModal {
  activity: ResumeActivityItem
  reason: string
  subsequentCount: number
}

export default function LiveWatchPage({
  resumeId,
  watchToken,
}: {
  resumeId: string
  watchToken?: string
}) {
  const { isAuthed, me, login } = useAuth()
  const { locale } = useI18n()
  const isEn = locale === 'en'
  const { toast } = useFeedback()
  const { dark, toggleDark } = useTheme()

  const [snap, setSnap] = useState<ResumeLiveSnapshot | null>(null)
  const [activities, setActivities] = useState<ResumeActivityItem[]>([])
  const [guidance, setGuidance] = useState<ResumeLiveGuidanceItem[]>([])
  const [liveStatus, setLiveStatus] = useState<LiveAgentStatus | null>(null)
  const [canControl, setCanControl] = useState(false)
  const [rev, setRev] = useState(0)
  const [status, setStatus] = useState<'loading' | 'live' | 'paused' | 'error'>('loading')
  const [errMsg, setErrMsg] = useState('')
  const [lastUpdatedAt, setLastUpdatedAt] = useState(0)
  const [pulseLines, setPulseLines] = useState<number[]>([])
  const [pulseKey, setPulseKey] = useState(0)

  // 右侧导演栏状态：操作轨迹 | 交互指导
  const [sidebarOpen, setSidebarOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true,
  )
  const [sidebarTab, setSidebarTab] = useState<'timeline' | 'guidance'>('timeline')
  const [expandedDiffId, setExpandedDiffId] = useState<number | null>(null)

  // 回放与阶段视觉对比状态
  const [versionSnapshots, setVersionSnapshots] = useState<LiveVersionSnapshot[]>([])
  const [selectedActivityId, setSelectedActivityId] = useState<number | null>(null)
  const [selectedStageId, setSelectedStageId] = useState<string | null>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [playSpeed, setPlaySpeed] = useState<1 | 2>(1)
  const [compareOpen, setCompareOpen] = useState(false)
  const [compareLeftId, setCompareLeftId] = useState('')
  const [compareRightId, setCompareRightId] = useState('')

  // 交互指导与画布钉子状态
  const [activePinId, setActivePinId] = useState<string | null>(null)
  const [pendingBox, setPendingBox] = useState<PendingBoxDraft | null>(null)
  const [savingGuidance, setSavingGuidance] = useState(false)
  const [generalNote, setGeneralNote] = useState('')
  const [dispatchingAi, setDispatchingAi] = useState(false)
  const [aiStreamNote, setAiStreamNote] = useState('')
  const [revertingId, setRevertingId] = useState<number | null>(null)
  const [conflictModal, setConflictModal] = useState<RevertConflictModal | null>(null)

  // 画布缩放与计时器
  const [autoFit, setAutoFit] = useState(true)
  const [zoom, setZoom] = useState(0.85)
  const [pageMetrics, setPageMetrics] = useState<PageMetrics | null>(null)
  const [nowTick, setNowTick] = useState(() => Date.now())

  const revRef = useRef<number | undefined>(undefined)
  const updatedAtRef = useRef<number | undefined>(undefined)
  const initialHydratedRef = useRef(false)
  const previewRef = useRef<PreviewHandle>(null)
  const aiAbortRef = useRef<AbortController | null>(null)

  useEffect(() => {
    void preloadBaseCss()
  }, [])

  useEffect(() => {
    if (!liveStatus) return
    const t = setInterval(() => setNowTick(Date.now()), 500)
    return () => clearInterval(t)
  }, [liveStatus])

  // 按时间正序排列带有前后快照的可回放步骤
  const replaySteps = useMemo(() => {
    const asc = [...activities].reverse()
    return asc.filter(a => Boolean(a.afterState || a.beforeState))
  }, [activities])

  // 构建所有可供两两视觉对比的阶段清单（历史云端快照 → 每步轨迹快照 → 最新 LIVE）
  const compareStages = useMemo<CompareStageOption[]>(() => {
    const list: CompareStageOption[] = []
    const earliestStepTs = replaySteps.length > 0 ? replaySteps[0].createdAt : Number.POSITIVE_INFINITY
    const seenMd = new Set<string>()

    if (snap && versionSnapshots.length > 0) {
      let verIdx = 0
      for (const v of versionSnapshots) {
        if (replaySteps.length > 0 && v.createdAt >= earliestStepTs) continue
        if (seenMd.has(v.contentMd)) continue
        seenMd.add(v.contentMd)
        verIdx += 1
        list.push({
          id: `ver:${v.id}`,
          label: `历史快照 #${verIdx}（${formatClock(v.createdAt)}）`,
          shortLabel: `历史快照 #${verIdx}`,
          createdAt: v.createdAt,
          state: {
            contentMd: v.contentMd,
            templateId: snap.templateId,
            title: snap.title,
            targetPages: snap.targetPages,
            opts: snap.opts,
            photo: snap.photo,
          },
        })
      }
    }

    if (replaySteps.length > 0 && replaySteps[0].beforeState) {
      const initMd = replaySteps[0].beforeState.contentMd
      if (!seenMd.has(initMd)) {
        seenMd.add(initMd)
        list.push({
          id: 'initial',
          label: `最初版本（#${replaySteps[0].id} 之前）`,
          shortLabel: '最初版本',
          createdAt: replaySteps[0].createdAt,
          state: replaySteps[0].beforeState,
        })
      }
    }
    replaySteps.forEach((step, idx) => {
      const st = step.afterState ?? step.beforeState
      if (!st) return
      const tag = ACTION_META[step.action]?.label ?? step.action
      list.push({
        id: `act:${step.id}`,
        label: `第 ${idx + 1} 步 · ${tag}（${step.summary.slice(0, 18)}）`,
        shortLabel: `第 ${idx + 1} 步 · ${tag}`,
        summary: step.summary,
        activityId: step.id,
        createdAt: step.createdAt,
        state: st,
      })
    })
    if (snap) {
      const liveState: LiveStepState = {
        contentMd: snap.contentMd,
        templateId: snap.templateId,
        title: snap.title,
        targetPages: snap.targetPages,
        opts: snap.opts,
        photo: snap.photo,
      }
      const last = list[list.length - 1]
      const sameAsLast =
        last &&
        last.state.contentMd === liveState.contentMd &&
        last.state.templateId === liveState.templateId &&
        JSON.stringify(last.state.opts) === JSON.stringify(liveState.opts)
      if (!sameAsLast) {
        list.push({
          id: 'live',
          label: `当前最新 LIVE（rev #${rev}）`,
          shortLabel: '当前最新',
          createdAt: lastUpdatedAt,
          state: liveState,
        })
      }
    }
    return list
  }, [replaySteps, versionSnapshots, snap, rev, lastUpdatedAt])

  // 统一底部时间轴回放轨（有单步快照优先走单步轨迹，否则自动无缝回放云端历史快照）
  const playbackTrack = useMemo(() => {
    if (replaySteps.length > 0) {
      return replaySteps.map(step => ({
        kind: 'activity' as const,
        id: `act:${step.id}`,
        activityId: step.id,
        changedLines: step.changedLines,
        state: (step.afterState ?? step.beforeState)!,
      }))
    }
    if (compareStages.length >= 2) {
      return compareStages.map(st => ({
        kind: 'stage' as const,
        id: st.id,
        activityId: null,
        changedLines: [] as number[],
        state: st.state,
      }))
    }
    return []
  }, [replaySteps, compareStages])

  const isHistoricalView = selectedActivityId !== null || selectedStageId !== null

  // 当前正在查看的步骤（null = 跟随实时 LIVE）
  const selectedActivity = useMemo(
    () => (selectedActivityId !== null ? activities.find(a => a.id === selectedActivityId) ?? null : null),
    [activities, selectedActivityId],
  )
  const selectedReplayIndex = useMemo(() => {
    if (playbackTrack.length === 0) return 0
    if (selectedActivityId !== null) {
      const idx = playbackTrack.findIndex(f => f.activityId === selectedActivityId)
      if (idx >= 0) return idx
    }
    if (selectedStageId !== null) {
      const idx = playbackTrack.findIndex(f => f.id === selectedStageId)
      if (idx >= 0) return idx
    }
    return playbackTrack.length - 1
  }, [playbackTrack, selectedActivityId, selectedStageId])

  const displayedState = useMemo<LiveStepState | null>(() => {
    if (selectedActivity?.afterState) return selectedActivity.afterState
    if (selectedActivity?.beforeState) return selectedActivity.beforeState
    if (selectedStageId !== null) {
      const hit = compareStages.find(st => st.id === selectedStageId)
      if (hit) return hit.state
    }
    if (!snap) return null
    return {
      contentMd: snap.contentMd,
      templateId: snap.templateId,
      title: snap.title,
      targetPages: snap.targetPages,
      opts: snap.opts,
      photo: snap.photo,
    }
  }, [selectedActivity, selectedStageId, compareStages, snap])

  const tplId = displayedState?.templateId || DEFAULT_TEMPLATE_ID
  const meta = templateMeta(tplId)
  const { seed } = useTemplateSeed(tplId)

  useEffect(() => {
    if (tplId) {
      preloadSkinBundle(skinHref(templateMeta(tplId)?.slug ?? tplId))
    }
  }, [tplId])

  const pollOnce = useCallback(
    async (signal?: AbortSignal, forceRefresh = false) => {
      try {
        const res = await api.liveResume(resumeId, {
          token: watchToken,
          since: forceRefresh ? undefined : revRef.current,
          updatedAt: forceRefresh ? undefined : updatedAtRef.current,
          signal,
        })
        if (signal?.aborted) return
        setStatus(document.visibilityState === 'visible' ? 'live' : 'paused')
        setErrMsg('')
        setLiveStatus(res.liveStatus ?? null)
        if (typeof res.canControl === 'boolean') setCanControl(res.canControl)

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
          if (res.guidance) setGuidance(res.guidance)
          if (res.versionSnapshots) setVersionSnapshots(res.versionSnapshots)

          if (wasHydrated && nextActs[0]) {
            if (nextActs[0].changedLines.length > 0) {
              setPulseLines(nextActs[0].changedLines)
              setPulseKey(k => k + 1)
            }
            if (!forceRefresh) {
              toast(`已同步最新变更：${nextActs[0].summary}`, 'success')
            }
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

  useEffect(() => {
    return () => {
      aiAbortRef.current?.abort()
    }
  }, [])

  // 自动回放定时器（同时支持单步轨迹快照与云端历史快照回放）
  useEffect(() => {
    if (!isPlaying) return
    if (playbackTrack.length === 0) {
      setIsPlaying(false)
      return
    }
    const intervalMs = playSpeed === 2 ? 950 : 1900
    const timer = setInterval(() => {
      const nextIdx = selectedReplayIndex + 1
      if (nextIdx >= playbackTrack.length) {
        setIsPlaying(false)
        setSelectedActivityId(null)
        setSelectedStageId(null)
        return
      }
      const nextFrame = playbackTrack[nextIdx]
      if (nextFrame.kind === 'activity' && nextFrame.activityId !== null) {
        setSelectedStageId(null)
        setSelectedActivityId(nextFrame.activityId)
        if (nextFrame.changedLines.length > 0) {
          setPulseLines(nextFrame.changedLines)
          setPulseKey(k => k + 1)
        }
      } else {
        setSelectedActivityId(null)
        setSelectedStageId(nextIdx >= playbackTrack.length - 1 ? null : nextFrame.id)
      }
    }, intervalMs)
    return () => clearInterval(timer)
  }, [isPlaying, playSpeed, playbackTrack, selectedReplayIndex])

  const paperOpts = useMemo<PaperOptions>(
    () => ({
      ...(displayedState?.opts as PaperOptions | undefined),
      zoom,
    }),
    [displayedState?.opts, zoom],
  )

  const { exporting, exportCloud, exportMarkdown, exportDocx, printPdf } = useResumeExport({
    md: displayedState?.contentMd ?? '',
    tplId,
    meta,
    seed,
    title: displayedState?.title || meta?.name || '简历',
    opts: paperOpts,
    photo: displayedState?.photo || snap?.photo || '',
    targetPages: displayedState?.targetPages ?? null,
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

  const openStepCompare = useCallback(
    (step?: ResumeActivityItem | null) => {
      if (compareStages.length < 2) {
        toast('至少产生 1 次带快照的修改后即可开启前后效果对比', 'info')
        return
      }
      if (step) {
        const idx = compareStages.findIndex(st => st.activityId === step.id)
        if (idx > 0) {
          setCompareLeftId(compareStages[idx - 1].id)
          setCompareRightId(compareStages[idx].id)
        } else {
          setCompareLeftId(compareStages[0].id)
          setCompareRightId(compareStages[compareStages.length - 1].id)
        }
      } else {
        setCompareLeftId(compareStages[Math.max(0, compareStages.length - 2)].id)
        setCompareRightId(compareStages[compareStages.length - 1].id)
      }
      setIsPlaying(false)
      setCompareOpen(true)
    },
    [compareStages, toast],
  )

  const stepToIndex = useCallback(
    (idx: number) => {
      if (playbackTrack.length === 0) return
      const clamped = Math.max(0, Math.min(playbackTrack.length - 1, idx))
      const target = playbackTrack[clamped]
      setCompareOpen(false)
      if (target.kind === 'activity' && target.activityId !== null) {
        setSelectedStageId(null)
        setSelectedActivityId(target.activityId)
        if (target.changedLines.length > 0) {
          setPulseLines(target.changedLines)
          setPulseKey(k => k + 1)
        }
      } else {
        setSelectedActivityId(null)
        setSelectedStageId(clamped >= playbackTrack.length - 1 ? null : target.id)
      }
    },
    [playbackTrack],
  )

  const handleRevertStep = async (
    activity: ResumeActivityItem,
    mode: 'cherry-pick' | 'rollback-to-before' = 'cherry-pick',
  ) => {
    if (!canControl) {
      toast('请先登录该简历所属的 Zalize 账号后再执行单步撤回', 'info')
      login()
      return
    }
    setRevertingId(activity.id)
    try {
      const res = await api.revertResumeActivity(resumeId, activity.id, mode)
      if (!res.ok && res.conflict) {
        setConflictModal({
          activity,
          reason: res.reason || '后续步骤改写了相同区域，无法单独剥离此步。',
          subsequentCount: res.subsequentCount ?? 1,
        })
        return
      }
      if (res.ok) {
        setConflictModal(null)
        setSelectedActivityId(null)
        setSelectedStageId(null)
        setCompareOpen(false)
        toast(res.summary || '已撤回该步骤', 'success')
        await pollOnce(undefined, true)
      }
    } catch (e: unknown) {
      toast(`撤回失败：${e instanceof Error ? e.message : String(e)}`, 'error')
    } finally {
      setRevertingId(null)
    }
  }

  // 在观摩页现场直接驱动多模态 AI Agent 按指导意见修改并落库云端
  const dispatchGuidanceToBuiltinAi = async (targets: ResumeLiveGuidanceItem[]) => {
    if (!snap || targets.length === 0 || dispatchingAi) return
    if (!canControl) {
      login()
      return
    }
    setDispatchingAi(true)
    setAiStreamNote('正在连接多模态 AI Agent 分析指导意见…')
    setSidebarOpen(true)
    setSidebarTab('guidance')
    aiAbortRef.current?.abort()
    const ac = new AbortController()
    aiAbortRef.current = ac

    let workingMd = snap.contentMd
    let workingOpts: Record<string, unknown> = { ...snap.opts }
    let workingTpl = snap.templateId
    let workingTitle = snap.title
    let workingPages = snap.targetPages
    let mdChanged = false
    let metaChanged = false
    let optsChanged = false

    const quotesForAi: AgentQuoteItem[] = targets.slice(0, 5).map(g => ({
      id: g.id,
      kind: g.kind === 'region' ? 'region' : 'text',
      source: 'canvas',
      text: g.excerpt || g.comment,
      line: g.lineStart ?? undefined,
      endLine: g.lineEnd ?? undefined,
      sectionTitle: g.sectionTitle || undefined,
      cssHint: g.cssHint || undefined,
      imageDataUrl: g.imageDataUrl || undefined,
    }))

    const promptLines = targets.map(
      (g, i) =>
        `${i + 1}. [${g.sectionTitle || '指定区域'}${g.lineStart ? ` · L${g.lineStart}` : ''}] 意见：${g.comment}${
          g.excerpt ? `\n   对应内容：${g.excerpt.slice(0, 200)}` : ''
        }`,
    )

    try {
      await api.agentChatStream(
        {
          messages: [
            {
              role: 'user',
              content: `请根据我在实时观摩页画布上标出的以下 ${targets.length} 条指导意见直接修改这份简历（需要调视觉样式时可使用 update_design 编写自定义 customCss，改完后简要汇报每一条如何落实）：\n${promptLines.join('\n')}`,
            },
          ],
          context: {
            md: workingMd,
            templateId: workingTpl,
            templateName: templateMeta(workingTpl)?.name ?? workingTpl,
            title: workingTitle,
            targetPages: workingPages,
            opts: workingOpts,
            hasPhoto: Boolean(snap.photo),
            resumeId,
            pageMetrics,
            quotes: quotesForAi,
          },
        },
        {
          signal: ac.signal,
          onEvent: (ev: AgentSseEvent) => {
            if (ev.type === 'tool_start') {
              setAiStreamNote(`正在执行：${ev.label}…`)
            } else if (ev.type === 'tool_end') {
              setAiStreamNote(`${ev.ok ? '✓' : '✕'} ${ev.summary}`)
            } else if (ev.type === 'mutation') {
              const m = ev.mutation
              if (m.kind === 'md') {
                workingMd = m.md
                mdChanged = true
              } else if (m.kind === 'opts') {
                workingOpts = m.opts
                optsChanged = true
              } else if (m.kind === 'template') {
                workingTpl = m.templateId
                metaChanged = true
              } else if (m.kind === 'title') {
                workingTitle = m.title
                metaChanged = true
              } else if (m.kind === 'targetPages') {
                workingPages = m.targetPages
                metaChanged = true
              }
            } else if (ev.type === 'error') {
              throw new Error(ev.message)
            }
          },
        },
      )

      if (mdChanged || metaChanged) {
        await api.updateResume(resumeId, {
          ...(mdChanged ? { contentMd: workingMd } : {}),
          ...(metaChanged ? { templateId: workingTpl, title: workingTitle, targetPages: workingPages } : {}),
        })
      }
      if (optsChanged) {
        await api.saveExtras(resumeId, {
          ...(snap.photo ? { photo: snap.photo } : {}),
          ...(snap.shared ? { share_on: '1' } : {}),
          paper_opts: serializePaperOpts(workingOpts as PaperOptions),
        })
      }

      if (mdChanged || metaChanged || optsChanged) {
        await Promise.all(
          targets.map(g =>
            api
              .updateLiveGuidance(resumeId, g.id, {
                status: 'resolved',
                resolutionNote: '内置多模态 AI 已按意见完成修改并同步画布',
              })
              .catch(() => {}),
          ),
        )
        toast(`已按 ${targets.length} 条指导意见完成修改并同步至实时画布`, 'success')
      } else {
        toast('AI 已分析完毕，未产生新的正文或样式修改', 'info')
      }
      setSelectedActivityId(null)
      setSelectedStageId(null)
      await pollOnce(undefined, true)
    } catch (e: unknown) {
      if (!ac.signal.aborted) {
        toast(`现场修改失败：${e instanceof Error ? e.message : String(e)}`, 'error')
      }
    } finally {
      setDispatchingAi(false)
      setAiStreamNote('')
    }
  }

  const submitBoxGuidance = async (runNow: boolean) => {
    if (!pendingBox || !pendingBox.comment.trim() || savingGuidance) return
    setSavingGuidance(true)
    try {
      const q = pendingBox.quote
      const created = await api.createLiveGuidance(resumeId, {
        kind: 'region',
        rect: q.rectPct ?? null,
        lineStart: q.line ?? null,
        lineEnd: q.endLine ?? null,
        sectionTitle: q.sectionTitle || '',
        excerpt: q.text || '',
        cssHint: q.cssHint || '',
        imageDataUrl: q.imageDataUrl || '',
        comment: pendingBox.comment.trim(),
      })
      setGuidance(prev => [created, ...prev])
      setActivePinId(created.id)
      setPendingBox(null)
      setSidebarOpen(true)
      setSidebarTab('guidance')
      toast(
        runNow ? '已钉在画布，正在调度内置 AI 现场修改…' : '指导钉已保存，外部 MCP Agent 下一拍将自动收到！',
        'success',
      )
      if (runNow) {
        void dispatchGuidanceToBuiltinAi([created])
      }
    } catch (e: unknown) {
      toast(`提交指导失败：${e instanceof Error ? e.message : String(e)}`, 'error')
    } finally {
      setSavingGuidance(false)
    }
  }

  const submitGeneralGuidance = async (runNow: boolean) => {
    const text = generalNote.trim()
    if (!text || savingGuidance) return
    setSavingGuidance(true)
    try {
      const created = await api.createLiveGuidance(resumeId, {
        kind: 'general',
        comment: text,
      })
      setGuidance(prev => [created, ...prev])
      setGeneralNote('')
      toast(
        runNow ? '已提交指导，正在调度内置 AI 现场修改…' : '全局指导已保存，外部 MCP Agent 将自动读取！',
        'success',
      )
      if (runNow) {
        void dispatchGuidanceToBuiltinAi([created])
      }
    } catch (e: unknown) {
      toast(`提交指导失败：${e instanceof Error ? e.message : String(e)}`, 'error')
    } finally {
      setSavingGuidance(false)
    }
  }

  const copyGuidancePromptForExternal = async (items: ResumeLiveGuidanceItem[]) => {
    const lines = items.map(
      (g, i) =>
        `${i + 1}. [guidanceId: ${g.id}${g.sectionTitle ? ` · ${g.sectionTitle}` : ''}${
          g.lineStart ? ` · L${g.lineStart}${g.lineEnd && g.lineEnd > g.lineStart ? `-L${g.lineEnd}` : ''}` : ''
        }] ${g.comment}${g.cssHint ? `（样式上下文：${g.cssHint.slice(0, 140)}）` : ''}`,
    )
    const text = `请使用 cvkit MCP 处理我在实时观摩页标出的以下指导意见（resumeId: ${resumeId}）：\n${lines.join('\n')}\n请先调用 resume_guidance_list 查看截图与完整定位，改完后逐条调用 resume_guidance_resolve 标记已解决，并用 resume_inspect 视觉确认效果。`
    try {
      await navigator.clipboard.writeText(text)
      toast('已复制带精准定位的指导指令，可直接贴给 Codex / Claude / Antigravity', 'success')
    } catch {
      toast('复制失败，请手动复制意见', 'error')
    }
  }

  const copyWatchUrl = async () => {
    try {
      await navigator.clipboard.writeText(location.href)
      toast('已复制实时观摩链接', 'success')
    } catch {
      toast('请从浏览器地址栏复制链接', 'error')
    }
  }

  const openGuidance = useMemo(() => guidance.filter(g => g.status === 'open'), [guidance])
  const resolvedGuidance = useMemo(() => guidance.filter(g => g.status === 'resolved'), [guidance])

  const canvasPins = useMemo<CanvasGuidancePin[]>(() => {
    if (isHistoricalView || compareOpen) return []
    const pinned: CanvasGuidancePin[] = []
    let num = 1
    for (const g of guidance) {
      if (!g.rect) continue
      pinned.push({
        id: g.id,
        num: num++,
        rect: g.rect,
        comment: g.comment,
        status: g.status,
        active: activePinId === g.id,
      })
    }
    return pinned
  }, [guidance, activePinId, isHistoricalView, compareOpen])

  const liveElapsedSec = liveStatus ? Math.max(0, Math.floor((nowTick - liveStatus.startedAt) / 1000)) : 0
  const activeBannerStep = selectedActivity ?? activities[0] ?? null

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-[var(--surface-canvas)] text-[var(--ink-primary)]">
      {/* 44px Figma Studio UI3 实时协作导演台顶栏 */}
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

        <span className="hidden sm:inline text-xs font-medium text-[var(--ink-primary)] truncate max-w-[180px]">
          {displayedState?.title || (isEn ? 'Loading resume…' : '加载简历中…')}
        </span>

        {/* 中心实时状态胶囊：正在执行什么 / 回放态 / 实时监听中 */}
        <div className="flex-1 flex items-center justify-center min-w-0">
          {liveStatus || dispatchingAi ? (
            <div className="inline-flex items-center gap-1.5 h-6 px-2.5 rounded-full border border-[var(--brand-ring)] bg-[var(--accent-soft)] text-[11px] font-medium text-[var(--accent-fg)] max-w-full">
              <span className="w-2 h-2 rounded-full bg-[var(--accent-fg)] animate-pulse shrink-0" />
              <span className="truncate">
                {dispatchingAi
                  ? aiStreamNote || (isEn ? 'Built-in AI is applying your feedback…' : '内置多模态 AI 正在按指导现场修改…')
                  : isEn
                    ? `Agent running: ${liveStatus?.label}${liveStatus?.detail ? ` · ${liveStatus.detail}` : ''} (${liveElapsedSec}s)`
                    : `Agent 正在执行：${liveStatus?.label}${liveStatus?.detail ? ` · ${liveStatus.detail}` : ''} (${liveElapsedSec}s)`}
              </span>
            </div>
          ) : isHistoricalView || compareOpen ? (
            <div className="inline-flex items-center gap-2 h-6 px-2.5 rounded-full border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] text-[11px] font-medium text-[var(--status-warning-fg)]">
              <span className="truncate">
                {compareOpen
                  ? isEn
                    ? 'Visual Compare Mode'
                    : '阶段视觉对比模式'
                  : isEn
                    ? `Viewing step ${selectedReplayIndex + 1} / ${playbackTrack.length}`
                    : `正在回看第 ${selectedReplayIndex + 1} / ${playbackTrack.length} 阶段`}
              </span>
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false)
                  setCompareOpen(false)
                  setSelectedActivityId(null)
                  setSelectedStageId(null)
                }}
                className="underline font-semibold cursor-pointer shrink-0"
              >
                {isEn ? 'Back to LIVE' : '回到实时 LIVE'}
              </button>
            </div>
          ) : (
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
              <span className="truncate">
                {status === 'live'
                  ? isEn
                    ? `Live · rev #${rev}`
                    : `实时监听中 · rev #${rev}`
                  : status === 'paused'
                    ? isEn
                      ? 'Paused in background'
                      : '后台已暂停（切回即同步）'
                    : status === 'error'
                      ? isEn
                        ? 'Disconnected'
                        : '连接已断开'
                      : isEn
                        ? 'Syncing live stream…'
                        : '连接实时流…'}
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {pageMetrics && !compareOpen && (
            <span className="hidden 2xl:inline-flex items-center h-7 px-2 rounded-[var(--radius-md)] bg-[var(--surface-subtle)] font-studio-mono text-[11px] text-[var(--ink-secondary)]">
              {PAPER_DIMENSIONS[resolvePaperSize(paperOpts, seed)].label} · {pageMetrics.pageCount}
              {displayedState?.targetPages ? `/${displayedState.targetPages}` : ''} {isEn ? 'p' : '页'}
            </span>
          )}

          {canControl && snap && !compareOpen && (
            <Button
              variant="secondary"
              size="sm"
              icon="box-select"
              onClick={() => {
                setSelectedActivityId(null)
                setSelectedStageId(null)
                setIsPlaying(false)
                previewRef.current?.setBoxSelectMode?.(true)
              }}
            >
              <span className="hidden lg:inline">{isEn ? 'Pin Feedback' : '框选指导'}</span>
            </Button>
          )}

          {compareStages.length >= 2 && (
            <Button
              variant={compareOpen ? 'accent' : 'secondary'}
              size="sm"
              icon="git-compare"
              onClick={() => {
                if (compareOpen) setCompareOpen(false)
                else openStepCompare(selectedActivity)
              }}
            >
              <span className="hidden md:inline">{isEn ? 'Compare' : '效果对比'}</span>
            </Button>
          )}

          <Button
            variant={sidebarOpen ? 'accent' : 'secondary'}
            size="sm"
            icon="history"
            onClick={() => setSidebarOpen(v => !v)}
          >
            <span className="hidden sm:inline">{isEn ? 'Director' : '导演栏'}</span>
            <span className="font-studio-mono text-[10.5px] opacity-85">
              {activities.length}
              {openGuidance.length > 0 ? ` · ${openGuidance.length}${isEn ? ' open' : '评'}` : ''}
            </span>
          </Button>

          <IconButton
            icon="link"
            label={isEn ? 'Copy live watch link' : '复制当前实时观摩链接'}
            size="sm"
            onClick={() => void copyWatchUrl()}
          />

          <IconButton
            icon={dark ? 'sun' : 'moon'}
            label={dark ? (isEn ? 'Light canvas' : '切换浅色画布') : isEn ? 'Dark canvas' : '切换深色画布'}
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
                  <span className="hidden xl:inline">{isEn ? 'Export' : '导出'}</span>
                </Button>
              )}
              items={[
                { id: 'print', label: isEn ? 'Print / Vector PDF' : '矢量打印 / 导出 PDF', icon: 'printer', onSelect: printPdf },
                { id: 'pdf', label: isEn ? 'Cloud HD PDF' : '云端高清 PDF', icon: 'download', onSelect: () => void exportCloud('pdf') },
                { id: 'docx', label: isEn ? 'Editable Word (.docx)' : '导出可编辑 Word (.docx)', icon: 'file-text', onSelect: () => void exportDocx() },
                { id: 'png', label: isEn ? 'Cloud HD PNG' : '导出高清 PNG', icon: 'image', onSelect: () => void exportCloud('png') },
                { id: 'md', label: isEn ? 'Download Markdown (.md)' : '下载 Markdown (.md)', icon: 'file-text', dividerBefore: true, onSelect: exportMarkdown },
              ]}
            />
          )}

          <Button variant="primary" size="sm" icon="edit" onClick={() => navigate({ page: 'editor', resumeId })}>
            <span className="hidden sm:inline">{isEn ? 'Open in Editor' : '进入编辑器接管'}</span>
            <span className="sm:hidden">{isEn ? 'Edit' : '接管'}</span>
          </Button>
        </div>
      </header>

      {/* 主区域：实时画布 / 视觉效果对比 + 底部电影式时间轴 + 右侧导演栏 */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        <main className="flex-1 min-w-0 h-full flex flex-col overflow-hidden">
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
          ) : !displayedState ? (
            <div className="max-w-2xl mx-auto mt-12 px-6 space-y-4 w-full">
              <Skeleton className="h-8 w-56" />
              <Skeleton className="h-[520px] w-full" />
            </div>
          ) : compareOpen ? (
            <div className="flex-1 min-h-0 overflow-hidden">
              <LiveVisualCompare
                stages={compareStages}
                leftStageId={compareLeftId}
                rightStageId={compareRightId}
                fallbackPhoto={snap?.photo || ''}
                onChangeLeft={setCompareLeftId}
                onChangeRight={setCompareRightId}
                onClose={() => setCompareOpen(false)}
              />
            </div>
          ) : (
            <>
              {/* 本步变动速览浮条（直观展示刚发生了什么修改，并一键进入前后视觉对比或撤回此步） */}
              {activeBannerStep && (
                <div className="px-3 py-1.5 border-b border-[var(--border-default)] bg-[var(--surface-card)]/95 flex items-center justify-between gap-2 flex-wrap shrink-0 text-xs">
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <Badge tone={ACTION_META[activeBannerStep.action]?.tone ?? 'neutral'}>
                      {ACTION_META[activeBannerStep.action]?.label ?? activeBannerStep.action}
                    </Badge>
                    <span className="font-medium text-[var(--ink-primary)] truncate">
                      {activeBannerStep.summary}
                    </span>
                    {activeBannerStep.diffStats && (
                      <span className="hidden sm:inline-flex items-center gap-1 font-studio-mono text-[10.5px] px-1.5 py-0.5 rounded bg-[var(--surface-subtle)] border border-[var(--border-default)] shrink-0">
                        {activeBannerStep.diffStats.addedLines > 0 && (
                          <span className="text-[var(--status-success-fg)]">+{activeBannerStep.diffStats.addedLines}</span>
                        )}
                        {activeBannerStep.diffStats.removedLines > 0 && (
                          <span className="text-[var(--status-danger-fg)]">-{activeBannerStep.diffStats.removedLines}</span>
                        )}
                        {activeBannerStep.diffStats.styleChanges.slice(0, 2).map(tag => (
                          <span key={tag} className="text-[var(--accent-fg)]">
                            {tag}
                          </span>
                        ))}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {activeBannerStep.beforeState && (
                      <button
                        type="button"
                        onClick={() => openStepCompare(activeBannerStep)}
                        className="inline-flex items-center gap-1 h-6 px-2 rounded-[var(--radius-sm)] border border-[var(--brand-ring)]/50 bg-[var(--accent-soft)]/60 hover:bg-[var(--accent-soft)] text-[11px] font-medium text-[var(--accent-fg)] cursor-pointer transition-colors"
                      >
                        <Icon name="git-compare" size={11.5} />
                        <span>对比本步前后效果</span>
                      </button>
                    )}
                    {canControl && activeBannerStep.beforeState && !activeBannerStep.revertedAt && (
                      <button
                        type="button"
                        disabled={revertingId === activeBannerStep.id}
                        onClick={() => void handleRevertStep(activeBannerStep, 'cherry-pick')}
                        className="inline-flex items-center gap-1 h-6 px-2 rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--surface-card)] hover:border-[var(--status-danger-border)] hover:text-[var(--status-danger-fg)] text-[11px] font-medium text-[var(--ink-secondary)] cursor-pointer transition-colors disabled:opacity-50"
                      >
                        <Icon name="undo" size={11.5} />
                        <span>{revertingId === activeBannerStep.id ? '撤回中…' : '撤回此步'}</span>
                      </button>
                    )}
                  </div>
                </div>
              )}

              <div className="flex-1 min-h-0 overflow-hidden">
                <PreviewPane
                  ref={previewRef}
                  md={displayedState.contentMd}
                  skinCss={skinHref(meta?.slug ?? tplId)}
                  seed={seed}
                  opts={paperOpts}
                  autoFit={autoFit}
                  photo={displayedState.photo || snap?.photo || ''}
                  targetPages={displayedState.targetPages}
                  templateName={meta?.name ?? tplId}
                  highlightLines={pulseLines}
                  highlightKey={pulseKey}
                  onMetrics={setPageMetrics}
                  onZoomChange={setZoom}
                  onUserZoomChange={handleUserZoomChange}
                  onQuoteToAgent={
                    canControl
                      ? quote => {
                          setSelectedActivityId(null)
                          setSelectedStageId(null)
                          setPendingBox({ quote, comment: '' })
                        }
                      : undefined
                  }
                  boxSelectLabel="框选指出问题"
                  guidancePins={canvasPins}
                  onSelectGuidancePin={pinId => {
                    setActivePinId(pinId)
                    setSidebarOpen(true)
                    setSidebarTab('guidance')
                  }}
                />
              </div>

              {/* 底部电影式时间轴回放控制条 */}
              {playbackTrack.length > 0 && (
                <div className="h-11 px-3 border-t border-[var(--border-default)] bg-[var(--surface-card)] flex items-center gap-2.5 shrink-0 text-xs">
                  <div className="flex items-center gap-1 shrink-0">
                    <IconButton
                      icon="skip-back"
                      label="上一步"
                      size="sm"
                      disabled={selectedReplayIndex <= 0}
                      onClick={() => {
                        setIsPlaying(false)
                        stepToIndex(selectedReplayIndex - 1)
                      }}
                    />
                    <Button
                      variant={isPlaying ? 'accent' : 'secondary'}
                      size="sm"
                      icon={isPlaying ? 'pause' : 'play'}
                      onClick={() => {
                        if (isPlaying) {
                          setIsPlaying(false)
                        } else {
                          setCompareOpen(false)
                          if (!isHistoricalView || selectedReplayIndex >= playbackTrack.length - 1) {
                            stepToIndex(0)
                          }
                          setIsPlaying(true)
                        }
                      }}
                    >
                      <span>{isPlaying ? '暂停' : '播放轨迹'}</span>
                    </Button>
                    <IconButton
                      icon="skip-forward"
                      label="下一步"
                      size="sm"
                      disabled={!isHistoricalView || selectedReplayIndex >= playbackTrack.length - 1}
                      onClick={() => {
                        setIsPlaying(false)
                        if (selectedReplayIndex + 1 >= playbackTrack.length - 1) {
                          setSelectedActivityId(null)
                          setSelectedStageId(null)
                        } else {
                          stepToIndex(selectedReplayIndex + 1)
                        }
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => setPlaySpeed(s => (s === 1 ? 2 : 1))}
                      title="切换回放倍速"
                      className="h-6 px-1.5 rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--surface-subtle)] font-studio-mono text-[10.5px] font-semibold text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer"
                    >
                      {playSpeed}x
                    </button>
                  </div>

                  {/* 进度滑块 */}
                  <div className="flex-1 flex items-center gap-2 min-w-0">
                    <Slider
                      label="拖动回放每一步操作轨迹"
                      min={0}
                      max={Math.max(1, playbackTrack.length - 1)}
                      step={1}
                      value={selectedReplayIndex}
                      onChange={idx => {
                        setIsPlaying(false)
                        if (idx >= playbackTrack.length - 1) {
                          setSelectedActivityId(null)
                          setSelectedStageId(null)
                        } else {
                          stepToIndex(idx)
                        }
                      }}
                      className="flex-1"
                    />
                    <span className="font-studio-mono text-[11px] text-[var(--ink-secondary)] shrink-0">
                      {selectedReplayIndex + 1} / {playbackTrack.length}
                    </span>
                  </div>

                  {isHistoricalView && (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => {
                        setIsPlaying(false)
                        setSelectedActivityId(null)
                        setSelectedStageId(null)
                      }}
                    >
                      回到 LIVE
                    </Button>
                  )}
                </div>
              )}
            </>
          )}
        </main>

        {/* 右侧导演控制台：Tab 1 操作轨迹（含单步 Diff + 效果对比 + 单步撤回） | Tab 2 交互指导（含框选截图钉 + 现场 AI 修改） */}
        {sidebarOpen && (
          <aside
            aria-label="Agent 实时导演控制台"
            className="w-[328px] shrink-0 border-l border-[var(--border-default)] bg-[var(--surface-card)] flex flex-col overflow-hidden"
          >
            <div className="h-10 px-2 border-b border-[var(--border-default)] flex items-center gap-1 shrink-0">
              <div className="flex-1 grid grid-cols-2 gap-0.5 p-0.5 rounded-[var(--radius-md)] bg-[var(--surface-subtle)]">
                <button
                  type="button"
                  aria-pressed={sidebarTab === 'timeline'}
                  onClick={() => setSidebarTab('timeline')}
                  className={`h-6 px-2 rounded-[var(--radius-sm)] text-[11.5px] font-medium cursor-pointer transition-colors inline-flex items-center justify-center gap-1 ${
                    sidebarTab === 'timeline'
                      ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] border border-[var(--border-default)] font-semibold'
                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  <Icon name="history" size={12} />
                  <span>{isEn ? 'Trail' : '操作轨迹'}</span>
                  <span className="font-studio-mono text-[10px] opacity-75">{activities.length}</span>
                </button>
                <button
                  type="button"
                  aria-pressed={sidebarTab === 'guidance'}
                  onClick={() => setSidebarTab('guidance')}
                  className={`h-6 px-2 rounded-[var(--radius-sm)] text-[11.5px] font-medium cursor-pointer transition-colors inline-flex items-center justify-center gap-1 ${
                    sidebarTab === 'guidance'
                      ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)] border border-[var(--brand-ring)]/50 font-semibold'
                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  <Icon name="comment" size={12} />
                  <span>{isEn ? 'Feedback' : '交互指导'}</span>
                  {openGuidance.length > 0 && (
                    <span className="px-1 rounded-full bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)] font-studio-mono text-[9.5px] leading-4">
                      {openGuidance.length}
                    </span>
                  )}
                </button>
              </div>
              <IconButton icon="x" label="收起导演栏" size="sm" onClick={() => setSidebarOpen(false)} />
            </div>

            {sidebarTab === 'timeline' ? (
              <div className="flex-1 overflow-y-auto p-3 space-y-2">
                {activities.length === 0 ? (
                  <div className="py-10 text-center space-y-1.5 text-xs text-[var(--ink-muted)]">
                    <Icon name="sparkles" size={18} className="mx-auto text-[var(--accent-fg)]" />
                    <p>等待 Agent 发起第一次修改…</p>
                    <p className="text-[11px]">每次操作都会保存前后视觉快照，支持过程回放、效果对比与单步撤回。</p>
                  </div>
                ) : (
                  activities.map((item, idx) => {
                    const metaTag = ACTION_META[item.action] ?? { label: item.action, tone: 'neutral' as const }
                    const isSelected = selectedActivityId === item.id || (selectedActivityId === null && idx === 0)
                    const hasSnapshot = Boolean(item.beforeState || item.afterState)
                    const diffExpanded = expandedDiffId === item.id
                    const inlineDiffRows =
                      diffExpanded && item.beforeState && item.afterState
                        ? compactDiffLines(computeSimpleLineDiff(item.beforeState.contentMd, item.afterState.contentMd, 200))
                        : []

                    return (
                      <div
                        key={item.id}
                        className={`rounded-[var(--radius-md)] border p-2.5 space-y-1.5 transition-colors ${
                          isSelected
                            ? 'border-[var(--brand-ring)] bg-[var(--accent-soft)]/30'
                            : 'border-[var(--border-default)] bg-[var(--surface-subtle)]/45 hover:border-[var(--border-strong)]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                            <Badge tone={metaTag.tone}>{metaTag.label}</Badge>
                            <span className="text-[10.5px] text-[var(--ink-muted)]">
                              {item.actor === 'agent' ? 'Agent' : '网页'}
                            </span>
                            {item.revertedAt && <Badge tone="warning">已撤回</Badge>}
                          </div>
                          <span className="font-studio-mono text-[10px] text-[var(--ink-muted)] shrink-0">
                            {formatClock(item.createdAt)}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            if (hasSnapshot) {
                              setCompareOpen(false)
                              setIsPlaying(false)
                              setSelectedStageId(null)
                              setSelectedActivityId(idx === 0 ? null : item.id)
                            }
                            if (item.changedLines.length > 0) {
                              setPulseLines(item.changedLines)
                              setPulseKey(k => k + 1)
                            }
                          }}
                          className="w-full text-left text-xs text-[var(--ink-primary)] leading-snug break-words cursor-pointer hover:text-[var(--accent-fg)] transition-colors"
                        >
                          {item.summary || metaTag.label}
                        </button>

                        {/* 变动行统计与样式标签 */}
                        {item.diffStats && (
                          <div className="flex items-center gap-1 flex-wrap text-[10px]">
                            {(item.diffStats.addedLines > 0 || item.diffStats.removedLines > 0) && (
                              <span className="font-studio-mono px-1.5 py-0.5 rounded bg-[var(--surface-card)] border border-[var(--border-default)]">
                                <span className="text-[var(--status-success-fg)]">+{item.diffStats.addedLines}</span>
                                <span className="mx-0.5 text-[var(--ink-muted)]">/</span>
                                <span className="text-[var(--status-danger-fg)]">-{item.diffStats.removedLines}</span>
                              </span>
                            )}
                            {item.diffStats.templateChanged && (
                              <span className="px-1.5 py-0.5 rounded bg-[var(--accent-soft)] text-[var(--accent-fg)]">
                                换肤
                              </span>
                            )}
                            {item.diffStats.styleChanges.slice(0, 3).map(st => (
                              <span
                                key={st}
                                className="px-1.5 py-0.5 rounded bg-[var(--surface-card)] border border-[var(--border-default)] text-[var(--ink-secondary)]"
                              >
                                {st}
                              </span>
                            ))}
                          </div>
                        )}

                        {item.changedLines.length > 0 && (
                          <div className="flex items-center gap-1 flex-wrap">
                            {item.changedLines.slice(0, 5).map(ln => (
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
                            {item.changedLines.length > 5 && (
                              <span className="font-studio-mono text-[10px] text-[var(--ink-muted)]">
                                +{item.changedLines.length - 5}
                              </span>
                            )}
                          </div>
                        )}

                        {/* 步骤操作条：看前后效果对比 / 代码 Diff / 单步撤回 */}
                        {hasSnapshot && (
                          <div className="pt-1 flex items-center gap-1.5 flex-wrap border-t border-[var(--border-default)]/60">
                            {item.beforeState && (
                              <button
                                type="button"
                                onClick={() => openStepCompare(item)}
                                className="inline-flex items-center gap-1 h-5 px-1.5 rounded-[var(--radius-sm)] bg-[var(--surface-card)] border border-[var(--border-default)] hover:border-[var(--brand-ring)] hover:text-[var(--accent-fg)] text-[10.5px] font-medium text-[var(--ink-secondary)] cursor-pointer"
                              >
                                <Icon name="git-compare" size={11} />
                                <span>效果对比</span>
                              </button>
                            )}
                            {item.beforeState && item.afterState && (
                              <button
                                type="button"
                                onClick={() => setExpandedDiffId(cur => (cur === item.id ? null : item.id))}
                                className="inline-flex items-center gap-1 h-5 px-1.5 rounded-[var(--radius-sm)] bg-[var(--surface-card)] border border-[var(--border-default)] hover:border-[var(--brand-ring)] hover:text-[var(--accent-fg)] text-[10.5px] font-medium text-[var(--ink-secondary)] cursor-pointer"
                              >
                                <Icon name="code" size={11} />
                                <span>{diffExpanded ? '收起 Diff' : 'Diff'}</span>
                              </button>
                            )}
                            {canControl && item.beforeState && !item.revertedAt && (
                              <button
                                type="button"
                                disabled={revertingId === item.id}
                                onClick={() => void handleRevertStep(item, 'cherry-pick')}
                                className="ml-auto inline-flex items-center gap-1 h-5 px-1.5 rounded-[var(--radius-sm)] bg-[var(--surface-card)] border border-[var(--border-default)] hover:border-[var(--status-danger-border)] hover:text-[var(--status-danger-fg)] text-[10.5px] font-medium text-[var(--ink-secondary)] cursor-pointer disabled:opacity-50"
                              >
                                <Icon name="undo" size={11} />
                                <span>{revertingId === item.id ? '撤回中…' : '撤回此步'}</span>
                              </button>
                            )}
                          </div>
                        )}

                        {/* 行内展开的紧凑 Diff */}
                        {diffExpanded && (
                          <div className="mt-1.5 rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--surface-card)] overflow-hidden font-studio-mono text-[10.5px] leading-[1.55] max-h-48 overflow-y-auto">
                            {inlineDiffRows.length === 0 ? (
                              <div className="p-2 text-[var(--ink-muted)]">仅调整了样式/模板属性，正文文字无变动。</div>
                            ) : (
                              inlineDiffRows.map((row, ri) =>
                                row.kind === 'ellipsis' ? (
                                  <div key={ri} className="px-2 py-0.5 text-[var(--ink-muted)] bg-[var(--surface-subtle)]">
                                    … 省略 {row.skipped} 行 …
                                  </div>
                                ) : (
                                  <div
                                    key={ri}
                                    className={`px-2 py-0.5 whitespace-pre-wrap break-all ${
                                      row.kind === 'add'
                                        ? 'bg-[var(--status-success-bg)]/80 text-[var(--status-success-fg)]'
                                        : row.kind === 'del'
                                          ? 'bg-[var(--status-danger-bg)]/80 text-[var(--status-danger-fg)] line-through'
                                          : 'text-[var(--ink-secondary)]'
                                    }`}
                                  >
                                    {row.kind === 'add' ? '+ ' : row.kind === 'del' ? '- ' : '  '}
                                    {row.text}
                                  </div>
                                ),
                              )
                            )}
                          </div>
                        )}
                      </div>
                    )
                  })
                )}
              </div>
            ) : (
              /* Tab 2: 交互指导队列（框选定位钉 + 现场 AI 派单 + 外部 MCP 同步） */
              <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
                <div className="p-3 border-b border-[var(--border-default)] bg-[var(--surface-subtle)]/40 space-y-2 shrink-0">
                  {!canControl ? (
                    <div className="text-[11.5px] text-[var(--ink-secondary)] space-y-2">
                      <p>当前为只读分享视角。登录简历所属账号即可在画布框选指出问题、提交指导意见并单步撤回。</p>
                      <Button variant="primary" size="sm" className="w-full" onClick={() => login()}>
                        登录激活导演控制权
                      </Button>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center gap-1.5">
                        <Button
                          variant="accent"
                          size="sm"
                          icon="box-select"
                          className="flex-1"
                          onClick={() => {
                            setCompareOpen(false)
                            setSelectedActivityId(null)
                            setSelectedStageId(null)
                            previewRef.current?.setBoxSelectMode?.(true)
                          }}
                        >
                          在画布框选指出问题
                        </Button>
                        {openGuidance.length > 0 && (
                          <Button
                            variant="primary"
                            size="sm"
                            icon="sparkles"
                            loading={dispatchingAi}
                            onClick={() => void dispatchGuidanceToBuiltinAi(openGuidance)}
                          >
                            AI 全部改 ({openGuidance.length})
                          </Button>
                        )}
                      </div>
                      {openGuidance.length > 0 && (
                        <button
                          type="button"
                          onClick={() => void copyGuidancePromptForExternal(openGuidance)}
                          className="w-full h-6 px-2 rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--surface-card)] hover:border-[var(--brand-ring)] hover:text-[var(--accent-fg)] text-[11px] text-[var(--ink-secondary)] inline-flex items-center justify-center gap-1 cursor-pointer transition-colors"
                        >
                          <Icon name="copy" size={11.5} />
                          <span>复制全部指导给外部 MCP Agent（Codex / Claude）</span>
                        </button>
                      )}
                    </>
                  )}
                </div>

                {dispatchingAi && (
                  <div className="px-3 py-2 border-b border-[var(--brand-ring)]/40 bg-[var(--accent-soft)]/50 text-[11.5px] text-[var(--accent-fg)] flex items-center gap-2 shrink-0">
                    <span className="w-2 h-2 rounded-full bg-[var(--accent-fg)] animate-pulse shrink-0" />
                    <span className="truncate">{aiStreamNote || '多模态 AI 正在按指导意见现场修改…'}</span>
                  </div>
                )}

                <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
                  {openGuidance.length === 0 && resolvedGuidance.length === 0 ? (
                    <div className="py-10 text-center space-y-2 text-xs text-[var(--ink-muted)]">
                      <Icon name="box-select" size={20} className="mx-auto text-[var(--accent-fg)]" />
                      <p className="font-medium text-[var(--ink-secondary)]">还没有画布指导意见</p>
                      <p className="text-[11px] leading-relaxed">
                        点击上方「在画布框选指出问题」，直接在 A4 纸张上圈出不满意的模块或样式写下意见；外部 MCP Agent 会自动收到，也可一键让内置多模态 AI 现场改好。
                      </p>
                    </div>
                  ) : (
                    <>
                      {openGuidance.map((g, idx) => (
                        <div
                          key={g.id}
                          className={`rounded-[var(--radius-md)] border p-2.5 space-y-2 transition-colors ${
                            activePinId === g.id
                              ? 'border-[var(--brand-ring)] bg-[var(--accent-soft)]/30'
                              : 'border-[var(--border-default)] bg-[var(--surface-card)]'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setActivePinId(g.id)
                                if (g.lineStart) {
                                  setPulseLines([g.lineStart - 1])
                                  setPulseKey(k => k + 1)
                                }
                              }}
                              className="flex items-center gap-1.5 min-w-0 text-left cursor-pointer"
                            >
                              <span className="w-4 h-4 rounded-full bg-[var(--accent-fg)] text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                                {idx + 1}
                              </span>
                              <span className="text-[11.5px] font-semibold text-[var(--ink-primary)] truncate">
                                {g.sectionTitle || (g.kind === 'region' ? '画布框选区域' : '全局指导')}
                              </span>
                              {g.lineStart && (
                                <span className="font-studio-mono text-[10px] text-[var(--accent-fg)] shrink-0">
                                  L{g.lineStart}
                                  {g.lineEnd && g.lineEnd > g.lineStart ? `-L${g.lineEnd}` : ''}
                                </span>
                              )}
                            </button>
                            <span className="font-studio-mono text-[10px] text-[var(--ink-muted)] shrink-0">
                              {formatClock(g.createdAt)}
                            </span>
                          </div>

                          {g.imageDataUrl && (
                            <img
                              src={g.imageDataUrl}
                              alt="框选区域截图"
                              className="w-full max-h-24 object-contain rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-white"
                            />
                          )}

                          <p className="text-xs text-[var(--ink-primary)] leading-relaxed break-words">{g.comment}</p>

                          {g.cssHint && (
                            <div className="text-[10px] font-studio-mono text-[var(--ink-muted)] truncate" title={g.cssHint}>
                              样式：{g.cssHint}
                            </div>
                          )}

                          {canControl && (
                            <div className="pt-1 border-t border-[var(--border-default)]/60 flex items-center gap-1.5 flex-wrap">
                              <button
                                type="button"
                                disabled={dispatchingAi}
                                onClick={() => void dispatchGuidanceToBuiltinAi([g])}
                                className="inline-flex items-center gap-1 h-5 px-2 rounded-[var(--radius-sm)] bg-[var(--accent-soft)] text-[var(--accent-fg)] hover:bg-[var(--brand-ring)]/25 text-[10.5px] font-semibold cursor-pointer disabled:opacity-50"
                              >
                                <Icon name="sparkles" size={11} />
                                <span>AI 立即改这条</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => void copyGuidancePromptForExternal([g])}
                                className="inline-flex items-center gap-1 h-5 px-1.5 rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--surface-card)] hover:border-[var(--brand-ring)] text-[10.5px] text-[var(--ink-secondary)] cursor-pointer"
                              >
                                <Icon name="copy" size={10.5} />
                                <span>复制</span>
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  const up = await api
                                    .updateLiveGuidance(resumeId, g.id, { status: 'resolved' })
                                    .catch(() => null)
                                  if (up) setGuidance(prev => prev.map(x => (x.id === g.id ? up : x)))
                                }}
                                className="ml-auto inline-flex items-center gap-0.5 h-5 px-1.5 rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--surface-card)] hover:text-[var(--status-success-fg)] text-[10.5px] text-[var(--ink-secondary)] cursor-pointer"
                              >
                                <Icon name="check" size={10.5} />
                                <span>已解决</span>
                              </button>
                              <button
                                type="button"
                                aria-label="删除指导"
                                onClick={async () => {
                                  await api.deleteLiveGuidance(resumeId, g.id).catch(() => {})
                                  setGuidance(prev => prev.filter(x => x.id !== g.id))
                                }}
                                className="h-5 w-5 rounded-[var(--radius-sm)] flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--status-danger-fg)] cursor-pointer"
                              >
                                <Icon name="trash" size={11} />
                              </button>
                            </div>
                          )}
                        </div>
                      ))}

                      {resolvedGuidance.length > 0 && (
                        <div className="pt-2 space-y-1.5">
                          <div className="text-[10.5px] font-semibold text-[var(--ink-muted)]">
                            已解决 ({resolvedGuidance.length})
                          </div>
                          {resolvedGuidance.map(g => (
                            <div
                              key={g.id}
                              className="rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-subtle)]/50 p-2 space-y-1 opacity-80"
                            >
                              <div className="flex items-center justify-between gap-2 text-[11px]">
                                <span className="inline-flex items-center gap-1 text-[var(--status-success-fg)] font-medium truncate">
                                  <Icon name="check-circle" size={12} />
                                  <span className="truncate">{g.sectionTitle || '指导意见'}</span>
                                </span>
                                {canControl && (
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      await api.deleteLiveGuidance(resumeId, g.id).catch(() => {})
                                      setGuidance(prev => prev.filter(x => x.id !== g.id))
                                    }}
                                    className="text-[var(--ink-muted)] hover:text-[var(--status-danger-fg)] cursor-pointer"
                                  >
                                    <Icon name="trash" size={11} />
                                  </button>
                                )}
                              </div>
                              <p className="text-[11px] text-[var(--ink-secondary)] line-through">{g.comment}</p>
                              {g.resolutionNote && (
                                <p className="text-[10.5px] text-[var(--status-success-fg)]">{g.resolutionNote}</p>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </div>

                {/* 底部快捷全局指导输入框 */}
                {canControl && (
                  <div className="p-2.5 border-t border-[var(--border-default)] bg-[var(--surface-card)] space-y-1.5 shrink-0">
                    <Textarea
                      aria-label="输入全局指导意见"
                      rows={2}
                      placeholder="输入问题或修改意见（如：整体层次偏素，给每个模块加精致卡片边框）…"
                      value={generalNote}
                      onChange={e => setGeneralNote(e.target.value)}
                      className="text-xs"
                    />
                    <div className="flex items-center justify-end gap-1.5">
                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={!generalNote.trim() || savingGuidance}
                        onClick={() => void submitGeneralGuidance(false)}
                      >
                        留给外部 Agent
                      </Button>
                      <Button
                        variant="primary"
                        size="sm"
                        icon="sparkles"
                        disabled={!generalNote.trim() || savingGuidance || dispatchingAi}
                        onClick={() => void submitGeneralGuidance(true)}
                      >
                        提交并立即改
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="px-3 py-2 border-t border-[var(--border-default)] text-[10.5px] text-[var(--ink-muted)] flex items-center justify-between shrink-0">
              <span className="font-studio-mono">
                {status === 'loading' && !snap
                  ? '同步中…'
                  : `rev #${rev}${lastUpdatedAt ? ` · ${formatClock(lastUpdatedAt)}` : ''}`}
              </span>
              <span>
                {status === 'loading' && !snap
                  ? '正在加载实时快照…'
                  : canControl
                    ? '导演控制态 · 1.2s 同步'
                    : '只读观摩态 · 1.2s 同步'}
              </span>
            </div>
          </aside>
        )}
      </div>

      {/* 画布框选后弹出的交互指导提交弹窗 */}
      <Dialog
        open={Boolean(pendingBox)}
        onClose={() => {
          if (!savingGuidance) setPendingBox(null)
        }}
        title="为框选区域添加指导意见"
        description="保存后会在画布留下编号定位钉；外部 MCP Agent 会自动看到该区域截图、行号与样式，也可立即让内置多模态 AI 现场修改。"
        size="md"
      >
        {pendingBox && (
          <div className="space-y-3 text-xs">
            <div className="rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-subtle)]/60 p-2.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-[var(--ink-primary)]">
                  {pendingBox.quote.sectionTitle || '画布框选区域'}
                </span>
                {pendingBox.quote.line && (
                  <Badge tone="accent">
                    L{pendingBox.quote.line}
                    {pendingBox.quote.endLine && pendingBox.quote.endLine > pendingBox.quote.line
                      ? `-L${pendingBox.quote.endLine}`
                      : ''}
                  </Badge>
                )}
              </div>
              {pendingBox.quote.imageDataUrl && (
                <img
                  src={pendingBox.quote.imageDataUrl}
                  alt="框选区域视觉预览"
                  className="w-full max-h-36 object-contain rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-white"
                />
              )}
              {pendingBox.quote.cssHint && (
                <div className="font-studio-mono text-[10.5px] text-[var(--ink-muted)] line-clamp-2">
                  样式上下文：{pendingBox.quote.cssHint}
                </div>
              )}
            </div>

            <div className="space-y-1">
              <label htmlFor="live-box-comment" className="font-semibold text-[var(--ink-primary)]">
                这里有什么问题？希望 Agent 怎么改？
              </label>
              <Textarea
                id="live-box-comment"
                rows={3}
                autoFocus
                placeholder="例如：这里的标题样式太单调，改成柔和圆角底色卡片 + 精炼指标加粗，行距稍微收紧一点…"
                value={pendingBox.comment}
                onChange={e => setPendingBox(prev => (prev ? { ...prev, comment: e.target.value } : null))}
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-1 flex-wrap">
              <Button variant="ghost" size="sm" disabled={savingGuidance} onClick={() => setPendingBox(null)}>
                取消
              </Button>
              <Button
                variant="secondary"
                size="sm"
                loading={savingGuidance}
                disabled={!pendingBox.comment.trim()}
                onClick={() => void submitBoxGuidance(false)}
              >
                保存指导钉（同步外部 MCP）
              </Button>
              <Button
                variant="primary"
                size="sm"
                icon="sparkles"
                loading={savingGuidance}
                disabled={!pendingBox.comment.trim() || dispatchingAi}
                onClick={() => void submitBoxGuidance(true)}
              >
                保存并让内置 AI 立即改
              </Button>
            </div>
          </div>
        )}
      </Dialog>

      {/* 单步精准撤回冲突确认弹窗 */}
      <Dialog
        open={Boolean(conflictModal)}
        onClose={() => setConflictModal(null)}
        title="检测到后续步骤修改了相同区域"
        description={conflictModal?.reason}
        size="sm"
      >
        {conflictModal && (
          <div className="space-y-3 text-xs">
            <Alert tone="warning">
              如果选择「回退至该步之前」，系统会把简历恢复到第 #{conflictModal.activity.id} 步修改前的状态（连同其后的{' '}
              {conflictModal.subsequentCount} 步修改一起回退），同时会自动保存当前快照，随时可再次撤回。
            </Alert>
            <div className="flex items-center justify-end gap-2">
              <Button variant="secondary" size="sm" onClick={() => setConflictModal(null)}>
                保留现状
              </Button>
              <Button
                variant="primary"
                size="sm"
                icon="undo"
                loading={revertingId === conflictModal.activity.id}
                onClick={() => void handleRevertStep(conflictModal.activity, 'rollback-to-before')}
              >
                回退至该步之前
              </Button>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  )
}
