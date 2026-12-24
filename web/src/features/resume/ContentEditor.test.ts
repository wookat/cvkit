import { readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { unwrapDirectives, wrapDirectives, writebackStandardMd } from './ContentEditor'
import { filterSlashCommands } from './slashCommands'

describe('ContentEditor visual multi-column directives & slash commands', () => {
  it('promotes simple 2-4 column blocks to cvcols cards and round-trips losslessly', () => {
    const md = `# Alex Chen

## Experience
::: start 50 left
**Stripe — Staff Engineer**
::: 25 center
San Francisco
::: 25 right
Jan 2022 – Present
::: end
- Led high-throughput ledger pipelines.`

    const wrapped = wrapDirectives(md)
    expect(wrapped).toContain('```cvcols')
    expect(wrapped).toContain('::: start 50 left')

    const restored = unwrapDirectives(wrapped)
    expect(restored).not.toContain('```cvcols')
    expect(restored).toContain('::: start 50 left')
    expect(restored).toContain('::: 25 right')
    expect(restored).toContain('::: end')

    const written = writebackStandardMd(md, wrapped)
    expect(written).toContain('::: start 50 left')
    expect(written).toContain('**Stripe — Staff Engineer**')
    expect(written).toContain('Led high-throughput ledger pipelines.')
  })

  it('keeps nested blocks, headStart/mainStart, avatar blocks, and H2 sidebar blocks as cvdir pills', () => {
    const nested = `::: start
::: headStart
# Name
::: headEnd
:::
## Work
::: end`
    const wrapped = wrapDirectives(nested)
    expect(wrapped).not.toContain('```cvcols')
    expect(wrapped).toContain('```cvdir')

    const withImg = `::: start 76 left
# 林知远
::: 24 right
![个人头像](/images/avatar-placeholder.svg)
::: end`
    const wrappedImg = wrapDirectives(withImg)
    expect(wrappedImg).not.toContain('```cvcols')
    expect(wrappedImg).toContain('```cvdir')
  })

  it('preserves all 160 template seeds cleanly through wrapDirectives -> unwrapDirectives -> writebackStandardMd', () => {
    const seedDir = resolve(process.cwd(), 'public/seeds/tpl')
    const files = readdirSync(seedDir).filter(f => f.endsWith('.json'))
    expect(files.length).toBeGreaterThanOrEqual(160)

    for (const file of files) {
      const data = JSON.parse(readFileSync(resolve(seedDir, file), 'utf8')) as { content?: string }
      const src = String(data.content || '')
      if (!src.trim()) continue
      const wrapped = wrapDirectives(src)
      const roundTripped = writebackStandardMd(src, wrapped)
      expect(roundTripped, `template ${file} should never leak cvcols/cvdir fences`).not.toContain('```cvcols')
      expect(roundTripped, `template ${file} should never leak cvdir fences`).not.toContain('```cvdir')
      // Every ::: start count must be balanced and preserved
      const origStarts = (src.match(/^:::\s*start\b/gim) ?? []).length
      const outStarts = (roundTripped.match(/^:::\s*start\b/gim) ?? []).length
      expect(outStarts, `template ${file} start count`).toBe(origStarts)
    }
  })

  it('filters slash commands by Chinese, pinyin, and English keywords', () => {
    expect(filterSlashCommands('').length).toBeGreaterThanOrEqual(10)
    expect(filterSlashCommands('sanlan').some(c => c.id === 'slash-3col')).toBe(true)
    expect(filterSlashCommands('jiaoyu').some(c => c.id === 'slash-edu')).toBe(true)
    expect(filterSlashCommands('table').some(c => c.id === 'slash-table')).toBe(true)
    expect(filterSlashCommands('电话').some(c => c.id === 'slash-icon-phone')).toBe(true)
    expect(filterSlashCommands('github').some(c => c.id === 'slash-icon-github')).toBe(true)
  })
})
