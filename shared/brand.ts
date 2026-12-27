// 单一品牌事实源：更换独立新域名/品牌名时仅需修改此文件，全站 SPA/SSR/导出/MCP 自动同步
export const BRAND = {
  name: 'cvkit',
  defaultOrigin: 'https://codecv.zalize.com',
  primaryHex: '#126CE0',
  primaryHoverHex: '#0D5CC4',
  accentSoftHex: '#EAF4FF',
  accentFoldHex: '#93C5FD',
  inkHex: '#141B29',
  ogImagePath: '/og-cover.png',
  taglineZh: '免登录全行业大简历母库与在线简历工作台 · 200 套官方旗舰多语种模板 · 填表即排版 · 高清 PDF / Word 免费导出',
  taglineEn: 'No-login Master CV Archive & all-industry resume studio · 200 official flagship multi-language templates · A4 & US Letter · Free PDF & Word export',
} as const

// 统一主标 — 折页简历卡 + 晴空蓝模块化 Kit 标（viewBox="0 0 24 24"，浅/深双主题零割裂，16px Favicon 极清晰）
export const BRAND_MARK_SVG_INNER = `<rect width="24" height="24" rx="6" fill="${BRAND.primaryHex}"/><path d="M5.5 6C5.5 4.9 6.4 4 7.5 4H13.8L18.5 8.7V18C18.5 19.1 17.6 20 16.5 20H7.5C6.4 20 5.5 19.1 5.5 18V6Z" fill="#FFFFFF"/><path d="M13.8 4V7.2C13.8 8.03 14.47 8.7 15.3 8.7H18.5L13.8 4Z" fill="${BRAND.accentFoldHex}"/><rect x="7.8" y="9.5" width="5.2" height="1.9" rx="0.95" fill="${BRAND.primaryHex}"/><rect x="7.8" y="13" width="3.5" height="1.8" rx="0.9" fill="${BRAND.primaryHex}" fill-opacity="0.82"/><rect x="12.3" y="13" width="3.9" height="1.8" rx="0.9" fill="${BRAND.primaryHex}" fill-opacity="0.82"/><rect x="7.8" y="16.4" width="8.4" height="1.8" rx="0.9" fill="${BRAND.primaryHex}" fill-opacity="0.45"/>`

// 保持向后兼容导出名
export const CONCEPT_A_SVG_INNER = BRAND_MARK_SVG_INNER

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

export function brandOgImageUrl(runtimeUrlOrOrigin?: string): string {
  return `${resolveBrandOrigin(runtimeUrlOrOrigin)}${BRAND.ogImagePath}`
}

export function brandWatermarkText(runtimeUrlOrOrigin?: string): string {
  return `由 ${BRAND.name} 制作 · ${brandHostOf(runtimeUrlOrOrigin)}`
}

export function ssrBrandMarkHtml(size = 20): string {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" aria-hidden="true" style="display:block;flex-shrink:0">${BRAND_MARK_SVG_INNER}</svg>`
}
