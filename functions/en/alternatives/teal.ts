import { SITE_METRICS } from '../../../shared/siteMetrics'
import { renderEnSeoPage, type EnFaq } from '../../_seo/enRender'

const TPL_N = SITE_METRICS.templateCount
const MCP_N = SITE_METRICS.mcpToolCount

const FAQS: ReadonlyArray<EnFaq> = [
  {
    q: 'How is NoteCV different from Teal HQ?',
    a: `Both NoteCV and Teal combine resume tailoring with a job application tracker. NoteCV removes the $29/month subscription wall for core matching & exports, keeps drafts 100% local-first with zero login required, adds true per-experience Master CV branching, offers ${TPL_N} regional templates across 6 languages, and lets Claude Code / Cursor update your tracker via MCP.`,
  },
  {
    q: 'Does NoteCV include a free JD keyword matcher and application tracker?',
    a: 'Yes. NoteCV includes a free zero-API ATS & JD Keyword Checker (both inside the Editor and standalone at /tools/ats-resume-checker) plus a built-in Kanban Application Tracker (/progress) that also prompts 15-second interview debriefs.',
  },
  {
    q: 'Can I export both a designed PDF and a strict ATS single-column PDF?',
    a: 'Yes. NoteCV’s One-Source Dual-View Export generates both your styled human-reading PDF and a strict single-column ATS-safe PDF from the exact same Markdown source in one click.',
  },
  {
    q: 'Does NoteCV support international markets beyond the US?',
    a: `Yes. Unlike US-only tools, NoteCV ships ${TPL_N} native templates across EN (US/UK/CA/AU), ZH, JA, KO, DE (DACH), and FR with automatic US Letter / A4 adaptation and a 9-country compliance rules checker.`,
  },
]

export const onRequestGet: PagesFunction = async context => {
  const origin = new URL(context.request.url).origin
  const body = `
<section class="hero">
  <div class="pill-row">
    <span class="pill">Zero $29/mo Paywall</span>
    <span class="pill">Master CV + Application Tracker</span>
    <span class="pill">Free JD Matcher &amp; ${MCP_N}-Tool MCP</span>
  </div>
  <h1>Best Free Teal Alternative (2026) — Master CV Branching, ATS Keyword Match &amp; Agent Tracker</h1>
  <p class="lead">
    Want Teal’s resume-tailoring + job-tracker workflow without hitting a weekly/monthly paywall for keyword scores or unlimited versions? <strong>NoteCV (notecv.com)</strong> unites a Master CV Archive, local zero-API JD keyword matching + Anti-AI-Slop detection, ${TPL_N} ATS-calibrated templates in 6 languages, an integrated Application Tracker, and ${MCP_N}-tool MCP agent automation — free with zero login wall.
  </p>
  <div class="cta-bar">
    <a class="btn" href="/tools/ats-resume-checker">Try Free ATS &amp; JD Matcher</a>
    <a class="btn ghost" href="/master">Open Master CV Archive</a>
  </div>
</section>

<section class="card">
  <h2>NoteCV vs Teal HQ: Transparent Feature Breakdown</h2>
  <div class="tbl-wrap">
    <table class="tbl">
      <thead><tr><th>Capability</th><th>NoteCV (notecv.com)</th><th>Teal HQ</th></tr></thead>
      <tbody>
        <tr><td><strong>ATS &amp; JD Keyword Matching</strong></td><td class="win">100% Free local engine (includes Plain-Text X-Ray &amp; Anti-AI-Slop)</td><td>Limited free scans; full keyword matching behind Teal+ ($29/mo)</td></tr>
        <tr><td><strong>Master Resume Architecture</strong></td><td class="win">Multi-branch Master CV Archive (same role, multiple tailored angles) + Git Markdown</td><td>Single flat profile checklist toggled per resume</td></tr>
        <tr><td><strong>Application Tracker + Agent Sync</strong></td><td class="win">Built-in Kanban tracker (/progress) + 5 MCP tools for Claude/Cursor auto-logging</td><td>Browser extension + web tracker (no MCP developer protocol)</td></tr>
        <tr><td><strong>Templates &amp; Global Paper Sizes</strong></td><td class="win">${TPL_N} templates in 6 languages · US Letter &amp; A4 · One-Source Dual-View PDF</td><td>Primarily US-centric template set</td></tr>
        <tr><td><strong>Export Formats</strong></td><td class="win">Selectable PDF, Dual-View ATS PDF, editable Word (.docx), PNG &amp; Markdown</td><td>PDF export (limited design/CSS &amp; no CVMD Markdown)</td></tr>
        <tr><td><strong>Privacy &amp; Onboarding</strong></td><td class="win">Zero login to start · Local-first browser storage · Auto PII redaction</td><td>Account required before editing</td></tr>
      </tbody>
    </table>
  </div>
</section>

<section class="card">
  <h2>Built for Serious Multi-Track Job Hunts</h2>
  <ul>
    <li><strong>Run the Free JD Audit First</strong>: Paste your draft and JD into <a href="/tools/ats-resume-checker">ATS Resume Checker</a> to see missing keywords and ChatGPT clichés in milliseconds.</li>
    <li><strong>Track Every Application via Web or Agent</strong>: Use <a href="/progress">Application Tracker</a> in the browser or let your Claude Code / Cursor agent log applications with <code>progress_log</code> via <a href="/docs/mcp-setup">MCP Setup</a>.</li>
  </ul>
</section>`

  return renderEnSeoPage({
    origin,
    path: '/en/alternatives/teal',
    active: 'teal',
    title: 'Free Teal Alternative — Master CV, JD Keyword Match & Tracker | NoteCV',
    desc: `Compare NoteCV vs Teal HQ: free local ATS & JD keyword matching, Master CV role branching, ${TPL_N} global templates, application tracker, and ${MCP_N}-tool MCP with zero subscription trap.`,
    crumbs: [
      { name: 'NoteCV', url: '/' },
      { name: 'Free Teal Alternative', url: '/en/alternatives/teal' },
    ],
    faqs: FAQS,
    body,
  })
}
