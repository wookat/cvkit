import { describe, expect, it } from 'vitest'
import { shouldDowngradeToGuest } from './authState'

describe('authState transient failure handling', () => {
  it('downgrades to guest on 401 or when never authenticated', () => {
    expect(shouldDowngradeToGuest('loading', 500)).toBe(true)
    expect(shouldDowngradeToGuest('authenticated', 401)).toBe(true)
  })

  it('preserves authenticated state on transient 5xx or network errors', () => {
    expect(shouldDowngradeToGuest('authenticated', 500)).toBe(false)
    expect(shouldDowngradeToGuest('authenticated', 503)).toBe(false)
    expect(shouldDowngradeToGuest('authenticated', undefined)).toBe(false)
  })
})
