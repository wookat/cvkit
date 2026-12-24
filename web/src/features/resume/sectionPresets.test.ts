import { describe, expect, it } from 'vitest'
import { parseMarkdownToBlocks, serializeBlocksToMarkdown } from '../../../../shared/resumeBlocks'
import {
  SECTION_PRESETS,
  createSectionFromPreset,
  getFieldPlaceholders,
  parsePolishBlockReply,
} from './sectionPresets'

describe('web/src/features/resume/sectionPresets', () => {
  it('provides 13 universal industry presets that serialize and round-trip cleanly', () => {
    expect(SECTION_PRESETS).toHaveLength(13)
    const ids = SECTION_PRESETS.map(p => p.id)
    expect(ids).toEqual([
      'education',
      'work',
      'internship',
      'project',
      'research',
      'publication',
      'campus',
      'portfolio',
      'skills',
      'certificates',
      'awards',
      'summary',
      'custom',
    ])

    for (const preset of SECTION_PRESETS) {
      const sec = createSectionFromPreset(preset.id, preset.id === 'custom' ? '专利成果' : undefined)
      expect(sec.dirty).toBe(true)
      expect(sec.title.length).toBeGreaterThan(0)
      const md = serializeBlocksToMarkdown({
        pageEnvelope: 'standard',
        header: {
          rawMd: '# 测试姓名',
          dirty: false,
          hasHeadWrapper: false,
          nameHeadingLevel: 1,
          name: '测试姓名',
          headline: '',
          contacts: [],
        },
        sections: [sec],
        _rawSource: '',
        _leadingWs: '',
        _trailingWs: '',
        _headerBodySep: '\n\n',
        _sectionSeps: [],
        _structureDirty: true,
      })
      const reparsed = parseMarkdownToBlocks(md)
      expect(reparsed.sections).toHaveLength(1)
      expect(reparsed.sections[0].title).toBe(sec.title)
    }
  })

  it('returns industry-aware semantic field placeholders for education, research, legal, and general experience', () => {
    expect(getFieldPlaceholders('教育背景').c0).toContain('学校')
    expect(getFieldPlaceholders('科研经历').c0).toContain('课题')
    expect(getFieldPlaceholders('论文与专利').c0).toContain('论文')
    expect(getFieldPlaceholders('实习经历').c0).toContain('公司')
    expect(getFieldPlaceholders('Education', 'en').c0).toContain('University')
  })

  it('sanitizes polish_block LLM replies by stripping indented/hyphenated fences, headings, and nested directives (Review Focus #3)', () => {
    const rogueReply = `  \`\`\`md-resume
##### 工作经历
::: start 68 left
::: start 50 left
**字节跳动**
::: end
::: end
- 主导高并发接口重构，响应耗时缩短 **48%**
- 搭建全链路监控看板，线上故障恢复时间缩短 **60%**
  \`\`\``
    const parsed = parsePolishBlockReply(rogueReply)
    expect(parsed.bullets).toEqual([
      '主导高并发接口重构，响应耗时缩短 **48%**',
      '搭建全链路监控看板，线上故障恢复时间缩短 **60%**',
    ])
    expect(parsed.summary).toBe('')
  })
})
