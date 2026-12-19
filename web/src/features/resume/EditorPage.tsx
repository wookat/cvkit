// 编辑器页：52px 单行工作台、可折叠 296px 母库、Atelier 双主题 CodeMirror、自适应 A4 预览与移动端三段切换
import { markdown } from '@codemirror/lang-markdown'
import CodeMirror from '@uiw/react-codemirror'
import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ResumeVersion } from '../../../../shared/types'
import { useFeedback } from '../../components/Feedback'
import LoginPromptModal from '../../components/LoginPromptModal'
import { api } from '../../core/api/client'
import { useAuth } from '../../core/auth'
import { isLocalId } from '../../core/localStore'
import { buildRouteUrl } from '../../core/router'
import { syncSingleResumeToCloud } from '../../core/sync'
import { useTheme } from '../../core/theme'
import { useRepo } from '../../core/useRepo'
import { Alert, Button, Drawer, Icon, Input, Skeleton, Tabs } from '../../design-system'
import MasterLibrary from '../master/MasterLibrary'
import { createAtelierCmExtensions } from './atelierCmTheme'
import { CATALOG_MAP, composeMd, coverHref, skinHref, templateMeta, type SelItem } from './composer'
import { computeNextFitStep, shouldAutoCompose } from './editorSelection'
import EditorToolbar from './EditorToolbar'
import { parseStoredPaperOpts, serializePaperOpts } from './paperOpts'
import PreviewPane, { A4_HEIGHT_PX, type PageMetrics, type PreviewHandle } from './PreviewPane'
import type { PaperOptions } from './renderContract'
import { compressAvatarFile, useResumeExport } from './useResumeExport'
import { useTemplateSeed } from './useTemplateSeed'
import VersionHistoryDrawer from './VersionHistoryDrawer'

const ContentEditor = lazy(() => import('./ContentEditor'))
const AiPanel = lazy(() => import('./AiPanel'))

const CATALOG_ENTRIES = Object.entries(CATALOG_MAP)

const waitFrames = () =>
  new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))

