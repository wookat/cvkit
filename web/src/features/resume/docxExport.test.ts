import mammoth from 'mammoth'
import { describe, expect, it } from 'vitest'
import { buildResumeDocxBytes, mapFontFamily } from './docxExport'

const TINY_PNG = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52, 0x00, 0x00, 0x00,
  0x01, 0x00, 0x00, 0x00, 0x01, 0x08, 0x02, 0x00, 0x00, 0x00, 0x90, 0x77, 0x53, 0xde, 0x00, 0x00, 0x00, 0x0c, 0x49,
  0x44, 0x41, 0x54, 0x08, 0xd7, 0x63, 0xf8, 0xcf, 0xc0, 0x00, 0x00, 0x03, 0x01, 0x01, 0x00, 0x18, 0xdd, 0x8d, 0xb0,
  0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82,
])

describe('web/src/features/resume/docxExport', () => {
  it('generates a valid PKZIP OOXML .docx that mammoth parses cleanly across EN/ZH, multi-column rows, lists, and XML escapes', async () => {
    const md = `::: headStart
# 林知远 · Alex Lin
alex@cvkit.example | +86 138-0000-1234 | R&D <Lead>
::: headEnd

## 工作经历 / Experience
::: start 34 left
**星辰数据科技**
::: 33 center
资深前端架构师
::: 33 right
2022.06 – 至今
::: end
- 主导 **React 19** & \`TypeScript\` 设计系统落地，LCP 缩短 62%
- 负责 A < B & C > D 与 std::vector<int> / Array<bool> 复杂表达式引擎与 *高并发* 渲染管线

| 维度 | 成果 |
| --- | --- |
| 首屏耗时 | 1.9s -> 0.7s |
| 覆盖率 | 94% |`

    const bytes = buildResumeDocxBytes(md, {
      title: '林知远简历',
      color: '#0072E5',
      fontSize: 11,
      paperSize: 'a4',
    })

    // Valid PKZIP local file header magic: PK\x03\x04
    expect(bytes[0]).toBe(0x50)
    expect(bytes[1]).toBe(0x4b)
    expect(bytes[2]).toBe(0x03)
    expect(bytes[3]).toBe(0x04)

    // Real Word/ATS parser round-trip via mammoth
    const parsed = await mammoth.extractRawText({ buffer: Buffer.from(bytes) })
    expect(parsed.value).toContain('林知远 · Alex Lin')
    expect(parsed.value).toContain('R&D <Lead>')
    expect(parsed.value).toContain('工作经历 / Experience')
    expect(parsed.value).toContain('星辰数据科技')
    expect(parsed.value).toContain('资深前端架构师')
    expect(parsed.value).toContain('2022.06 – 至今')
    expect(parsed.value).toContain('A < B & C > D')
    expect(parsed.value).toContain('std::vector<int>')
    expect(parsed.value).toContain('Array<bool>')
    expect(parsed.value).toContain('首屏耗时')
    expect(parsed.value).toContain('94%')

    // Verify OOXML schema invariants: A4 twips, <w:tblGrid>/<w:gridCol>, trailing <w:p/> after table
    const rawStr = new TextDecoder().decode(bytes)
    expect(rawStr).toContain('w:w="11906"')
    expect(rawStr).toContain('w:h="16838"')
    expect(rawStr).toContain('<w:tblGrid><w:gridCol')
    expect(rawStr).toContain('</w:tbl><w:p/>')
  })

  it('embeds visual skin DNA (top accent bar, left-bar tinted H2, centered header + PNG avatar, pill tags, highlights, hyperlinks & icons)', async () => {
    const md = `# 医疗健康专员
（+86）155079270432 ｜ :email: hosp@example.com ｜ [个人主页](https://example.com)

## 教育背景
**中国人民大学** \`本科\` || **公共卫生** || **2020.09-2024.07**
- ==GPA 3.87/4.0==(#FEF08A)，获得 [国家励志奖学金]{#6E2DEF}

![证书配图](/i/cert12345678.webp)`

    const bytes = buildResumeDocxBytes(md, {
      title: '医疗健康专员',
      seed: { primaryColor: '#000000', primaryBgColor: '#6E2DEF', font: 'Noto Sans SC', lineHeight: 25 },
      visual: {
        accentHex: '6E2DEF',
        topBar: { heightPx: 20, colorHex: '6E2DEF' },
        headerAlign: 'center',
        h2Style: { leftBar: true, leftBarPx: 4, bottomBorder: false, tintBgHex: 'F6F2FE', textColorHex: '6E2DEF' },
      },
      avatarImage: {
        fileName: 'image1.png',
        ext: 'png',
        bytes: TINY_PNG,
        widthPx: 92,
        heightPx: 92,
        alt: '个人头像',
      },
      inlineImages: {
        '/i/cert12345678.webp#0': {
          fileName: 'image2.png',
          ext: 'png',
          bytes: TINY_PNG,
          widthPx: 180,
          heightPx: 110,
          alt: '证书配图',
          align: 'center',
        },
      },
    })

    const rawStr = new TextDecoder().decode(bytes)
    expect(rawStr).toContain('w:fill="6E2DEF"')
    // Left-bar H2 renders inside a tight borderless table cell with exact line height so Word/WPS never stretches the bar
    expect(rawStr).toContain('<w:tcBorders><w:top w:val="none"/><w:left w:val="single"')
    expect(rawStr).toContain('w:lineRule="exact"')
    expect(rawStr).toContain('w:lineRule="atLeast"')
    expect(rawStr).toContain('w:fill="F6F2FE"')
    expect(rawStr).toContain('w:eastAsia="Microsoft YaHei"')
    expect(rawStr).toContain('<w:hyperlink r:id="')
    expect(rawStr).toContain('https://example.com')
    expect(rawStr).toContain('word/media/image1.png')
    expect(rawStr).toContain('word/media/image2.png')
    expect(rawStr).toContain('<w:drawing><wp:inline')
    expect(rawStr).toContain('Extension="png"')
    expect(rawStr).toContain('✉')

    const parsed = await mammoth.extractRawText({ buffer: Buffer.from(bytes) })
    expect(parsed.value).toContain('医疗健康专员')
    expect(parsed.value).toContain('中国人民大学')
    expect(parsed.value).toContain('本科')
    expect(parsed.value).toContain('GPA 3.87/4.0')
    expect(parsed.value).toContain('国家励志奖学金')
  })

  it('writes US Letter twips (12240 x 15840) when paperSize is letter', async () => {
    const bytes = buildResumeDocxBytes('# Jordan Lee\n\n## Summary\n- Distributed systems engineer', {
      paperSize: 'letter',
    })
    const rawStr = new TextDecoder().decode(bytes)
    expect(rawStr).toContain('w:w="12240"')
    expect(rawStr).toContain('w:h="15840"')

    const parsed = await mammoth.extractRawText({ buffer: Buffer.from(bytes) })
    expect(parsed.value).toContain('Jordan Lee')
    expect(parsed.value).toContain('Distributed systems engineer')
  })

  it('never misclassifies sans-serif font stacks ending in ", serif" as SimSun', () => {
    expect(mapFontFamily(`"Noto Sans SC", 'Noto Sans SC', serif`, true)).toEqual({
      ascii: 'Microsoft YaHei',
      eastAsia: 'Microsoft YaHei',
    })
    expect(mapFontFamily(`'PingFang SC', 'Inter', sans-serif`, true)).toEqual({
      ascii: 'Microsoft YaHei',
      eastAsia: 'Microsoft YaHei',
    })
    expect(mapFontFamily(`'Inter', -apple-system, sans-serif`, false)).toEqual({
      ascii: 'Calibri',
      eastAsia: 'Microsoft YaHei',
    })
    expect(mapFontFamily(`'Noto Serif SC', Georgia, serif`, true)).toEqual({
      ascii: 'Georgia',
      eastAsia: 'SimSun',
    })
  })

  it('supports 5-column CVMD rows and per-column J (justify -> w:jc both) alignment in Word export', async () => {
    const md = `# 简历样本\n\n## 核心信息\n{20J 20J 20J 20J 20J} 政治面貌：党员 || 学历：硕士 || 英语：CET-6 || 城市：上海 || 到岗：随时`
    const bytes = buildResumeDocxBytes(md, { title: '多列两端对齐测试' })
    const rawStr = new TextDecoder().decode(bytes)
    expect(rawStr).toContain('<w:jc w:val="both"/>')
    const parsed = await mammoth.extractRawText({ buffer: Buffer.from(bytes) })
    expect(parsed.value).toContain('政治面貌：党员')
    expect(parsed.value).toContain('到岗：随时')
  })
})
