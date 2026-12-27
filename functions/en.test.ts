import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { rewriteHtmlToEnglish } from './en/index'

const WEB_INDEX_HTML = readFileSync(resolve(process.cwd(), 'web/index.html'), 'utf8')
// Simulate Vite production build where <script type="module"> is hoisted into <head> and </div> precedes </body>
const PROD_INDEX_HTML = WEB_INDEX_HTML.replace(
  /<script type="module" src="\/src\/main\.tsx"><\/script>/,
  '',
).replace('</head>', '    <script type="module" crossorigin src="/assets/index-test.js"></script>\n  </head>')

describe('functions/en rewriteHtmlToEnglish', () => {
  for (const [label, input] of [
    ['dev index.html', WEB_INDEX_HTML],
    ['vite prod index.html', PROD_INDEX_HTML],
  ] as const) {
    it(`rewrites head metadata, JSON-LD, and #root snapshot cleanly for ${label}`, () => {
      const out = rewriteHtmlToEnglish(input, 'https://notecv.com')

      expect(out).toContain('<html lang="en">')
      expect(out).toContain('<link rel="canonical" href="https://notecv.com/en" />')
      expect(out).toContain('<meta property="og:site_name" content="NoteCV" />')
      expect(out).toContain('<meta property="og:locale" content="en_US" />')
      expect(out).toContain('<meta property="og:locale:alternate" content="zh_CN" />')
      expect(out).toContain('<meta property="og:image" content="https://notecv.com/og-cover-en.png" />')
      expect(out).toContain('<meta name="twitter:image" content="https://notecv.com/og-cover-en.png" />')

      const titleMatch = out.match(/<title>([^<]+)<\/title>/)
      expect(titleMatch).not.toBeNull()
      expect(titleMatch![1].length).toBeGreaterThanOrEqual(40)
      expect(titleMatch![1].length).toBeLessThanOrEqual(65)

      const descMatch = out.match(/<meta name="description" content="([^"]+)" \/>/)
      expect(descMatch).not.toBeNull()
      expect(descMatch![1].length).toBeGreaterThanOrEqual(120)
      expect(descMatch![1].length).toBeLessThanOrEqual(165)

      // Zero-JS #root must be replaced with English snapshot (only the language-switcher link has 中文版)
      expect(out).toContain('Build Your Master CV Once. Tailor Every Resume in One Click.')
      expect(out).not.toContain('一次写好大简历母库')
      expect(out).not.toContain('简记 NoteCV 与 Word')

      // Valid JSON-LD graph
      const ldMatch = out.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)
      expect(ldMatch).not.toBeNull()
      const parsed = JSON.parse(ldMatch![1])
      const types = (parsed['@graph'] as Array<{ '@type': string }>).map(n => n['@type']).sort()
      expect(types).toEqual(['FAQPage', 'Organization', 'WebApplication', 'WebSite'])
    })
  }
})
