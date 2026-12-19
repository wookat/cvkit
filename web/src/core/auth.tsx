// Z Account React 认证上下文：启动静默检测 Cookie SSO（不阻塞首屏、不强跳）
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import type { RedeemCodeResponse } from '../../../shared/zalize-auth'
import { api } from './api/client'
import { shouldDowngradeToGuest, type AuthStatus } from './authState'
import { zalizeAuth } from './zalize'

export interface MeInfo {
  userId: string
  email: string
  name: string
  tier: 'free' | 'pro' | 'max'
  isPro: boolean
  plan: string | null
  expiresAt: string | null
  isLifetime: boolean
  resumeCount: number
  cvQuota: number
  aiCredits: number
  checkedToday: boolean
  streak: number
  canReadAdmin: boolean
  canWriteAdmin: boolean
}

export interface AuthContextValue {
  status: 'loading' | 'guest' | 'authenticated'
  isAuthed: boolean
  me: MeInfo | null
  login: (returnUrl?: string) => void
  logout: () => Promise<void>
  refreshMe: (opts?: { forceToken?: boolean }) => Promise<void>
  redeemCode: (code: string) => Promise<RedeemCodeResponse>
}

const AuthCtx = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>('loading')
  const statusRef = useRef<AuthStatus>('loading')
  const [me, setMe] = useState<MeInfo | null>(null)

  const setAuthStatus = useCallback((next: AuthStatus) => {
    statusRef.current = next
    setStatus(next)
  }, [])

  const refreshMe = useCallback(async (opts?: { forceToken?: boolean }) => {
    try {
      const tok = await zalizeAuth.getToken({ forceRefresh: opts?.forceToken })
      if (!tok) {
        setMe(null)
        setAuthStatus('guest')
        return
      }
      const info = (await api.me(Boolean(opts?.forceToken))) as MeInfo
      setMe(info)
      setAuthStatus('authenticated')
    } catch (err: unknown) {
      const status = typeof err === 'object' && err !== null && 'status' in err ? Number((err as { status?: unknown }).status) : undefined
      if (shouldDowngradeToGuest(statusRef.current, status)) {
        setMe(null)
        setAuthStatus('guest')
      }
    }
  }, [setAuthStatus])

  useEffect(() => {
    let active = true
    ;(async () => {
      try {
        if (typeof window !== 'undefined' && zalizeAuth.mode === 'pkce') {
          const qs = new URLSearchParams(window.location.search)
          if (qs.get('code') && qs.get('state')) {
            await zalizeAuth.handleCallback(window.location.search)
            let restored = ''
            try {
              const saved = sessionStorage.getItem('cvkit:pkce:return')
              sessionStorage.removeItem('cvkit:pkce:return')
              if (saved) {
                const u = new URL(saved, window.location.origin)
                if (u.origin === window.location.origin) restored = u.pathname + u.search + u.hash
              }
            } catch {}
            qs.delete('code')
            qs.delete('state')
            const clean = qs.toString()
            const fallback = window.location.pathname + (clean ? `?${clean}` : '')
            window.history.replaceState({}, '', restored || fallback)
          }
        }
      } catch {
        // Ignore stale PKCE callback errors and fall back cleanly
      }
      if (active) await refreshMe()
    })()
    return () => { active = false }
  }, [refreshMe])

  const login = useCallback((returnUrl?: string) => {
    const target = returnUrl || (typeof window !== 'undefined' ? window.location.href : undefined)
    if (zalizeAuth.mode === 'pkce' && target && typeof sessionStorage !== 'undefined') {
      try { sessionStorage.setItem('cvkit:pkce:return', target) } catch {}
    }
    void zalizeAuth.startLogin({
      redirect: target,
      app: 'cvkit',
    })
  }, [])

  const logout = useCallback(async () => {
    await zalizeAuth.signOut()
    setMe(null)
    setAuthStatus('guest')
  }, [setAuthStatus])

  const redeemCode = useCallback(async (code: string) => {
    const res = await zalizeAuth.redeemCode(code)
    await refreshMe({ forceToken: true })
    return res
  }, [refreshMe])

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