export default function EditorPage({
  templateId: initTpl,
  exampleId,
  masterId: initMasterId,
  resumeId: initRid,
  onDraftCreated,
  onResumeIdChange,
  onBack,
}: {
  templateId: string
  exampleId?: string
  masterId: string
  resumeId?: string
  onDraftCreated?: (id: string) => void
  onResumeIdChange?: (id: string) => void
  onBack: () => void
}) {
  const { status, isAuthed, me, login, refreshMe } = useAuth()
  const repo = useRepo()
  const { toast, confirm } = useFeedback()
  const { dark } = useTheme()

  const [tplId, setTplId] = useState(initTpl || '22')
  const meta = templateMeta(tplId)
  const [title, setTitle] = useState(() => meta?.name ?? initTpl ?? '我的简历')
  const [activeMasterId, setActiveMasterId] = useState(initMasterId)
  const [md, setMd] = useState('')
  const [sels, setSels] = useState<SelItem[]>([])
  const [initSelRefs, setInitSelRefs] = useState<Array<{ itemId: string; variantId: string | null; ord: number }>>([])
  const [pendingRecompose, setPendingRecompose] = useState(false)
  const [mode, setMode] = useState<'md' | 'rich'>('md')
  const [mobilePane, setMobilePane] = useState<'master' | 'edit' | 'preview'>('edit')
  const [libOpen, setLibOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1280 : true,
  )
  const [tplDrawerOpen, setTplDrawerOpen] = useState(false)
  const [tplSearch, setTplSearch] = useState('')

  const [opts, setOpts] = useState<PaperOptions>({ zoom: 1, color: '' })
  const [autoFitZoom, setAutoFitZoom] = useState(true)
  const [targetPages, setTargetPages] = useState<number | null>(null)
  const [pageMetrics, setPageMetrics] = useState<PageMetrics | null>(null)
  const [fitting, setFitting] = useState(false)
  const [condensing, setCondensing] = useState(false)
  const [fitHint, setFitHint] = useState('')
  const { seed, error: seedError } = useTemplateSeed(tplId)
  const preview = useRef<PreviewHandle>(null)
  const [photo, setPhoto] = useState('')
  const extrasRef = useRef<Record<string, string>>({})
  const [rid, setRid] = useState<string | undefined>(initRid)
  const [aiOpen, setAiOpen] = useState(false)
  const [histOpen, setHistOpen] = useState(false)
  const [hist, setHist] = useState<ResumeVersion[]>([])
  const [saveErr, setSaveErr] = useState('')
  const [syncingOne, setSyncingOne] = useState(false)
  const [loginPrompt, setLoginPrompt] = useState<{ open: boolean; reason?: string }>({ open: false })

  const dirtyRef = useRef(false)
  const optsDirtyRef = useRef(false)
  const manualEditRef = useRef(false)
  const createdRef = useRef(false)
  const hydratedRef = useRef(!initRid)
  const hydratedIdRef = useRef<string | undefined>(undefined)
  const saveTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const optsTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  const cmExtensions = useMemo(() => [markdown(), ...createAtelierCmExtensions(dark)], [dark])

  const { exporting, exportCloud, exportMarkdown, printPdf } = useResumeExport({
    md,
    tplId,
    meta,
    title,
    opts,
    photo,
    targetPages,
    isPro: Boolean(isAuthed && me?.isPro),
    previewRef: preview,
  })

  useEffect(() => {
    if (initMasterId && !activeMasterId) setActiveMasterId(initMasterId)
  }, [initMasterId, activeMasterId])

  // 载入已有简历（local_* 或云端 ID）或免登录直建本地草稿
  useEffect(() => {
    if (status === 'loading') return
    if (initRid) {
      if (hydratedIdRef.current === initRid) return
      let cancelled = false
      hydratedRef.current = false
      repo
        .resume(initRid)
        .then(r => {
          if (cancelled) return
          setRid(r.id)
          setMd(r.contentMd ?? '')
          if (r.title) setTitle(r.title)
          if (r.templateId) setTplId(r.templateId)
          if (r.masterId) setActiveMasterId(r.masterId)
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
      const initTitle = meta?.name ?? tplId
      setTitle(initTitle)
      repo
        .createResume({
          ...(initMasterId ? { masterId: initMasterId } : {}),
          templateId: tplId,
          title: initTitle,
        })
        .then(r => {
          setRid(r.id)
          hydratedIdRef.current = r.id
          hydratedRef.current = true
          onDraftCreated?.(r.id)
          try {
            history.replaceState({}, '', buildRouteUrl({ page: 'editor', resumeId: r.id, exampleId }))
          } catch {
            // ignore
          }
        })
        .catch((e: unknown) => setSaveErr(`创建草稿失败：${e instanceof Error ? e.message : String(e)}`))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initRid, status])

  // 范文模式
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exampleId])

  useEffect(() => {
    if (!initRid && exampleMd && !sels.length && !manualEditRef.current) {
      setMd(exampleMd)
      dirtyRef.current = true
    }
  }, [exampleMd, initRid, sels.length])

  useEffect(() => {
    if (!initRid && seed?.content) {
      setMd(current => {
        if (current) return current
        dirtyRef.current = true
        return seed.content || ''
      })
    }
  }, [seed, initRid])

  // md 防抖落库（800ms）
  useEffect(() => {
    if (!rid || !hydratedRef.current || !dirtyRef.current) return
    clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(() => {
      repo
        .updateResume(rid, { contentMd: md })
        .then(() => setSaveErr(''))
        .catch((e: unknown) => setSaveErr(e instanceof Error ? e.message : '保存失败，编辑未落库'))
      dirtyRef.current = false
    }, 800)
    return () => clearTimeout(saveTimer.current)
  }, [md, rid, repo])

  // paper_opts 防抖落库（500ms）
  useEffect(() => {
    if (!rid || !hydratedRef.current || !optsDirtyRef.current) return
    clearTimeout(optsTimer.current)
    optsTimer.current = setTimeout(() => {
      extrasRef.current.paper_opts = serializePaperOpts(opts)
      repo
        .saveExtras(rid, extrasRef.current)
        .then(() => setSaveErr(''))
        .catch(() => setSaveErr('排版样式保存失败'))
      optsDirtyRef.current = false
    }, 500)
    return () => clearTimeout(optsTimer.current)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [opts.color, opts.fontSize, opts.lineHeight, opts.fontFamily, rid, repo])

  // Ctrl/Cmd + S 立即保存
  const flushSaveNow = useCallback(
    async (silent = false) => {
      if (!rid || !hydratedRef.current) return
      clearTimeout(saveTimer.current)
      clearTimeout(optsTimer.current)
      try {
        await repo.updateResume(rid, { contentMd: md, title: title.trim() || meta?.name || tplId })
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
    [rid, repo, md, title, meta?.name, tplId, opts, toast],
  )

  const handleBack = async () => {
    if (rid && hydratedRef.current && (dirtyRef.current || optsDirtyRef.current)) {
      await flushSaveNow(true)
    }
    onBack()
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault()
        void flushSaveNow()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [flushSaveNow])

  const handleOptsChange = (next: PaperOptions) => {
    if (
      hydratedRef.current &&
      (next.color !== opts.color ||
        next.fontSize !== opts.fontSize ||
        next.lineHeight !== opts.lineHeight ||
        next.fontFamily !== opts.fontFamily)
    ) {
      optsDirtyRef.current = true
    }
    setOpts(next)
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
      dirtyRef.current = true
      setMd(composeMd({ title: title || meta?.name || '我的简历', items: nextSels }))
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
    dirtyRef.current = true
    manualEditRef.current = false
    setPendingRecompose(false)
    setMd(composeMd({ title: title || meta?.name || '我的简历', items: sels }))
  }

  const uploadPhoto = async (f: File) => {
    try {
      const url = await compressAvatarFile(f)
      setPhoto(url)
      extrasRef.current.photo = url
      if (rid && hydratedRef.current) {
        await repo.saveExtras(rid, extrasRef.current)
      }
      toast('照片已更新', 'success')
    } catch (e: unknown) {
      setSaveErr(e instanceof Error ? e.message : '照片保存失败')
    }
  }

  const handleTemplateChange = (nextTpl: string) => {
    setTplId(nextTpl)
    setTplDrawerOpen(false)
    if (rid) {
      repo
        .updateResume(rid, { templateId: nextTpl })
        .then(() => {
          setSaveErr('')
          toast(`已切换至「${templateMeta(nextTpl)?.name ?? nextTpl}」`, 'success')
        })
        .catch(() => setSaveErr('换肤保存失败'))
    }
  }

  const handleAutoFit = async () => {
    if (!targetPages || fitting) return
    setFitting(true)
    setFitHint('')
    // 移动端若当前不在预览页，先切换至预览页确保测量高度准确
    if (typeof window !== 'undefined' && window.innerWidth < 768 && mobilePane !== 'preview') {
      setMobilePane('preview')
      await waitFrames()
    }
    const targetH = targetPages * A4_HEIGHT_PX
    let curFont = opts.fontSize ?? 14
    let curLh = opts.lineHeight ?? 1.5
    let latest = preview.current?.measure() ?? pageMetrics

    for (let step = 0; step < 6; step++) {
      if (!latest || latest.fits) break
      const next = computeNextFitStep({
        fontSize: curFont,
        lineHeight: curLh,
        contentHeightPx: latest.contentHeightPx,
        targetHeightPx: targetH,
      })
      curFont = next.fontSize
      curLh = next.lineHeight
      optsDirtyRef.current = true
      setOpts(prev => ({ ...prev, fontSize: curFont, lineHeight: curLh }))
      await waitFrames()
      latest = preview.current?.measure() ?? latest
      if (latest.fits || next.exhausted) break
    }

    if (latest && !latest.fits) {
      const top = [...(latest.sectionHeights || [])]
        .sort((a, b) => b.heightPx - a.heightPx)
        .slice(0, 3)
        .map(s => `「${s.title}」(${s.heightPx}px)`)
        .join('、')
      setFitHint(
        `字号/行距已调至可读下限（${curFont}px / ${curLh}），仍超出 ${latest.overflowPx}px。${
          top ? `最占高度的小节：${top}。` : ''
        }`,
      )
    } else {
      toast(`已自动适配至 ${targetPages} 页并保存样式`, 'success')
    }
    setFitting(false)
  }

  const handleAiCondense = async () => {
    if (!targetPages) return
    if (!isAuthed) {
      setLoginPrompt({
        open: true,
        reason: '「AI 智能精简控页」需要调用云端大模型，登录 Zalize 账号即可免费使用。',
      })
      return
    }
    setCondensing(true)
    try {
      const latest = preview.current?.measure() ?? pageMetrics
      const top = [...(latest?.sectionHeights || [])]
        .sort((a, b) => b.heightPx - a.heightPx)
        .slice(0, 3)
        .map(s => `${s.title}(${s.heightPx}px)`)
        .join('、')
      const diag = `目标 ${targetPages} 页 A4，当前超出 ${latest?.overflowPx ?? 100}px；最占高度小节：${
        top || '正文过长'
      }`
      const res = await api.ai('condense', md, diag)
      dirtyRef.current = true
      manualEditRef.current = true
      setMd(res.text)
      setFitHint('')
      void refreshMe()
      toast('已完成 AI 语义精简，原文已存入版本历史', 'success')
    } catch (e: unknown) {
      toast(`AI 精简失败：${(e instanceof Error ? e.message : String(e)).slice(0, 100)}`, 'error')
    } finally {
      setCondensing(false)
    }
  }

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
    return m ? (m[1].length === 3 ? `#${[...m[1]].map(x => x + x).join('')}` : c) : '#1C1917'
  })()

  const filteredTemplates = useMemo(() => {
    const kw = tplSearch.trim().toLowerCase()
    if (!kw) return CATALOG_ENTRIES
    return CATALOG_ENTRIES.filter(
      ([id, t]) =>
        t.name.toLowerCase().includes(kw) ||
        id.toLowerCase().includes(kw) ||
        (t.tags ?? []).some(x => x.toLowerCase().includes(kw)),
    )
  }, [tplSearch])

  const editorNode =
    mode === 'md' ? (
      <CodeMirror
        value={md}
        height="100%"
        style={{ height: '100%' }}
        theme={dark ? 'dark' : 'light'}
        extensions={cmExtensions}
        onChange={v => {
          dirtyRef.current = true
          manualEditRef.current = true
          setMd(v)
        }}
      />
    ) : (
      <Suspense
        fallback={
          <div className="p-5 space-y-3">
            <Skeleton className="h-6 w-1/3" />
            <Skeleton lines={6} />
          </div>
        }
      >
        <ContentEditor
          md={md}
          onMd={v => {
            dirtyRef.current = true
            manualEditRef.current = true
            setMd(v)
          }}
        />
      </Suspense>
    )

  const masterNode = (
    <MasterLibrary
      masterId={activeMasterId}
      initialSelections={initSelRefs}
      pendingRecompose={pendingRecompose}
      onRecompose={handleRecompose}
      onSelect={handleSelectChange}
      onRequireLogin={reason => setLoginPrompt({ open: true, reason })}
      templateId={tplId}
      targetPages={targetPages}
    />
  )

  const previewNode = (
    <div className="h-full flex flex-col">
      {seedError && (
        <div className="p-2">
          <Alert tone="danger">{seedError}</Alert>
        </div>
      )}
      <div className="flex-1 min-h-0">
        <PreviewPane
          ref={preview}
          md={md}
          skinCss={skinHref(meta?.slug ?? tplId)}
          seed={seed}
          opts={opts}
          autoFit={autoFitZoom}
          photo={photo}
          targetPages={targetPages}
          onMetrics={setPageMetrics}
        />
      </div>
    </div>
  )

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-[var(--surface-canvas)] text-[var(--ink-primary)]">
      <EditorToolbar
        title={title}
        onTitleChange={setTitle}
        onTitleCommit={() => {
          if (rid && hydratedRef.current && title.trim()) {
            repo.updateResume(rid, { title: title.trim() }).catch(() => setSaveErr('标题保存失败'))
          }
        }}
        tplName={meta?.name ?? tplId}
        onOpenTemplateDrawer={() => setTplDrawerOpen(true)}
        libOpen={libOpen}
        onToggleLib={() => setLibOpen(v => !v)}
        mode={mode}
        onModeChange={setMode}
        opts={opts}
        onOptsChange={handleOptsChange}
        autoFitZoom={autoFitZoom}
        onAutoFitZoomChange={setAutoFitZoom}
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
        hasAvatar={Boolean(seed?.avatar)}
        hasPhoto={Boolean(photo)}
        onUploadPhoto={f => void uploadPhoto(f)}
        rid={rid}
        onOpenHistory={async () => {
          if (!rid) return
          setHist(await repo.resumeVersions(rid).catch(() => []))
          setHistOpen(true)
        }}
        aiOpen={aiOpen}
        onToggleAi={() => setAiOpen(v => !v)}
        saveErr={saveErr}
        isAuthed={isAuthed}
        onLogin={() => login()}
        syncingOne={syncingOne}
        onSyncOne={() => void handleSyncThisResume()}
        exporting={exporting}
        onPrintPdf={printPdf}
        onExportCloud={kind => void exportCloud(kind)}
        onExportMd={exportMarkdown}
        onBack={() => void handleBack()}
      />

      {/* 保存错误横幅（不挤压 52px 顶栏） */}
      {saveErr && (
        <div className="px-3 sm:px-4 py-1.5 border-b border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] text-[var(--status-danger-fg)] text-xs flex items-center justify-between gap-2 shrink-0" role="alert">
          <span className="truncate">{saveErr}</span>
          <Button variant="ghost" size="sm" onClick={() => setSaveErr('')}>
            关闭
          </Button>
        </div>
      )}

      {/* 超页提示条（语义 Warning Alert + 一键 AI 精简闭环） */}
      {fitHint && (
        <div className="px-3 sm:px-4 py-2 border-b border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] text-[var(--status-warning-fg)] text-xs flex items-center justify-between gap-2 flex-wrap shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Icon name="alert-circle" size={14} />
            <span>{fitHint}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button
              variant="primary"
              size="sm"
              icon="sparkles"
              loading={condensing}
              onClick={() => void handleAiCondense()}
            >
              AI 智能精简至 {targetPages} 页
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setFitHint('')}>
              关闭
            </Button>
          </div>
        </div>
      )}

      {/* 桌面端（>=768px）：严格 shrink-0 / min-w-0 三栏工作台，绝不挤压侧栏 */}
      <div className="hidden md:flex flex-1 min-h-0 overflow-hidden">
        {libOpen && (
          <aside
            aria-label="大简历母库"
            className="w-[296px] shrink-0 border-r border-[var(--border-default)] bg-[var(--surface-card)] overflow-y-auto"
          >
            {masterNode}
          </aside>
        )}
        <section
          aria-label="简历内容编辑区"
          className="min-w-0 flex-1 max-w-[540px] border-r border-[var(--border-default)] bg-[var(--surface-card)] flex flex-col overflow-hidden"
        >
          {editorNode}
        </section>
        <section aria-label="简历 A4 预览区" className="min-w-0 flex-1 overflow-hidden">
          {previewNode}
        </section>
      </div>

      {/* 移动端（<768px）：单屏三段切换 [母库 | 编辑 | 预览]，零多层嵌套滚动与零裁切 */}
      <div className="flex md:hidden flex-1 flex-col min-h-0 overflow-hidden">
        <div className="h-11 px-3 border-b border-[var(--border-default)] bg-[var(--surface-card)] flex items-center gap-2 shrink-0">
          <Tabs
            size="sm"
            fullWidth
            ariaLabel="移动端编辑视图"
            value={mobilePane}
            onChange={setMobilePane}
            options={[
              { value: 'master', label: '母库', icon: 'layers' },
              { value: 'edit', label: '编辑', icon: 'edit' },
              { value: 'preview', label: '预览', icon: 'file-text' },
            ]}
          />
          {mobilePane === 'edit' && (
            <Button
              variant="secondary"
              size="sm"
              className="shrink-0"
              onClick={() => setMode(m => (m === 'md' ? 'rich' : 'md'))}
            >
              {mode === 'md' ? '内容' : '源码'}
            </Button>
          )}
        </div>
        <div className="flex-1 min-h-0 overflow-hidden relative">
          <div className={mobilePane === 'master' ? 'h-full overflow-y-auto bg-[var(--surface-card)]' : 'hidden'}>
            {masterNode}
          </div>
          <div className={mobilePane === 'edit' ? 'h-full overflow-hidden bg-[var(--surface-card)]' : 'hidden'}>
            {editorNode}
          </div>
          {/* 保持预览常驻挂载，确保移动端任意 Tab 下点击打印/PDF与测量均立即可用 */}
          <div className={mobilePane === 'preview' ? 'h-full overflow-hidden' : 'hidden'}>
            {previewNode}
          </div>
        </div>
      </div>

      {/* 模板切换抽屉 */}
      <Drawer
        open={tplDrawerOpen}
        onClose={() => setTplDrawerOpen(false)}
        title="更换排版皮肤"
        description={`共 ${CATALOG_ENTRIES.length} 套中文皮肤，切换皮肤不会丢失当前正文`}
        side="left"
        widthClass="w-full max-w-[420px]"
      >
        <div className="space-y-3">
          <Input
            type="search"
            aria-label="搜索皮肤名称或标签"
            placeholder="搜索岗位、风格或编号…"
            value={tplSearch}
            onChange={e => setTplSearch(e.target.value)}
          />
          <div className="grid grid-cols-2 gap-3">
            {filteredTemplates.map(([id, t]) => {
              const active = id === tplId
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleTemplateChange(id)}
                  className={`text-left rounded-[var(--radius-lg)] border overflow-hidden cursor-pointer transition-all ${
                    active
                      ? 'border-[var(--accent-fg)] ring-2 ring-[var(--accent-soft)]'
                      : 'border-[var(--border-default)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <div className="aspect-[3/4] bg-[var(--surface-subtle)] overflow-hidden">
                    <img
                      src={coverHref(id, t.slug)}
                      alt={t.name}
                      loading="lazy"
                      className="w-full h-full object-cover object-top"
                    />
                  </div>
                  <div className="p-2 bg-[var(--surface-card)] border-t border-[var(--border-default)]">
                    <div className="text-xs font-medium truncate">{t.name}</div>
                  </div>
                </button>
              )
            })}
          </div>
        </div>
      </Drawer>

      {/* 版本历史抽屉 */}
      <VersionHistoryDrawer
        open={histOpen}
        rid={rid}
        versions={hist}
        onRestore={async vid => {
          if (!rid) return
          clearTimeout(saveTimer.current)
          dirtyRef.current = false
          try {
            const r = await repo.restoreVersion(rid, vid)
            manualEditRef.current = true
            setMd(r.contentMd)
            setHistOpen(false)
            toast('已恢复历史版本', 'success')
          } catch (e: unknown) {
            toast(`恢复历史版本失败：${e instanceof Error ? e.message : String(e)}`, 'error')
          }
        }}
        onClose={() => setHistOpen(false)}
      />

      {/* AI 助手浮层 */}
      {aiOpen && (
        <Suspense fallback={null}>
          <AiPanel
            md={md}
            onClose={() => setAiOpen(false)}
            onApply={(text, applyMode) => {
              dirtyRef.current = true
              manualEditRef.current = true
              setMd(prev => (applyMode === 'replace' ? text : `${prev}\n${text}`))
              setAiOpen(false)
              toast('已应用 AI 改稿结果', 'success')
            }}
          />
        </Suspense>
      )}

      <LoginPromptModal
        open={loginPrompt.open}
        reason={loginPrompt.reason}
        onClose={() => setLoginPrompt({ open: false })}
      />
    </div>
  )
}
