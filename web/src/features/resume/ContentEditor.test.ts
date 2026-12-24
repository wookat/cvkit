import { readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { unwrapDirectives, wrapDirectives, writebackStandardMd } from './ContentEditor'
import { filterSlashCommands } from './slashCommands'

describe('ContentEditor CVMD 1.0 visual multi-column directives & slash commands', () => {
  it('promotes CVMD 1.0 single-line || rows and ::: cols blocks to cvcols cards and round-trips losslessly', () => {
    const md = `::: header
# Alex Chen
:mail: alex@example.com · :github: [github.com/alex](https://github.com/alex)
:::

## Experience
{50L 25C 25R} **Stripe — Staff Engineer** || San Francisco || Jan 2022 – Present
- Led high-throughput ledger pipelines.

::: cols 68L 32R
**Figma** — Senior Engineer
|||
Jul 2019 – Dec 2021
:::
- Built ==canvas==(#e7f3f8) and [design tokens]{#d44c47}.`

    const wrapped = wrapDirectives(md)
    expect(wrapped).toContain('```cvcols\n{50L 25C 25R} **Stripe — Staff Engineer** || San Francisco || Jan 2022 – Present\n```')
    expect(wrapped).toContain('```cvcols\n::: cols 68L 32R')
    expect(wrapped).toContain('```cvdir\n::: header\n```')

    const restored = unwrapDirectives(wrapped)
    expect(restored).not.toContain('```cvcols')
    expect(restored).not.toContain('```cvdir')
    expect(restored).toContain('{50L 25C 25R} **Stripe — Staff Engineer** || San Francisco || Jan 2022 – Present')
    expect(restored).toContain('::: cols 68L 32R')

    const written = writebackStandardMd(md, wrapped)
    expect(written).toContain('{50L 25C 25R} **Stripe — Staff Engineer** || San Francisco || Jan 2022 – Present')
    expect(written).toContain('::: header')
    expect(written).toContain('::: cols 68L 32R')
    expect(written).toContain('==canvas==(#e7f3f8)')
    expect(written).toContain('[design tokens]{#d44c47}')
  })

  it('unescapes Remark-escaped CVMD syntax without touching inline code or code fences', () => {
    const escaped = [
      '负责 \\[核心系统]{#d44c47} 与 \\==高性能==(#e7f3f8) 优化',
      '行内代码示例 `\\[保留]{#fff}` 不可修改',
      '```md',
      '\\[代码块保留]{#000}',
      '```',
    ].join('\n')
    const out = unwrapDirectives(escaped)
    expect(out).toContain('负责 [核心系统]{#d44c47} 与 ==高性能==(#e7f3f8) 优化')
    expect(out).toContain('`\\[保留]{#fff}`')
    expect(out).toContain('\\[代码块保留]{#000}')
  })

  it('keeps nested blocks, ::: header/main, avatar blocks, and H2 sidebar blocks as cvdir frames', () => {
    const nested = `::: cols
::: header
# Name
:::
|||
## Work
:::`
    const wrapped = wrapDirectives(nested)
    expect(wrapped).not.toContain('```cvcols')
    expect(wrapped).toContain('```cvdir\n::: cols\n```')
    expect(wrapped).toContain('```cvdir\n|||\n```')

    const withImg = `::: cols 76L 24R
# 林知远
|||
![个人头像](/images/avatar-placeholder.svg)
:::`
    const wrappedImg = wrapDirectives(withImg)
    expect(wrappedImg).not.toContain('```cvcols')
    expect(wrappedImg).toContain('```cvdir\n::: cols 76L 24R\n```')
    expect(wrappedImg).toContain('```cvdir\n|||\n```')
  })

  it('preserves all 160 CVMD 1.0 template seeds cleanly through wrapDirectives -> unwrapDirectives -> writebackStandardMd', () => {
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
      // Every ::: open/close count must be balanced and preserved
      const origDirs = (src.match(/^:::/gm) ?? []).length
      const outDirs = (roundTripped.match(/^:::/gm) ?? []).length
      expect(outDirs, `template ${file} directive count`).toBe(origDirs)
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
