import { describe, expect, it } from 'vitest'
import { analyzeResumeAts } from './atsAnalyzer'

describe('web/src/features/resume/atsAnalyzer', () => {
  it('extracts linear ATS plain text cleanly and scores quantified metrics, contact info, and sections', () => {
    const md = `::: headStart
# Alex Rivera
alex@example.com | +1 415-555-0199 | github.com/alex
::: headEnd

## Experience
::: start 70 left
**Stripe** — Senior Software Engineer
::: 30 right
Jan 2022 – Present
::: end
- Built distributed payment pipeline handling **40k TPS** with 99.99% uptime
- Reduced p99 latency by **52%** and saved **$2.4M** in annual compute spend

## Education
Stanford University — B.S. Computer Science

## Skills
TypeScript, Go, Rust, PostgreSQL, Kubernetes, Cloudflare Workers`

    const report = analyzeResumeAts(md, {
      paperSize: 'letter',
      hasPhoto: false,
      pageCount: 1,
      targetPages: 1,
    })

    expect(report.score).toBeGreaterThanOrEqual(80)
    expect(report.plainText).toContain('Alex Rivera')
    expect(report.plainText).toContain('Stripe — Senior Software Engineer')
    expect(report.plainText).not.toContain(':::')
    expect(report.plainText).not.toContain('**')
    expect(report.metricsCount).toBeGreaterThanOrEqual(3)
    expect(report.wordCount).toBeGreaterThan(30)
    expect(report.checks.every(c => c.status !== 'fail')).toBe(true)
  })

  it('flags US Letter photo compliance warning when photo is shown without atsBlind and computes bilingual JD keyword match', () => {
    const md = `# 张知远
john_doe@example.cn

## 工作经历
- 负责 React 19、TypeScript、Cloudflare Workers 与 Array<string> 类型系统开发，性能优化 45%
- 主导 Node.js 边缘网关建设与单元测试体系`

    const jd = `Looking for a Senior Frontend Engineer experienced with React/TypeScript, Cloudflare Workers, GraphQL/Docker, and Kubernetes. 熟悉 Node.js 性能优化与微前端架构。`

    const report = analyzeResumeAts(md, {
      jd,
      paperSize: 'letter',
      hasPhoto: true,
      atsBlind: false,
      pageCount: 2,
      targetPages: 1,
    })

    expect(report.plainText).toContain('john_doe@example.cn')
    expect(report.plainText).toContain('Array<string>')

    const photoWarn = report.checks.find(c => c.id === 'photo-compliance')
    expect(photoWarn?.status).toBe('warn')

    const overflowFail = report.checks.find(c => c.id === 'page-fit')
    expect(overflowFail?.status).toBe('fail')

    expect(report.jdMatch).toBeDefined()
    expect(report.jdMatch!.percent).toBeGreaterThan(20)
    expect(report.jdMatch!.percent).toBeLessThan(100)
    const matchedLower = report.jdMatch!.matched.map(s => s.toLowerCase())
    const missingLower = report.jdMatch!.missing.map(s => s.toLowerCase())
    expect(matchedLower).toContain('typescript')
    expect(matchedLower).toContain('react')
    expect(missingLower).toContain('kubernetes')
    expect(missingLower).toContain('graphql')
    expect(missingLower).toContain('docker')
  })

  it('does not slice Chinese compound stopwords like 岗位职责/熟练使用 and flags tiny trailing orphan-line page overflow', () => {
    const md = `# 林小川
lin@example.com

## 工作经历
- 负责高并发后端服务研发，使用 Go、Java、Redis、Kafka、PostgreSQL 与 Docker，吞吐提升 60%，延迟降低 45%，成本下降 30%

## 专业技能
- Go / Java / Redis / Kafka / PostgreSQL / Docker`

    const jd =
      '岗位职责：负责高并发后端服务研发，熟练使用 Go、Java、Redis、Kafka、PostgreSQL、Docker 与 Kubernetes，具备分布式系统与微服务经验。'

    const report = analyzeResumeAts(md, {
      jd,
      paperSize: 'a4',
      pageCount: 2,
      targetPages: null,
      contentHeightPx: 1135, // +12px (~3mm) trailing orphan on page 2
    })

    const allMissing = report.jdMatch?.missing ?? []
    expect(allMissing).toContain('Kubernetes')
    expect(allMissing).not.toContain('岗位职')
    expect(allMissing).not.toContain('练使')

    const pageCheck = report.checks.find(c => c.id === 'page-fit')
    expect(pageCheck?.status).toBe('warn')
    expect(report.score).toBeLessThan(100)
  })
})
