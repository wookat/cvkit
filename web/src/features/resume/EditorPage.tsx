// 编辑器页：按需懒加载 Milkdown/AI、双轨预览、paper_opts 持久化、AI 超页精简、行内改标题与 Ctrl+S
import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react'
import CodeMirror from '@uiw/react-codemirror'
import { markdown } from '@codemirror/lang-markdown'
import { api } from '../../core/api/client'
import { useAuth } from '../../core/auth'
import { isLocalId } from '../../core/localStore'
import { useRepo } from '../../core/useRepo'
import { syncSingleResumeToCloud } from '../../core/sync'
import LoginPromptModal from '../../components/LoginPromptModal'
import { useFeedback } from '../../components/Feedback'
import { escapeAttr } from '../../../../shared/mth/utils'
import { composeMd, skinHref, templateMeta, type SelItem } from './composer'
import { computeNextFitStep, shouldAutoCompose } from './editorSelection'
import { parseStoredPaperOpts, serializePaperOpts } from './paperOpts'
import PreviewPane, { A4_HEIGHT_PX, type PageMetrics, type PreviewHandle } from './PreviewPane'
import { FONT_STYLESHEETS, PAPER_RESET, type PaperOptions } from './renderContract'
import { useTemplateSeed } from './useTemplateSeed'
import EditorToolbar from './EditorToolbar'
import VersionHistoryDrawer from './VersionHistoryDrawer'
import MasterLibrary from '../master/MasterLibrary'

const ContentEditor = lazy(() => import('./ContentEditor'))
const AiPanel = lazy(() => import('./AiPanel'))

const waitFrames = () =>
  new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))

