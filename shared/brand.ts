// 单一品牌事实源：更换独立新域名/品牌名时仅需修改此文件，全站 SPA/SSR/导出/MCP 自动同步
export const BRAND = {
  name: 'cvkit',
  defaultOrigin: 'https://codecv.zalize.com',
  primaryHex: '#126CE0',
  primaryHoverHex: '#0D5CC4',
  accentSoftHex: '#EAF4FF',
  inkHex: '#141B29',
  taglineZh: '免登录全行业在线简历制作 · 200 套官方旗舰多语种模板 · 填表即排版 · 高清 PDF / Word 导出',
  taglineEn: 'No-login all-industry resume studio · 200 original flagship multi-language templates · A4 & US Letter · Live ATS, PDF & Word export',
} as const

// Concept A — 建筑网格几何标（viewBox="0 0 24 24"，深墨网格 + 电光蓝锚点，16px Favicon 极清晰）
export const CONCEPT_A_SVG_INNER = `<rect x="2" y="2" width="5.5" height="5.5" rx="1.2" fill="currentColor"/><rect x="2" y="9.5" width="5.5" height="12.5" rx="1.2" fill="currentColor"/><path d="M9.5 2H20.8C21.46 2 22 2.54 22 3.2V14.5H16.5V7.5H9.5V2Z" fill="currentColor"/><rect x="9.5" y="9.5" width="5" height="12.5" rx="1.2" fill="currentColor"/><rect x="16.5" y="16.5" width="5.5" height="5.5" rx="1.2" fill="${BRAND.primaryHex}"/>`

export function resolveBrandOrigin(runtimeUrlOrOrigin?: string): string {
  const raw = (runtimeUrlOrOrigin || '').trim()
  if (!raw) return BRAND.defaultOrigin
  try {
    return new URL(raw).origin
  } catch {
    return BRAND.defaultOrigin
  }
}

export function brandHostOf(runtimeUrlOrOrigin?: string): string {
  try {
    return new URL(resolveBrandOrigin(runtimeUrlOrOrigin)).host
  } catch {
    return new URL(BRAND.defaultOrigin).host
  }
}

export function brandWatermarkText(runtimeUrlOrOrigin?: string): string {
  return `由 ${BRAND.name} 制作 · ${brandHostOf(runtimeUrlOrOrigin)}`
}

export function ssrBrandMarkHtml(size = 18): string {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" aria-hidden="true" style="display:block;flex-shrink:0;color:${BRAND.inkHex}">${CONCEPT_A_SVG_INNER}</svg>`
}
