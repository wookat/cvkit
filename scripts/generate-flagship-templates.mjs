// 声明式生成 36 套 100% 原创国际化旗舰模板（零 !important、零 mm、支持 A4 & US Letter、100% ATS 线性流）
// 并同步更新 web/src/features/templates/catalog.json、functions/_catalog.ts 及 36 张真实 Chrome 渲染 WebP 封面
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { parseHTML } from 'linkedom'
import { markdownToHTML } from '../.cache/mth-bundle.mjs'

const ROOT = process.cwd()
const CSS_DIR = resolve(ROOT, 'public/css')
const TPL_DIR = resolve(ROOT, 'public/seeds/tpl')
const COVER_DIR = resolve(ROOT, 'public/covers')
const CATALOG_PATH = resolve(ROOT, 'web/src/features/templates/catalog.json')
const FUNC_CATALOG_PATH = resolve(ROOT, 'functions/_catalog.ts')

const ARCHETYPES = {
  'ivy-serif': ({ accent, ink, muted, bodyFont, headingFont }) => `/* Flagship Archetype: Ivy Classic Serif (ATS 100% · A4 & US Letter) */
.markdown-transform-html {
  width: var(--paper-width, 794px);
  min-height: var(--paper-height, 1123px);
  padding: 44px 50px;
  color: ${ink};
  font-family: ${bodyFont};
  font-size: 13.5px;
  line-height: 1.5;
}
.markdown-transform-html h1 {
  font-family: ${headingFont};
  font-size: 25px;
  font-weight: 700;
  letter-spacing: 0.03em;
  text-align: center;
  color: ${ink};
  margin-bottom: 4px;
}
.markdown-transform-html .head-layout {
  text-align: center;
  padding-bottom: 10px;
  margin-bottom: 10px;
  border-bottom: 1.5px solid var(--markdown-primary-bg-color, ${accent});
}
.markdown-transform-html .head-layout p {
  color: ${muted};
  font-size: 12.5px;
}
.markdown-transform-html h2 {
  font-family: ${headingFont};
  font-size: 14px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--markdown-primary-bg-color, ${accent});
  border-bottom: 1px solid color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 45%, #d4d4d8);
  padding-bottom: 3px;
  margin-top: 14px;
  margin-bottom: 6px;
}
.markdown-transform-html h3 { font-size: 13.5px; font-weight: 700; margin-top: 7px; margin-bottom: 2px; }
.markdown-transform-html ul { padding-left: 18px; margin-top: 3px; }
.markdown-transform-html li { margin-top: 3px; }
.markdown-transform-html .flex-layout { padding-top: 4px; align-items: baseline; }
.markdown-transform-html a { color: var(--markdown-primary-bg-color, ${accent}); text-decoration: none; }
`,
  'silicon-mono': ({ accent, ink, muted, bodyFont, headingFont }) => `/* Flagship Archetype: Silicon Mono Technical (ATS 100% · A4 & US Letter) */
.markdown-transform-html {
  width: var(--paper-width, 794px);
  min-height: var(--paper-height, 1123px);
  padding: 42px 48px;
  color: ${ink};
  font-family: ${bodyFont};
  font-size: 13px;
  line-height: 1.48;
}
.markdown-transform-html h1 {
  font-family: ${headingFont};
  font-size: 24px;
  font-weight: 800;
  letter-spacing: -0.02em;
  color: ${ink};
  margin-bottom: 4px;
}
.markdown-transform-html .head-layout {
  padding-bottom: 10px;
  margin-bottom: 8px;
  border-bottom: 2px solid var(--markdown-primary-bg-color, ${accent});
}
.markdown-transform-html .head-layout p { color: ${muted}; font-size: 12px; }
.markdown-transform-html h2 {
  font-family: ${headingFont};
  font-size: 13.5px;
  font-weight: 700;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--markdown-primary-bg-color, ${accent});
  border-bottom: 1px solid #e4e4e7;
  padding-bottom: 3px;
  margin-top: 13px;
  margin-bottom: 6px;
}
.markdown-transform-html code.single-code {
  font-family: 'JetBrains Mono', ui-monospace, monospace;
  font-size: 11.5px;
  padding: 1px 6px;
  border-radius: 4px;
  color: var(--markdown-primary-bg-color, ${accent});
  background: color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 9%, transparent);
}
.markdown-transform-html ul { padding-left: 17px; margin-top: 3px; }
.markdown-transform-html li { margin-top: 3px; }
.markdown-transform-html a { color: var(--markdown-primary-bg-color, ${accent}); text-decoration: none; }
`,
  'atelier-rail': ({ accent, ink, muted, bodyFont, headingFont }) => `/* Flagship Archetype: Atelier Left-Rail Studio (ATS 100% · A4 & US Letter) */
.markdown-transform-html {
  width: var(--paper-width, 794px);
  min-height: var(--paper-height, 1123px);
  padding: 42px 48px;
  color: ${ink};
  font-family: ${bodyFont};
  font-size: 13.5px;
  line-height: 1.54;
}
.markdown-transform-html h1 {
  font-family: ${headingFont};
  font-size: 25px;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: ${ink};
  margin-bottom: 4px;
}
.markdown-transform-html .head-layout {
  padding-left: 14px;
  border-left: 4px solid var(--markdown-primary-bg-color, ${accent});
  margin-bottom: 14px;
}
.markdown-transform-html .head-layout p { color: ${muted}; font-size: 12.5px; }
.markdown-transform-html h2 {
  font-family: ${headingFont};
  font-size: 14.5px;
  font-weight: 700;
  color: ${ink};
  padding-left: 10px;
  border-left: 3px solid var(--markdown-primary-bg-color, ${accent});
  margin-top: 15px;
  margin-bottom: 7px;
}
.markdown-transform-html ul { padding-left: 18px; margin-top: 4px; }
.markdown-transform-html li { margin-top: 3.5px; }
.markdown-transform-html a { color: var(--markdown-primary-bg-color, ${accent}); text-decoration: none; }
`,
  'executive-banner': ({ accent, ink, bodyFont, headingFont }) => `/* Flagship Archetype: Executive Top Banner (ATS 100% · A4 & US Letter) */
.markdown-transform-html {
  width: var(--paper-width, 794px);
  min-height: var(--paper-height, 1123px);
  padding: 0 0 42px 0;
  color: ${ink};
  font-family: ${bodyFont};
  font-size: 13.5px;
  line-height: 1.54;
}
.markdown-transform-html .head-layout {
  background: var(--markdown-primary-bg-color, ${accent});
  color: #ffffff;
  padding: 32px 48px 26px;
  margin-bottom: 14px;
}
.markdown-transform-html .head-layout h1 {
  font-family: ${headingFont};
  font-size: 26px;
  font-weight: 700;
  color: #ffffff;
  letter-spacing: -0.01em;
  margin-bottom: 5px;
}
.markdown-transform-html .head-layout p,
.markdown-transform-html .head-layout a { color: rgba(255, 255, 255, 0.9); font-size: 12.5px; text-decoration: none; }
.markdown-transform-html > :not(.head-layout) { padding-left: 48px; padding-right: 48px; }
.markdown-transform-html h2 {
  font-family: ${headingFont};
  font-size: 14px;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--markdown-primary-bg-color, ${accent});
  border-bottom: 1.5px solid color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 30%, #e4e4e7);
  padding-bottom: 4px;
  margin-top: 14px;
  margin-bottom: 7px;
}
.markdown-transform-html ul { padding-left: 18px; margin-top: 4px; }
.markdown-transform-html li { margin-top: 3.5px; }
.markdown-transform-html a { color: var(--markdown-primary-bg-color, ${accent}); text-decoration: none; }
`,
  'swiss-grid': ({ accent, ink, muted, bodyFont, headingFont }) => `/* Flagship Archetype: Swiss Hairline Grid (ATS 100% · A4 & US Letter) */
.markdown-transform-html {
  width: var(--paper-width, 794px);
  min-height: var(--paper-height, 1123px);
  padding: 42px 50px;
  border-top: 6px solid var(--markdown-primary-bg-color, ${accent});
  color: ${ink};
  font-family: ${bodyFont};
  font-size: 13.5px;
  line-height: 1.55;
}
.markdown-transform-html h1 {
  font-family: ${headingFont};
  font-size: 26px;
  font-weight: 800;
  letter-spacing: -0.03em;
  color: ${ink};
  margin-bottom: 4px;
}
.markdown-transform-html .head-layout {
  padding-bottom: 12px;
  margin-bottom: 12px;
  border-bottom: 1px solid #e4e4e7;
}
.markdown-transform-html .head-layout p { color: ${muted}; font-size: 12.5px; }
.markdown-transform-html h2 {
  font-family: ${headingFont};
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.09em;
  text-transform: uppercase;
  color: var(--markdown-primary-bg-color, ${accent});
  padding: 4px 0;
  border-top: 1.5px solid var(--markdown-primary-bg-color, ${accent});
  margin-top: 15px;
  margin-bottom: 7px;
}
.markdown-transform-html ul { padding-left: 18px; margin-top: 4px; }
.markdown-transform-html li { margin-top: 3.5px; }
.markdown-transform-html a { color: var(--markdown-primary-bg-color, ${accent}); text-decoration: none; }
`,
  'metro-tint': ({ accent, ink, muted, bodyFont, headingFont }) => `/* Flagship Archetype: Metro Tinted Band (ATS 100% · A4 & US Letter) */
.markdown-transform-html {
  width: var(--paper-width, 794px);
  min-height: var(--paper-height, 1123px);
  padding: 40px 48px;
  color: ${ink};
  font-family: ${bodyFont};
  font-size: 13.5px;
  line-height: 1.54;
}
.markdown-transform-html .head-layout {
  background: color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 7%, #ffffff);
  border: 1px solid color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 22%, #e4e4e7);
  border-radius: 6px;
  padding: 18px 22px;
  margin-bottom: 14px;
}
.markdown-transform-html h1 {
  font-family: ${headingFont};
  font-size: 24px;
  font-weight: 700;
  color: ${ink};
  margin-bottom: 4px;
}
.markdown-transform-html .head-layout p { color: ${muted}; font-size: 12.5px; }
.markdown-transform-html h2 {
  font-family: ${headingFont};
  font-size: 14px;
  font-weight: 700;
  color: var(--markdown-primary-bg-color, ${accent});
  background: color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 7%, transparent);
  padding: 4px 10px;
  border-radius: 4px;
  margin-top: 14px;
  margin-bottom: 7px;
}
.markdown-transform-html ul { padding-left: 18px; margin-top: 4px; }
.markdown-transform-html li { margin-top: 3.5px; }
.markdown-transform-html a { color: var(--markdown-primary-bg-color, ${accent}); text-decoration: none; }
`,
  'academic-cv': ({ accent, ink, muted, bodyFont, headingFont }) => `/* Flagship Archetype: LaTeX Academic Multi-Page CV (ATS 100% · A4 & US Letter) */
.markdown-transform-html {
  width: var(--paper-width, 794px);
  min-height: var(--paper-height, 1123px);
  padding: 44px 50px;
  color: ${ink};
  font-family: ${bodyFont};
  font-size: 13.5px;
  line-height: 1.56;
}
.markdown-transform-html h1 {
  font-family: ${headingFont};
  font-size: 26px;
  font-weight: 700;
  text-align: center;
  letter-spacing: 0.02em;
  color: ${ink};
  margin-bottom: 4px;
}
.markdown-transform-html .head-layout {
  text-align: center;
  padding-bottom: 10px;
  margin-bottom: 12px;
  border-bottom: 1px solid ${ink};
}
.markdown-transform-html .head-layout p { color: ${muted}; font-size: 12.5px; }
.markdown-transform-html h2 {
  font-family: ${headingFont};
  font-size: 14.5px;
  font-weight: 700;
  color: var(--markdown-primary-bg-color, ${accent});
  border-bottom: 1px solid #d4d4d8;
  padding-bottom: 3px;
  margin-top: 15px;
  margin-bottom: 7px;
}
.markdown-transform-html blockquote {
  padding: 6px 12px;
  margin: 6px 0;
  font-size: 12.5px;
}
.markdown-transform-html ul, .markdown-transform-html ol { padding-left: 20px; margin-top: 4px; }
.markdown-transform-html li { margin-top: 4px; }
.markdown-transform-html a { color: var(--markdown-primary-bg-color, ${accent}); text-decoration: none; }
`,
  'blueprint-spec': ({ accent, ink, muted, bodyFont, headingFont }) => `/* Flagship Archetype: Blueprint Engineering Spec (ATS 100% · A4 & US Letter) */
.markdown-transform-html {
  width: var(--paper-width, 794px);
  min-height: var(--paper-height, 1123px);
  padding: 42px 48px;
  color: ${ink};
  font-family: ${bodyFont};
  font-size: 13px;
  line-height: 1.52;
}
.markdown-transform-html h1 {
  font-family: ${headingFont};
  font-size: 24px;
  font-weight: 800;
  letter-spacing: -0.02em;
  color: ${ink};
  margin-bottom: 4px;
}
.markdown-transform-html .head-layout {
  padding-bottom: 10px;
  margin-bottom: 10px;
  border-bottom: 1.5px dashed color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 55%, #a1a1aa);
}
.markdown-transform-html .head-layout p { color: ${muted}; font-size: 12px; }
.markdown-transform-html h2 {
  font-family: 'JetBrains Mono', ui-monospace, ${headingFont};
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--markdown-primary-bg-color, ${accent});
  border-bottom: 1px dashed color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 45%, #d4d4d8);
  padding-bottom: 4px;
  margin-top: 14px;
  margin-bottom: 7px;
}
.markdown-transform-html ul { padding-left: 18px; margin-top: 4px; }
.markdown-transform-html li { margin-top: 3px; }
.markdown-transform-html a { color: var(--markdown-primary-bg-color, ${accent}); text-decoration: none; }
`,
}

