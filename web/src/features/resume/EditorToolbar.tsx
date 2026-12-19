// 编辑器顶部工具栏：行内标题编辑、换肤、双模式、排版样式、控页、同步与导出
import { useEffect, useState } from 'react'
import catalog from '../templates/catalog.json'
import { isLocalId } from '../../core/localStore'
import type { PageMetrics } from './PreviewPane'
import type { PaperOptions, TemplateSeed } from './renderContract'

const LINE_HEIGHTS = [1.2, 1.25, 1.3, 1.35, 1.4, 1.45, 1.5, 1.55, 1.6, 1.7, 1.8, 2.0]
const ZOOMS = [0.5, 0.7, 0.85, 1, 1.25, 1.5]
const CATALOG_ENTRIES = Object.entries(catalog as Record<string, any>)

export default function EditorToolbar({
  title,
  onTitleChange,
  onTitleCommit,
  tplId,
  onTemplateChange,
  fontLabel,
  mode,
  onModeChange,
  opts,
  onOptsChange,
  seed,
  colorInputVal,
  targetPages,
  onTargetPagesChange,
  pageMetrics,
  fitting,
  onAutoFit,
  hasAvatar,
  hasPhoto,
  onUploadPhoto,
  rid,
  onOpenHistory,
  aiOpen,
  onToggleAi,
  saveErr,
  isAuthed,
  onLogin,
  syncingOne,
  onSyncOne,
  exporting,
  onPrintPdf,
  onExportCloud,
  onExportMd,
  onBack,
}: {
  title: string
  onTitleChange: (v: string) => void
  onTitleCommit: () => void
  tplId: string
  onTemplateChange: (next: string) => void
  fontLabel?: string
  mode: 'md' | 'rich'
  onModeChange: (m: 'md' | 'rich') => void
  opts: PaperOptions
  onOptsChange: (next: PaperOptions) => void
  seed?: TemplateSeed
  colorInputVal: string
  targetPages: number | null
  onTargetPagesChange: (v: number | null) => void
  pageMetrics: PageMetrics | null
  fitting: boolean
  onAutoFit: () => void
  hasAvatar: boolean
  hasPhoto: boolean
  onUploadPhoto: (f: File) => void
  rid?: string
  onOpenHistory: () => void
  aiOpen: boolean
  onToggleAi: () => void
  saveErr: string
  isAuthed: boolean
  onLogin: () => void
  syncingOne: boolean
  onSyncOne: () => void
  exporting: string
  onPrintPdf: () => void
  onExportCloud: (kind: 'pdf' | 'png') => void
  onExportMd: () => void
  onBack: () => void
}) {
  const [fsDraft, setFsDraft] = useState(() => String(opts.fontSize ?? 14))
  useEffect(() => {
    setFsDraft(String(opts.fontSize ?? 14))
  }, [opts.fontSize])

  return (
    <div className="border-b px-3 sm:px-4 py-2 flex items-center gap-2 sm:gap-2.5 flex-wrap bg-white">
      <button onClick={onBack} className="text-sm text-neutral-500 hover:text-black cursor-pointer">← 返回</button>
      <input
        aria-label="简历标题"
        className="cv-input text-xs font-medium w-32 sm:w-40"
        placeholder="简历标题"
        value={title}
        onChange={e => onTitleChange(e.target.value)}
        onBlur={onTitleCommit}
        onKeyDown={e => e.key === 'Enter' && (e.currentTarget.blur())}
      />
      <select aria-label="换肤" className="cv-input max-w-[150px]" value={tplId} onChange={e => onTemplateChange(e.target.value)}>
        {CATALOG_ENTRIES.map(([id, t]) => <option key={id} value={id}>{t.name}</option>)}
      </select>
      {fontLabel && <span className="text-xs text-neutral-400 hidden xl:inline">{fontLabel}</span>}
      <div className="flex cv-card overflow-hidden text-xs p-0.5 gap-0.5">
        <button className={mode === 'md' ? 'cv-nav cv-nav-on px-2 py-0.5' : 'cv-nav px-2 py-0.5'} onClick={() => onModeChange('md')}>md</button>
        <button className={mode === 'rich' ? 'cv-nav cv-nav-on px-2 py-0.5' : 'cv-nav px-2 py-0.5'} onClick={() => onModeChange('rich')}>内容模式</button>
      </div>
      <label className="text-xs text-neutral-500">字号
        <input
          type="number"
          min={8}
          max={24}
          step={0.5}
          className="cv-input w-14 ml-1"
          value={fsDraft}
          onChange={e => {
            const raw = e.target.value
            setFsDraft(raw)
            const n = Number(raw)
            if (raw.trim() !== '' && Number.isFinite(n) && n >= 8 && n <= 24) {
              onOptsChange({ ...opts, fontSize: n })
            }
          }}
          onBlur={() => setFsDraft(String(opts.fontSize ?? 14))}
        />
      </label>
      <label className="text-xs text-neutral-500">行距
        <select
          aria-label="行距"
          className="cv-input ml-1"
          value={opts.lineHeight ?? ''}
          onChange={e => onOptsChange({ ...opts, lineHeight: e.target.value ? +e.target.value : undefined })}
        >
          <option value="">默认（{seed?.lineHeight ?? 25}px）</option>
          {LINE_HEIGHTS.map(v => <option key={v} value={v}>{v}</option>)}
        </select>
      </label>
      <label className="text-xs text-neutral-500">主题色
        <input type="color" className="w-7 h-6 ml-1 align-middle" value={colorInputVal} onChange={e => onOptsChange({ ...opts, color: e.target.value })} />
      </label>
      <label className="text-xs text-neutral-500">目标页数
        <select
          aria-label="目标页数"
          className="cv-input ml-1"
          value={targetPages ?? ''}
          onChange={e => onTargetPagesChange(e.target.value ? Number(e.target.value) : null)}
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
          onClick={onAutoFit}
        >
          {fitting ? '适配中…' : `一键适配 ${targetPages} 页`}
        </button>
      )}
      <label className="text-xs text-neutral-500">缩放
        <select aria-label="缩放" className="cv-input ml-1" value={opts.zoom ?? 1} onChange={e => onOptsChange({ ...opts, zoom: +e.target.value })}>
          {ZOOMS.map(v => <option key={v} value={v}>{v}</option>)}
        </select>
      </label>
      <label className="text-xs text-neutral-500">字体
        <select aria-label="字体" className="cv-input ml-1" value={opts.fontFamily || ''} onChange={e => onOptsChange({ ...opts, fontFamily: e.target.value || undefined })}>
          <option value="">模板默认</option>
          <option value="'Noto Sans SC', sans-serif">黑体</option>
          <option value="'Noto Serif SC', serif">宋体</option>
          <option value="'LXGW WenKai', 'Kaiti SC', serif">楷体</option>
          <option value="Arial, 'Helvetica Neue', sans-serif">英文无衬线</option>
          <option value="Georgia, 'Times New Roman', serif">英文衬线</option>
        </select>
      </label>
      {hasAvatar && (
        <label className="cv-btn cv-btn-ghost text-xs cursor-pointer">
          {hasPhoto ? '更换照片' : '上传照片'}
          <input type="file" accept="image/*" className="hidden" onChange={e => e.target.files?.[0] && onUploadPhoto(e.target.files[0])} />
        </label>
      )}
      {rid && (
        <button className="cv-btn cv-btn-ghost text-xs" onClick={onOpenHistory}>历史</button>
      )}
      <button className={`cv-btn cv-btn-ghost text-xs ${aiOpen ? 'cv-nav-on' : ''}`} onClick={onToggleAi}>AI</button>

      <div className="flex-1" />

      {saveErr && <span className="text-xs text-red-500" role="alert">{saveErr}</span>}
      {!saveErr && rid && (
        <span className="text-[11px] text-neutral-400" title="按 Ctrl/Cmd + S 立即保存">
          {isLocalId(rid) ? '本地自动保存' : '云端已保存'}
        </span>
      )}
      {!isAuthed && (
        <button className="cv-btn cv-btn-ghost text-xs text-[var(--cv-brand)]" onClick={onLogin}>
          登录同步云端
        </button>
      )}
      {isAuthed && rid && isLocalId(rid) && (
        <button className="cv-btn cv-btn-primary text-xs" disabled={syncingOne} onClick={onSyncOne}>
          {syncingOne ? '同步中…' : '同步此简历到云端'}
        </button>
      )}
      <button className="cv-btn cv-btn-primary text-xs" onClick={onPrintPdf}>打印 / PDF</button>
      <button className="cv-btn cv-btn-ghost text-xs" disabled={!!exporting} onClick={() => onExportCloud('pdf')}>
        {exporting === 'pdf' ? '渲染中…' : '云端 PDF'}
      </button>
      <button className="cv-btn cv-btn-ghost text-xs" disabled={!!exporting} onClick={() => onExportCloud('png')}>
        {exporting === 'png' ? '渲染中…' : '导出 PNG'}
      </button>
      <button className="cv-btn cv-btn-ghost text-xs" onClick={onExportMd}>导出 .md</button>
    </div>
  )
}
