// 多栏列宽比例与对齐共享契约（跨填表编辑 / 标准 Markdown / 画布直改 / 序列化器统一复用）

export type ColumnAlign = 'left' | 'center' | 'right' | 'justify'

export interface ColumnRatioPreset {
  id: string
  label: string
  enLabel?: string
  widths: readonly number[]
}

export const MIN_COL_WIDTH = 5
export const MAX_COL_WIDTH = 90
export const MAX_COL_COUNT = 6

export const COLUMN_PRESETS_BY_COUNT: Readonly<Record<number, readonly ColumnRatioPreset[]>> = {
  2: [
    { id: '2-even', label: '均分', enLabel: 'Even', widths: [50, 50] },
    { id: '2-70-30', label: '7:3', widths: [70, 30] },
    { id: '2-2-1', label: '2:1', widths: [67, 33] },
    { id: '2-3-1', label: '3:1', widths: [75, 25] },
    { id: '2-1-2', label: '1:2', widths: [33, 67] },
    { id: '2-1-3', label: '1:3', widths: [25, 75] },
  ],
  3: [
    { id: '3-even', label: '均分', enLabel: 'Even', widths: [33, 34, 33] },
    { id: '3-2-1-1', label: '2:1:1', widths: [50, 25, 25] },
    { id: '3-5-3-2', label: '5:3:2', widths: [50, 30, 20] },
    { id: '3-2-2-1', label: '2:2:1', widths: [40, 40, 20] },
    { id: '3-1-2-1', label: '1:2:1', widths: [25, 50, 25] },
    { id: '3-1-1-2', label: '1:1:2', widths: [25, 25, 50] },
  ],
  4: [
    { id: '4-even', label: '均分', enLabel: 'Even', widths: [25, 25, 25, 25] },
    { id: '4-2-1-1-1', label: '2:1:1:1', widths: [40, 20, 20, 20] },
    { id: '4-2-2-1-1', label: '2:2:1:1', widths: [34, 34, 16, 16] },
    { id: '4-3-2-2-1', label: '3:2:2:1', widths: [38, 25, 25, 12] },
  ],
  5: [
    { id: '5-even', label: '均分', enLabel: 'Even', widths: [20, 20, 20, 20, 20] },
    { id: '5-lead', label: '主列优先', enLabel: 'Lead', widths: [28, 20, 18, 17, 17] },
    { id: '5-ends', label: '首尾加宽', enLabel: 'Ends', widths: [26, 16, 16, 16, 26] },
  ],
  6: [
    { id: '6-even', label: '均分', enLabel: 'Even', widths: [17, 17, 17, 17, 16, 16] },
    { id: '6-lead', label: '主列优先', enLabel: 'Lead', widths: [25, 15, 15, 15, 15, 15] },
    { id: '6-ends', label: '首尾加宽', enLabel: 'Ends', widths: [22, 14, 14, 14, 14, 22] },
  ],
}

export function getColumnPresets(count: number): readonly ColumnRatioPreset[] {
  return COLUMN_PRESETS_BY_COUNT[count] ?? []
}

export function defaultColumnWidths(count: number): number[] {
  if (count <= 1) return [100]
  if (count === 2) return [68, 32]
  if (count === 3) return [46, 30, 24]
  if (count === 4) return [32, 24, 22, 22]
  if (count === 5) return [28, 20, 18, 17, 17]
  if (count === 6) return [22, 16, 16, 16, 15, 15]
  const base = Math.floor(100 / count)
  return Array.from({ length: count }, (_, idx) => (idx === 0 ? 100 - base * (count - 1) : base))
}

export function defaultColumnAligns(count: number): ColumnAlign[] {
  if (count <= 1) return ['left']
  if (count === 2) return ['left', 'right']
  return Array.from({ length: count }, (_, idx) =>
    idx === 0 ? 'left' : idx === count - 1 ? 'right' : 'center',
  )
}

export function clampColumnWidth(value: number): number {
  if (!Number.isFinite(value)) return 25
  return Math.min(MAX_COL_WIDTH, Math.max(MIN_COL_WIDTH, Math.round(value)))
}

