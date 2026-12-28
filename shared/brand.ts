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
  accentFoldHex: '#64A9FA',
  inkHex: '#141B29',
  ogImagePath: '/og-cover.png',
  ogImageEnPath: '/og-cover-en.png',
  taglineZh: '经历记一次，简历随手出 · 免费导出 PDF 与可编辑 Word',
  taglineEn: 'Write once. Tailor to any role. · Free PDF & Editable Word Export',
} as const

// 统一主标 — 轻展双页书（Open Master Folio · viewBox="0 0 24 24"，无外框纯扁平，浅/深双主题通透清晰）
export const BRAND_MARK_LEFT_PATH =
  'M2.25 6.6C2.25 4.88 4.11 3.8 5.61 4.65L10.39 7.38C11.61 8.08 12.38 9.38 12.38 10.79V17.96C12.38 19.01 13.23 19.82 14.19 19.65L12.34 20.72C12.04 20.89 11.66 20.89 11.36 20.72L3.9 16.44C2.88 15.86 2.25 14.77 2.25 13.59V6.6Z'

export const BRAND_MARK_RIGHT_PATH =
  'M13.84 9.23C13.84 8.51 14.22 7.86 14.84 7.51L18.39 5.48C19.89 4.62 21.75 5.7 21.75 7.43V13.59C21.75 14.77 21.12 15.86 20.1 16.44L16.76 18.35C15.26 19.22 13.84 18.13 13.84 16.39V9.23Z'

export const BRAND_MARK_SVG_INNER = `<path d="${BRAND_MARK_LEFT_PATH}" fill="${BRAND.primaryHex}"/><path d="${BRAND_MARK_RIGHT_PATH}" fill="${BRAND.accentFoldHex}"/>`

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
