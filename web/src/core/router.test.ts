import { describe, expect, it } from 'vitest'
import { buildRouteUrl, parseRoute } from './router'

describe('History SPA router', () => {
  it('maps clean SPA paths to canonical pages', () => {
    expect(parseRoute('/templates', '')).toMatchObject({ page: 'templates' })
    expect(parseRoute('/resumes', '')).toMatchObject({ page: 'resumes' })
    expect(parseRoute('/master', '')).toMatchObject({ page: 'master' })
    expect(parseRoute('/progress', '')).toMatchObject({ page: 'progress' })
    expect(parseRoute('/community', '')).toMatchObject({ page: 'community' })
    expect(parseRoute('/account', '')).toMatchObject({ page: 'account' })
    expect(parseRoute('/admin', '')).toMatchObject({ page: 'admin' })
    expect(parseRoute('/builder', '')).toMatchObject({ page: 'builder' })
  })

  it('keeps backward compatibility with legacy /?r= and /?tpl= links and /editor routes', () => {
    expect(parseRoute('/', '?r=local_abc')).toEqual({
      page: 'editor',
      resumeId: 'local_abc',
      templateId: '',
      exampleId: '',
    })
    expect(parseRoute('/', '?tpl=22&ex=tpl:22')).toEqual({
      page: 'editor',
      resumeId: undefined,
      templateId: '22',
      exampleId: 'tpl:22',
    })
    expect(parseRoute('/editor', '?r=r_cloud_1')).toEqual({
      page: 'editor',
      resumeId: 'r_cloud_1',
      templateId: '',
      exampleId: '',
    })
    expect(parseRoute('/editor', '')).toMatchObject({ page: 'templates' })
  })

  it('always routes / to the official product landing page', () => {
    expect(parseRoute('/', '').page).toBe('landing')
    expect(parseRoute('/unknown-path', '').page).toBe('landing')
  })

  it('builds canonical URLs for every page', () => {
    expect(buildRouteUrl({ page: 'landing' })).toBe('/')
    expect(buildRouteUrl({ page: 'templates' })).toBe('/templates')
    expect(buildRouteUrl({ page: 'progress' })).toBe('/progress')
    expect(buildRouteUrl({ page: 'editor', resumeId: 'r_1' })).toBe('/editor?r=r_1')
    expect(buildRouteUrl({ page: 'editor', templateId: '22' })).toBe('/editor?tpl=22')
    expect(buildRouteUrl({ page: 'live', resumeId: 'r_1', watchToken: 'lwt_abc' })).toBe('/live/r_1?t=lwt_abc')
  })

  it('parses /live/:id?t=... live watch routes and /editor?ctpl=... community templates', () => {
    expect(parseRoute('/live/r_live_1', '?t=lwt_tok123')).toEqual({
      page: 'live',
      resumeId: 'r_live_1',
      templateId: '',
      exampleId: '',
      watchToken: 'lwt_tok123',
    })
    expect(parseRoute('/editor', '?ctpl=ctpl_abc123')).toEqual({
      page: 'editor',
      resumeId: undefined,
      templateId: '',
      communityTemplateId: 'ctpl_abc123',
      exampleId: '',
    })
    expect(buildRouteUrl({ page: 'editor', communityTemplateId: 'ctpl_abc123' })).toBe('/editor?ctpl=ctpl_abc123')
  })
})
