import { SITE_METRICS } from '../../../shared/siteMetrics'
import { renderEnSeoPage, type EnFaq } from '../../_seo/enRender'

const TPL_N = SITE_METRICS.templateCount
const MCP_N = SITE_METRICS.mcpToolCount

const FAQS: ReadonlyArray<EnFaq> = [
  {
    q: 'How does NoteCV compare to FlowCV?',
    a: `Both NoteCV and FlowCV offer clean, modern, ad-free resume interfaces with generous free access. NoteCV goes further with a structured Master CV Archive (per-experience role branching and 1-click JD derivation), ${TPL_N} official templates across ${SITE_METRICS.languageCount} languages, free editable Word (.docx) + Markdown exports, and a ${MCP_N}-tool MCP server for Claude Code, Codex, and Cursor.`,
  },
  {
    q: 'Does NoteCV limit free users to only 1 resume?',
    a: 'No. NoteCV lets you start locally with zero login and maintain your entire Master CV Archive plus multiple tailored role branches, and export selectable PDF, PNG, editable Word (.docx), and Markdown free.',
  },
  {
    q: 'Can NoteCV export editable Word (.docx) and Markdown alongside PDF?',
    a: 'Yes. While many modern web resume builders export PDF only, NoteCV supports selectable vector PDF, high-DPI PNG, native editable Word (.docx), and clean CVMD 1.0 Markdown.',
  },
  {
    q: 'Does NoteCV support direct editing, Markdown, and local AI coding agents?',
    a: `Yes. NoteCV synchronizes 4 editing modes (Structured Form, Direct Canvas Click-to-Edit, CVMD 1.0 Multi-Column Markdown, Scoped CSS) plus a built-in Cloud AI Agent and ${MCP_N}-tool MCP endpoint (/api/mcp).`,
  },
  {
    q: 'Is NoteCV available in multiple languages for international job hunts?',
    a: `Yes. NoteCV supports 7 UI languages and ${TPL_N} templates across ${SITE_METRICS.languageCount} pure languages (English, Chinese, Japanese, Korean, German, French) with instant US Letter and A4 paper switching.`,
  },
]

export const onRequestGet: PagesFunction = async context => {
  const origin = new URL(context.request.url).origin
  const body = `
<section class="hero">
  <div class="pill-row">
    <span class="pill">Master CV Branching</span>
    <span class="pill">${TPL_N} Templates · 6 Languages</span>
    <span class="pill">Free PDF, .docx &amp; ${MCP_N}-Tool MCP</span>
  </div>
  <h1>Best Free FlowCV Alternative (2026) — Master CV Archive, Editable Word &amp; AI MCP</h1>
  <p class="lead">
    Love FlowCV’s clean, respectful design but need multi-role Master CV branching, editable Word (<code>.docx</code>) export, Markdown/CSS control, or AI agent workflows? NoteCV (notecv.com) combines calm pure-white typography with a structured Master CV Archive, ${TPL_N} ATS-calibrated templates across 6 languages, live JD keyword audits, and a ${MCP_N}-tool MCP server — completely free with no login wall.
  </p>
  <div class="cta-bar">
    <a class="btn" href="/templates">Try ${TPL_N} Templates Free</a>
    <a class="btn ghost" href="/master">Open Master CV Archive</a>
  </div>
</section>

<section class="card">
  <h2>NoteCV vs FlowCV: Detailed Comparison</h2>
  <div class="tbl-wrap">
    <table class="tbl">
      <thead><tr><th>Capability</th><th>NoteCV (notecv.com)</th><th>FlowCV</th></tr></thead>
      <tbody>
        <tr><td><strong>Multi-Resume &amp; Role Branching</strong></td><td class="win">Native Master CV Archive + per-experience branches + 1-click JD derive</td><td>Free plan limited to 1 active resume; multiple resumes require Pro</td></tr>
        <tr><td><strong>Export Formats</strong></td><td class="win">Selectable PDF, high-DPI PNG, editable Word (.docx) &amp; Markdown free</td><td>PDF export primary (no native editable .docx or Markdown)</td></tr>
        <tr><td><strong>Template Variety &amp; Languages</strong></td><td class="win">${TPL_N} official templates across 6 pure languages (US Letter &amp; A4)</td><td>Strong visual customization; fewer regional CJK/EU native presets</td></tr>
        <tr><td><strong>Editing Modes</strong></td><td class="win">Form + Direct Canvas Click-to-Edit + CVMD 1.0 Markdown + Scoped CSS</td><td>Structured sidebar form editor</td></tr>
        <tr><td><strong>AI &amp; Developer Workflow</strong></td><td class="win">Multimodal Cloud AI Agent + BYOK + ${MCP_N}-Tool MCP (Claude Code / Cursor)</td><td>In-app AI text helper only; no MCP or local agent protocol</td></tr>
        <tr><td><strong>Privacy &amp; Onboarding</strong></td><td class="win">No sign-up required · GDPR Local-First · Auto sensitive-field redaction</td><td>Quick start; cloud sync requires account</td></tr>
      </tbody>
    </table>
  </div>
</section>

<section class="card">
  <h2>When NoteCV Shines Over Traditional Single-Resume Builders</h2>
  <ul>
    <li><strong>Applying Across Multiple Tracks</strong>: Keep Backend, Full-Stack, Research, and Management branches under one Master CV instead of duplicating or overwriting your single free slot.</li>
    <li><strong>Recruiters Asking for Word (.docx)</strong>: Export an editable Word file alongside your vector PDF in one click.</li>
    <li><strong>AI-Native Power Users</strong>: Connect Claude Code, Codex, Antigravity, or Cursor via <a href="/docs/mcp-setup">MCP Setup</a> to maintain your career archive directly from your terminal.</li>
  </ul>
</section>`

  return renderEnSeoPage({
    origin,
    path: '/en/alternatives/flowcv',
    active: 'flowcv',
    title: 'Free FlowCV Alternative — Master CV, Word Export & MCP | NoteCV',
    desc: `Compare NoteCV vs FlowCV: unlimited local Master CV role branching, ${TPL_N} ATS templates in 6 languages, free PDF & editable Word (.docx) export, and ${MCP_N}-tool AI MCP.`,
    crumbs: [
      { name: 'NoteCV', url: '/' },
      { name: 'Free FlowCV Alternative', url: '/en/alternatives/flowcv' },
    ],
    faqs: FAQS,
    body,
  })
}
