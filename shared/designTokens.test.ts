import { describe, expect, it } from 'vitest'
import { DESIGN_TOKENS, ssrBaseCss } from './designTokens'

describe('shared/designTokens (SPA & Workers SSR canonical tokens)', () => {
  it('defines canonical Studio Flat light colors, 5 radii, 4px spacing ladder, and 6 tonal stages', () => {
    expect(DESIGN_TOKENS.colors.surfaceCard).toBe('#FFFFFF')
    expect(DESIGN_TOKENS.colors.surfaceSubtle).toBe('#F4F4F6')
    expect(DESIGN_TOKENS.colors.surfaceCanvas).toBe('#EEF0F3')
    expect(DESIGN_TOKENS.colors.borderDefault).toBe('#E5E6EB')
    expect(DESIGN_TOKENS.colors.inkPrimary).toBe('#18181B')
    expect(DESIGN_TOKENS.colors.primary).toBe('#0072E5')
    expect(DESIGN_TOKENS.colors.compFg).toBe('#7B2CBF')

    expect(DESIGN_TOKENS.radii).toEqual({
      sm: '4px',
      md: '6px',
      lg: '8px',
      xl: '10px',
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
