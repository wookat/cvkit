// 全站单一事实源（SSOT）：所有模板数量、各语种配比、骨架数与 MCP 工具数统一由此模块动态计算，彻底杜绝全站 200 vs 265 / 39 vs 44 漂移
import catalogJson from '../web/src/features/templates/catalog.json'

interface MinimalCatalogRow {
  lang?: string
  archetype?: string
  ats?: boolean
  atsTier?: 'strict' | 'compatible' | 'visual'
}

const CATALOG_ROWS = Object.values(catalogJson as unknown as Record<string, MinimalCatalogRow>)

const langCounts = {
  zh: 0,
  en: 0,
  ja: 0,
  ko: 0,
  de: 0,
  fr: 0,
}

const archetypeSet = new Set<string>()
let strictAtsCount = 0

for (const row of CATALOG_ROWS) {
  const lang = row.lang
  if (lang && lang in langCounts) {
    langCounts[lang as keyof typeof langCounts] += 1
  }
  if (row.archetype) archetypeSet.add(row.archetype)
  if (row.atsTier === 'strict' || (row.atsTier == null && row.ats === true)) {
    strictAtsCount += 1
  }
}

export const SITE_METRICS = {
  templateCount: CATALOG_ROWS.length,
  langCounts: Object.freeze({ ...langCounts }),
  languageCount: 6,
  archetypeCount: archetypeSet.size,
  strictAtsCount,
  /** Authenticated MCP v3.4 tool count (updated alongside functions/api/_mcp.ts) */
  mcpToolCount: 44,
  /** Public read-only Agent-SEO MCP tool count (/api/mcp/public) */
  publicMcpToolCount: 0,
  freeMicroToolCount: 4,
} as const

export function formatLangBreakdownEn(): string {
  const c = SITE_METRICS.langCounts
  return `${c.en} EN, ${c.zh} ZH, ${c.ja} JA, ${c.ko} KO, ${c.de} DE, ${c.fr} FR`
}

export function formatLangBreakdownZh(): string {
  const c = SITE_METRICS.langCounts
  return `中文 ${c.zh} 套 · 英文 ${c.en} 套 · 日语 ${c.ja} 套 · 韩语 ${c.ko} 套 · 德语 ${c.de} 套 · 法语 ${c.fr} 套`
}
