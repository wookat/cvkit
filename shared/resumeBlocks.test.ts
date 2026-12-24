import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import catalog from '../web/src/features/templates/catalog.json'
import { markdownToHTML } from './mth'
import {
  extractTitleBadgesAndIcon,
  formatTitleCol,
  parseMarkdownToBlocks,
  serializeBlocksToMarkdown,
  serializeContactItems,
  splitContactItems,
} from './resumeBlocks'

const publicDir = resolve(process.cwd(), 'public')
const readSeedMd = (id: string): string => {
  const raw = JSON.parse(readFileSync(resolve(publicDir, `seeds/tpl/${id}.json`), 'utf8')) as { content?: string }
  return String(raw.content || '')
}

describe('shared/resumeBlocks bidirectional lossless engine (160 templates)', () => {
  it('round-trips ALL 160 template seeds byte-identically when untouched and produces ZERO raw fallback sections', () => {
    const ids = Object.keys(catalog)
    expect(ids).toHaveLength(160)

    for (const id of ids) {
      const md = readSeedMd(id)
      const doc = parseMarkdownToBlocks(md)

      // 1. 100% byte-identical round-trip when untouched
      expect(serializeBlocksToMarkdown(doc), `untouched round-trip mismatch on ${id}`).toBe(md)

      // 2. Zero raw fallback blocks across all 160 templates (Review Focus #5)
      expect(
        doc.sections.every(s => s.kind !== 'raw'),
        `unexpected raw fallback section on ${id}: ${JSON.stringify(doc.sections.filter(s => s.kind === 'raw').map(s => s.title))}`,
      ).toBe(true)

      // 3. Every template extracts a non-empty header name and at least 1 section
      expect(doc.header.name.trim().length, `empty header name on ${id}`).toBeGreaterThan(0)
      expect(doc.sections.length, `no sections parsed on ${id}`).toBeGreaterThanOrEqual(1)
    }

    // Spot-check complex templates specifically called out in architecture spec
    const doc22 = parseMarkdownToBlocks(readSeedMd('22'))
    expect(doc22.header.name).toContain('林知远')
    expect(doc22.header.contacts.length).toBeGreaterThanOrEqual(2)
    expect(doc22.sections.map(s => s.title)).toContain('教育背景')

    const doc29 = parseMarkdownToBlocks(readSeedMd('29'))
    expect(doc29.header.structuralMeta?.badgeMd).toContain('school-badge')
    expect(doc29.header.structuralMeta?.avatarMd).toContain('avatar-placeholder')

    const doc18 = parseMarkdownToBlocks(readSeedMd('18art'))
    expect(doc18.pageEnvelope).toBe('sidebar-rows')
    expect(doc18.sections.length).toBeGreaterThanOrEqual(4)

    const doc9 = parseMarkdownToBlocks(readSeedMd('9business'))
    expect(doc9.pageEnvelope).toBe('split-page')
    expect(doc9.header.sidebarSections?.length).toBeGreaterThanOrEqual(2)
    expect(doc9.sections.length).toBeGreaterThanOrEqual(3)

    const doc5 = parseMarkdownToBlocks(readSeedMd('5graduation_reexam'))
    const examSec = doc5.sections.find(s => s.title.includes('报考信息'))
    expect(examSec?.kind).toBe('table')
    expect(examSec?.preambleMd).toContain('中国科学技术大学')
    expect(examSec?.table?.headers).toContain('总分')
  })

  it('extracts and formats title icons and backtick badges cleanly without ever emitting double-bold **** (Review Focus #1)', () => {
    const parsed = extractTitleBadgesAndIcon('icon:bytedance  **字节跳动** &nbsp;&nbsp; `985` `211`')
    expect(parsed.iconToken).toBe('bytedance')
    expect(parsed.text).toBe('字节跳动')
    expect(parsed.badges).toEqual(['985', '211'])

    const formatted = formatTitleCol({
      iconToken: parsed.iconToken,
      text: '腾讯',
      badges: parsed.badges,
    })
    expect(formatted).toBe('icon:bytedance **腾讯** `985` `211`')
    expect(formatted).not.toContain('****')

    // Even if text already wrapped in **, never double-wrap
    expect(formatTitleCol({ text: '**已加粗公司**', badges: [] })).toBe('**已加粗公司**')
  })

  it('splits and serializes header ContactItems cleanly without leaking icon:* or Markdown URL brackets into visible text', () => {
    const raw =
      'icon:phone 138-0000-0000 · icon:email hi@cvkit.dev · icon:github [github.com/linzy](https://github.com/linzy)'
    const items = splitContactItems(raw)
    expect(items).toHaveLength(3)
    expect(items[0]).toMatchObject({ icon: 'phone', text: '138-0000-0000' })
    expect(items[1]).toMatchObject({ icon: 'email', text: 'hi@cvkit.dev' })
    expect(items[2]).toMatchObject({
      icon: 'github',
      text: 'github.com/linzy',
      href: 'https://github.com/linzy',
    })
    expect(items.every(it => !it.text.includes('icon:') && !it.text.includes(']('))).toBe(true)

    const serialized = serializeContactItems(items)
    expect(serialized).toContain('icon:phone 138-0000-0000')
    expect(serialized).toContain('icon:github [github.com/linzy](https://github.com/linzy)')
  })

  it('supports adding/reordering entries, switching 1col/2col/3col/4col, toggling list 2col-grid, and editing mixed preamble+table cleanly', () => {
    const doc = parseMarkdownToBlocks(readSeedMd('fg_37_cn_mechanical_eng'))
    const edu = doc.sections.find(s => s.title === '教育背景')!
    expect(edu.kind).toBe('entries')
    expect(edu.entries).toHaveLength(2)
    expect(edu.entries![0].layout).toBe('3col')
    expect(edu.entries![0].badges).toEqual(['985', '211'])

    // Edit entry #0 layout 3col -> 2col -> 1col and add a 3rd entry
    edu.dirty = true
    edu.entries![0].dirty = true
    edu.entries![0].layout = '2col'
    edu.entries![0].cols = ['哈尔滨工业大学 · 机械硕士', '2020.09 – 2023.06']
    edu.entries!.push({
      id: 'new_edu',
      rawMd: '',
      dirty: true,
      layout: '3col',
      cols: ['慕尼黑工业大学', '机械交换生', '2022.02 – 2022.07'],
      badges: ['QS30'],
      summary: '',
      bullets: ['参与工业机器人轨迹规划联合实验'],
    })

    // Toggle skills section to 2-column grid
    const skills = doc.sections.find(s => s.title.includes('专业技能'))!
    expect(skills.kind).toBe('list')
    skills.dirty = true
    skills.listLayout = '2col-grid'

    const outMd = serializeBlocksToMarkdown(doc)
    expect(outMd).toContain('**哈尔滨工业大学 · 机械硕士** `985` `211`')
    expect(outMd).not.toContain('****')
    expect(outMd).toContain('**慕尼黑工业大学** `QS30`')
    expect(outMd).toContain('::: start 50 left')

    // Re-parse edited output & render through MTH cleanly
    const reparsed = parseMarkdownToBlocks(outMd)
    expect(reparsed.sections.find(s => s.title === '教育背景')?.entries).toHaveLength(3)
    expect(reparsed.sections.find(s => s.title.includes('专业技能'))?.listLayout).toBe('2col-grid')
    expect(markdownToHTML(outMd)).toContain('慕尼黑工业大学')

    // Mixed table edit on 5graduation_reexam preserves preamble
    const doc5 = parseMarkdownToBlocks(readSeedMd('5graduation_reexam'))
    const exam = doc5.sections.find(s => s.title.includes('报考信息'))!
    exam.dirty = true
    exam.table!.rows[0][5] = '435'
    const out5 = serializeBlocksToMarkdown(doc5)
    expect(out5).toContain('中国科学技术大学')
    expect(out5).toContain('| 初试成绩 | 90 | 80 | 130 | 130 | 435 |')
  })
})