// ---- Reusable High-Signal Authentic Bilingual / EN / Academic / CN Sample Content ----
const EN_SWE_MD = `::: headStart
# Alex Chen
icon:email alex.chen@example.dev · icon:phone +1 (415) 555-0192 · icon:location San Francisco, CA · icon:github [github.com/alexchen-dev](https://github.com/alexchen-dev) · icon:linkedin [linkedin.com/in/alexchen](https://linkedin.com/in/alexchen)
::: headEnd

## Summary
Staff Software Engineer with 7+ years designing low-latency distributed systems and high-density web workspaces. Led architecture serving 18M+ monthly active users with 99.98% uptime and 46% cloud infrastructure savings.

## Experience
::: start 68 left
**Stripe** — Staff Software Engineer, Core Payments
::: 32 right
Jan 2022 – Present
::: end
- Architected idempotent multi-region ledger ingestion pipeline handling **42,000 TPS** at p99 latency under **38ms**, reducing settlement reconciliation defects by **84%**.
- Spearheaded zero-downtime migration from monolithic Ruby workers to Go & Rust edge services, cutting annual compute spend by **\$1.4M**.
- Mentored 9 senior engineers across 3 time zones and authored company-wide RFC standards for schema evolution.

::: start 68 left
**Figma** — Senior Frontend Engineer, Editor Platform
::: 32 right
Jul 2019 – Dec 2021
::: end
- Rebuilt canvas property inspector state graph in TypeScript & React, cutting interactive frame drops by **61%** on 10,000-node design files.
- Shipped collaborative real-time CRDT selection sync and keyboard accessibility controls adopted by **4M+ designers**.

## Education
::: start 68 left
**University of California, Berkeley** — B.S. in Electrical Engineering & Computer Sciences (GPA 3.92/4.0)
::: 32 right
Aug 2015 – May 2019
::: end

## Technical Skills
- **Languages:** \`TypeScript\`, \`Go\`, \`Rust\`, \`Python\`, \`SQL\`
- **Infrastructure & Systems:** \`Kubernetes\`, \`Cloudflare Workers\`, \`PostgreSQL\`, \`Kafka\`, \`Redis\`, \`gRPC\`
- **Frontend & Tooling:** \`React 19\`, \`WebAssembly\`, \`ProseMirror\`, \`Vite\`, \`OpenTelemetry\`
`

const EN_FINANCE_MD = `::: headStart
# Claire Sterling, CFA
icon:email claire.sterling@example.com · icon:phone +1 (212) 555-0148 · icon:location New York, NY · icon:linkedin [linkedin.com/in/clairesterling](https://linkedin.com/in/clairesterling)
::: headEnd

## Education
::: start 70 left
**Harvard University** — B.A. in Economics, *Magna Cum Laude* (GPA 3.94/4.0)
::: 30 right
Sep 2016 – May 2020
::: end
- Honors: Phi Beta Kappa, John Harvard Scholar; Relevant Coursework: Corporate Finance, Econometrics, Derivatives Pricing.

## Professional Experience
::: start 70 left
**Goldman Sachs** — Investment Banking Associate, TMT M&A
::: 30 right
Jul 2022 – Present
::: end
- Executed **7 sell-side and buy-side M&A transactions** totaling **\$6.8B** in enterprise value across enterprise SaaS and semiconductor verticals.
- Built dynamic 3-statement LBO, DCF, and merger-consequences models presented directly to C-suite boards and PE sponsors.
- Directed cross-functional diligence across legal, tax, and technical advisors, compressing deal close timelines by **3 weeks** on average.

::: start 70 left
**McKinsey & Company** — Business Analyst, Corporate Finance Practice
::: 30 right
Aug 2020 – Jun 2022
::: end
- Designed working-capital turnaround strategy for a Fortune 500 industrial client, unlocking **\$185M** in free cash flow within 9 months.
- Led pricing elasticity analysis across 14 European markets, driving **+4.2% EBITDA margin** expansion.

## Certifications & Skills
- **Certifications:** CFA Charterholder (2024), FINRA Series 79 & 63
- **Technical:** \`Bloomberg Terminal\`, \`Capital IQ\`, \`FactSet\`, \`Excel VBA\`, \`Python (pandas)\`, \`SQL\`
`

const EN_PM_MD = `::: headStart
# Maya Patel
icon:email maya.patel@example.com · icon:phone +44 20 7946 0821 · icon:location London, UK · icon:globe [mayapatel.io](https://mayapatel.io) · icon:linkedin [linkedin.com/in/mayapatel](https://linkedin.com/in/mayapatel)
::: headEnd

## Executive Summary
Product Leader specializing in PLG developer tools and AI-assisted workflows. Scaled self-serve ARR from **\$4M to \$29M** across North America and EMEA while maintaining **128% net dollar retention**.

## Product Leadership
::: start 68 left
**Linear** — Group Product Manager, Growth & Enterprise
::: 32 right
Mar 2023 – Present
::: end
- Launched self-serve enterprise SSO, audit logs, and usage-based AI seats, lifting paid conversion from **3.4% to 6.9%** (+103% YoY).
- Partnered with Design & Engineering to redesign onboarding checklists, raising Week-4 team activation by **28 percentage points**.

::: start 68 left
**Notion** — Senior Product Manager, Core Workspace
::: 32 right
Jun 2020 – Feb 2023
::: end
- Owned template gallery marketplace and AI Q&A beta reaching **12M+ weekly active users** and **4.8/5 CSAT**.
- Defined experimentation framework across 6 product squads, shipping 40+ A/B tests that added **\$6.2M** incremental ARR.

## Education
::: start 68 left
**London School of Economics (LSE)** — M.Sc. Management & Strategy (Distinction)
::: 32 right
Sep 2018 – Sep 2019
::: end

## Core Competencies
- **Strategy:** Product-Led Growth, Pricing & Packaging, Enterprise Readiness, International GTM
- **Analytics:** \`Amplitude\`, \`SQL\`, \`dbt\`, \`Experimentation\`, \`Figma\`, \`AI Evals\`
`

const EN_CONSULTING_MD = `::: headStart
# Marcus Vance
**Strategy & Operations Leader · Corporate Transformation**
icon:email marcus.vance@example.com · icon:phone +1 (312) 555-0194 · icon:location Chicago, IL · icon:linkedin [linkedin.com/in/marcusvance](https://linkedin.com/in/marcusvance)
::: headEnd

## Consulting Experience
::: start 68 left
**Bain & Company** — Case Team Leader, Private Equity & Industrials
::: 32 right
Aug 2022 – Present
::: end
- Led 6 commercial due diligences and post-merger integrations for **\$1.2B–\$4.5B** software and industrial buyouts across North America.
- Directed pricing and SKU rationalization for a global logistics portfolio company, expanding annual EBITDA by **\$42M (+310 bps)**.
- Managed teams of 4–6 consultants and presented weekly steering-committee recommendations to PE deal partners and C-suite executives.

::: start 68 left
**Boston Consulting Group (BCG)** — Senior Associate Consultant
::: 32 right
Jul 2019 – Jul 2022
::: end
- Designed omnichannel supply-chain footprint across 18 distribution centers for a Fortune 200 retailer, cutting fulfillment cost by **14%**.
- Built dynamic market-sizing and cohort retention models in Excel/SQL guiding a **\$180M** market-entry launch in EMEA.

## Education
::: start 68 left
**University of Chicago Booth School of Business** — MBA (High Honors)
::: 32 right
Sep 2020 – Jun 2022
::: end
::: start 68 left
**Northwestern University** — B.A. in Economics & Mathematical Methods (GPA 3.91/4.0)
::: 32 right
Sep 2015 – Jun 2019
::: end

## Core Capabilities
- **Strategy:** Commercial Due Diligence, Post-Merger Integration, Pricing Strategy, Operating Model Redesign
- **Analytics:** \`Excel Financial Modeling\`, \`SQL\`, \`Tableau\`, \`Alteryx\`, \`Python\`
`

