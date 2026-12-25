import { describe, expect, it } from 'vitest'
import {
  checkContentPurity,
  computeNgramSimilarity,
  countPdfPages,
  evaluateLayoutMetrics,
  withChromeCdp,
} from './template-factory.mjs'

describe('Chrome CDP template factory gates (layout, PDF count, language purity, n-gram uniqueness)', () => {
  it('enforces single-page [0.88, 0.97] and multi-page [>=0.88, last 0.85..0.97] thresholds strictly', () => {
    expect(
      evaluateLayoutMetrics(
        { pagedCount: 1, pdfPageCount: 1, pageFillRatios: [0.92], orphanHeadingCount: 0, brokenImageCount: 0 },
        1,
      ).ok,
    ).toBe(true)

    const underfilled = evaluateLayoutMetrics(
      { pagedCount: 1, pdfPageCount: 1, pageFillRatios: [0.74], orphanHeadingCount: 0, brokenImageCount: 0 },
      1,
    )
    expect(underfilled.ok).toBe(false)
    expect(underfilled.reasons.join(' ')).toMatch(/underfill|fill/i)

    const pdfSpill = evaluateLayoutMetrics(
      { pagedCount: 2, pdfPageCount: 3, pageFillRatios: [0.95, 0.91], orphanHeadingCount: 0, brokenImageCount: 0 },
      2,
    )
    expect(pdfSpill.ok).toBe(false)
    expect(pdfSpill.reasons.join(' ')).toMatch(/pdfPageCount/i)

    const multiOk = evaluateLayoutMetrics(
      { pagedCount: 2, pdfPageCount: 2, pageFillRatios: [0.94, 0.89], orphanHeadingCount: 0, brokenImageCount: 0 },
      2,
    )
    expect(multiOk.ok).toBe(true)

    const multiLastBlank = evaluateLayoutMetrics(
      { pagedCount: 3, pdfPageCount: 3, pageFillRatios: [0.95, 0.93, 0.55], orphanHeadingCount: 0, brokenImageCount: 0 },
      3,
    )
    expect(multiLastBlank.ok).toBe(false)

    const orphanFail = evaluateLayoutMetrics(
      { pagedCount: 2, pdfPageCount: 2, pageFillRatios: [0.92, 0.9], orphanHeadingCount: 1, brokenImageCount: 0 },
      2,
    )
    expect(orphanFail.ok).toBe(false)

    const rawLeakFail = evaluateLayoutMetrics(
      {
        pagedCount: 1,
        pdfPageCount: 1,
        pageFillRatios: [0.93],
        orphanHeadingCount: 0,
        brokenImageCount: 0,
        rawCvmdLeakCount: 2,
        rawCvmdLeaks: ['::: header', '{46L 30C 24R}'],
      },
      1,
    )
    expect(rawLeakFail.ok).toBe(false)
    expect(rawLeakFail.reasons.join(' ')).toMatch(/rawCvmdLeakCount/i)
  })

  it('detects language purity, legacy brand leaks, placeholders and AI slop', () => {
    const cleanJa = `# 佐藤 健太\n職務要約：BtoB SaaSプロダクトのバックエンド開発に6年間従事。Go・Kubernetesを用いた高負荷分散基盤の設計・運用および性能改善を得意としています。\n## 職務経歴\n- GoとKubernetesを用いたマイクロサービス基盤の設計・運用を主導し、APIレイテンシを42%削減。月間3億リクエスト規模の安定稼働を実現。\n- 課金決済パイプラインの冪等性設計と監視基盤を構築し、障害復旧時間MTTRを65%短縮しました。`
    expect(checkContentPurity(cleanJa, 'ja').ok).toBe(true)

    const cleanKo = `# 김민준\n핵심 역량: 대규모 트래픽 분산 백엔드 아키텍처 설계 및 클라우드 네이티브 운영 6년 경력. 결제 및 정산 도메인에서 고가용성 시스템을 구축해 왔습니다.\n## 경력 사항\n- Spring Boot 및 Kafka 기반 주문 결제 파이프라인 구축으로 피크 TPS 45,000 달성 및 장애율 0.01% 미만 유지.\n- 분산 캐시 전략과 데이터베이스 샤딩 구조를 재설계하여 응답 지연시간 P99를 380ms에서 68ms로 단축하였습니다.`
    expect(checkContentPurity(cleanKo, 'ko').ok).toBe(true)

    const legacyLeak = `# 小C\n## 工作经历\n- 负责日常工作，精通 Office，在 XX大学 期间开发 xxxxx 系统。`
    const res = checkContentPurity(legacyLeak, 'zh')
    expect(res.ok).toBe(false)
    expect(res.reasons.length).toBeGreaterThanOrEqual(2)

    const bilingualZh = `# 林知夏\n## Education / 教育背景\n## Work Experience / 工作经历\n## Professional Summary / 个人简介\n- Led platform migration and reduced latency by 45% across production clusters in Singapore and Beijing offices.`
    expect(checkContentPurity(bilingualZh, 'zh').ok).toBe(false)
  })

  it('measures 5-gram Jaccard similarity accurately', () => {
    const a = '主导高并发支付网关重构，引入多级缓存与异步幂等消息队列，大促峰值支撑 8.5 万 QPS 零资损。'
    const b = '主导临床肿瘤多中心随访队列建设，完成 1,280 例患者电子病历结构化入库与生存期统计分析。'
    expect(computeNgramSimilarity(a, a)).toBe(1)
    expect(computeNgramSimilarity(a, b)).toBeLessThan(0.1)
  })

  it('counts PDF pages accurately and runs a real Chrome CDP layout + printToPDF smoke check', async () => {
    const fakePdf = Buffer.from('%PDF-1.4\n1 0 obj<</Type /Pages /Count 2>>endobj\n2 0 obj<</Type /Page /Parent 1 0 R>>endobj\n3 0 obj<</Type /Page /Parent 1 0 R>>endobj\n')
    expect(countPdfPages(fakePdf)).toBe(2)

    const res = await withChromeCdp(async cdp => {
      const shortRes = await cdp.measureHtml({
        html: `<!doctype html><html><head><meta charset="utf-8"><style>@page{size:A4 portrait;margin:34px 0 34px 0}@page :first{margin:0 0 34px 0}*{margin:0;padding:0;box-sizing:border-box}body{background:#fff}.markdown-transform-html{width:794px;min-height:1123px;padding:36px 44px;font-size:14px;line-height:1.5}@media print{.markdown-transform-html{padding-bottom:0;min-height:auto}}</style></head><body><div class="markdown-transform-html jufe"><h1>测试</h1><h2>教育背景</h2><p>只有很少内容</p></div></body></html>`,
        paper: 'a4',
      })
      const fullBlocks = Array.from({ length: 30 }, (_, i) => `<p style="margin-top:8px">第 ${i + 1} 条高密度真实履历条目：负责核心分布式事务网关重构与稳定性治理。</p>`).join('')
      const fullRes = await cdp.measureHtml({
        html: `<!doctype html><html><head><meta charset="utf-8"><style>@page{size:A4 portrait;margin:34px 0 34px 0}@page :first{margin:0 0 34px 0}*{margin:0;padding:0;box-sizing:border-box}body{background:#fff}.markdown-transform-html{width:794px;min-height:1123px;padding:36px 44px;font-size:14px;line-height:1.5}@media print{.markdown-transform-html{padding-bottom:0;min-height:auto}}</style></head><body><div class="markdown-transform-html jufe"><h1>测试满页</h1><h2>工作经历</h2>${fullBlocks}</div></body></html>`,
        paper: 'a4',
      })
      return { shortRes, fullRes }
    })

    expect(res.shortRes.pdfPageCount).toBe(1)
    expect(res.shortRes.pageFillRatios[0]).toBeLessThan(0.25)
    expect(res.fullRes.pdfPageCount).toBe(1)
    expect(res.fullRes.pageFillRatios[0]).toBeGreaterThan(0.75)
  }, 30_000)
})
