export function parseBlock(text: string, line?: number) {
  const attr = line !== undefined ? ` data-md-line="${line}"` : ''
  return `<blockquote${attr}>${text.slice(1)}</blockquote>`
}
