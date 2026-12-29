import { SITE_METRICS } from '../../../shared/siteMetrics'
import { renderEnSeoPage, type EnFaq } from '../../_seo/enRender'

const TPL_N = SITE_METRICS.templateCount
const MCP_N = SITE_METRICS.mcpToolCount

const FAQS: ReadonlyArray<EnFaq> = [
  {
    q: 'Why do job seekers look for a free Zety alternative?',
    a: 'Zety lets you build a resume for free, but downloading a formatted PDF or Word file requires a paid plan (commonly a ~$2.70 14-day trial that auto-renews at ~$23.70–$29.95 every 4 weeks unless cancelled). NoteCV lets you export selectable vector PDF, PNG, editable Word (.docx), and Markdown for free without a credit card.',
  },
  {
    q: 'Can I import my existing Zety PDF or Word resume into NoteCV?',
    a: `Yes. Use the built-in PDF / Word / Markdown importer inside NoteCV to pull your existing content into either the Resume Editor or Master CV Archive in seconds, then apply any of ${TPL_N} ATS-clean templates.`,
  },
  {
    q: 'Does NoteCV require an account before I can test templates and download?',
    a: 'No. NoteCV works local-first directly in your browser with zero sign-up wall. Your drafts stay privately on your device until you choose to export or sync.',
  },
  {
    q: 'How does NoteCV compare to Zety on ATS compatibility?',
    a: 'Both produce clean templates, but NoteCV exports strictly linear vector PDFs and editable .docx files with an integrated real-time JD ATS keyword checker, US Letter & A4 1-click switching, and 6 pure language layouts.',
  },
  {
    q: 'What unique features does NoteCV have that Zety does not?',
    a: `NoteCV includes a structured Master CV Archive with per-experience role branching (derive tailored resumes per JD in 1 click), 4 synchronized editing modes (Form, Direct Canvas, CVMD 1.0 Markdown, Scoped CSS), and a ${MCP_N}-tool MCP server for Claude Code, Codex, Antigravity, and Cursor.`,
  },
]

export const onRequestGet: PagesFunction = async context => {
  const origin = new URL(context.request.url).origin
  const body = `
<section class="hero">
  <div class="pill-row">
    <span class="pill">No $29/mo Renewal Trap</span>
    <span class="pill">No Sign-Up Wall</span>
    <span class="pill">Free PDF &amp; Editable .docx</span>
  </div>
  <h1>Best Free Zety Alternative (2026) — Zero Subscription Trap, Free PDF &amp; Word</h1>
  <p class="lead">
    Spent an hour building your resume only to hit a paywall at download? NoteCV (notecv.com) is a genuinely free Zety alternative with no login wall and no surprise 4-week auto-renewals. Get ${TPL_N} ATS-tested templates (US Letter &amp; A4), a Master CV Archive that tailors resumes to any job description in one click, and free selectable PDF, PNG, editable Word (<code>.docx</code>), and Markdown exports.
  </p>
  <div class="cta-bar">
    <a class="btn" href="/templates">Start Free — No Credit Card</a>
    <a class="btn ghost" href="/master">Try Master CV Archive</a>
  </div>
</section>

<section class="card">
  <h2>NoteCV vs Zety: Honest Side-by-Side Comparison</h2>
  <div class="tbl-wrap">
    <table class="tbl">
      <thead><tr><th>Feature</th><th>NoteCV (notecv.com)</th><th>Zety</th></tr></thead>
      <tbody>
        <tr><td><strong>Free PDF &amp; Word Download</strong></td><td class="win">Yes — selectable vector PDF, PNG, editable .docx &amp; Markdown free</td><td>Free tier limited to plain .txt; formatted PDF/Word requires paid plan</td></tr>
        <tr><td><strong>Billing &amp; Auto-Renewal</strong></td><td class="win">No credit card required; zero silent 4-week subscription renewals</td><td>Short paid trial commonly rolls into ~$24–$30 every 4 weeks</td></tr>
        <tr><td><strong>Sign-Up Required</strong></td><td class="win">No login required (Local-First in browser)</td><td>Account creation required before download</td></tr>
        <tr><td><strong>Master CV &amp; Role Branching</strong></td><td class="win">Native Master CV Archive + per-experience branches + 1-click JD derive</td><td>Flat duplicate resumes without master-branch lineage</td></tr>
        <tr><td><strong>Paper Sizes &amp; Languages</strong></td><td class="win">${TPL_N} templates · 6 pure languages · 1-click US Letter &amp; A4</td><td>Primarily US/EN templates (~20 core styles)</td></tr>
        <tr><td><strong>Editing Power &amp; AI Agents</strong></td><td class="win">Form + Canvas + Markdown + CSS + Cloud AI + ${MCP_N}-Tool MCP</td><td>Form wizard with basic text suggestions; no MCP or Markdown</td></tr>
      </tbody>
    </table>
  </div>
</section>

<section class="card">
  <h2>Switch From Zety to NoteCV in 3 Minutes</h2>
  <div class="steps">
    <div class="step"><div class="num">1</div><h3>Open Templates or Master CV</h3><p>Visit <a href="/templates">/templates</a> (or <a href="/master">/master</a>) with zero sign-up and pick any US Letter or A4 ATS layout.</p></div>
    <div class="step"><div class="num">2</div><h3>Import Existing Resume</h3><p>Drop your existing PDF, Word, or plain text export into the importer to populate structured sections automatically.</p></div>
    <div class="step"><div class="num">3</div><h3>Run ATS Check &amp; Export Free</h3><p>Check keyword coverage against your target JD, adjust density to fit 1 page cleanly, and download PDF or editable Word immediately.</p></div>
  </div>
</section>`

  return renderEnSeoPage({
    origin,
    path: '/en/alternatives/zety',
    active: 'zety',
    title: 'Free Zety Alternative — No $29/mo Trap, Free PDF & Word | NoteCV',
    desc: 'Looking for a truly free Zety alternative without a $29/mo renewal trap? Build ATS-clean resumes on NoteCV with no login, Master CV branching, and free PDF & Word export.',
    crumbs: [
      { name: 'NoteCV', url: '/' },
      { name: 'Free Zety Alternative', url: '/en/alternatives/zety' },
    ],
    faqs: FAQS,
    body,
  })
}
