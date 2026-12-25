import { composeResumeMd, coverHref, SECTION_TITLE, skinHref } from '../../../../shared/compose'
import type { CatalogEntry } from '../../../../shared/templateCatalogMeta'
import type { SelItem } from '../../../../shared/types'
import catalog from '../templates/catalog.json'

export type { CatalogEntry }

export const CATALOG_MAP = catalog as Readonly<Record<string, CatalogEntry>>

// 全库统一为纯 fg_* 旗舰原创，默认按编辑推荐权重 recommendWeight 降序排列
export const SORTED_CATALOG_ENTRIES: ReadonlyArray<readonly [string, CatalogEntry]> = Object.entries(CATALOG_MAP).sort(
  ([idA, a], [idB, b]) => {
    const wa = a.recommendWeight ?? 80
    const wb = b.recommendWeight ?? 80
    if (wb !== wa) return wb - wa
    return idA.localeCompare(idB)
  },
)

export { coverHref, SECTION_TITLE, skinHref, type SelItem }

export const COVER_ASSET_VERSION = '3'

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
