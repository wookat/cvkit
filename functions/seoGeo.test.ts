import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { htmlToAgentMarkdown, prefersMarkdown } from './_markdown'
import { isPrivateNoIndexPath, onRequest as middlewareOnRequest } from './_middleware'
import { onRequestGet as getCommunitySub } from './community/[[path]]'
import { onRequestGet as getDeGuide } from './de/lebenslauf-vorlagen'
import { onRequestGet as getDocsIndex } from './docs/index'
import { onRequestGet as getDocsSlug } from './docs/[slug]'
import { onRequestGet as getCanvaAlt } from './en/alternatives/canva'
import { onRequestGet as getFlowcvAlt } from './en/alternatives/flowcv'
import { onRequestGet as getFrGuide } from './fr/modele-cv-gratuit'
import { onRequestGet as getJaGuide } from './ja/rirekisho'
import { onRequestGet as getKoGuide } from './ko/resume-templates'
import { onRequestGet as getMaster } from './master'
import { onRequestGet as getSitemap } from './sitemap.xml'
import { onRequestGet as getTplPage } from './t/[id]'
import { onRequestGet as getTemplates } from './templates'

const ORIGIN = 'https://notecv.com'
const INDEX_HTML = readFileSync(resolve(process.cwd(), 'web/index.html'), 'utf8')

function mockAssets() {
  return {
    fetch: async (req: Request | URL) => {
      const u = typeof req === 'string' ? req : req instanceof URL ? req.pathname : new URL(req.url).pathname
      if (u.endsWith('/index.html')) return new Response(INDEX_HTML, { status: 200, headers: { 'content-type': 'text/html' } })
      const m = u.match(/\/seeds\/tpl\/([^/]+)\.json$/)
      if (m) {
        const p = resolve(process.cwd(), 'public', 'seeds', 'tpl', `${decodeURIComponent(m[1])}.json`)
        return new Response(readFileSync(p, 'utf8'), { status: 200, headers: { 'content-type': 'application/json' } })
      }
      return new Response('not found', { status: 404 })
    },
  }
}

function mockDb(posts: Array<{ _id: string; title: string; category?: string; author?: string; created_at?: number; updated_at?: number }> = []) {
  return {
    prepare: (sql: string) => ({
      bind: () => ({
        first: async () => (posts[0] ? { ...posts[0], content: '# 诊断\n这是完整内容' } : null),
        all: async () => ({ results: /FROM posts/i.test(sql) ? posts : [] }),
      }),
      all: async () => ({ results: /FROM posts/i.test(sql) ? posts : [] }),
    }),
  }
}

describe('P0 Edge HTML Snapshots for Interactive SPA Routes', () => {
  it('injects 265-template catalog & self canonical on /templates', async () => {
    const res = await getTemplates({
      request: new Request(`${ORIGIN}/templates`),
      env: { ASSETS: mockAssets() },
    } as any)
    expect(res.status).toBe(200)
    const html = await res.text()
    expect(html).toContain('<link rel="canonical" href="https://notecv.com/templates" />')
    expect(html).toContain('265 Free ATS-Friendly Resume Templates')
    expect(html).toContain('/t/fg_01_ivy_classic')
    expect(html).toContain('/t/fg_181_ja_shokumu_swe')
    expect(html).toContain('/t/fg_201_cn_sidebar_dark_tech')
    expect(html).toContain('/t/fg_237_fr_cv_moderne_tech')
    expect(html).toContain('/t/fg_241_cn_qiufeng_dark_swe')
    expect(html).toContain('/t/fg_258_de_diagonal_lebenslauf')
    expect(html).toContain('CollectionPage')
    expect(html).toContain('ItemList')
  })

  it('injects Master CV Archive semantic snapshot & HowTo/FAQ JSON-LD on /master', async () => {
    const res = await getMaster({
      request: new Request(`${ORIGIN}/master`),
      env: { ASSETS: mockAssets() },
    } as any)
    expect(res.status).toBe(200)
    const html = await res.text()
    expect(html).toContain('<link rel="canonical" href="https://notecv.com/master" />')
    expect(html).toContain('Master CV Archive')
    expect(html).toContain('HowTo')
    expect(html).toContain('FAQPage')
  })

  it('injects real docs chapters on /docs and full chapter body on /docs/mcp-setup without leaking home hreflang', async () => {
    const idxRes = await getDocsIndex({
      request: new Request(`${ORIGIN}/docs`),
      env: { ASSETS: mockAssets() },
    } as any)
    expect(idxRes.status).toBe(200)
    const idxHtml = await idxRes.text()
    expect(idxHtml).toContain('<link rel="canonical" href="https://notecv.com/docs" />')
    expect(idxHtml).toContain('/docs/mcp-setup')
    expect(idxHtml).not.toContain('hreflang="ja"')

    const chRes = await getDocsSlug({
      params: { slug: 'mcp-setup' },
      request: new Request(`${ORIGIN}/docs/mcp-setup`),
      env: { ASSETS: mockAssets() },
    } as any)
    expect(chRes.status).toBe(200)
    const chHtml = await chRes.text()
    expect(chHtml).toContain('<link rel="canonical" href="https://notecv.com/docs/mcp-setup" />')
    expect(chHtml).toContain('TechArticle')
    expect(chHtml).toContain('/api/mcp')
  })

  it('injects live posts on /community and canonicalizes /community/guides/:slug to /jianli/:slug', async () => {
    const res = await getCommunitySub({
      params: { path: [] },
      request: new Request(`${ORIGIN}/community`),
      env: { ASSETS: mockAssets(), DB: mockDb([{ _id: 'post_1', title: '后端校招简历复盘', category: '简历诊断', author: 'Lin', created_at: 1700000000000 }]) },
    } as any)
    expect(res.status).toBe(200)
    const html = await res.text()
    expect(html).toContain('<link rel="canonical" href="https://notecv.com/community" />')
    expect(html).toContain('后端校招简历复盘')
    expect(html).toContain('/p/post_1')

    const subRes = await getCommunitySub({
      params: { path: ['guides', 'qianduan'] },
      request: new Request(`${ORIGIN}/community/guides/qianduan`),
      env: { ASSETS: mockAssets(), DB: mockDb() },
    } as any)
    expect(subRes.status).toBe(200)
    const subHtml = await subRes.text()
    expect(subHtml).toContain('<link rel="canonical" href="https://notecv.com/jianli/qianduan" />')
  })
})

