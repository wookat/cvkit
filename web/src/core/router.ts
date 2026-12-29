// 轻量零依赖 History API 路由器：支持语义化路径、浏览器前进后退与旧版 /?r= /?tpl= 向下兼容
import { useEffect, useState } from 'react'

export type PageKey =
  | 'landing'
  | 'login'
  | 'templates'
  | 'editor'
  | 'live'
  | 'review'
  | 'tools'
  | 'resumes'
  | 'master'
  | 'progress'
  | 'community'
  | 'account'
  | 'admin'
  | 'builder'
  | 'docs'

export type MasterViewTab = 'blocks' | 'profile' | 'preview' | 'history'
export type CommunityTab = 'clinic' | 'hub' | 'guides' | 'posts' | 'mianjing' | 'showcase'
export type AuthPageMode = 'login' | 'register' | 'reset'

export interface AppRoute {
  page: PageKey
  landingPath?: string
  templateId: string
  communityTemplateId?: string
  resumeId?: string
  snapshotId?: string
  toolSlug?: string
  exampleId: string
  watchToken?: string
  docSlug?: string
  communityTab?: CommunityTab
  communityId?: string
  openAi?: boolean
  masterTab?: MasterViewTab
  masterId?: string
  openCapture?: boolean
  openJd?: boolean
  prefill?: string
  returnTo?: string
  authMode?: AuthPageMode
  authError?: string
}

const ROUTE_EVENT = 'cvkit:route'

const STATIC_PATHS: Readonly<Record<string, PageKey>> = {
  '/templates': 'templates',
  '/resumes': 'resumes',
  '/master': 'master',
  '/progress': 'progress',
  '/community': 'community',
  '/account': 'account',
  '/admin': 'admin',
  '/builder': 'builder',
}

function safeDecodeSegment(raw: string): string {
  try {
    return decodeURIComponent(raw)
  } catch {
    return raw
  }
}

