export type ZalizeRole = 'super_admin' | 'admin' | 'operator' | 'viewer' | 'user'

export type MembershipTier = 'free' | 'pro' | 'max'

export interface ActiveEntitlementSummary {
  id: number
  appSlug: string
  planCode: string
  tier: MembershipTier
  status: 'active' | 'trialing' | 'expired' | 'revoked' | string
  source: string
  features: Record<string, unknown>
  startsAt: string
  expiresAt: string | null
}

export interface ResolvedEntitlements {
  userId: string
  appSlug: string | null
  tier: MembershipTier
  isPro: boolean
  primaryPlan: string | null
  expiresAt: string | null
  isLifetime: boolean
  features: Record<string, unknown>
  activeEntitlements: ActiveEntitlementSummary[]
}

export interface RedeemCodeResponse {
  ok: true
  granted: {
    id: number
    appSlug: string
    planCode: string
    tier: MembershipTier
    expiresAt: string | null
    extended: boolean
  }
  entitlements: ResolvedEntitlements
}

export interface ZalizeUserSummary {
  id: string
  email: string
  name: string
  emailVerified: boolean
  role: ZalizeRole
  permissions: string[]
  tier: MembershipTier
  plan: string | null
}

export interface ZalizeJwtClaims {
  sub: string
  id?: string
  email: string
  name?: string
  emailVerified?: boolean
  email_verified?: boolean
  role?: ZalizeRole
  permissions?: string[]
  tier?: MembershipTier
  plan?: string | null
  iss: string
  aud: string | string[]
  iat: number
  exp: number
  nbf?: number
  azp?: string
  scope?: string
  nonce?: string
  [key: string]: unknown
}

export interface VerifiedZalizeUser {
  id: string
  email: string
  name: string
  emailVerified: boolean
  role: ZalizeRole
  permissions: string[]
  tier: MembershipTier
  plan: string | null
  claims: ZalizeJwtClaims
}

export interface OAuthTokenResponse {
  access_token: string
  id_token?: string
  token_type: 'Bearer' | string
  expires_in: number
  refresh_token?: string
  scope?: string
  user?: ZalizeUserSummary
}

export interface OpenIdConfiguration {
  issuer: string
  authorization_endpoint: string
  token_endpoint: string
  userinfo_endpoint: string
  jwks_uri: string
  response_types_supported: string[]
  grant_types_supported: string[]
  code_challenge_methods_supported: string[]
  scopes_supported: string[]
}

export interface KeyValueStorage {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

export interface ServiceFetcher {
  fetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response>
}

export class ZalizeAuthError extends Error {
  readonly status: number
  readonly code: string

  constructor(message: string, code: string, status = 400) {
    super(message)
    this.name = 'ZalizeAuthError'
    this.code = code
    this.status = status
  }
}
