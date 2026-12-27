// 通用可视化多栏「列宽比例与每列对齐」浮层（Figma UI3 扁平零阴影 · 填表编辑 / 标准 Markdown / 画布直改三端共用）
import { useState, type ReactNode } from 'react'
import {
  defaultColumnAligns,
  defaultColumnWidths,
  formatRatioSummary,
  getColumnPresets,
  MAX_COL_COUNT,
  MAX_COL_WIDTH,
  MIN_COL_WIDTH,
  rebalanceColumnWidths,
  resolveColumnAligns,
  resolveColumnWidths,
  type ColumnAlign,
} from '../../../../shared/columnRatios'
import { useI18n } from '../../core/i18n'
import { Icon, Popover } from '../../design-system'

const ALIGN_OPTIONS: ReadonlyArray<{
  value: ColumnAlign
  icon: 'align-left' | 'align-center' | 'align-right' | 'align-justify'
  zh: string
  en: string
}> = [
  { value: 'left', icon: 'align-left', zh: '左对齐', en: 'Align left' },
  { value: 'center', icon: 'align-center', zh: '居中', en: 'Align center' },
  { value: 'right', icon: 'align-right', zh: '右对齐', en: 'Align right' },
  { value: 'justify', icon: 'align-justify', zh: '两端对齐', en: 'Justify' },
]

export interface ColumnDistributionPanelProps {
  colCount: number
  widths?: ReadonlyArray<number | undefined>
  aligns?: ReadonlyArray<ColumnAlign | undefined>
  activeColIdx?: number
  onChange: (nextWidths: number[], nextAligns: ColumnAlign[]) => void
  onAddColumn?: () => void
  onRemoveColumn?: () => void
  onClose?: () => void
}

