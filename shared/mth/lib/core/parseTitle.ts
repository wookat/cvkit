import { matchTitle } from '../../utils/index'
import { parseNormalText } from './parseText'

export function getTitleLevel(level: string) {
  return level.length > 6 ? 6 : level.length
}

export function parseTitle(s: string, line?: number) {
  const attr = line !== undefined ? ` data-md-line="${line}"` : ''
  return s.trim().replace(matchTitle, ($1, $2, $3) => {
    return `<h${getTitleLevel($2)}${attr}>${parseNormalText($3, true)}</h${getTitleLevel($2)}>`
  })
}
