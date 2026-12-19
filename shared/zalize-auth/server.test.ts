import { describe, expect, it } from 'vitest'
import { createZalizeVerifier, ZalizeAuthError } from './server'
import { toBase64Url } from './pkce'

async function makeEd25519KeyPair(kid: string) {
  const pair = (await crypto.subtle.generateKey({ name: 'Ed25519' }, true, ['sign', 'verify'])) as CryptoKeyPair
  const pubJwk = (await crypto.subtle.exportKey('jwk', pair.publicKey)) as JsonWebKey & { kid?: string; alg?: string }
  pubJwk.kid = kid
  pubJwk.alg = 'EdDSA'
  return { privateKey: pair.privateKey, pubJwk }
}

async function signJwt(privateKey: CryptoKey, kid: string, payload: Record<string, unknown>) {
  const enc = new TextEncoder()
  const h = toBase64Url(enc.encode(JSON.stringify({ alg: 'EdDSA', typ: 'JWT', kid })))
  const p = toBase64Url(enc.encode(JSON.stringify(payload)))
  const sig = new Uint8Array(await crypto.subtle.sign({ name: 'Ed25519' }, privateKey, enc.encode(`${h}.${p}`)))
  return `${h}.${p}.${toBase64Url(sig)}`
}

describe('shared/zalize-auth verifier', () => {
  const nowSec = () => Math.floor(Date.now() / 1000)

  it('verifies a valid EdDSA JWT and extracts identity, RBAC, and membership claims', async () => {
    const k1 = await makeEd25519KeyPair('k1')
    const jwt = await signJwt(k1.privateKey, 'k1', {
      sub: 'usr_123',
      email: 'Alice@Example.com',
      name: 'Alice',
      email_verified: true,
      role: 'admin',
      permissions: ['zaccount:console', 'zaccount:users:write'],
      tier: 'pro',
      plan: 'cvkit_pro_yearly',
      iss: 'https://account.zalize.com',
      aud: 'zalize',
      iat: nowSec() - 10,
      exp: nowSec() + 600,
    })
    const verifier = createZalizeVerifier({
      fetch: async () => new Response(JSON.stringify({ keys: [k1.pubJwk] }), { status: 200 }),
    })
    const user = await verifier.verifyToken(jwt)
    expect(user.id).toBe('usr_123')
    expect(user.email).toBe('alice@example.com')
    expect(user.role).toBe('admin')
    expect(user.permissions).toContain('zaccount:users:write')
    expect(user.tier).toBe('pro')
    expect(user.plan).toBe('cvkit_pro_yearly')
  })

  it('rejects expired JWT, wrong issuer/audience, and unverified email', async () => {
    const k1 = await makeEd25519KeyPair('k1')
    const verifier = createZalizeVerifier({
      fetch: async () => new Response(JSON.stringify({ keys: [k1.pubJwk] }), { status: 200 }),
    })

    const base = {
      sub: 'usr_1', email: 'a@b.com', email_verified: true,
      iss: 'https://account.zalize.com', aud: 'zalize', iat: nowSec() - 100, exp: nowSec() + 300,
    }

    const expired = await signJwt(k1.privateKey, 'k1', { ...base, exp: nowSec() - 60 })
    await expect(verifier.verifyToken(expired)).rejects.toMatchObject({ code: 'token_expired', status: 401 })

    const badIss = await signJwt(k1.privateKey, 'k1', { ...base, iss: 'https://evil.example' })
    await expect(verifier.verifyToken(badIss)).rejects.toMatchObject({ code: 'invalid_issuer', status: 401 })

    const badAud = await signJwt(k1.privateKey, 'k1', { ...base, aud: 'other-app' })
    await expect(verifier.verifyToken(badAud)).rejects.toMatchObject({ code: 'invalid_audience', status: 401 })

    const unverified = await signJwt(k1.privateKey, 'k1', { ...base, email_verified: false })
    await expect(verifier.verifyToken(unverified)).rejects.toBeInstanceOf(ZalizeAuthError)
    await expect(verifier.verifyToken(unverified)).rejects.toMatchObject({ code: 'email_unverified', status: 403 })
  })

  it('refreshes JWKS once when encountering an unknown rotated kid', async () => {
    const k1 = await makeEd25519KeyPair('k1')
    const k2 = await makeEd25519KeyPair('k2')
    let calls = 0
    const verifier = createZalizeVerifier({
      fetch: async () => {
        calls++
        const keys = calls === 1 ? [k1.pubJwk] : [k1.pubJwk, k2.pubJwk]
        return new Response(JSON.stringify({ keys }), { status: 200 })
      },
    })

    const base = {
      sub: 'usr_rot', email: 'rot@example.com', email_verified: true,
      iss: 'https://account.zalize.com', aud: 'zalize', iat: nowSec() - 5, exp: nowSec() + 300,
    }
    await verifier.verifyToken(await signJwt(k1.privateKey, 'k1', base))
    expect(calls).toBe(1)

    const user = await verifier.verifyToken(await signJwt(k2.privateKey, 'k2', base))
    expect(user.id).toBe('usr_rot')
    expect(calls).toBe(2)

    // Subsequent bogus unknown kid within cooldown does not amplify JWKS fetches
    await expect(verifier.verifyToken(await signJwt(k2.privateKey, 'bogus_kid', base))).rejects.toMatchObject({ code: 'invalid_signature' })
    expect(calls).toBe(2)
  })
})
