import { SITE_METRICS } from '../../../shared/siteMetrics'
import { renderEnSeoPage, type EnFaq } from '../../_seo/enRender'

const TPL_N = SITE_METRICS.templateCount

const FAQS: ReadonlyArray<EnFaq> = [
  {
    q: 'Why do Canva resumes often fail ATS (Applicant Tracking Systems)?',
    a: 'Canva is a freeform graphic design tool that places text inside independent floating text boxes, shapes, and multi-column SVG frames. When Greenhouse, Lever, Workday, or Taleo extracts plain text from a Canva PDF, dates, job titles, and bullets frequently get scrambled out of order or dropped.',
  },
  {
    q: 'How does NoteCV keep resumes visually sharp while staying 100% ATS-safe?',
    a: 'NoteCV uses semantic document layouts engineered specifically for resumes. Every PDF and editable Word (.docx) export preserves a clean, selectable vector text layer in strict linear reading order — plus a built-in live JD keyword coverage audit.',
  },
  {
    q: 'Can I switch layouts or fit my resume onto 1 page automatically like I cannot in Canva?',
    a: `Yes. In Canva, adding one bullet forces you to drag every box below it manually. In NoteCV, content and visual layout are separated: switch across ${TPL_N} templates or auto-fit spacing onto 1 page in one click without dragging text boxes.`,
  },
  {
    q: 'Does NoteCV export editable Word (.docx) files for recruiters who require Word?',
    a: 'Yes. Unlike Canva, which focuses on graphic PDFs/PNGs, NoteCV exports native editable Word (.docx), selectable vector PDF, high-DPI PNG, and Markdown completely free without signing up.',
  },
  {
    q: 'Can I import my existing Canva PDF resume into NoteCV?',
    a: 'Yes. Drop your existing PDF into NoteCV to parse your roles, education, and skills into clean structured blocks, fix ATS reading order automatically, and export a clean ATS-ready version in under 2 minutes.',
  },
]

export const onRequestGet: PagesFunction = async context => {
  const origin = new URL(context.request.url).origin
  const body = `
<section class="hero">
  <div class="pill-row">
    <span class="pill">100% ATS Linear Text</span>
    <span class="pill">Zero Floating Text-Box Traps</span>
    <span class="pill">Free PDF &amp; Editable .docx</span>
  </div>
  <h1>Best ATS-Safe Canva Resume Alternative (2026) — Auto 1-Page Fit &amp; Editable Word</h1>
  <p class="lead">
    Canva makes beautiful posters, but graphic text boxes break ATS parsers and force tedious manual box dragging every time you edit a line. NoteCV (notecv.com) is a free, purpose-built resume studio: ${TPL_N} ATS-tested templates (US Letter &amp; A4), automatic 1-page reflow, Master CV role branching, built-in JD keyword matching, and free selectable PDF and editable Word (<code>.docx</code>) export — no sign-up required.
  </p>
  <div class="cta-bar">
    <a class="btn" href="/templates">Browse ${TPL_N} ATS Templates Free</a>
    <a class="btn ghost" href="/en/ats-resume-templates">Read ATS Guide</a>
  </div>
</section>

<section class="card">
  <h2>NoteCV vs Canva for Resumes: Side-by-Side Comparison</h2>
  <div class="tbl-wrap">
    <table class="tbl">
      <thead><tr><th>Dimension</th><th>NoteCV (notecv.com)</th><th>Canva</th></tr></thead>
      <tbody>
        <tr><td><strong>ATS Reading Order</strong></td><td class="win">Strict linear DOM &amp; selectable vector text built for Workday, Lever &amp; Greenhouse</td><td>Floating text boxes and graphic columns often scramble extracted text</td></tr>
        <tr><td><strong>Adding Bullets &amp; 1-Page Fit</strong></td><td class="win">Automatic reflow + 1-click spacing balance onto 1 clean page</td><td>Manual dragging and resizing of every text box on the canvas</td></tr>
        <tr><td><strong>Switching Templates</strong></td><td class="win">Switch across ${TPL_N} templates (US Letter &amp; A4) in 1 click without retyping</td><td>Must copy-paste every section manually into a new design file</td></tr>
        <tr><td><strong>Editable Word (.docx) Export</strong></td><td class="win">Native editable Word (.docx), vector PDF, PNG &amp; Markdown free</td><td>PDF/PNG primary; Word export often breaks visual alignment</td></tr>
        <tr><td><strong>Multi-Role Tailoring</strong></td><td class="win">Master CV Archive + per-experience branches + live JD keyword audit</td><td>Duplicate design pages with no shared experience lineage or ATS check</td></tr>
        <tr><td><strong>Sign-Up &amp; Privacy</strong></td><td class="win">No account required (GDPR Local-First)</td><td>Account required; designs stored in cloud</td></tr>
      </tbody>
    </table>
  </div>
</section>

<section class="card">
  <h2>Convert a Canva Resume to an ATS-Clean Resume in 3 Steps</h2>
  <div class="steps">
    <div class="step"><div class="num">1</div><h3>Import Your Canva PDF</h3><p>Open <a href="/templates">NoteCV Templates</a> without logging in and upload your current Canva PDF resume.</p></div>
    <div class="step"><div class="num">2</div><h3>Pick an ATS-Safe Layout</h3><p>Switch to a clean single-column or structured US Letter / A4 layout and verify keywords against your target JD.</p></div>
    <div class="step"><div class="num">3</div><h3>Export Clean PDF &amp; Word</h3><p>Download a selectable vector PDF and editable <code>.docx</code> completely free — ready for any corporate ATS portal.</p></div>
  </div>
</section>`

  return renderEnSeoPage({
    origin,
    path: '/en/alternatives/canva',
    active: 'canva',
    title: 'Free ATS-Safe Canva Resume Alternative — PDF & Word | NoteCV',
    desc: `Why Canva resumes fail ATS parsers and how NoteCV fixes it: ${TPL_N} ATS-clean templates (US Letter & A4), automatic 1-page reflow, Master CV branching, and free PDF & Word export.`,
    crumbs: [
      { name: 'NoteCV', url: '/' },
      { name: 'ATS-Safe Canva Alternative', url: '/en/alternatives/canva' },
    ],
    faqs: FAQS,
    body,
  })
}