describe('P0 Native 6-Language /t/:id Template Detail SSR', () => {
  it.each([
    ['fg_01_ivy_classic', 'en', 'USD', 'Ivy League Classic IB', 'US Letter'],
    ['fg_26_cn_tech_senior', 'zh-CN', 'CNY', 'A4', '常见问题'],
    ['fg_181_ja_shokumu_swe', 'ja', 'JPY', 'よくある質問', 'テンプレート仕様'],
    ['fg_189_ko_backend_swe', 'ko', 'KRW', '자주 묻는 질문', '템플릿 사양'],
    ['fg_196_de_software_eng', 'de', 'EUR', 'Häufige Fragen', 'Vorlagen-Details'],
    ['fg_200_fr_ingenieur_data', 'fr', 'EUR', 'Questions fréquentes', 'Caractéristiques du modèle'],
  ] as const)('renders native %s (%s) template metadata, specs, related links, and JSON-LD', async (id, htmlLang, currency, expectedA, expectedB) => {
    const res = await getTplPage({
      params: { id },
      request: new Request(`${ORIGIN}/t/${id}`),
      env: { ASSETS: mockAssets() },
    } as any)
    expect(res.status).toBe(200)
    const html = await res.text()
    expect(html).toContain(`<html lang="${htmlLang}">`)
    expect(html).toContain(`<link rel="canonical" href="${ORIGIN}/t/${id}">`)
    expect(html).toContain(`"priceCurrency":"${currency}"`)
    expect(html).toContain(`"inLanguage":"${htmlLang}"`)
    expect(html).toContain(expectedA)
    expect(html).toContain(expectedB)
    expect(html).toContain('FAQPage')
  })
})

describe('P1 High-Intent Global Pages (Canva, FlowCV, JA, KO, DE, FR)', () => {
  it.each([
    ['/en/alternatives/canva', getCanvaAlt, 'en', 'NoteCV vs Canva'],
    ['/en/alternatives/flowcv', getFlowcvAlt, 'en', 'NoteCV vs FlowCV'],
    ['/ja/rirekisho', getJaGuide, 'ja', '履歴書・職務経歴書'],
    ['/ko/resume-templates', getKoGuide, 'ko', '이력서·경력기술서'],
    ['/de/lebenslauf-vorlagen', getDeGuide, 'de', 'Lebenslauf-Vorlagen'],
    ['/fr/modele-cv-gratuit', getFrGuide, 'fr', 'Modèles de CV'],
  ] as const)('renders %s with native lang, canonical, comparison table, and JSON-LD', async (path, handler, lang, text) => {
    const res = await handler({ request: new Request(`${ORIGIN}${path}`) } as any)
    expect(res.status).toBe(200)
    const html = await res.text()
    expect(html).toContain(`<html lang="${lang}">`)
    expect(html).toContain(`<link rel="canonical" href="${ORIGIN}${path}">`)
    expect(html).toContain(text)
    expect(html).toContain('<table')
    expect(html).toContain('FAQPage')
  })
})

