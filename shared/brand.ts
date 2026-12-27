// 单一品牌事实源（轻记简历 · NoteCV）：更换主域名或品牌名时仅需修改此文件，全站 SPA/SSR/导出/MCP 自动同步
export const BRAND = {
  name: 'NoteCV',
  nameZh: '轻记简历',
  nameZhTw: '輕記履歷',
  shortZh: '轻记简历',
  seoTitleZh: '轻记简历 · NoteCV',
  defaultOrigin: 'https://notecv.com',
  primaryHex: '#126CE0',
  primaryHoverHex: '#0D5CC4',
  accentSoftHex: '#EAF4FF',
  accentFoldHex: '#93C5FD',
  inkHex: '#141B29',
  ogImagePath: '/og-cover.png',
  ogImageEnPath: '/og-cover-en.png',
  taglineZh: '经历记一次，简历随手出 · 200 套干净版式 · PDF 与 Word 免费导出',
  taglineEn: 'Write once. Tailor to any role. · 200 clean templates · Free PDF & Word export',
} as const

// 统一主标 — 晴空蓝折角简历卡 + 模块化标（viewBox="0 0 24 24"，浅/深双主题零割裂，16px Favicon 极清晰）
export const BRAND_MARK_SVG_INNER = `<rect width="24" height="24" rx="6" fill="${BRAND.primaryHex}"/><path d="M5.5 6C5.5 4.9 6.4 4 7.5 4H13.8L18.5 8.7V18C18.5 19.1 17.6 20 16.5 20H7.5C6.4 20 5.5 19.1 5.5 18V6Z" fill="#FFFFFF"/><path d="M13.8 4V7.2C13.8 8.03 14.47 8.7 15.3 8.7H18.5L13.8 4Z" fill="${BRAND.accentFoldHex}"/><rect x="7.8" y="9.5" width="5.2" height="1.9" rx="0.95" fill="${BRAND.primaryHex}"/><rect x="7.8" y="13" width="3.5" height="1.8" rx="0.9" fill="${BRAND.primaryHex}" fill-opacity="0.82"/><rect x="12.3" y="13" width="3.9" height="1.8" rx="0.9" fill="${BRAND.primaryHex}" fill-opacity="0.82"/><rect x="7.8" y="16.4" width="8.4" height="1.8" rx="0.9" fill="${BRAND.primaryHex}" fill-opacity="0.45"/>`

// 保持向后兼容导出名
export const CONCEPT_A_SVG_INNER = BRAND_MARK_SVG_INNER

export function brandDisplayName(locale: string = 'zh'): string {
  if (locale === 'zh') return BRAND.nameZh
  if (locale === 'zh-TW') return BRAND.nameZhTw
  return BRAND.name
}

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

export function brandOgImageUrl(runtimeUrlOrOrigin?: string, locale: string = 'zh'): string {
  const isZh = locale === 'zh' || locale === 'zh-TW'
  return `${resolveBrandOrigin(runtimeUrlOrOrigin)}${isZh ? BRAND.ogImagePath : BRAND.ogImageEnPath}`
}

export function brandWatermarkText(runtimeUrlOrOrigin?: string): string {
  return `由 ${BRAND.nameZh} 制作 · ${brandHostOf(runtimeUrlOrOrigin)}`
}

export function ssrBrandMarkHtml(size = 20): string {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" aria-hidden="true" style="display:block;flex-shrink:0">${BRAND_MARK_SVG_INNER}</svg>`
}
