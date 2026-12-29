import { SITE_METRICS } from '../../../shared/siteMetrics'
import { renderEnSeoPage, type EnFaq } from '../../_seo/enRender'

const TPL_N = SITE_METRICS.templateCount
const MCP_N = SITE_METRICS.mcpToolCount

const FAQS: ReadonlyArray<EnFaq> = [
  {
    q: 'How is NoteCV different from Resume.io?',
    a: `Resume.io requires a paid trial (which typically renews every 4 weeks) to export clean PDF or Word resumes. NoteCV gives you ${TPL_N} ATS-clean templates, a Master CV Archive for multi-role tailoring, and free selectable PDF, PNG, editable Word (.docx), and Markdown exports without signing up or entering a credit card.`,
  },
  {
    q: 'Does NoteCV have clean minimalist templates like Resume.io?',
    a: `Yes. NoteCV uses a pure-white minimalist design philosophy with ${TPL_N} pixel-calibrated templates spanning US Letter ATS layouts, modern clean executive designs, UK/EU A4 CVs, and academic PhD CVs.`,
  },
  {
    q: 'Can I keep my resume private under GDPR without uploading it to a cloud account?',
    a: 'Yes. NoteCV runs Local-First directly in your browser so you can draft, preview, and export without creating an account. Sensitive Master CV fields (ID numbers, full home address) are automatically redacted when deriving application resumes.',
  },
  {
    q: 'Can I edit directly on the resume page or use Markdown?',
    a: 'Yes. NoteCV synchronizes 4 editing modes in real time: Structured Form, Direct Canvas Click-to-Edit, CVMD 1.0 Multi-Column Markdown, and Scoped Custom CSS.',
  },
  {
    q: 'Does NoteCV support connecting my own AI coding agents via MCP?',
    a: `Yes. Connect Claude Code, Codex, Antigravity, or Cursor to NoteCV via our ${MCP_N}-tool MCP protocol (/api/mcp) to manage your Master CV, tailor bullets to job descriptions, and audit ATS fit live.`,
  },
]

export const onRequestGet: PagesFunction = async context => {
  const origin = new URL(context.request.url).origin
  const body = `
<section class="hero">
  <div class="pill-row">
    <span class="pill">Free Vector PDF &amp; .docx</span>
    <span class="pill">GDPR Local-First</span>
    <span class="pill">Master CV Archive</span>
  </div>
  <h1>Best Free Resume.io Alternative (2026) — No Sign-Up, Free PDF &amp; Editable Word</h1>
  <p class="lead">
    Love clean, calm resume typography like Resume.io but hate hitting a paid subscription wall right before exporting? NoteCV (notecv.com) combines effortless minimalist design with a powerful Master CV Archive, ${TPL_N} ATS-calibrated templates across 6 languages (US Letter &amp; A4), built-in ATS keyword checks, and genuinely free PDF and editable Word (<code>.docx</code>) export — zero sign-up required.
  </p>
  <div class="cta-bar">
    <a class="btn" href="/templates">Explore ${TPL_N} Free Templates</a>
    <a class="btn ghost" href="/en/master-cv">See Master CV Archive</a>
  </div>
</section>

<section class="card">
  <h2>NoteCV vs Resume.io: Feature &amp; Pricing Comparison</h2>
  <div class="tbl-wrap">
    <table class="tbl">
      <thead><tr><th>Dimension</th><th>NoteCV (notecv.com)</th><th>Resume.io</th></tr></thead>
      <tbody>
        <tr><td><strong>Free Export Formats</strong></td><td class="win">Selectable PDF, high-DPI PNG, editable Word (.docx) &amp; Markdown</td><td>Free export limited to plain text; PDF &amp; Word require paid subscription</td></tr>
        <tr><td><strong>Account &amp; Privacy</strong></td><td class="win">No login needed · GDPR Local-First · Auto privacy redaction</td><td>Sign-up and cloud storage required</td></tr>
        <tr><td><strong>Multi-Job Tailoring</strong></td><td class="win">Master CV Archive with per-experience branches &amp; 1-click JD derive</td><td>Separate duplicated resumes with manual edits</td></tr>
        <tr><td><strong>Template Library</strong></td><td class="win">${TPL_N} official templates · 6 pure languages · US Letter &amp; A4</td><td>~30 templates; limited multi-script &amp; academic CV support</td></tr>
        <tr><td><strong>AI &amp; Agent Ecosystem</strong></td><td class="win">Multimodal Cloud AI Agent + BYOK + ${MCP_N}-Tool MCP (Claude Code / Cursor)</td><td>Basic in-editor phrase suggestions only</td></tr>
      </tbody>
    </table>
  </div>
</section>

<section class="card">
  <h2>Why Global Job Seekers Choose NoteCV</h2>
  <ul>
    <li><strong>Zero Subscription Anxiety</strong>: No $2.95 trial timers to remember to cancel before a $24.95 recurring charge hits your card.</li>
    <li><strong>Calm, Distraction-Free Interface</strong>: Pure white workspace with real-time split preview, one-click 1-page density control, and instant US Letter / A4 toggle.</li>
    <li><strong>Own Your Career Data Forever</strong>: Standard Markdown and editable Word exports ensure you are never locked into a proprietary platform.</li>
  </ul>
</section>`

  return renderEnSeoPage({
    origin,
    path: '/en/alternatives/resume-io',
    active: 'resume-io',
    title: 'Free Resume.io Alternative — No Sign-Up, Free PDF & .docx | NoteCV',
    desc: `Compare NoteCV vs Resume.io: enjoy calm minimalist design, ${TPL_N} ATS templates (US Letter & A4), Master CV branching, and truly free PDF & Word export without sign-up.`,
    crumbs: [
      { name: 'NoteCV', url: '/' },
      { name: 'Free Resume.io Alternative', url: '/en/alternatives/resume-io' },
    ],
    faqs: FAQS,
    body,
  })
}
