// 编辑器页：免登录本地优先 + Z Account 云端无缝切换 + 双向 selections + 多步页数逼近 + 安全服务端导出
import { useEffect, useMemo, useRef, useState } from 'react'
import CodeMirror from '@uiw/react-codemirror'
import { markdown } from '@codemirror/lang-markdown'
import { api } from '../../core/api/client'
import { useAuth } from '../../core/auth'
import { isLocalId } from '../../core/localStore'
import { createRepo } from '../../core/repo'
import { syncSingleResumeToCloud } from '../../core/sync'
import LoginPromptModal from '../../components/LoginPromptModal'
import { composeMd, skinHref, templateMeta, type SelItem } from './composer'
import { computeNextFitStep, shouldAutoCompose } from './editorSelection'
import PreviewPane, { A4_HEIGHT_PX, type PageMetrics, type PreviewHandle } from './PreviewPane'
import { FONT_STYLESHEETS, PAPER_RESET, type PaperOptions } from './renderContract'
import { escapeAttr } from '../../../../shared/mth/utils'
import { useTemplateSeed } from './useTemplateSeed'
import ContentEditor from './ContentEditor'
import AiPanel from './AiPanel'
import MasterLibrary from '../master/MasterLibrary'
import catalog from '../templates/catalog.json'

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
  const repo = useMemo(() => createRepo(isAuthed), [isAuthed])

  const [tplId, setTplId] = useState(initTpl || '22')
  const meta = templateMeta(tplId)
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
  const [fitHint, setFitHint] = useState('')
  const { seed, error: seedError } = useTemplateSeed(tplId)
  const avatar = seed?.avatar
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
  const manualEditRef = useRef(false)
  const createdRef = useRef(false)
  const saveTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  useEffect(() => {
    if (initMasterId && !activeMasterId) setActiveMasterId(initMasterId)
  }, [initMasterId, activeMasterId])

  // 载入已有简历（local_* 或云端 ID）或新建一份简历（等认证状态就绪，免登录直建 local_r_*）
  useEffect(() => {
    if (status === 'loading') return
    if (initRid) {
      repo.resume(initRid).then((r: any) => {
        setRid(r.id)
        setMd(r.contentMd ?? r.content_md ?? '')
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
      }).catch(e => setSaveErr('简历加载失败：' + String(e?.message || e)))
    } else if (!createdRef.current) {
      createdRef.current = true
      repo.createResume({
        ...(initMasterId ? { masterId: initMasterId } : {}),
        templateId: tplId,
        title: meta?.name ?? tplId,
      }).then((r: any) => {
        setRid(r.id)
        try {
          const qs = new URLSearchParams(location.search)
          qs.set('r', r.id)
          history.replaceState({}, '', `/?${qs.toString()}`)
        } catch {}
      }).catch(e => setSaveErr('创建草稿失败：' + String(e?.message || e)))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initRid, status])

  // 范文模式（/?tpl=X&ex=nurse 或 ex=tpl:10front_end）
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

  // 模板默认示例稿兜底
  useEffect(() => {
    if (!initRid && seed?.content) {
      setMd(current => {
        if (current) return current
        dirtyRef.current = true
        return seed.content || ''
      })
    }
  }, [seed, initRid])

  // MasterLibrary 勾选 / 切版本 / 排序回调：始终落库 selections，仅在未手工改稿的新简历实时覆写正文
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
      setMd(composeMd({ title: meta?.name ?? '我的简历', items: nextSels }))
      setPendingRecompose(false)
    } else if (nextSels.length) {
      setPendingRecompose(true)
    }
  }

  const handleRecompose = () => {
    if (!sels.length) return
    if (md.trim() && !confirm('重新拼装将用左侧勾选的条目覆盖当前正文（原正文会自动存进版本历史以便随时恢复），确认继续？')) return
    dirtyRef.current = true
    manualEditRef.current = false
    setPendingRecompose(false)
    setMd(composeMd({ title: meta?.name ?? '我的简历', items: sels }))
  }

  const uploadPhoto = (f: File) => {
    const img = new Image()
    img.onload = () => {
      const cv = document.createElement('canvas')
      const scale = Math.min(1, 360 / img.width)
      cv.width = img.width * scale
      cv.height = img.height * scale
      cv.getContext('2d')!.drawImage(img, 0, 0, cv.width, cv.height)
      const url = cv.toDataURL('image/jpeg', 0.85)
      setPhoto(url)
      extrasRef.current.photo = url
      if (rid) repo.saveExtras(rid, extrasRef.current).catch(e => setSaveErr(String(e?.message || '照片保存失败')))
    }
    img.src = URL.createObjectURL(f)
  }

  // md 变更自动落库（800ms 防抖）
  useEffect(() => {
    if (!rid || !dirtyRef.current) return
    clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(() => {
      repo.updateResume(rid, { contentMd: md })
        .then(() => setSaveErr(''))
        .catch(e => setSaveErr(String(e?.message || '保存失败，编辑未落库')))
      dirtyRef.current = false
    }, 800)
    return () => clearTimeout(saveTimer.current)
  }, [md, rid, repo])

  const handleTemplateChange = (nextTpl: string) => {
    setTplId(nextTpl)
    if (rid) {
      repo.updateResume(rid, { templateId: nextTpl })
        .then(() => setSaveErr(''))
        .catch(() => setSaveErr('换肤保存失败'))
    }
  }

  // 多步迭代一键适配 N 页 + 小节高度溢出诊断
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
        `字号/行距已调至可读下限（${curFont}px / ${curLh}），仍超出 ${latest.overflowPx}px。${top ? `最占高度的小节：${top}，建议精简描述或隐藏次要条目。` : '建议精简次要条目。'}`,
      )
    }
    setFitting(false)
  }

  // 云端安全渲染导出（PDF / PNG，访客免登录按 IP 限流同样可用）
  const exportCloud = async (kind: 'pdf' | 'png') => {
    setExporting(kind)
    try {
      const blob = await api.exportFile({
        md,
        templateId: tplId,
        opts,
        photo: photo || undefined,
        name: meta?.name ?? 'resume',
        type: kind,
        targetPages,
      })
      const a = document.createElement('a')
      a.href = URL.createObjectURL(blob)
      a.download = `${meta?.name ?? 'resume'}.${kind}`
      a.click()
    } catch (e: any) {
      alert('导出失败: ' + String(e?.message || e))
    }
    setExporting('')
  }

  // 客户端零成本导出 Markdown
  const exportMarkdown = () => {
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `${meta?.name ?? 'resume'}.md`
    a.click()
  }

  // 浏览器高保真打印 PDF（零服务端依赖）
  const printPdf = () => {
    const body = preview.current?.paperHTML()
    if (!body) return
    const brand = !(isAuthed && me?.isPro)
    const w = window.open('', '_blank')
    if (!w) return alert('请允许弹出窗口以进行打印导出')
    const safeTitle = escapeAttr(meta?.name || 'cvkit 简历')
    w.document.write(`<!DOCTYPE html><html><head><meta charset=utf-8><title>${safeTitle}</title>
      <link rel="stylesheet" href="${skinHref(meta?.slug ?? tplId)}">
      ${FONT_STYLESHEETS.map(href => `<link rel="stylesheet" href="${href}">`).join('')}
      <style>${PAPER_RESET}@page{size:A4;margin:0}body{margin:0}.markdown-transform-html{width:210mm;margin:0 auto}</style>
      </head><body>${body}
      ${brand ? `<div style="position:fixed;bottom:6mm;right:10mm;font-size:9px;color:#b0b0b0;letter-spacing:.5px">由 cvkit 制作 · codecv.zalize.com</div>` : ''}
      <script>onload=async()=>{await document.fonts.ready;print()}<\/script></body></html>`)
    w.document.close()
  }

  const handleSyncThisResume = async () => {
    if (!rid || !isLocalId(rid)) return
    clearTimeout(saveTimer.current)
    dirtyRef.current = false
    setSyncingOne(true)
    setSaveErr('')
    try {
      // 先确保最新 md 落入本地库
      await repo.updateResume(rid, { contentMd: md, templateId: tplId, targetPages })
      const { cloudResumeId } = await syncSingleResumeToCloud(rid)
      setRid(cloudResumeId)
      onResumeIdChange?.(cloudResumeId)
      try { history.replaceState({}, '', `/?r=${cloudResumeId}`) } catch {}
      await refreshMe()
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
      <div className="border-b px-3 sm:px-4 py-2 flex items-center gap-2 sm:gap-3 flex-wrap bg-white">
        <button onClick={onBack} className="text-sm text-neutral-500 hover:text-black cursor-pointer">← 返回</button>
        <select aria-label="换肤" className="cv-input" value={tplId} onChange={e => handleTemplateChange(e.target.value)}>
          {Object.entries(catalog as Record<string, any>).map(([id, t]) => <option key={id} value={id}>{t.name}</option>)}
        </select>
        <span className="text-xs text-neutral-400 hidden lg:inline">{meta?.font}</span>
        <div className="flex cv-card overflow-hidden text-xs p-0.5 gap-0.5">
          <button className={mode === 'md' ? 'cv-nav cv-nav-on px-2 py-0.5' : 'cv-nav px-2 py-0.5'} onClick={() => setMode('md')}>md</button>
          <button className={mode === 'rich' ? 'cv-nav cv-nav-on px-2 py-0.5' : 'cv-nav px-2 py-0.5'} onClick={() => setMode('rich')}>内容模式</button>
        </div>
        <label className="text-xs text-neutral-500">字号
          <input
            type="number"
            min={10}
            max={20}
            step={0.5}
            className="cv-input w-14 ml-1"
            value={opts.fontSize ?? 14}
            onChange={e => setOpts({ ...opts, fontSize: +e.target.value })}
          />
        </label>
        <label className="text-xs text-neutral-500">行距
          <select
            aria-label="行距"
            className="cv-input ml-1"
            value={opts.lineHeight ?? ''}
            onChange={e => setOpts({ ...opts, lineHeight: e.target.value ? +e.target.value : undefined })}
          >
            <option value="">模板默认（{seed?.lineHeight ?? 25}px）</option>
            {[1.2, 1.25, 1.3, 1.35, 1.4, 1.45, 1.5, 1.55, 1.6, 1.7, 1.8, 2.0].map(v => <option key={v} value={v}>{v}</option>)}
          </select>
        </label>
        <label className="text-xs text-neutral-500">主题色
          <input type="color" className="w-7 h-6 ml-1 align-middle" value={colorInputVal} onChange={e => setOpts({ ...opts, color: e.target.value })} />
        </label>
        <label className="text-xs text-neutral-500">目标页数
          <select
            aria-label="目标页数"
            className="cv-input ml-1"
            value={targetPages ?? ''}
            onChange={e => {
              const v = e.target.value ? Number(e.target.value) : null
              setTargetPages(v)
              setFitHint('')
              if (rid) repo.updateResume(rid, { targetPages: v }).catch(() => setSaveErr('页数设置保存失败'))
            }}
          >
            <option value="">自适应</option>
            <option value="1">1 页</option>
            <option value="2">2 页</option>
            <option value="3">3 页</option>
          </select>
        </label>
        {targetPages && pageMetrics && !pageMetrics.fits && (
          <button
            className="cv-btn cv-btn-ghost text-xs text-amber-700 border-amber-300"
            disabled={fitting}
            onClick={handleAutoFit}
          >
            {fitting ? '适配中…' : `一键适配 ${targetPages} 页`}
          </button>
        )}
        <label className="text-xs text-neutral-500">缩放
          <select aria-label="缩放" className="cv-input ml-1" value={opts.zoom} onChange={e => setOpts({ ...opts, zoom: +e.target.value })}>
            {[0.5, 0.7, 0.85, 1, 1.25, 1.5].map(v => <option key={v} value={v}>{v}</option>)}
          </select>
        </label>
        <label className="text-xs text-neutral-500">字体
          <select aria-label="字体" className="cv-input ml-1" value={opts.fontFamily || ''} onChange={e => setOpts({ ...opts, fontFamily: e.target.value || undefined })}>
            <option value="">模板默认</option>
            <option value="'Noto Sans SC', sans-serif">黑体</option>
            <option value="'Noto Serif SC', serif">宋体</option>
            <option value="'LXGW WenKai', 'Kaiti SC', serif">楷体</option>
            <option value="Arial, 'Helvetica Neue', sans-serif">英文无衬线</option>
            <option value="Georgia, 'Times New Roman', serif">英文衬线</option>
          </select>
        </label>
        {avatar && (
          <label className="cv-btn cv-btn-ghost text-xs cursor-pointer">
            {photo ? '更换照片' : '上传照片'}
            <input type="file" accept="image/*" className="hidden" onChange={e => e.target.files?.[0] && uploadPhoto(e.target.files[0])} />
          </label>
        )}
        {rid && (
          <button
            className="cv-btn cv-btn-ghost text-xs"
            onClick={async () => {
              setHist(await repo.resumeVersions(rid).catch(() => []))
              setHistOpen(true)
            }}
          >
            历史
          </button>
        )}
        <button className={`cv-btn cv-btn-ghost text-xs ${aiOpen ? 'cv-nav-on' : ''}`} onClick={() => setAiOpen(!aiOpen)}>
          AI
        </button>

        <div className="flex-1" />

        {saveErr && <span className="text-xs text-red-500" role="alert">{saveErr}</span>}
        {!saveErr && rid && (
          <span className="text-[11px] text-neutral-400">
            {isLocalId(rid) ? '本地自动保存' : '云端已保存'}
          </span>
        )}
        {!isAuthed && (
          <button className="cv-btn cv-btn-ghost text-xs text-[var(--cv-brand)]" onClick={() => login()}>
            登录同步云端
          </button>
        )}
        {isAuthed && rid && isLocalId(rid) && (
          <button className="cv-btn cv-btn-primary text-xs" disabled={syncingOne} onClick={handleSyncThisResume}>
            {syncingOne ? '同步中…' : '同步此简历到云端'}
          </button>
        )}
        <button className="cv-btn cv-btn-primary text-xs" onClick={printPdf}>打印 / PDF</button>
        <button className="cv-btn cv-btn-ghost text-xs" disabled={!!exporting} onClick={() => exportCloud('pdf')}>
          {exporting === 'pdf' ? '渲染中…' : '云端 PDF'}
        </button>
        <button className="cv-btn cv-btn-ghost text-xs" disabled={!!exporting} onClick={() => exportCloud('png')}>
          {exporting === 'png' ? '渲染中…' : '导出 PNG'}
        </button>
        <button className="cv-btn cv-btn-ghost text-xs" onClick={exportMarkdown}>导出 .md</button>
      </div>

      {fitHint && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-1.5 text-xs text-amber-900 flex items-center justify-between gap-2">
          <span>{fitHint}</span>
          <button className="underline shrink-0" onClick={() => setFitHint('')}>知道了</button>
        </div>
      )}

      {histOpen && (
        <div className="cv-light-zone border-b bg-white px-3 py-2 max-h-40 overflow-auto">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-semibold">
              版本历史（{isLocalId(rid) ? '本地保留最近 20 次改动' : '云端保留最近 30 次改动'}）
            </span>
            <button className="text-xs text-neutral-400 cursor-pointer" onClick={() => setHistOpen(false)}>关闭</button>
          </div>
          {hist.length === 0 && <div className="text-xs text-neutral-400">暂无历史版本，编辑后会自动存快照</div>}
          {hist.map(v => (
            <div key={v.id} className="flex items-center gap-2 text-xs py-0.5">
              <span className="text-neutral-400 w-36 shrink-0">{new Date(v.created_at).toLocaleString()}</span>
              <span className="flex-1 truncate text-neutral-500">{v.preview}…</span>
              <button
                className="text-blue-600 cursor-pointer"
                onClick={async () => {
                  if (!rid) return
                  const r = await repo.restoreVersion(rid, v.id)
                  setMd(r.contentMd)
                  setHistOpen(false)
                }}
              >
                恢复此版本
              </button>
            </div>
          ))}
        </div>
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
            <ContentEditor
              md={md}
              onMd={v => {
                dirtyRef.current = true
                manualEditRef.current = true
                setMd(v)
              }}
            />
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