export default function EditorPage({
  templateId: initTpl,
  exampleId,
  masterId: initMasterId,
  resumeId: initRid,
  onResumeIdChange,
  onBack,
}: {
  templateId: string
  exampleId?: string
  masterId: string
  resumeId?: string
  onResumeIdChange?: (id: string) => void
  onBack: () => void
}) {
  const { status, isAuthed, me, login, refreshMe } = useAuth()
  const repo = useRepo()
  const { toast, confirm } = useFeedback()

  const [tplId, setTplId] = useState(initTpl || '22')
  const meta = templateMeta(tplId)
  const [title, setTitle] = useState(() => meta?.name ?? initTpl ?? '我的简历')
  const [activeMasterId, setActiveMasterId] = useState(initMasterId)
  const [md, setMd] = useState('')
  const [sels, setSels] = useState<SelItem[]>([])
  const [initSelRefs, setInitSelRefs] = useState<Array<{ itemId: string; variantId: string | null; ord: number }>>([])
  const [pendingRecompose, setPendingRecompose] = useState(false)
  const [exporting, setExporting] = useState('')
  const [mode, setMode] = useState<'md' | 'rich'>('md')
  const [opts, setOpts] = useState<PaperOptions>({ zoom: 1, color: '' })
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
  const [hist, setHist] = useState<any[]>([])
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
      repo.resume(initRid).then((r: any) => {
        if (cancelled) return
        setRid(r.id)
        setMd(r.contentMd ?? r.content_md ?? '')
        if (r.title) setTitle(r.title)
        if (r.templateId) setTplId(r.templateId)
        if (r.masterId) setActiveMasterId(r.masterId)
        setTargetPages(r.targetPages ?? r.target_pages ?? null)
        setInitSelRefs((r.selections ?? []).map((x: any, idx: number) => ({
          itemId: x.itemId,
          variantId: x.variantId ?? null,
          ord: x.ord ?? idx,
        })))
        extrasRef.current = {}
        for (const e of r.extras ?? []) extrasRef.current[e.fieldKey] = e.valueMd
        if (extrasRef.current.photo) setPhoto(extrasRef.current.photo)
        if (extrasRef.current.paper_opts) {
          const saved = parseStoredPaperOpts(extrasRef.current.paper_opts)
          setOpts(prev => ({ ...prev, ...saved }))
        }
        hydratedIdRef.current = r.id
        hydratedRef.current = true
      }).catch(e => {
        if (!cancelled) setSaveErr('简历加载失败：' + String(e?.message || e))
      })
      return () => { cancelled = true }
    } else if (!createdRef.current) {
      createdRef.current = true
      const initTitle = meta?.name ?? tplId
      setTitle(initTitle)
      repo.createResume({
        ...(initMasterId ? { masterId: initMasterId } : {}),
        templateId: tplId,
        title: initTitle,
      }).then((r: any) => {
        setRid(r.id)
        hydratedIdRef.current = r.id
        hydratedRef.current = true
        try {
          const qs = new URLSearchParams(location.search)
          qs.set('r', r.id)
          history.replaceState({}, '', `/?${qs.toString()}`)
        } catch {}
      }).catch(e => setSaveErr('创建草稿失败：' + String(e?.message || e)))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initRid, status])

  // 范文模式
  const [exampleMd, setExampleMd] = useState('')
  useEffect(() => {
    if (initRid || !exampleId) return
    const url = exampleId.startsWith('tpl:') ? `/seeds/tpl/${exampleId.slice(4)}.json` : `/seeds/ex/${exampleId}.json`
    fetch(url).then(r => (r.ok ? r.json() : null)).then(d => {
      if (d?.content) {
        setExampleMd(d.content)
        dirtyRef.current = true
        const pc = String(d.primaryColor || '')
        const m = pc.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i)
        if (m) setOpts(o => ({ ...o, color: m[1].length === 3 ? '#' + [...m[1]].map(x => x + x).join('') : pc }))
      }
    }).catch(() => {})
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
      repo.updateResume(rid, { contentMd: md })
        .then(() => setSaveErr(''))
        .catch(e => setSaveErr(String(e?.message || '保存失败，编辑未落库')))
      dirtyRef.current = false
    }, 800)
    return () => clearTimeout(saveTimer.current)
  }, [md, rid, repo])

  // 排版样式 paper_opts 防抖持久化到 extras（打通刷新恢复、SSR /r/:id 与 MCP 导出）
  useEffect(() => {
    if (!rid || !hydratedRef.current || !optsDirtyRef.current) return
    clearTimeout(optsTimer.current)
    optsTimer.current = setTimeout(() => {
      extrasRef.current.paper_opts = serializePaperOpts(opts)
      repo.saveExtras(rid, extrasRef.current)
        .then(() => setSaveErr(''))
        .catch(() => setSaveErr('排版样式保存失败'))
      optsDirtyRef.current = false
    }, 500)
    return () => clearTimeout(optsTimer.current)
  }, [opts.color, opts.fontSize, opts.lineHeight, opts.fontFamily, rid, repo])

  // Ctrl/Cmd + S 立即保存
  const flushSaveNow = useCallback(async (silent = false) => {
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
    } catch (e: any) {
      setSaveErr(String(e?.message || '保存失败'))
    }
  }, [rid, repo, md, title, meta?.name, tplId, opts, toast])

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
      repo.saveSelections(
        rid,
        nextSels.map((s, idx) => ({ itemId: s.itemId, variantId: s.variantId, ord: idx })),
      ).then(() => setSaveErr('')).catch(e => setSaveErr(String(e?.message || '条目勾选保存失败')))
    }
    if (nextSels.length && shouldAutoCompose({ isExistingResume: Boolean(initRid), hasManualEdit: manualEditRef.current })) {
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
      const ok = await confirm('重新拼装将用左侧勾选的条目覆盖当前正文（原正文会自动存进版本历史以便随时恢复），确认继续？', { title: '重新拼装正文' })
      if (!ok) return
    }
    dirtyRef.current = true
    manualEditRef.current = false
    setPendingRecompose(false)
    setMd(composeMd({ title: title || meta?.name || '我的简历', items: sels }))
  }

  const uploadPhoto = (f: File) => {
    const objectUrl = URL.createObjectURL(f)
    const img = new Image()
    img.onload = () => {
      try {
        const cv = document.createElement('canvas')
        const scale = Math.min(1, 360 / img.width)
        cv.width = img.width * scale
        cv.height = img.height * scale
        cv.getContext('2d')!.drawImage(img, 0, 0, cv.width, cv.height)
        const url = cv.toDataURL('image/jpeg', 0.85)
        setPhoto(url)
        extrasRef.current.photo = url
        if (rid && hydratedRef.current) {
          repo.saveExtras(rid, extrasRef.current).catch(e => setSaveErr(String(e?.message || '照片保存失败')))
        }
      } finally {
        URL.revokeObjectURL(objectUrl)
      }
    }
    img.onerror = () => URL.revokeObjectURL(objectUrl)
    img.src = objectUrl
  }

  const handleTemplateChange = (nextTpl: string) => {
    setTplId(nextTpl)
    if (rid) {
      repo.updateResume(rid, { templateId: nextTpl })
        .then(() => setSaveErr(''))
        .catch(() => setSaveErr('换肤保存失败'))
    }
  }

  const handleAutoFit = async () => {
    if (!targetPages || fitting) return
    setFitting(true)
    setFitHint('')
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
        `字号/行距已调至可读下限（${curFont}px / ${curLh}），仍超出 ${latest.overflowPx}px。${top ? `最占高度的小节：${top}。` : ''}`,
      )
    } else {
      toast(`已自动适配至 ${targetPages} 页并保存样式`, 'success')
    }
    setFitting(false)
  }

  // 1+1>2 闭环：字号行距见底仍超页时，将高度诊断直接交由 AI 语义精简
  const handleAiCondense = async () => {
    if (!targetPages) return
    if (!isAuthed) {
      setLoginPrompt({ open: true, reason: '「AI 智能精简控页」需要调用云端大模型，登录 Zalize 账号即可免费使用。' })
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
      const diag = `目标 ${targetPages} 页 A4，当前超出 ${latest?.overflowPx ?? 100}px；最占高度小节：${top || '正文过长'}`
      const res = await api.ai('condense', md, diag)
      dirtyRef.current = true
      manualEditRef.current = true
      setMd(res.text)
      setFitHint('')
      refreshMe()
      toast('已完成 AI 语义精简，原文已存入版本历史', 'success')
    } catch (e: any) {
      toast('AI 精简失败：' + String(e?.message || e).slice(0, 100), 'error')
    }
    setCondensing(false)
  }

  const exportCloud = async (kind: 'pdf' | 'png') => {
    setExporting(kind)
    try {
      const blob = await api.exportFile({
        md,
        templateId: tplId,
        opts,
        photo: photo || undefined,
        name: title.trim() || meta?.name || 'resume',
        type: kind,
        targetPages,
      })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${title.trim() || meta?.name || 'resume'}.${kind}`
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 10_000)
    } catch (e: any) {
      toast('导出失败：' + String(e?.message || e), 'error')
    }
    setExporting('')
  }

  const exportMarkdown = () => {
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${title.trim() || meta?.name || 'resume'}.md`
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 10_000)
  }

  const printPdf = () => {
    const body = preview.current?.paperHTML()
    if (!body) return
    const brand = !(isAuthed && me?.isPro)
    const w = window.open('', '_blank')
    if (!w) { toast('请允许浏览器弹出窗口以进行打印导出', 'error'); return }
    const safeTitle = escapeAttr(title.trim() || meta?.name || 'cvkit 简历')
    const safeSkin = escapeAttr(skinHref(meta?.slug ?? tplId))
    w.document.write(`<!DOCTYPE html><html><head><meta charset=utf-8><title>${safeTitle}</title>
      <link rel="stylesheet" href="${safeSkin}">
      ${FONT_STYLESHEETS.map(href => `<link rel="stylesheet" href="${escapeAttr(href)}">`).join('')}
      <style>${PAPER_RESET}@page{size:A4;margin:0}body{margin:0}.markdown-transform-html{width:210mm;margin:0 auto}</style>
      </head><body>${body}
      ${brand ? `<div style="position:fixed;bottom:6mm;right:10mm;font-size:9px;color:#b0b0b0;letter-spacing:.5px">由 cvkit 制作 · codecv.zalize.com</div>` : ''}
      </body></html>`)
    w.document.close()
    // 严格遵守 CSP script-src 'self'（无 inline script），由 opener 触发弹窗打印
    const runPrint = () => {
      Promise.resolve((w.document as any).fonts?.ready).finally(() => {
        w.focus()
        w.print()
      })
    }
    if (w.document.readyState === 'complete') runPrint()
    else w.addEventListener('load', runPrint, { once: true })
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
      await repo.updateResume(rid, { contentMd: md, title: title.trim() || meta?.name || tplId, templateId: tplId, targetPages })
      const { cloudResumeId } = await syncSingleResumeToCloud(rid)
      hydratedIdRef.current = cloudResumeId
      setRid(cloudResumeId)
      onResumeIdChange?.(cloudResumeId)
      try { history.replaceState({}, '', `/?r=${cloudResumeId}`) } catch {}
      await refreshMe()
      toast('已同步到云端', 'success')
    } catch (e: any) {
      setSaveErr('同步云端失败：' + String(e?.message || e))
    }
    setSyncingOne(false)
  }

  const colorInputVal = (() => {
    const c = opts.color || seed?.primaryBgColor || ''
    const m = c.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i)
    return m ? (m[1].length === 3 ? '#' + [...m[1]].map(x => x + x).join('') : c) : '#333333'
  })()

  return (
    <div className="h-screen flex flex-col">
      <EditorToolbar
        title={title}
        onTitleChange={setTitle}
        onTitleCommit={() => {
          if (rid && hydratedRef.current && title.trim()) {
            repo.updateResume(rid, { title: title.trim() }).catch(() => setSaveErr('标题保存失败'))
          }
        }}
        tplId={tplId}
        onTemplateChange={handleTemplateChange}
        fontLabel={meta?.font}
        mode={mode}
        onModeChange={setMode}
        opts={opts}
        onOptsChange={handleOptsChange}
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
        onAutoFit={handleAutoFit}
        hasAvatar={Boolean(seed?.avatar)}
        hasPhoto={Boolean(photo)}
        onUploadPhoto={uploadPhoto}
        rid={rid}
        onOpenHistory={async () => {
          if (!rid) return
          setHist(await repo.resumeVersions(rid).catch(() => []))
          setHistOpen(true)
        }}
        aiOpen={aiOpen}
        onToggleAi={() => setAiOpen(!aiOpen)}
        saveErr={saveErr}
        isAuthed={isAuthed}
        onLogin={() => login()}
        syncingOne={syncingOne}
        onSyncOne={handleSyncThisResume}
        exporting={exporting}
        onPrintPdf={printPdf}
        onExportCloud={exportCloud}
        onExportMd={exportMarkdown}
        onBack={() => { void handleBack() }}
      />

      {fitHint && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-1.5 text-xs text-amber-900 flex items-center justify-between gap-2 flex-wrap">
          <span>{fitHint}</span>
          <div className="flex items-center gap-2 shrink-0">
            <button
              className="cv-btn cv-btn-primary text-xs py-0.5"
              disabled={condensing}
              onClick={handleAiCondense}
            >
              {condensing ? 'AI 精简中…' : `✨ AI 智能精简至 ${targetPages} 页`}
            </button>
            <button className="underline cursor-pointer" onClick={() => setFitHint('')}>关闭</button>
          </div>
        </div>
      )}

      {histOpen && (
        <VersionHistoryDrawer
          rid={rid}
          versions={hist}
          onRestore={async vid => {
            if (!rid) return
            const r = await repo.restoreVersion(rid, vid)
            setMd(r.contentMd)
            setHistOpen(false)
            toast('已恢复历史版本', 'success')
          }}
          onClose={() => setHistOpen(false)}
        />
      )}

      <div className="cv-light-zone flex-1 flex flex-col md:flex-row overflow-y-auto md:overflow-hidden">
        <div className="md:w-80 w-full md:border-r border-b bg-neutral-50 md:overflow-y-auto">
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
        </div>
        <div className="md:w-[420px] w-full md:border-r border-b min-h-[300px]">
          {mode === 'md' ? (
            <CodeMirror
              value={md}
              height="100%"
              style={{ height: '100%' }}
              extensions={[markdown()]}
              onChange={v => {
                dirtyRef.current = true
                manualEditRef.current = true
                setMd(v)
              }}
            />
          ) : (
            <Suspense fallback={<div className="p-6 text-xs text-neutral-400">正在加载可视化内容编辑器…</div>}>
              <ContentEditor
                md={md}
                onMd={v => {
                  dirtyRef.current = true
                  manualEditRef.current = true
                  setMd(v)
                }}
              />
            </Suspense>
          )}
        </div>
        <div className="flex-1">
          {seedError && <p role="alert" className="text-red-500 text-xs p-2">{seedError}</p>}
          <PreviewPane
            ref={preview}
            md={md}
            skinCss={skinHref(meta?.slug ?? tplId)}
            seed={seed}
            opts={opts}
            photo={photo}
            targetPages={targetPages}
            onMetrics={setPageMetrics}
          />
        </div>
        {aiOpen && (
          <Suspense fallback={null}>
            <AiPanel
              md={md}
              onClose={() => setAiOpen(false)}
              onApply={(t, m) => {
                dirtyRef.current = true
                manualEditRef.current = true
                setMd(m === 'replace' ? t : md + '\n' + t)
                setAiOpen(false)
              }}
            />
          </Suspense>
        )}
      </div>

      <LoginPromptModal
        open={loginPrompt.open}
        reason={loginPrompt.reason}
        onClose={() => setLoginPrompt({ open: false })}
      />
    </div>
  )
}
