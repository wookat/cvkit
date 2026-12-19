// Z Account 前端单例客户端（生产 *.zalize.com 走跨子域 Cookie SSO，本地可配置 PKCE 联调）
import { createZalizeAuthClient } from '../../../shared/zalize-auth'

interface ViteEnv {
  VITE_ZACCOUNT_ISSUER?: string
  VITE_ZACCOUNT_CLIENT_ID?: string
  VITE_ZACCOUNT_REDIRECT_URI?: string
}

const env: ViteEnv =
  (typeof import.meta !== 'undefined' ? (import.meta as unknown as { env?: ViteEnv }).env : undefined) || {}
const issuer = env.VITE_ZACCOUNT_ISSUER || 'https://account.zalize.com'
const clientId = env.VITE_ZACCOUNT_CLIENT_ID || undefined
const redirectUri = env.VITE_ZACCOUNT_REDIRECT_URI || (typeof window !== 'undefined' && clientId ? `${window.location.origin}/` : undefined)

export const zalizeAuth = createZalizeAuthClient({
  issuer,
  appName: 'cvkit',
  ...(clientId ? { mode: 'pkce' as const, clientId, redirectUri } : { mode: 'cookie' as const }),
})