const EN_ACADEMIC_MD = `::: headStart
# Dr. Wei Lin
icon:email wei.lin@example.edu · icon:scholar [Google Scholar (2,840 citations, h-index 18)](https://scholar.google.com) · icon:github [github.com/weilin-ml](https://github.com/weilin-ml) · icon:location Cambridge, MA
::: headEnd

## Research Interests
Foundation model reasoning, test-time compute scaling, mechanistic interpretability, and verifiable code generation.

## Education
::: start 70 left
**Massachusetts Institute of Technology (MIT)** — Ph.D. in Computer Science (CSAIL)
::: 30 right
Sep 2020 – May 2025
::: end
- Dissertation: *Verifiable Multi-Step Reasoning under Bounded Inference Compute* (Advisor: Prof. A. Turing)

::: start 70 left
**Tsinghua University** — B.Eng. in Computer Science & Technology (Rank 3/160, GPA 3.96/4.0)
::: 30 right
Sep 2016 – Jun 2020
::: end

## Selected Publications (* Equal Contribution)
1. **W. Lin***, J. Park*, R. Singh. *Structured Tree Search for Long-Horizon Code Synthesis*. **NeurIPS 2024 (Oral, Top 0.5%)**.
2. **W. Lin**, M. Chen, S. Kumar. *Sparse Attention Routing for Sub-Linear Context Generalization*. **ICML 2024 (Spotlight)**.
3. **W. Lin**, H. Zhao. *Certified Hallucination Bounds in Retrieval-Augmented Language Models*. **ICLR 2023**.

## Research Experience & Grants
::: start 70 left
**Google DeepMind** — Research Scientist Intern, Reasoning Team
::: 30 right
May 2024 – Aug 2024
::: end
- Designed verifier-guided RL post-training recipe achieving **+11.4% pass@1** on SWE-bench Verified with 40% fewer rollouts.

## Honors & Service
- **Fellowships:** NVIDIA Graduate Fellowship (2024), MIT Presidential Fellowship (2020)
- **Program Committee / Reviewer:** NeurIPS (Top Reviewer 2024), ICML, ICLR, ACL
`

const CN_TECH_PRO_MD = `::: headStart
# 陈墨白
icon:phone 138-0013-8000 · icon:email mobai.chen@example.dev · icon:location 上海 · icon:github [github.com/chenmobai](https://github.com/chenmobai)
::: headEnd

## 个人优势
6 年高并发互联网核心系统与前端工程架构经验，主导过千万级 DAU 平台内核重构与 AI Agent 工作流落地，具备从 0 到 1 架构设计、性能优化与跨团队技术推进能力。

## 工作经历
::: start 42 left
**字节跳动 · 基础架构与效能部**
::: 30 center
资深全栈架构师
::: 28 right
2022.07 – 至今
::: end
- 主导新一代云端协作工作台内核重构，采用边缘缓存 + 增量同步协议，核心文档首屏 LCP 从 **2.6s 降至 0.85s（-67%）**，月活服务 **480 万+** 创作者。
- 设计并落地 MCP Agent 工具协议与安全沙箱，打通自动化任务编排链路，推动内部研发与交付效率提升 **2.8 倍**。
- 建立前端设计 Token 体系与自动化视觉回归门禁，将跨端样式缺陷率降低 **79%**。

::: start 42 left
**蚂蚁集团 · 体验技术部**
::: 30 center
高级前端工程师
::: 28 right
2020.07 – 2022.06
::: end
- 负责企业级低代码可视化编排器核心画布引擎开发，支持 5000+ 节点 60fps 流畅缩放与原子级撤销重做。
- 推动构建链路迁移至 ESM + 分片预加载，主包体积缩减 **58%**，CI 发布耗时由 14 分钟压缩至 3.2 分钟。

## 教育背景
::: start 65 left
**复旦大学** · 软件工程 · 硕士（专业前 5%）
::: 35 right
2017.09 – 2020.06
::: end

## 专业技能
- **工程与语言：** \`TypeScript\` \`React 19\` \`Node.js\` \`Go\` \`SQL\` \`Cloudflare Workers\`
- **架构与专项：** 富文本 / 画布引擎、性能调优、Design System、MCP / LLM Agent 工程化
`

const CN_CAMPUS_PRO_MD = `::: headStart
::: start 76 left
# 林知夏
**求职意向：前端 / AI 应用开发工程师（2026 届校招）**
icon:phone 139-8888-2026 · icon:email zhixia.lin@example.edu.cn · icon:location 北京 · icon:github [github.com/linzhixia](https://github.com/linzhixia)
::: 24 right
![个人头像](/images/avatar-placeholder.svg)
::: end
::: headEnd

## 教育背景
::: start 68 left
**浙江大学** · 计算机科学与技术 · 本科（GPA 3.91/4.0 · 专业前 4%）
::: 32 right
2022.09 – 2026.06
::: end
- 主修课程：数据结构与算法（98）、操作系统（95）、计算机网络（96）、分布式系统、机器学习。

## 实习经历
::: start 42 left
**腾讯 · WXG 微信技术架构部**
::: 30 center
前端开发实习生
::: 28 right
2025.06 – 2025.09
::: end
- 参与跨端内容编辑器核心模块研发，基于虚拟滚动与按需渲染解决万字长文输入卡顿，输入延迟从 **140ms 降至 18ms**。
- 独立负责 PDF/Word 导出校验与自动化回归脚本，覆盖 100+ 排版模板，提前拦截 17 个线上样式回归问题。

## 项目经历
::: start 68 left
**面向 AI Agent 的智能文档协同工作台** · 核心开发者（GitHub 1.2k Stars）
::: 32 right
2024.11 – 2025.05
::: end
- 设计声明式布局指令与所见即所得双引擎，实现源码、富文本与画布直改三态无损双向同步。
- 接入标准 MCP 工具接口与流式高亮观摩页，支持外部 Agent 精准局部改写并自动输出 A4/Letter 双规格文档。

## 专业技能与荣誉
- **技术栈：** \`TypeScript\` \`React\` \`Vue 3\` \`Tailwind CSS\` \`Node.js\` \`Vite\` \`PostgreSQL\`
- **奖项荣誉：** 国家奖学金（2024）、ICPC 亚洲区域赛银牌、校级一等奖学金
`

const CN_BIZ_PRO_MD = `::: headStart
# 沈清川
**高级产品经理 · 商业增长与 AI 产品**
icon:phone 137-0021-9090 · icon:email qingchuan.shen@example.com · icon:location 深圳 / 上海
::: headEnd

## 核心价值
5 年 B/C 端融合产品与 SaaS 商业化增长经验，擅长从用户痛点拆解、指标体系搭建到国际化定价包装，累计主导产品线年经常性收入（ARR）增长超 **3,200 万元**。

## 工作经历
::: start 44 left
**飞书 · 效率套件产品部**
::: 28 center
高级产品经理
::: 28 right
2022.08 – 至今
::: end
- 负责文档与智能工作流产品商业化改版，推出「免登录极速体验 + 专业权益分层」漏斗，新客 7 日留存提升 **+19pp**，付费转化率提升 **86%**。
- 主导面向海外市场的双语化与合规改造，落地多币种定价与模板生态，海外自然搜索流量 6 个月增长 **3.4 倍**。

::: start 44 left
**小红书 · 商业化增长部**
::: 28 center
产品经理
::: 28 right
2020.07 – 2022.07
::: end
- 搭建创作者成长诊断面板与内容关键词雷达，帮助腰部创作者平均曝光提升 **42%**，工具日活突破 **65 万**。

## 教育背景
::: start 68 left
**上海交通大学** · 工商管理与信息系统 · 本科（GPA 3.85/4.0）
::: 32 right
2016.09 – 2020.06
::: end

## 专业能力
- **产品方法：** PLG 增长漏斗、A/B 实验设计、定价与会员体系、AI 产品评测与提示词工作流
- **工具与数据：** \`SQL\` \`Python\` \`Figma\` \`Amplitude\` \`Tableau\` · 英语 CET-6（618）可作为工作语言
`

const CN_BILINGUAL_MD = `::: headStart
# Lin Zhou (周林)
**Senior Solutions Architect / 资深云解决方案架构师**
icon:email lin.zhou@example.com · icon:phone +86 138-0000-8899 · icon:location Singapore / Shanghai · icon:linkedin [linkedin.com/in/linzhou](https://linkedin.com/in/linzhou)
::: headEnd

## Professional Summary / 个人简介
Bilingual Solutions Architect (EN/ZH native fluency) with 6+ years designing cross-border SaaS & cloud architectures across APAC. Delivered **\$18M+ enterprise wins** across fintech and AI workloads.

## Work Experience / 工作经历
::: start 66 left
**Cloudflare** — Senior Solutions Architect (APAC)
::: 34 right
2022.04 – Present
::: end
- Architected Zero Trust & Workers edge migration blueprints for **30+ enterprise accounts**, cutting global API p95 latency by **54%** and cloud egress costs by **41%**.
- Authored bilingual technical reference architectures and led executive briefings across Singapore, Hong Kong, and Shanghai.

::: start 66 left
**Amazon Web Services (AWS)** — Solutions Architect
::: 34 right
2019.07 – 2022.03
::: end
- Led high-availability multi-region Kubernetes & FinOps optimization for top gaming and e-commerce clients (supporting **2M+ peak concurrency**).

## Education & Certifications / 教育与认证
::: start 66 left
**National University of Singapore (NUS)** — M.Comp. in Computer Science
::: 34 right
2017.08 – 2019.06
::: end
- AWS Solutions Architect Professional · CKA · Fluent English & Mandarin
`

