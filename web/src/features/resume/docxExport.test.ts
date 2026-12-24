import mammoth from 'mammoth'
import { describe, expect, it } from 'vitest'
import { buildResumeDocxBytes } from './docxExport'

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
})
