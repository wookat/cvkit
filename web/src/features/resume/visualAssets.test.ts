import { existsSync, readFileSync, statSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const EXPECTED_AVATARS = [
  'campus-f',
  'campus-m',
  'tech-m',
  'tech-f',
  'corporate-m',
  'corporate-f',
  'executive-m',
  'executive-f',
  'medical-f',
  'edu-f',
  'creative-f',
  'craft-m',
] as const

describe('Original visual studio avatars, placeholder SVGs and self-hosted multi-language fonts', () => {
  it('provides 12 real WebP studio portraits under public/images/avatars/', () => {
    for (const name of EXPECTED_AVATARS) {
      const full = resolve(process.cwd(), `public/images/avatars/${name}.webp`)
      expect(existsSync(full), `missing avatar ${name}.webp`).toBe(true)
      const bytes = readFileSync(full)
      expect(bytes.subarray(0, 4).toString('ascii'), `${name}.webp RIFF header`).toBe('RIFF')
      expect(bytes.subarray(8, 12).toString('ascii'), `${name}.webp WEBP header`).toBe('WEBP')
      expect(statSync(full).size, `${name}.webp size <= 60KB`).toBeLessThanOrEqual(60_000)
    }
  })

  it('provides redesigned vector avatar and school badge placeholders', () => {
    const avatarSvg = readFileSync(resolve(process.cwd(), 'public/images/avatar-placeholder.svg'), 'utf8')
    const badgeSvg = readFileSync(resolve(process.cwd(), 'public/images/school-badge-placeholder.svg'), 'utf8')
    expect(avatarSvg).toContain('<svg')
    expect(avatarSvg).toContain('linearGradient')
    expect(badgeSvg).toContain('<svg')
    expect(badgeSvg).toContain('linearGradient')
  })

  it('self-hosts Noto Sans JP, Noto Sans KR, and Inter font slices with zero missing files or dead iconfonts', () => {
    const css = readFileSync(resolve(process.cwd(), 'public/fonts/resume-fonts.css'), 'utf8')
    expect(css).toContain("font-family: 'Noto Sans JP'")
    expect(css).toContain("font-family: 'Noto Sans KR'")
    expect(css).toContain("font-family: 'Inter'")

    const sliceUrls = [...css.matchAll(/url\((['"]?)(\/fonts\/slices\/[^)'"]+)\1\)/g)].map(m => m[2])
    expect(sliceUrls.length).toBeGreaterThan(100)
    const missing = sliceUrls.filter(u => !existsSync(resolve(process.cwd(), 'public', u.slice(1))))
    expect(missing, `Missing font slices: ${missing.slice(0, 5).join(', ')}`).toEqual([])

    expect(existsSync(resolve(process.cwd(), 'public/fonts/codecv-iconfont.ttf'))).toBe(false)
    expect(existsSync(resolve(process.cwd(), 'public/fonts/codecv-iconfont.woff2'))).toBe(false)
    expect(existsSync(resolve(process.cwd(), 'public/fonts/face-iconfont.css'))).toBe(false)
    expect(existsSync(resolve(process.cwd(), 'public/fonts/face-iconfont-400.css'))).toBe(false)
  })
})
