import catalog from '../templates/catalog.json'
import { composeResumeMd, SECTION_TITLE, skinHref } from '../../../../shared/compose'

export { SECTION_TITLE, skinHref }

export interface SelItem {
  itemId: string
  variantId: string | null
  ord: number
  contentMd: string
  section: string
  title: string
}

export function composeMd(opts: {
  title: string
  headLine?: string
  items: SelItem[]
}): string {
  return composeResumeMd(opts)
}

export function templateMeta(id: string) {
  return (catalog as any)[id] ?? null
}
