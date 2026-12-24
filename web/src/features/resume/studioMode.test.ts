import { describe, expect, it } from 'vitest'
import {
  STUDIO_MODE_STORAGE_KEY,
  isProMode,
  resolveInitialStudioMode,
  type StudioEditMode,
} from './studioMode'

describe('web/src/features/resume/studioMode', () => {
  it('defaults to beginner-friendly form mode when storage is empty or invalid', () => {
    expect(STUDIO_MODE_STORAGE_KEY).toBe('cvkit:studio_mode')
    expect(resolveInitialStudioMode(null)).toBe('form')
    expect(resolveInitialStudioMode(undefined)).toBe('form')
    expect(resolveInitialStudioMode('')).toBe('form')
    expect(resolveInitialStudioMode('unknown-mode')).toBe('form')
  })

  it('restores valid persisted studio edit modes and classifies pro modes cleanly', () => {
    const valid: StudioEditMode[] = ['form', 'canvas', 'md', 'source']
    for (const m of valid) {
      expect(resolveInitialStudioMode(m)).toBe(m)
    }
    expect(isProMode('form')).toBe(false)
    expect(isProMode('canvas')).toBe(false)
    expect(isProMode('md')).toBe(true)
    expect(isProMode('source')).toBe(true)
  })
})