/** 纯净面板体（可独立嵌入 Popover 或浮动容器，如画布直改 / Milkdown / 填表浮层，支持 2–6 列与四态对齐） */
export function ColumnDistributionPanel({
  colCount,
  widths,
  aligns,
  activeColIdx,
  onChange,
  onAddColumn,
  onRemoveColumn,
  onClose,
}: ColumnDistributionPanelProps) {
  const { locale } = useI18n()
  const safeCount = Math.max(2, Math.min(MAX_COL_COUNT, colCount))
  const curWidths = resolveColumnWidths(widths, safeCount)
  const curAligns = resolveColumnAligns(aligns, safeCount)
  const presets = getColumnPresets(safeCount)
  const totalWidth = curWidths.reduce((a, b) => a + b, 0)
  const [drafts, setDrafts] = useState<Record<number, string>>({})

  const handlePreset = (presetWidths: readonly number[]) => {
    setDrafts({})
    onChange([...presetWidths], curAligns)
  }

  const handleWidthStep = (idx: number, nextRaw: number) => {
    setDrafts(prev => {
      if (!(idx in prev)) return prev
      const next = { ...prev }
      delete next[idx]
      return next
    })
    const rebalanced = rebalanceColumnWidths(curWidths, idx, nextRaw)
    onChange(rebalanced, curAligns)
  }

  const commitDraft = (idx: number) => {
    const raw = drafts[idx]
    if (raw === undefined) return
    setDrafts(prev => {
      const next = { ...prev }
      delete next[idx]
      return next
    })
    const parsed = Number(raw.trim())
    if (Number.isFinite(parsed) && parsed > 0) {
      const rebalanced = rebalanceColumnWidths(curWidths, idx, parsed)
      onChange(rebalanced, curAligns)
    }
  }

  const handleAlign = (idx: number, nextAlign: ColumnAlign) => {
    const next = [...curAligns]
    next[idx] = nextAlign
    onChange(curWidths, next)
  }

  const handleReset = () => {
    setDrafts({})
    onChange(defaultColumnWidths(safeCount), defaultColumnAligns(safeCount))
  }

  const handleSpreadEnds = () => {
    onChange(curWidths, defaultColumnAligns(safeCount))
  }

  const handleJustifyAll = () => {
    onChange(
      curWidths,
      Array.from({ length: safeCount }, () => 'justify' as const),
    )
  }

  return (
    <div
      className="w-[316px] p-2.5 space-y-2.5 text-xs text-[var(--ink-primary)] bg-[var(--surface-card)]"
      onMouseDown={e => e.stopPropagation()}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-[var(--border-default)]">
        <span className="text-[11.5px] font-semibold">
          {(locale !== 'zh' && locale !== 'zh-TW') ? `Columns (${safeCount}) & Alignment` : `多列分布（${safeCount} 列）与对齐`}
        </span>
        <div className="flex items-center gap-1.5">
          {onAddColumn && safeCount < MAX_COL_COUNT && (
            <button
              type="button"
              onClick={onAddColumn}
              className="h-5 px-1.5 rounded-[var(--radius-sm)] bg-[var(--accent-soft)] text-[var(--accent-fg)] text-[10.5px] font-medium hover:brightness-95 cursor-pointer"
            >
              {(locale !== 'zh' && locale !== 'zh-TW') ? '+ Col' : '+ 加列'}
            </button>
          )}
          {onRemoveColumn && safeCount > 2 && (
            <button
              type="button"
              onClick={onRemoveColumn}
              className="h-5 px-1.5 rounded-[var(--radius-sm)] bg-[var(--surface-subtle)] text-[var(--ink-secondary)] hover:text-[var(--status-danger-fg)] text-[10.5px] font-medium cursor-pointer"
            >
              {(locale !== 'zh' && locale !== 'zh-TW') ? '- Col' : '- 减列'}
            </button>
          )}
          <button
            type="button"
            onClick={handleReset}
            className="text-[10.5px] text-[var(--accent-fg)] hover:underline cursor-pointer"
          >
            {(locale !== 'zh' && locale !== 'zh-TW') ? 'Reset' : '默认'}
          </button>
        </div>
      </div>

      {/* 整行快捷对齐：首尾两端分布 / 全部两端对齐 */}
      <div className="flex items-center justify-between gap-1.5">
        <span className="text-[10.5px] text-[var(--ink-muted)] shrink-0">
          {(locale !== 'zh' && locale !== 'zh-TW') ? 'Row Align' : '整行对齐'}
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            title="首列左对齐、中间居中、末列右对齐（经典经历首尾撑满）"
            onClick={handleSpreadEnds}
            className="h-6 px-2 rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--surface-subtle)] hover:border-[var(--brand-ring)] hover:text-[var(--accent-fg)] text-[10.5px] font-medium cursor-pointer"
          >
            {(locale !== 'zh' && locale !== 'zh-TW') ? 'Spread Ends' : '首尾两端分布'}
          </button>
          <button
            type="button"
            title="每列内容启用两端对齐（text-align: justify）"
            onClick={handleJustifyAll}
            className="h-6 px-2 rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--surface-subtle)] hover:border-[var(--brand-ring)] hover:text-[var(--accent-fg)] text-[10.5px] font-medium inline-flex items-center gap-1 cursor-pointer"
          >
            <Icon name="align-justify" size={11} />
            <span>{(locale !== 'zh' && locale !== 'zh-TW') ? 'Justify All' : '每列两端对齐'}</span>
          </button>
        </div>
      </div>

      {/* Visual ratio presets */}
      {presets.length > 0 && (
        <div className="space-y-1">
          <div className="text-[10.5px] text-[var(--ink-muted)]">
            {(locale !== 'zh' && locale !== 'zh-TW') ? 'Quick Ratio Presets' : '常用比例预设'}
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {presets.map(preset => {
              const isMatch =
                preset.widths.length === curWidths.length &&
                preset.widths.every((w, i) => Math.abs(w - curWidths[i]) <= 1)
              return (
                <button
                  key={preset.id}
                  type="button"
                  aria-pressed={isMatch}
                  onClick={() => handlePreset(preset.widths)}
                  className={`p-1.5 rounded-[var(--radius-md)] border text-left cursor-pointer transition-colors space-y-1 ${
                    isMatch
                      ? 'border-[var(--brand-ring)] bg-[var(--accent-soft)]'
                      : 'border-[var(--border-default)] bg-[var(--surface-subtle)]/60 hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)]'
                  }`}
                >
                  <div className="flex items-center gap-0.5 h-2 w-full">
                    {preset.widths.map((w, i) => (
                      <span
                        key={i}
                        style={{ width: `${w}%` }}
                        className={`h-full rounded-[2px] ${
                          isMatch
                            ? i === 0
                              ? 'bg-[var(--action-primary-bg)]'
                              : 'bg-[var(--brand-ring)]/55'
                            : i === 0
                              ? 'bg-[var(--ink-secondary)]/55'
                              : 'bg-[var(--border-strong)]/60'
                        }`}
                      />
                    ))}
                  </div>
                  <div
                    className={`font-studio-mono text-[10px] text-center leading-none ${
                      isMatch ? 'text-[var(--accent-fg)] font-semibold' : 'text-[var(--ink-secondary)]'
                    }`}
                  >
                    {(locale !== 'zh' && locale !== 'zh-TW') ? (preset.enLabel ?? preset.label) : preset.label}
                  </div>
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* Per-column width % & alignment */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[10.5px] text-[var(--ink-muted)]">
          <span>{(locale !== 'zh' && locale !== 'zh-TW') ? 'Fine-tune Columns' : '逐列自定义宽度与对齐'}</span>
          <span className="font-studio-mono">
            {(locale !== 'zh' && locale !== 'zh-TW') ? `Sum ${totalWidth}%` : `总计 ${totalWidth}%`}
          </span>
        </div>

        <div className="space-y-1">
          {curWidths.map((w, idx) => {
            const isHighlighted = activeColIdx === idx
            const displayVal = drafts[idx] !== undefined ? drafts[idx] : String(w)
            return (
              <div
                key={idx}
                className={`flex items-center gap-1.5 px-1.5 py-1 rounded-[var(--radius-md)] border ${
                  isHighlighted
                    ? 'border-[var(--brand-ring)] bg-[var(--accent-soft)]/35'
                    : 'border-[var(--border-default)] bg-[var(--surface-subtle)]/40'
                }`}
              >
                <span className="text-[10.5px] font-medium text-[var(--ink-secondary)] w-11 shrink-0">
                  {(locale !== 'zh' && locale !== 'zh-TW') ? `Col ${idx + 1}` : `第 ${idx + 1} 列`}
                </span>

                {/* Stepper + free-typing numeric % input (commits cleanly on blur/Enter) */}
                <div className="inline-flex items-center h-6 rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--surface-card)] overflow-hidden">
                  <button
                    type="button"
                    aria-label={(locale !== 'zh' && locale !== 'zh-TW') ? `Decrease column ${idx + 1} width` : `减少第 ${idx + 1} 列宽度`}
                    onClick={() => handleWidthStep(idx, w - 5)}
                    className="h-full w-5 flex items-center justify-center text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] cursor-pointer"
                  >
                    <Icon name="minus" size={10} />
                  </button>
                  <input
                    type="number"
                    min={MIN_COL_WIDTH}
                    max={MAX_COL_WIDTH}
                    step={1}
                    aria-label={(locale !== 'zh' && locale !== 'zh-TW') ? `Column ${idx + 1} width percent` : `第 ${idx + 1} 列宽度百分比`}
                    value={displayVal}
                    onFocus={e => {
                      setDrafts(prev => ({ ...prev, [idx]: String(w) }))
                      e.currentTarget.select()
                    }}
                    onChange={e => setDrafts(prev => ({ ...prev, [idx]: e.target.value }))}
                    onBlur={() => commitDraft(idx)}
                    onKeyDown={e => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        commitDraft(idx)
                        e.currentTarget.blur()
                      } else if (e.key === 'Escape') {
                        setDrafts(prev => {
                          const next = { ...prev }
                          delete next[idx]
                          return next
                        })
                        e.currentTarget.blur()
                      }
                    }}
                    className="w-9 h-full text-center font-studio-mono text-[11px] text-[var(--ink-primary)] bg-transparent outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                  />
                  <span className="pr-1 font-studio-mono text-[10px] text-[var(--ink-muted)]">%</span>
                  <button
                    type="button"
                    aria-label={(locale !== 'zh' && locale !== 'zh-TW') ? `Increase column ${idx + 1} width` : `增加第 ${idx + 1} 列宽度`}
                    onClick={() => handleWidthStep(idx, w + 5)}
                    className="h-full w-5 flex items-center justify-center text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] cursor-pointer border-l border-[var(--border-default)]"
                  >
                    <Icon name="plus" size={10} />
                  </button>
                </div>

                {/* Per-column align buttons */}
                <div className="ml-auto inline-flex items-center gap-0.5 p-0.5 rounded-[var(--radius-sm)] bg-[var(--surface-card)] border border-[var(--border-default)]">
                  {ALIGN_OPTIONS.map(opt => {
                    const active = curAligns[idx] === opt.value
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        title={(locale !== 'zh' && locale !== 'zh-TW') ? opt.en : opt.zh}
                        aria-label={`${(locale !== 'zh' && locale !== 'zh-TW') ? `Column ${idx + 1} ${opt.en}` : `第 ${idx + 1} 列${opt.zh}`}`}
                        aria-pressed={active}
                        onClick={() => handleAlign(idx, opt.value)}
                        className={`h-5 w-5 rounded-[3px] flex items-center justify-center cursor-pointer transition-colors ${
                          active
                            ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)]'
                            : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)]'
                        }`}
                      >
                        <Icon name={opt.icon} size={11} />
                      </button>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {onClose && (
        <div className="pt-1 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="h-6 px-2.5 rounded-[var(--radius-sm)] bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)] text-[11px] font-medium hover:opacity-90 cursor-pointer"
          >
            {(locale !== 'zh' && locale !== 'zh-TW') ? 'Done' : '完成'}
          </button>
        </div>
      )}
    </div>
  )
}

export interface ColumnDistributionPopoverProps extends Omit<ColumnDistributionPanelProps, 'onClose'> {
  align?: 'left' | 'right'
  trigger: (ctx: { open: boolean; toggle: () => void }) => ReactNode
}

export default function ColumnDistributionPopover({
  align = 'right',
  trigger,
  ...panelProps
}: ColumnDistributionPopoverProps) {
  return (
    <Popover align={align} panelClassName="w-auto p-0" trigger={trigger}>
      {close => <ColumnDistributionPanel {...panelProps} onClose={close} />}
    </Popover>
  )
}
