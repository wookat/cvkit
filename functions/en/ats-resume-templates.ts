import { formatLangBreakdownEn, SITE_METRICS } from '../../shared/siteMetrics'
import { CURATED_EN_ATS_TEMPLATES, enTemplateCardHtml, renderEnSeoPage, type EnFaq } from '../_seo/enRender'

const TPL_N = SITE_METRICS.templateCount

const FAQS: ReadonlyArray<EnFaq> = [
  {
    q: 'Are NoteCV resume templates truly ATS-friendly?',
    a: 'Yes. Every template exports clean, selectable text in strict linear reading order without hidden floating text boxes or flattened raster images, ensuring Greenhouse, Lever, Workday, iCIMS, and Taleo parse every section accurately.',
  },
  {
    q: 'Can I switch between US Letter and A4 paper sizes without breaking formatting?',
    a: 'Yes. Toggle between US Letter (8.5×11 in) for North American roles and A4 (210×297 mm) for UK, EU, APAC, and academic applications in one click with automatic margin and density calibration.',
  },
  {
    q: 'Should I include a headshot photo on an ATS resume?',
    a: 'For US, Canada, UK, and Australia applications, omit photos, age, and marital status to comply with anti-discrimination and ATS guidelines. NoteCV provides photo-free ATS flagship layouts by default for those regions.',
  },
  {
    q: 'Are PDF and editable Word (.docx) exports actually free?',
    a: 'Yes. You can edit without signing up and download selectable vector PDF, high-DPI PNG, editable Word (.docx), and Markdown (.md) completely free — with zero surprise $29/month subscription renewals.',
  },
  {
    q: 'How can I tailor one ATS template to multiple job descriptions quickly?',
    a: 'Save your complete career history in NoteCV Master CV Archive (/master), create role-specific branches per experience, and paste any job description to derive a tailored ATS-checked resume in one click.',
  },
]

export const onRequestGet: PagesFunction = async context => {
  const origin = new URL(context.request.url).origin
  const body = `
<section class="hero">
  <div class="pill-row">
    <span class="pill">${TPL_N} Pixel-Calibrated Templates</span>
    <span class="pill">US Letter &amp; A4</span>
    <span class="pill">Free Selectable PDF &amp; .docx</span>
  </div>
  <h1>Free ATS-Friendly Resume Templates (US Letter &amp; A4)</h1>
  <p class="lead">
    NoteCV offers ${TPL_N} ATS-tested resume templates across ${SITE_METRICS.languageCount} languages (${formatLangBreakdownEn()}) — including photo-free US Letter formats for North America and clean A4 layouts for the UK, Europe, and APAC. Open any template without signing up, edit via structured form, direct canvas, or Markdown, verify keyword coverage against your target JD, and export clean selectable PDF and editable Word (.docx) for free.
  </p>
  <div class="cta-bar">
    <a class="btn" href="/templates">Browse All ${TPL_N} Templates</a>
    <a class="btn ghost" href="/master">Open Master CV Archive</a>
  </div>
</section>

<section class="card">
  <h2>Curated English ATS Flagship Templates</h2>
  <p>Click any template below to open it immediately in the free NoteCV editor — no account or credit card required.</p>
  <div class="grid">
    ${CURATED_EN_ATS_TEMPLATES.map(enTemplateCardHtml).join('\n')}
  </div>
</section>

<section class="card">
  <h2>US Letter vs A4 Regional ATS Standards</h2>
  <div class="tbl-wrap">
    <table class="tbl">
      <thead><tr><th>Hiring Region</th><th>Recommended Paper</th><th>Photo Norm</th><th>Key NoteCV Advantage</th></tr></thead>
      <tbody>
        <tr><td><strong>United States &amp; Canada</strong></td><td class="win">US Letter (8.5×11 in)</td><td>No photo (ATS &amp; EEOC standard)</td><td>Photo-free Ivy/Silicon templates + 1-page auto-fit</td></tr>
        <tr><td><strong>United Kingdom &amp; Australia</strong></td><td class="win">A4 (210×297 mm)</td><td>No photo</td><td>Clean 1–2 page A4 layouts with built-in ATS keyword check</td></tr>
        <tr><td><strong>European Union (DE / FR / NL)</strong></td><td class="win">A4 (210×297 mm)</td><td>Optional (GDPR local-first)</td><td>Native DE/FR/EN skins + automatic sensitive field redaction</td></tr>
        <tr><td><strong>Asia-Pacific &amp; Global Remote</strong></td><td class="win">A4 or US Letter</td><td>Role-dependent</td><td>Switch 6 pure languages and paper formats in 1 click without retyping</td></tr>
      </tbody>
    </table>
  </div>
</section>

<section class="card">
  <h2>5-Point ATS Compatibility Checklist Built Into NoteCV</h2>
  <ul>
    <li><strong>Selectable Vector Text Layer</strong>: Never exports screenshot PDFs — every heading, bullet, and metric is clean selectable text.</li>
    <li><strong>Strict Linear Reading Order</strong>: Even multi-column layouts follow clean DOM order so Workday, Greenhouse, and Lever never scramble dates and job titles.</li>
    <li><strong>Standard Section Headings</strong>: Clear Experience, Education, Projects, and Skills anchors recognized by automated parsers.</li>
    <li><strong>Built-in JD Keyword Audit</strong>: Paste any job posting inside the editor to see missing keywords and quantified impact opportunities in real time.</li>
    <li><strong>Editable Word (.docx) + PDF Parity</strong>: When a recruiter portal specifically asks for <code>.docx</code>, export an editable Word document directly alongside your PDF.</li>
  </ul>
</section>`

  return renderEnSeoPage({
    origin,
    path: '/en/ats-resume-templates',
    active: 'ats',
    title: 'Free ATS-Friendly Resume Templates (US Letter & A4) | NoteCV',
    desc: 'Download free ATS-clean resume templates in US Letter and A4. No login, zero $29/mo subscription trap, built-in JD ATS check, selectable PDF and editable Word export.',
    crumbs: [
      { name: 'NoteCV', url: '/' },
      { name: 'ATS Resume Templates', url: '/en/ats-resume-templates' },
    ],
    faqs: FAQS,
    body,
    hreflangGroup: 'templates-hub',
  })
}
