import { describe, expect, it } from 'vitest'
import { buildLegacyRedirectResponse } from './_middleware'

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