export function parseRoute(pathname: string, search: string): AppRoute {
  const qs = new URLSearchParams(search)
  const r = qs.get('r') || undefined
  const tpl = qs.get('tpl') || ''
  const ctpl = qs.get('ctpl') || undefined
  const ex = qs.get('ex') || ''
  const cleanPath = pathname.replace(/\/+$/, '') || '/'

  // 白标独立登录 / 注册页：/login, /signin, /register
  if (cleanPath === '/login' || cleanPath === '/signin' || cleanPath === '/register') {
    const rawMode = qs.get('mode')
    const authMode: AuthPageMode =
      cleanPath === '/register' || rawMode === 'register'
        ? 'register'
        : rawMode === 'reset'
          ? 'reset'
          : 'login'
    const rawRet = qs.get('returnTo') || qs.get('redirect') || ''
    const safeRet = rawRet.startsWith('/') && !rawRet.startsWith('//') ? rawRet : undefined
    return {
      page: 'login',
      templateId: '',
      exampleId: '',
      authMode,
      ...(safeRet ? { returnTo: safeRet } : {}),
      ...(qs.get('error') ? { authError: qs.get('error') || undefined } : {}),
    }
  }

  // 官方内置帮助文档路由：/docs 与 /docs/:slug
  if (cleanPath === '/docs') {
    return { page: 'docs', templateId: '', exampleId: '', docSlug: 'quick-start' }
  }
  const docsMatch = cleanPath.match(/^\/docs\/([^/]+)$/)
  if (docsMatch) {
    return {
      page: 'docs',
      templateId: '',
      exampleId: '',
      docSlug: safeDecodeSegment(docsMatch[1]),
    }
  }

  // 社区与简历诊所深链：/community, /community/clinic|hub|guides|posts|mianjing|showcase(/:id)
  if (cleanPath === '/community') {
    return { page: 'community', templateId: '', exampleId: '', communityTab: 'hub', communityId: undefined }
  }
  const communityMatch = cleanPath.match(/^\/community\/(clinic|hub|guides|posts|mianjing|showcase)(?:\/([^/]+))?$/)
  if (communityMatch) {
    return {
      page: 'community',
      templateId: '',
      exampleId: '',
      communityTab: communityMatch[1] as CommunityTab,
      communityId: communityMatch[2] ? safeDecodeSegment(communityMatch[2]) : undefined,
    }
  }

  // 私人/公开脱敏画布红笔诊所路由：/review/:snapshotId
  const reviewMatch = cleanPath.match(/^\/review\/([^/]+)$/)
  if (reviewMatch) {
    return {
      page: 'review',
      snapshotId: safeDecodeSegment(reviewMatch[1]),
      templateId: '',
      exampleId: '',
    }
  }

  // 免费零 API 求职微工具矩阵：/tools, /tools/:slug, /zh/tools(/:slug)
  if (cleanPath === '/tools' || cleanPath === '/zh/tools') {
    return { page: 'tools', toolSlug: 'hub', templateId: '', exampleId: '' }
  }
  const toolsMatch = cleanPath.match(/^\/(?:zh\/)?tools\/([^/]+)$/)
  if (toolsMatch) {
    return {
      page: 'tools',
      toolSlug: safeDecodeSegment(toolsMatch[1]),
      templateId: '',
      exampleId: '',
    }
  }

  // 免登录实时观摩 Agent 编辑路由：/live/:id?t=<watchToken>
  const liveMatch = cleanPath.match(/^\/live\/([^/]+)$/)
  if (liveMatch) {
    return {
      page: 'live',
      resumeId: safeDecodeSegment(liveMatch[1]),
      templateId: '',
      exampleId: '',
      watchToken: qs.get('t') || undefined,
    }
  }

  // 兼容旧链接 /?r=... /?tpl=... 以及规范路径 /editor?r=... /editor?tpl=... /editor?ctpl=...
  if (r || tpl || ctpl) {
    return {
      page: 'editor',
      resumeId: r,
      templateId: tpl,
      ...(ctpl ? { communityTemplateId: ctpl } : {}),
      exampleId: ex,
      ...(qs.get('ai') === '1' ? { openAi: true } : {}),
    }
  }

  if (cleanPath === '/editor') {
    return { page: 'templates', templateId: '', exampleId: '' }
  }

  const staticPage = STATIC_PATHS[cleanPath]
  if (staticPage) {
    if (staticPage === 'master') {
      const rawTab = qs.get('tab')
      const masterTab: MasterViewTab | undefined =
        rawTab === 'blocks' || rawTab === 'profile' || rawTab === 'preview' || rawTab === 'history'
          ? rawTab
          : undefined
      const masterId = qs.get('m') || undefined
      return {
        page: 'master',
        templateId: '',
        exampleId: '',
        ...(masterTab ? { masterTab } : {}),
        ...(masterId ? { masterId } : {}),
        ...(qs.get('capture') === '1' ? { openCapture: true } : {}),
        ...(qs.get('jd') === '1' ? { openJd: true } : {}),
        ...(qs.get('ai') === '1' ? { openAi: true } : {}),
        ...(qs.get('prefill') ? { prefill: qs.get('prefill') || undefined } : {}),
      }
    }
    return { page: staticPage, templateId: '', exampleId: '' }
  }

  // 多语种显式官网落地页路由（/en, /zh, /zh-tw, /ja, /ko, /de, /fr）
  if (
    cleanPath === '/en' ||
    cleanPath === '/zh' ||
    cleanPath === '/zh-tw' ||
    cleanPath === '/ja' ||
    cleanPath === '/ko' ||
    cleanPath === '/de' ||
    cleanPath === '/fr'
  ) {
    return { page: 'landing', templateId: '', exampleId: '' }
  }

  // 根路径 `/` 始终展示正式产品官网落地页，工作台与模板社区使用显式路径 `/templates`、`/resumes`
  return {
    page: 'landing',
    templateId: '',
    exampleId: '',
  }
}

const VALID_LANDING_PATHS = new Set(['/', '/zh', '/zh-tw', '/ja', '/ko', '/de', '/fr', '/en'])

