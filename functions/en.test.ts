import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { rewriteHtmlForLocale, type LocalizedLandingLang } from './_i18nLanding'
import { onRequestGet as getEnRoot, rewriteHtmlToEnglish } from './en/index'

const WEB_INDEX_HTML = readFileSync(resolve(process.cwd(), 'web/index.html'), 'utf8')
const PROD_INDEX_HTML = WEB_INDEX_HTML.replace(
  /<script type="module" src="\/src\/main\.tsx"><\/script>/,
  '',
).replace('</head>', '    <script type="module" crossorigin src="/assets/index-test.js"></script>\n  </head>')

describe('functions/_i18nLanding 7-language Zero-JS rewriter (English root / + /zh)', () => {
  it('serves native English canonical Zero-JS HTML directly from web/index.html root /', () => {
    expect(WEB_INDEX_HTML).toContain('<html lang="en">')
    expect(WEB_INDEX_HTML).toContain('<link rel="canonical" href="https://notecv.com/" />')
    expect(WEB_INDEX_HTML).toContain('<link rel="alternate" hreflang="en" href="https://notecv.com/" />')
    expect(WEB_INDEX_HTML).toContain('<link rel="alternate" hreflang="zh-CN" href="https://notecv.com/zh" />')
    expect(WEB_INDEX_HTML).toContain('<link rel="alternate" hreflang="x-default" href="https://notecv.com/" />')
    expect(WEB_INDEX_HTML).toContain('Write once. Tailor to any role.')
  })

  it('301 redirects legacy /en permanently to canonical English root / for crawlers and 302 locks ?lang=en for human browsers', async () => {
    const botRes = await getEnRoot({
      request: new Request('https://notecv.com/en'),
    } as Parameters<PagesFunction>[0])
    expect(botRes.status).toBe(301)
    expect(botRes.headers.get('location')).toBe('https://notecv.com/')
    expect(botRes.headers.get('set-cookie')).toContain('cvkit_lang_hint=en')
    expect(botRes.headers.get('cache-control')).toContain('no-store')

    const humanRes = await getEnRoot({
      request: new Request('https://notecv.com/en', {
        headers: { 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36' },
      }),
    } as Parameters<PagesFunction>[0])
    expect(humanRes.status).toBe(302)
    expect(humanRes.headers.get('location')).toBe('https://notecv.com/?lang=en')
    expect(humanRes.headers.get('set-cookie')).toContain('cvkit_lang_hint=en')
    expect(humanRes.headers.get('cache-control')).toContain('no-store')
  })

  it.each([
    ['zh', 'zh-CN', '/zh', '轻记简历', '经历记一次，简历随手出', '/og-cover.png'],
    ['zh-TW', 'zh-TW', '/zh-tw', '輕記履歷', '經歷記一次，履歷隨手出', '/og-cover.png'],
    ['en', 'en', '/', 'NoteCV', 'Write once. Tailor to any role.', '/og-cover-en.png'],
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
      if (lang !== 'en') {
        expect(out).not.toContain('Write once. Tailor to any role.')
      }

      const titleMatch = out.match(/<title>([^<]+)<\/title>/)
      expect(titleMatch).not.toBeNull()
      expect(titleMatch![1].length).toBeGreaterThanOrEqual(24)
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
