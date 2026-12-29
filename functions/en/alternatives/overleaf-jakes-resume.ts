import { SITE_METRICS } from '../../../shared/siteMetrics'
import { renderEnSeoPage, type EnFaq } from '../../_seo/enRender'

const TPL_N = SITE_METRICS.templateCount
const MCP_N = SITE_METRICS.mcpToolCount

const FAQS: ReadonlyArray<EnFaq> = [
  {
    q: 'Does NoteCV include a Jake’s Resume LaTeX-style single-column SWE template?',
    a: 'Yes. NoteCV includes an authentic Jake’s Resume–inspired single-column SWE template (fg_266_en_jakes_latex_swe) with crisp Computer Modern / Serif math-like hierarchy, tabular numerals, right-aligned dates, and 100% linear ATS text extraction — without compiling LaTeX.',
  },
  {
    q: 'Why switch from Overleaf to NoteCV for engineering resumes?',
    a: 'Overleaf is awesome for academic papers, but editing a resume in LaTeX means fighting compile timeouts, missing macro errors, no live JD keyword check, no Master CV role branching, and no editable Word (.docx) export. NoteCV gives you clean CVMD 1.0 Markdown + instant preview + strict 1-page fitting + PDF & .docx export.',
  },
  {
    q: 'Can I still version-control my resume or edit it with Claude Code / Cursor like a repo?',
    a: `Yes! Every resume is clean plain-text Markdown (CVMD 1.0) that you can export/import in Git, and NoteCV exposes a ${MCP_N}-tool MCP server (/api/mcp) + 4-tool zero-auth Public MCP (/api/mcp/public) so Claude Code, Codex, and Cursor can inspect page overflow and patch bullets directly.`,
  },
  {
    q: 'Can I import my BibTeX (.bib) publications if I am moving an Academic CV from Overleaf?',
    a: 'Yes. Open Master CV (/master) or call master_import_bibtex via MCP to paste your Google Scholar or Overleaf .bib file directly, with automatic author-name bolding, DOI/arXiv links, and optional multi-page running headers.',
  },
]

export const onRequestGet: PagesFunction = async context => {
  const origin = new URL(context.request.url).origin
  const body = `
<section class="hero">
  <div class="pill-row">
    <span class="pill">Jake’s Resume Aesthetic · Zero LaTeX Errors</span>
    <span class="pill">CVMD 1.0 Markdown + Live Preview</span>
    <span class="pill">BibTeX Import &amp; ${MCP_N}-Tool MCP</span>
  </div>
  <h1>Best Free Overleaf &amp; Jake’s Resume Alternative (2026) — Markdown Precision Without LaTeX Friction</h1>
  <p class="lead">
    Love the razor-sharp typography of <strong>Jake’s Resume on Overleaf</strong>, but tired of 15-second TeX compiles, broken <code>\\resumeSubheading</code> braces, and recruiters asking for Word (<code>.docx</code>)? NoteCV gives engineers, CS grads, and PhDs the exact same classic single-column ATS rigor in clean Markdown (CVMD 1.0), backed by a Master CV Archive, BibTeX import, instant 1-page fitting, and ${MCP_N}-tool AI Agent MCP.
  </p>
  <div class="cta-bar">
    <a class="btn" href="/editor?tpl=fg_266_en_jakes_latex_swe">Launch Jake’s-Style Template Free</a>
    <a class="btn ghost" href="/tools/ats-resume-checker">Run Free ATS &amp; AI-Slop Check</a>
  </div>
</section>

<section class="card">
  <h2>NoteCV vs Overleaf (Jake’s Resume LaTeX): Engineering Comparison</h2>
  <div class="tbl-wrap">
    <table class="tbl">
      <thead><tr><th>Developer Workflow</th><th>NoteCV (notecv.com)</th><th>Overleaf + Jake’s Resume (LaTeX)</th></tr></thead>
      <tbody>
        <tr><td><strong>Edit-to-Preview Latency</strong></td><td class="win">Instant (&lt;16ms) live DOM + Form + Canvas + Markdown sync</td><td>3–20s cloud TeX recompile; free compile timeout limits</td></tr>
        <tr><td><strong>ATS Single-Column Precision</strong></td><td class="win">Strict linear DOM-to-PDF vector text + built-in Plain-Text X-Ray</td><td>Clean PDF, though ligatures (fi/fl) &amp; custom macros can break old parsers</td></tr>
        <tr><td><strong>Multi-Role Tailoring</strong></td><td class="win">Structured Master CV Archive + per-experience branches + 1-click JD derive</td><td>Manual comment/uncomment (<code>%</code>) or duplicate <code>.tex</code> projects</td></tr>
        <tr><td><strong>Recruiter Word (.docx) Requests</strong></td><td class="win">Native editable <code>.docx</code> + vector PDF + Markdown export</td><td>PDF only (<code>pandoc</code> conversion breaks layout)</td></tr>
        <tr><td><strong>Academic BibTeX &amp; Running Headers</strong></td><td class="win">Built-in <code>.bib</code> BibTeX importer + optional multi-page running headers</td><td>Native BibTeX / <code>fancyhdr</code> via TeX packages</td></tr>
        <tr><td><strong>AI Coding Agent Integration</strong></td><td class="win">${MCP_N}-tool Streamable HTTP MCP (Claude Code, Codex, Cursor) + Live Watch</td><td>Copy-paste <code>.tex</code> manually or paid Git sync</td></tr>
      </tbody>
    </table>
  </div>
</section>

<section class="card">
  <h2>Start Fast With Verified Strict-ATS Engineering Templates</h2>
  <ul>
    <li><a href="/editor?tpl=fg_266_en_jakes_latex_swe"><strong>Jake’s LaTeX-Style SWE Classic</strong></a> — Strict 1-page US Letter single-column with classic serif headers and crisp date alignment.</li>
    <li><a href="/editor?tpl=fg_267_en_newgrad_swe_us"><strong>US CS New Grad &amp; Intern SWE</strong></a> — Education &amp; technical projects upfront, calibrated for Big Tech campus ATS.</li>
    <li><a href="/editor?tpl=fg_13_phd_fellowship"><strong>Academic PhD &amp; Postdoc Research CV</strong></a> — Multi-page BibTeX-ready publication list with ORCID, arXiv, and Google Scholar icons.</li>
  </ul>
</section>`

  return renderEnSeoPage({
    origin,
    path: '/en/alternatives/overleaf-jakes-resume',
    active: 'overleaf',
    title: 'Free Overleaf & Jake’s Resume Alternative — Markdown, ATS & MCP | NoteCV',
    desc: `Get Jake’s Resume single-column SWE typography without LaTeX compile errors: instant Markdown preview, Master CV branching, BibTeX import, free PDF/.docx export & ${MCP_N}-tool MCP.`,
    crumbs: [
      { name: 'NoteCV', url: '/' },
      { name: 'Overleaf & Jake’s Resume Alternative', url: '/en/alternatives/overleaf-jakes-resume' },
    ],
    faqs: FAQS,
    body,
  })
}
