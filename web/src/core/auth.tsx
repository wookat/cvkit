// Z Account React 认证上下文：启动静默检测 Cookie SSO（不阻塞首屏、不强跳）
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import type { RedeemCodeResponse } from '../../../shared/zalize-auth'
import { api } from './api/client'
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
  const [status, setStatus] = useState<'loading' | 'guest' | 'authenticated'>('loading')
  const [me, setMe] = useState<MeInfo | null>(null)

  const refreshMe = useCallback(async (opts?: { forceToken?: boolean }) => {
    try {
      const tok = await zalizeAuth.getToken({ forceRefresh: opts?.forceToken })
      if (!tok) {
        setMe(null)
        setStatus('guest')
        return
      }
      const info = (await api.me(Boolean(opts?.forceToken))) as MeInfo
      setMe(info)
      setStatus('authenticated')
    } catch {
      setMe(null)
      setStatus('guest')
    }
  }, [])

  useEffect(() => {
    let active = true
    ;(async () => {
      try {
        if (typeof window !== 'undefined' && zalizeAuth.mode === 'pkce') {
          const qs = new URLSearchParams(window.location.search)
          if (qs.get('code') && qs.get('state')) {
            await zalizeAuth.handleCallback(window.location.search)
            qs.delete('code')
            qs.delete('state')
            const clean = qs.toString()
            window.history.replaceState({}, '', window.location.pathname + (clean ? `?${clean}` : ''))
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
    void zalizeAuth.startLogin({
      redirect: returnUrl || (typeof window !== 'undefined' ? window.location.href : undefined),
      app: 'cvkit',
    })
  }, [])

  const logout = useCallback(async () => {
    await zalizeAuth.signOut()
    setMe(null)
    setStatus('guest')
  }, [])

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