const EN_QUANT_MD = `::: headStart
# Daniel Park
**Quantitative Researcher · Systematic Equities & Low-Latency Execution**
icon:email daniel.park@example.com · icon:phone +1 (646) 555-0182 · icon:location New York, NY · icon:github [github.com/dpark-quant](https://github.com/dpark-quant)
::: headEnd

## Experience
::: start 68 left
**Citadel Securities** — Quantitative Researcher, Systematic Market Making
::: 32 right
Jul 2022 – Present
::: end
- Designed intraday alpha signals across US equity options using order-book microstructure features, increasing out-of-sample Sharpe by **+0.42** on **\$1.8B** daily notional.
- Re-engineered C++20 backtesting simulator with SIMD vectorization, cutting 10-year tick replay runtime from **4.5 hours to 22 minutes**.

::: start 68 left
**Two Sigma** — Quantitative Research Intern
::: 32 right
Jun 2021 – Aug 2021
::: end
- Built Bayesian regime-switching volatility estimators over macro futures; reduced drawdown variance by **18%** across stress episodes.

## Education
::: start 68 left
**Massachusetts Institute of Technology (MIT)** — M.Fin. & B.S. Applied Mathematics (GPA 4.9/5.0)
::: 32 right
Sep 2017 – Jun 2022
::: end
- Putnam Mathematical Competition Top 100 · TA for Stochastic Calculus & Statistical Learning

## Skills
- **Programming:** \`C++20\` \`Python\` \`kdb+/q\` \`NumPy\` \`PyTorch\` \`CUDA\` \`Linux\`
`

const CN_MECHANICAL_MD = `::: headStart
::: start 76 left
# 陈明轩
**机械结构与智能制造工程师 · 3 年整机结构研发经验**
icon:phone 138-6612-8801 · icon:email mingxuan.chen@example.cn · icon:location 苏州 / 上海
::: 24 right
![个人头像](/images/avatar-placeholder.svg)
::: end
::: headEnd

## 教育背景
::: start 38 left
**哈尔滨工业大学** \`985\` \`211\`
::: 34 center
机械设计制造及其自动化 · 硕士
::: 28 right
2020.09 – 2023.06
::: end
- 主修课程：机械设计、有限元分析（FEA）、机电一体化控制、精密加工与公差配合（GD&T）。

::: start 38 left
**华中科技大学** \`985\` \`211\`
::: 34 center
机械工程 · 本科
::: 28 right
2016.09 – 2020.06
::: end
- GPA 3.78/4.0（专业前 10%），获全国大学生机械创新设计大赛全国一等奖。

## 工作经历
::: start 38 left
**汇川技术 · 工业自动化事业部**
::: 34 center
高级机械结构工程师
::: 28 right
2023.07 – 至今
::: end
- 主导新一代六轴协作机器人关节模组与轻量化铝镁合金壳体结构设计，整机减重 **14.5%**，重复定位精度达 **±0.02mm**。
- 基于 ANSYS 完成关键减速器轴承座模态与静力学仿真优化，共振频率提升 **26%**，批量良率从 91% 提升至 **98.4%**。
- 输出全套 2D 工程图、DFM 工艺评审与 BOM 清单，联动模具/CNC 供应商完成小批试产导入，单机结构件成本降低 **18%**。

## 工程项目与专利
::: start 68 left
**高速视觉分拣并联机械臂整机研发** · 结构负责人
::: 32 right
2024.02 – 2024.11
::: end
- 负责碳纤维连杆与万向铰链耐磨防松结构攻关，实现 **160 次/分钟** 高频节拍连续运行 5000 小时无松动故障。
- 申请并获授权实用新型专利 **2 项**（ZL202420184521.8、ZL202420491073.2）。

## 专业技能与资质
- **三维与仿真软件：** \`SolidWorks\` \`Creo / ProE\` \`AutoCAD\` \`ANSYS Workbench\` \`ABAQUS\` \`MATLAB\`
- **工艺与标准：** 精通注塑/压铸/钣金/CNC 机加工工艺、GD&T 形位公差、FMEA 失效分析与 ISO 9001 质量体系
`

const CN_ELECTRICAL_MD = `::: headStart
# 周启航
**电气自动化与硬件研发工程师**
icon:phone 137-8821-4509 · icon:email qihang.zhou@example.cn · icon:location 深圳 / 杭州
::: headEnd

## 教育背景
::: start 38 left
**西安交通大学** \`985\` \`211\`
::: 34 center
电气工程及其自动化 · 硕士
::: 28 right
2021.09 – 2024.06
::: end
- 研究方向：电力电子变换器与电机伺服驱动控制，发表 EI 会议论文 2 篇。

## 工作与工程经历
::: start 38 left
**阳光电源 · 储能逆变器研发中心**
::: 34 center
电力电子硬件工程师
::: 28 right
2024.07 – 至今
::: end
- 负责 215kW 工商业储能 PCS 主功率回路、IGBT 驱动板及 6 层控制板原理图与 PCB Layout，整机满载效率达 **98.6%**。
- 主导 EMC 传导/辐射整改与双脉冲开关测试，通过优化缓冲吸收电路与地平面分割，一次通过 **CE / UL** 认证测试。

::: start 38 left
**国网电力科学研究院（实习）**
::: 34 center
自动化与 PLC 控制实习生
::: 28 right
2023.06 – 2023.11
::: end
- 独立编写西门子 S7-1500 PLC 联锁逻辑与 WinCC 监控画面，完成 3 座变电站配电柜现场调试交付。

## 核心项目与专利
::: start 68 left
**SiC 碳化硅双向 DC/DC 高频变换器研制** · 硬件主责
::: 32 right
2022.10 – 2024.03
::: end
- 设计 100kHz LLC 谐振磁件与液冷散热方案，功率密度提升 **38%**，获国家发明专利实审 **1 项**。

## 专业技能与证书
- **EDA 与仿真：** \`Altium Designer\` \`Cadence Allegro\` \`LTspice\` \`Simulink\` \`PLECS\` \`西门子 TIA Portal\`
- **测试仪器与证书：** 熟练使用示波器、功率分析仪、频谱仪与热成像仪；持有高压电工证、英语 CET-6
`

const CN_CIVIL_ARCH_MD = `::: headStart
# 林嘉木
**土木工程结构与 BIM 工程师 · 注册二级建造师**
icon:phone 136-9901-3345 · icon:email jiamu.lin@example.cn · icon:location 上海 / 南京
::: headEnd

## 教育背景
::: start 38 left
**同济大学** \`985\` \`211\`
::: 34 center
土木工程（建筑结构方向）· 硕士
::: 28 right
2020.09 – 2023.06
::: end
- GPA 3.82/4.0，主修高层建筑结构设计、混凝土与钢结构、抗震工程、岩土与基础工程。

## 工程实践与工作经历
::: start 38 left
**中国建筑第八工程局 · 华东设计研究院**
::: 34 center
结构与 BIM 工程师
::: 28 right
2023.07 – 至今
::: end
- 参与 18 万㎡ 超高层商业综合体主体结构建模与抗震性能化分析，运用 PKPM/YJK 完成 4 个核心筒配筋优化，节约用钢量 **6.8%**。
- 负责机电与土建全专业 Revit BIM 碰撞检查，提前消除管线综合冲突 **420+ 处**，减少现场返工损失约 **180 万元**。

::: start 38 left
**华东建筑设计研究院（实习）**
::: 34 center
结构设计实习生
::: 28 right
2022.07 – 2022.12
::: end
- 协助完成三甲医院门诊楼基础选型与施工图校审，熟练掌握国家建筑抗震、荷载与混凝土设计规范。

## 专业技能与执业证书
- **设计软件：** \`AutoCAD\` \`Revit (BIM)\` \`PKPM\` \`YJK 盈建科\` \`MIDAS Gen\` \`Navisworks\` \`广联达\`
- **执业资格：** 注册二级建造师（建筑工程）、注册结构工程师基础考试合格、BIM 一级技能证书
`

const CN_GRAD_REEXAM_MD = `::: headStart
::: start 76 left
# 苏清源
**报考方向：计算机与人工智能学术硕士（2026 级研究生复试）**
icon:phone 158-0026-7712 · icon:email qingyuan.su@example.edu.cn · icon:location 武汉 · 初试总分 406（专业第 3）
::: 24 right
![个人头像](/images/avatar-placeholder.svg)
::: end
::: headEnd

## 教育背景
::: start 38 left
**武汉大学** \`985\` \`211\`
::: 34 center
信息与计算科学 · 本科
::: 28 right
2022.09 – 2026.06
::: end
- **学业成绩：** 加权平均分 **91.6 / 100**（GPA 3.92/4.0），专业排名 **2 / 96（前 2.1%）**；英语 CET-6 **612 分**。
- **核心课程：** 数学分析（96）、高等代数（95）、概率论与数理统计（97）、机器学习（95）、数据结构与算法（98）。

## 科研经历
::: start 68 left
**国家自然科学基金面上项目 · 多模态医学影像轻量化分割研究** · 本科科研助理
::: 32 right
2024.03 – 至今
::: end
- 针对小样本病理切片标注稀缺问题，提出基于跨尺度注意力蒸馏的半监督分割框架，在公开基准上 Dice 系数提升 **3.8%**，参数量压缩 **42%**。
- 负责完整数据预处理、消融实验设计与英文论文撰写及返修工作。

::: start 68 left
**大学生创新创业训练计划（国家级）· 边缘端时序异常检测** · 项目负责人
::: 32 right
2023.05 – 2024.04
::: end
- 带领 4 人小组完成工业传感器实时异常检测模型部署，结题评审获评**国家级优秀项目**。

## 论文与竞赛荣誉
- **学术论文：** Q. Su et al., *"Cross-Scale Knowledge Distillation for Semi-Supervised Medical Segmentation"*, **MICCAI 2025（CCF-B，第一作者）**。
- **竞赛获奖：** 全国大学生数学建模竞赛**国家一等奖**（2024）、美国大学生数学建模竞赛 **Meritorious Winner**（2024）。
- **荣誉奖项：** 2023–2024、2024–2025 连续两年**国家奖学金**、校级三好学生标兵。

## 科研技能
- **编程与框架：** 熟练使用 \`Python\` \`PyTorch\` \`C++\` \`LaTeX\` \`Linux\`，熟悉 Git 实验管理与英文文献精读写作。
`

