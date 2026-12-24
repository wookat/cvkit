import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

describe('Proprietary template CSS, seeds, and static asset hygiene', () => {
  it('enforces zero !important and zero hardcoded mm units across all template CSS skins', () => {
    const cssDir = resolve(process.cwd(), 'public/css')
    const files = readdirSync(cssDir).filter(f => f.endsWith('.css'))
    expect(files.length).toBeGreaterThanOrEqual(114)
    const importantFiles: string[] = []
    const mmFiles: string[] = []
    for (const f of files) {
      const txt = readFileSync(join(cssDir, f), 'utf8')
      if (/!important/i.test(txt)) importantFiles.push(f)
      if (/\d+(?:\.\d+)?mm\b/i.test(txt)) mmFiles.push(f)
    }
    expect(importantFiles, `CSS with !important: ${importantFiles.join(', ')}`).toEqual([])
    expect(mmFiles, `CSS with hardcoded mm: ${mmFiles.join(', ')}`).toEqual([])
  })

  it('enforces zero legacy open-source brand strings in template seeds and zero Ali iconfont files', () => {
    const tplDir = resolve(process.cwd(), 'public/seeds/tpl')
    const files = readdirSync(tplDir).filter(f => f.endsWith('.json'))
    expect(files.length).toBeGreaterThanOrEqual(114)
    const legacyBrandFiles: string[] = []
    for (const f of files) {
      const txt = readFileSync(join(tplDir, f), 'utf8')
      if (/codecv|acmenlei|小C/i.test(txt)) legacyBrandFiles.push(f)
    }
    expect(legacyBrandFiles, `Seeds with legacy CodeCV strings: ${legacyBrandFiles.join(', ')}`).toEqual([])
    expect(existsSync(resolve(process.cwd(), 'public/fonts/iconfont.woff2'))).toBe(false)
    expect(existsSync(resolve(process.cwd(), 'public/fonts/iconfont.ttf'))).toBe(false)
    expect(existsSync(resolve(process.cwd(), 'public/images/avatar-placeholder.svg'))).toBe(true)
    expect(existsSync(resolve(process.cwd(), 'public/images/school-badge-placeholder.svg'))).toBe(true)
  })
})
