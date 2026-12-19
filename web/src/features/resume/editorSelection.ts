// 编辑器选取拼装保护与多步页数迭代逼近纯函数

export const MIN_FONT_SIZE = 10.5
export const MIN_LINE_HEIGHT = 1.2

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