const CN_LAW_LEGAL_MD = `::: headStart
# 沈知白
**企业法务与商事争议解决律师 · 法律职业资格 A 证**
icon:phone 139-2210-6638 · icon:email zhibai.shen@example.cn · icon:location 北京 / 上海
::: headEnd

## 教育背景
::: start 38 left
**中国政法大学** \`211\` \`双一流\`
::: 34 center
民商法学 · 硕士
::: 28 right
2020.09 – 2023.06
::: end
- GPA 3.86/4.0，硕士论文获评校级优秀毕业论文，英语专业八级（TEM-8）/ 法律英语 LEC 优秀。

::: start 38 left
**西南政法大学**
::: 34 center
法学 · 本科
::: 28 right
2016.09 – 2020.06
::: end

## 执业与工作经历
::: start 38 left
**金杜律师事务所 · 争议解决与合规部**
::: 34 center
执业律师 / 资深律师助理
::: 28 right
2023.07 – 至今
::: end
- 主办及参与商事合同纠纷、股权回购与知识产权诉讼/仲裁案件 **18 起**（累计标的额超 **4.2 亿元**），其中 11 起获胜诉或有利调解结案。
- 负责 3 家跨境科技企业数据出境合规、GDPR/《个人信息保护法》隐私政策及标准商用 SaaS 协议模板体系搭建，合同审阅平均周期缩短 **40%**。

::: start 38 left
**君合律师事务所（实习）**
::: 34 center
公司并购与资本市场实习生
::: 28 right
2022.06 – 2022.12
::: end
- 参与 2 起 B 轮投融资法律尽职调查，独立撰写核查清单、尽调报告分章及交易文件修订批注。

## 执业资质与专业技能
- **专业资格：** 国家统一法律职业资格证书（A 证）、律师执业证、证券从业资格、企业合规师
- **检索与工具：** 精通 \`威科先行\` \`北大法宝\` \`Westlaw\` \`LexisNexis\` 中英文法律检索及中英双语合同起草审阅
`

const CN_ACCOUNTING_CPA_MD = `::: headStart
# 许安然
**高级财务审计与内控专员 · CPA 专业阶段全科通过**
icon:phone 135-8809-1204 · icon:email anran.xu@example.cn · icon:location 上海
::: headEnd

## 教育背景
::: start 38 left
**上海财经大学** \`211\` \`双一流\`
::: 34 center
会计硕士（MPAcc）
::: 28 right
2021.09 – 2023.06
::: end
- GPA 3.88/4.0，获全国 MPAcc 案例大赛华东区二等奖。

## 工作与审计经历
::: start 38 left
**普华永道中天会计师事务所（PwC）**
::: 34 center
高级审计员（SA1）
::: 28 right
2023.07 – 至今
::: end
- 作为现场负责人（AIC）统筹 **4 家** A 股/港股上市制造与消费企业年报审计及内控测试，管理 5 人外勤小组按期零差错出具审计报告。
- 独立负责收入确认、存货跌价与合并报表抵销底稿复核，通过 Python/Power Query 自动化对账脚本将凭证抽样核对工时压缩 **55%**。

::: start 38 left
**中金公司 · 财务与资金管理部（实习）**
::: 34 center
财务分析实习生
::: 28 right
2022.07 – 2022.11
::: end
- 搭建月度预算执行差异分析看板与现金流滚动预测模型，支持管理层季度经营复盘会议。

## 资格证书与技能
- **核心证书：** 注册会计师（CPA 专业阶段 6 科全过）、ACCA 11 科通过、初级会计职称、英语 CET-6（598）
- **财务工具：** 精通 \`SAP\` \`用友 NC\` \`Excel VBA / Power Query\` \`SQL\` \`Wind\`，熟悉中国会计准则（CAS）与国际准则（IFRS）
`

const CN_TEACHER_EDU_MD = `::: headStart
::: start 76 left
# 陆青禾
**高中语文教师应聘 · 高中语文教资 · 普通话一级乙等**
icon:phone 138-5520-9031 · icon:email qinghe.lu@example.edu.cn · icon:location 南京 / 杭州
::: 24 right
![个人头像](/images/avatar-placeholder.svg)
::: end
::: headEnd

## 教育背景
::: start 38 left
**北京师范大学** \`985\` \`211\`
::: 34 center
学科教学（语文）· 硕士
::: 28 right
2023.09 – 2026.06
::: end
- GPA 3.90/4.0（专业前 5%），研究方向为新课标大单元教学设计与整本书阅读指导。

::: start 38 left
**南京师范大学** \`211\`
::: 34 center
汉语言文学（师范）· 本科
::: 28 right
2019.09 – 2023.06
::: end
- 连续三年获校级一等奖学金、校级优秀师范生。

## 教学与实习经历
::: start 38 left
**北京市重点示范中学（教育实习）**
::: 34 center
高二语文实习教师 & 实习班主任
::: 28 right
2025.02 – 2025.06
::: end
- 独立承担 2 个班共 **92 名** 学生的古诗文与现代文阅读教学，累计授课 **64 课时**，所带班级期中语文平均分提升 **6.4 分**。
- 协助班主任开展主题班会、学习小组帮扶与 28 人次家校深度沟通，公开汇报课获教研组**一等奖评价**。

::: start 38 left
**南京某外国语学校（暑期支教与教研）**
::: 34 center
写作课程助教
::: 28 right
2024.07 – 2024.08
::: end
- 编写《议论文思辨写作 12 讲》校本讲义与分层作业题库，学生课堂参与度获 96% 满意评分。

## 教师资格与教学特长
- **资格证书：** 高级中学语文教师资格证、普通话水平测试**一级乙等**、英语 CET-6、计算机二级 MS Office
- **教学能力：** 精通希沃白板、微课录制、大单元教案设计与班级德育管理；硬笔/粉笔字获省级师范生技能大赛一等奖
`

const CN_MEDIA_PR_MD = `::: headStart
# 顾星遥
**新媒体内容运营与品牌公关 · 擅长爆款内容增长与整合营销**
icon:phone 186-0092-3318 · icon:email xingyao.gu@example.cn · icon:location 上海 / 杭州
::: headEnd

## 工作与运营经历
::: start 38 left
**观夏 / 新消费品牌市场部**
::: 34 center
资深新媒体内容运营
::: 28 right
2023.05 – 至今
::: end
- 统筹品牌小红书、微信公众号与抖音官方矩阵日更及 KOC 达人种草投放，1 年内矩阵总粉丝从 8 万增长至 **42 万**。
- 策划「城市季风」新品整合传播战役，联合 60+ 垂直博主共创内容，全网总曝光破 **2,800 万**，自然搜索指数环比提升 **310%**，直接带动新品首月 GMV 破 **640 万元**。

::: start 38 left
**奥美（Ogilvy）中国 · 品牌公关组**
::: 34 center
公关传播专员
::: 28 right
2021.07 – 2023.04
::: end
- 服务 2 家世界 500 强快消与科技客户，独立撰写新闻通稿、高管发言稿及危机公关 QA 手册 80+ 篇，核心媒体转发率达 **78%**。

## 代表传播案例
::: start 68 left
**春季限定联名快闪事件营销** · 内容与达人负责人
::: 32 right
2024.03 – 2024.05
::: end
- 通过“打卡攻略 + 情绪文案 + 线下装置”闭环打造小红书自然爆文 **14 篇**（单篇最高点赞 3.8 万），线下活动核销转化率达 **24%**。

## 教育背景与工具技能
::: start 68 left
**复旦大学** · 新闻传播学 · 本科（GPA 3.80/4.0）
::: 32 right
2017.09 – 2021.06
::: end
- **内容与数据工具：** \`剪映专业版\` \`Premiere\` \`Figma\` \`Photoshop\` \`秀米\` \`千瓜 / 蝉妈妈数据分析\` · 英语 IELTS 7.5
`

const CN_MEDICAL_NURSE_MD = `::: headStart
::: start 76 left
# 温书瑶
**临床护理 / 临床医学规培 · 持有执业护师资格证**
icon:phone 137-0058-4429 · icon:email shuyao.wen@example.cn · icon:location 成都 / 重庆
::: 24 right
![个人头像](/images/avatar-placeholder.svg)
::: end
::: headEnd

## 教育背景
::: start 38 left
**四川大学华西医学中心** \`985\` \`211\`
::: 34 center
护理学 · 本科
::: 28 right
2021.09 – 2025.06
::: end
- GPA 3.85/4.0，主修内科护理学、外科护理学、急危重症护理、临床药理学、医学统计学。

## 临床实习与科室轮转经历
::: start 38 left
**四川大学华西医院（三甲）**
::: 34 center
临床实习护士（轮转 8 大核心科室）
::: 28 right
2024.06 – 2025.04
::: end
- 圆满完成心内科、普外科、ICU 重症监护室、急诊科、手术室等 8 个科室轮转，累计配合完成危重患者抢救 **30+ 例**，独立完成静脉穿刺、动脉采血、心电监护、吸痰及术后护理零差错。
- 参与科室「静脉导管感染预防」品管圈（QCC）改进项目，规范床旁交接核查表，协助将导管相关并发症发生率降低 **28%**。
- 获评 2025 届**院级优秀实习生**，患者及家属护理满意度表扬信 6 封。

## 科研实践与荣誉
- **临床科研：** 参与《老年慢病患者出院随访依从性影响因素调查》课题（负责 240 份问卷采集与 SPSS 数据分析），核心期刊在投（第二作者）。
- **荣誉奖项：** 校级一等奖学金、全国大学生护理技能竞赛西南赛区二等奖。

## 执业资质与技能
- **执业证书：** 护士执业资格考试通过、美国心脏协会 BLS（基础生命支持）急救认证、英语 CET-6
- **信息与科研工具：** 熟练操作医院 HIS / 电子病历护理系统、\`SPSS\` 统计分析与中英文文献检索（PubMed / 知网）
`

