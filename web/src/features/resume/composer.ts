import catalog from '../templates/catalog.json'
import { composeResumeMd, coverHref, SECTION_TITLE, skinHref } from '../../../../shared/compose'
import type { SelItem } from '../../../../shared/types'

export interface CatalogEntry {
  name: string
  slug: string
  tags?: string[]
  category?: string
  tier?: 'flagship' | 'classic'
  lang?: 'zh' | 'en' | 'bilingual'
  ats?: boolean
  defaultPaper?: 'a4' | 'letter'
  primaryColor?: string
  primaryBgColor?: string
  font?: string
  lineHeight?: number
}

export const CATALOG_MAP = catalog as Readonly<Record<string, CatalogEntry>>

// ECMAScript 枚举对象键时会将整数键（"22".."109"）排在字符串键（"fg_*"）之前，此处显式按旗舰原创优先排序
export const SORTED_CATALOG_ENTRIES: ReadonlyArray<readonly [string, CatalogEntry]> = Object.entries(CATALOG_MAP).sort(
  ([, a], [, b]) => {
    const af = a.tier === 'flagship' ? 0 : 1
    const bf = b.tier === 'flagship' ? 0 : 1
    return af - bf
  },
)

export { coverHref, SECTION_TITLE, skinHref, type SelItem }

export const COVER_ASSET_VERSION = '2'

export function coverImgSrc(templateId: string, slug?: string): string {
  return `${coverHref(templateId, slug)}?v=${COVER_ASSET_VERSION}`
}

export function composeMd(opts: {
  title: string
  headLine?: string
  items: SelItem[]
}): string {
  return composeResumeMd(opts)
}

export function templateMeta(id: string): CatalogEntry | null {
  return CATALOG_MAP[id] ?? null
}