/** 补齐或归一化任意列宽输入；若所有列均为有效数值且与 count 一致则保留其比例，否则按缺省补齐 */
export function resolveColumnWidths(
  rawWidths: ReadonlyArray<number | undefined> | undefined,
  count: number,
): number[] {
  if (count <= 1) return [100]
  if (!rawWidths || rawWidths.length !== count) {
    return defaultColumnWidths(count)
  }
  const hasAny = rawWidths.some(w => typeof w === 'number' && Number.isFinite(w) && w > 0)
  if (!hasAny) return defaultColumnWidths(count)

  const missingIdxs: number[] = []
  let definedSum = 0
  const out = rawWidths.map((w, idx) => {
    if (typeof w === 'number' && Number.isFinite(w) && w > 0) {
      const c = clampColumnWidth(w)
      definedSum += c
      return c
    }
    missingIdxs.push(idx)
    return 0
  })

  if (missingIdxs.length > 0) {
    const remTotal = Math.max(MIN_COL_WIDTH * missingIdxs.length, 100 - definedSum)
    const base = Math.floor(remTotal / missingIdxs.length)
    let left = remTotal
    for (let k = 0; k < missingIdxs.length; k++) {
      const val = k === missingIdxs.length - 1 ? left : Math.max(MIN_COL_WIDTH, base)
      out[missingIdxs[k]] = clampColumnWidth(val)
      left -= out[missingIdxs[k]]
    }
  }
  return out
}

export function resolveColumnAligns(
  rawAligns: ReadonlyArray<ColumnAlign | undefined> | undefined,
  count: number,
): ColumnAlign[] {
  const defs = defaultColumnAligns(count)
  if (!rawAligns || rawAligns.length !== count) return defs
  return defs.map((d, idx) => rawAligns[idx] ?? d)
}

/** 调整某一列宽度时自动按比例微调其余列，保持总宽严格等于 100% */
export function rebalanceColumnWidths(widths: readonly number[], changedIdx: number, nextRaw: number): number[] {
  const count = widths.length
  if (count <= 1) return [100]
  const safeIdx = Math.max(0, Math.min(count - 1, changedIdx))
  const maxForOne = Math.max(MIN_COL_WIDTH, 100 - MIN_COL_WIDTH * (count - 1))
  const nextVal = Math.min(maxForOne, Math.max(MIN_COL_WIDTH, Math.round(nextRaw)))
  const remainingTarget = 100 - nextVal
  const otherIdxs = Array.from({ length: count }, (_, i) => i).filter(i => i !== safeIdx)
  const otherSum = otherIdxs.reduce((acc, i) => acc + Math.max(MIN_COL_WIDTH, widths[i] ?? 0), 0)

  const out = [...widths]
  out[safeIdx] = nextVal
  let allocated = 0
  for (let k = 0; k < otherIdxs.length; k++) {
    const idx = otherIdxs[k]
    if (k === otherIdxs.length - 1) {
      out[idx] = Math.max(MIN_COL_WIDTH, remainingTarget - allocated)
    } else {
      const share = otherSum > 0 ? Math.round((Math.max(MIN_COL_WIDTH, widths[idx] ?? 0) / otherSum) * remainingTarget) : Math.floor(remainingTarget / otherIdxs.length)
      const maxAllowed = remainingTarget - allocated - MIN_COL_WIDTH * (otherIdxs.length - 1 - k)
      const clamped = Math.min(maxAllowed, Math.max(MIN_COL_WIDTH, share))
      out[idx] = clamped
      allocated += clamped
    }
  }
  return out
}

export function formatColumnDirective(
  isFirst: boolean,
  spec: { width?: number; align?: ColumnAlign },
): string {
  const parts: string[] = isFirst ? ['::: start'] : [':::']
  if (typeof spec.width === 'number' && Number.isFinite(spec.width) && spec.width > 0) {
    parts.push(String(clampColumnWidth(spec.width)))
  }
  if (spec.align) parts.push(spec.align)
  return parts.join(' ')
}

export function formatCvmdSpecToken(spec: { width?: number; align?: ColumnAlign }): string {
  const w =
    typeof spec.width === 'number' && Number.isFinite(spec.width) && spec.width > 0
      ? String(clampColumnWidth(spec.width))
      : ''
  const a =
    spec.align === 'left'
      ? 'L'
      : spec.align === 'center'
        ? 'C'
        : spec.align === 'right'
          ? 'R'
          : spec.align === 'justify'
            ? 'J'
            : ''
  return `${w}${a}`
}

export function formatCvmdSpecsHeader(specs: ReadonlyArray<{ width?: number; align?: ColumnAlign }>): string {
  const hasAny = specs.some(s => s.width != null || s.align)
  if (!hasAny) return ''
  return specs.map(s => formatCvmdSpecToken(s) || '-').join(' ')
}

export function formatRatioSummary(widths: readonly number[]): string {
  return widths.map(w => `${Math.round(w)}`).join('/')
}
