import { parseNormalText } from './parseText'

export function parseBlock(text: string, line?: number) {
  const attr = line !== undefined ? ` data-md-line="${line}"` : ''
  return `<blockquote${attr}>${parseNormalText(text.slice(1).trimStart(), true)}</blockquote>`
}
