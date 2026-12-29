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
    expect(parseRoute('/login', '?returnTo=/master')).toMatchObject({
      page: 'login',
      authMode: 'login',
      returnTo: '/master',
    })
    expect(parseRoute('/register', '')).toMatchObject({ page: 'login', authMode: 'register' })
    const evilLogin = parseRoute('/login', '?returnTo=https://evil.example')
    expect(evilLogin.page).toBe('login')
    expect(evilLogin.returnTo).toBeUndefined()
    expect(buildRouteUrl({ page: 'login', returnTo: '/master', authMode: 'register' })).toBe(
      '/login?mode=register&returnTo=%2Fmaster',
    )
  })

  it('keeps backward compatibility with legacy /?r= and /?tpl= links and /editor routes', () => {
    expect(parseRoute('/', '?r=local_abc')).toEqual({
      page: 'editor',
      resumeId: 'local_abc',
      templateId: '',
      exampleId: '',
    })
    expect(parseRoute('/', '?tpl=fg_26_cn_tech_senior&ex=tpl:fg_26_cn_tech_senior')).toEqual({
      page: 'editor',
      resumeId: undefined,
      templateId: 'fg_26_cn_tech_senior',
      exampleId: 'tpl:fg_26_cn_tech_senior',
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
    expect(buildRouteUrl({ page: 'editor', templateId: 'fg_26_cn_tech_senior' })).toBe('/editor?tpl=fg_26_cn_tech_senior')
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

  it('parses and builds /master deep-link query parameters (tab, m, capture, jd, ai)', () => {
    expect(parseRoute('/master', '?tab=preview&m=m_1&capture=1&jd=1&ai=1')).toEqual({
      page: 'master',
      templateId: '',
      exampleId: '',
      masterTab: 'preview',
      masterId: 'm_1',
      openCapture: true,
      openJd: true,
      openAi: true,
    })
    expect(parseRoute('/master', '?tab=history')).toMatchObject({
      page: 'master',
      masterTab: 'history',
    })
    expect(
      buildRouteUrl({
        page: 'master',
        masterTab: 'preview',
        masterId: 'm_1',
        openCapture: true,
        openJd: true,
        openAi: true,
      }),
    ).toBe('/master?tab=preview&m=m_1&capture=1&jd=1&ai=1')
    expect(buildRouteUrl({ page: 'master' })).toBe('/master')
  })

  it('parses and builds /community/*, /review/:snapshotId & /tools/* deep-link routes', () => {
    expect(parseRoute('/community', '')).toMatchObject({
      page: 'community',
      communityTab: 'hub',
      communityId: undefined,
    })
    expect(parseRoute('/community/clinic', '')).toMatchObject({
      page: 'community',
      communityTab: 'clinic',
      communityId: undefined,
    })
    expect(parseRoute('/review/snap_demo_cn_swe', '')).toMatchObject({
      page: 'review',
      snapshotId: 'snap_demo_cn_swe',
    })
    expect(parseRoute('/tools/ats-resume-checker', '')).toMatchObject({
      page: 'tools',
      toolSlug: 'ats-resume-checker',
    })
    expect(parseRoute('/community/guides/qianduan', '')).toMatchObject({
      page: 'community',
      communityTab: 'guides',
      communityId: 'qianduan',
    })
    expect(parseRoute('/community/posts', '')).toMatchObject({
      page: 'community',
      communityTab: 'posts',
      communityId: undefined,
    })
    expect(parseRoute('/community/posts/post_123', '')).toMatchObject({
      page: 'community',
      communityTab: 'posts',
      communityId: 'post_123',
    })
    expect(parseRoute('/community/mianjing/mj_456', '')).toMatchObject({
      page: 'community',
      communityTab: 'mianjing',
      communityId: 'mj_456',
    })
    expect(parseRoute('/community/showcase', '')).toMatchObject({
      page: 'community',
      communityTab: 'showcase',
      communityId: undefined,
    })

    expect(buildRouteUrl({ page: 'community' })).toBe('/community')
    expect(buildRouteUrl({ page: 'community', communityTab: 'hub' })).toBe('/community')
    expect(buildRouteUrl({ page: 'community', communityTab: 'guides' })).toBe('/community/guides')
    expect(buildRouteUrl({ page: 'community', communityTab: 'clinic' })).toBe('/community/clinic')
    expect(buildRouteUrl({ page: 'review', snapshotId: 'snap_1' })).toBe('/review/snap_1')
    expect(buildRouteUrl({ page: 'tools', toolSlug: 'action-verbs' })).toBe('/tools/action-verbs')
    expect(buildRouteUrl({ page: 'community', communityTab: 'guides', communityId: 'qianduan' })).toBe(
      '/community/guides/qianduan',
    )
    expect(buildRouteUrl({ page: 'community', communityTab: 'posts', communityId: 'p_1' })).toBe('/community/posts/p_1')
    expect(buildRouteUrl({ page: 'community', communityTab: 'mianjing' })).toBe('/community/mianjing')
    expect(buildRouteUrl({ page: 'community', communityTab: 'mianjing', communityId: 'm_1' })).toBe(
      '/community/mianjing/m_1',
    )
    expect(buildRouteUrl({ page: 'community', communityTab: 'showcase' })).toBe('/community/showcase')
  })
})
