// 编辑器选取拼装保护、安全回显、配额本地降级与多步页数迭代逼近纯函数
import type { ResumeSummary, SelectionRef, SelItem } from '../../../../shared/types'

export const MIN_FONT_SIZE = 10.5
export const MIN_LINE_HEIGHT = 1.2

export type { SelectionRef }
export type HydratedSelection = SelItem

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

export function isCloudQuotaError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false
  const e = err as { code?: unknown; status?: unknown; message?: unknown }
  if (e.code === 'quota_exceeded') return true
  const msg = typeof e.message === 'string' ? e.message : ''
  return (e.status === 403 || e.status === 400) && /已达上限|quota/i.test(msg)
}

/** 云端简历配额已满时自动无缝降级为本地草稿，避免红条报错阻断用户体验 */
export async function createDraftWithQuotaFallback(params: {
  createCloudOrPrimary: () => Promise<ResumeSummary>
  createLocalFallback: () => ResumeSummary
}): Promise<{ resume: ResumeSummary; fellBackToLocal: boolean }> {
  try {
    const resume = await params.createCloudOrPrimary()
    return { resume, fellBackToLocal: false }
  } catch (err: unknown) {
    if (isCloudQuotaError(err)) {
      return { resume: params.createLocalFallback(), fellBackToLocal: true }
    }
    throw err
  }
}