const CN_HR_ADMIN_MD = `::: headStart
# 唐景行
**人力资源 HRBP 与招聘配置专员 · 擅长校园/社招交付与组织效能**
icon:phone 188-2031-7760 · icon:email jingxing.tang@example.cn · icon:location 广州 / 深圳
::: headEnd

## 工作经历
::: start 38 left
**美的集团 · 数字化与研发人力资源部**
::: 34 center
招聘与 HRBP 专员
::: 28 right
2022.07 – 至今
::: end
- 独立负责研发与供应链 120 人团队端到端社招与校招交付，年均闭环核心岗位 **58 个**（含 12 个稀缺高阶专家岗），平均招聘周期从 48 天缩短至 **29 天**，Offer 接受率提升至 **86%**。
- 搭建新人 30/60/90 天融入追踪机制与季度绩效校准工作坊，推动核心研发团队年度主动离职率由 13.5% 降至 **7.8%**。
- 精通劳动法实务与员工关系处理，独立妥善处理绩效沟通与合同变更 **20+ 起**，全年保持零劳动仲裁纠纷。

::: start 38 left
**宝洁（P&G）中国 · 人力资源部（实习）**
::: 34 center
校招与雇主品牌实习生
::: 28 right
2021.09 – 2022.03
::: end
- 筹办 6 所重点高校秋季宣讲会与空中双选会，简历投递量同比增长 **35%**，筛选与面试协调好评率 98%。

## 教育背景与专业资质
::: start 68 left
**中山大学** \`985\` \`211\` · 人力资源管理 · 本科（GPA 3.81/4.0）
::: 32 right
2018.09 – 2022.06
::: end
- **资格证书与工具：** 企业人力资源管理师（二级）、英语 CET-6（604）、熟练使用 \`Moka / 北森 ATS\` \`飞书人事\` \`Excel 数据透视表\` 与薪酬调研分析
`

