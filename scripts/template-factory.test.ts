import { describe, expect, it } from 'vitest'
import { ARCHETYPE_IDS, ARCHETYPE_STYLE_MAP, renderSkinCss } from './skin-engine.mjs'
import {
  checkContentPurity,
  computeNgramSimilarity,
  countPdfPages,
  evaluateLayoutMetrics,
  runContentGateV2,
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

  it('whitelists authentic English publication citations in zh academic/medical resumes while still rejecting non-citation English prose', () => {
    const zhAcademic = `# 陆明远\n北京大学计算机学院分布式系统方向博士研究生，主要研究高可用共识算法与形式化验证，在国内外顶会顶刊发表多篇论文并担任审稿人。\n## 教育背景\n- 北京大学 · 计算机系统结构博士（2021.09 – 2026.06），导师：陈教授，GPA 3.92/4.0，获国家奖学金与校级三好学生标兵。\n## 发表论文\n- [J1] M. Lu, H. Chen, and L. Wang. "Compositional Linearizability Verification for Geo-Distributed Replicated Storage Systems under Partial Synchrony." ACM Transactions on Computer Systems (TOCS), 2025. DOI: 10.1145/3690001.\n- [C1] M. Lu and H. Chen. "IronConsensus: Machine-Checked Liveness Proofs for Dynamic Membership Reconfiguration in Multi-Paxos Clusters." ACM SOSP, 2024.\n- [C2] Y. Zhao, M. Lu, and H. Chen. "Deterministic Replay and Fault Injection for Cloud-Native Consensus Protocols at Scale." NeurIPS Workshop on ML for Systems, arXiv:2408.11223, 2024.\n- [J2] M. Lu, K. Lin, and H. Chen. "Automated Invariant Synthesis for Byzantine Fault Tolerant State Machine Replication." IEEE Transactions on Dependable and Secure Computing, 2023.\n## 科研项目\n- 主导分布式日志引擎形式化验证框架研发，完成核心共识协议安全与活性定理机检证明，开源获 900+ 星标并落地云数据库集群。`
    expect(checkContentPurity(zhAcademic, 'zh', { scenarioGroup: 'phd-academic' }).ok).toBe(true)
    expect(checkContentPurity(zhAcademic, 'zh').ok).toBe(true)

    const zhDisguisedEn = `# 林知夏\n具备六年后端研发与架构设计经验，熟悉分布式存储、微服务治理与多活容灾体系建设，曾主导多个核心交易链路重构与稳定性治理项目，带领团队完成关键版本迭代与性能压测验收。\n## 工作经历\n- Architected and delivered distributed payment settlement services across global cloud regions with strict latency budgets.\n- Designed multi-tenant authorization control planes and automated rollout pipelines for enterprise SaaS customers.\n- Spearheaded quarterly reliability drills and observability migrations across forty production microservices worldwide.`
    const disguisedRes = checkContentPurity(zhDisguisedEn, 'zh')
    expect(disguisedRes.ok).toBe(false)
    expect(disguisedRes.reasons.join(' ')).toMatch(/long English prose/i)
  })

  it('runContentGateV2 enforces non-CJK font ban, dot/star skill bar ban, and regional photo compliance', () => {
    const manifest = [
      { id: 'fg_ok_en', lang: 'en', region: 'us', archetype: 'readcv-editorial', font: 'Inter', hasPhoto: false, atsTier: 'strict' },
      { id: 'fg_bad_font_de', lang: 'de', region: 'de', archetype: 'de-lebenslauf-grid', font: 'Noto Serif SC', hasPhoto: true },
      { id: 'fg_bad_dots_zh', lang: 'zh', region: 'cn', archetype: 'cn-official-table', font: 'Noto Sans SC', hasPhoto: true },
      { id: 'fg_bad_photo_us', lang: 'en', region: 'us', archetype: 'ivy-classic', font: 'Georgia', hasPhoto: true },
      { id: 'fg_bad_photo_uk_ux', lang: 'en', region: 'eu', archetype: 'swiss-minimal', font: 'Inter', hasPhoto: true },
      { id: 'fg_bad_photo_uk', lang: 'en', region: 'eu', archetype: 'swiss-minimal', font: 'Inter', hasPhoto: true },
      { id: 'fg_bad_photo_jp', lang: 'ja', region: 'jp', archetype: 'jp-shokumu', font: 'Noto Sans JP', hasPhoto: true },
    ]
    const seedsMap = new Map([
      ['fg_ok_en', '# Alex Morgan\n## Experience\n- Built resilient services.'],
      ['fg_bad_font_de', '# Anna Weber\n## Berufserfahrung\n- Cloud Architektur.'],
      ['fg_bad_dots_zh', '# 王明\n## 专业技能\n- TypeScript ●●●●○\n- Go ★★★★☆'],
      ['fg_bad_photo_us', '# Sam Lee\n## Experience\n- Delivered core product.'],
      ['fg_bad_photo_uk_ux', '# Emma Clark\n## Experience\n- Delivered core product.'],
      ['fg_bad_photo_uk', '# Oliver Grant\n## Experience\n- Delivered core product.'],
      ['fg_bad_photo_jp', '# 佐藤健太\n## 職務経歴\n- Goによる開発。'],
    ])
    const res = runContentGateV2(manifest, seedsMap)
    expect(res.ok).toBe(false)
    expect(res.total).toBe(7)
    expect(res.passed).toBe(1)
    const byId = Object.fromEntries(res.failures.map(f => [f.id, f.reasons.join(' | ')]))
    expect(byId.fg_ok_en).toBeUndefined()
    expect(byId.fg_bad_font_de).toMatch(/Noto Serif SC/i)
    expect(byId.fg_bad_dots_zh).toMatch(/dot\/star skill bar/i)
    expect(byId.fg_bad_photo_us).toMatch(/regional photo violation/i)
    expect(byId.fg_bad_photo_uk_ux).toMatch(/regional photo violation/i)
    expect(byId.fg_bad_photo_uk).toMatch(/regional photo violation/i)
    expect(byId.fg_bad_photo_jp).toMatch(/regional photo violation/i)
  })

  it('skin-engine renders all archetypes with zero !important, zero mm, Western vs CJK density tokens, tabular-nums, and fixed halftone-sand-split', () => {
    expect(ARCHETYPE_STYLE_MAP['readcv-editorial']).toBe('editorial')
    expect(ARCHETYPE_STYLE_MAP['cn-official-table']).toBe('structured')
    expect(ARCHETYPE_IDS).toContain('readcv-editorial')
    expect(ARCHETYPE_IDS).toContain('cn-official-table')

    for (const arch of ARCHETYPE_IDS) {
      const css = renderSkinCss({ id: `test_${arch}`, archetype: arch, lang: 'en', density: 'standard' })
      expect(css, `${arch} must not use !important`).not.toMatch(/!important/i)
      expect(css, `${arch} must not use mm units`).not.toMatch(/\d+(?:\.\d+)?mm\b/i)
      expect(css).toContain('font-variant-numeric: tabular-nums;')
      expect(css).toContain('gap: 10px;')
      expect(css).toContain('white-space: nowrap;')
    }

    // Western density tightened vs CJK density preserved
    const enStd = renderSkinCss({ id: 'en_std', archetype: 'readcv-editorial', lang: 'en', density: 'standard' })
    const enCmp = renderSkinCss({ id: 'en_cmp', archetype: 'readcv-editorial', lang: 'en', density: 'compact' })
    const zhStd = renderSkinCss({ id: 'zh_std', archetype: 'cn-official-table', lang: 'zh', density: 'standard' })
    expect(enStd).toContain('font-size: 12.6px;')
    expect(enStd).toContain('line-height: 1.42;')
    expect(enStd).toContain('padding: 30px 38px;')
    expect(enCmp).toContain('font-size: 12.2px;')
    expect(enCmp).toContain('line-height: 1.38;')
    expect(enCmp).toContain('padding: 26px 34px;')
    expect(zhStd).toContain('font-size: 13.3px;')
    expect(zhStd).toContain('line-height: 1.5;')
    expect(zhStd).toContain('padding: 36px 44px;')

    // halftone-sand-split uses block-scoped sand bands instead of fragile 392px gradient
    const sandCss = renderSkinCss({ id: 'sand', archetype: 'halftone-sand-split', lang: 'en' })
    expect(sandCss).not.toContain('392px')
    expect(sandCss).toContain('.resume-module:first-of-type')

    // obsidian-geek uses light-slate monospace pills instead of heavy black #111827 pills
    const obsCss = renderSkinCss({ id: 'obs', archetype: 'obsidian-geek', lang: 'en' })
    expect(obsCss).toContain("background: #F1F5F9;")
    expect(obsCss).toContain("border: 1px solid #CBD5E1;")
    expect(obsCss).toContain("'JetBrains Mono'")

    // Academic hanging-indent publication style & understated code.single-code (no fake-link border-bottom)
    const latexCss = renderSkinCss({ id: 'latex', archetype: 'academic-latex', lang: 'en' })
    expect(latexCss).toContain('text-indent: -1.4em;')
    expect(latexCss).toContain('background: rgba(15, 23, 42, 0.045);')
    expect(latexCss).not.toMatch(/code\.single-code[\s\S]{0,160}border-bottom:\s*1\.5px/)

    // cn-official-table crisp #334155 table borders & #F8FAFC label cells
    expect(zhStd).toContain('1px solid #334155')
    expect(zhStd).toContain('#F8FAFC')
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
