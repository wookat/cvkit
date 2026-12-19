// 编辑器选取拼装保护、安全回显与多步页数迭代逼近纯函数

export const MIN_FONT_SIZE = 10.5
export const MIN_LINE_HEIGHT = 1.2

export interface SelectionRef {
  itemId: string
  variantId: string | null
  ord: number
}

export interface HydratedSelection {
  itemId: string
  variantId: string | null
  ord: number
  contentMd: string
  section: string
  title: string
}

/**
 * Hydrate saved selection references once variants for every referenced item have loaded.
 * Returns null while variants are still loading so callers do not lock hydratedKey with empty contentMd.
 */
export function hydrateSelections(
  refs: SelectionRef[],
  items: Array<{ id: string; section: string; title: string }>,
  variantsByItem: Record<string, Array<{ id: string; label?: string; contentMd: string }>>,
): HydratedSelection[] | null {
  if (!refs.length || !items.length) return null
  const sorted = [...refs].sort((a, b) => a.ord - b.ord)
  const out: HydratedSelection[] = []
  for (const ref of sorted) {
    const it = items.find(x => x.id === ref.itemId)
    if (!it) continue
    if (!(it.id in variantsByItem)) return null
    const vs = variantsByItem[it.id] ?? []
    const v = vs.find(x => x.id === ref.variantId) ?? vs[0]
    out.push({
      itemId: it.id,
      variantId: v?.id ?? ref.variantId ?? null,
      ord: out.length,
      contentMd: v?.contentMd ?? '',
      section: it.section,
      title: it.title,
    })
  }
  return out
}

export function shouldAutoCompose(state: {
  isExistingResume: boolean
  hasManualEdit: boolean
}): boolean {
  return !state.isExistingResume && !state.hasManualEdit
}

export function computeNextFitStep(cur: {
  fontSize: number
  lineHeight: number
  contentHeightPx: number
  targetHeightPx: number
}): { fontSize: number; lineHeight: number; exhausted: boolean } {
  const overflowRatio = (cur.contentHeightPx - cur.targetHeightPx) / Math.max(cur.targetHeightPx, 1)
  const fontDelta = overflowRatio > 0.18 ? 1 : 0.5
  const lhDelta = overflowRatio > 0.18 ? 0.1 : 0.05

  const nextFont = Math.max(MIN_FONT_SIZE, Math.round((cur.fontSize - fontDelta) * 2) / 2)
  const nextLh = Math.max(MIN_LINE_HEIGHT, Math.round((cur.lineHeight - lhDelta) * 20) / 20)
  const exhausted = nextFont <= MIN_FONT_SIZE && nextLh <= MIN_LINE_HEIGHT
  return { fontSize: nextFont, lineHeight: nextLh, exhausted }
}
