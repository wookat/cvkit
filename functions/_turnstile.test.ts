import { describe, expect, it } from 'vitest'
import { verifyTurnstileIfConfigured } from './_turnstile'

describe('functions/_turnstile optional anti-abuse guard', () => {
  it('allows traffic with enforced=false when TURNSTILE_SECRET_KEY is unset', async () => {
    const res = await verifyTurnstileIfConfigured({}, new Request('https://notecv.com/api/export', { method: 'POST' }))
    expect(res).toEqual({ ok: true, enforced: false })
  })

  it('rejects requests missing token when TURNSTILE_SECRET_KEY is configured', async () => {
    const res = await verifyTurnstileIfConfigured(
      { TURNSTILE_SECRET_KEY: 'secret_test_key' },
      new Request('https://notecv.com/api/export', { method: 'POST' }),
    )
    expect(res).toEqual({ ok: false, enforced: true, reason: 'missing_token' })
  })

  it('passes when siteverify returns success=true and rejects when success=false', async () => {
    const req = new Request('https://notecv.com/api/ai', {
      method: 'POST',
      headers: { 'x-turnstile-token': 'tok_ok', 'cf-connecting-ip': '203.0.113.10' },
    })

    const okRes = await verifyTurnstileIfConfigured(
      { TURNSTILE_SECRET_KEY: 'secret_test_key' },
      req,
      { fetchImpl: async () => new Response(JSON.stringify({ success: true }), { status: 200 }) },
    )
    expect(okRes).toEqual({ ok: true, enforced: true })

    const failRes = await verifyTurnstileIfConfigured(
      { TURNSTILE_SECRET_KEY: 'secret_test_key' },
      req,
      { fetchImpl: async () => new Response(JSON.stringify({ success: false }), { status: 200 }) },
    )
    expect(failRes).toEqual({ ok: false, enforced: true, reason: 'verification_failed' })
  })
})
