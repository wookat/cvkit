// NoteCV / 轻记简历 第一方同域无头认证上下文（走 /api/auth/* HttpOnly Cookie，全程不暴露第三方域名）
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import type { MeProfile } from '../../../shared/types'
import type { RedeemCodeResponse } from '../../../shared/zalize-auth'
import { api, ApiError, refreshFirstPartySession } from './api/client'
import { shouldDowngradeToGuest, type AuthStatus } from './authState'
import { navigate } from './router'
import { zalizeAuth } from './zalize'

export type MeInfo = MeProfile

export interface AuthContextValue {
  status: 'loading' | 'guest' | 'authenticated'
  isAuthed: boolean
  me: MeInfo | null
  login: (returnUrl?: string, mode?: 'login' | 'register') => void
  logout: () => Promise<void>
  refreshMe: (opts?: { forceToken?: boolean }) => Promise<void>
  redeemCode: (code: string) => Promise<RedeemCodeResponse>
}

const AuthCtx = createContext<AuthContextValue | null>(null)

function toSafeReturnPath(raw?: string): string {
  if (typeof window === 'undefined') return '/templates'
  const candidate = raw || `${window.location.pathname}${window.location.search}${window.location.hash}`
  try {
    const u = new URL(candidate, window.location.origin)
    if (u.origin !== window.location.origin) return '/templates'
    if (u.pathname === '/login' || u.pathname === '/register' || u.pathname === '/signin') return '/templates'
    return `${u.pathname}${u.search}${u.hash}` || '/templates'
  } catch {
    return '/templates'
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>('loading')
  const statusRef = useRef<AuthStatus>('loading')
  const [me, setMe] = useState<MeInfo | null>(null)

  const setAuthStatus = useCallback((next: AuthStatus) => {
    statusRef.current = next
    setStatus(next)
  }, [])

  const refreshMe = useCallback(
    async (opts?: { forceToken?: boolean }) => {
      try {
        if (opts?.forceToken) {
          await refreshFirstPartySession()
        }
        const bffRes = await fetch('/api/auth/me', { credentials: 'same-origin' }).catch(() => null)
        const bffJson = bffRes?.ok
          ? ((await bffRes.json().catch(() => null)) as { authenticated?: boolean } | null)
          : null

        let hasSession = Boolean(bffJson?.authenticated)
        // 向下兼容历史 *.zalize.com 子域跨站 Cookie 会话
        if (!hasSession && typeof window !== 'undefined' && window.location.hostname.endsWith('.zalize.com')) {
          const legacyTok = await zalizeAuth.getToken({ forceRefresh: opts?.forceToken }).catch(() => null)
          hasSession = Boolean(legacyTok)
        }

        if (!hasSession) {
          setMe(null)
          setAuthStatus('guest')
          return
        }

        const info = (await api.me(Boolean(opts?.forceToken))) as MeInfo
        setMe(info)
        setAuthStatus('authenticated')
      } catch (err: unknown) {
        const st =
          typeof err === 'object' && err !== null && 'status' in err
            ? Number((err as { status?: unknown }).status)
            : undefined
        if (shouldDowngradeToGuest(statusRef.current, st)) {
          setMe(null)
          setAuthStatus('guest')
        }
      }
    },
    [setAuthStatus],
  )

  useEffect(() => {
    let active = true
    ;(async () => {
      if (active) await refreshMe()
    })()
    return () => {
      active = false
    }
  }, [refreshMe])

  const login = useCallback((returnUrl?: string, mode: 'login' | 'register' = 'login') => {
    const returnTo = toSafeReturnPath(returnUrl)
    navigate({ page: 'login', returnTo, authMode: mode })
  }, [])

  const logout = useCallback(async () => {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' }).catch(() => {})
    if (typeof window !== 'undefined' && window.location.hostname.endsWith('.zalize.com')) {
      await zalizeAuth.signOut().catch(() => {})
    }
    setMe(null)
    setAuthStatus('guest')
  }, [setAuthStatus])

  const redeemCode = useCallback(
    async (code: string): Promise<RedeemCodeResponse> => {
      const res = await fetch('/api/auth/redeem', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code }),
      })
      const body = (await res.json().catch(() => ({}))) as Partial<RedeemCodeResponse> & {
        detail?: string
        message?: string
        error?: string
        code?: string
      }
      if (!res.ok) {
        throw new ApiError(body.detail || body.message || body.error || '兑换失败', res.status, body.code || 'redeem_failed')
      }
      await refreshMe({ forceToken: true })
      return body as RedeemCodeResponse
    },
    [refreshMe],
  )

  return (
    <AuthCtx.Provider value={{ status, isAuthed: status === 'authenticated', me, login, logout, refreshMe, redeemCode }}>
      {children}
    </AuthCtx.Provider>
  )
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthCtx)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}

export { zalizeAuth }