// ---- 46 Flagship Template Specifications ----
const FLAGSHIP_SPECS = [
  // 10 US / EU / SG English ATS Flagship
  { id: 'fg_01_ivy_classic', name: 'Ivy League Classic (ATS)', arch: 'ivy-serif', accent: '#18181B', ink: '#18181B', muted: '#52525B', font: 'Noto Serif SC', bodyFont: "Georgia, 'Times New Roman', 'Noto Serif SC', serif", headingFont: "Georgia, 'Times New Roman', 'Noto Serif SC', serif", lang: 'en', paper: 'letter', tags: ['英文', '外企', '极简', 'ATS', '社招', '金融'], md: EN_FINANCE_MD },
  { id: 'fg_02_silicon_mono', name: 'Silicon Mono (SWE · ATS)', arch: 'silicon-mono', accent: '#0072E5', ink: '#18181B', muted: '#52525B', font: 'Noto Sans SC', bodyFont: "'Inter', -apple-system, 'Noto Sans SC', sans-serif", headingFont: "'Inter', -apple-system, sans-serif", lang: 'en', paper: 'letter', tags: ['英文', '外企', '极简', 'ATS', '前端', '后端', '程序员'], md: EN_SWE_MD },
  { id: 'fg_03_wallstreet_quant', name: 'Wall Street Finance & Quant', arch: 'ivy-serif', accent: '#1E3A5F', ink: '#18181B', muted: '#52525B', font: 'Noto Serif SC', bodyFont: "Georgia, 'Times New Roman', 'Noto Serif SC', serif", headingFont: "Georgia, 'Times New Roman', serif", lang: 'en', paper: 'letter', tags: ['英文', '外企', '金融', '量化交易', 'ATS', '社招'], md: EN_QUANT_MD },
  { id: 'fg_04_mbb_consulting', name: 'MBB Strategy Consulting', arch: 'swiss-grid', accent: '#0F4C81', ink: '#18181B', muted: '#52525B', font: 'Noto Sans SC', bodyFont: "'Inter', -apple-system, 'Noto Sans SC', sans-serif", headingFont: "'Inter', -apple-system, sans-serif", lang: 'en', paper: 'letter', tags: ['英文', '外企', '商务', '商业分析', 'ATS', '社招'], md: EN_CONSULTING_MD },
  { id: 'fg_05_faang_product', name: 'Silicon Valley Product', arch: 'atelier-rail', accent: '#0072E5', ink: '#18181B', muted: '#52525B', font: 'Noto Sans SC', bodyFont: "'Inter', -apple-system, 'Noto Sans SC', sans-serif", headingFont: "'Inter', -apple-system, sans-serif", lang: 'en', paper: 'letter', tags: ['英文', '外企', '产品经理', '增长', 'ATS', '社招'], md: EN_PM_MD },
  { id: 'fg_06_london_minimal', name: 'London & EU Minimal', arch: 'swiss-grid', accent: '#334155', ink: '#18181B', muted: '#52525B', font: 'Noto Sans SC', bodyFont: "'Inter', -apple-system, 'Noto Sans SC', sans-serif", headingFont: "'Inter', -apple-system, sans-serif", lang: 'en', paper: 'a4', tags: ['英文', '外企', '极简', 'ATS', '社招', '通用'], md: EN_PM_MD },
  { id: 'fg_07_nordic_crisp', name: 'Nordic Crisp Sans', arch: 'atelier-rail', accent: '#0F766E', ink: '#18181B', muted: '#52525B', font: 'Noto Sans SC', bodyFont: "'Inter', -apple-system, 'Noto Sans SC', sans-serif", headingFont: "'Inter', -apple-system, sans-serif", lang: 'en', paper: 'a4', tags: ['英文', '外企', '极简', '设计', 'ATS', '社招'], md: EN_SWE_MD },
  { id: 'fg_08_boardroom_vp', name: 'Boardroom Executive VP', arch: 'executive-banner', accent: '#1E293B', ink: '#18181B', muted: '#52525B', font: 'Noto Sans SC', bodyFont: "'Inter', -apple-system, 'Noto Sans SC', sans-serif", headingFont: "'Inter', -apple-system, sans-serif", lang: 'en', paper: 'letter', tags: ['英文', '外企', '商务', '社招', '经验丰富', 'ATS'], md: EN_PM_MD },
  { id: 'fg_09_staff_architect', name: 'Staff Engineer Architect', arch: 'blueprint-spec', accent: '#1D4ED8', ink: '#18181B', muted: '#52525B', font: 'Noto Sans SC', bodyFont: "'Inter', -apple-system, 'Noto Sans SC', sans-serif", headingFont: "'Inter', -apple-system, sans-serif", lang: 'en', paper: 'letter', tags: ['英文', '外企', '极客', '后端', '云架构师', 'ATS'], md: EN_SWE_MD },
  { id: 'fg_10_singapore_global', name: 'APAC Global Bilingual', arch: 'metro-tint', accent: '#0072E5', ink: '#18181B', muted: '#52525B', font: 'Noto Sans SC', bodyFont: "'Inter', 'Noto Sans SC', sans-serif", headingFont: "'Inter', 'Noto Sans SC', sans-serif", lang: 'bilingual', paper: 'a4', tags: ['英文', '外企', '双语', '社招', 'ATS', '通用'], md: CN_BILINGUAL_MD },

  // 6 Academic & Research Multi-Page CV
  { id: 'fg_11_latex_academic', name: 'LaTeX Academic CV', arch: 'academic-cv', accent: '#18181B', ink: '#18181B', muted: '#52525B', font: 'Noto Serif SC', bodyFont: "Georgia, 'Noto Serif SC', serif", headingFont: "Georgia, 'Noto Serif SC', serif", lang: 'en', paper: 'letter', tags: ['英文', '科研', '科研论文', '研究生复试', 'ATS'], md: EN_ACADEMIC_MD },
  { id: 'fg_12_ai_researcher', name: 'AI / ML Lab Researcher', arch: 'silicon-mono', accent: '#4F46E5', ink: '#18181B', muted: '#52525B', font: 'Noto Sans SC', bodyFont: "'Inter', 'Noto Sans SC', sans-serif", headingFont: "'Inter', sans-serif", lang: 'en', paper: 'letter', tags: ['英文', 'AI', '算法工程师', '大模型', '科研', 'ATS'], md: EN_ACADEMIC_MD },
  { id: 'fg_13_phd_fellowship', name: 'PhD & Fellowship CV', arch: 'academic-cv', accent: '#1E3A5F', ink: '#18181B', muted: '#52525B', font: 'Noto Serif SC', bodyFont: "Georgia, 'Noto Serif SC', serif", headingFont: "Georgia, 'Noto Serif SC', serif", lang: 'en', paper: 'a4', tags: ['英文', '科研', '科研经历', '研究生复试', 'ATS'], md: EN_ACADEMIC_MD },
  { id: 'fg_14_clinical_medical', name: 'Clinical & Medical CV', arch: 'ivy-serif', accent: '#0F766E', ink: '#18181B', muted: '#52525B', font: 'Noto Serif SC', bodyFont: "Georgia, 'Noto Serif SC', serif", headingFont: "Georgia, 'Noto Serif SC', serif", lang: 'en', paper: 'letter', tags: ['英文', '科研', '医院药师', 'ATS', '社招'], md: EN_ACADEMIC_MD },
  { id: 'fg_15_faculty_tenure', name: 'Faculty Tenure Dossier', arch: 'academic-cv', accent: '#7C2D12', ink: '#18181B', muted: '#52525B', font: 'Noto Serif SC', bodyFont: "Georgia, 'Noto Serif SC', serif", headingFont: "Georgia, 'Noto Serif SC', serif", lang: 'en', paper: 'letter', tags: ['英文', '科研', '教育学', '科研论文', 'ATS'], md: EN_ACADEMIC_MD },
  { id: 'fg_16_arch_portfolio', name: 'Architecture & Design CV', arch: 'swiss-grid', accent: '#18181B', ink: '#18181B', muted: '#52525B', font: 'Noto Sans SC', bodyFont: "'Inter', 'Noto Sans SC', sans-serif", headingFont: "'Inter', sans-serif", lang: 'en', paper: 'a4', tags: ['英文', '设计', '艺术与设计', '极简', 'ATS'], md: EN_PM_MD },

  // 8 Swiss Grid & Figma Studio Modern Editorial
  { id: 'fg_17_swiss_grid', name: 'Swiss Architectural Grid', arch: 'swiss-grid', accent: '#18181B', ink: '#18181B', muted: '#52525B', font: 'Noto Sans SC', bodyFont: "'Inter', 'Noto Sans SC', sans-serif", headingFont: "'Inter', 'Noto Sans SC', sans-serif", lang: 'en', paper: 'a4', tags: ['英文', '极简', '设计', '前端', 'ATS', '社招'], md: EN_SWE_MD },
  { id: 'fg_18_atelier_rail', name: 'Atelier Cobalt Rail', arch: 'atelier-rail', accent: '#0072E5', ink: '#18181B', muted: '#52525B', font: 'Noto Sans SC', bodyFont: "'Inter', 'Noto Sans SC', sans-serif", headingFont: "'Inter', 'Noto Sans SC', sans-serif", lang: 'en', paper: 'a4', tags: ['英文', '极简', '产品经理', '前端', 'ATS', '社招'], md: EN_SWE_MD },
  { id: 'fg_19_editorial_serif', name: 'Editorial Magazine Serif', arch: 'ivy-serif', accent: '#7B2CBF', ink: '#18181B', muted: '#52525B', font: 'Noto Serif SC', bodyFont: "'Inter', 'Noto Sans SC', sans-serif", headingFont: "Georgia, 'Noto Serif SC', serif", lang: 'en', paper: 'a4', tags: ['英文', '设计', '品牌设计', '内容营销', 'ATS'], md: EN_PM_MD },
  { id: 'fg_20_metro_clean', name: 'Metro Studio Band', arch: 'metro-tint', accent: '#0D7A40', ink: '#18181B', muted: '#52525B', font: 'Noto Sans SC', bodyFont: "'Inter', 'Noto Sans SC', sans-serif", headingFont: "'Inter', 'Noto Sans SC', sans-serif", lang: 'en', paper: 'a4', tags: ['英文', '极简', '通用', '社招', 'ATS'], md: EN_SWE_MD },
  { id: 'fg_21_graphite_tech', name: 'Graphite Systems Header', arch: 'executive-banner', accent: '#18181B', ink: '#18181B', muted: '#52525B', font: 'Noto Sans SC', bodyFont: "'Inter', 'Noto Sans SC', sans-serif", headingFont: "'Inter', 'Noto Sans SC', sans-serif", lang: 'en', paper: 'letter', tags: ['英文', '极客', '后端', 'DevOps工程师', 'ATS'], md: EN_SWE_MD },
  { id: 'fg_22_blueprint_spec', name: 'Blueprint Spec Sheet', arch: 'blueprint-spec', accent: '#0072E5', ink: '#18181B', muted: '#52525B', font: 'Noto Sans SC', bodyFont: "'Inter', 'Noto Sans SC', sans-serif", headingFont: "'JetBrains Mono', 'Inter', monospace", lang: 'en', paper: 'letter', tags: ['英文', '极客', '开源项目', '前端', '后端', 'ATS'], md: EN_SWE_MD },
  { id: 'fg_23_warm_sand', name: 'Warm Editorial Studio', arch: 'metro-tint', accent: '#B45309', ink: '#18181B', muted: '#52525B', font: 'Noto Serif SC', bodyFont: "'Inter', 'Noto Sans SC', sans-serif", headingFont: "Georgia, 'Noto Serif SC', serif", lang: 'en', paper: 'a4', tags: ['英文', '设计', '市场营销', '品牌策划', 'ATS'], md: EN_PM_MD },
  { id: 'fg_24_cobalt_precision', name: 'Cobalt Precision Studio', arch: 'swiss-grid', accent: '#0072E5', ink: '#18181B', muted: '#52525B', font: 'Noto Sans SC', bodyFont: "'Inter', 'Noto Sans SC', sans-serif", headingFont: "'Inter', 'Noto Sans SC', sans-serif", lang: 'en', paper: 'a4', tags: ['英文', '极简', '互联网', '通用', 'ATS', '社招'], md: EN_SWE_MD },

  // 12 Next-Gen CN Pro & Bilingual Flagship
  { id: 'fg_25_cn_campus_pro', name: '清朗校招 Pro（可选证件照）', arch: 'atelier-rail', accent: '#0072E5', ink: '#18181B', muted: '#52525B', font: 'Noto Sans SC', bodyFont: "'Noto Sans SC', 'Inter', sans-serif", headingFont: "'Noto Sans SC', 'Inter', sans-serif", lang: 'zh', paper: 'a4', tags: ['校招', '应届生', '证件照', '前端', '后端', '极简', 'ATS'], md: CN_CAMPUS_PRO_MD },
  { id: 'fg_26_cn_tech_senior', name: '极净社招 Pro（资深研发）', arch: 'swiss-grid', accent: '#0F4C81', ink: '#18181B', muted: '#52525B', font: 'Noto Sans SC', bodyFont: "'Noto Sans SC', 'Inter', sans-serif", headingFont: "'Noto Sans SC', 'Inter', sans-serif", lang: 'zh', paper: 'a4', tags: ['社招', '后端', '前端', '极简', 'ATS', '互联网'], md: CN_TECH_PRO_MD },
  { id: 'fg_27_cn_architect', name: '大厂架构师 Pro', arch: 'silicon-mono', accent: '#18181B', ink: '#18181B', muted: '#52525B', font: 'Noto Sans SC', bodyFont: "'Noto Sans SC', 'Inter', sans-serif", headingFont: "'Noto Sans SC', 'Inter', sans-serif", lang: 'zh', paper: 'a4', tags: ['社招', '云架构师', '后端', '极客', 'ATS'], md: CN_TECH_PRO_MD },
  { id: 'fg_28_cn_ai_agent', name: 'AI / 大模型工程师 Pro', arch: 'blueprint-spec', accent: '#4F46E5', ink: '#18181B', muted: '#52525B', font: 'Noto Sans SC', bodyFont: "'Noto Sans SC', 'Inter', sans-serif", headingFont: "'Noto Sans SC', 'Inter', sans-serif", lang: 'zh', paper: 'a4', tags: ['AI', '大模型', 'Agent开发', '算法工程师', '社招', '校招', 'ATS'], md: CN_TECH_PRO_MD },
  { id: 'fg_29_cn_product_metrics', name: '产品经理·指标叙事 Pro', arch: 'metro-tint', accent: '#0072E5', ink: '#18181B', muted: '#52525B', font: 'Noto Sans SC', bodyFont: "'Noto Sans SC', 'Inter', sans-serif", headingFont: "'Noto Sans SC', 'Inter', sans-serif", lang: 'zh', paper: 'a4', tags: ['产品经理', '互联网产品', '增长', '社招', 'ATS'], md: CN_BIZ_PRO_MD },
  { id: 'fg_30_cn_data_growth', name: '数据分析 / 商业分析 Pro', arch: 'atelier-rail', accent: '#0F766E', ink: '#18181B', muted: '#52525B', font: 'Noto Sans SC', bodyFont: "'Noto Sans SC', 'Inter', sans-serif", headingFont: "'Noto Sans SC', 'Inter', sans-serif", lang: 'zh', paper: 'a4', tags: ['数据分析', '商业分析', '数据科学家', '社招', '校招', 'ATS'], md: CN_BIZ_PRO_MD },
  { id: 'fg_31_cn_finance_ib', name: '投行 / 金融 / 咨询稳重版', arch: 'ivy-serif', accent: '#1E3A5F', ink: '#18181B', muted: '#52525B', font: 'Noto Serif SC', bodyFont: "'Noto Serif SC', Georgia, serif", headingFont: "'Noto Serif SC', Georgia, serif", lang: 'zh', paper: 'a4', tags: ['金融', '投研', '财务', '商务', '社招', '校招', 'ATS'], md: CN_BIZ_PRO_MD },
  { id: 'fg_32_cn_design_studio', name: '视觉 / UI / 交互设计师 Pro', arch: 'swiss-grid', accent: '#7B2CBF', ink: '#18181B', muted: '#52525B', font: 'Noto Sans SC', bodyFont: "'Noto Sans SC', 'Inter', sans-serif", headingFont: "'Noto Sans SC', 'Inter', sans-serif", lang: 'zh', paper: 'a4', tags: ['UI设计', '视觉设计', '品牌设计', '极简', '社招', 'ATS'], md: CN_BIZ_PRO_MD },
  { id: 'fg_33_cn_ops_marketing', name: '运营 / 增长 / 市场 Pro', arch: 'metro-tint', accent: '#C93312', ink: '#18181B', muted: '#52525B', font: 'Noto Sans SC', bodyFont: "'Noto Sans SC', 'Inter', sans-serif", headingFont: "'Noto Sans SC', 'Inter', sans-serif", lang: 'zh', paper: 'a4', tags: ['运营', '用户增长', '新媒体运营', '市场营销', '社招', 'ATS'], md: CN_BIZ_PRO_MD },
  { id: 'fg_34_cn_public_classic', name: '国企 / 银行 / 管培标准版', arch: 'ivy-serif', accent: '#1E293B', ink: '#18181B', muted: '#52525B', font: 'Noto Serif SC', bodyFont: "'Noto Serif SC', 'Noto Sans SC', serif", headingFont: "'Noto Serif SC', serif", lang: 'zh', paper: 'a4', tags: ['事业单位', '公务员', '银行管培生', '证件照', '校招', 'ATS'], md: CN_CAMPUS_PRO_MD },
  { id: 'fg_35_cn_bilingual_pro', name: '外企中英双语互通 Pro', arch: 'atelier-rail', accent: '#0072E5', ink: '#18181B', muted: '#52525B', font: 'Noto Sans SC', bodyFont: "'Inter', 'Noto Sans SC', sans-serif", headingFont: "'Inter', 'Noto Sans SC', sans-serif", lang: 'bilingual', paper: 'a4', tags: ['英文', '外企', '双语', '社招', '校招', 'ATS'], md: CN_BILINGUAL_MD },
  { id: 'fg_36_cn_executive_onepage', name: '高管 / 总监一页精华 Pro', arch: 'executive-banner', accent: '#18181B', ink: '#18181B', muted: '#52525B', font: 'Noto Sans SC', bodyFont: "'Noto Sans SC', 'Inter', sans-serif", headingFont: "'Noto Sans SC', 'Inter', sans-serif", lang: 'zh', paper: 'a4', tags: ['社招', '商务', '经验丰富', '通用', 'ATS'], md: CN_BIZ_PRO_MD },

  // 10 Original Non-CS All-Industry Flagships (Traditional Engineering / Academic / Legal / CPA / Edu / Media / Medical / HR)
  { id: 'fg_37_cn_mechanical_eng', name: '机械与智能制造工程师', arch: 'blueprint-spec', accent: '#0F4C81', ink: '#18181B', muted: '#52525B', font: 'Noto Sans SC', bodyFont: "'Noto Sans SC', 'Inter', sans-serif", headingFont: "'Noto Sans SC', 'Inter', sans-serif", lang: 'zh', paper: 'a4', tags: ['机械', '制造', '传统工科', '硬件', '证件照', '社招', '校招', 'ATS'], md: CN_MECHANICAL_MD },
  { id: 'fg_38_cn_electrical_ic', name: '电气自动化与硬件研发', arch: 'silicon-mono', accent: '#1D4ED8', ink: '#18181B', muted: '#52525B', font: 'Noto Sans SC', bodyFont: "'Noto Sans SC', 'Inter', sans-serif", headingFont: "'Noto Sans SC', 'Inter', sans-serif", lang: 'zh', paper: 'a4', tags: ['电气', '自动化', '硬件', '传统工科', '数字IC设计工程师', '社招', '校招', 'ATS'], md: CN_ELECTRICAL_MD },
  { id: 'fg_39_cn_civil_arch', name: '土木工程与建筑规划', arch: 'swiss-grid', accent: '#334155', ink: '#18181B', muted: '#52525B', font: 'Noto Sans SC', bodyFont: "'Noto Sans SC', 'Inter', sans-serif", headingFont: "'Noto Sans SC', 'Inter', sans-serif", lang: 'zh', paper: 'a4', tags: ['土木', '建筑', 'BIM', '传统工科', '社招', '校招', 'ATS'], md: CN_CIVIL_ARCH_MD },
  { id: 'fg_40_cn_grad_reexam', name: '保研 / 考研复试学术简历', arch: 'academic-cv', accent: '#1E3A5F', ink: '#18181B', muted: '#52525B', font: 'Noto Serif SC', bodyFont: "'Noto Serif SC', 'Noto Sans SC', serif", headingFont: "'Noto Serif SC', serif", lang: 'zh', paper: 'a4', tags: ['研究生复试', '考研复试', '科研', '科研论文', '校招', '证件照', 'ATS'], md: CN_GRAD_REEXAM_MD },
  { id: 'fg_41_cn_law_legal', name: '法律合规与律师执业', arch: 'ivy-serif', accent: '#18181B', ink: '#18181B', muted: '#52525B', font: 'Noto Serif SC', bodyFont: "'Noto Serif SC', Georgia, serif", headingFont: "'Noto Serif SC', Georgia, serif", lang: 'zh', paper: 'a4', tags: ['法务', '律师', '合规', '金融', '商务', '社招', 'ATS'], md: CN_LAW_LEGAL_MD },
  { id: 'fg_42_cn_accounting_cpa', name: '财务审计与 CPA 专精', arch: 'atelier-rail', accent: '#0F4C81', ink: '#18181B', muted: '#52525B', font: 'Noto Sans SC', bodyFont: "'Noto Sans SC', 'Inter', sans-serif", headingFont: "'Noto Sans SC', 'Inter', sans-serif", lang: 'zh', paper: 'a4', tags: ['财务', '审计', '会计学', '金融', '社招', '校招', 'ATS'], md: CN_ACCOUNTING_CPA_MD },
  { id: 'fg_43_cn_teacher_edu', name: '中小学 / 高校教师应聘', arch: 'metro-tint', accent: '#0D7A40', ink: '#18181B', muted: '#52525B', font: 'Noto Serif SC', bodyFont: "'Noto Sans SC', sans-serif", headingFont: "'Noto Serif SC', serif", lang: 'zh', paper: 'a4', tags: ['教师', '教育学', '证件照', '校招', '社招', '事业单位', 'ATS'], md: CN_TEACHER_EDU_MD },
  { id: 'fg_44_cn_media_pr', name: '新媒体运营与品牌公关', arch: 'metro-tint', accent: '#C93312', ink: '#18181B', muted: '#52525B', font: 'Noto Sans SC', bodyFont: "'Noto Sans SC', 'Inter', sans-serif", headingFont: "'Noto Sans SC', 'Inter', sans-serif", lang: 'zh', paper: 'a4', tags: ['新媒体运营', '品牌公关', '市场营销', '文化传媒', '社招', '校招', 'ATS'], md: CN_MEDIA_PR_MD },
  { id: 'fg_45_cn_medical_nurse', name: '临床医疗与护理药学', arch: 'atelier-rail', accent: '#0F766E', ink: '#18181B', muted: '#52525B', font: 'Noto Sans SC', bodyFont: "'Noto Sans SC', 'Inter', sans-serif", headingFont: "'Noto Sans SC', 'Inter', sans-serif", lang: 'zh', paper: 'a4', tags: ['医疗', '护理', '医院药师', '证件照', '校招', '社招', 'ATS'], md: CN_MEDICAL_NURSE_MD },
  { id: 'fg_46_cn_hr_admin', name: '人力资源 HR 与行政职能', arch: 'swiss-grid', accent: '#0072E5', ink: '#18181B', muted: '#52525B', font: 'Noto Sans SC', bodyFont: "'Noto Sans SC', 'Inter', sans-serif", headingFont: "'Noto Sans SC', 'Inter', sans-serif", lang: 'zh', paper: 'a4', tags: ['HR招聘', '人力资源管理', '行政', '社招', '校招', '通用', 'ATS'], md: CN_HR_ADMIN_MD },
]

