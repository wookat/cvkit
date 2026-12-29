import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { TPL_IDS, TPL_SET } from '../../../../functions/_catalog'
import { OCCUPATIONS } from '../../../../functions/_seo/data'
import { TEMPLATE_LANG_CODES, type CatalogEntry } from '../../../../shared/templateCatalogMeta'
import catalogJson from '../templates/catalog.json'

const CATALOG = catalogJson as unknown as Record<string, CatalogEntry>

describe('275-Flagship proprietary templates, WebP covers, SEO alignment & asset hygiene', () => {
  it('enforces exact 275 1:1 alignment across catalog.json, TPL_IDS, CSS skins, seeds, atsTier, and true RIFF/WEBP covers', () => {
    const catalogIds = Object.keys(CATALOG).sort()
    const sortedTplIds = [...TPL_IDS].sort()
    expect(catalogIds).toHaveLength(275)
    expect(sortedTplIds).toEqual(catalogIds)

    const cssDir = resolve(process.cwd(), 'public/css')
    const tplDir = resolve(process.cwd(), 'public/seeds/tpl')
    const coverDir = resolve(process.cwd(), 'public/covers')

    const allCssFiles = readdirSync(cssDir).filter(f => f.endsWith('.css')).sort()
    expect(allCssFiles.includes('style_plain.css')).toBe(true)
    const cssFiles = allCssFiles.filter(f => f !== 'style_plain.css')
    const seedFiles = readdirSync(tplDir).filter(f => f.endsWith('.json')).sort()
    const coverFiles = readdirSync(coverDir).filter(f => f.endsWith('.webp')).sort()

    expect(cssFiles).toHaveLength(275)
    expect(seedFiles).toHaveLength(275)
    expect(coverFiles).toHaveLength(275)

    const langSet = new Set<string>(TEMPLATE_LANG_CODES)
    const contentSet = new Set<string>()
    const importantFiles: string[] = []
    const mmFiles: string[] = []
    const badCovers: string[] = []
    const dotBarFiles: string[] = []
    const SKILL_DOT_BAR_RE = /[●○★☆▓▒]{3,}/

    for (const id of catalogIds) {
      const meta = CATALOG[id]
      expect(id.startsWith('fg_'), `non-flagship id ${id}`).toBe(true)
      expect(meta.tier, `${id} tier must be flagship`).toBe('flagship')
      expect(langSet.has(meta.lang), `${id} invalid lang ${meta.lang}`).toBe(true)
      expect(['strict', 'compatible', 'visual'], `${id} missing valid atsTier`).toContain(meta.atsTier)
      expect(meta.ats, `${id} ats boolean must match atsTier !== 'visual'`).toBe(meta.atsTier !== 'visual')
      expect(['S', 'A', 'B'], `${id} missing valid qualityTier`).toContain(meta.qualityTier)
      if (meta.lang === 'en' || meta.lang === 'de' || meta.lang === 'fr') {
        expect(meta.font ?? '', `${id} non-CJK template must not declare Noto Serif SC`).not.toMatch(/Noto\s+Serif\s+SC/i)
      }

      const cssPath = join(cssDir, `style_${id}.css`)
      const seedPath = join(tplDir, `${id}.json`)
      const coverPath = join(coverDir, `cv-${id.replace(/_/g, '-')}.webp`)

      expect(existsSync(cssPath), `missing css for ${id}`).toBe(true)
      expect(existsSync(seedPath), `missing seed for ${id}`).toBe(true)
      expect(existsSync(coverPath), `missing cover for ${id}`).toBe(true)

      const cssTxt = readFileSync(cssPath, 'utf8')
      if (/!important/i.test(cssTxt)) importantFiles.push(id)
      if (/\d+(?:\.\d+)?mm\b/i.test(cssTxt)) mmFiles.push(id)

      const seedObj = JSON.parse(readFileSync(seedPath, 'utf8')) as { content?: string }
      const md = String(seedObj.content || '').trim()
      expect(md.length, `short seed content on ${id}`).toBeGreaterThan(200)
      expect(contentSet.has(md), `duplicate seed content on ${id}`).toBe(false)
      contentSet.add(md)
      if (SKILL_DOT_BAR_RE.test(md)) dotBarFiles.push(id)

      const hdr = readFileSync(coverPath).subarray(0, 12)
      const isTrueWebp = hdr.subarray(0, 4).toString('ascii') === 'RIFF' && hdr.subarray(8, 12).toString('ascii') === 'WEBP'
      if (!isTrueWebp) badCovers.push(id)
    }

    expect(importantFiles, `CSS with !important: ${importantFiles.join(', ')}`).toEqual([])
    expect(mmFiles, `CSS with hardcoded mm: ${mmFiles.join(', ')}`).toEqual([])
    expect(dotBarFiles, `Seeds with Unicode dot/star skill bars: ${dotBarFiles.join(', ')}`).toEqual([])
    expect(badCovers, `Fake/non-RIFF WebP covers: ${badCovers.join(', ')}`).toEqual([])
  })

  it('enforces zero legacy brand leaks, clean visual assets, and 100% valid SEO template IDs', () => {
    const tplDir = resolve(process.cwd(), 'public/seeds/tpl')
    const files = readdirSync(tplDir).filter(f => f.endsWith('.json'))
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

    for (const occ of OCCUPATIONS) {
      for (const tplId of occ.templates) {
        expect(TPL_SET.has(tplId), `SEO occupation ${occ.slug} references missing template ${tplId}`).toBe(true)
      }
      expect(TPL_SET.has(occ.example.tpl), `SEO occupation ${occ.slug} example.tpl missing: ${occ.example.tpl}`).toBe(true)
    }
  })
})
