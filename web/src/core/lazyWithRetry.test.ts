import { describe, expect, it } from 'vitest'
import { isDynamicImportError } from './lazyWithRetry'

describe('web/src/core/lazyWithRetry', () => {
  it('detects Vite / Rollup / Safari stale dynamic import chunk errors accurately', () => {
    expect(
      isDynamicImportError(
        new TypeError('Failed to fetch dynamically imported module: https://codecv.zalize.com/assets/DocsPage-CSEmVmM0.js'),
      ),
    ).toBe(true)
    expect(isDynamicImportError(new Error('Importing a module script failed.'))).toBe(true)
    expect(isDynamicImportError(new Error('Loading chunk 42 failed'))).toBe(true)
    expect(isDynamicImportError(new Error('Unable to preload CSS for /assets/foo.css'))).toBe(true)
    expect(isDynamicImportError(new Error('Normal application logic error'))).toBe(false)
    expect(isDynamicImportError(null)).toBe(false)
  })
})
