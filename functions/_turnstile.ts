// 可选 Cloudflare Turnstile 服务端校验模块（零配置时自动放行，配置 TURNSTILE_SECRET_KEY 后即刻对访客高成本端点生效）

export interface TurnstileEnv {
  TURNSTILE_SECRET_KEY?: string
}

export interface TurnstileVerifyResult {
  ok: boolean
  enforced: boolean
  reason?: 'missing_token' | 'verification_failed' | 'upstream_error'
}

const SITEVERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify'

export async function verifyTurnstileIfConfigured(
  env: TurnstileEnv | undefined,
  req: Request,
  opts?: { token?: string; fetchImpl?: typeof fetch },
): Promise<TurnstileVerifyResult> {
  const secret = String(env?.TURNSTILE_SECRET_KEY || '').trim()
  if (!secret) {
    return { ok: true, enforced: false }
  }

  const token = String(
    opts?.token || req.headers.get('cf-turnstile-response') || req.headers.get('x-turnstile-token') || '',
  ).trim()
  if (!token) {
    return { ok: false, enforced: true, reason: 'missing_token' }
  }

  const remoteIp = (req.headers.get('cf-connecting-ip') || '').trim().slice(0, 64)
  const form = new URLSearchParams()
  form.set('secret', secret)
  form.set('response', token)
  if (remoteIp) form.set('remoteip', remoteIp)

  const fetcher = opts?.fetchImpl || fetch
  try {
    const res = await fetcher(SITEVERIFY_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: form.toString(),
    })
    if (!res.ok) {
      return { ok: false, enforced: true, reason: 'upstream_error' }
    }
    const data = (await res.json()) as { success?: boolean }
    if (data?.success === true) {
      return { ok: true, enforced: true }
    }
    return { ok: false, enforced: true, reason: 'verification_failed' }
  } catch {
    return { ok: false, enforced: true, reason: 'upstream_error' }
  }
}
