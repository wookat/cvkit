// NoteCV / 轻记简历 纯白晴蓝全白标登录、注册与找回密码页（100% 停留在自有域名 notecv.com，零第三方品牌暴露）
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { brandDisplayName } from '../../../../shared/brand'
import LanguageSwitcher from '../../components/LanguageSwitcher'
import { useAuth } from '../../core/auth'
import { LOCALE_META_MAP, useI18n } from '../../core/i18n'
import { navigate, parseRoute, type AuthPageMode } from '../../core/router'
import { useTheme } from '../../core/theme'
import { Alert, BrandMark, Button, Icon, IconButton, Input } from '../../design-system'
import { AUTH_COPY } from './authCopy'

interface AuthConfigResponse {
  configured?: boolean
  methods?: string[]
  socialProviders?: string[]
  security?: {
    turnstileSiteKey?: string
    turnstileConfigured?: boolean
    turnstileMode?: string
    otpCooldownSec?: number
  }
}

declare global {
  interface Window {
    turnstile?: {
      render: (
        el: HTMLElement,
        opts: { sitekey: string; callback: (token: string) => void; 'expired-callback'?: () => void },
      ) => string
      reset: (id?: string) => void
      remove: (id?: string) => void
    }
  }
}

function SocialIcon({ provider }: { provider: string }) {
  if (provider === 'google') {
    return (
      <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="#4285F4"
          d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47a5.53 5.53 0 0 1-2.4 3.63v3h3.88c2.27-2.09 3.54-5.17 3.54-8.87Z"
        />
        <path
          fill="#34A853"
          d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3c-1.08.72-2.45 1.15-4.05 1.15-3.12 0-5.77-2.11-6.72-4.96H1.29v3.09A12 12 0 0 0 12 24Z"
        />
        <path
          fill="#FBBC05"
          d="M5.28 14.28A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.38-2.28V6.63H1.29A12 12 0 0 0 0 12c0 1.94.46 3.77 1.29 5.37l3.99-3.09Z"
        />
        <path
          fill="#EA4335"
          d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.63l3.99 3.09c.95-2.85 3.6-4.97 6.72-4.97Z"
        />
      </svg>
    )
  }
  if (provider === 'github') {
    return (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56v-2.16c-3.2.7-3.87-1.36-3.87-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.68 0-1.25.45-2.28 1.18-3.08-.12-.29-.51-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.78 0c2.2-1.49 3.17-1.18 3.17-1.18.62 1.59.23 2.76.11 3.05.74.8 1.18 1.83 1.18 3.08 0 4.41-2.69 5.39-5.25 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.68.8.56A11.52 11.52 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
      </svg>
    )
  }
  return <Icon name="user" size={15} />
}

const PROVIDER_LABELS: Readonly<Record<string, string>> = {
  google: 'Google',
  github: 'GitHub',
  apple: 'Apple',
  discord: 'Discord',
}

