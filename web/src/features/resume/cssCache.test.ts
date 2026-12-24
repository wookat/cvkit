// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  getCachedSkinBundle,
  loadSkinBundle,
  preloadBaseCss,
  resetCssCacheForTest,
} from './cssCache'

describe('cssCache zero-FOUC stylesheet bundler', () => {
  const fetchMock = vi.fn<typeof fetch>()

  beforeEach(() => {
    resetCssCacheForTest()
    fetchMock.mockReset()
    vi.stubGlobal('fetch', fetchMock)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  function installOkResponses(map: Record<string, string>) {
    fetchMock.mockImplementation(async input => {
      const url = typeof input === 'string' ? input : input.toString()
      if (url in map) {
        return new Response(map[url], {
          status: 200,
          headers: { 'content-type': 'text/css; charset=utf-8' },
        })
      }
      return new Response('not found', { status: 404 })
    })
  }

  it('fetches base + skin CSS in parallel, strips @import, rewrites relative URLs, and caches synchronously', async () => {
    installOkResponses({
      '/common.css': '.markdown-transform-html { padding: 30px; }',
      '/css/style_22.css':
        "@import url('../../common.css');\n.markdown-transform-html h2 { color: #2198C4; background: url('bg.svg'); }",
      '/css/style_29.css': '@import url("../../common.css");\n.markdown-transform-html h2 { color: #7F178D; }',
    })

    expect(getCachedSkinBundle('/css/style_22.css')).toBeNull()

    const bundle22 = await loadSkinBundle('/css/style_22.css')
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(bundle22).not.toContain('@import')
    expect(bundle22).toContain("url('/css/bg.svg')")

    // Exact cascade order: common -> skin
    const iCommon = bundle22.indexOf('padding: 30px')
    const iSkin = bundle22.indexOf('#2198C4')
    expect(iCommon).toBeGreaterThanOrEqual(0)
    expect(iSkin).toBeGreaterThan(iCommon)

    // Synchronous cache hit on the same skin
    expect(getCachedSkinBundle('/css/style_22.css')).toBe(bundle22)
    await loadSkinBundle('/css/style_22.css')
    expect(fetchMock).toHaveBeenCalledTimes(2)

    // Switching to another skin reuses cached base CSS (only 1 new request!)
    const bundle29 = await loadSkinBundle('/css/style_29.css')
    expect(fetchMock).toHaveBeenCalledTimes(3)
    expect(bundle29).toContain('#7F178D')
    expect(bundle29).toContain('padding: 30px')
  })

  it('preloadBaseCss warms shared stylesheets and failed fetches are evicted for retry', async () => {
    let failSkin = true
    fetchMock.mockImplementation(async input => {
      const url = typeof input === 'string' ? input : input.toString()
      if (url === '/css/style_flaky.css' && failSkin) {
        return new Response('boom', { status: 503 })
      }
      return new Response(`/* ${url} */`, { status: 200 })
    })

    await preloadBaseCss()
    expect(fetchMock).toHaveBeenCalledTimes(1)

    await expect(loadSkinBundle('/css/style_flaky.css')).rejects.toThrow()
    expect(getCachedSkinBundle('/css/style_flaky.css')).toBeNull()

    failSkin = false
    const recovered = await loadSkinBundle('/css/style_flaky.css')
    expect(recovered).toContain('/css/style_flaky.css')
    expect(getCachedSkinBundle('/css/style_flaky.css')).toBe(recovered)
  })
})
