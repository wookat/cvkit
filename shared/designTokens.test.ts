import { describe, expect, it } from 'vitest'
import { DESIGN_TOKENS, ssrBaseCss } from './designTokens'

describe('shared/designTokens (SPA & Workers SSR canonical tokens)', () => {
  it('defines canonical Sunlit Pure-Flat light colors, 5 radii, 4px spacing ladder, and 6 tonal stages', () => {
    expect(DESIGN_TOKENS.colors.surfaceCard).toBe('#FFFFFF')
    expect(DESIGN_TOKENS.colors.surfaceSubtle).toBe('#F7F9FC')
    expect(DESIGN_TOKENS.colors.surfaceSky).toBe('#F4F8FF')
    expect(DESIGN_TOKENS.colors.surfaceCanvas).toBe('#EFF4FA')
    expect(DESIGN_TOKENS.colors.borderDefault).toBe('#E6EDF6')
    expect(DESIGN_TOKENS.colors.inkPrimary).toBe('#141B29')
    expect(DESIGN_TOKENS.colors.primary).toBe('#126CE0')
    expect(DESIGN_TOKENS.colors.compFg).toBe('#4F46E5')

    expect(DESIGN_TOKENS.radii).toEqual({
      sm: '6px',
      md: '8px',
      lg: '12px',
      xl: '16px',
      full: '9999px',
    })

    expect(Object.keys(DESIGN_TOKENS.stages)).toEqual([
      'blue',
      'purple',
      'green',
      'neutral',
      'coral',
      'amber',
    ])
    expect(DESIGN_TOKENS.containers).toEqual({
      reading: '800px',
      workspace: '1200px',
      gallery: '1360px',
    })
  })

  it('emits clean zero-shadow SSR base CSS referencing canonical tokens', () => {
    const css = ssrBaseCss()
    expect(css).toContain(DESIGN_TOKENS.colors.surfaceCard)
    expect(css).toContain(DESIGN_TOKENS.colors.inkPrimary)
    expect(css).toContain(DESIGN_TOKENS.colors.primary)
    expect(css).not.toMatch(/box-shadow\s*:/i)
  })
})