async function postAuthJson(path: string, body: Record<string, unknown>): Promise<{ ok: boolean; status: number; data: Record<string, unknown> }> {
  const res = await fetch(path, {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>
  return { ok: res.ok, status: res.status, data }
}

function errorTextFrom(data: Record<string, unknown>, fallback: string): string {
  if (typeof data.detail === 'string' && data.detail) return data.detail
  if (typeof data.message === 'string' && data.message) return data.message
  if (typeof data.error === 'string' && data.error) return data.error
  return fallback
}

export default function AuthPage({
  initialMode = 'login',
  returnTo = '/templates',
  initialError,
}: {
  initialMode?: AuthPageMode
  returnTo?: string
  initialError?: string
}) {
  const { isAuthed, refreshMe } = useAuth()
  const { locale, isZh, t } = useI18n()
  const { dark, toggleDark } = useTheme()
  const copy = AUTH_COPY[locale] ?? AUTH_COPY.en
  const brandLabel = brandDisplayName(locale)
  const homePath = LOCALE_META_MAP[locale].landingPath

  const [config, setConfig] = useState<AuthConfigResponse>({
    methods: ['password', 'otp'],
    socialProviders: [],
    security: { turnstileSiteKey: '', turnstileConfigured: false, otpCooldownSec: 60 },
  })
  const [mode, setMode] = useState<'login' | 'register' | 'verify' | 'reset'>(initialMode)
  const [signInMethod, setSignInMethod] = useState<'password' | 'otp'>('password')

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [otp, setOtp] = useState('')
  const [showPwd, setShowPwd] = useState(false)

  const [busy, setBusy] = useState(false)
  const [sendingOtp, setSendingOtp] = useState(false)
  const [cooldown, setCooldown] = useState(0)
  const [err, setErr] = useState(initialError || '')
  const [info, setInfo] = useState('')

  const [turnstileToken, setTurnstileToken] = useState('')
  const turnstileRef = useRef<HTMLDivElement>(null)
  const turnstileWidgetId = useRef<string | null>(null)

  const navigateBackToTarget = () => {
    const safe = returnTo && returnTo.startsWith('/') && !returnTo.startsWith('//') ? returnTo : '/templates'
    try {
      const u = new URL(safe, window.location.origin)
      const parsed = parseRoute(u.pathname, u.search)
      navigate(parsed, { replace: true, hash: u.hash })
    } catch {
      navigate({ page: 'templates' }, { replace: true })
    }
  }

  // 已登录直接回到目标页面
  useEffect(() => {
    if (isAuthed) navigateBackToTarget()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthed])

  // 拉取同域 BFF 白标配置（自动感知后台开启的密码/验证码/社交登录与人机验证）
  useEffect(() => {
    let alive = true
    fetch('/api/auth/config', { credentials: 'same-origin' })
      .then(r => (r.ok ? r.json() : null))
      .then((d: AuthConfigResponse | null) => {
        if (!alive || !d) return
        setConfig(d)
        const methods = Array.isArray(d.methods) && d.methods.length ? d.methods : ['password', 'otp']
        if (!methods.includes('password') && methods.includes('otp')) {
          setSignInMethod('otp')
        }
      })
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [])

  // 验证码倒计时
  useEffect(() => {
    if (cooldown <= 0) return
    const id = window.setInterval(() => {
      setCooldown(v => (v <= 1 ? 0 : v - 1))
    }, 1000)
    return () => window.clearInterval(id)
  }, [cooldown])

  // 若 Z Account 后台开启了 Turnstile，按需自动挂载小组件
  const siteKey = config.security?.turnstileConfigured ? config.security.turnstileSiteKey || '' : ''
  useEffect(() => {
    if (!siteKey || !turnstileRef.current) return
    let cancelled = false
    const renderWidget = () => {
      if (cancelled || !window.turnstile || !turnstileRef.current) return
      if (turnstileWidgetId.current) {
        try {
          window.turnstile.remove(turnstileWidgetId.current)
        } catch {}
      }
      turnstileWidgetId.current = window.turnstile.render(turnstileRef.current, {
        sitekey: siteKey,
        callback: token => setTurnstileToken(token),
        'expired-callback': () => setTurnstileToken(''),
      })
    }
    if (window.turnstile) {
      renderWidget()
    } else {
      const existing = document.querySelector('script[data-cf-turnstile="1"]')
      if (!existing) {
        const s = document.createElement('script')
        s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
        s.async = true
        s.defer = true
        s.setAttribute('data-cf-turnstile', '1')
        s.onload = renderWidget
        document.head.appendChild(s)
      } else {
        existing.addEventListener('load', renderWidget, { once: true })
      }
    }
    return () => {
      cancelled = true
    }
  }, [siteKey, mode, signInMethod])

  const methods = config.methods?.length ? config.methods : ['password', 'otp']
  const allowPassword = methods.includes('password')
  const allowOtp = methods.includes('otp')
  const socialProviders = Array.isArray(config.socialProviders) ? config.socialProviders : []
  const cooldownSec = config.security?.otpCooldownSec || 60

  const validEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.trim())

  const handleSendOtp = async (purpose: 'login' | 'reset_password') => {
    setErr('')
    setInfo('')
    if (!validEmail(email)) {
      setErr(copy.errEmailRequired)
      return
    }
    if (siteKey && !turnstileToken) {
      setErr(copy.errTurnstile)
      return
    }
    setSendingOtp(true)
    try {
      const { ok, data } = await postAuthJson('/api/auth/otp/send', {
        email: email.trim(),
        purpose,
        locale: isZh ? 'zh' : 'en',
        ...(turnstileToken ? { turnstileToken } : {}),
      })
      if (!ok) {
        setErr(errorTextFrom(data, copy.errGeneric))
      } else {
        setCooldown(cooldownSec)
        setInfo(copy.codeSentHint)
      }
    } catch {
      setErr(copy.errGeneric)
    } finally {
      setSendingOtp(false)
    }
  }

  const handleResendRegister = async () => {
    setErr('')
    setInfo('')
    setSendingOtp(true)
    try {
      const { ok, data } = await postAuthJson('/api/auth/register', {
        email: email.trim(),
        password,
        ...(name.trim() ? { name: name.trim() } : {}),
        locale: isZh ? 'zh' : 'en',
      })
      if (!ok) setErr(errorTextFrom(data, copy.errGeneric))
      else {
        setCooldown(cooldownSec)
        setInfo(copy.codeSentHint)
      }
    } catch {
      setErr(copy.errGeneric)
    } finally {
      setSendingOtp(false)
    }
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setErr('')
    setInfo('')

    const cleanEmail = email.trim()
    if (!validEmail(cleanEmail)) {
      setErr(copy.errEmailRequired)
      return
    }

    if (mode === 'login') {
      if (signInMethod === 'password') {
        if (!password) {
          setErr(copy.errPasswordRequired)
          return
        }
        if (siteKey && !turnstileToken) {
          setErr(copy.errTurnstile)
          return
        }
        setBusy(true)
        try {
          const { ok, data } = await postAuthJson('/api/auth/login/password', {
            email: cleanEmail,
            password,
            ...(turnstileToken ? { turnstileToken } : {}),
          })
          if (!ok) {
            setErr(errorTextFrom(data, copy.errGeneric))
            return
          }
          await refreshMe({ forceToken: false })
          navigateBackToTarget()
        } catch {
          setErr(copy.errGeneric)
        } finally {
          setBusy(false)
        }
      } else {
        if (otp.trim().length < 4) {
          setErr(copy.errOtpRequired)
          return
        }
        setBusy(true)
        try {
          const { ok, data } = await postAuthJson('/api/auth/login/otp', {
            email: cleanEmail,
            otp: otp.trim(),
          })
          if (!ok) {
            setErr(errorTextFrom(data, copy.errGeneric))
            return
          }
          await refreshMe({ forceToken: false })
          navigateBackToTarget()
        } catch {
          setErr(copy.errGeneric)
        } finally {
          setBusy(false)
        }
      }
      return
    }

    if (mode === 'register') {
      if (password.length < 8) {
        setErr(copy.errPasswordMin)
        return
      }
      if (siteKey && !turnstileToken) {
        setErr(copy.errTurnstile)
        return
      }
      setBusy(true)
      try {
        const { ok, data } = await postAuthJson('/api/auth/register', {
          email: cleanEmail,
          password,
          ...(name.trim() ? { name: name.trim() } : {}),
          locale: isZh ? 'zh' : 'en',
          ...(turnstileToken ? { turnstileToken } : {}),
        })
        if (!ok) {
          setErr(errorTextFrom(data, copy.errGeneric))
          return
        }
        if (data.authenticated === true) {
          await refreshMe({ forceToken: false })
          navigateBackToTarget()
        } else {
          setOtp('')
          setCooldown(cooldownSec)
          setInfo(copy.codeSentHint)
          setMode('verify')
        }
      } catch {
        setErr(copy.errGeneric)
      } finally {
        setBusy(false)
      }
      return
    }

    if (mode === 'verify') {
      if (otp.trim().length < 4) {
        setErr(copy.errOtpRequired)
        return
      }
      setBusy(true)
      try {
        const { ok, data } = await postAuthJson('/api/auth/register/verify', {
          email: cleanEmail,
          otp: otp.trim(),
        })
        if (!ok) {
          setErr(errorTextFrom(data, copy.errGeneric))
          return
        }
        await refreshMe({ forceToken: false })
        navigateBackToTarget()
      } catch {
        setErr(copy.errGeneric)
      } finally {
        setBusy(false)
      }
      return
    }

    if (mode === 'reset') {
      if (otp.trim().length < 4) {
        setErr(copy.errOtpRequired)
        return
      }
      if (newPassword.length < 8) {
        setErr(copy.errPasswordMin)
        return
      }
      setBusy(true)
      try {
        const { ok, data } = await postAuthJson('/api/auth/password/reset', {
          email: cleanEmail,
          otp: otp.trim(),
          newPassword,
        })
        if (!ok) {
          setErr(errorTextFrom(data, copy.errGeneric))
          return
        }
        setPassword('')
        setNewPassword('')
        setOtp('')
        setMode('login')
        setSignInMethod('password')
        setInfo(copy.resetSuccess)
      } catch {
        setErr(copy.errGeneric)
      } finally {
        setBusy(false)
      }
    }
  }

  const switchMainTab = (next: 'login' | 'register') => {
    setErr('')
    setInfo('')
    setOtp('')
    setMode(next)
  }

  return (
    <div className="min-h-screen flex flex-col bg-[var(--surface-card)] text-[var(--ink-primary)]">
      {/* 极简 60px 纯白顶栏 */}
      <header className="h-[60px] border-b border-[var(--border-default)] bg-[var(--surface-card)]">
        <div className="max-w-[1320px] mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-3">
          <a
            href={homePath}
            onClick={e => {
              e.preventDefault()
              navigate({ page: 'landing' })
            }}
            className="inline-flex items-center gap-2 font-bold text-[16px] text-[var(--ink-primary)]"
          >
            <BrandMark size={22} />
            <span>{brandLabel}</span>
          </a>

          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <IconButton
              icon={dark ? 'sun' : 'moon'}
              label={dark ? t('nav.themeToLight') : t('nav.themeToDark')}
              size="sm"
              className="rounded-full"
              onClick={toggleDark}
            />
            <Button
              variant="ghost"
              size="sm"
              className="rounded-full"
              onClick={() => navigate({ page: 'templates' })}
            >
              {copy.backHome}
            </Button>
          </div>
        </div>
      </header>

      {/* 居中纯净登录卡片 */}
      <main className="flex-1 flex items-center justify-center px-4 py-10 sm:py-14 bg-[var(--surface-sky)]/45">
        <div className="w-full max-w-[432px] space-y-5">
          <div className="rounded-[var(--radius-xl)] border border-[var(--border-default)] bg-[var(--surface-card)] p-6 sm:p-8 space-y-6">
            {/* 品牌抬头 */}
            <div className="space-y-1.5 text-center">
              <div className="inline-flex items-center justify-center w-11 h-11 rounded-[var(--radius-lg)] bg-[var(--surface-sky)] border border-[var(--border-default)] mb-1">
                <BrandMark size={26} />
              </div>
              <h1 className="text-[22px] font-bold text-[var(--ink-primary)] leading-tight">
                {mode === 'login'
                  ? copy.signInTitle
                  : mode === 'register'
                    ? copy.registerTitle
                    : mode === 'verify'
                      ? copy.verifyTitle
                      : copy.resetTitle}
              </h1>
              <p className="text-[13.5px] text-[var(--ink-secondary)] leading-relaxed">
                {mode === 'login'
                  ? copy.signInSub
                  : mode === 'register'
                    ? copy.registerSub
                    : mode === 'verify'
                      ? `${copy.verifySub} ${email}`
                      : copy.resetSub}
              </p>
            </div>

            {/* 登录 / 注册主切换 */}
            {(mode === 'login' || mode === 'register') && (
              <div className="grid grid-cols-2 p-1 rounded-[var(--radius-lg)] bg-[var(--surface-subtle)] border border-[var(--border-default)]">
                <button
                  type="button"
                  aria-pressed={mode === 'login'}
                  onClick={() => switchMainTab('login')}
                  className={`h-8 rounded-[var(--radius-md)] text-[13px] font-semibold cursor-pointer transition-colors ${
                    mode === 'login'
                      ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] border border-[var(--border-default)]'
                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  {copy.tabSignIn}
                </button>
                <button
                  type="button"
                  aria-pressed={mode === 'register'}
                  onClick={() => switchMainTab('register')}
                  className={`h-8 rounded-[var(--radius-md)] text-[13px] font-semibold cursor-pointer transition-colors ${
                    mode === 'register'
                      ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] border border-[var(--border-default)]'
                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  {copy.tabRegister}
                </button>
              </div>
            )}

            {/* 社交 OAuth 按钮（Z Account 后台开启 Google / GitHub / Apple / Discord 后自动出现） */}
            {(mode === 'login' || mode === 'register') && socialProviders.length > 0 && (
              <div className="space-y-4">
                <div className={`grid gap-2.5 ${socialProviders.length > 1 ? 'grid-cols-2' : 'grid-cols-1'}`}>
                  {socialProviders.map(provider => (
                    <a
                      key={provider}
                      href={`/api/auth/oauth/${encodeURIComponent(provider)}?returnTo=${encodeURIComponent(returnTo)}`}
                      className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-[var(--radius-md)] border border-[var(--border-control)] bg-[var(--surface-card)] hover:bg-[var(--surface-subtle)] text-[13px] font-semibold text-[var(--ink-primary)] transition-colors"
                    >
                      <SocialIcon provider={provider} />
                      <span>{PROVIDER_LABELS[provider] || provider}</span>
                    </a>
                  ))}
                </div>
                <div className="relative flex items-center justify-center">
                  <div className="w-full border-t border-[var(--border-default)]" />
                  <span className="px-3 text-[11.5px] text-[var(--ink-muted)] bg-[var(--surface-card)] shrink-0">
                    {copy.orContinueWith}
                  </span>
                  <div className="w-full border-t border-[var(--border-default)]" />
                </div>
              </div>
            )}

            {err && <Alert tone="danger">{err}</Alert>}
            {info && <Alert tone="success">{info}</Alert>}

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              {/* 登录方式子切换：密码 vs 邮箱验证码 */}
              {mode === 'login' && allowPassword && allowOtp && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-pressed={signInMethod === 'password'}
                    onClick={() => {
                      setSignInMethod('password')
                      setErr('')
                    }}
                    className={`h-7 px-3 rounded-full text-[12px] font-medium cursor-pointer transition-colors ${
                      signInMethod === 'password'
                        ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)] font-semibold'
                        : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)]'
                    }`}
                  >
                    {copy.methodPassword}
                  </button>
                  <button
                    type="button"
                    aria-pressed={signInMethod === 'otp'}
                    onClick={() => {
                      setSignInMethod('otp')
                      setErr('')
                    }}
                    className={`h-7 px-3 rounded-full text-[12px] font-medium cursor-pointer transition-colors ${
                      signInMethod === 'otp'
                        ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)] font-semibold'
                        : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)]'
                    }`}
                  >
                    {copy.methodOtp}
                  </button>
                </div>
              )}

              {/* 注册昵称 */}
              {mode === 'register' && (
                <div className="space-y-1.5">
                  <label htmlFor="auth-name" className="block text-[12.5px] font-medium text-[var(--ink-primary)]">
                    {copy.nameLabel}
                  </label>
                  <Input
                    id="auth-name"
                    type="text"
                    autoComplete="name"
                    value={name}
                    onChange={e => setName(e.target.value)}
                    placeholder={copy.namePlaceholder}
                  />
                </div>
              )}

              {/* 邮箱（验证步不可修改，可点更换邮箱返回） */}
              {mode !== 'verify' && (
                <div className="space-y-1.5">
                  <label htmlFor="auth-email" className="block text-[12.5px] font-medium text-[var(--ink-primary)]">
                    {copy.emailLabel}
                  </label>
                  <Input
                    id="auth-email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder={copy.emailPlaceholder}
                  />
                </div>
              )}

              {/* 密码输入（密码登录 或 注册） */}
              {((mode === 'login' && signInMethod === 'password') || mode === 'register') && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor="auth-password" className="block text-[12.5px] font-medium text-[var(--ink-primary)]">
                      {copy.passwordLabel}
                    </label>
                    {mode === 'login' && allowOtp && (
                      <button
                        type="button"
                        onClick={() => {
                          setMode('reset')
                          setErr('')
                          setInfo('')
                          setOtp('')
                        }}
                        className="text-[12px] font-medium text-[var(--accent-fg)] hover:underline cursor-pointer"
                      >
                        {copy.forgotPassword}
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <Input
                      id="auth-password"
                      type={showPwd ? 'text' : 'password'}
                      autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                      required
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      placeholder={mode === 'register' ? copy.newPasswordPlaceholder : copy.passwordPlaceholder}
                      className="pr-10"
                    />
                    <button
                      type="button"
                      aria-label={showPwd ? 'Hide password' : 'Show password'}
                      onClick={() => setShowPwd(v => !v)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[var(--ink-muted)] hover:text-[var(--ink-primary)] cursor-pointer"
                    >
                      <Icon name={showPwd ? 'eye-off' : 'eye'} size={15} />
                    </button>
                  </div>
                </div>
              )}

              {/* 验证码输入（验证码登录 / 注册核验 / 找回密码） */}
              {((mode === 'login' && signInMethod === 'otp') || mode === 'verify' || mode === 'reset') && (
                <div className="space-y-1.5">
                  <label htmlFor="auth-otp" className="block text-[12.5px] font-medium text-[var(--ink-primary)]">
                    {copy.otpLabel}
                  </label>
                  <div className="flex items-center gap-2">
                    <Input
                      id="auth-otp"
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={8}
                      value={otp}
                      onChange={e => setOtp(e.target.value.replace(/\s+/g, ''))}
                      placeholder={copy.otpPlaceholder}
                      className="font-studio-mono tracking-widest"
                    />
                    <Button
                      type="button"
                      variant="secondary"
                      size="md"
                      className="shrink-0"
                      disabled={sendingOtp || cooldown > 0}
                      onClick={() => {
                        if (mode === 'verify') void handleResendRegister()
                        else void handleSendOtp(mode === 'reset' ? 'reset_password' : 'login')
                      }}
                    >
                      {sendingOtp
                        ? copy.sending
                        : cooldown > 0
                          ? copy.resendCode.replace('{sec}', String(cooldown))
                          : copy.sendCode}
                    </Button>
                  </div>
                  {mode === 'login' && signInMethod === 'otp' && (
                    <p className="text-[11.5px] text-[var(--ink-muted)]">{copy.otpAutoCreateHint}</p>
                  )}
                </div>
              )}

              {/* 重置密码的新密码输入框 */}
              {mode === 'reset' && (
                <div className="space-y-1.5">
                  <label htmlFor="auth-new-pwd" className="block text-[12.5px] font-medium text-[var(--ink-primary)]">
                    {copy.newPasswordLabel}
                  </label>
                  <Input
                    id="auth-new-pwd"
                    type={showPwd ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    value={newPassword}
                    onChange={e => setNewPassword(e.target.value)}
                    placeholder={copy.newPasswordPlaceholder}
                  />
                </div>
              )}

              {/* Turnstile 容器（仅在 Z Account 后台配置了人机验证时渲染） */}
              {siteKey && mode !== 'verify' && <div ref={turnstileRef} className="pt-1" />}

              <Button type="submit" variant="primary" size="lg" loading={busy} className="w-full">
                {busy
                  ? copy.submitting
                  : mode === 'login'
                    ? copy.submitSignIn
                    : mode === 'register'
                      ? copy.submitRegister
                      : mode === 'verify'
                        ? copy.submitVerify
                        : copy.submitReset}
              </Button>

              {(mode === 'verify' || mode === 'reset') && (
                <div className="text-center">
                  <button
                    type="button"
                    onClick={() => {
                      setMode(mode === 'verify' ? 'register' : 'login')
                      setErr('')
                      setInfo('')
                    }}
                    className="text-[12.5px] font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer"
                  >
                    ← {mode === 'verify' ? copy.changeEmail : copy.backToSignIn}
                  </button>
                </div>
              )}
            </form>
          </div>

          {/* 底部免登录退出通道 + 合规条款 */}
          <div className="text-center space-y-2.5 text-[12px] text-[var(--ink-muted)]">
            <div>
              <button
                type="button"
                onClick={navigateBackToTarget}
                className="font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer"
              >
                {copy.continueGuest} →
              </button>
            </div>
            <p>
              {copy.legalPrefix}{' '}
              <a href={isZh ? '/terms' : '/en/terms'} className="underline hover:text-[var(--ink-primary)]">
                {copy.terms}
              </a>{' '}
              {copy.and}{' '}
              <a href={isZh ? '/privacy' : '/en/privacy'} className="underline hover:text-[var(--ink-primary)]">
                {copy.privacy}
              </a>
            </p>
          </div>
        </div>
      </main>
    </div>
  )
}
