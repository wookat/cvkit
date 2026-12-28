import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import catalog from '../web/src/features/templates/catalog.json'
import { markdownToHTML } from './mth'
import {
  adaptMarkdownToArchetype,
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

describe('shared/resumeBlocks bidirectional lossless engine (265 flagship templates)', () => {
  it('round-trips ALL 265 template seeds byte-identically when untouched and produces ZERO raw fallback sections', () => {
    const ids = Object.keys(catalog)
    expect(ids).toHaveLength(265)

    for (const id of ids) {
      const md = readSeedMd(id)
      const doc = parseMarkdownToBlocks(md)

      // 1. 100% byte-identical round-trip when untouched
      expect(serializeBlocksToMarkdown(doc), `untouched round-trip mismatch on ${id}`).toBe(md)

      // 2. Zero raw fallback blocks across all 200 templates
      expect(
        doc.sections.every(s => s.kind !== 'raw'),
        `unexpected raw fallback section on ${id}: ${JSON.stringify(doc.sections.filter(s => s.kind === 'raw').map(s => s.title))}`,
      ).toBe(true)

      // 3. Every template extracts a non-empty header name and at least 1 section
      expect(doc.header.name.trim().length, `empty header name on ${id}`).toBeGreaterThan(0)
      expect(doc.sections.length, `no sections parsed on ${id}`).toBeGreaterThanOrEqual(1)
    }

    // Spot-check all 6 pure languages (zh, en, ja, ko, de, fr) & diverse envelopes (split-page, sidebar-rows, main-wrap, standard)
    for (const id of [
      'fg_26_cn_tech_senior',
      'fg_01_ivy_classic',
      'fg_181_ja_shokumu_swe',
      'fg_189_ko_backend_swe',
      'fg_195_de_automotive_eng',
      'fg_198_fr_luxury_brand',
      'fg_201_cn_sidebar_dark_tech',
      'fg_207_cn_banner_split_exec',
      'fg_218_en_swiss_marginalia_uk',
      'fg_223_ja_rirekisho_jis_grad',
      'fg_229_ko_profile_table_swe',
      'fg_233_de_lebenslauf_it',
      'fg_237_fr_cv_moderne_tech',
    ]) {
      const d = parseMarkdownToBlocks(readSeedMd(id))
      expect(d.header.name.trim().length, `missing name on ${id}`).toBeGreaterThan(1)
      expect(d.sections.length, `missing sections on ${id}`).toBeGreaterThanOrEqual(3)
    }

    const doc27 = parseMarkdownToBlocks(readSeedMd('fg_27_cn_architect'))
    expect(doc27.sections.some(s => s.kind === 'table')).toBe(true)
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
    const initialEduCount = edu.entries!.length
    expect(initialEduCount).toBeGreaterThanOrEqual(1)
    expect(edu.entries![0].layout).toBe('3col')
    expect(edu.entries![0].badges.length).toBeGreaterThanOrEqual(1)

    // Edit entry #0 layout 3col -> 2col and add an entry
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
    expect(outMd).toContain('**哈尔滨工业大学 · 机械硕士**')
    expect(outMd).not.toContain('****')
    expect(outMd).toContain('**慕尼黑工业大学** `QS30`')
    expect(outMd).toContain('::: cols 50L 50L')

    // Re-parse edited output & render through MTH cleanly
    const reparsed = parseMarkdownToBlocks(outMd)
    expect(reparsed.sections.find(s => s.title === '教育背景')?.entries).toHaveLength(initialEduCount + 1)
    expect(reparsed.sections.find(s => s.title.includes('专业技能'))?.listLayout).toBe('2col-grid')
    expect(markdownToHTML(outMd)).toContain('慕尼黑工业大学')

    // Table edit on flagship table template preserves cells cleanly (zero ::: leakage)
    const docTbl = parseMarkdownToBlocks(readSeedMd('fg_27_cn_architect'))
    const tblSec = docTbl.sections.find(s => s.kind === 'table')!
    expect(tblSec.table?.rows.length).toBeGreaterThanOrEqual(1)
    tblSec.dirty = true
    tblSec.table!.rows[0][0] = '测试修改 | 值'
    const outTbl = serializeBlocksToMarkdown(docTbl)
    expect(outTbl).toContain('测试修改 ｜ 值')
  })

  it('dirty-serializes ALL 265 seeds cleanly with ZERO **** double-bold and ZERO syntax leaks', () => {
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

    // Bold headlines containing · on flagships must stay in header.headline (not split into contacts)
    for (const id of ['fg_37_cn_mechanical_eng', 'fg_39_cn_civil_arch', 'fg_41_cn_law_legal', 'fg_44_cn_media_pr', 'fg_46_cn_hr_admin']) {
      const d = parseMarkdownToBlocks(readSeedMd(id))
      expect(d.header.headline.length, `missing headline on ${id}`).toBeGreaterThan(4)
      expect(d.header.headline).not.toContain('**')
    }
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

  it('losslessly adapts any resume across all 4 layout envelopes (main-wrap -> split-page -> sidebar-rows -> standard -> main-wrap)', () => {
    const startMd = readSeedMd('fg_241_cn_qiufeng_dark_swe')

    // 1. main-wrap (qiufeng) -> split-page (sidebar-dark-left)
    const asSidebar = adaptMarkdownToArchetype(startMd, 'sidebar-dark-left')
    const docSide = parseMarkdownToBlocks(asSidebar)
    expect(docSide.pageEnvelope).toBe('split-page')
    expect(docSide.header.sidebarSections?.length ?? 0).toBeGreaterThanOrEqual(2)
    expect(docSide.sections.length).toBeGreaterThanOrEqual(1)
    expect(docSide.sections.every(s => s.kind !== 'raw')).toBe(true)
    expect(docSide.header.structuralMeta?.outerColArgs).toBeUndefined()
    expect(asSidebar).toContain('极光汇付科技')
    expect(asSidebar).toContain('南京理工大学')
    expect(asSidebar).not.toContain('****')

    // 2. split-page -> sidebar-rows (authority-framed)
    const asRows = adaptMarkdownToArchetype(asSidebar, 'authority-framed')
    const docRows = parseMarkdownToBlocks(asRows)
    expect(docRows.pageEnvelope).toBe('sidebar-rows')
    expect(docRows.header.sidebarSections).toBeUndefined()
    expect(docRows.sections.length).toBeGreaterThanOrEqual(4)
    expect(docRows.sections.every(s => s.kind !== 'raw')).toBe(true)
    expect(asRows).toContain('极光汇付科技')
    expect(asRows).toContain('南京理工大学')

    // 3. sidebar-rows -> standard (date-left-flow)
    const asStd = adaptMarkdownToArchetype(asRows, 'date-left-flow')
    const docStd = parseMarkdownToBlocks(asStd)
    expect(docStd.pageEnvelope).toBe('standard')
    expect(docStd.sections.length).toBeGreaterThanOrEqual(4)
    expect(docStd.sections.every(s => s.kind !== 'raw')).toBe(true)
    expect(asStd).toContain('极光汇付科技')

    // 4. standard -> main-wrap (qiufeng-banner-split): experience sits in Module 1
    const backQiufeng = adaptMarkdownToArchetype(asStd, 'qiufeng-banner-split')
    const docQ = parseMarkdownToBlocks(backQiufeng)
    expect(docQ.pageEnvelope).toBe('main-wrap')
    expect(docQ.sections[0].title).toMatch(/工作|经历/)
    expect(backQiufeng).toContain('极光汇付科技')
    expect(backQiufeng).toContain('南京理工大学')
  })

  it('preserves English ASCII colons on English labels and keeps parenthesized inline backticks intact', () => {
    const enMd = [
      '# Alex Chen',
      '',
      '## Projects',
      '{72L 28R} **OpenMesh** (`Go`, `eBPF`) `CNCF` || 2024 – Present',
      '- Zero-copy service mesh proxy.',
      '',
      '## Skills',
      '- **Languages:** Go, Rust, TypeScript',
      '- **Cloud:** AWS, Kubernetes',
    ].join('\n')
    const doc = parseMarkdownToBlocks(enMd)
    const projEntry = doc.sections[0].entries![0]
    expect(projEntry.cols[0]).toContain('OpenMesh (Go, eBPF)')
    expect(projEntry.badges).toEqual(['CNCF'])

    // Force dirty serialization on English Skills list -> must emit ASCII colon `:`, NOT full-width `：`
    doc.sections[1].dirty = true
    const out = serializeBlocksToMarkdown(doc)
    expect(out).toContain('**Languages:**')
    expect(out).not.toContain('Languages：')
  })
})
