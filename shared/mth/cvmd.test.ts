import { describe, expect, it } from 'vitest'
import { parseHTML } from 'linkedom/worker'
import { markdownToHTML } from './index'
import { convertResumeDOM } from './render'
import { ICON_ALIAS_COUNT, ICON_GALLERY_ITEMS, ICON_GLYPH_COUNT, ICON_NAME_SET } from './icons'
import { parseSingleLineCols } from './utils/index'
import { hasLegacyCodeCvSyntax, migrateLegacyCodeCvMd } from '../cvmdMigrate'

describe('CVMD 1.0 parser (shared/mth) & legacy migrator', () => {
  it('exposes accurate icon whitelist & gallery metadata', () => {
    expect(ICON_NAME_SET.has('email')).toBe(true)
    expect(ICON_NAME_SET.has('github')).toBe(true)
    expect(ICON_NAME_SET.has('spark')).toBe(true)
    expect(ICON_NAME_SET.has('not_a_real_icon')).toBe(false)
    expect(ICON_GLYPH_COUNT).toBeGreaterThanOrEqual(20)
    expect(ICON_ALIAS_COUNT).toBe(ICON_NAME_SET.size)
    expect(ICON_GALLERY_ITEMS.length).toBeGreaterThanOrEqual(20)
  })

  it('parses single-line || columns with optional {68L 32R}, escapes, and zero block-prefix false positives', () => {
    // Plain A || B must NOT inject inline width (preserves 160 skins justify-between parity)
    const plain = markdownToHTML('**字节跳动** || 2022.06 – 2024.08', { sourceMap: true })
    expect(plain).toContain('<div class="flex-layout">')
    expect(plain).toContain('data-md-line="0"')
    expect(plain).toContain('data-md-flex-col="0"')
    expect(plain).toContain('data-md-flex-col="1"')
    expect(plain).not.toContain('width:')

    // Explicit {68L 32R} injects exact width & text-align
    const sized = markdownToHTML('{68L 32R} **清华大学** || 2020.09 – 2024.06')
    expect(sized).toContain('style="width:68%;text-align:left"')
    expect(sized).toContain('style="width:32%;text-align:right"')

    // 3 and 4 columns work
    const three = parseSingleLineCols('{46L 30C 24R} **Stripe** || Staff SWE || 2022–Now')
    expect(three?.cols).toEqual(['**Stripe**', 'Staff SWE', '2022–Now'])
    expect(three?.widths).toEqual([46, 30, 24])
    expect(three?.aligns).toEqual(['left', 'center', 'right'])

    const four = parseSingleLineCols('A || B || C || D')
    expect(four?.cols).toEqual(['A', 'B', 'C', 'D'])
    expect(four?.widths).toBeUndefined()

    // 5 and 6 columns + J (justify) alignment work seamlessly
    const fiveJustify = parseSingleLineCols('{20J 20J 20J 20J 20J} 政治面貌 || GPA 3.9 || 六级 580 || 上海 || 随时到岗')
    expect(fiveJustify?.cols).toHaveLength(5)
    expect(fiveJustify?.aligns).toEqual(['justify', 'justify', 'justify', 'justify', 'justify'])
    const fiveHtml = markdownToHTML('{20J 20J 20J 20J 20J} 政治面貌 || GPA 3.9 || 六级 580 || 上海 || 随时到岗')
    expect(fiveHtml).toContain('style="width:20%;text-align:justify"')

    const sixCols = parseSingleLineCols('{18L 18C 16C 16C 16C 16R} C1 || C2 || C3 || C4 || C5 || C6')
    expect(sixCols?.cols).toHaveLength(6)
    expect(sixCols?.widths).toEqual([18, 18, 16, 16, 16, 16])

    // Escaped \|| renders literal || without splitting
    const escaped = markdownToHTML('熟练掌握 `&&` 与 \\|| 逻辑运算')
    expect(escaped).not.toContain('flex-layout')
    expect(escaped).toContain('||')
    expect(escaped).not.toContain('\\||')

    // || inside inline code or URL does NOT split
    expect(parseSingleLineCols('熟悉 `a || b` 与 [文档](https://a.com/?q=1||2)')).toBeNull()

    // Block prefixes NEVER trigger single-line ||
    expect(parseSingleLineCols('# 标题 || 副标题')).toBeNull()
    expect(parseSingleLineCols('- 列表项 A || B')).toBeNull()
    expect(parseSingleLineCols('1. 有序列表 A || B')).toBeNull()
    expect(parseSingleLineCols('> 引用 A || B')).toBeNull()
    expect(parseSingleLineCols('| 表格 | A || B |')).toBeNull()
    expect(parseSingleLineCols('::: cols 50L 50R')).toBeNull()
    expect(parseSingleLineCols('```ts')).toBeNull()
  })

  it('parses unified single-stack ::: header / ::: main / ::: cols + ||| + ::: including 3-level nesting', () => {
    const md = [
      '::: cols 32L 68L',
      '::: header',
      '# 林晚晴',
      '![头像](/i/a8f20c94e1b7.webp)',
      ':::',
      '### 联系方式',
      '- :phone: 138-0000-0000',
      '|||',
      '::: main',
      '## 教育背景',
      '{65L 35R} **清华大学** || 2020.09 – 2024.06',
      '::: cols 50L 50R',
      '- 课程 A',
      '|||',
      '- 课程 B',
      ':::',
      ':::',
      ':::',
    ].join('\n')

    const { document } = parseHTML('<!doctype html><html><body></body></html>')
    const dom = convertResumeDOM(md, document as unknown as Document, { sourceMap: true })
    expect(dom.querySelectorAll('.flex-layout').length).toBe(3) // outer cols + inner 1-line || + inner block cols
    expect(dom.querySelectorAll('.head-layout').length).toBe(1)
    expect(dom.querySelectorAll('.main-layout').length).toBe(1)
    expect(dom.querySelectorAll('.resume-module').length).toBe(1)
    expect(dom.querySelector('h1')?.textContent).toBe('林晚晴')
    expect(dom.querySelector('img')?.getAttribute('src')).toBe('/i/a8f20c94e1b7.webp')
    expect(dom.querySelector('.head-layout p p')).toBeNull()
  })

  it('runs 7-step code-shielded inline pipeline without false positives on code, URLs, timestamps, or tech IDs', () => {
    // Inline code shields ==, :icon:, [color]{#hex}, **bold**
    const codeHtml = markdownToHTML('使用 `x == y`、`user:profile:123`、`[a]{#fff}` 与 `**raw**`')
    expect(codeHtml).toContain('<code class="single-code">x == y</code>')
    expect(codeHtml).toContain('<code class="single-code">user:profile:123</code>')
    expect(codeHtml).toContain('<code class="single-code">[a]{#fff}</code>')
    expect(codeHtml).toContain('<code class="single-code">**raw**</code>')
    expect(codeHtml).not.toContain('<svg')
    expect(codeHtml).not.toContain('font-bg')

    // Tech identifiers & timestamps outside code MUST NOT become icons
    const techHtml = markdownToHTML('依赖 org.apache:spark:3.5、user:profile:123、12:30:00、std::vector 与 [Repo](https://github.com/user:mail/app)')
    expect(techHtml).not.toContain('<svg')
    expect(techHtml).toContain('org.apache:spark:3.5')
    expect(techHtml).toContain('user:profile:123')
    expect(techHtml).toContain('12:30:00')
    expect(techHtml).toContain('std::vector')
    expect(techHtml).toContain('href="https://github.com/user:mail/app"')

    // Whitelisted :icon: works cleanly with nowrap grouping
    const iconHtml = markdownToHTML(':phone: 138-0000-0000 · :email: [a@b.com](mailto:a@b.com)')
    expect(iconHtml).toContain('class="cv-ic iconfont icon-phone"')
    expect(iconHtml).toContain('class="cv-ic iconfont icon-email"')
    expect(iconHtml).toContain('class="cv-ic-grp"')
    expect(iconHtml).toContain('<svg')

    // Non-greedy link & color & highlight on same line
    const mixed = markdownToHTML('[重点成果]{#d44c47} 与 ==核心突破==(#e7f3f8) 及 ==默认黄== 参考 [官网](https://example.com)')
    expect(mixed).toContain('<span style="color:#d44c47">重点成果</span>')
    expect(mixed).toContain('<span class="font-bg" style="background:#e7f3f8">核心突破</span>')
    expect(mixed).toContain('<span class="font-bg" style="background:#fef08a">默认黄</span>')
    expect(mixed).toContain('<a href="https://example.com">官网</a>')

    // Non-greedy multi-image line without <p><p> nesting
    const imgs = markdownToHTML('![图1](/i/a8f20c94e1b7.webp) ![图2](/i/112233445566.png)')
    expect(imgs).not.toContain('<p><p>')
    expect(imgs).toContain('src="/i/a8f20c94e1b7.webp"')
    expect(imgs).toContain('src="/i/112233445566.png"')

    // Strips legacy Milkdown-escaped \[约 X 条] back to clean [约 X 条] while shielding inline code
    const brackets = markdownToHTML('样式规则 \\[约 X 条\\]，指标提升 \\[约 X%]，代码保留 `\\[raw]`')
    expect(brackets).toContain('样式规则 [约 X 条]')
    expect(brackets).toContain('指标提升 [约 X%]')
    expect(brackets).not.toContain('\\[约')
    expect(brackets).toContain('<code class="single-code">\\[raw]</code>')
  })

  it('migrates legacy CodeCV markdown deterministically and idempotently with O(1) fast-path', () => {
    const cvmd = [
      '::: header',
      '# Alex Chen',
      ':email: alex@example.com',
      ':::',
      '## Experience',
      '**Stripe** || 2022 – Present',
    ].join('\n')
    expect(hasLegacyCodeCvSyntax(cvmd)).toBe(false)
    expect(migrateLegacyCodeCvMd(cvmd)).toBe(cvmd)

    const legacy = [
      '::: headStart',
      '::: start',
      '# 张三',
      'icon:phone 138-0000-0000 · icon:email a@b.com',
      ':::',
      '![头像](/images/avatar-placeholder.svg)',
      '::: end',
      '::: headEnd',
      '::: mainStart',
      '## 实习经历',
      '::: start',
      '**字节跳动**',
      ':::',
      '2023.06 - 2023.09',
      '::: end',
      '- 使用 !bg[React](#e7f3f8) 与 !c[TypeScript](#2563eb) 重构',
      '```md',
      '::: start',
      'icon:phone raw_in_code',
      '::: end',
      '```',
      '::: mainEnd',
    ].join('\n')

    expect(hasLegacyCodeCvSyntax(legacy)).toBe(true)
    const migrated = migrateLegacyCodeCvMd(legacy)
    expect(migrated).toContain('::: header')
    expect(migrated).toContain('::: cols')
    expect(migrated).toContain('|||')
    expect(migrated).toContain('::: main')
    expect(migrated).toContain(':phone: 138-0000-0000 · :email: a@b.com')
    expect(migrated).toContain('**字节跳动** || 2023.06 - 2023.09')
    expect(migrated).toContain('==React==(#e7f3f8)')
    expect(migrated).toContain('[TypeScript]{#2563eb}')
    // Code block untouched
    expect(migrated).toContain('icon:phone raw_in_code')
    // Strictly idempotent
    expect(migrateLegacyCodeCvMd(migrated)).toBe(migrated)
  })

  it('blocks HTML attribute injection via nested image/link, shields == inside URLs/alts, and handles [color]{#hex} || [link](url) + ||| runs', () => {
    // Critical #1: XSS attribute breakout attempt via image alt + link href
    const xssPayload =
      '![[a](/i/a8f20c94e1b7.webp)](https://x src=x onerror=alert(1) style=position:fixed;inset:0;z-index:99999 y=z)'
    const xssHtml = markdownToHTML(xssPayload)
    const { document } = parseHTML(`<!doctype html><html><body>${xssHtml}</body></html>`)
    const imgs = Array.from(document.querySelectorAll('img'))
    for (const img of imgs) {
      expect(img.getAttribute('onerror')).toBeNull()
      expect(img.getAttribute('style')).toBeNull()
    }
    expect(xssHtml).not.toContain('onerror="alert')

    // Critical #1: == inside URL or alt must NOT break out of double-quoted HTML attributes
    const eqLink = markdownToHTML('[Demo](https://example.com/?a=1==&b=2==)')
    expect(eqLink).toContain('href="https://example.com/?a=1==&amp;b=2=="')
    expect(eqLink).not.toContain('<span class="font-bg"')

    const eqAlt = markdownToHTML('![==图例==](/i/a8f20c94e1b7.webp)')
    expect(eqAlt).toContain('alt="==图例=="')
    expect(eqAlt).not.toContain('<span class="font-bg"')

    // Important #3: [color]{#hex} before || [link](url) must split into 2 columns cleanly
    const colorAndLink = parseSingleLineCols('[高级工程师]{#d44c47} 后端 || [GitHub](https://github.com/u)')
    expect(colorAndLink?.cols).toEqual(['[高级工程师]{#d44c47} 后端', '[GitHub](https://github.com/u)'])

    // Important #3: A ||| B must NOT split into ["A |", "B"]
    expect(parseSingleLineCols('A ||| B')).toBeNull()

    // GFM 1-dash centered table separator (:-:) emitted by Milkdown /table must parse cleanly as separator, not literal body text
    const milkdownTable = markdownToHTML('| Skill | Level | Years |\n| :--- | :-------- | :-: |\n| Rust | Expert | 5 |')
    expect(milkdownTable).toContain('<table>')
    expect(milkdownTable).toContain('text-align:center')
    expect(milkdownTable).not.toContain(':-:')
    expect(milkdownTable).not.toContain(':---')
  })
})
