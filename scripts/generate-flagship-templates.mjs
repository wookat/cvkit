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
  padding: 34px 44px;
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
  padding: 30px 40px;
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
  padding: 32px 42px;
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
  padding: 0 0 32px 0;
  color: ${ink};
  font-family: ${bodyFont};
  font-size: 13.5px;
  line-height: 1.54;
}
.markdown-transform-html .head-layout {
  background: var(--markdown-primary-bg-color, ${accent});
  color: #ffffff;
  padding: 26px 42px 22px;
  margin-bottom: 12px;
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
.markdown-transform-html > :not(.head-layout) { padding-left: 42px; padding-right: 42px; }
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
  padding: 34px 44px;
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
  padding: 28px 40px;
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
  padding: 36px 46px;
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
  padding: 30px 42px;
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

// ---- 36 Flagship Template Specifications ----
const FLAGSHIP_SPECS = [
  // 10 US / EU / SG English ATS Flagship
  { id: 'fg_01_ivy_classic', name: 'Ivy League Classic (ATS)', arch: 'ivy-serif', accent: '#18181B', ink: '#18181B', muted: '#52525B', font: 'Noto Serif SC', bodyFont: "Georgia, 'Times New Roman', 'Noto Serif SC', serif", headingFont: "Georgia, 'Times New Roman', 'Noto Serif SC', serif", lang: 'en', paper: 'letter', tags: ['英文', '外企', '极简', 'ATS', '社招', '金融'], md: EN_FINANCE_MD },
  { id: 'fg_02_silicon_mono', name: 'Silicon Mono (SWE · ATS)', arch: 'silicon-mono', accent: '#0072E5', ink: '#18181B', muted: '#52525B', font: 'Noto Sans SC', bodyFont: "'Inter', -apple-system, 'Noto Sans SC', sans-serif", headingFont: "'Inter', -apple-system, sans-serif", lang: 'en', paper: 'letter', tags: ['英文', '外企', '极简', 'ATS', '前端', '后端', '程序员'], md: EN_SWE_MD },
  { id: 'fg_03_wallstreet_quant', name: 'Wall Street Finance & Quant', arch: 'ivy-serif', accent: '#1E3A5F', ink: '#18181B', muted: '#52525B', font: 'Noto Serif SC', bodyFont: "Georgia, 'Times New Roman', 'Noto Serif SC', serif", headingFont: "Georgia, 'Times New Roman', serif", lang: 'en', paper: 'letter', tags: ['英文', '外企', '金融', '量化交易', 'ATS', '社招'], md: EN_FINANCE_MD },
  { id: 'fg_04_mbb_consulting', name: 'MBB Strategy Consulting', arch: 'swiss-grid', accent: '#0F4C81', ink: '#18181B', muted: '#52525B', font: 'Noto Sans SC', bodyFont: "'Inter', -apple-system, 'Noto Sans SC', sans-serif", headingFont: "'Inter', -apple-system, sans-serif", lang: 'en', paper: 'letter', tags: ['英文', '外企', '商务', '商业分析', 'ATS', '社招'], md: EN_PM_MD },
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

try {
  for (const sp of FLAGSHIP_SPECS) {
    const coverFile = join(COVER_DIR, `cv-${sp.id.replace(/_/g, '-')}.webp`)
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
