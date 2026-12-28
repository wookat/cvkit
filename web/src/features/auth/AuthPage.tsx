// NoteCV / 轻记简历 方案 A 纯白无框极简登录、注册与找回密码页（100% 停留在自有域名 notecv.com，零外框卡片、零双层套娃 Tab）
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { brandDisplayName } from '../../../../shared/brand'
import LanguageSwitcher from '../../components/LanguageSwitcher'
import { useAuth } from '../../core/auth'
import { LOCALE_META_MAP, useI18n } from '../../core/i18n'
import { navigate, parseRoute, type AuthPageMode } from '../../core/router'
import { useTheme } from '../../core/theme'
import { Alert, BrandMark, Button, Icon, IconButton, Input } from '../../design-system'
import { AUTH_COPY } from './authCopy'
import { evaluatePasswordStrength } from './passwordStrength'
import PasswordStrengthMeter from './PasswordStrengthMeter'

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

async function postAuthJson(
  path: string,
  body: Record<string, unknown>,
): Promise<{ ok: boolean; status: number; data: Record<string, unknown> }> {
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
  const [confirmPassword, setConfirmPassword] = useState('')
  const [otp, setOtp] = useState('')
  const [showPwd, setShowPwd] = useState(false)
  const [showConfirmPwd, setShowConfirmPwd] = useState(false)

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

  useEffect(() => {
    if (isAuthed) navigateBackToTarget()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthed])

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

  useEffect(() => {
    if (cooldown <= 0) return
    const id = window.setInterval(() => {
      setCooldown(v => (v <= 1 ? 0 : v - 1))
    }, 1000)
    return () => window.clearInterval(id)
  }, [cooldown])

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
      const strength = evaluatePasswordStrength(password, { email: cleanEmail, name })
      if (!strength.isAcceptable) {
        setErr(copy.errPasswordTooWeak)
        return
      }
      if (!confirmPassword) {
        setErr(copy.errConfirmRequired)
        return
      }
      if (confirmPassword !== password) {
        setErr(copy.errPasswordMismatch)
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
      const strength = evaluatePasswordStrength(newPassword, { email: cleanEmail })
      if (!strength.isAcceptable) {
        setErr(copy.errPasswordTooWeak)
        return
      }
      if (!confirmPassword) {
        setErr(copy.errConfirmRequired)
        return
      }
      if (confirmPassword !== newPassword) {
        setErr(copy.errPasswordMismatch)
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
        setConfirmPassword('')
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

  const pageTitle =
    mode === 'login'
      ? signInMethod === 'otp'
        ? copy.otpSignInTitle
        : copy.signInTitle
      : mode === 'register'
        ? copy.registerTitle
        : mode === 'verify'
          ? copy.verifyTitle
          : copy.resetTitle

  const pageSub =
    mode === 'login'
      ? signInMethod === 'otp'
        ? copy.otpSignInSub
        : copy.signInSub
      : mode === 'register'
        ? copy.registerSub
        : mode === 'verify'
          ? `${copy.verifySub} ${email}`
          : copy.resetSub

  const hasAlternativeActions =
    (mode === 'login' && ((allowPassword && allowOtp) || socialProviders.length > 0)) ||
    (mode === 'register' && socialProviders.length > 0)

  return (
    <div className="min-h-screen flex flex-col bg-[var(--surface-card)] text-[var(--ink-primary)]">
      {/* 全站统一纯白顶栏 */}
      <header className="h-[56px] sm:h-[64px] border-b border-[var(--border-default)] bg-[var(--surface-card)]">
        <div className="max-w-[1360px] 2xl:max-w-[1520px] mx-auto h-full px-3.5 sm:px-6 lg:px-8 flex items-center justify-between gap-2 sm:gap-3">
          <a
            href={homePath}
            onClick={e => {
              e.preventDefault()
              navigate({ page: 'landing' })
            }}
            className="inline-flex items-center gap-2.5 font-semibold text-[16.5px] text-[var(--ink-primary)]"
          >
            <BrandMark size={24} />
            <span>{brandLabel}</span>
          </a>

          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <IconButton
              icon={dark ? 'sun' : 'moon'}
              label={dark ? t('nav.themeToLight') : t('nav.themeToDark')}
              size="sm"
              onClick={toggleDark}
            />
            <Button variant="ghost" size="sm" onClick={() => navigate({ page: 'landing' })}>
              {copy.backHome}
            </Button>
          </div>
        </div>
      </header>

      {/* 方案 A · 100% 纯白无框极简居中表单（零外框、零灰蓝底色、零双层套娃 Tab） */}
      <main className="flex-1 flex items-center justify-center px-5 py-12 sm:py-16 bg-[var(--surface-card)]">
        <div className="w-full max-w-[376px]">
          {/* 纯净品牌主标与单行副标题 */}
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center mb-4">
              <BrandMark size={36} />
            </div>
            <h1 className="text-[26px] font-semibold text-[var(--ink-primary)] leading-tight">
              {pageTitle}
            </h1>
            <p className="text-[14px] text-[var(--ink-muted)] mt-2 leading-relaxed">
              {pageSub}
            </p>
          </div>

          {err && (
            <div className="mb-4">
              <Alert tone="danger">{err}</Alert>
            </div>
          )}
          {info && (
            <div className="mb-4">
              <Alert tone="success">{info}</Alert>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {mode === 'register' && (
              <div className="space-y-1.5">
                <label htmlFor="auth-name" className="block text-[13px] font-medium text-[var(--ink-primary)]">
                  {copy.nameLabel}
                </label>
                <Input
                  id="auth-name"
                  controlSize="lg"
                  type="text"
                  autoComplete="name"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder={copy.namePlaceholder}
                />
              </div>
            )}

            {mode !== 'verify' && (
              <div className="space-y-1.5">
                <label htmlFor="auth-email" className="block text-[13px] font-medium text-[var(--ink-primary)]">
                  {copy.emailLabel}
                </label>
                <Input
                  id="auth-email"
                  controlSize="lg"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder={copy.emailPlaceholder}
                />
              </div>
            )}

            {((mode === 'login' && signInMethod === 'password') || mode === 'register') && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="auth-password" className="block text-[13px] font-medium text-[var(--ink-primary)]">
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
                        setNewPassword('')
                        setConfirmPassword('')
                      }}
                      className="text-[13px] font-medium text-[var(--accent-fg)] hover:underline cursor-pointer"
                    >
                      {copy.forgotPassword}
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Input
                    id="auth-password"
                    controlSize="lg"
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
                    aria-label={showPwd ? copy.hidePasswordAria : copy.showPasswordAria}
                    onClick={() => setShowPwd(v => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full inline-flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)] cursor-pointer transition-colors"
                  >
                    <Icon name={showPwd ? 'eye-off' : 'eye'} size={15} />
                  </button>
                </div>
                {mode === 'register' && <PasswordStrengthMeter password={password} email={email} name={name} />}
              </div>
            )}

            {mode === 'register' && (
              <div className="space-y-1.5">
                <label htmlFor="auth-confirm-password" className="block text-[13px] font-medium text-[var(--ink-primary)]">
                  {copy.confirmPasswordLabel}
                </label>
                <div className="relative">
                  <Input
                    id="auth-confirm-password"
                    controlSize="lg"
                    type={showConfirmPwd ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    aria-invalid={confirmPassword.length > 0 && confirmPassword !== password ? 'true' : undefined}
                    value={confirmPassword}
                    onChange={e => setConfirmPassword(e.target.value)}
                    placeholder={copy.confirmPasswordPlaceholder}
                    className={`pr-10 ${
                      confirmPassword.length > 0 && confirmPassword !== password
                        ? 'border-[var(--status-danger-fg)]'
                        : ''
                    }`}
                  />
                  <button
                    type="button"
                    aria-label={showConfirmPwd ? copy.hidePasswordAria : copy.showPasswordAria}
                    onClick={() => setShowConfirmPwd(v => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full inline-flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)] cursor-pointer transition-colors"
                  >
                    <Icon name={showConfirmPwd ? 'eye-off' : 'eye'} size={15} />
                  </button>
                </div>
                {confirmPassword.length > 0 && (
                  <div
                    role="status"
                    aria-live="polite"
                    className={`flex items-center gap-1 text-[12px] ${
                      confirmPassword === password
                        ? 'text-[var(--status-success-fg)]'
                        : 'text-[var(--status-danger-fg)]'
                    }`}
                  >
                    <Icon name={confirmPassword === password ? 'check' : 'x'} size={12.5} className="shrink-0" />
                    <span>{confirmPassword === password ? copy.pwdMatchOk : copy.errPasswordMismatch}</span>
                  </div>
                )}
              </div>
            )}

            {((mode === 'login' && signInMethod === 'otp') || mode === 'verify' || mode === 'reset') && (
              <div className="space-y-1.5">
                <label htmlFor="auth-otp" className="block text-[13px] font-medium text-[var(--ink-primary)]">
                  {copy.otpLabel}
                </label>
                <div className="flex items-center gap-2.5">
                  <Input
                    id="auth-otp"
                    controlSize="lg"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={8}
                    value={otp}
                    onChange={e => setOtp(e.target.value.replace(/\s+/g, ''))}
                    placeholder={copy.otpPlaceholder}
                    className="font-studio-mono tracking-[0.18em] text-[15px]"
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    size="lg"
                    className="shrink-0 px-4 text-[13px]"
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
              </div>
            )}

            {mode === 'reset' && (
              <>
                <div className="space-y-1.5">
                  <label htmlFor="auth-new-pwd" className="block text-[13px] font-medium text-[var(--ink-primary)]">
                    {copy.newPasswordLabel}
                  </label>
                  <div className="relative">
                    <Input
                      id="auth-new-pwd"
                      controlSize="lg"
                      type={showPwd ? 'text' : 'password'}
                      autoComplete="new-password"
                      required
                      value={newPassword}
                      onChange={e => setNewPassword(e.target.value)}
                      placeholder={copy.newPasswordPlaceholder}
                      className="pr-10"
                    />
                    <button
                      type="button"
                      aria-label={showPwd ? copy.hidePasswordAria : copy.showPasswordAria}
                      onClick={() => setShowPwd(v => !v)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full inline-flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)] cursor-pointer transition-colors"
                    >
                      <Icon name={showPwd ? 'eye-off' : 'eye'} size={15} />
                    </button>
                  </div>
                  <PasswordStrengthMeter password={newPassword} email={email} />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="auth-reset-confirm-pwd" className="block text-[13px] font-medium text-[var(--ink-primary)]">
                    {copy.confirmPasswordLabel}
                  </label>
                  <div className="relative">
                    <Input
                      id="auth-reset-confirm-pwd"
                      controlSize="lg"
                      type={showConfirmPwd ? 'text' : 'password'}
                      autoComplete="new-password"
                      required
                      aria-invalid={confirmPassword.length > 0 && confirmPassword !== newPassword ? 'true' : undefined}
                      value={confirmPassword}
                      onChange={e => setConfirmPassword(e.target.value)}
                      placeholder={copy.confirmPasswordPlaceholder}
                      className={`pr-10 ${
                        confirmPassword.length > 0 && confirmPassword !== newPassword
                          ? 'border-[var(--status-danger-fg)]'
                          : ''
                      }`}
                    />
                    <button
                      type="button"
                      aria-label={showConfirmPwd ? copy.hidePasswordAria : copy.showPasswordAria}
                      onClick={() => setShowConfirmPwd(v => !v)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full inline-flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)] cursor-pointer transition-colors"
                    >
                      <Icon name={showConfirmPwd ? 'eye-off' : 'eye'} size={15} />
                    </button>
                  </div>
                  {confirmPassword.length > 0 && (
                    <div
                      role="status"
                      aria-live="polite"
                      className={`flex items-center gap-1 text-[12px] ${
                        confirmPassword === newPassword
                          ? 'text-[var(--status-success-fg)]'
                          : 'text-[var(--status-danger-fg)]'
                      }`}
                    >
                      <Icon name={confirmPassword === newPassword ? 'check' : 'x'} size={12.5} className="shrink-0" />
                      <span>{confirmPassword === newPassword ? copy.pwdMatchOk : copy.errPasswordMismatch}</span>
                    </div>
                  )}
                </div>
              </>
            )}

            {siteKey && mode !== 'verify' && <div ref={turnstileRef} className="pt-1" />}

            <Button type="submit" variant="primary" size="lg" loading={busy} className="w-full mt-1">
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
          </form>

          {/* 极简替代登录方式（验证码切换 + 后台开启的 OAuth 社交按钮） */}
          {hasAlternativeActions && (
            <>
              <div className="relative flex items-center justify-center my-5">
                <div className="w-full border-t border-[var(--border-default)]" />
                <span className="px-3.5 text-[12.5px] text-[var(--ink-muted)] bg-[var(--surface-card)] shrink-0">
                  {copy.orDivider}
                </span>
                <div className="w-full border-t border-[var(--border-default)]" />
              </div>

              <div className="space-y-2.5">
                {mode === 'login' && allowPassword && allowOtp && (
                  <Button
                    type="button"
                    variant="secondary"
                    size="lg"
                    icon={signInMethod === 'password' ? 'mail' : 'lock'}
                    className="w-full text-[13.5px]"
                    onClick={() => {
                      setSignInMethod(m => (m === 'password' ? 'otp' : 'password'))
                      setErr('')
                      setInfo('')
                    }}
                  >
                    {signInMethod === 'password' ? copy.switchToOtp : copy.switchToPassword}
                  </Button>
                )}

                {socialProviders.length > 0 && (
                  <div className={`grid gap-2.5 ${socialProviders.length > 1 ? 'grid-cols-2' : 'grid-cols-1'}`}>
                    {socialProviders.map(provider => (
                      <a
                        key={provider}
                        href={`/api/auth/oauth/${encodeURIComponent(provider)}?returnTo=${encodeURIComponent(returnTo)}`}
                        className="inline-flex items-center justify-center gap-2 h-11 px-4 rounded-full border border-[var(--border-control)] bg-[var(--surface-card)] hover:bg-[var(--surface-subtle)] hover:border-[var(--border-strong)] text-[13.5px] font-medium text-[var(--ink-primary)] transition-colors"
                      >
                        <SocialIcon provider={provider} />
                        <span>{PROVIDER_LABELS[provider] || provider}</span>
                      </a>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

          {/* 底部轻量切换、免登录通道与条款 */}
          <div className="mt-7 text-center space-y-3 text-[13.5px] text-[var(--ink-secondary)]">
            {mode === 'login' ? (
              <div>
                <span>{copy.noAccountPrompt} </span>
                <button
                  type="button"
                  onClick={() => {
                    setMode('register')
                    setErr('')
                    setInfo('')
                    setOtp('')
                    setConfirmPassword('')
                  }}
                  className="font-medium text-[var(--accent-fg)] hover:underline cursor-pointer"
                >
                  {copy.createAccountLink}
                </button>
              </div>
            ) : mode === 'register' ? (
              <div>
                <span>{copy.hasAccountPrompt} </span>
                <button
                  type="button"
                  onClick={() => {
                    setMode('login')
                    setErr('')
                    setInfo('')
                    setOtp('')
                    setConfirmPassword('')
                  }}
                  className="font-medium text-[var(--accent-fg)] hover:underline cursor-pointer"
                >
                  {copy.signInLink}
                </button>
              </div>
            ) : (
              <div>
                <button
                  type="button"
                  onClick={() => {
                    setMode(mode === 'verify' ? 'register' : 'login')
                    setErr('')
                    setInfo('')
                    setConfirmPassword('')
                  }}
                  className="font-medium text-[var(--accent-fg)] hover:underline cursor-pointer"
                >
                  ← {mode === 'verify' ? copy.changeEmail : copy.backToSignIn}
                </button>
              </div>
            )}

            <div>
              <button
                type="button"
                onClick={navigateBackToTarget}
                className="text-[13px] text-[var(--ink-muted)] hover:text-[var(--ink-primary)] cursor-pointer transition-colors"
              >
                {copy.continueGuest} →
              </button>
            </div>

            <p className="text-[12px] text-[var(--ink-muted)] pt-1">
              {copy.legalPrefix}{' '}
              <a
                href={isZh ? '/terms' : '/en/terms'}
                className="underline underline-offset-2 hover:text-[var(--ink-primary)]"
              >
                {copy.terms}
              </a>{' '}
              {copy.and}{' '}
              <a
                href={isZh ? '/privacy' : '/en/privacy'}
                className="underline underline-offset-2 hover:text-[var(--ink-primary)]"
              >
                {copy.privacy}
              </a>
            </p>
          </div>
        </div>
      </main>
    </div>
  )
}