// 1. Write 36 CSS skins & 36 JSON seeds
mkdirSync(COVER_DIR, { recursive: true })
for (const sp of FLAGSHIP_SPECS) {
  const css = ARCHETYPES[sp.arch](sp)
  writeFileSync(join(CSS_DIR, `style_${sp.id}.css`), css, 'utf8')
  const seed = {
    name: sp.name,
    slug: `cv-${sp.id}`,
    tier: 'flagship',
    lang: sp.lang,
    ats: true,
    defaultPaper: sp.paper,
    primaryColor: sp.ink,
    primaryBgColor: sp.accent,
    font: sp.font,
    lineHeight: 23,
    tags: sp.tags,
    description: `${sp.name} — 100% original ATS-verified template supporting A4 & US Letter.`,
    content: sp.md,
  }
  writeFileSync(join(TPL_DIR, `${sp.id}.json`), `${JSON.stringify(seed, null, 2)}\n`, 'utf8')
}

// 2. Merge into catalog.json (Flagship 36 first, followed by all 114 upgraded classics = 150 total)
const existingCat = JSON.parse(readFileSync(CATALOG_PATH, 'utf8'))
const nextCat = {}
for (const sp of FLAGSHIP_SPECS) {
  nextCat[sp.id] = {
    name: sp.name,
    slug: `cv-${sp.id}`,
    tags: sp.tags,
    tier: 'flagship',
    lang: sp.lang,
    ats: true,
    defaultPaper: sp.paper,
    primaryColor: sp.ink,
    primaryBgColor: sp.accent,
    font: sp.font,
    lineHeight: 23,
  }
}
for (const [id, entry] of Object.entries(existingCat)) {
  if (id.startsWith('fg_')) continue
  const isEn = /英文|English|外企/i.test(`${entry.name} ${(entry.tags || []).join(' ')}`)
  nextCat[id] = {
    ...entry,
    tier: 'classic',
    lang: isEn ? 'en' : 'zh',
    ats: true,
    defaultPaper: 'a4',
  }
}
writeFileSync(CATALOG_PATH, `${JSON.stringify(nextCat, null, 2)}\n`, 'utf8')

// 3. Update functions/_catalog.ts
const allIds = Object.keys(nextCat)
writeFileSync(
  FUNC_CATALOG_PATH,
  `export const TPL_IDS = ${JSON.stringify(allIds)}\nexport const TPL_SET = new Set<string>(TPL_IDS)\n`,
  'utf8',
)

// 4. Render 36 crisp real WebP covers via headless Chrome + ffmpeg
const chromeCandidates = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
]
const browserExe = chromeCandidates.find(p => existsSync(p))
if (!browserExe) throw new Error('Chrome/Edge executable not found for rendering flagship WebP covers')

const commonCss = readFileSync(resolve(ROOT, 'public/common.css'), 'utf8')
const fontCss = readFileSync(resolve(ROOT, 'public/fonts/resume-fonts.css'), 'utf8')
const avatarSvgUri = `data:image/svg+xml;base64,${readFileSync(resolve(ROOT, 'public/images/avatar-placeholder.svg')).toString('base64')}`
const workDir = join(tmpdir(), `cvkit-fg-covers-${Date.now()}`)
mkdirSync(workDir, { recursive: true })

const renderAll = process.argv.includes('--all')
const forceSet = new Set(['fg_03_wallstreet_quant', 'fg_37_cn_mechanical_eng'])
try {
  for (const sp of FLAGSHIP_SPECS) {
    const coverFile = join(COVER_DIR, `cv-${sp.id.replace(/_/g, '-')}.webp`)
    if (!renderAll && !forceSet.has(sp.id) && existsSync(coverFile)) continue
    const skinCss = readFileSync(join(CSS_DIR, `style_${sp.id}.css`), 'utf8')
    const rawHtml = markdownToHTML(sp.md).replaceAll('/images/avatar-placeholder.svg', avatarSvgUri)
    const { document } = parseHTML(`<!doctype html><html><body><div>${rawHtml}</div></body></html>`)
    const bodyInner = document.body.firstElementChild.innerHTML
    const widthPx = sp.paper === 'letter' ? 816 : 794
    const heightPx = sp.paper === 'letter' ? 1056 : 1123
    const html = `<!doctype html><html><head><meta charset="utf-8"><style>
      *{margin:0;padding:0;box-sizing:border-box}
      ${fontCss.replace(/url\((['"]?)\//g, `url($1${pathToFileURL(resolve(ROOT, 'public')).href}/`)}
      ${commonCss}
      ${skinCss}
      html,body{margin:0;padding:0;background:#fff;overflow:hidden;width:${widthPx}px;height:${heightPx}px}
      .markdown-transform-html{--paper-width:${widthPx}px;--paper-height:${heightPx}px;--markdown-primary-color:${sp.ink};--markdown-primary-bg-color:${sp.accent};margin:0;width:${widthPx}px;min-height:${heightPx}px}
    </style></head><body><div class="markdown-transform-html jufe">${bodyInner}</div></body></html>`

    const htmlPath = join(workDir, `${sp.id}.html`)
    const pngPath = join(workDir, `${sp.id}.png`)
    writeFileSync(htmlPath, html, 'utf8')

    execFileSync(
      browserExe,
      [
        '--headless=new',
        '--disable-gpu',
        '--hide-scrollbars',
        `--window-size=${widthPx},${heightPx}`,
        `--screenshot=${pngPath}`,
        pathToFileURL(htmlPath).href,
      ],
      { stdio: 'ignore', timeout: 25000 },
    )
    execFileSync(
      'ffmpeg',
      ['-y', '-i', pngPath, '-vf', 'scale=540:-1', '-c:v', 'libwebp', '-quality', '84', coverFile],
      { stdio: 'ignore', timeout: 15000 },
    )
  }
} finally {
  rmSync(workDir, { recursive: true, force: true })
}

console.log(`Generated ${FLAGSHIP_SPECS.length} flagship templates & WebP covers. Total catalog=${allIds.length}`)
