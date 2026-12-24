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

export { coverHref, SECTION_TITLE, skinHref, type SelItem }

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
