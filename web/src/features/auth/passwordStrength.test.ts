// @vitest-environment jsdom
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { describe, expect, it } from 'vitest'
import { SUPPORTED_LOCALES } from '../../core/i18n'
import { AUTH_COPY, type AuthCopy } from './authCopy'
import { evaluatePasswordStrength } from './passwordStrength'
import PasswordStrengthMeter from './PasswordStrengthMeter'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

describe('passwordStrength evaluation & 7-locale AuthCopy', () => {
  it('classifies empty, short, weak/common, sequential, email-leaking, fair, good, strong, and passphrases accurately', () => {
    expect(evaluatePasswordStrength('')).toMatchObject({ score: 0, level: 'empty', isAcceptable: false })

    // Too short
    expect(evaluatePasswordStrength('Ab1!567')).toMatchObject({
      score: 1,
      level: 'weak',
      isAcceptable: false,
      tipKey: 'tooShort',
    })

    // Common & sequential / repeated weak passwords
    for (const weak of ['12345678', '87654321', 'password', 'qwerty123', 'aaaaaaaa', 'abababab', 'abcdefgh']) {
      expect(evaluatePasswordStrength(weak), `weak sample: ${weak}`).toMatchObject({
        score: 1,
        level: 'weak',
        isAcceptable: false,
        tipKey: 'commonOrPersonal',
      })
    }

    // Contains email prefix or user name
    expect(
      evaluatePasswordStrength('alex2026!', { email: 'alex@example.com' }),
    ).toMatchObject({
      score: 1,
      level: 'weak',
      isAcceptable: false,
      tipKey: 'commonOrPersonal',
    })

    // Single character class under 12 chars is weak
    expect(evaluatePasswordStrength('mysecret')).toMatchObject({
      score: 1,
      level: 'weak',
      isAcceptable: false,
      tipKey: 'addVariety',
    })

    // Fair: 8+ chars with letters + digits
    expect(evaluatePasswordStrength('notecv26')).toMatchObject({
      score: 2,
      level: 'fair',
      isAcceptable: true,
    })

    // Good: 8+ chars with upper + lower + digits
    expect(evaluatePasswordStrength('NoteCV26')).toMatchObject({
      score: 3,
      level: 'good',
      isAcceptable: true,
    })

    // Strong: 12+ chars with 3+ classes, or 10+ with 4 classes
    expect(evaluatePasswordStrength('NoteCV#2026!')).toMatchObject({
      score: 4,
      level: 'strong',
      isAcceptable: true,
      tipKey: 'excellent',
    })
    expect(evaluatePasswordStrength('N0te!Cv#99')).toMatchObject({
      score: 4,
      level: 'strong',
      isAcceptable: true,
    })

    // NIST-style long passphrase
    expect(evaluatePasswordStrength('sunlit paper notebook river')).toMatchObject({
      score: 4,
      level: 'strong',
      isAcceptable: true,
    })
  })

  it('maintains 100% key parity across all 7 locales in AUTH_COPY', () => {
    const enKeys = Object.keys(AUTH_COPY.en).sort() as Array<keyof AuthCopy>
    for (const loc of SUPPORTED_LOCALES) {
      const dict = AUTH_COPY[loc.code]
      expect(Object.keys(dict).sort(), `AUTH_COPY keys for ${loc.code}`).toEqual(enKeys)
      for (const k of enKeys) {
        expect(dict[k].trim().length, `empty AUTH_COPY.${loc.code}.${k}`).toBeGreaterThan(0)
      }
    }
  })

  it('renders PasswordStrengthMeter reactively without shadows', () => {
    const host = document.createElement('div')
    document.body.appendChild(host)
    const root = createRoot(host)

    act(() => {
      root.render(React.createElement(PasswordStrengthMeter, { password: '' }))
    })
    expect(host.textContent).toBe('')

    act(() => {
      root.render(React.createElement(PasswordStrengthMeter, { password: 'NoteCV#2026!' }))
    })
    expect(host.querySelector('[role="status"]')).not.toBeNull()
    expect(host.textContent?.length).toBeGreaterThan(0)

    act(() => root.unmount())
    host.remove()
  })
})
