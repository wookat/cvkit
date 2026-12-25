// Agent 实时观摩「阶段效果对比」画布组件：支持任意两个阶段点选对比（并排 A4 渲染对比 / 卷帘滑块像素对比 / 行级代码与样式 Diff）
import { DEFAULT_TEMPLATE_ID } from '../../../../shared/templateCatalogMeta'
import { useEffect, useMemo, useRef, useState } from 'react'
import { compactDiffLines, computeSimpleLineDiff } from '../../../../shared/cvmdPrompt'
import type { LiveStepState } from '../../../../shared/types'
import { Badge, Button, Icon } from '../../design-system'
import { skinHref, templateMeta } from './composer'
import { preloadSkinBundle } from './cssCache'
import PreviewPane from './PreviewPane'
import type { PaperOptions } from './renderContract'
import { useTemplateSeed } from './useTemplateSeed'

export interface CompareStageOption {
  id: string
  label: string
  shortLabel: string
  summary?: string
  activityId?: number
  createdAt?: number
  state: LiveStepState
}

export type CompareVisualMode = 'side-by-side' | 'curtain' | 'diff'

function StageCanvasCard({
  state,
  fallbackPhoto,
  highlightLines,
  highlightKey,
  autoFit = true,
  zoom,
}: {
  state: LiveStepState
  fallbackPhoto: string
  highlightLines?: number[]
  highlightKey?: number
  autoFit?: boolean
  zoom?: number
}) {
  const tplId = state.templateId || DEFAULT_TEMPLATE_ID
  const meta = templateMeta(tplId)
  const { seed } = useTemplateSeed(tplId)

  useEffect(() => {
    preloadSkinBundle(skinHref(meta?.slug ?? tplId))
  }, [meta?.slug, tplId])

  const opts = useMemo<PaperOptions>(
    () => ({
      ...(state.opts as PaperOptions | undefined),
      paperView: 'stitched',
      ...(zoom !== undefined ? { zoom } : {}),
    }),
    [state.opts, zoom],
  )

  return (
    <PreviewPane
      md={state.contentMd}
      skinCss={skinHref(meta?.slug ?? tplId)}
      seed={seed}
      opts={opts}
      autoFit={autoFit}
      photo={state.photo || fallbackPhoto}
      targetPages={state.targetPages}
      templateName={meta?.name ?? tplId}
      highlightLines={highlightLines}
      highlightKey={highlightKey}
    />
  )
}

function summarizeStageDelta(before: LiveStepState, after: LiveStepState) {
  const diff = computeSimpleLineDiff(before.contentMd, after.contentMd, 260)
  let added = 0
  let removed = 0
  const changedAfterLines: number[] = []
  const changedBeforeLines: number[] = []
  for (const row of diff) {
    if (row.kind === 'add') {
      added++
      if (row.newLine && changedAfterLines.length < 24) changedAfterLines.push(row.newLine - 1)
    } else if (row.kind === 'del') {
      removed++
      if (row.oldLine && changedBeforeLines.length < 24) changedBeforeLines.push(row.oldLine - 1)
    }
  }
  const styleDiffs: Array<{ label: string; before: string; after: string }> = []
  if (before.templateId !== after.templateId) {
    styleDiffs.push({
      label: '排版皮肤',
      before: templateMeta(before.templateId)?.name ?? before.templateId,
      after: templateMeta(after.templateId)?.name ?? after.templateId,
    })
  }
  if (before.title !== after.title) {
    styleDiffs.push({ label: '简历标题', before: before.title || '未命名', after: after.title || '未命名' })
  }
  if ((before.targetPages ?? null) !== (after.targetPages ?? null)) {
    styleDiffs.push({
      label: '目标页数',
      before: before.targetPages ? `${before.targetPages} 页` : '自适应',
      after: after.targetPages ? `${after.targetPages} 页` : '自适应',
    })
  }
  const bOpts = (before.opts ?? {}) as Record<string, unknown>
  const aOpts = (after.opts ?? {}) as Record<string, unknown>
  const watchedKeys: Array<[string, string]> = [
    ['color', '主题色'],
    ['fontSize', '正文字号'],
    ['lineHeight', '行距'],
    ['marginY', '上下边距'],
    ['marginX', '左右边距'],
    ['moduleGap', '模块间距'],
    ['paragraphGap', '段间距'],
    ['paperSize', '纸张规格'],
    ['justify', '两端对齐'],
    ['customCss', '自定义 CSS'],
  ]
  for (const [k, label] of watchedKeys) {
    const bv = bOpts[k] ?? null
    const av = aOpts[k] ?? null
    if (JSON.stringify(bv) !== JSON.stringify(av)) {
      if (k === 'customCss') {
        styleDiffs.push({
          label,
          before: bv ? `${String(bv).length} 字符` : '无',
          after: av ? `${String(av).length} 字符` : '已清空',
        })
      } else {
        styleDiffs.push({
          label,
          before: bv === null ? '默认' : String(bv),
          after: av === null ? '默认' : String(av),
        })
      }
    }
  }
  return {
    diff,
    compact: compactDiffLines(diff),
    added,
    removed,
    changedAfterLines,
    changedBeforeLines,
    styleDiffs,
  }
}