export function buildRouteUrl(route: Partial<AppRoute> & { page: PageKey }): string {
  if (route.page === 'landing') {
    return route.landingPath && VALID_LANDING_PATHS.has(route.landingPath) ? route.landingPath : '/'
  }
  if (route.page === 'login') {
    const qs = new URLSearchParams()
    if (route.authMode && route.authMode !== 'login') qs.set('mode', route.authMode)
    if (route.returnTo?.startsWith('/') && !route.returnTo.startsWith('//')) {
      qs.set('returnTo', route.returnTo)
    }
    const str = qs.toString()
    return str ? `/login?${str}` : '/login'
  }
  if (route.page === 'docs') {
    return route.docSlug && route.docSlug !== 'quick-start'
      ? `/docs/${encodeURIComponent(route.docSlug)}`
      : '/docs'
  }
  if (route.page === 'community') {
    const tab = route.communityTab ?? 'hub'
    if (route.communityId) {
      return `/community/${tab}/${encodeURIComponent(route.communityId)}`
    }
    return tab === 'hub' ? '/community' : `/community/${tab}`
  }
  if (route.page === 'review' && route.snapshotId) {
    return `/review/${encodeURIComponent(route.snapshotId)}`
  }
  if (route.page === 'tools') {
    return route.toolSlug && route.toolSlug !== 'hub'
      ? `/tools/${encodeURIComponent(route.toolSlug)}`
      : '/tools'
  }
  if (route.page === 'live' && route.resumeId) {
    const base = `/live/${encodeURIComponent(route.resumeId)}`
    return route.watchToken ? `${base}?t=${encodeURIComponent(route.watchToken)}` : base
  }
  if (route.page === 'editor') {
    const qs = new URLSearchParams()
    if (route.resumeId) qs.set('r', route.resumeId)
    else if (route.communityTemplateId) qs.set('ctpl', route.communityTemplateId)
    else if (route.templateId) qs.set('tpl', route.templateId)
    if (route.exampleId) qs.set('ex', route.exampleId)
    if (route.openAi) qs.set('ai', '1')
    const str = qs.toString()
    return str ? `/editor?${str}` : '/templates'
  }
  if (route.page === 'master') {
    const qs = new URLSearchParams()
    if (route.masterTab && route.masterTab !== 'blocks') qs.set('tab', route.masterTab)
    if (route.masterId) qs.set('m', route.masterId)
    if (route.openCapture) qs.set('capture', '1')
    if (route.openJd) qs.set('jd', '1')
    if (route.openAi) qs.set('ai', '1')
    if (route.prefill) qs.set('prefill', route.prefill.slice(0, 600))
    const str = qs.toString()
    return str ? `/master?${str}` : '/master'
  }
  return `/${route.page}`
}

export function navigate(
  route: Partial<AppRoute> & { page: PageKey },
  opts?: { replace?: boolean; hash?: string },
): void {
  const baseUrl = buildRouteUrl(route)
  const hashSuffix = opts?.hash ? `#${opts.hash.replace(/^#/, '')}` : ''
  const url = `${baseUrl}${hashSuffix}`
  try {
    if (opts?.replace) history.replaceState({}, '', url)
    else history.pushState({}, '', url)
  } catch {
    // non-browser / sandboxed history
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(ROUTE_EVENT))
  }
}

export function useAppRoute(): AppRoute {
  const read = () =>
    parseRoute(
      typeof location !== 'undefined' ? location.pathname : '/',
      typeof location !== 'undefined' ? location.search : '',
    )

  const [route, setRoute] = useState<AppRoute>(read)

  useEffect(() => {
    setRoute(read())
    const onChange = () => setRoute(read())
    window.addEventListener('popstate', onChange)
    window.addEventListener(ROUTE_EVENT, onChange)
    return () => {
      window.removeEventListener('popstate', onChange)
      window.removeEventListener(ROUTE_EVENT, onChange)
    }
  }, [])

  return route
}
