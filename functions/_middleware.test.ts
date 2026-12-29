import { describe, expect, it } from 'vitest'
import {
  buildLegacyRedirectResponse,
  injectGeoCountryMeta,
  onRequest,
  readRequestCountry,
  shouldInjectGeoMeta,
} from './_middleware'

function mockCtx(request: Request, nextRes: Response) {
  return {
    request,
    next: async () => nextRes,
  } as unknown as Parameters<typeof onRequest>[0]
}

describe('functions/_middleware legacy domain redirect', () => {
  it('redirects GET requests on codecv.zalize.com to https://notecv.com with 301 preserving path and query', () => {
    const res = buildLegacyRedirectResponse(new Request('https://codecv.zalize.com/templates?lang=en&q=ats'))
    expect(res).not.toBeNull()
    expect(res!.status).toBe(301)
    expect(res!.headers.get('location')).toBe('https://notecv.com/templates?lang=en&q=ats')
  })

  it('redirects HEAD requests on www.codecv.zalize.com with 301', () => {
    const res = buildLegacyRedirectResponse(new Request('https://www.codecv.zalize.com/master', { method: 'HEAD' }))
    expect(res).not.toBeNull()
    expect(res!.status).toBe(301)
    expect(res!.headers.get('location')).toBe('https://notecv.com/master')
  })

  it('redirects POST API requests on codecv.zalize.com with 308 to preserve method and body', () => {
    const res = buildLegacyRedirectResponse(
      new Request('https://codecv.zalize.com/api/mcp', {
        method: 'POST',
        body: JSON.stringify({ jsonrpc: '2.0', method: 'tools/list', id: 1 }),
      }),
    )
    expect(res).not.toBeNull()
    expect(res!.status).toBe(308)
    expect(res!.headers.get('location')).toBe('https://notecv.com/api/mcp')
  })

  it('passes through notecv.com, pages.dev previews, and localhost untouched', () => {
    expect(buildLegacyRedirectResponse(new Request('https://notecv.com/'))).toBeNull()
    expect(buildLegacyRedirectResponse(new Request('https://notecv.com/en'))).toBeNull()
    expect(buildLegacyRedirectResponse(new Request('https://abc123.cvkit-zu6.pages.dev/'))).toBeNull()
    expect(buildLegacyRedirectResponse(new Request('http://localhost:8788/templates'))).toBeNull()
  })
})

describe('functions/_middleware edge geo-country meta & cache safety', () => {
  it('injects cvkit-country meta with Vary: Accept, CF-IPCountry and edge-cacheable Cache-Control on public SPA routes', async () => {
    expect(shouldInjectGeoMeta('/')).toBe(true)
    expect(shouldInjectGeoMeta('/templates')).toBe(true)
    expect(shouldInjectGeoMeta('/editor')).toBe(true)
    expect(shouldInjectGeoMeta('/t/fg_01_ivy_classic')).toBe(false)
    expect(shouldInjectGeoMeta('/jianli/qianduan')).toBe(false)
    expect(shouldInjectGeoMeta('/en/ats-resume-templates')).toBe(false)
    expect(shouldInjectGeoMeta('/de/lebenslauf-vorlagen')).toBe(false)

    const req = new Request('https://notecv.com/', {
      headers: { 'cf-ipcountry': 'CN' },
    })
    expect(readRequestCountry(req)).toBe('CN')
    expect(injectGeoCountryMeta('<html><head><title>x</title></head></html>', 'CN')).toContain(
      '<meta name="cvkit-country" content="CN" />',
    )

    const spaRes = await onRequest(
      mockCtx(
        req,
        new Response('<!doctype html><html><head><title>NoteCV</title></head><body>ok</body></html>', {
          headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=3600' },
        }),
      ),
    )
    expect(spaRes.status).toBe(200)
    expect(spaRes.headers.get('cache-control')).toBe('public, max-age=300, s-maxage=600')
    expect(spaRes.headers.get('vary')).toContain('Accept')
    expect(spaRes.headers.get('vary')).toContain('CF-IPCountry')
    expect(await spaRes.text()).toContain('<meta name="cvkit-country" content="CN" />')
  })

  it('keeps static SSR pages CDN-cacheable without injecting per-user geo meta', async () => {
    const req = new Request('https://notecv.com/t/fg_01_ivy_classic', {
      headers: { 'cf-ipcountry': 'CN' },
    })
    const ssrRes = await onRequest(
      mockCtx(
        req,
        new Response('<!doctype html><html><head><title>Ivy</title></head><body>ok</body></html>', {
          headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=600, s-maxage=3600' },
        }),
      ),
    )
    expect(ssrRes.headers.get('cache-control')).toBe('public, max-age=600, s-maxage=3600')
    expect(await ssrRes.text()).not.toContain('cvkit-country')
  })

  it('injects both noindex and private cache-control on private workspace routes (with or without CF-IPCountry)', async () => {
    const req = new Request('https://notecv.com/editor?tpl=fg_01_ivy_classic', {
      headers: { 'cf-ipcountry': 'JP' },
    })
    const res = await onRequest(
      mockCtx(
        req,
        new Response('<!doctype html><html><head><title>Editor</title></head><body>ok</body></html>', {
          headers: { 'content-type': 'text/html; charset=utf-8' },
        }),
      ),
    )
    expect(res.headers.get('x-robots-tag')).toBe('noindex, nofollow')
    expect(res.headers.get('cache-control')).toBe('private, no-cache, must-revalidate')
    expect(await res.text()).toContain('<meta name="cvkit-country" content="JP" />')

    const noGeoRes = await onRequest(
      mockCtx(
        new Request('https://notecv.com/account'),
        new Response('<!doctype html><html><head><title>Account</title></head><body>ok</body></html>', {
          headers: { 'content-type': 'text/html; charset=utf-8' },
        }),
      ),
    )
    expect(noGeoRes.headers.get('x-robots-tag')).toBe('noindex, nofollow')
    expect(noGeoRes.headers.get('cache-control')).toBe('private, no-cache, must-revalidate')
  })

  it('preserves Accept: text/markdown AI content negotiation even when CF-IPCountry is set', async () => {
    const req = new Request('https://notecv.com/', {
      headers: { 'cf-ipcountry': 'CN', accept: 'text/markdown' },
    })
    const res = await onRequest(
      mockCtx(
        req,
        new Response('<!doctype html><html><head><title>NoteCV</title></head><body><main><h1>Write once</h1></main></body></html>', {
          headers: { 'content-type': 'text/html; charset=utf-8' },
        }),
      ),
    )
    expect(res.headers.get('content-type')).toContain('text/markdown')
    const md = await res.text()
    expect(md).toContain('# Write once')
    expect(md).not.toContain('cvkit-country')
  })
})
