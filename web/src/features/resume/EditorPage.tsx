// 编辑器页：Figma UI3 可拖拽四栏工作台（react-resizable-panels + 实时大纲/母库左栏 + SourceStudio + 点阵 A4 画板 + 右侧属性面板）
import type { ReactCodeMirrorRef } from '@uiw/react-codemirror'
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Group, Panel, Separator } from 'react-resizable-panels'
import type {
  AgentMutation,
  AgentQuoteItem,
  AgentReviewComment,
  AgentSelectionContext,
  MasterSummary,
  ResumeVersion,
  SectionKey,
} from '../../../../shared/types'
import { adaptMarkdownToArchetype, deleteSectionInMarkdown, moveSectionInMarkdown } from '../../../../shared/resumeBlocks'
import { useFeedback } from '../../components/Feedback'
import LoginPromptModal from '../../components/LoginPromptModal'
import ResumeThumb from '../../components/ResumeThumb'
import { api, ApiError } from '../../core/api/client'
import { DEFAULT_TEMPLATE_ID, getTemplateAtsTier } from '../../../../shared/templateCatalogMeta'
import { useAuth } from '../../core/auth'
import { getEditorCopy } from '../../core/editorCopy'
import { useI18n } from '../../core/i18n'
import { lazyWithRetry } from '../../core/lazyWithRetry'
import { dedupeResumeTitle, isLocalId, localStore } from '../../core/localStore'
import { buildRouteUrl } from '../../core/router'
import { syncSingleResumeToCloud } from '../../core/sync'
import { useTheme } from '../../core/theme'
import { useRepo } from '../../core/useRepo'
import { Alert, Button, Drawer, DropdownMenu, Icon, IconButton, Input, Skeleton, Tabs } from '../../design-system'
import MasterLibrary from '../master/MasterLibrary'
import SaveToMasterDialog from '../master/SaveToMasterDialog'
import { composeMd, coverImgSrc, skinHref, SORTED_CATALOG_ENTRIES, templateMeta, type SelItem } from './composer'
import { preloadBaseCss, preloadSkinBundle } from './cssCache'
import CustomCssTabPane from './CustomCssTabPane'
import { computeNextFitStep, createDraftWithQuotaFallback, shouldAutoCompose } from './editorSelection'
import CritiqueShareModal from './CritiqueShareModal'
import EditorToolbar, { type StudioEditMode } from './EditorToolbar'
import {
  canonicalImageKey,
  enumerateInlineImages,
  hasInlineAvatarMarkdown,
  insertMarkdownImage,
  removeMarkdownImageAt,
  replaceImageConfigAt,
  replaceMarkdownImageAt,
  shiftImageConfigsOnDelete,
  shiftImageConfigsOnInsert,
} from './imageMarkdown'
import { insertSnippetIntoMd, type InsertSnippet } from './insertSnippets'
import InspectorPanel from './InspectorPanel'
import { parseMarkdownOutline } from './outline'
import { parseStoredPaperOpts, serializePaperOpts } from './paperOpts'
import PreviewPane, {
  MAX_CANVAS_ZOOM,
  MIN_CANVAS_ZOOM,
  type AvatarMeasuredBox,
  type InlineImageRef,
  type PageMetrics,
  type PreviewHandle,
} from './PreviewPane'
import {
  PAPER_DIMENSIONS,
  resolvePaperSize,
  type AvatarConfig,
  type InlineImageConfig,
  type PaperOptions,
  type PaperViewMode,
} from './renderContract'
import SourceStudioPane from './SourceStudioPane'
import StructuredFormEditor from './StructuredFormEditor'
import { readSavedStudioMode, saveStudioMode } from './studioMode'
import TemplateSubmitDialog from './TemplateSubmitDialog'
import { uploadImageFile, useResumeExport } from './useResumeExport'
import type { AgentLaunchPrompt, AgentWorkspaceCheckpoint } from './AiAgentPanel'
import type { ContentEditorHandle } from './ContentEditor'
import { loadTemplateSeed, useTemplateSeed } from './useTemplateSeed'
import VersionHistoryDrawer from './VersionHistoryDrawer'

const ContentEditor = lazyWithRetry(() => import('./ContentEditor'))
const AiAgentPanel = lazyWithRetry(() => import('./AiAgentPanel'))

const CATALOG_ENTRIES = SORTED_CATALOG_ENTRIES

function readSavedPaperView(): PaperViewMode {
  try {
    const raw = localStorage.getItem('cvkit_paper_view')
    if (raw === 'paged' || raw === 'stitched' || raw === 'infinite') return raw
  } catch {
    // ignore storage access errors
  }
  return 'paged'
}

const waitFrames = () =>
  new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))

function useIsDesktop(): boolean {
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(min-width: 1024px)').matches
      : true,
  )
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return
    const mq = window.matchMedia('(min-width: 1024px)')
    const onChange = (e: MediaQueryListEvent) => setIsDesktop(e.matches)
    setIsDesktop(mq.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])
  return isDesktop
}