export default function LiveVisualCompare({
  stages,
  leftStageId,
  rightStageId,
  fallbackPhoto,
  onChangeLeft,
  onChangeRight,
  onClose,
}: {
  stages: CompareStageOption[]
  leftStageId: string
  rightStageId: string
  fallbackPhoto: string
  onChangeLeft: (id: string) => void
  onChangeRight: (id: string) => void
  onClose: () => void
}) {
  const [visualMode, setVisualMode] = useState<CompareVisualMode>('side-by-side')
  const [sliderPct, setSliderPct] = useState(50)
  const [draggingSlider, setDraggingSlider] = useState(false)
  const curtainWrapRef = useRef<HTMLDivElement>(null)
  const [curtainZoom, setCurtainZoom] = useState(0.76)

  const leftStage = stages.find(s => s.id === leftStageId) ?? stages[0]
  const rightStage = stages.find(s => s.id === rightStageId) ?? stages[stages.length - 1]

  const delta = useMemo(() => {
    if (!leftStage || !rightStage) return null
    return summarizeStageDelta(leftStage.state, rightStage.state)
  }, [leftStage, rightStage])

  useEffect(() => {
    if (visualMode !== 'curtain') return
    const el = curtainWrapRef.current
    if (!el) return
    const sync = () => {
      const w = el.clientWidth - 48
      if (w > 120) setCurtainZoom(Math.min(0.95, Math.max(0.45, Number((w / 820).toFixed(3)))))
    }
    sync()
    if (typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(sync)
    ro.observe(el)
    return () => ro.disconnect()
  }, [visualMode])

  if (!leftStage || !rightStage || !delta) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-8 text-center space-y-3 text-xs text-[var(--ink-secondary)]">
        <Icon name="git-compare" size={22} className="text-[var(--ink-muted)]" />
        <p>暂无足够的历史步骤快照可供前后对比，等待 Agent 发起至少一次修改后即可开启。</p>
        <Button variant="secondary" size="sm" onClick={onClose}>
          返回单页实时视图
        </Button>
      </div>
    )
  }

  const updateSliderFromClientX = (clientX: number) => {
    const el = curtainWrapRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const pct = ((clientX - rect.left) / Math.max(1, rect.width)) * 100
    setSliderPct(Math.max(4, Math.min(96, Math.round(pct))))
  }

  return (
    <div className="h-full flex flex-col overflow-hidden bg-[var(--surface-canvas)]">
      {/* 顶部阶段点选对比控制栏 */}
      <div className="px-3 py-2 border-b border-[var(--border-default)] bg-[var(--surface-card)] flex items-center justify-between gap-2 flex-wrap shrink-0 text-xs">
        <div className="flex items-center gap-1.5 flex-wrap min-w-0">
          <Badge tone="accent">阶段效果对比</Badge>

          <select
            aria-label="选择修改前阶段"
            value={leftStage.id}
            onChange={e => onChangeLeft(e.target.value)}
            className="h-7 max-w-[200px] px-2 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-subtle)] text-[11.5px] font-medium text-[var(--ink-primary)] truncate cursor-pointer"
          >
            {stages.map(st => (
              <option key={st.id} value={st.id}>
                改前：{st.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            title="对调前后阶段"
            aria-label="对调前后阶段"
            onClick={() => {
              const a = leftStage.id
              const b = rightStage.id
              onChangeLeft(b)
              onChangeRight(a)
            }}
            className="h-7 px-1.5 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-card)] hover:border-[var(--brand-ring)] text-[var(--ink-secondary)] hover:text-[var(--accent-fg)] cursor-pointer transition-colors"
          >
            ⇄
          </button>

          <select
            aria-label="选择修改后阶段"
            value={rightStage.id}
            onChange={e => onChangeRight(e.target.value)}
            className="h-7 max-w-[200px] px-2 rounded-[var(--radius-md)] border border-[var(--brand-ring)]/50 bg-[var(--accent-soft)]/40 text-[11.5px] font-medium text-[var(--ink-primary)] truncate cursor-pointer"
          >
            {stages.map(st => (
              <option key={st.id} value={st.id}>
                改后：{st.label}
              </option>
            ))}
          </select>

          {stages.length >= 2 && (
            <button
              type="button"
              onClick={() => {
                onChangeLeft(stages[0].id)
                onChangeRight(stages[stages.length - 1].id)
              }}
              className="h-7 px-2 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-card)] hover:border-[var(--brand-ring)] text-[11px] text-[var(--ink-secondary)] hover:text-[var(--accent-fg)] cursor-pointer whitespace-nowrap"
            >
              全程对比（初稿 → 最新）
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
          <span className="font-studio-mono text-[11px] px-2 py-0.5 rounded-[4px] bg-[var(--surface-subtle)] border border-[var(--border-default)]">
            <span className="text-[var(--status-success-fg)] font-semibold">+{delta.added}</span>
            <span className="mx-1 text-[var(--ink-muted)]">/</span>
            <span className="text-[var(--status-danger-fg)] font-semibold">-{delta.removed}</span>
            {delta.styleDiffs.length > 0 && (
              <span className="ml-1.5 text-[var(--accent-fg)]">· {delta.styleDiffs.length} 项样式变化</span>
            )}
          </span>

          <div
            role="toolbar"
            aria-label="切换视觉对比方式"
            className="inline-flex items-center gap-0.5 p-0.5 rounded-[var(--radius-md)] bg-[var(--surface-subtle)] border border-[var(--border-default)]"
          >
            {(
              [
                { id: 'side-by-side', label: '并排对比', icon: 'columns' },
                { id: 'curtain', label: '卷帘滑块', icon: 'sliders' },
                { id: 'diff', label: '行级 Diff', icon: 'code' },
              ] as const
            ).map(tab => {
              const active = visualMode === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setVisualMode(tab.id)}
                  className={`inline-flex items-center gap-1 h-6 px-2 rounded-[4px] text-[11px] font-medium cursor-pointer transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[var(--surface-card)] text-[var(--accent-fg)] border border-[var(--border-default)]'
                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  <Icon name={tab.icon} size={12} />
                  <span>{tab.label}</span>
                </button>
              )
            })}
          </div>

          <Button variant="ghost" size="sm" icon="x" onClick={onClose}>
            退出对比
          </Button>
        </div>
      </div>

      {/* 样式 / 模板变化速览条 */}
      {delta.styleDiffs.length > 0 && (
        <div className="px-3 py-1.5 border-b border-[var(--border-default)] bg-[var(--surface-subtle)]/60 flex items-center gap-2 flex-wrap shrink-0 text-[11px]">
          <span className="font-semibold text-[var(--ink-secondary)] shrink-0">视觉与样式变化：</span>
          {delta.styleDiffs.map(d => (
            <span
              key={d.label}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[4px] bg-[var(--surface-card)] border border-[var(--border-default)] text-[var(--ink-primary)]"
            >
              <span className="text-[var(--ink-muted)]">{d.label}</span>
              <span className="line-through text-[var(--status-danger-fg)] opacity-85">{d.before}</span>
              <span>→</span>
              <span className="font-semibold text-[var(--status-success-fg)]">{d.after}</span>
            </span>
          ))}
        </div>
      )}

      {/* 主视觉对比区 */}
      {visualMode === 'side-by-side' && (
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-[var(--border-default)] overflow-hidden">
          <div className="flex flex-col min-h-0 overflow-hidden">
            <div className="h-8 px-3 border-b border-[var(--border-default)] bg-[var(--surface-card)] flex items-center justify-between gap-2 shrink-0 text-[11.5px]">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="w-2 h-2 rounded-full bg-[var(--status-danger-solid)] shrink-0" />
                <span className="font-semibold text-[var(--ink-primary)] truncate">修改前 · {leftStage.shortLabel}</span>
              </div>
              <span className="font-studio-mono text-[10.5px] text-[var(--ink-muted)] shrink-0">
                {templateMeta(leftStage.state.templateId)?.name ?? leftStage.state.templateId}
              </span>
            </div>
            <div className="flex-1 min-h-0 overflow-hidden">
              <StageCanvasCard
                state={leftStage.state}
                fallbackPhoto={fallbackPhoto}
                highlightLines={delta.changedBeforeLines}
                highlightKey={leftStage.id.length + delta.removed}
              />
            </div>
          </div>

          <div className="flex flex-col min-h-0 overflow-hidden">
            <div className="h-8 px-3 border-b border-[var(--border-default)] bg-[var(--accent-soft)]/35 flex items-center justify-between gap-2 shrink-0 text-[11.5px]">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="w-2 h-2 rounded-full bg-[var(--status-success-fg)] shrink-0" />
                <span className="font-semibold text-[var(--accent-fg)] truncate">修改后 · {rightStage.shortLabel}</span>
              </div>
              <span className="font-studio-mono text-[10.5px] text-[var(--ink-muted)] shrink-0">
                {templateMeta(rightStage.state.templateId)?.name ?? rightStage.state.templateId}
              </span>
            </div>
            <div className="flex-1 min-h-0 overflow-hidden">
              <StageCanvasCard
                state={rightStage.state}
                fallbackPhoto={fallbackPhoto}
                highlightLines={delta.changedAfterLines}
                highlightKey={rightStage.id.length + delta.added}
              />
            </div>
          </div>
        </div>
      )}

      {visualMode === 'curtain' && (
        <div
          ref={curtainWrapRef}
          className="flex-1 min-h-0 relative overflow-auto select-none"
          onPointerMove={e => {
            if (draggingSlider) updateSliderFromClientX(e.clientX)
          }}
          onPointerUp={() => setDraggingSlider(false)}
          onPointerLeave={() => setDraggingSlider(false)}
        >
          {/* 顶部提示角标 */}
          <div className="sticky top-2 z-20 px-4 flex items-center justify-between pointer-events-none">
            <span className="px-2 py-0.5 rounded-[4px] bg-[var(--surface-card)]/95 border border-[var(--border-strong)] text-[11px] font-semibold text-[var(--ink-primary)]">
              ◀ 修改前：{leftStage.shortLabel}
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-[var(--accent-soft)] border border-[var(--brand-ring)] text-[11px] font-medium text-[var(--accent-fg)]">
              左右拖拽中线实时对比（{sliderPct}%）
            </span>
            <span className="px-2 py-0.5 rounded-[4px] bg-[var(--surface-card)]/95 border border-[var(--brand-ring)] text-[11px] font-semibold text-[var(--accent-fg)]">
              修改后：{rightStage.shortLabel} ▶
            </span>
          </div>

          <div className="relative min-h-[760px] w-full">
            {/* 底层：修改后完整画布 */}
            <div className="w-full">
              <StageCanvasCard
                state={rightStage.state}
                fallbackPhoto={fallbackPhoto}
                autoFit={false}
                zoom={curtainZoom}
              />
            </div>

            {/* 顶层左裁切：修改前画布 */}
            <div
              className="absolute inset-0 pointer-events-none overflow-hidden"
              style={{ clipPath: `inset(0 ${100 - sliderPct}% 0 0)` }}
            >
              <StageCanvasCard
                state={leftStage.state}
                fallbackPhoto={fallbackPhoto}
                autoFit={false}
                zoom={curtainZoom}
              />
            </div>

            {/* 可拖拽分割卷帘线 */}
            <div
              role="slider"
              aria-label="拖动对比修改前后视觉效果"
              aria-valuemin={4}
              aria-valuemax={96}
              aria-valuenow={sliderPct}
              tabIndex={0}
              onKeyDown={e => {
                if (e.key === 'ArrowLeft') setSliderPct(p => Math.max(4, p - 4))
                if (e.key === 'ArrowRight') setSliderPct(p => Math.min(96, p + 4))
              }}
              onPointerDown={e => {
                e.preventDefault()
                setDraggingSlider(true)
                updateSliderFromClientX(e.clientX)
              }}
              style={{ left: `${sliderPct}%` }}
              className="absolute top-0 bottom-0 z-30 w-6 -ml-3 cursor-ew-resize flex items-center justify-center group"
            >
              <div className="w-[2px] h-full bg-[var(--accent-fg)]" />
              <div className="absolute top-1/3 w-7 h-7 rounded-full border-2 border-[var(--accent-fg)] bg-[var(--surface-card)] text-[var(--accent-fg)] flex items-center justify-center text-[11px] font-bold">
                ⇄
              </div>
            </div>
          </div>
        </div>
      )}

      {visualMode === 'diff' && (
        <div className="flex-1 min-h-0 overflow-y-auto p-4 max-w-[920px] w-full mx-auto space-y-4">
          <div className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] overflow-hidden">
            <div className="px-3.5 py-2 border-b border-[var(--border-default)] bg-[var(--surface-subtle)]/70 flex items-center justify-between text-xs">
              <span className="font-semibold text-[var(--ink-primary)]">
                CVMD 1.0 正文行级变动（{leftStage.shortLabel} → {rightStage.shortLabel}）
              </span>
              <span className="font-studio-mono text-[11px]">
                <span className="text-[var(--status-success-fg)]">+{delta.added}</span>{' '}
                <span className="text-[var(--status-danger-fg)]">-{delta.removed}</span>
              </span>
            </div>

            {delta.added === 0 && delta.removed === 0 ? (
              <div className="p-6 text-center text-xs text-[var(--ink-muted)]">
                这两个阶段之间正文文字没有变化{delta.styleDiffs.length > 0 ? '（仅发生了上方所示的样式或皮肤变化）' : ''}。
              </div>
            ) : (
              <div className="font-studio-mono text-[12px] leading-[1.65] divide-y divide-[var(--border-default)]/40">
                {delta.compact.map((row, idx) => {
                  if (row.kind === 'ellipsis') {
                    return (
                      <div key={`el_${idx}`} className="px-3 py-1 bg-[var(--surface-subtle)]/60 text-[11px] text-[var(--ink-muted)]">
                        … 省略 {row.skipped} 行未改动正文 …
                      </div>
                    )
                  }
                  const tone =
                    row.kind === 'add'
                      ? 'bg-[var(--status-success-bg)]/80 text-[var(--status-success-fg)]'
                      : row.kind === 'del'
                        ? 'bg-[var(--status-danger-bg)]/80 text-[var(--status-danger-fg)] line-through opacity-90'
                        : 'bg-[var(--surface-card)] text-[var(--ink-secondary)]'
                  return (
                    <div key={`dl_${idx}`} className={`px-3 py-1 flex items-start gap-2.5 ${tone}`}>
                      <span className="w-8 text-right shrink-0 opacity-60 select-none text-[10.5px]">
                        {row.kind === 'add' ? row.newLine ?? '' : row.oldLine ?? ''}
                      </span>
                      <span className="w-3 shrink-0 font-bold select-none">
                        {row.kind === 'add' ? '+' : row.kind === 'del' ? '-' : ' '}
                      </span>
                      <span className="whitespace-pre-wrap break-all flex-1">{row.text || ' '}</span>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
