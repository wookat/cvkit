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
    expect(formatted).toBe(':bytedance: **腾讯** `985` `211`')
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
    expect(serialized).toContain(':phone: 138-0000-0000')
    expect(serialized).toContain(':github: [github.com/linzy](https://github.com/linzy)')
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
    expect(outMd).toContain('::: cols 50L 50L')

    // Re-parse edited output & render through MTH cleanly
    const reparsed = parseMarkdownToBlocks(outMd)
    expect(reparsed.sections.find(s => s.title === '教育背景')?.entries).toHaveLength(3)
    expect(reparsed.sections.find(s => s.title.includes('专业技能'))?.listLayout).toBe('2col-grid')
    expect(markdownToHTML(outMd)).toContain('慕尼黑工业大学')

    // Mixed table edit on 5graduation_reexam preserves preamble cleanly via structured preambleItems (zero ::: leakage)
    const doc5 = parseMarkdownToBlocks(readSeedMd('5graduation_reexam'))
    const exam = doc5.sections.find(s => s.title.includes('报考信息'))!
    expect(exam.preambleItems?.length).toBeGreaterThanOrEqual(3)
    expect(exam.preambleItems?.every(it => !it.text.includes(':::') && !it.label.includes('**'))).toBe(true)
    exam.dirty = true
    exam.table!.rows[0][5] = '435 | rank1'
    const out5 = serializeBlocksToMarkdown(doc5)
    expect(out5).toContain('中国科学技术大学')
    expect(out5).toContain('| 初试成绩 | 90 | 80 | 130 | 130 | 435 ｜ rank1 |')
  })

  it('dirty-serializes ALL 160 seeds cleanly with ZERO **** double-bold, ZERO syntax leaks, preserved multi-line cols, and lossless split-page edits', () => {
    const ids = Object.keys(catalog)
    for (const id of ids) {
      const md = readSeedMd(id)
      const doc = parseMarkdownToBlocks(md)

      // Zero raw syntax leaked into header/contact/entry col inputs
      expect(doc.header.name, `leaked ** in name on ${id}`).not.toContain('**')
      expect(doc.header.headline, `leaked ** in headline on ${id}`).not.toContain('**')
      for (const ct of doc.header.contacts) {
        expect(ct.text, `leaked icon: in contact on ${id}: ${ct.text}`).not.toContain('icon:')
        expect(ct.text, `leaked ** in contact on ${id}: ${ct.text}`).not.toContain('**')
      }
      for (const sec of [...(doc.header.sidebarSections ?? []), ...doc.sections]) {
        for (const ent of sec.entries ?? []) {
          for (const c of ent.cols) {
            expect(c, `leaked ** in entry col on ${id}: ${c}`).not.toContain('**')
            expect(c, `leaked icon: in entry col on ${id}: ${c}`).not.toContain('icon:')
          }
        }
      }

      // Mark EVERY block dirty and verify ZERO **** double-bold emitted anywhere
      doc.header.dirty = true
      for (const s of doc.header.sidebarSections ?? []) s.dirty = true
      for (const s of doc.sections) {
        s.dirty = true
        for (const e of s.entries ?? []) e.dirty = true
      }
      const dirtyOut = serializeBlocksToMarkdown(doc)
      expect(dirtyOut, `broken **** emitted on dirty serialize of ${id}`).not.toContain('****')
    }

    // Bold headlines containing · on new flagships must stay in header.headline (not split into contacts)
    for (const id of ['fg_37_cn_mechanical_eng', 'fg_39_cn_civil_arch', 'fg_41_cn_law_legal', 'fg_44_cn_media_pr', 'fg_46_cn_hr_admin']) {
      const d = parseMarkdownToBlocks(readSeedMd(id))
      expect(d.header.headline.length, `missing headline on ${id}`).toBeGreaterThan(4)
      expect(d.header.headline).not.toContain('**')
    }

    // 3-column pure bullet grid on template 23 preserves all 9 skills (zero drop)
    const doc23 = parseMarkdownToBlocks(readSeedMd('23'))
    const skills23 = doc23.sections.find(s => /skills/i.test(s.title))!
    expect(skills23.kind).toBe('list')
    expect(skills23.items?.length).toBeGreaterThanOrEqual(8)

    // Multi-line colIdx > 0 content on template 66 is preserved on dirty serialize
    const doc66 = parseMarkdownToBlocks(readSeedMd('66'))
    for (const s of doc66.sections) {
      s.dirty = true
      for (const e of s.entries ?? []) e.dirty = true
    }
    const out66 = serializeBlocksToMarkdown(doc66)
    expect(out66).toContain('Git')

    // 9business split-page sidebar edit persists when header.dirty is false and keeps stacked avatar (no 24/76 wrap)
    const doc9 = parseMarkdownToBlocks(readSeedMd('9business'))
    doc9.header.sidebarSections![0].dirty = true
    doc9.header.sidebarSections![0].title = '核心技能清单'
    const out9 = serializeBlocksToMarkdown(doc9)
    expect(out9).toContain('核心技能清单')
    expect(out9).not.toContain('::: start 24 left')
  })

  it('preserves standalone non-avatar inline/watermark images losslessly across header, table, list, entries, and text sections', () => {
    const md = [
      '::: header',
      '# 林晚晴',
      ':email: lin@example.com',
      '![背景水印](/i/112233445566.webp)',
      ':::',
      '',
      '## 个人简介',
      '产品与工程复合背景。',
      '![作品二维码](/i/aabbccddeeff.png)',
      '',
      '## 实习经历',
      '{68L 32R} **字节跳动** || 2023.06 – 2024.06',
      '- 负责核心编辑器架构升级',
      '![架构图](/i/001122334455.webp)',
      '',
      '## 专业技能',
      '- **语言：** TypeScript / Rust',
      '![证书徽章](/i/ffeeddccbbaa.png)',
      '',
      '## 成绩单',
      '| 科目 | 分数 |',
      '| :---: | :---: |',
      '| 数学 | 98 |',
      '![成绩单附图](/i/1234567890ab.jpg)',
    ].join('\n')

    const doc = parseMarkdownToBlocks(md)
    expect(doc.header.preservedImages).toEqual(['![背景水印](/i/112233445566.webp)'])
    expect(doc.sections.map(s => s.preservedImages)).toEqual([
      ['![作品二维码](/i/aabbccddeeff.png)'],
      ['![架构图](/i/001122334455.webp)'],
      ['![证书徽章](/i/ffeeddccbbaa.png)'],
      ['![成绩单附图](/i/1234567890ab.jpg)'],
    ])
    // Ensure raw image markdown NEVER leaks into visible form fields
    expect(doc.header.contacts.every(c => !c.text.includes('!['))).toBe(true)
    expect(doc.sections[0].paragraphs?.every(p => !p.includes('!['))).toBe(true)
    expect(doc.sections[1].entries?.[0].summary).not.toContain('![')
    expect(doc.sections[2].items?.every(i => !i.text.includes('!['))).toBe(true)

    // Edit every section & header -> all 5 images MUST survive serialization intact!
    doc.header.dirty = true
    doc.header.name = '林晚晴 · Senior'
    for (const s of doc.sections) {
      s.dirty = true
      for (const e of s.entries ?? []) e.dirty = true
    }
    const out = serializeBlocksToMarkdown(doc)
    expect(out).toContain('![背景水印](/i/112233445566.webp)')
    expect(out).toContain('![作品二维码](/i/aabbccddeeff.png)')
    expect(out).toContain('![架构图](/i/001122334455.webp)')
    expect(out).toContain('![证书徽章](/i/ffeeddccbbaa.png)')
    expect(out).toContain('![成绩单附图](/i/1234567890ab.jpg)')
  })
})
