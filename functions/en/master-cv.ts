import { SITE_METRICS } from '../../shared/siteMetrics'
import { renderEnSeoPage, type EnFaq } from '../_seo/enRender'

const TPL_N = SITE_METRICS.templateCount
const MCP_N = SITE_METRICS.mcpToolCount

const FAQS: ReadonlyArray<EnFaq> = [
  {
    q: 'What is a Master CV Archive and why is it better than copying Word files?',
    a: 'A Master CV Archive stores your entire education, work history, projects, publications, and academic IDs in one structured source of truth. Instead of juggling 10 out-of-sync .docx files, each experience holds multiple role-tailored branches so you can assemble a focused 1-page resume for any job description in one click.',
  },
  {
    q: 'Can one work experience have different bullets for Backend, Full-Stack, and Management roles?',
    a: 'Yes. NoteCV supports per-experience branches (e.g., Original Master, Backend Scale, Full-Stack & Frontend, 1-Page Concise, Bilingual). Selecting a branch updates the live A4/US Letter preview instantly without duplicating the rest of your resume.',
  },
  {
    q: 'What happens to private details like my street address or ID number when deriving a resume?',
    a: 'Sensitive personal fields stored in your Master CV Archive (ID numbers, full home address, emergency contacts, and private attachments) are automatically redacted when you derive an application resume or invoke AI polishing.',
  },
  {
    q: 'Can I update my Master CV using voice notes or local AI coding agents like Claude Code and Cursor?',
    a: `Yes. Dictate rough notes via your OS voice input and let the built-in AI organize them into structured STAR bullets, or connect Claude Code, Codex, Antigravity, or Cursor to NoteCV via our ${MCP_N}-tool MCP server (/api/mcp).`,
  },
  {
    q: 'Does NoteCV Master CV Archive work without signing up?',
    a: 'Yes. Start immediately in your browser with local-first storage, preview your full chronological life archive, track edit history, and export PDF, editable Word (.docx), or Markdown for free.',
  },
]

export const onRequestGet: PagesFunction = async context => {
  const origin = new URL(context.request.url).origin
  const body = `
<section class="hero">
  <div class="pill-row">
    <span class="pill">Write Once · Branch Per Role</span>
    <span class="pill">1-Click JD Tailoring</span>
    <span class="pill">Auto Privacy Redaction</span>
  </div>
  <h1>Master CV Archive — Maintain Career History Once, Tailor to Any JD in 1 Click</h1>
  <p class="lead">
    Stop maintaining 12 messy copies of <code>Resume_Final_v7_Backend.docx</code>. NoteCV Master CV Archive is a structured career repository where you record all education, work, projects, publications, and academic profiles (ORCID, Google Scholar) once — branch role-specific expressions per experience, and derive ATS-ready resumes for every job posting across ${TPL_N} templates manually, with our Cloud AI Agent, or via ${MCP_N} MCP tools.
  </p>
  <div class="cta-bar">
    <a class="btn" href="/master">Open Master CV Archive Free</a>
    <a class="btn ghost" href="/en/ats-resume-templates">Explore ATS Templates</a>
  </div>
</section>

<section class="card">
  <h2>How the Master CV Workflow Saves Hours Every Application</h2>
  <div class="steps">
    <div class="step"><div class="num">1</div><h3>Capture Everything Once</h3><p>Import an existing PDF/Word resume or type/dictate rough notes. Store full metrics, side projects, courses, papers, and academic links without worrying about a 1-page limit.</p></div>
    <div class="step"><div class="num">2</div><h3>Create Role-Specific Branches</h3><p>For any key role, derive focused variations (e.g., Backend Distributed Systems, Product Growth, 1-Page Executive, or English/Chinese/Japanese versions) side by side.</p></div>
    <div class="step"><div class="num">3</div><h3>Derive by JD &amp; Switch Any Skin</h3><p>Paste a target job description to select the strongest matching blocks and branches, auto-redact sensitive fields, apply any of ${TPL_N} templates, and export PDF or Word.</p></div>
  </div>
</section>

<section class="card">
  <h2>Master CV Archive vs Scattered Word Files vs Traditional Resume Builders</h2>
  <div class="tbl-wrap">
    <table class="tbl">
      <thead><tr><th>Capability</th><th>NoteCV Master CV Archive</th><th>Word / Google Docs Copies</th><th>Flat Online Resume Builders</th></tr></thead>
      <tbody>
        <tr><td><strong>Single Source of Truth</strong></td><td class="win">All experiences, metrics, and timeline history in one archive</td><td>10+ diverging files; easy to lose old achievements</td><td>Flat copies with no shared parent-branch lineage</td></tr>
        <tr><td><strong>Per-Experience Role Branches</strong></td><td class="win">Native branch pills per block + live split-pane preview</td><td>Manual copy-paste and broken margins</td><td>Must clone entire resume to tweak one job's angle</td></tr>
        <tr><td><strong>Sensitive Data Protection</strong></td><td class="win">Auto-redacts ID number, street address &amp; private attachments on derive</td><td>Manual review every time</td><td>Everything stored flat in one form</td></tr>
        <tr><td><strong>3 Collaboration Modes</strong></td><td class="win">Manual UI + Built-in Cloud AI Agent + ${MCP_N}-Tool Local MCP</td><td>Manual typing only</td><td>Basic prompt box, no local agent protocol</td></tr>
        <tr><td><strong>Pricing &amp; Lock-In</strong></td><td class="win">Free PDF, .docx &amp; Markdown export; zero $29/mo trap</td><td>Free but slow to format</td><td>Often paywalled behind $24–$30 recurring plans</td></tr>
      </tbody>
    </table>
  </div>
</section>

<section class="card">
  <h2>Built for Multi-Track Job Seekers, Engineers &amp; Academics</h2>
  <ul>
    <li><strong>Software Engineers &amp; Tech Leads</strong>: Toggle between Backend Infrastructure, Full-Stack, and Staff Architect branches — or let Claude Code / Codex / Cursor update bullets directly via MCP.</li>
    <li><strong>Grad Students, PhDs &amp; Researchers</strong>: Keep your complete Academic CV (ORCID, Google Scholar, publications, grants) in Master CV and derive crisp 1-page industry resumes in seconds.</li>
    <li><strong>Career Switchers &amp; Bilingual Applicants</strong>: Maintain English, Chinese, Japanese, German, or French branches under the exact same timeline without losing metrics.</li>
  </ul>
</section>`

  return renderEnSeoPage({
    origin,
    path: '/en/master-cv',
    active: 'master',
    title: 'Master CV Archive — Tailor Any Resume to a JD in 1 Click | NoteCV',
    desc: 'Store your complete career history once in NoteCV Master CV Archive, branch experiences per role, auto-redact private fields, and derive ATS-clean resumes in 1 click.',
    crumbs: [
      { name: 'NoteCV', url: '/' },
      { name: 'Master CV Archive', url: '/en/master-cv' },
    ],
    faqs: FAQS,
    body,
    zhAlternatePath: '/master',
  })
}