describe('GEO Accept:text/markdown Negotiation, X-Robots-Tag & Sitemap hreflang', () => {
  it('detects markdown preference accurately without breaking normal browsers', () => {
    expect(prefersMarkdown(new Request(`${ORIGIN}/`, { headers: { Accept: 'text/html,application/xhtml+xml,*/*;q=0.8' } }))).toBe(false)
    expect(prefersMarkdown(new Request(`${ORIGIN}/`, { headers: { Accept: 'text/markdown' } }))).toBe(true)
    expect(prefersMarkdown(new Request(`${ORIGIN}/`, { headers: { Accept: 'text/markdown;q=0.9, text/html;q=0.5' } }))).toBe(true)
    expect(prefersMarkdown(new Request(`${ORIGIN}/`, { headers: { Accept: 'text/html;q=1, text/markdown;q=0.5' } }))).toBe(false)
  })

  it('converts semantic HTML to clean GFM Markdown with YAML frontmatter and absolute links', () => {
    const out = htmlToAgentMarkdown(INDEX_HTML, `${ORIGIN}/`)
    expect(out.canonical).toBe(`${ORIGIN}/`)
    expect(out.markdown).toContain('---\ntitle:')
    expect(out.markdown).toContain('# Write once. Tailor to any role.')
    expect(out.markdown).toContain('| Dimension | NoteCV (notecv.com) |')
    expect(out.markdown).toContain(`[Browse Templates](${ORIGIN}/templates)`)
    expect(out.approxTokens).toBeGreaterThan(50)
  })

  it('applies X-Robots-Tag noindex to private routes and serves Markdown when requested on public routes', async () => {
    expect(isPrivateNoIndexPath('/editor')).toBe(true)
    expect(isPrivateNoIndexPath('/account')).toBe(true)
    expect(isPrivateNoIndexPath('/live/abc')).toBe(true)
    expect(isPrivateNoIndexPath('/templates')).toBe(false)

    const privRes = await middlewareOnRequest({
      request: new Request(`${ORIGIN}/editor?tpl=fg_01_ivy_classic`),
      next: async () => new Response('<html><body>Editor</body></html>', { headers: { 'content-type': 'text/html' } }),
    } as any)
    expect(privRes.headers.get('x-robots-tag')).toBe('noindex, nofollow')

    const mdRes = await middlewareOnRequest({
      request: new Request(`${ORIGIN}/`, { headers: { Accept: 'text/markdown' } }),
      next: async () => new Response(INDEX_HTML, { headers: { 'content-type': 'text/html; charset=utf-8' } }),
    } as any)
    expect(mdRes.headers.get('content-type')).toContain('text/markdown')
    expect(mdRes.headers.get('vary')).toContain('Accept')
    expect(mdRes.headers.get('link')).toContain('rel="canonical"')
    expect(Number(mdRes.headers.get('x-markdown-tokens'))).toBeGreaterThan(50)
    expect(await mdRes.text()).toContain('# Write once. Tailor to any role.')
  })

  it('emits clean sitemap.xml with xhtml:link hreflang, P1 URLs, and zero duplicate /community/guides URLs', async () => {
    const res = await getSitemap({
      request: new Request(`${ORIGIN}/sitemap.xml`),
      env: { DB: mockDb([{ _id: 'p_1', title: 'T', updated_at: 1700000000000 }]) },
    } as any)
    expect(res.status).toBe(200)
    const xml = await res.text()
    expect(xml).toContain('xmlns:xhtml="http://www.w3.org/1999/xhtml"')
    expect(xml).toContain('<xhtml:link rel="alternate" hreflang="ja" href="https://notecv.com/ja" />')
    expect(xml).toContain('<loc>https://notecv.com/ja/rirekisho</loc>')
    expect(xml).toContain('<loc>https://notecv.com/ko/resume-templates</loc>')
    expect(xml).toContain('<loc>https://notecv.com/de/lebenslauf-vorlagen</loc>')
    expect(xml).toContain('<loc>https://notecv.com/fr/modele-cv-gratuit</loc>')
    expect(xml).toContain('<loc>https://notecv.com/en/alternatives/canva</loc>')
    expect(xml).toContain('<loc>https://notecv.com/en/alternatives/flowcv</loc>')
    expect(xml).not.toContain('/community/guides/')
    expect(xml).not.toContain('<loc>https://notecv.com/en</loc>')
  })
})
