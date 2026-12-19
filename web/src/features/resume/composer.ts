import catalog from '../templates/catalog.json'
import { composeResumeMd, coverHref, SECTION_TITLE, skinHref } from '../../../../shared/compose'
import type { SelItem } from '../../../../shared/types'

export { coverHref, SECTION_TITLE, skinHref, type SelItem }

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