export default function EditorPage({
  templateId: initTpl,
  communityTemplateId,
  exampleId,
  masterId: initMasterId,
  masters = [],
  onSelectMaster,
  onMastersChanged,
  resumeId: initRid,
  initialOpenAi = false,
  onDraftCreated,
  onResumeIdChange,
  onBack,
}: {
  templateId: string
  communityTemplateId?: string
  exampleId?: string
  masterId: string
  masters?: MasterSummary[]
  onSelectMaster?: (id: string) => void
  onMastersChanged?: (pref?: string) => void
  resumeId?: string
  initialOpenAi?: boolean
  onDraftCreated?: (id: string) => void
  onResumeIdChange?: (id: string) => void
  onBack: () => void
}) {
  const { status, isAuthed, me, login, refreshMe } = useAuth()
  const repo = useRepo()
  const { toast, confirm } = useFeedback()
  const { dark } = useTheme()
  const { locale, t } = useI18n()
  const isDesktop = useIsDesktop()

  const [tplId, setTplId] = useState(initTpl || DEFAULT_TEMPLATE_ID)
  const tplIdLatestRef = useRef(tplId)
  tplIdLatestRef.current = tplId
  const meta = templateMeta(tplId)
  const isZhUi = locale === 'zh' || locale === 'zh-TW'
  const localizedTplName = isZhUi ? meta?.name ?? tplId : meta?.nameEn || meta?.name || tplId
  const [title, setTitle] = useState(() => localizedTplName || initTpl || getEditorCopy(locale).toolbar.defaultTitle)
  const titleLatestRef = useRef(title)
  titleLatestRef.current = title
  const [activeMasterId, setActiveMasterId] = useState(initMasterId)
  const [md, setMd] = useState('')
  const [formExternalRev, setFormExternalRev] = useState(0)
  const [sels, setSels] = useState<SelItem[]>([])
  const [initSelRefs, setInitSelRefs] = useState<Array<{ itemId: string; variantId: string | null; ord: number }>>([])
  const [pendingRecompose, setPendingRecompose] = useState(false)
  const [editMode, setEditMode] = useState<StudioEditMode>(() => readSavedStudioMode())
  const lastMdSubModeRef = useRef<'md' | 'source'>(editMode === 'source' ? 'source' : 'md')
  const [showCssPane, setShowCssPane] = useState(false)
  const [submitTplOpen, setSubmitTplOpen] = useState(false)
  const [critiqueOpen, setCritiqueOpen] = useState(false)
  const [saveBackDlg, setSaveBackDlg] = useState<{
    open: boolean
    section: SectionKey
    title: string
    contentMd: string
  }>({ open: false, section: 'project', title: '', contentMd: '' })
  const [quotedItems, setQuotedItems] = useState<AgentQuoteItem[]>([])
  const [baselineMd, setBaselineMd] = useState('')
  const baselineCapturedRef = useRef(false)
  const ctplAppliedRef = useRef('')
  const [splitPreview, setSplitPreview] = useState(true)
  const [leftTab, setLeftTab] = useState<'outline' | 'master'>('outline')
  const [mobilePane, setMobilePane] = useState<'form' | 'preview' | 'canvas-edit' | 'md' | 'source' | 'master'>('form')
  const [undoDepth, setUndoDepth] = useState(0)
  const [redoDepth, setRedoDepth] = useState(0)
  const [undoLabel, setUndoLabel] = useState('')
  const [redoLabel, setRedoLabel] = useState('')
  const [editingWatermarkKey, setEditingWatermarkKey] = useState<string | null>(null)
  interface EditorHistoryEntry {
    md: string
    opts: PaperOptions
    tplId: string
    title: string
    label: string
  }
  const undoStackRef = useRef<EditorHistoryEntry[]>([])
  const redoStackRef = useRef<EditorHistoryEntry[]>([])
  const lastUndoAtRef = useRef(0)
  const lastOptsUndoAtRef = useRef(0)
  const mdLatestRef = useRef(md)
  mdLatestRef.current = md
  const [libOpen, setLibOpen] = useState(() =>
    typeof window !== 'undefined' ? readSavedStudioMode() !== 'form' && window.innerWidth >= 1440 : false,
  )
  const [inspectorOpen, setInspectorOpen] = useState(() =>
    typeof window !== 'undefined' ? Boolean(initialOpenAi) || window.innerWidth >= 1120 : true,
  )
  const [rightDockTab, setRightDockTab] = useState<'style' | 'ats' | 'ai'>(() => (initialOpenAi ? 'ai' : 'style'))
  const rightDockTabRef = useRef(rightDockTab)
  rightDockTabRef.current = rightDockTab
  const inspectorOpenRef = useRef(inspectorOpen)
  inspectorOpenRef.current = inspectorOpen
  const [aiPopout, setAiPopout] = useState(false)
  const aiPopoutRef = useRef(aiPopout)
  aiPopoutRef.current = aiPopout
  const rightDockAsideRef = useRef<HTMLElement>(null)
  const [rightDockWidth, setRightDockWidth] = useState(320)
  const [tplDrawerOpen, setTplDrawerOpen] = useState(false)
  const [tplSearch, setTplSearch] = useState('')
  const [tplLayoutFilter, setTplLayoutFilter] = useState<'all' | 'single' | 'sidebar' | 'split' | 'table'>('all')
  const committedTitleRef = useRef(title)

  const [opts, setOpts] = useState<PaperOptions>(() => ({
    zoom: 1,
    color: '',
    paperView: readSavedPaperView(),
  }))
  const optsLatestRef = useRef(opts)
  optsLatestRef.current = opts
  const [autoFitZoom, setAutoFitZoom] = useState(true)
  const [liveZoom, setLiveZoom] = useState(0.75)
  const [targetPages, setTargetPages] = useState<number | null>(() => {
    if (initRid) return null
    const p = templateMeta(initTpl ?? 'fg_26_cn_tech_senior')?.pages
    return typeof p === 'number' && p >= 2 ? p : null
  })
  const targetPagesLatestRef = useRef(targetPages)
  targetPagesLatestRef.current = targetPages
  const [pageMetrics, setPageMetrics] = useState<PageMetrics | null>(null)
  const [fitting, setFitting] = useState(false)
  const [fitHint, setFitHint] = useState('')
  const { seed, error: seedError } = useTemplateSeed(tplId)
  const preview = useRef<PreviewHandle>(null)
  const cmRef = useRef<ReactCodeMirrorRef>(null)
  const contentEditorRef = useRef<ContentEditorHandle>(null)
  const [formFocusSection, setFormFocusSection] = useState<{ idx: number; title?: string; seq: number } | null>(null)
  const avatarPickerRef = useRef<HTMLInputElement>(null)
  const inlineReplacePickerRef = useRef<HTMLInputElement>(null)
  const pendingInlineReplaceRef = useRef<InlineImageRef | null>(null)
  const [photo, setPhoto] = useState('')
  const [avatarBox, setAvatarBox] = useState<AvatarMeasuredBox | null>(null)
  const extrasRef = useRef<Record<string, string>>({})
  const [rid, setRid] = useState<string | undefined>(initRid)
  const ridRef = useRef(rid)
  ridRef.current = rid
  const [aiOpen, setAiOpen] = useState(() => Boolean(initialOpenAi))
  const aiOpenRef = useRef(aiOpen)
  aiOpenRef.current = aiOpen
  const [aiMounted, setAiMounted] = useState(() => Boolean(initialOpenAi))
  const [targetJd, setTargetJd] = useState('')
  const [scenarioId, setScenarioId] = useState(() => {
    try {
      return localStorage.getItem(`cvkit_scenario:${initRid || initTpl || 'default'}`) || ''
    } catch {
      return ''
    }
  })
  const [personas, setPersonas] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(`cvkit_personas:${initRid || initTpl || 'default'}`)
      const arr = raw ? (JSON.parse(raw) as unknown) : []
      return Array.isArray(arr) ? arr.filter((x): x is string => typeof x === 'string') : []
    } catch {
      return []
    }
  })
  const [reviewComments, setReviewComments] = useState<AgentReviewComment[]>(() => {
    try {
      const raw = localStorage.getItem(`cvkit_comments:${initRid || initTpl || 'default'}`)
      const arr = raw ? (JSON.parse(raw) as unknown) : []
      return Array.isArray(arr) ? (arr as AgentReviewComment[]) : []
    } catch {
      return []
    }
  })
  const [agentLaunch, setAgentLaunch] = useState<AgentLaunchPrompt | null>(null)
  const [showImportRescue, setShowImportRescue] = useState(false)
  const [histOpen, setHistOpen] = useState(false)
  const [hist, setHist] = useState<ResumeVersion[]>([])
  const [histPreviewVer, setHistPreviewVer] = useState<ResumeVersion | null>(null)
  const [saveErr, setSaveErr] = useState('')
  const [syncingOne, setSyncingOne] = useState(false)
  const [loginPrompt, setLoginPrompt] = useState<{ open: boolean; reason?: string }>({ open: false })
  const [liveHighlightLines, setLiveHighlightLines] = useState<number[]>([])
  const [liveHighlightKey, setLiveHighlightKey] = useState(0)
  const liveRevRef = useRef<number | undefined>(undefined)
  const liveUpdatedAtRef = useRef<number | undefined>(undefined)
  const liveSeededRef = useRef(false)

  const dirtyRef = useRef(false)
  const optsDirtyRef = useRef(false)
  const mdSaveSeqRef = useRef(0)
  const optsSaveSeqRef = useRef(0)
  const manualEditRef = useRef(false)
  const createdRef = useRef(false)
  const hydratedRef = useRef(!initRid)
  const hydratedIdRef = useRef<string | undefined>(undefined)
  const saveTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const optsTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  const outlineNodes = useMemo(() => parseMarkdownOutline(md), [md])

  useEffect(() => {
    baselineCapturedRef.current = false
    setBaselineMd('')
    undoStackRef.current = []
    redoStackRef.current = []
    setUndoDepth(0)
    setRedoDepth(0)
    setUndoLabel('')
    setRedoLabel('')
  }, [initRid, communityTemplateId])

  useEffect(() => {
    if (!baselineCapturedRef.current && md.trim().length > 0) {
      baselineCapturedRef.current = true
      setBaselineMd(md)
    }
  }, [md])

  const { exporting, exportCloud, exportDualPdf, exportMarkdown, exportDocx, printPdf } = useResumeExport({
    md,
    tplId,
    meta,
    seed,
    title,
    opts,
    photo,
    targetPages,
    isPro: Boolean(isAuthed && me?.isPro),
    previewRef: preview,
  })

  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (dirtyRef.current || optsDirtyRef.current) {
        e.preventDefault()
        e.returnValue = ''
      }
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [])

  useEffect(() => {
    void preloadBaseCss()
  }, [])

  useEffect(() => {
    if (aiOpen) setAiMounted(true)
  }, [aiOpen])

  const metaStorageKey = rid || `tpl:${tplId}`
  useEffect(() => {
    try {
      if (scenarioId) localStorage.setItem(`cvkit_scenario:${metaStorageKey}`, scenarioId)
      else localStorage.removeItem(`cvkit_scenario:${metaStorageKey}`)
    } catch {
      // ignore
    }
  }, [metaStorageKey, scenarioId])

  useEffect(() => {
    try {
      if (personas.length) localStorage.setItem(`cvkit_personas:${metaStorageKey}`, JSON.stringify(personas))
      else localStorage.removeItem(`cvkit_personas:${metaStorageKey}`)
    } catch {
      // ignore
    }
  }, [metaStorageKey, personas])

  useEffect(() => {
    try {
      if (reviewComments.length) localStorage.setItem(`cvkit_comments:${metaStorageKey}`, JSON.stringify(reviewComments.slice(-40)))
      else localStorage.removeItem(`cvkit_comments:${metaStorageKey}`)
    } catch {
      // ignore
    }
  }, [metaStorageKey, reviewComments])

  const pendingCommentsCount = useMemo(
    () => reviewComments.filter(c => c.status === 'pending').length,
    [reviewComments],
  )

  const handleAddReviewComment = useCallback(
    (item: {
      source: 'canvas' | 'md' | 'source' | 'form'
      line?: number
      endLine?: number
      sectionTitle?: string
      excerpt: string
      comment: string
    }) => {
      const created: AgentReviewComment = {
        id: `cmt_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        source: item.source,
        line: item.line,
        endLine: item.endLine,
        sectionTitle: item.sectionTitle,
        excerpt: item.excerpt,
        comment: item.comment,
        status: 'pending',
        createdAt: Date.now(),
      }
      setReviewComments(prev => [...prev, created])
      if (isDesktop) {
        setInspectorOpen(true)
        setRightDockTab('ai')
        setAiMounted(true)
        setAiOpen(true)
      }
      toast('已添加至 Agent 批注队列', 'success')
    },
    [isDesktop, toast],
  )

  const handleDeleteReviewComment = useCallback((id: string) => {
    setReviewComments(prev => prev.filter(c => c.id !== id))
  }, [])

  const handleMarkCommentsApplied = useCallback((ids: string[]) => {
    const idSet = new Set(ids)
    setReviewComments(prev => prev.map(c => (idSet.has(c.id) ? { ...c, status: 'applied' } : c)))
  }, [])

  const handleClearAppliedComments = useCallback(() => {
    setReviewComments(prev => prev.filter(c => c.status === 'pending'))
  }, [])

  useEffect(() => {
    if (!rid) return
    try {
      const flagged = sessionStorage.getItem('cvkit_just_imported')
      if (flagged && flagged === rid) {
        setShowImportRescue(true)
        sessionStorage.removeItem('cvkit_just_imported')
      }
    } catch {
      // ignore
    }
  }, [rid])

  const jdSaveTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const handleTargetJdChange = useCallback(
    (nextJd: string) => {
      setTargetJd(nextJd)
      if (!rid || !hydratedRef.current) return
      clearTimeout(jdSaveTimerRef.current)
      jdSaveTimerRef.current = setTimeout(() => {
        repo.updateResume(rid, { targetJd: nextJd.slice(0, 6_000) }).catch(() => {})
      }, 900)
    },
    [rid, repo],
  )

  const toggleAiPanel = useCallback((forceOpen?: boolean) => {
    const isDesktopNow = typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
    if (!isDesktopNow) {
      const next = forceOpen !== undefined ? forceOpen : !aiOpenRef.current
      setAiOpen(next)
      if (next) setAiMounted(true)
      return
    }
    const currentlyAiVisible = aiPopoutRef.current || (inspectorOpenRef.current && rightDockTabRef.current === 'ai')
    const next = forceOpen !== undefined ? forceOpen : !currentlyAiVisible
    if (next) {
      setAiMounted(true)
      setAiOpen(true)
      if (!aiPopoutRef.current) {
        setInspectorOpen(true)
        setRightDockTab('ai')
        if (typeof window !== 'undefined' && window.innerWidth < 1280) setLibOpen(false)
      }
    } else {
      setAiPopout(false)
      setAiOpen(false)
      if (rightDockTabRef.current === 'ai') setRightDockTab('style')
    }
  }, [])

  useEffect(() => {
    if (!isDesktop || !inspectorOpen) return
    const el = rightDockAsideRef.current
    if (!el) return
    const syncWidth = () => {
      const w = Math.round(el.getBoundingClientRect().width)
      if (w >= 200) setRightDockWidth(w)
    }
    syncWidth()
    if (typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(syncWidth)
    ro.observe(el)
    return () => ro.disconnect()
  }, [isDesktop, inspectorOpen])

  useEffect(() => {
    if (!aiPopout) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAiPopout(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [aiPopout])

  useEffect(() => {
    if (initialOpenAi) toggleAiPanel(true)
  }, [initialOpenAi, toggleAiPanel])

  useEffect(() => {
    const onOpenAgent = () => toggleAiPanel(true)
    window.addEventListener('cvkit:open-agent', onOpenAgent)
    return () => window.removeEventListener('cvkit:open-agent', onOpenAgent)
  }, [toggleAiPanel])

  const launchAgent = useCallback(
    (req: { prompt: string; autoSend?: boolean; selection?: AgentSelectionContext | null; jd?: string }) => {
      toggleAiPanel(true)
      setAgentLaunch({
        id: Date.now() + Math.floor(Math.random() * 1000),
        prompt: req.prompt,
        autoSend: req.autoSend ?? true,
        selection: req.selection ?? null,
        jd: req.jd,
      })
    },
    [toggleAiPanel],
  )

  const handleAddQuote = useCallback(
    (item: Omit<AgentQuoteItem, 'id'>) => {
      const created: AgentQuoteItem = {
        ...item,
        id: `q_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      }
      setQuotedItems(prev => [...prev.slice(-5), created])
      toggleAiPanel(true)
      toast(
        item.kind === 'region' ? '已框选画布区域并引用到 Agent 对话框' : '已引用选中内容到 Agent 对话框',
        'success',
      )
    },
    [toast, toggleAiPanel],
  )

  const handleRemoveQuote = useCallback((id: string) => {
    setQuotedItems(prev => prev.filter(q => q.id !== id))
  }, [])

  const handleClearQuotes = useCallback(() => {
    setQuotedItems([])
  }, [])

  useEffect(() => {
    if (initMasterId && !activeMasterId) setActiveMasterId(initMasterId)
  }, [initMasterId, activeMasterId])

  useEffect(() => {
    if (status === 'loading') return
    if (initRid) {
      if (hydratedIdRef.current === initRid) return
      let cancelled = false
      hydratedRef.current = false
      const resolveAndLoad = async () => {
        let targetId = initRid
        // 已登录打开历史本地草稿时，自动直接升格同步至云端，避免滞留本地
        if (isAuthed && isLocalId(initRid)) {
          try {
            const { cloudResumeId } = await syncSingleResumeToCloud(initRid)
            if (cancelled) return
            targetId = cloudResumeId
            onResumeIdChange?.(cloudResumeId)
            toast(
              !isZhUi
                ? 'Automatically synced this resume to your cloud library'
                : '已自动将该简历同步至云端存储',
              'success',
            )
            try {
              history.replaceState({}, '', buildRouteUrl({ page: 'editor', resumeId: cloudResumeId, exampleId }))
            } catch {
              // ignore
            }
          } catch {
            // 网络异常时兜底先打开本地副本，不阻断用户编辑
          }
        }
        return repo.resume(targetId)
      }
      resolveAndLoad()
        .then(r => {
          if (cancelled || !r) return
          setRid(r.id)
          setMd(r.contentMd ?? '')
          setFormExternalRev(v => v + 1)
          if (r.title) setTitle(r.title)
          if (r.templateId) setTplId(r.templateId)
          if (r.masterId) setActiveMasterId(r.masterId)
          if (typeof r.targetJd === 'string') setTargetJd(r.targetJd)
          setTargetPages(r.targetPages ?? null)
          setInitSelRefs(
            (r.selections ?? []).map((x, idx) => ({
              itemId: x.itemId,
              variantId: x.variantId ?? null,
              ord: x.ord ?? idx,
            })),
          )
          extrasRef.current = {}
          for (const e of r.extras ?? []) {
            if (e.fieldKey === 'photo' || e.fieldKey === 'paper_opts' || e.fieldKey === 'share_on') {
              extrasRef.current[e.fieldKey] = e.valueMd
            }
          }
          if (extrasRef.current.photo) setPhoto(extrasRef.current.photo)
          if (extrasRef.current.paper_opts) {
            const saved = parseStoredPaperOpts(extrasRef.current.paper_opts)
            setOpts(prev => ({ ...prev, ...saved }))
          }
          hydratedIdRef.current = r.id
          hydratedRef.current = true
        })
        .catch((e: unknown) => {
          if (!cancelled) setSaveErr(`简历加载失败：${e instanceof Error ? e.message : String(e)}`)
        })
      return () => {
        cancelled = true
      }
    } else if (!createdRef.current) {
      createdRef.current = true
      let cancelled = false
      const defaultBaseTitle = localizedTplName
      if (!communityTemplateId) setTitle(defaultBaseTitle)
      repo
        .resumes()
        .catch(() => localStore.resumes())
        .then(existing => {
          const ctplReady = Boolean(communityTemplateId && ctplAppliedRef.current === communityTemplateId)
          const activeTplId = ctplReady ? tplIdLatestRef.current || tplId : tplId
          const activeBaseTitle = ctplReady ? titleLatestRef.current || defaultBaseTitle : defaultBaseTitle
          const initTitle = dedupeResumeTitle(
            activeBaseTitle,
            existing.map(x => x.title),
          )
          if (!cancelled) {
            titleLatestRef.current = initTitle
            setTitle(initTitle)
          }
          const activeMeta = templateMeta(activeTplId)
          const defaultMultiPages =
            typeof activeMeta?.pages === 'number' && activeMeta.pages >= 2 ? activeMeta.pages : null
          return createDraftWithQuotaFallback({
            createCloudOrPrimary: () =>
              repo.createResume({
                originKind: 'standalone',
                templateId: activeTplId,
                title: initTitle,
                ...(defaultMultiPages ? { targetPages: defaultMultiPages } : {}),
                ...(mdLatestRef.current ? { contentMd: mdLatestRef.current } : {}),
              }),
            createLocalFallback: () =>
              localStore.createResume({
                originKind: 'standalone',
                templateId: activeTplId,
                title: initTitle,
                ...(defaultMultiPages ? { targetPages: defaultMultiPages } : {}),
                contentMd: mdLatestRef.current,
              }),
          })
        })
        .then(({ resume: r, fellBackToLocal }) => {
          if (cancelled) return
          setRid(r.id)
          ridRef.current = r.id
          hydratedIdRef.current = r.id
          hydratedRef.current = true
          onDraftCreated?.(r.id)
          // 若社区模板在 createResume 期间到达，补发一次权威同步避免默认模板覆盖
          if (communityTemplateId && ctplAppliedRef.current === communityTemplateId) {
            const ctplTpl = tplIdLatestRef.current || r.templateId
            const ctplTitle = titleLatestRef.current || r.title
            const ctplMd = mdLatestRef.current
            if (ctplTpl !== r.templateId || ctplTitle !== r.title || (ctplMd && ctplMd !== r.contentMd)) {
              repo
                .updateResume(r.id, {
                  templateId: ctplTpl,
                  title: ctplTitle,
                  ...(ctplMd ? { contentMd: ctplMd } : {}),
                })
                .catch(() => {})
            }
          }
          if (fellBackToLocal) {
            toast(
              !isZhUi
                ? 'Network unavailable — opened temporarily as a local draft and will auto-sync to cloud when back online.'
                : '云端连接波动，已暂存为本地草稿，恢复连接后将自动同步至云端',
              'info',
            )
          }
          try {
            history.replaceState({}, '', buildRouteUrl({ page: 'editor', resumeId: r.id, exampleId }))
          } catch {
            // ignore
          }
        })
        .catch((e: unknown) => {
          if (!cancelled) setSaveErr(`创建草稿失败：${e instanceof Error ? e.message : String(e)}`)
        })
      return () => {
        cancelled = true
      }
    }
  }, [initRid, status])

  const [exampleMd, setExampleMd] = useState('')
  useEffect(() => {
    if (initRid || !exampleId) return
    const url = exampleId.startsWith('tpl:')
      ? `/seeds/tpl/${exampleId.slice(4)}.json`
      : `/seeds/ex/${exampleId}.json`
    fetch(url)
      .then(r => (r.ok ? (r.json() as Promise<{ content?: string; primaryColor?: string }>) : null))
      .then(d => {
        if (d?.content) {
          setExampleMd(d.content)
          dirtyRef.current = true
          const pc = String(d.primaryColor || '')
          const m = pc.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i)
          if (m) {
            setOpts(o => ({
              ...o,
              color: m[1].length === 3 ? `#${[...m[1]].map(x => x + x).join('')}` : pc,
            }))
          }
        }
      })
      .catch(() => {})
  }, [exampleId])

  useEffect(() => {
    if (!initRid && exampleMd && !sels.length && !manualEditRef.current) {
      setMd(exampleMd)
      setFormExternalRev(v => v + 1)
      dirtyRef.current = true
    }
  }, [exampleMd, initRid, sels.length])

  // 社区原创模板加载：预热底层皮肤 + 注入创作者自定义 CSS、配色与示例内容
  useEffect(() => {
    if (initRid || !communityTemplateId || ctplAppliedRef.current === communityTemplateId) return
    let cancelled = false
    api
      .communityTemplate(communityTemplateId)
      .then(ctpl => {
        if (cancelled) return
        ctplAppliedRef.current = communityTemplateId
        const baseTpl = ctpl.baseTemplateId || DEFAULT_TEMPLATE_ID
        preloadSkinBundle(skinHref(templateMeta(baseTpl)?.slug ?? baseTpl))
        tplIdLatestRef.current = baseTpl
        setTplId(baseTpl)
        if (ctpl.name) {
          titleLatestRef.current = ctpl.name
          setTitle(ctpl.name)
        }
        const parsed = ctpl.paperOptsJson ? parseStoredPaperOpts(ctpl.paperOptsJson) : {}
        const nextOpts: PaperOptions = {
          ...optsLatestRef.current,
          ...parsed,
          paperSize: parsed.paperSize ?? ctpl.paperSize,
          ...(ctpl.primaryColor && !parsed.color ? { color: ctpl.primaryColor } : {}),
          ...(ctpl.customCss ? { customCss: ctpl.customCss } : {}),
        }
        optsLatestRef.current = nextOpts
        optsDirtyRef.current = true
        setOpts(nextOpts)
        if (ctpl.sampleMd) {
          mdLatestRef.current = ctpl.sampleMd
          dirtyRef.current = true
          manualEditRef.current = true
          setMd(ctpl.sampleMd)
          setFormExternalRev(v => v + 1)
          baselineCapturedRef.current = true
          setBaselineMd(ctpl.sampleMd)
        }
        if (ridRef.current && hydratedRef.current) {
          repo
            .updateResume(ridRef.current, {
              templateId: baseTpl,
              title: ctpl.name || titleLatestRef.current,
              ...(ctpl.sampleMd ? { contentMd: ctpl.sampleMd } : {}),
            })
            .catch(() => {})
        }
      })
      .catch((e: unknown) => {
        if (!cancelled) {
          toast(`社区模板加载失败：${e instanceof Error ? e.message : String(e)}`, 'error')
        }
      })
    return () => {
      cancelled = true
    }
  }, [communityTemplateId, initRid, repo, toast])

  useEffect(() => {
    if (!initRid && !communityTemplateId && seed?.content) {
      setMd(current => {
        if (current) return current
        dirtyRef.current = true
        return seed.content || ''
      })
      setFormExternalRev(v => v + 1)
    }
  }, [seed, initRid, communityTemplateId])

  useEffect(() => {
    if (!rid || !hydratedRef.current || !dirtyRef.current) return
    clearTimeout(saveTimer.current)
    const seq = ++mdSaveSeqRef.current
    saveTimer.current = setTimeout(() => {
      repo
        .updateResume(rid, { contentMd: md })
        .then(() => {
          setSaveErr('')
          if (mdSaveSeqRef.current === seq) dirtyRef.current = false
        })
        .catch((e: unknown) => setSaveErr(e instanceof Error ? e.message : '保存失败，编辑未落库'))
    }, 800)
    return () => clearTimeout(saveTimer.current)
  }, [md, rid, repo])

  const persistedOptsKey = useMemo(() => serializePaperOpts(opts), [opts])

  useEffect(() => {
    if (!rid || !hydratedRef.current || !optsDirtyRef.current) return
    clearTimeout(optsTimer.current)
    const seq = ++optsSaveSeqRef.current
    optsTimer.current = setTimeout(() => {
      extrasRef.current.paper_opts = persistedOptsKey
      repo
        .saveExtras(rid, extrasRef.current)
        .then(() => {
          setSaveErr('')
          if (optsSaveSeqRef.current === seq) optsDirtyRef.current = false
        })
        .catch(() => setSaveErr('排版样式保存失败'))
    }, 500)
    return () => clearTimeout(optsTimer.current)
  }, [persistedOptsKey, rid, repo])

  const flushSaveNow = useCallback(
    async (silent = false) => {
      if (!rid || !hydratedRef.current) return
      clearTimeout(saveTimer.current)
      clearTimeout(optsTimer.current)
      try {
        await repo.updateResume(rid, { contentMd: md, title: title.trim() || localizedTplName })
        if (optsDirtyRef.current) {
          extrasRef.current.paper_opts = serializePaperOpts(opts)
          await repo.saveExtras(rid, extrasRef.current)
          optsDirtyRef.current = false
        }
        dirtyRef.current = false
        setSaveErr('')
        if (!silent) toast('已保存', 'success')
      } catch (e: unknown) {
        setSaveErr(e instanceof Error ? e.message : '保存失败')
      }
    },
    [rid, repo, md, title, localizedTplName, opts, toast],
  )

  // 云端简历实时监听 Agent / 远程变更（2s 可见性感知轮询，无本地脏数据时自动热同步并蓝光脉冲提示）
  useEffect(() => {
    if (!isAuthed || !rid || isLocalId(rid)) return
    liveRevRef.current = undefined
    liveUpdatedAtRef.current = undefined
    liveSeededRef.current = false
    const ac = new AbortController()
    let inFlight = false

    const poll = async () => {
      if (inFlight || document.visibilityState !== 'visible' || !hydratedRef.current) return
      inFlight = true
      try {
        const res = await api.liveResume(rid, {
          since: liveRevRef.current,
          updatedAt: liveUpdatedAtRef.current,
          signal: ac.signal,
        })
        if (ac.signal.aborted) return
        if (!res.changed || !res.resume) return
        const seeded = liveSeededRef.current
        if (!seeded) {
          liveSeededRef.current = true
          liveRevRef.current = res.rev
          liveUpdatedAtRef.current = res.updatedAt
          return
        }
        if (dirtyRef.current || optsDirtyRef.current) return
        liveRevRef.current = res.rev
        liveUpdatedAtRef.current = res.updatedAt

        const latest = res.activities?.[0]
        const remote = res.resume
        const mdChanged = remote.contentMd !== mdLatestRef.current
        const isAgentEdit = latest?.actor === 'agent'
        const shareChanged =
          typeof remote.shared === 'boolean' && (remote.shared ? '1' : '0') !== (extrasRef.current.share_on ?? '0')
        const remoteOptsStr = JSON.stringify(remote.opts ?? {})
        const optsChanged = remoteOptsStr !== (extrasRef.current.paper_opts || '{}')
        if (!mdChanged && !isAgentEdit && !shareChanged && !optsChanged) return

        if (mdChanged) {
          mdLatestRef.current = remote.contentMd
          setMd(remote.contentMd)
          setFormExternalRev(v => v + 1)
        }
        if (remote.title) {
          titleLatestRef.current = remote.title
          setTitle(remote.title)
        }
        if (remote.templateId) {
          tplIdLatestRef.current = remote.templateId
          setTplId(remote.templateId)
        }
        targetPagesLatestRef.current = remote.targetPages ?? null
        setTargetPages(remote.targetPages ?? null)
        setPhoto(remote.photo || '')
        extrasRef.current.photo = remote.photo || ''
        if (typeof remote.shared === 'boolean') {
          extrasRef.current.share_on = remote.shared ? '1' : '0'
        }
        if (remote.opts && typeof remote.opts === 'object') {
          const curOpts = optsLatestRef.current
          const nextOpts: PaperOptions = {
            ...(curOpts.zoom !== undefined ? { zoom: curOpts.zoom } : {}),
            ...(curOpts.showPages !== undefined ? { showPages: curOpts.showPages } : {}),
            ...(remote.opts as PaperOptions),
          }
          optsLatestRef.current = nextOpts
          setOpts(nextOpts)
          extrasRef.current.paper_opts = remoteOptsStr
        }
        if (latest?.changedLines.length) {
          setLiveHighlightLines(latest.changedLines)
          setLiveHighlightKey(k => k + 1)
        }
        if (latest?.summary) {
          toast(`${isAgentEdit ? 'Agent 实时更新' : '已同步云端更新'}：${latest.summary}`, 'success')
        }
      } catch {
        // 静默忽略网络抖动
      } finally {
        inFlight = false
      }
    }

    void poll()
    const timer = setInterval(() => void poll(), 2000)
    const onVis = () => {
      if (document.visibilityState === 'visible') void poll()
    }
    document.addEventListener('visibilitychange', onVis)
    return () => {
      ac.abort()
      clearInterval(timer)
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [isAuthed, rid, toast])

  const handleCopyLiveLink = useCallback(async () => {
    if (!rid || isLocalId(rid)) return
    try {
      const res = await api.liveToken(rid)
      try {
        await navigator.clipboard.writeText(res.liveWatchUrl)
        toast('已复制 24 小时实时观摩链接，可在任意浏览器实时看 Agent 改简历', 'success')
      } catch {
        window.open(res.liveWatchUrl, '_blank', 'noopener,noreferrer')
      }
    } catch (e: unknown) {
      toast(`生成实时观摩链接失败：${e instanceof Error ? e.message : String(e)}`, 'error')
    }
  }, [rid, toast])

  const handleBack = async () => {
    if (rid && hydratedRef.current && (dirtyRef.current || optsDirtyRef.current)) {
      await flushSaveNow(true)
    }
    onBack()
  }

  const handleUserZoomChange = useCallback((next: number | 'auto') => {
    if (next === 'auto') {
      setAutoFitZoom(true)
    } else {
      const clamped = Math.min(MAX_CANVAS_ZOOM, Math.max(MIN_CANVAS_ZOOM, Number(next.toFixed(2))))
      setAutoFitZoom(false)
      setOpts(prev => ({ ...prev, zoom: clamped }))
    }
  }, [])

  const cloneOpts = (o: PaperOptions): PaperOptions => {
    try {
      return JSON.parse(JSON.stringify(o)) as PaperOptions
    } catch {
      return { ...o }
    }
  }

  const syncHistoryIndicators = useCallback(() => {
    setUndoDepth(undoStackRef.current.length)
    setRedoDepth(redoStackRef.current.length)
    setUndoLabel(undoStackRef.current[undoStackRef.current.length - 1]?.label ?? '')
    setRedoLabel(redoStackRef.current[redoStackRef.current.length - 1]?.label ?? '')
  }, [])

  const captureCurrentEntry = useCallback(
    (label: string): EditorHistoryEntry => ({
      md: mdLatestRef.current,
      opts: cloneOpts(optsLatestRef.current),
      tplId: tplIdLatestRef.current,
      title: titleLatestRef.current,
      label,
    }),
    [],
  )

  const pushHistoryBeforeChange = useCallback(
    (label: string, forceSnapshot = false, kind: 'md' | 'opts' = 'md') => {
      const nowTs = Date.now()
      const lastRef = kind === 'opts' ? lastOptsUndoAtRef : lastUndoAtRef
      if (forceSnapshot || nowTs - lastRef.current > 450 || !undoStackRef.current.length) {
        undoStackRef.current.push(captureCurrentEntry(label))
        if (undoStackRef.current.length > 60) undoStackRef.current.shift()
      }
      lastRef.current = nowTs
      redoStackRef.current = []
      syncHistoryIndicators()
    },
    [captureCurrentEntry, syncHistoryIndicators],
  )

  const applyHistoryEntry = useCallback(
    (entry: EditorHistoryEntry) => {
      dirtyRef.current = true
      manualEditRef.current = true
      mdLatestRef.current = entry.md
      setMd(entry.md)
      setFormExternalRev(v => v + 1)

      const curOpts = optsLatestRef.current
      const restoredOpts: PaperOptions = {
        ...cloneOpts(entry.opts),
        ...(curOpts.zoom !== undefined ? { zoom: curOpts.zoom } : {}),
        ...(curOpts.showPages !== undefined ? { showPages: curOpts.showPages } : {}),
      }
      if (serializePaperOpts(restoredOpts) !== serializePaperOpts(curOpts)) {
        optsDirtyRef.current = true
        optsLatestRef.current = restoredOpts
        setOpts(restoredOpts)
      }
      if (entry.tplId && entry.tplId !== tplIdLatestRef.current) {
        preloadSkinBundle(skinHref(templateMeta(entry.tplId)?.slug ?? entry.tplId))
        tplIdLatestRef.current = entry.tplId
        setTplId(entry.tplId)
        if (rid && hydratedRef.current) repo.updateResume(rid, { templateId: entry.tplId }).catch(() => {})
      }
      if (entry.title && entry.title !== titleLatestRef.current) {
        titleLatestRef.current = entry.title
        setTitle(entry.title)
      }
    },
    [repo, rid],
  )

  const handleCanvasMdChange = useCallback(
    (nextMd: string, forceSnapshot = false) => {
      const prev = mdLatestRef.current
      if (nextMd === prev) return
      setLiveHighlightLines([])
      pushHistoryBeforeChange('编辑正文', forceSnapshot, 'md')
      dirtyRef.current = true
      manualEditRef.current = true
      mdLatestRef.current = nextMd
      setMd(nextMd)
    },
    [pushHistoryBeforeChange],
  )

  const handleEditModeChange = useCallback(
    (next: StudioEditMode) => {
      const resolved: StudioEditMode =
        next === 'md' && editMode !== 'md' && editMode !== 'source' ? lastMdSubModeRef.current : next
      if (resolved === 'md' || resolved === 'source') {
        lastMdSubModeRef.current = resolved
      } else {
        setShowCssPane(false)
      }
      saveStudioMode(resolved)
      setEditMode(resolved)
      if (resolved === 'form') setFormExternalRev(v => v + 1)
    },
    [editMode],
  )

  const handleCanvasUndo = useCallback(() => {
    const prev = undoStackRef.current.pop()
    if (!prev) return
    redoStackRef.current.push(captureCurrentEntry(prev.label))
    syncHistoryIndicators()
    applyHistoryEntry(prev)
  }, [applyHistoryEntry, captureCurrentEntry, syncHistoryIndicators])

  const handleCanvasRedo = useCallback(() => {
    const next = redoStackRef.current.pop()
    if (!next) return
    undoStackRef.current.push(captureCurrentEntry(next.label))
    syncHistoryIndicators()
    applyHistoryEntry(next)
  }, [applyHistoryEntry, captureCurrentEntry, syncHistoryIndicators])

  const handleInsertSnippet = useCallback(
    (snippet: InsertSnippet) => {
      const curMd = mdLatestRef.current
      let afterLine: number | undefined
      if (editMode === 'source' && cmRef.current?.view) {
        const view = cmRef.current.view
        // 仅在源码编辑器已获焦时按当前光标插入，避免刚进页面光标停在第 1 行误插进页眉区域
        if (view.hasFocus) {
          const head = view.state.selection.main.head
          afterLine = view.state.doc.lineAt(head).number - 1
        }
      } else {
        const canvasLine = preview.current?.activeLine()
        if (typeof canvasLine === 'number') afterLine = canvasLine
      }
      const res = insertSnippetIntoMd(curMd, snippet, afterLine)
      handleCanvasMdChange(res.md, true)
      setFormExternalRev(v => v + 1)
      toast(`已插入「${snippet.label}」`, 'success')

      if (editMode === 'source') {
        requestAnimationFrame(() => {
          const view = cmRef.current?.view
          if (!view) return
          const targetLine = Math.min(Math.max(1, res.focusLineIdx + 1), view.state.doc.lines)
          const lineObj = view.state.doc.line(targetLine)
          view.dispatch({ selection: { anchor: lineObj.from, head: lineObj.to }, scrollIntoView: true })
          view.focus()
        })
      } else if (editMode === 'canvas' || splitPreview) {
        const col = snippet.id.startsWith('table-') ? 0 : undefined
        requestAnimationFrame(() => preview.current?.focusLine(res.focusLineIdx, col))
      }
    },
    [editMode, handleCanvasMdChange, splitPreview, toast],
  )

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return
      const key = e.key.toLowerCase()
      if (key === 's') {
        e.preventDefault()
        void flushSaveNow()
        return
      }
      if (key === 'i' && !e.shiftKey) {
        const pathI = typeof e.composedPath === 'function' ? e.composedPath() : [e.target]
        const inRichText = pathI.some(node => node instanceof Element && Boolean(node.closest?.('.ProseMirror, [contenteditable="true"]')))
        if (!inRichText) {
          e.preventDefault()
          toggleAiPanel()
          return
        }
      }
      // 画布快捷键：Ctrl/Cmd + = / - / 0 实时缩放；非源码/MD/Shadow DOM 画布输入焦点时支持 Ctrl/Cmd + Z 撤销重做
      const path = typeof e.composedPath === 'function' ? e.composedPath() : [e.target]
      const inEditorInput = path.some(node => {
        if (!(node instanceof Element)) return false
        return (
          node.matches('.cm-editor, .ProseMirror, [contenteditable="true"], input, textarea, select') ||
          Boolean(node.closest?.('.cm-editor, .ProseMirror, [contenteditable="true"], input, textarea, select'))
        )
      })
      if (key === '=' || key === '+') {
        if (!inEditorInput) {
          e.preventDefault()
          handleUserZoomChange(liveZoom + 0.1)
        }
        return
      }
      if (key === '-') {
        if (!inEditorInput) {
          e.preventDefault()
          handleUserZoomChange(liveZoom - 0.1)
        }
        return
      }
      if (key === '0') {
        if (!inEditorInput) {
          e.preventDefault()
          handleUserZoomChange('auto')
        }
        return
      }
      if (!inEditorInput && key === 'z') {
        if (e.shiftKey) {
          if (redoStackRef.current.length) {
            e.preventDefault()
            handleCanvasRedo()
          }
        } else if (undoStackRef.current.length) {
          e.preventDefault()
          handleCanvasUndo()
        }
        return
      }
      if (!inEditorInput && key === 'y' && redoStackRef.current.length) {
        e.preventDefault()
        handleCanvasRedo()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [flushSaveNow, handleCanvasRedo, handleCanvasUndo, handleUserZoomChange, liveZoom, toggleAiPanel])

  const jumpToLine = (lineNumber: number) => {
    setShowCssPane(false)
    const needSwitch = isDesktop ? editMode !== 'source' : mobilePane !== 'source'
    if (isDesktop) {
      if (editMode !== 'source') setEditMode('source')
    } else if (mobilePane !== 'source') {
      setMobilePane('source')
    }
    const focusLine = (attempt = 0) => {
      const view = cmRef.current?.view
      if (!view) {
        if (needSwitch && attempt < 4) requestAnimationFrame(() => focusLine(attempt + 1))
        return
      }
      const clamped = Math.min(Math.max(1, lineNumber), view.state.doc.lines)
      const line = view.state.doc.line(clamped)
      view.dispatch({
        selection: { anchor: line.from },
        scrollIntoView: true,
      })
      view.focus()
    }
    requestAnimationFrame(() => focusLine(0))
  }

  const handleOptsChange = (next: PaperOptions, label = '调整排版样式') => {
    if (next.paperView && next.paperView !== optsLatestRef.current.paperView) {
      try {
        localStorage.setItem('cvkit_paper_view', next.paperView)
      } catch {
        // ignore storage access errors
      }
    }
    if (hydratedRef.current && serializePaperOpts(next) !== serializePaperOpts(optsLatestRef.current)) {
      pushHistoryBeforeChange(label, false, 'opts')
      optsDirtyRef.current = true
    }
    optsLatestRef.current = next
    setOpts(next)
  }

  const handlePaperViewChange = useCallback((mode: PaperViewMode) => {
    try {
      localStorage.setItem('cvkit_paper_view', mode)
    } catch {
      // ignore storage access errors
    }
    const next: PaperOptions = {
      ...optsLatestRef.current,
      paperView: mode,
      showPages: mode !== 'infinite',
    }
    if (hydratedRef.current) optsDirtyRef.current = true
    optsLatestRef.current = next
    setOpts(next)
  }, [])

  const handleSelectCanvasModule = useCallback(
    (info: { moduleIdx: number; mdLine: number | null; title: string }) => {
      if (isDesktop) {
        if (editMode === 'form') {
          setFormFocusSection(prev => ({ idx: info.moduleIdx, title: info.title, seq: (prev?.seq ?? 0) + 1 }))
        } else if (editMode === 'md') {
          contentEditorRef.current?.scrollToHeading(info.moduleIdx, info.title)
        } else if (editMode === 'canvas' && info.mdLine !== null) {
          preview.current?.focusLine(info.mdLine)
        } else if (editMode === 'source' && info.mdLine !== null) {
          requestAnimationFrame(() => {
            const view = cmRef.current?.view
            if (!view) return
            const clamped = Math.min(Math.max(1, info.mdLine! + 1), view.state.doc.lines)
            const line = view.state.doc.line(clamped)
            view.dispatch({ selection: { anchor: line.from, head: line.to }, scrollIntoView: true })
            view.focus()
          })
        }
      } else {
        setMobilePane('form')
        setFormFocusSection(prev => ({ idx: info.moduleIdx, title: info.title, seq: (prev?.seq ?? 0) + 1 }))
      }
    },
    [editMode, isDesktop],
  )

  const handleMoveCanvasModule = useCallback(
    (moduleIdx: number, delta: -1 | 1) => {
      const nextMd = moveSectionInMarkdown(mdLatestRef.current, moduleIdx, delta)
      if (nextMd === mdLatestRef.current) return
      handleCanvasMdChange(nextMd, true)
      setFormExternalRev(v => v + 1)
    },
    [handleCanvasMdChange],
  )

  const handleDeleteCanvasModule = useCallback(
    (moduleIdx: number, secTitle: string) => {
      const nextMd = deleteSectionInMarkdown(mdLatestRef.current, moduleIdx)
      if (nextMd === mdLatestRef.current) return
      handleCanvasMdChange(nextMd, true)
      setFormExternalRev(v => v + 1)
      toast(
        !isZhUi
          ? `Deleted "${secTitle}" (press Ctrl+Z to undo)`
          : `已删除模块「${secTitle}」，可按 Ctrl+Z 撤销`,
        'info',
      )
    },
    [handleCanvasMdChange, locale, toast],
  )

  const handleAvatarChange = (nextAvatar: AvatarConfig | undefined) => {
    handleOptsChange({ ...optsLatestRef.current, avatar: nextAvatar }, '调整头像样式与位置')
  }

  const handleSelectChange = (nextSels: SelItem[], userInitiated: boolean) => {
    setSels(nextSels)
    if (!userInitiated) return
    if (rid) {
      repo
        .saveSelections(
          rid,
          nextSels.map((s, idx) => ({ itemId: s.itemId, variantId: s.variantId, ord: idx })),
        )
        .then(() => setSaveErr(''))
        .catch((e: unknown) => setSaveErr(e instanceof Error ? e.message : '条目勾选保存失败'))
    }
    if (
      nextSels.length &&
      shouldAutoCompose({ isExistingResume: Boolean(initRid), hasManualEdit: manualEditRef.current })
    ) {
      pushHistoryBeforeChange('从母库拼装正文', true, 'md')
      dirtyRef.current = true
      const nextComposed = composeMd({ title: title || meta?.name || '我的简历', items: nextSels })
      mdLatestRef.current = nextComposed
      setMd(nextComposed)
      setFormExternalRev(v => v + 1)
      setPendingRecompose(false)
    } else if (nextSels.length) {
      setPendingRecompose(true)
    }
  }

  const handleRecompose = async () => {
    if (!sels.length) return
    if (md.trim()) {
      const ok = await confirm(
        '重新拼装将用左侧勾选的条目覆盖当前正文（原正文会自动存进版本历史以便随时恢复），确认继续？',
        { title: '重新拼装正文' },
      )
      if (!ok) return
    }
    pushHistoryBeforeChange('重新拼装母库正文', true, 'md')
    dirtyRef.current = true
    manualEditRef.current = false
    setPendingRecompose(false)
    const nextComposed = composeMd({ title: title || meta?.name || '我的简历', items: sels })
    mdLatestRef.current = nextComposed
    setMd(nextComposed)
    setFormExternalRev(v => v + 1)
  }

  const hasDefaultAvatar = useMemo(
    () => Boolean(seed?.avatar) || hasInlineAvatarMarkdown(md),
    [seed?.avatar, md],
  )

  const uploadPhoto = async (f: File) => {
    try {
      const { src, hosted } = await uploadImageFile(f, 'avatar')
      setPhoto(src)
      extrasRef.current.photo = src
      // 若之前隐藏了头像，上传新照片时自动恢复显示（读取异步完成后的最新 opts）
      const curOpts = optsLatestRef.current
      let nextOpts = curOpts
      if (curOpts.avatar?.hidden) {
        const cleaned = { ...curOpts.avatar }
        delete cleaned.hidden
        nextOpts = { ...curOpts, avatar: Object.keys(cleaned).length ? cleaned : undefined }
        setOpts(nextOpts)
        extrasRef.current.paper_opts = serializePaperOpts(nextOpts)
      }
      if (rid && hydratedRef.current) {
        await repo.saveExtras(rid, extrasRef.current)
      }
      toast(hosted ? '头像已上传并更新' : '离线模式：头像已本地压缩保存', hosted ? 'success' : 'info')
    } catch (e: unknown) {
      const msg = e instanceof ApiError ? e.message : e instanceof Error ? e.message : '照片保存失败'
      toast(msg, 'error')
      setSaveErr(msg)
    }
  }

  const clearPhoto = async () => {
    try {
      setPhoto('')
      delete extrasRef.current.photo
      if (!hasDefaultAvatar && opts.avatar) {
        const nextOpts = { ...opts, avatar: undefined }
        setOpts(nextOpts)
        extrasRef.current.paper_opts = serializePaperOpts(nextOpts)
      }
      if (rid && hydratedRef.current) {
        await repo.saveExtras(rid, extrasRef.current)
      }
      toast(hasDefaultAvatar ? '已还原模板默认头像' : '已移除简历头像', 'success')
    } catch (e: unknown) {
      setSaveErr(e instanceof Error ? e.message : '移除头像失败')
    }
  }

  const handleUpdateImageConfig = (key: string, patch: Partial<InlineImageConfig>) => {
    const curOpts = optsLatestRef.current
    const prev = curOpts.images?.[key] ?? {}
    const merged: InlineImageConfig = { ...prev, ...patch }
    if (merged.placement === 'inline') {
      delete merged.left
      delete merged.top
    }
    const nextImages = { ...(curOpts.images ?? {}), [key]: merged }
    handleOptsChange({ ...curOpts, images: nextImages }, '调整正文图片')
    if (patch.placement && patch.placement !== 'watermark' && editingWatermarkKey === key) {
      setEditingWatermarkKey(null)
    }
  }

  const insertInlineImage = async (f: File) => {
    try {
      const { src, hosted } = await uploadImageFile(f, 'inline')
      const baseAlt = f.name.replace(/\.[^.]+$/, '').slice(0, 24) || '插图'
      const curMd = mdLatestRef.current
      const curOpts = optsLatestRef.current
      const cursor = editMode === 'source' ? cmRef.current?.view?.state.selection.main.head : undefined
      const { md: nextMd, nextCursor, tokenStart } = insertMarkdownImage(curMd, src, baseAlt, cursor)
      const enumerated = enumerateInlineImages(nextMd)
      const inserted =
        enumerated.find(item => item.start === tokenStart) ??
        enumerated.filter(item => item.src === src).slice(-1)[0]
      const insertedOcc = inserted?.occurrence ?? 0
      const nextImages = shiftImageConfigsOnInsert(curOpts.images, src, insertedOcc, {
        width: 160,
        align: 'center',
        placement: 'inline',
      })
      pushHistoryBeforeChange('插入正文图片', true, 'md')
      const nextOpts: PaperOptions = { ...curOpts, images: nextImages }
      optsDirtyRef.current = true
      optsLatestRef.current = nextOpts
      setOpts(nextOpts)
      dirtyRef.current = true
      manualEditRef.current = true
      mdLatestRef.current = nextMd
      setMd(nextMd)
      setFormExternalRev(v => v + 1)
      if (editMode === 'source') {
        requestAnimationFrame(() => {
          const view = cmRef.current?.view
          if (!view) return
          const pos = Math.min(nextCursor, view.state.doc.length)
          view.dispatch({ selection: { anchor: pos }, scrollIntoView: true })
        })
      }
      toast(
        hosted
          ? '图片已生成短链并插入正文，可在画布或填表卡片中调节大小、对齐与水印层级'
          : '离线模式：图片已本地压缩插入正文',
        hosted ? 'success' : 'info',
      )
    } catch (e: unknown) {
      const msg = e instanceof ApiError ? e.message : e instanceof Error ? e.message : String(e)
      toast(`图片插入失败：${msg}`, 'error')
    }
  }

  const replaceInlineImage = async (target: InlineImageRef, f: File) => {
    try {
      const { src: newSrc } = await uploadImageFile(f, 'inline')
      const curMd = mdLatestRef.current
      const curOpts = optsLatestRef.current
      const oldKey = canonicalImageKey(target.src, target.occurrence)
      const nextMd = replaceMarkdownImageAt(curMd, target.src, target.alt, target.occurrence, newSrc)
      if (nextMd === curMd) {
        toast('未在正文中定位到该图片标记', 'error')
        return
      }
      const nextList = enumerateInlineImages(nextMd)
      const oldList = enumerateInlineImages(curMd)
      const oldIdx = oldList.findIndex(item => item.key === oldKey)
      const replacedItem = oldIdx >= 0 ? nextList[oldIdx] : undefined
      const newOcc = replacedItem?.occurrence ?? 0
      const newKey = replacedItem?.key ?? canonicalImageKey(newSrc, newOcc)
      pushHistoryBeforeChange('替换正文图片', true, 'md')
      const migratedImages = replaceImageConfigAt(curOpts.images, target.src, target.occurrence, newSrc, newOcc)
      if (migratedImages !== curOpts.images) {
        const nextOpts: PaperOptions = { ...curOpts, images: migratedImages }
        optsDirtyRef.current = true
        optsLatestRef.current = nextOpts
        setOpts(nextOpts)
      }
      if (editingWatermarkKey === oldKey) setEditingWatermarkKey(newKey)
      dirtyRef.current = true
      manualEditRef.current = true
      mdLatestRef.current = nextMd
      setMd(nextMd)
      setFormExternalRev(v => v + 1)
      toast('正文图片已替换', 'success')
    } catch (e: unknown) {
      const msg = e instanceof ApiError ? e.message : e instanceof Error ? e.message : String(e)
      toast(`替换图片失败：${msg}`, 'error')
    }
  }

  const removeInlineImage = (target: InlineImageRef) => {
    const oldKey = canonicalImageKey(target.src, target.occurrence)
    const nextMd = removeMarkdownImageAt(md, target.src, target.alt, target.occurrence)
    if (nextMd === md) return
    pushHistoryBeforeChange('删除正文图片', true, 'md')
    const shifted = shiftImageConfigsOnDelete(opts.images, target.src, target.occurrence)
    if (shifted !== opts.images) {
      const nextOpts: PaperOptions = { ...opts, images: shifted }
      optsDirtyRef.current = true
      optsLatestRef.current = nextOpts
      setOpts(nextOpts)
    }
    if (editingWatermarkKey === oldKey) setEditingWatermarkKey(null)
    dirtyRef.current = true
    manualEditRef.current = true
    mdLatestRef.current = nextMd
    setMd(nextMd)
    setFormExternalRev(v => v + 1)
    toast('已删除该正文图片', 'success')
  }

  const handleTemplateChange = useCallback(
    (nextTpl: string) => {
      if (hydratedRef.current && nextTpl !== tplIdLatestRef.current) {
        pushHistoryBeforeChange(!isZhUi ? 'Switch template' : '更换模板皮肤', true, 'md')
      }
      const nextMeta = templateMeta(nextTpl)
      preloadSkinBundle(skinHref(nextMeta?.slug ?? nextTpl))
      tplIdLatestRef.current = nextTpl
      setTplId(nextTpl)
      setTplDrawerOpen(false)

      // 跨版式无损自动适配文档包络（单栏 ↔ 侧边栏 ↔ 瑞士左栏格 ↔ 通栏分栏），杜绝深色侧栏叠字与白底白字
      const curMd = mdLatestRef.current
      const adaptedMd = adaptMarkdownToArchetype(curMd, nextMeta?.archetype)
      const mdChanged = adaptedMd !== curMd
      if (mdChanged) {
        dirtyRef.current = true
        manualEditRef.current = true
        mdLatestRef.current = adaptedMd
        setMd(adaptedMd)
        setFormExternalRev(v => v + 1)
      }

      // 切换皮肤时重置旧模板坐标偏移与旧模板自定义主题色（避免旧色污染新皮肤原生配色），保留用户头像质感
      const curOpts = optsLatestRef.current
      let nextOpts: PaperOptions | null = null
      if (curOpts.avatar || curOpts.color) {
        const preserved: AvatarConfig = {}
        if (curOpts.avatar?.hidden) preserved.hidden = curOpts.avatar.hidden
        if (curOpts.avatar?.shape) preserved.shape = curOpts.avatar.shape
        if (curOpts.avatar?.borderWidth !== undefined) preserved.borderWidth = curOpts.avatar.borderWidth
        if (curOpts.avatar?.borderColor) preserved.borderColor = curOpts.avatar.borderColor
        if (curOpts.avatar?.shadow) preserved.shadow = curOpts.avatar.shadow
        nextOpts = {
          ...curOpts,
          color: undefined,
          avatar: Object.keys(preserved).length > 0 ? preserved : undefined,
        }
        optsDirtyRef.current = true
        optsLatestRef.current = nextOpts
        setOpts(nextOpts)
      }
      const displayName = !isZhUi
        ? (nextMeta?.nameEn?.replace(/^(?:EN|JP|KR|DE|FR|CN|DACH)\s+/i, '') ?? nextMeta?.name ?? nextTpl)
        : (nextMeta?.name ?? nextTpl)
      if (rid) {
        repo
          .updateResume(rid, {
            templateId: nextTpl,
            ...(mdChanged ? { contentMd: adaptedMd } : {}),
          })
          .then(() => {
            setSaveErr('')
            toast(!isZhUi ? `Switched to "${displayName}"` : `已切换至「${displayName}」`, 'success')
          })
          .catch(() => setSaveErr(!isZhUi ? 'Failed to save template switch' : '换肤保存失败'))
      }
    },
    [isZhUi, pushHistoryBeforeChange, repo, rid, toast],
  )

  const handleAutoFit = async () => {
    if (!targetPages || fitting) return
    setFitting(true)
    setFitHint('')
    if (!isDesktop && mobilePane !== 'preview' && mobilePane !== 'canvas-edit') {
      setMobilePane('preview')
      await waitFrames()
    } else if (isDesktop && editMode !== 'canvas' && editMode !== 'form' && !splitPreview) {
      setSplitPreview(true)
      await waitFrames()
    }
    const targetH = targetPages * PAPER_DIMENSIONS[resolvePaperSize(opts, seed)].heightPx
    let curOpts: PaperOptions = { ...optsLatestRef.current }
    let curFont = curOpts.fontSize ?? 14
    let curLh = curOpts.lineHeight ?? 1.5
    let curMarginY = curOpts.marginY ?? 36
    let curModuleGap = curOpts.moduleGap ?? 14
    let curParaGap = curOpts.paragraphGap ?? 6
    let latest = preview.current?.measure() ?? pageMetrics

    const applyStep = async (patch: Partial<PaperOptions>) => {
      curOpts = { ...curOpts, ...patch }
      optsDirtyRef.current = true
      optsLatestRef.current = curOpts
      setOpts(curOpts)
      await waitFrames()
      await waitFrames()
      latest = preview.current?.measure() ?? latest
    }

    // Stage 1: Preserve typography readability first by gently tightening vertical margins & section/paragraph spacing
    if (latest && !latest.fits && curMarginY > 20) {
      curMarginY = Math.max(20, curMarginY - 8)
      curModuleGap = Math.max(8, curModuleGap - 4)
      curParaGap = Math.max(3, curParaGap - 2)
      await applyStep({ marginY: curMarginY, moduleGap: curModuleGap, paragraphGap: curParaGap })
    }

    // Stage 2: Iteratively refine fontSize, lineHeight, and remaining vertical padding up to 8 passes
    for (let step = 0; step < 8; step++) {
      if (!latest || latest.fits) break
      const next = computeNextFitStep({
        fontSize: curFont,
        lineHeight: curLh,
        contentHeightPx: latest.contentHeightPx,
        targetHeightPx: targetH,
      })
      let changed = false
      const patch: Partial<PaperOptions> = {}
      if (next.fontSize !== curFont || next.lineHeight !== curLh) {
        curFont = next.fontSize
        curLh = next.lineHeight
        patch.fontSize = curFont
        patch.lineHeight = curLh
        changed = true
      }
      if (!changed && (curMarginY > 16 || curModuleGap > 6 || curParaGap > 2)) {
        curMarginY = Math.max(16, curMarginY - 4)
        curModuleGap = Math.max(6, curModuleGap - 2)
        curParaGap = Math.max(2, curParaGap - 1)
        patch.marginY = curMarginY
        patch.moduleGap = curModuleGap
        patch.paragraphGap = curParaGap
        changed = true
      }
      if (!changed) break
      await applyStep(patch)
      if (latest?.fits) break
    }

    if (latest && latest.fits) {
      toast(
        isZhUi
          ? `已自动适配至 ${targetPages} 页并保存样式`
          : `Auto-fitted to ${targetPages} ${targetPages === 1 ? 'page' : 'pages'} and saved`,
        'success',
      )
    } else if (latest) {
      const top = [...(latest.sectionHeights || [])]
        .sort((a, b) => b.heightPx - a.heightPx)
        .slice(0, 3)
        .map(s => (isZhUi ? `「${s.title}」(${s.heightPx}px)` : `"${s.title}" (${s.heightPx}px)`))
        .join(isZhUi ? '、' : ', ')
      setFitHint(
        isZhUi
          ? `字号与间距已调至可读下限（${curFont}px / ${curLh}× / 边距 ${curMarginY}px），仍超出 ${latest.overflowPx}px。${
              top ? `最占高度的小节：${top}。` : ''
            }`
          : `Typography & margins reached readable floor (${curFont}px / ${curLh}× / ${curMarginY}px margin), still +${latest.overflowPx}px over. ${
              top ? `Tallest sections: ${top}.` : ''
            }`,
      )
    }
    setFitting(false)
  }

  const handleAiCondense = () => {
    if (!targetPages) return
    const latest = preview.current?.measure() ?? pageMetrics
    const top = [...(latest?.sectionHeights || [])]
      .sort((a, b) => b.heightPx - a.heightPx)
      .slice(0, 3)
      .map(s => (isZhUi ? `「${s.title}」(${s.heightPx}px)` : `"${s.title}" (${s.heightPx}px)`))
      .join(isZhUi ? '、' : ', ')
    const paperLbl = PAPER_DIMENSIONS[resolvePaperSize(opts, seed)].label
    setFitHint('')
    launchAgent({
      prompt: isZhUi
        ? `请帮我把这份简历稳稳控回 ${targetPages} 页 ${paperLbl}（当前超出 ${latest?.overflowPx ?? 100}px${
            top ? `，最占高度小节：${top}` : ''
          }）。优先精简最占高度小节里的冗余措辞并保留全部核心量化指标，如有需要可同步微调字号、行距与页边距。`
        : `Please condense this resume cleanly into ${targetPages} ${targetPages === 1 ? 'page' : 'pages'} (${paperLbl}, currently +${
            latest?.overflowPx ?? 100
          }px over${top ? `; tallest sections: ${top}` : ''}). Tighten verbose phrasing in the tallest sections while keeping all quantified metrics, and adjust spacing if needed.`,
      autoSend: true,
    })
  }

  const handleAgentMutation = useCallback(
    (mutation: AgentMutation) => {
      if (mutation.kind === 'md') {
        const prevMd = mdLatestRef.current
        if (mutation.md !== prevMd) {
          pushHistoryBeforeChange('AI Agent 改稿', true, 'md')
          dirtyRef.current = true
          manualEditRef.current = true
          mdLatestRef.current = mutation.md
          setMd(mutation.md)
          setFormExternalRev(v => v + 1)
          if (mutation.changedLines.length) {
            setLiveHighlightLines(mutation.changedLines)
            setLiveHighlightKey(k => k + 1)
          }
        }
        return
      }
      if (mutation.kind === 'opts') {
        pushHistoryBeforeChange('AI Agent 调版式', true, 'opts')
        const curOpts = optsLatestRef.current
        // 完整替换持久化样式字段，仅保留前端瞬态缩放与分页线开关，确保重置/清零生效
        const nextOpts: PaperOptions = {
          ...(curOpts.zoom !== undefined ? { zoom: curOpts.zoom } : {}),
          ...(curOpts.showPages !== undefined ? { showPages: curOpts.showPages } : {}),
          ...(mutation.opts as PaperOptions),
        }
        optsDirtyRef.current = true
        optsLatestRef.current = nextOpts
        setOpts(nextOpts)
        return
      }
      if (mutation.kind === 'template') {
        tplIdLatestRef.current = mutation.templateId
        handleTemplateChange(mutation.templateId)
        return
      }
      if (mutation.kind === 'title') {
        titleLatestRef.current = mutation.title
        setTitle(mutation.title)
        if (rid && hydratedRef.current) {
          repo.updateResume(rid, { title: mutation.title }).catch(() => {})
        }
        return
      }
      if (mutation.kind === 'targetPages') {
        targetPagesLatestRef.current = mutation.targetPages
        setTargetPages(mutation.targetPages)
        setFitHint('')
        if (rid && hydratedRef.current) {
          repo.updateResume(rid, { targetPages: mutation.targetPages }).catch(() => {})
        }
        return
      }
      if (mutation.kind === 'share') {
        extrasRef.current.share_on = mutation.shared ? '1' : '0'
        return
      }
      if (mutation.kind === 'export') {
        const latestOverrides = {
          md: mdLatestRef.current,
          opts: optsLatestRef.current,
          tplId: tplIdLatestRef.current,
          title: titleLatestRef.current,
          targetPages: targetPagesLatestRef.current,
        }
        if (mutation.format === 'pdf') void exportCloud('pdf', latestOverrides)
        else if (mutation.format === 'png') void exportCloud('png', latestOverrides)
        else if (mutation.format === 'docx') void exportDocx(latestOverrides)
        else exportMarkdown(latestOverrides)
        toast(`AI Agent 已为你触发导出 ${mutation.format.toUpperCase()}`, 'success')
      }
    },
    [exportCloud, exportDocx, exportMarkdown, handleTemplateChange, pushHistoryBeforeChange, repo, rid, toast],
  )

  const handleRestoreAgentCheckpoint = useCallback(
    (cp: AgentWorkspaceCheckpoint) => {
      pushHistoryBeforeChange('撤销本轮 AI 改动', true, 'md')
      dirtyRef.current = true
      manualEditRef.current = true
      mdLatestRef.current = cp.md
      setMd(cp.md)
      setFormExternalRev(v => v + 1)
      optsDirtyRef.current = true
      optsLatestRef.current = cp.opts
      setOpts(cp.opts)
      if (cp.tplId !== tplId) {
        preloadSkinBundle(skinHref(templateMeta(cp.tplId)?.slug ?? cp.tplId))
        setTplId(cp.tplId)
        if (rid && hydratedRef.current) repo.updateResume(rid, { templateId: cp.tplId }).catch(() => {})
      }
      if (cp.title !== title) {
        setTitle(cp.title)
        if (rid && hydratedRef.current) repo.updateResume(rid, { title: cp.title }).catch(() => {})
      }
      if (cp.targetPages !== targetPages) {
        setTargetPages(cp.targetPages)
        if (rid && hydratedRef.current) repo.updateResume(rid, { targetPages: cp.targetPages }).catch(() => {})
      }
      toast('已撤销本轮 AI 改动，恢复到改写前状态', 'info')
    },
    [pushHistoryBeforeChange, repo, rid, targetPages, title, toast, tplId],
  )

  const handleSyncThisResume = async () => {
    if (!rid || !isLocalId(rid) || !hydratedRef.current) return
    clearTimeout(saveTimer.current)
    clearTimeout(optsTimer.current)
    dirtyRef.current = false
    setSyncingOne(true)
    setSaveErr('')
    try {
      extrasRef.current.paper_opts = serializePaperOpts(opts)
      await repo.saveExtras(rid, extrasRef.current)
      optsDirtyRef.current = false
      await repo.updateResume(rid, {
        contentMd: md,
        title: title.trim() || meta?.name || tplId,
        templateId: tplId,
        targetPages,
      })
      const { cloudResumeId } = await syncSingleResumeToCloud(rid)
      hydratedIdRef.current = cloudResumeId
      setRid(cloudResumeId)
      onResumeIdChange?.(cloudResumeId)
      await refreshMe()
      toast('已同步到云端', 'success')
    } catch (e: unknown) {
      setSaveErr(`同步云端失败：${e instanceof Error ? e.message : String(e)}`)
    } finally {
      setSyncingOne(false)
    }
  }

  const colorInputVal = (() => {
    const c = opts.color || seed?.primaryBgColor || ''
    const m = c.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i)
    return m ? (m[1].length === 3 ? `#${[...m[1]].map(x => x + x).join('')}` : c) : '#126CE0'
  })()

  const filteredTemplates = useMemo(() => {
    const kw = tplSearch.trim().toLowerCase()
    return CATALOG_ENTRIES.filter(([id, item]) => {
      if (tplLayoutFilter !== 'all') {
        const arch = item.archetype || ''
        const isSidebar = /sidebar|split-page|dark-left|tinted-left|right-rail/i.test(arch)
        const isSplit = /banner-split|swiss-grid|authority|asymmetric|two-col/i.test(arch)
        const isTable = /table|grid|rirekisho|matrix|jis/i.test(arch) || /rirekisho|table|jis/i.test(id)
        if (tplLayoutFilter === 'sidebar' && !isSidebar) return false
        if (tplLayoutFilter === 'split' && !isSplit) return false
        if (tplLayoutFilter === 'table' && !isTable) return false
        if (tplLayoutFilter === 'single' && (isSidebar || isSplit || isTable)) return false
      }
      if (!kw) return true
      return (
        item.name.toLowerCase().includes(kw) ||
        (item.nameEn ?? '').toLowerCase().includes(kw) ||
        id.toLowerCase().includes(kw) ||
        (item.tags ?? []).some(x => x.toLowerCase().includes(kw))
      )
    })
  }, [tplSearch, tplLayoutFilter])

  const markdownSubHeader = (
    <div className="min-h-9 py-1 px-2 border-b border-[var(--border-default)] bg-[var(--surface-subtle)]/75 flex items-center justify-between gap-1.5 flex-wrap shrink-0 text-[11px]">
      <div
        role="toolbar"
        aria-label={(locale !== 'zh' && locale !== 'zh-TW') ? 'Markdown view switch' : 'Markdown 预览、源码与自定义 CSS 切换'}
        className="inline-flex items-center gap-0.5 p-0.5 rounded-[var(--radius-md)] bg-[var(--surface-card)] border border-[var(--border-default)] shrink-0"
      >
        {(
          [
            { id: 'md', label: (locale !== 'zh' && locale !== 'zh-TW') ? 'Preview' : 'MD 预览', icon: 'edit' },
            { id: 'source', label: (locale !== 'zh' && locale !== 'zh-TW') ? 'Source' : '原始源码', icon: 'code' },
            { id: 'css', label: (locale !== 'zh' && locale !== 'zh-TW') ? 'CSS' : '自定义 CSS', icon: 'palette' },
          ] as const
        ).map(tab => {
          const active = tab.id === 'css' ? showCssPane : !showCssPane && editMode === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              aria-pressed={active}
              onClick={() => {
                if (tab.id === 'css') {
                  setShowCssPane(true)
                } else {
                  setShowCssPane(false)
                  handleEditModeChange(tab.id)
                }
              }}
              className={`inline-flex items-center gap-1 h-6 px-1.5 rounded-[var(--radius-sm)] text-[11px] font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                active
                  ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)]'
                  : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]'
              }`}
            >
              <Icon name={tab.icon} size={12} />
              <span>{tab.label}</span>
              {tab.id === 'css' && Boolean(opts.customCss?.trim()) && (
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-fg)]" aria-hidden="true" />
              )}
            </button>
          )
        })}
      </div>

      <div className="flex items-center gap-1 shrink-0">
        <button
          type="button"
          onClick={() => setSubmitTplOpen(true)}
          title={isZhUi ? '将当前排版、配色与自定义 CSS 投稿至官方模板广场' : 'Submit current layout and CSS to community gallery'}
          className="inline-flex items-center gap-1 h-6 px-1.5 rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--surface-card)] text-[11px] font-medium whitespace-nowrap shrink-0 text-[var(--ink-secondary)] hover:border-[var(--brand-ring)] hover:text-[var(--accent-fg)] cursor-pointer transition-colors"
        >
          <Icon name="palette" size={12} />
          <span className="hidden 2xl:inline">{(locale !== 'zh' && locale !== 'zh-TW') ? 'Submit' : '投稿模板'}</span>
        </button>
        {isDesktop && (
          <button
            type="button"
            aria-pressed={splitPreview}
            onClick={() => setSplitPreview(v => !v)}
            title={
              splitPreview
                ? isZhUi
                  ? '隐藏右侧实时画布，专注文档编辑'
                  : 'Hide split preview'
                : isZhUi
                  ? '开启右侧实时画布分屏预览'
                  : 'Show split preview'
            }
            className={`inline-flex items-center gap-1 h-6 px-1.5 rounded-[var(--radius-sm)] border text-[11px] font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              splitPreview
                ? 'border-[var(--brand-ring)]/50 bg-[var(--accent-soft)] text-[var(--accent-fg)]'
                : 'border-[var(--border-default)] bg-[var(--surface-card)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
            }`}
          >
            <Icon name="columns" size={12} />
            <span className="hidden xl:inline">{(locale !== 'zh' && locale !== 'zh-TW') ? 'Split' : '分屏画布'}</span>
          </button>
        )}
      </div>
    </div>
  )

  const sourceEditorNode = (
    <div className="h-full flex flex-col">
      {markdownSubHeader}
      <div className="flex-1 min-h-0">
        <SourceStudioPane
          ref={cmRef}
          md={md}
          baselineMd={baselineMd || md}
          previousMd={undoStackRef.current[undoStackRef.current.length - 1]?.md}
          dark={dark}
          onChange={v => handleCanvasMdChange(v)}
          onInsertSnippet={handleInsertSnippet}
          onQuoteToAgent={handleAddQuote}
          onSaveToMaster={sel => openSaveBackModal(sel.text, sel.sectionTitle)}
          onAddReviewComment={handleAddReviewComment}
        />
      </div>
    </div>
  )

  const customCssEditorNode = (
    <div className="h-full flex flex-col">
      {markdownSubHeader}
      <div className="flex-1 min-h-0">
        <CustomCssTabPane
          customCss={opts.customCss ?? ''}
          onChange={nextCss =>
            handleOptsChange(
              { ...optsLatestRef.current, customCss: nextCss || undefined },
              '编辑自定义 CSS',
            )
          }
          onAskAiCss={prompt => launchAgent({ prompt, autoSend: true })}
        />
      </div>
    </div>
  )

  const mdEditorNode = (
    <div className="h-full flex flex-col">
      {markdownSubHeader}
      <div className="flex-1 min-h-0">
        <Suspense
          fallback={
            <div className="p-5 space-y-3">
              <Skeleton className="h-6 w-1/3" />
              <Skeleton lines={6} />
            </div>
          }
        >
          <ContentEditor
            ref={contentEditorRef}
            md={md}
            externalRev={formExternalRev}
            fullWidth={isDesktop ? !splitPreview : true}
            onInsertImage={f => void insertInlineImage(f)}
            onInsertSnippet={handleInsertSnippet}
            imageConfigs={opts.images}
            onUpdateImageConfig={handleUpdateImageConfig}
            onReplaceInlineImage={(img, f) => void replaceInlineImage(img, f)}
            onRemoveInlineImage={removeInlineImage}
            onTriggerAi={req => launchAgent(req)}
            onQuoteToAgent={handleAddQuote}
            onAddReviewComment={handleAddReviewComment}
            onMd={v => handleCanvasMdChange(v)}
          />
        </Suspense>
      </div>
    </div>
  )

  const formEditorNode = (
    <StructuredFormEditor
      md={md}
      externalRev={formExternalRev}
      onMdChange={nextMd => handleCanvasMdChange(nextMd)}
      opts={opts}
      photo={photo}
      hasDefaultAvatar={hasDefaultAvatar}
      onUploadPhoto={f => void uploadPhoto(f)}
      onClearPhoto={() => void clearPhoto()}
      onInsertImage={f => void insertInlineImage(f)}
      onUpdateImageConfig={handleUpdateImageConfig}
      onReplaceInlineImage={(img, f) => void replaceInlineImage(img, f)}
      onRemoveInlineImage={removeInlineImage}
      editingWatermarkKey={editingWatermarkKey}
      onToggleWatermarkEdit={key => setEditingWatermarkKey(cur => (cur === key ? null : key))}
      onRequireLogin={reason => setLoginPrompt({ open: true, reason })}
      onSwitchToCanvas={() => {
        if (isDesktop) handleEditModeChange('canvas')
        else setMobilePane('canvas-edit')
      }}
      focusSectionRequest={formFocusSection}
      onFocusPreviewSection={target => preview.current?.focusModule(target)}
      targetJd={targetJd}
      scenarioId={scenarioId}
      personas={personas}
      reviewComments={reviewComments}
      onAddReviewComment={handleAddReviewComment}
      onAskAi={req => launchAgent(req)}
    />
  )

  const editorNode =
    editMode === 'form'
      ? formEditorNode
      : showCssPane
        ? customCssEditorNode
        : editMode === 'source'
          ? sourceEditorNode
          : mdEditorNode

  const inferSectionFromTitle = (secTitle?: string): SectionKey => {
    const s = (secTitle || '').toLowerCase()
    if (/教育|学历|edu/.test(s)) return 'education'
    if (/工作|职业|work|experience/.test(s)) return 'work'
    if (/实习|intern/.test(s)) return 'internship'
    if (/科研|学术|论文|research|pub/.test(s)) return 'research'
    if (/项目|project/.test(s)) return 'project'
    if (/奖项|荣誉|award/.test(s)) return 'award'
    if (/技能|skill/.test(s)) return 'skill'
    if (/评价|总结|summary/.test(s)) return 'selfeval'
    return 'project'
  }

  const openSaveBackModal = (seedContent?: string, secTitle?: string) => {
    setSaveBackDlg({
      open: true,
      section: inferSectionFromTitle(secTitle),
      title: secTitle?.trim() || title.trim() || '简历精选经历',
      contentMd: (seedContent ?? mdLatestRef.current ?? '').trim(),
    })
  }

  const masterNode = (
    <MasterLibrary
      masterId={activeMasterId}
      masters={masters}
      onSelectMaster={nextId => {
        setActiveMasterId(nextId)
        onSelectMaster?.(nextId)
      }}
      onOpenSaveBack={() => openSaveBackModal(mdLatestRef.current)}
      initialSelections={initSelRefs}
      pendingRecompose={pendingRecompose}
      onRecompose={handleRecompose}
      onSelect={handleSelectChange}
      onRequireLogin={reason => setLoginPrompt({ open: true, reason })}
      templateId={tplId}
      targetPages={targetPages}
    />
  )

  const editorCopy = getEditorCopy(locale)

  const outlineNode = (
    <div className="p-2.5 space-y-1">
      <div className="px-2 py-1 text-[10.5px] font-semibold uppercase tracking-wider text-[var(--ink-muted)] flex items-center justify-between">
        <span>{isZhUi ? '实时文档结构' : editorCopy.tabs.outline}</span>
        <span className="font-studio-mono">{outlineNodes.length}</span>
      </div>
      {!outlineNodes.length ? (
        <div className="px-2 py-6 text-center text-xs text-[var(--ink-muted)]">
          {isZhUi ? (
            <>
              使用 <code>#</code> / <code>##</code> 标题后，结构大纲会实时显示在这里。
            </>
          ) : (
            <>
              Add <code>#</code> / <code>##</code> headings to populate the document outline.
            </>
          )}
        </div>
      ) : (
        outlineNodes.map(node => (
          <button
            key={node.id}
            type="button"
            onClick={() => jumpToLine(node.line)}
            className={`w-full h-7 px-2 rounded-[var(--radius-md)] flex items-center justify-between gap-2 text-xs text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)] cursor-pointer transition-colors ${
              node.level === 3 ? 'pl-6' : node.level === 2 ? 'pl-3' : 'font-semibold text-[var(--ink-primary)]'
            }`}
          >
            <span className="flex items-center gap-1.5 min-w-0">
              <span
                className={
                  node.level === 1
                    ? 'text-[var(--accent-fg)]'
                    : node.level === 2
                      ? 'text-[var(--comp-fg)]'
                      : 'text-[var(--ink-muted)]'
                }
              >
                {node.level === 1 ? '#' : node.level === 2 ? '◆' : '·'}
              </span>
              <span className="truncate">{node.title}</span>
            </span>
            <span className="font-studio-mono text-[10px] text-[var(--ink-muted)] shrink-0">
              L{node.line}
            </span>
          </button>
        ))
      )}
    </div>
  )

  const leftRailNode = (
    <div className="h-full flex flex-col bg-[var(--surface-card)] overflow-hidden">
      <div className="p-2 border-b border-[var(--border-default)] shrink-0">
        <Tabs
          size="sm"
          fullWidth
          ariaLabel={isZhUi ? '左侧工作台面板' : 'Left workspace panel'}
          value={leftTab}
          onChange={setLeftTab}
          options={[
            { value: 'outline', label: isZhUi ? '大纲图层' : editorCopy.tabs.outline },
            { value: 'master', label: isZhUi ? '母库组件' : editorCopy.tabs.master },
          ]}
        />
      </div>
      <div className="flex-1 min-h-0 overflow-y-auto">
        <div className={leftTab === 'outline' ? 'block' : 'hidden'}>{outlineNode}</div>
        <div className={leftTab === 'master' ? 'h-full' : 'hidden'}>{masterNode}</div>
      </div>
    </div>
  )

  const previewNode = (
    <div className="h-full flex flex-col">
      {seedError && (
        <div className="p-2">
          <Alert tone="danger">{seedError}</Alert>
        </div>
      )}
      {histPreviewVer && (
        <div className="px-3 py-1.5 border-b border-[var(--brand-ring)]/50 bg-[var(--accent-soft)] text-[var(--accent-fg)] text-xs flex items-center justify-between gap-2 shrink-0">
          <span className="truncate font-medium">
            {isZhUi
              ? `正在画布回放历史快照（${new Date(histPreviewVer.createdAt).toLocaleString()}）· 仅预览未覆盖当前稿`
              : `Previewing snapshot (${new Date(histPreviewVer.createdAt).toLocaleString()}) · Read-only`}
          </span>
          <Button variant="ghost" size="sm" onClick={() => setHistPreviewVer(null)}>
            {isZhUi ? '退出回放' : 'Exit preview'}
          </Button>
        </div>
      )}
      <div className="flex-1 min-h-0">
        <PreviewPane
          ref={preview}
          md={histPreviewVer?.contentMd ?? md}
          skinCss={skinHref(meta?.slug ?? tplId)}
          seed={seed}
          opts={opts}
          autoFit={autoFitZoom}
          photo={photo}
          targetPages={targetPages}
          templateName={title.trim() || localizedTplName}
          highlightLines={liveHighlightLines}
          highlightKey={liveHighlightKey}
          onMetrics={setPageMetrics}
          onZoomChange={setLiveZoom}
          onUserZoomChange={handleUserZoomChange}
          onPaperViewChange={handlePaperViewChange}
          onCanvasMdChange={
            histPreviewVer
              ? undefined
              : isDesktop
                ? editMode === 'form'
                  ? undefined
                  : handleCanvasMdChange
                : mobilePane === 'canvas-edit'
                  ? handleCanvasMdChange
                  : undefined
          }
          onAvatarChange={handleAvatarChange}
          onAvatarBoxChange={setAvatarBox}
          onRequestReplaceAvatar={() => avatarPickerRef.current?.click()}
          onRequestReplaceInlineImage={img => {
            pendingInlineReplaceRef.current = img
            inlineReplacePickerRef.current?.click()
          }}
          onRemoveInlineImage={removeInlineImage}
          onInlineImageConfigChange={handleUpdateImageConfig}
          editingWatermarkKey={editingWatermarkKey}
          onExitWatermarkEdit={() => setEditingWatermarkKey(null)}
          onSelectModule={handleSelectCanvasModule}
          onMoveModule={handleMoveCanvasModule}
          onDeleteModule={handleDeleteCanvasModule}
          onAskAiForSelection={(sel, presetPrompt) =>
            launchAgent({
              prompt: presetPrompt || '',
              autoSend: false,
              selection: sel,
            })
          }
          onQuoteToAgent={handleAddQuote}
          onSaveToMaster={sel => openSaveBackModal(sel.text, sel.sectionTitle)}
          onAddReviewComment={handleAddReviewComment}
          pendingCommentCount={pendingCommentsCount}
          onRequireLogin={reason => setLoginPrompt({ open: true, reason })}
        />
      </div>
    </div>
  )

  const inspectorNode = (
    <InspectorPanel
      tplName={localizedTplName}
      onOpenTemplateDrawer={() => setTplDrawerOpen(true)}
      opts={opts}
      onOptsChange={handleOptsChange}
      autoFitZoom={autoFitZoom}
      onAutoFitZoomChange={setAutoFitZoom}
      liveZoom={liveZoom}
      onUserZoomChange={handleUserZoomChange}
      seed={seed}
      colorInputVal={colorInputVal}
      targetPages={targetPages}
      onTargetPagesChange={v => {
        setTargetPages(v)
        setFitHint('')
        if (rid) repo.updateResume(rid, { targetPages: v }).catch(() => setSaveErr('页数设置保存失败'))
      }}
      pageMetrics={pageMetrics}
      fitting={fitting}
      onAutoFit={() => void handleAutoFit()}
      hasDefaultAvatar={hasDefaultAvatar}
      photo={photo}
      avatarBox={avatarBox}
      onUploadPhoto={f => void uploadPhoto(f)}
      onClearPhoto={() => void clearPhoto()}
      onInsertImage={f => void insertInlineImage(f)}
      onUpdateImageConfig={handleUpdateImageConfig}
      onReplaceInlineImage={(img, f) => void replaceInlineImage(img, f)}
      onRemoveInlineImage={removeInlineImage}
      editingWatermarkKey={editingWatermarkKey}
      onToggleWatermarkEdit={key => setEditingWatermarkKey(cur => (cur === key ? null : key))}
      onExportMd={exportMarkdown}
      onExportPng={() => void exportCloud('png')}
      onExportDocx={exportDocx}
      onInspectElements={() => preview.current?.inspectElements() ?? {}}
      md={md}
      targetJd={targetJd}
      onTargetJdChange={handleTargetJdChange}
      onAskAi={prompt => launchAgent({ prompt, autoSend: true })}
      exporting={exporting}
      activeTab={rightDockTab === 'ats' ? 'ats' : 'style'}
      onTabChange={next => setRightDockTab(next)}
      hideHeaderTabs={isDesktop}
    />
  )

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-[var(--surface-card)] text-[var(--ink-primary)]">
      <input
        ref={avatarPickerRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={e => {
          const f = e.target.files?.[0]
          if (f) void uploadPhoto(f)
          e.target.value = ''
        }}
      />
      <input
        ref={inlineReplacePickerRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={e => {
          const f = e.target.files?.[0]
          const target = pendingInlineReplaceRef.current
          pendingInlineReplaceRef.current = null
          if (f && target) void replaceInlineImage(target, f)
          e.target.value = ''
        }}
      />
      <EditorToolbar
        title={title}
        onTitleChange={setTitle}
        onTitleCommit={() => {
          const nextTitle = title.trim()
          if (rid && hydratedRef.current && nextTitle) {
            if (nextTitle !== committedTitleRef.current) {
              const prevTitle = committedTitleRef.current
              titleLatestRef.current = prevTitle
              pushHistoryBeforeChange(isZhUi ? '修改简历标题' : 'Rename resume', true, 'md')
              titleLatestRef.current = nextTitle
              committedTitleRef.current = nextTitle
            }
            repo.updateResume(rid, { title: nextTitle }).catch(() => setSaveErr(isZhUi ? '标题保存失败' : 'Failed to save title'))
          }
        }}
        tplName={localizedTplName}
        onOpenTemplateDrawer={() => setTplDrawerOpen(true)}
        libOpen={libOpen}
        onToggleLib={() => setLibOpen(v => !v)}
        inspectorOpen={inspectorOpen}
        onToggleInspector={() => setInspectorOpen(v => !v)}
        editMode={editMode}
        onEditModeChange={handleEditModeChange}
        splitPreview={splitPreview}
        onToggleSplitPreview={() => setSplitPreview(v => !v)}
        onInsertSnippet={handleInsertSnippet}
        canUndo={undoDepth > 0}
        canRedo={redoDepth > 0}
        undoLabel={undoLabel}
        redoLabel={redoLabel}
        onUndo={handleCanvasUndo}
        onRedo={handleCanvasRedo}
        opts={opts}
        onOptsChange={handleOptsChange}
        autoFitZoom={autoFitZoom}
        onAutoFitZoomChange={setAutoFitZoom}
        liveZoom={liveZoom}
        onUserZoomChange={handleUserZoomChange}
        seed={seed}
        colorInputVal={colorInputVal}
        targetPages={targetPages}
        onTargetPagesChange={v => {
          setTargetPages(v)
          setFitHint('')
          if (rid) repo.updateResume(rid, { targetPages: v }).catch(() => setSaveErr('页数设置保存失败'))
        }}
        pageMetrics={pageMetrics}
        fitting={fitting}
        onAutoFit={() => void handleAutoFit()}
        hasDefaultAvatar={hasDefaultAvatar}
        photo={photo}
        avatarBox={avatarBox}
        onUploadPhoto={f => void uploadPhoto(f)}
        onClearPhoto={() => void clearPhoto()}
        onInsertImage={f => void insertInlineImage(f)}
        onUpdateImageConfig={handleUpdateImageConfig}
        onReplaceInlineImage={(img, f) => void replaceInlineImage(img, f)}
        onRemoveInlineImage={removeInlineImage}
        editingWatermarkKey={editingWatermarkKey}
        onToggleWatermarkEdit={key => setEditingWatermarkKey(cur => (cur === key ? null : key))}
        rid={rid}
        onCopyLiveLink={rid && !isLocalId(rid) ? () => void handleCopyLiveLink() : undefined}
        onOpenSubmitTemplate={() => setSubmitTplOpen(true)}
        onOpenCritiqueShare={() => setCritiqueOpen(true)}
        onOpenHistory={async () => {
          if (!rid) return
          setHist(await repo.resumeVersions(rid).catch(() => []))
          setHistOpen(true)
        }}
        aiOpen={isDesktop ? (inspectorOpen && rightDockTab === 'ai') || aiPopout : aiOpen}
        onToggleAi={() => toggleAiPanel()}
        saveErr={saveErr}
        isAuthed={isAuthed}
        onLogin={() => login()}
        syncingOne={syncingOne}
        onSyncOne={() => void handleSyncThisResume()}
        exporting={exporting}
        md={md}
        targetJd={targetJd}
        onTargetJdChange={handleTargetJdChange}
        onAskAi={prompt => launchAgent({ prompt, autoSend: true })}
        onPrintPdf={printPdf}
        onExportCloud={kind => void exportCloud(kind)}
        onExportDualPdf={() => void exportDualPdf()}
        templateAtsTier={meta ? getTemplateAtsTier(meta) : undefined}
        onExportMd={exportMarkdown}
        onExportDocx={() => void exportDocx()}
        onInspectElements={() => preview.current?.inspectElements() ?? {}}
        onBack={() => void handleBack()}
      />

      {saveErr && (
        <div
          className="px-3.5 py-1.5 border-b border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] text-[var(--status-danger-fg)] text-xs flex items-center justify-between gap-2 shrink-0"
          role="alert"
        >
          <span className="truncate">{saveErr}</span>
          <Button variant="ghost" size="sm" onClick={() => setSaveErr('')}>
            关闭
          </Button>
        </div>
      )}

      {showImportRescue && (
        <div className="px-4 py-2 border-b border-[var(--border-default)] bg-[var(--surface-sky)] text-[var(--accent-fg)] text-xs flex items-center justify-between gap-2 flex-wrap shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Icon name="sparkles" size={14} />
            <span>外部简历已导入并自动映射为标准 CVMD 1.0。如果原始 PDF 版式较复杂或想进一步量化润色，可让 AI Agent 一键整理：</span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <Button
              variant="primary"
              size="sm"
              icon="sparkles"
              onClick={() => {
                setShowImportRescue(false)
                launchAgent({
                  prompt:
                    '这份简历刚从旧文件导入，请在不丢失、不编造任何真实信息的前提下，帮我整理为干净规范的 CVMD 1.0 多栏排版结构（含页眉图标、规范日期分栏与加粗核心指标），并顺便检查推荐一套最契合我行业的模板。',
                  autoSend: true,
                })
              }}
            >
              AI Agent 一键智能整理
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setShowImportRescue(false)}>
              保持原样
            </Button>
          </div>
        </div>
      )}

      {fitHint && (
        <div className="px-3.5 py-1.5 border-b border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] text-[var(--status-warning-fg)] text-xs flex items-center justify-between gap-2 flex-wrap shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Icon name="alert-circle" size={14} />
            <span>{fitHint}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button
              variant="primary"
              size="sm"
              icon="sparkles"
              onClick={() => handleAiCondense()}
            >
              AI Agent 智能精简至 {targetPages} 页
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setFitHint('')}>
              关闭
            </Button>
          </div>
        </div>
      )}

      {/* 单一活跃工作区树：桌面端（>=1024px）拖拽四栏 / 移动端（<1024px）三段切换，确保 preview/cmRef 与 MasterLibrary 不双挂载 */}
      {isDesktop ? (
        <div className="relative flex flex-1 min-h-0 overflow-hidden">
          <Group orientation="horizontal" className="h-full w-full">
            {libOpen && (
              <>
                <Panel id="studio-left" defaultSize={224} minSize={168} maxSize={340}>
                  {leftRailNode}
                </Panel>
                <Separator className="studio-resize-handle" />
              </>
            )}

            {editMode !== 'canvas' && (
              <>
                <Panel id="studio-editor" minSize={editMode === 'form' ? 320 : 240}>
                  <section
                    aria-label={
                      editMode === 'form'
                        ? isZhUi
                          ? '填表编辑区'
                          : 'Structured form editor'
                        : editMode === 'source'
                          ? isZhUi
                            ? '原始源码编辑区'
                            : 'Raw Markdown source editor'
                          : isZhUi
                            ? '标准 Markdown 编辑区'
                            : 'Markdown editor'
                    }
                    className="h-full bg-[var(--surface-card)] overflow-hidden"
                  >
                    {editorNode}
                  </section>
                </Panel>
                {(editMode === 'form' || splitPreview) && <Separator className="studio-resize-handle" />}
              </>
            )}

            {(editMode === 'canvas' || editMode === 'form' || splitPreview) && (
              <Panel id="studio-preview" minSize={280}>
                <section
                  aria-label={
                    editMode === 'form'
                      ? isZhUi
                        ? '实时简历预览区'
                        : 'Live resume preview'
                      : isZhUi
                        ? '完整简历画布直改区'
                        : 'Interactive resume canvas'
                  }
                  className="h-full overflow-hidden"
                >
                  {previewNode}
                </section>
              </Panel>
            )}

            {inspectorOpen && (
              <>
                <Separator className="studio-resize-handle" />
                <Panel id="studio-right" defaultSize={320} minSize={280} maxSize={560}>
                  <aside
                    ref={rightDockAsideRef}
                    aria-label={isZhUi ? '右侧工作室工作坞' : 'Studio inspector panel'}
                    className="h-full flex flex-col bg-[var(--surface-card)] border-l border-[var(--border-default)] overflow-hidden"
                  >
                    {/* 统一三合一顶栏：样式 | 体检 ATS | AI Agent */}
                    <div className="h-11 px-2.5 border-b border-[var(--border-default)] flex items-center gap-1.5 shrink-0 bg-[var(--surface-card)]">
                      <div className="flex-1 grid grid-cols-3 gap-0.5 p-0.5 rounded-[var(--radius-md)] bg-[var(--surface-subtle)]">
                        {(
                          [
                            ['style', getEditorCopy(locale).tabs.style],
                            ['ats', getEditorCopy(locale).tabs.ats],
                            ['ai', getEditorCopy(locale).tabs.ai],
                          ] as const
                        ).map(([tabKey, label]) => {
                          const active = rightDockTab === tabKey
                          return (
                            <button
                              key={tabKey}
                              type="button"
                              aria-pressed={active}
                              onClick={() => {
                                setRightDockTab(tabKey)
                                if (tabKey === 'ai') {
                                  setAiMounted(true)
                                  setAiOpen(true)
                                }
                              }}
                              className={`h-7 px-1.5 rounded-[var(--radius-sm)] text-[11.5px] font-medium cursor-pointer transition-colors inline-flex items-center justify-center gap-1 truncate ${
                                active
                                  ? tabKey === 'ai'
                                    ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)] font-semibold'
                                    : 'bg-[var(--surface-card)] text-[var(--ink-primary)] border border-[var(--border-default)] font-semibold'
                                  : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                              }`}
                            >
                              {tabKey === 'ai' && <Icon name="sparkles" size={12} />}
                              <span className="truncate">{label}</span>
                              {tabKey === 'ai' && pendingCommentsCount + quotedItems.length > 0 && (
                                <span className="px-1 rounded-full bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)] font-studio-mono text-[9.5px] leading-4 shrink-0">
                                  {pendingCommentsCount + quotedItems.length}
                                </span>
                              )}
                            </button>
                          )
                        })}
                      </div>
                      <IconButton
                        icon="x"
                        label={getEditorCopy(locale).toolbar.toggleRightCollapse}
                        size="sm"
                        onClick={() => setInspectorOpen(false)}
                      />
                    </div>

                    {/* 样式 / ATS 检查器面板 */}
                    <div className={rightDockTab === 'ai' ? 'hidden' : 'flex-1 min-h-0 overflow-hidden'}>
                      {inspectorNode}
                    </div>

                    {/* 浮动宽屏态下，AI 标签内展示简洁停靠提示 */}
                    {rightDockTab === 'ai' && aiPopout && (
                      <div className="flex-1 min-h-0 p-4 flex flex-col items-center justify-center text-center gap-3">
                        <div className="w-10 h-10 rounded-[var(--radius-lg)] bg-[var(--accent-soft)] text-[var(--accent-fg)] flex items-center justify-center">
                          <Icon name="sparkles" size={20} />
                        </div>
                        <div className="space-y-1">
                          <div className="text-[13px] font-semibold text-[var(--ink-primary)]">
                            {locale === 'zh' || locale === 'zh-TW' ? 'AI Agent 已在宽屏浮窗中打开' : 'AI Agent is open in wide view'}
                          </div>
                          <p className="text-[12px] text-[var(--ink-secondary)] leading-relaxed">
                            {locale === 'zh' || locale === 'zh-TW'
                              ? '适合浏览复杂表格与代码 Diff，画布仍会实时同步刷新。'
                              : 'Ideal for reviewing diffs and tables while the canvas stays live.'}
                          </p>
                        </div>
                        <Button variant="secondary" size="sm" icon="minimize" onClick={() => setAiPopout(false)}>
                          {getEditorCopy(locale).agent.dockBack}
                        </Button>
                      </div>
                    )}

                    {/* 停靠态占位槽：实际单纤维 AiAgentPanel 在 Group 外部覆盖定位，收起右侧工作坞也绝不卸载浮窗流 */}
                    {rightDockTab === 'ai' && !aiPopout && <div className="flex-1 min-h-0" aria-hidden="true" />}
                  </aside>
                </Panel>
              </>
            )}
          </Group>

          {/* 单一挂载 AI Agent 纤维（置于 Group 外部）：停靠 / 680px 浮窗 / 收起右侧栏之间切换永不卸载，SSE 与本地轮询零中断 */}
          {aiMounted && (
            <div
              className={
                aiPopout
                  ? 'fixed right-5 top-14 bottom-5 w-[min(680px,calc(100vw-40px))] z-[var(--z-modal)] rounded-[var(--radius-xl)] border border-[var(--border-floating)] bg-[var(--surface-card)] overflow-hidden flex flex-col'
                  : inspectorOpen && rightDockTab === 'ai'
                    ? 'absolute right-0 top-11 bottom-0 z-[var(--z-sticky)] flex flex-col bg-[var(--surface-card)] border-l border-[var(--border-default)] overflow-hidden'
                    : 'hidden'
              }
              style={!aiPopout && inspectorOpen && rightDockTab === 'ai' ? { width: rightDockWidth } : undefined}
            >
              <Suspense
                fallback={
                  <div className="p-4 space-y-3">
                    <Skeleton className="h-6 w-1/2" />
                    <Skeleton lines={6} />
                  </div>
                }
              >
                <AiAgentPanel
                  resumeKey={rid || `tpl:${tplId}`}
                  resumeId={rid && !isLocalId(rid) ? rid : undefined}
                  isLocalDraft={Boolean(rid && isLocalId(rid))}
                  syncingCloud={syncingOne}
                  onSyncToCloud={rid && isLocalId(rid) ? () => void handleSyncThisResume() : undefined}
                  masterId={activeMasterId || null}
                  md={md}
                  templateId={tplId}
                  templateName={localizedTplName}
                  title={title}
                  targetPages={targetPages}
                  opts={opts}
                  seed={seed}
                  hasPhoto={Boolean(photo || hasDefaultAvatar)}
                  pageMetrics={pageMetrics}
                  targetJd={targetJd}
                  onTargetJdChange={handleTargetJdChange}
                  scenarioId={scenarioId}
                  onScenarioChange={setScenarioId}
                  personas={personas}
                  onPersonasChange={setPersonas}
                  reviewComments={reviewComments}
                  onDeleteReviewComment={handleDeleteReviewComment}
                  onMarkCommentsApplied={handleMarkCommentsApplied}
                  onClearAppliedComments={handleClearAppliedComments}
                  quotedItems={quotedItems}
                  onRemoveQuote={handleRemoveQuote}
                  onClearQuotes={handleClearQuotes}
                  onApplyMutation={handleAgentMutation}
                  onRestoreCheckpoint={handleRestoreAgentCheckpoint}
                  onJumpToLine={jumpToLine}
                  pendingLaunch={agentLaunch}
                  onConsumedLaunch={id => setAgentLaunch(cur => (cur?.id === id ? null : cur))}
                  embedded
                  isPopout={aiPopout}
                  onTogglePopout={() => {
                    setAiPopout(v => {
                      const next = !v
                      if (!next) {
                        setInspectorOpen(true)
                        setRightDockTab('ai')
                      }
                      return next
                    })
                  }}
                  onClose={aiPopout ? () => setAiPopout(false) : undefined}
                  onRequireLogin={reason => setLoginPrompt({ open: true, reason })}
                />
              </Suspense>
            </div>
          )}
        </div>
      ) : (
        <div className="flex flex-1 flex-col min-h-0 overflow-hidden">
          <div className="h-10 px-3 border-b border-[var(--border-default)] bg-[var(--surface-card)] flex items-center gap-1.5 shrink-0">
            <div className="flex-1 grid grid-cols-2 gap-1 p-0.5 rounded-[var(--radius-lg)] bg-[var(--surface-subtle)]">
              <button
                type="button"
                aria-pressed={mobilePane === 'form'}
                onClick={() => {
                  setMobilePane('form')
                  setFormExternalRev(v => v + 1)
                }}
                className={`h-7 rounded-[var(--radius-md)] inline-flex items-center justify-center gap-1.5 text-xs font-medium cursor-pointer transition-colors ${
                  mobilePane === 'form'
                    ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] border border-[var(--border-default)]'
                    : 'text-[var(--ink-secondary)]'
                }`}
              >
                <Icon name="list" size={13} />
                <span>{t('editor.mode.formShort')}</span>
              </button>
              <button
                type="button"
                aria-pressed={mobilePane === 'preview' || mobilePane === 'canvas-edit'}
                onClick={() => setMobilePane('preview')}
                className={`h-7 rounded-[var(--radius-md)] inline-flex items-center justify-center gap-1.5 text-xs font-medium cursor-pointer transition-colors ${
                  mobilePane === 'preview' || mobilePane === 'canvas-edit'
                    ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] border border-[var(--border-default)]'
                    : 'text-[var(--ink-secondary)]'
                }`}
              >
                <Icon name="eye" size={13} />
                <span>{t('editor.mode.previewShort')}</span>
              </button>
            </div>

            <DropdownMenu
              align="right"
              widthClass="min-w-[184px]"
              trigger={({ open, toggle }) => (
                <Button
                  variant={
                    open ||
                    mobilePane === 'canvas-edit' ||
                    mobilePane === 'md' ||
                    mobilePane === 'source' ||
                    mobilePane === 'master'
                      ? 'accent'
                      : 'secondary'
                  }
                  size="sm"
                  iconRight="chevron-down"
                  aria-expanded={open}
                  onClick={toggle}
                >
                  {t('editor.mode.moreShort')}
                </Button>
              )}
              items={[
                {
                  id: 'm-canvas-edit',
                  label: t('editor.mode.canvas'),
                  icon: 'edit',
                  onSelect: () => setMobilePane('canvas-edit'),
                },
                {
                  id: 'm-md',
                  label: t('editor.mode.md'),
                  icon: 'file-text',
                  onSelect: () => {
                    setShowCssPane(false)
                    setEditMode('md')
                    setMobilePane('md')
                  },
                },
                {
                  id: 'm-source',
                  label: t('editor.mode.source'),
                  icon: 'code',
                  onSelect: () => {
                    setShowCssPane(false)
                    setEditMode('source')
                    setMobilePane('source')
                  },
                },
                {
                  id: 'm-master',
                  label: t('editor.mode.proMaster'),
                  icon: 'layers',
                  dividerBefore: true,
                  onSelect: () => setMobilePane('master'),
                },
              ]}
            />
          </div>
          <div className="flex-1 min-h-0 overflow-hidden relative">
            <div className={mobilePane === 'form' ? 'h-full overflow-hidden' : 'hidden'}>{formEditorNode}</div>
            <div className={mobilePane === 'master' ? 'h-full overflow-y-auto bg-[var(--surface-card)]' : 'hidden'}>
              {masterNode}
            </div>
            <div className={mobilePane === 'source' ? 'h-full overflow-hidden bg-[var(--surface-card)]' : 'hidden'}>
              {sourceEditorNode}
            </div>
            <div className={mobilePane === 'md' ? 'h-full overflow-hidden bg-[var(--surface-card)]' : 'hidden'}>
              {mdEditorNode}
            </div>
            <div className={mobilePane === 'preview' || mobilePane === 'canvas-edit' ? 'h-full overflow-hidden' : 'hidden'}>
              {previewNode}
            </div>
          </div>
        </div>
      )}

      {/* 模板切换抽屉（扁平色块舞台 · 全语种 + 版式结构筛选 + 零白闪 ResumeThumb） */}
      <Drawer
        open={tplDrawerOpen}
        onClose={() => setTplDrawerOpen(false)}
        title={isZhUi ? '更换排版皮肤' : 'Switch Layout Template'}
        description={
          isZhUi
            ? `共 ${CATALOG_ENTRIES.length} 套原创与精修皮肤，跨版式自动适配不丢文字`
            : `${CATALOG_ENTRIES.length} original layouts — switch anytime without losing content`
        }
        side="left"
        widthClass="w-full max-w-[420px]"
      >
        <div className="space-y-3">
          <Input
            type="search"
            aria-label={isZhUi ? '搜索皮肤名称或标签' : 'Search templates by role, style or ID'}
            placeholder={isZhUi ? '搜索岗位、风格或编号…' : 'Search role, style, or template ID…'}
            value={tplSearch}
            onChange={e => setTplSearch(e.target.value)}
          />
          <div className="flex items-center gap-1 flex-wrap">
            {(
              [
                { id: 'all', label: isZhUi ? '全部版式' : 'All' },
                { id: 'single', label: isZhUi ? '经典单栏' : 'Single-Col' },
                { id: 'sidebar', label: isZhUi ? '双栏侧栏' : 'Sidebar' },
                { id: 'split', label: isZhUi ? '通栏/瑞士格' : 'Split Grid' },
                { id: 'table', label: isZhUi ? '表格/履历书' : 'Table / JIS' },
              ] as const
            ).map(pill => {
              const active = tplLayoutFilter === pill.id
              return (
                <button
                  key={pill.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setTplLayoutFilter(pill.id)}
                  className={`h-6 px-2.5 rounded-full text-[11px] font-medium cursor-pointer transition-colors ${
                    active
                      ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)] border border-[var(--brand-ring)]/40'
                      : 'bg-[var(--surface-subtle)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] border border-transparent'
                  }`}
                >
                  {pill.label}
                </button>
              )
            })}
          </div>
          <div className="grid grid-cols-2 gap-3">
            {filteredTemplates.map(([id, item]) => {
              const active = id === tplId
              const displayName = !isZhUi && item.nameEn ? item.nameEn : item.name
              return (
                <button
                  key={id}
                  type="button"
                  onMouseEnter={() => {
                    void loadTemplateSeed(id).catch(() => {})
                    preloadSkinBundle(skinHref(item.slug ?? id))
                  }}
                  onClick={() => handleTemplateChange(id)}
                  className={`text-left rounded-[var(--radius-lg)] border-[1.5px] overflow-hidden cursor-pointer transition-colors ${
                    active
                      ? 'border-[var(--brand-ring)] bg-[var(--accent-soft)]'
                      : 'border-[var(--border-default)] hover:border-[var(--brand-ring)] bg-[var(--surface-subtle)]'
                  }`}
                >
                  <div className="p-2.5 pb-1.5">
                    <ResumeThumb src={coverImgSrc(id, item.slug)} alt={displayName} />
                  </div>
                  <div className="px-2.5 py-1.5 bg-[var(--surface-card)] border-t border-[var(--border-default)]">
                    <div className="text-xs font-medium truncate">{displayName}</div>
                  </div>
                </button>
              )
            })}
          </div>
        </div>
      </Drawer>

      <VersionHistoryDrawer
        open={histOpen}
        rid={rid}
        currentMd={md}
        versions={hist}
        previewVersionId={histPreviewVer?.id ?? null}
        onPreviewVersion={setHistPreviewVer}
        onSaveSnapshot={
          rid
            ? async () => {
                try {
                  const nextList = await repo.createVersion(rid, mdLatestRef.current)
                  setHist(nextList)
                  toast('已保存当前版本快照', 'success')
                } catch (e: unknown) {
                  toast(`保存快照失败：${e instanceof Error ? e.message : String(e)}`, 'error')
                }
              }
            : undefined
        }
        onRestore={async vid => {
          if (!rid) return
          clearTimeout(saveTimer.current)
          dirtyRef.current = false
          try {
            pushHistoryBeforeChange('恢复历史快照', true, 'md')
            const r = await repo.restoreVersion(rid, vid)
            manualEditRef.current = true
            mdLatestRef.current = r.contentMd
            setMd(r.contentMd)
            setFormExternalRev(v => v + 1)
            setHistPreviewVer(null)
            setHist(await repo.resumeVersions(rid).catch(() => hist))
            setHistOpen(false)
            toast('已恢复历史版本（可点击顶部「撤回」还原）', 'success')
          } catch (e: unknown) {
            toast(`恢复历史版本失败：${e instanceof Error ? e.message : String(e)}`, 'error')
          }
        }}
        onClose={() => {
          setHistPreviewVer(null)
          setHistOpen(false)
        }}
      />

      {!isDesktop && aiMounted && (
        <Drawer
          open={aiOpen}
          onClose={() => setAiOpen(false)}
          title={isZhUi ? 'AI 简历 Agent' : 'AI Resume Agent'}
          hideHeader
          bodyClassName="p-0 overflow-hidden flex flex-col"
          side="right"
          widthClass="w-full max-w-[420px]"
        >
          <div className="flex-1 min-h-0">
            <Suspense fallback={<div className="p-4"><Skeleton lines={6} /></div>}>
              <AiAgentPanel
                resumeKey={rid || `tpl:${tplId}`}
                resumeId={rid && !isLocalId(rid) ? rid : undefined}
                isLocalDraft={Boolean(rid && isLocalId(rid))}
                syncingCloud={syncingOne}
                onSyncToCloud={rid && isLocalId(rid) ? () => void handleSyncThisResume() : undefined}
                masterId={activeMasterId || null}
                md={md}
                templateId={tplId}
                templateName={localizedTplName}
                title={title}
                targetPages={targetPages}
                opts={opts}
                seed={seed}
                hasPhoto={Boolean(photo || hasDefaultAvatar)}
                pageMetrics={pageMetrics}
                targetJd={targetJd}
                onTargetJdChange={handleTargetJdChange}
                scenarioId={scenarioId}
                onScenarioChange={setScenarioId}
                personas={personas}
                onPersonasChange={setPersonas}
                reviewComments={reviewComments}
                onDeleteReviewComment={handleDeleteReviewComment}
                onMarkCommentsApplied={handleMarkCommentsApplied}
                onClearAppliedComments={handleClearAppliedComments}
                quotedItems={quotedItems}
                onRemoveQuote={handleRemoveQuote}
                onClearQuotes={handleClearQuotes}
                onApplyMutation={handleAgentMutation}
                onRestoreCheckpoint={handleRestoreAgentCheckpoint}
                onJumpToLine={jumpToLine}
                pendingLaunch={agentLaunch}
                onConsumedLaunch={id => setAgentLaunch(cur => (cur?.id === id ? null : cur))}
                embedded
                onClose={() => setAiOpen(false)}
                onRequireLogin={reason => setLoginPrompt({ open: true, reason })}
              />
            </Suspense>
          </div>
        </Drawer>
      )}

      <CritiqueShareModal
        open={critiqueOpen}
        onClose={() => setCritiqueOpen(false)}
        resumeId={rid}
        templateId={tplId}
        title={title}
        contentMd={md}
        paperOpts={opts as Record<string, unknown>}
        onRequireLogin={() => login()}
      />

      <TemplateSubmitDialog
        open={submitTplOpen}
        onClose={() => setSubmitTplOpen(false)}
        baseTemplateId={tplId}
        defaultName={title.trim() || localizedTplName}
        md={md}
        opts={opts}
        primaryColor={colorInputVal}
      />

      <SaveToMasterDialog
        open={saveBackDlg.open}
        onClose={() => setSaveBackDlg(prev => ({ ...prev, open: false }))}
        masters={masters}
        defaultMasterId={activeMasterId}
        initialSection={saveBackDlg.section}
        initialTitle={saveBackDlg.title}
        initialContentMd={saveBackDlg.contentMd}
        onSaved={({ masterId: savedMid }) => {
          onMastersChanged?.(savedMid)
        }}
      />

      <LoginPromptModal
        open={loginPrompt.open}
        reason={loginPrompt.reason}
        onClose={() => setLoginPrompt({ open: false })}
      />
    </div>
  )
}
