import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { rewriteHtmlForLocale, type LocalizedLandingLang } from './_i18nLanding'
import { rewriteHtmlToEnglish } from './en/index'

const WEB_INDEX_HTML = readFileSync(resolve(process.cwd(), 'web/index.html'), 'utf8')
const PROD_INDEX_HTML = WEB_INDEX_HTML.replace(
  /<script type="module" src="\/src\/main\.tsx"><\/script>/,
  '',
).replace('</head>', '    <script type="module" crossorigin src="/assets/index-test.js"></script>\n  </head>')

describe('functions/_i18nLanding 7-language Zero-JS rewriter', () => {
  it.each([
    ['en', 'en', '/en', 'NoteCV', 'Write once. Tailor to any role.', '/og-cover-en.png'],
    ['zh-TW', 'zh-TW', '/zh-tw', '輕記履歷', '經歷記一次，履歷隨手出', '/og-cover.png'],
    ['ja', 'ja', '/ja', 'NoteCV', '経歴は一度だけ。応募ごとに最適な履歴書を。', '/og-cover-en.png'],
    ['ko', 'ko', '/ko', 'NoteCV', '경력은 한 번만. 지원마다 딱 맞는 이력서로.', '/og-cover-en.png'],
    ['de', 'de', '/de', 'NoteCV', 'Einmal erfassen. Für jede Stelle passend.', '/og-cover-en.png'],
    ['fr', 'fr', '/fr', 'NoteCV', 'Notez une fois. Adaptez à chaque poste.', '/og-cover-en.png'],
  ] as ReadonlyArray<readonly [LocalizedLandingLang, string, string, string, string, string]>)(
    'rewrites Vite prod index.html cleanly for %s',
    (lang, htmlLang, path, siteName, expectedH1, ogPath) => {
      const out = rewriteHtmlForLocale(PROD_INDEX_HTML, 'https://notecv.com', lang)

      expect(out).toContain(`<html lang="${htmlLang}">`)
      expect(out).toContain(`<link rel="canonical" href="https://notecv.com${path}" />`)
      expect(out).toContain(`<meta property="og:site_name" content="${siteName}" />`)
      expect(out).toContain(`<meta property="og:image" content="https://notecv.com${ogPath}" />`)
      expect(out).toContain(expectedH1)
      expect(out).not.toContain('经历记一次，简历随手出')

      const titleMatch = out.match(/<title>([^<]+)<\/title>/)
      expect(titleMatch).not.toBeNull()
      expect(titleMatch![1].length).toBeGreaterThanOrEqual(30)
      expect(titleMatch![1].length).toBeLessThanOrEqual(75)

      const descMatch = out.match(/<meta name="description" content="([^"]+)" \/>/)
      expect(descMatch).not.toBeNull()
      expect(descMatch![1].length).toBeGreaterThanOrEqual(60)
      expect(descMatch![1].length).toBeLessThanOrEqual(200)

      const ldMatch = out.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)
      expect(ldMatch).not.toBeNull()
      const parsed = JSON.parse(ldMatch![1])
      const types = (parsed['@graph'] as Array<{ '@type': string }>).map(n => n['@type']).sort()
      expect(types).toEqual(['FAQPage', 'Organization', 'WebApplication', 'WebSite'])
    },
  )

  it('keeps rewriteHtmlToEnglish working for dev index.html', () => {
    const out = rewriteHtmlToEnglish(WEB_INDEX_HTML, 'https://notecv.com')
    expect(out).toContain('<html lang="en">')
    expect(out).toContain('Write once. Tailor to any role.')
  })
})
