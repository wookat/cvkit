// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { initZeroCookieAnalytics, isValidBeaconToken } from './analytics'

describe('web/src/core/analytics zero-cookie hook', () => {
  afterEach(() => {
    document.getElementById('notecv-cf-beacon')?.remove()
  })

  it('validates Cloudflare Web Analytics hex tokens strictly', () => {
    expect(isValidBeaconToken(undefined)).toBe(false)
    expect(isValidBeaconToken('')).toBe(false)
    expect(isValidBeaconToken('not-a-valid-token!')).toBe(false)
    expect(isValidBeaconToken('0123456789abcdef0123456789abcdef')).toBe(true)
  })

  it('does not inject beacon script when no token is provided', () => {
    expect(initZeroCookieAnalytics('')).toBe(false)
    expect(document.getElementById('notecv-cf-beacon')).toBeNull()
  })

  it('injects Cloudflare Web Analytics script once idempotently when valid token is given', () => {
    const token = '0123456789abcdef0123456789abcdef'
    expect(initZeroCookieAnalytics(token)).toBe(true)
    expect(initZeroCookieAnalytics(token)).toBe(false)
    const el = document.getElementById('notecv-cf-beacon') as HTMLScriptElement | null
    expect(el).not.toBeNull()
    expect(el!.src).toBe('https://static.cloudflareinsights.com/beacon.min.js')
    expect(el!.getAttribute('data-cf-beacon')).toBe(JSON.stringify({ token }))
  })
})
