import { describe, expect, it } from 'vitest'
import { structureRawResumeText } from './resumeParse'

describe('shared/resumeParse deterministic old-resume structurer', () => {
  it('structures an English raw resume text into clean Markdown with Silicon Mono Letter template suggestion', () => {
    const raw = `Alex Rivera
alex@example.com | +1 (415) 555-0199 | github.com/alexrivera

EXPERIENCE
Stripe — Senior Software Engineer   Jan 2022 - Present
• Built distributed payment pipeline handling 40k TPS with 99.99% uptime
• Reduced p99 latency by 52% across 3 global regions

EDUCATION
Stanford University — B.S. Computer Science   Sep 2017 - Jun 2021

SKILLS
TypeScript, Go, Rust, PostgreSQL, Kubernetes`

    const out = structureRawResumeText(raw, 'Alex_Rivera_Resume.pdf')
    expect(out.detectedLang).toBe('en')
    expect(out.suggestedTemplateId).toBe('fg_02_silicon_mono')
    expect(out.suggestedPaperSize).toBe('letter')
    expect(out.title).toContain('Alex Rivera')
    expect(out.md).toContain('# Alex Rivera')
    expect(out.md).toContain('## Experience')
    expect(out.md).toContain('## Education')
    expect(out.md).toContain('## Skills')
    expect(out.md).toContain('- Built distributed payment pipeline')
    expect(out.md).toContain('{70L 30R} **Stripe — Senior Software Engineer** || Jan 2022 - Present')
  })

  it('structures a Chinese raw resume text with CN Campus/Tech Pro template suggestion and handles empty input', () => {
    const raw = `张知远
138-0000-1234 | zhiyuan@example.cn | 北京

教育背景
北京大学 计算机科学与技术 本科 2020.09 - 2024.06

实习经历
字节跳动 前端开发实习生 2023.06 - 2023.09
- 优化编辑器首屏渲染速度 45%

专业技能
TypeScript / React / Node.js`

    const out = structureRawResumeText(raw, '张知远简历.docx')
    expect(out.detectedLang).toBe('zh')
    expect(out.suggestedTemplateId).toBe('fg_26_cn_tech_senior')
    expect(out.suggestedPaperSize).toBe('a4')
    expect(out.md).toContain('# 张知远')
    expect(out.md).toContain('## 教育背景')
    expect(out.md).toContain('## 实习经历')
    expect(out.md).toContain('## 专业技能')

    // Pass-through already-structured Markdown (automatically upgrading legacy directives to CVMD 1.0)
    const alreadyLegacy = '::: headStart\n# 林见微\n::: headEnd\n## 教育背景\n- 清华大学'
    const pass = structureRawResumeText(alreadyLegacy, 'resume.md')
    expect(pass.md).toBe('::: header\n# 林见微\n:::\n## 教育背景\n- 清华大学')
    const alreadyCvmd = '::: header\n# 林见微\n:::\n## 教育背景\n- 清华大学'
    expect(structureRawResumeText(alreadyCvmd, 'resume.md').md).toBe(alreadyCvmd)
  })
})
