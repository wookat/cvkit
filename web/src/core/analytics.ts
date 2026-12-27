// 零 Cookie 隐私友好分析模块（支持 Cloudflare Web Analytics 即插即用 + 严格白名单零 PII 漏斗计数）

export const FUNNEL_EVENTS = [
  'landing_cta',
  'template_pick',
  'master_open',
  'export_pdf',
  'export_png',
  'export_docx',
  'export_md',
  'ai_assist',
] as const

export type FunnelEventName = (typeof FUNNEL_EVENTS)[number]

interface ViteAnalyticsEnv {
  VITE_CF_BEACON_TOKEN?: string
  PROD?: boolean
}

const BEACON_SCRIPT_ID = 'notecv-cf-beacon'

export function isValidBeaconToken(token: string | undefined): token is string {
  return typeof token === 'string' && /^[a-f0-9]{16,64}$/i.test(token.trim())
}

/** 仅在配置了 VITE_CF_BEACON_TOKEN 时注入零 Cookie 的 Cloudflare Web Analytics 脚本 */
export function initZeroCookieAnalytics(tokenOverride?: string): boolean {
  if (typeof document === 'undefined') return false
  if (document.getElementById(BEACON_SCRIPT_ID)) return false

  const env: ViteAnalyticsEnv =
    (typeof import.meta !== 'undefined' ? (import.meta as unknown as { env?: ViteAnalyticsEnv }).env : undefined) || {}
  const token = (tokenOverride ?? env.VITE_CF_BEACON_TOKEN ?? '').trim()
  if (!isValidBeaconToken(token)) return false

  const script = document.createElement('script')
  script.id = BEACON_SCRIPT_ID
  script.defer = true
  script.src = 'https://static.cloudflareinsights.com/beacon.min.js'
  script.setAttribute('data-cf-beacon', JSON.stringify({ token }))
  document.head.appendChild(script)
  return true
}

/** 轻量匿名漏斗埋点：仅上报白名单事件名与语言，绝不上报邮箱/简历正文/设备指纹 */
export function trackFunnelEvent(event: FunnelEventName, locale: 'zh' | 'en' = 'zh'): void {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return
  const payload = JSON.stringify({ event, locale })
  try {
    if (typeof navigator.sendBeacon === 'function') {
      const blob = new Blob([payload], { type: 'application/json' })
      navigator.sendBeacon('/api/metrics/event', blob)
      return
    }
    void fetch('/api/metrics/event', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: payload,
      keepalive: true,
    }).catch(() => {})
  } catch {
    // Analytics must never interrupt user workflows
  }
}
