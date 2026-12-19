// 轻量零依赖 History API 路由器：支持语义化路径、浏览器前进后退与旧版 /?r= /?tpl= 向下兼容
import { useEffect, useState } from 'react'

export type PageKey =
  | 'landing'
  | 'templates'
  | 'editor'
  | 'resumes'
  | 'master'
  | 'progress'
  | 'community'
  | 'account'
  | 'admin'
  | 'builder'

export interface AppRoute {
  page: PageKey
  templateId: string
  resumeId?: string
  exampleId: string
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

export function parseRoute(
  pathname: string,
  search: string,
  opts?: { hasEntered?: boolean },
): AppRoute {
  const qs = new URLSearchParams(search)
  const r = qs.get('r') || undefined
  const tpl = qs.get('tpl') || ''
  const ex = qs.get('ex') || ''
  const cleanPath = pathname.replace(/\/+$/, '') || '/'

  // 兼容旧链接 /?r=... /?tpl=... 以及规范路径 /editor?r=... /editor?tpl=...
  if (r || tpl) {
    return {
      page: 'editor',
      resumeId: r,
      templateId: tpl,
      exampleId: ex,
    }
  }

  if (cleanPath === '/editor') {
    return { page: 'templates', templateId: '', exampleId: '' }
  }

  const staticPage = STATIC_PATHS[cleanPath]
  if (staticPage) {
    return { page: staticPage, templateId: '', exampleId: '' }
  }

  return {
    page: opts?.hasEntered ? 'templates' : 'landing',
    templateId: '',
    exampleId: '',
  }
}

export function buildRouteUrl(route: Partial<AppRoute> & { page: PageKey }): string {
  if (route.page === 'landing') return '/'
  if (route.page === 'editor') {
    const qs = new URLSearchParams()
    if (route.resumeId) qs.set('r', route.resumeId)
    else if (route.templateId) qs.set('tpl', route.templateId)
    if (route.exampleId) qs.set('ex', route.exampleId)
    const str = qs.toString()
    return str ? `/editor?${str}` : '/templates'
  }
  return `/${route.page}`
}

export function navigate(
  route: Partial<AppRoute> & { page: PageKey },
  opts?: { replace?: boolean },
): void {
  const url = buildRouteUrl(route)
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

export function useAppRoute(hasEntered: boolean): AppRoute {
  const read = () =>
    parseRoute(
      typeof location !== 'undefined' ? location.pathname : '/',
      typeof location !== 'undefined' ? location.search : '',
      { hasEntered },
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasEntered])

  return route
}
