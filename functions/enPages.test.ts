import { describe, expect, it } from 'vitest'
import { SITE_METRICS } from '../shared/siteMetrics'
import { onRequestGet as getResumeIoAlt } from './en/alternatives/resume-io'
import { onRequestGet as getZetyAlt } from './en/alternatives/zety'
import { onRequestGet as getAtsTemplates } from './en/ats-resume-templates'
import { onRequestGet as getMasterCv } from './en/master-cv'
import { onRequestGet as getEnPrivacy } from './en/privacy'
import { onRequestGet as getEnTerms } from './en/terms'
import { onRequestGet as getZhPrivacy } from './privacy'
import { onRequestGet as getZhTerms } from './terms'

const ORIGIN = 'https://notecv.com'

function ctx(path: string) {
  return { request: new Request(`${ORIGIN}${path}`) } as Parameters<PagesFunction>[0]
}

describe('English SEO + GEO landing pages', () => {
  const cases: ReadonlyArray<{ path: string; handler: PagesFunction; expectedText: string }> = [
    { path: '/en/ats-resume-templates', handler: getAtsTemplates, expectedText: 'Free ATS-Friendly Resume Templates' },
    { path: '/en/master-cv', handler: getMasterCv, expectedText: 'Master CV Archive' },
    { path: '/en/alternatives/zety', handler: getZetyAlt, expectedText: 'NoteCV vs Zety' },
    { path: '/en/alternatives/resume-io', handler: getResumeIoAlt, expectedText: 'NoteCV vs Resume.io' },
  ]

  for (const c of cases) {
    it(`renders 100-score Zero-JS English SEO+GEO HTML for ${c.path}`, async () => {
      const res = await c.handler(ctx(c.path))
      expect(res.status).toBe(200)
      expect(res.headers.get('content-security-policy')).toContain("default-src 'self'")
      const html = await res.text()

      expect(html).toContain('<html lang="en">')
      expect(html).toContain(`<link rel="canonical" href="${ORIGIN}${c.path}">`)
      expect(html).toContain(`property="og:image" content="${ORIGIN}/og-cover-en.png"`)
      expect(html).toContain(c.expectedText)
      expect(html).toContain('<table')
      expect(html).not.toMatch(/\b200\s+(?:official\s+|pixel-calibrated\s+|ATS-[a-z]+\s+|free\s+)?templates\b/i)
      expect(html).not.toMatch(/\b39-tool\b/i)
      expect(html).toContain(String(SITE_METRICS.templateCount))

      const titleMatch = html.match(/<title>([^<]+)<\/title>/)
      expect(titleMatch).not.toBeNull()
      expect(titleMatch![1].length).toBeGreaterThanOrEqual(35)
      expect(titleMatch![1].length).toBeLessThanOrEqual(75)

      const descMatch = html.match(/<meta name="description" content="([^"]+)">/)
      expect(descMatch).not.toBeNull()
      expect(descMatch![1].length).toBeGreaterThanOrEqual(100)
      expect(descMatch![1].length).toBeLessThanOrEqual(195)

      const ldMatch = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)
      expect(ldMatch).not.toBeNull()
      const graph = JSON.parse(ldMatch![1])['@graph'] as Array<{ '@type': string }>
      const types = graph.map(g => g['@type'])
      expect(types).toContain('Organization')
      expect(types).toContain('WebApplication')
      expect(types).toContain('FAQPage')
      expect(types).toContain('BreadcrumbList')
    })
  }
})

describe('Bilingual legal pages (/privacy, /terms, /en/privacy, /en/terms)', () => {
  it.each([
    ['/privacy', getZhPrivacy, 'zh-CN', '轻记简历隐私政策'],
    ['/terms', getZhTerms, 'zh-CN', '轻记简历服务条款'],
    ['/en/privacy', getEnPrivacy, 'en', 'NoteCV Privacy Policy'],
    ['/en/terms', getEnTerms, 'en', 'NoteCV Terms of Service'],
  ] as const)('renders %s cleanly with canonical, hreflang, and CSP', async (path, handler, lang, h1) => {
    const res = await handler(ctx(path))
    expect(res.status).toBe(200)
    expect(res.headers.get('content-security-policy')).toContain("default-src 'self'")
    const html = await res.text()
    expect(html).toContain(`<html lang="${lang}">`)
    expect(html).toContain(`<link rel="canonical" href="${ORIGIN}${path}">`)
    expect(html).toContain(h1)
    expect(html).toContain('hreflang="zh-CN"')
    expect(html).toContain('hreflang="en"')
    expect(html).toContain('@notecv.com')
  })
})
