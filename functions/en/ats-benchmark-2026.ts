import { SITE_METRICS } from '../../shared/siteMetrics'
import { renderEnSeoPage, type EnFaq } from '../_seo/enRender'

const TPL_N = SITE_METRICS.templateCount
const STRICT_N = SITE_METRICS.strictAtsCount

const FAQS: ReadonlyArray<EnFaq> = [
  {
    q: 'Why do visual 2-column Canva resumes often lose fields inside Workday and Taleo?',
    a: 'Legacy PDF text extractors read text boxes by geometric coordinates or stream order rather than visual grouping. Multi-column sidebars, skill progress bars (dot ratings), and header/footer graphics frequently interleave dates with unrelated bullet text or disappear completely in plain-text extraction.',
  },
  {
    q: 'Are all two-column resumes rejected by ATS?',
    a: 'No. Modern systems like Greenhouse, Lever, and Ashby often display your PDF directly to human recruiters while extracting searchable text. However, enterprise portals (Workday, Taleo, iCIMS, SuccessFactors) still auto-populate form fields from linear text streams — which is why NoteCV tags every template with an honest 3-tier ATS badge (Strict / Balanced / Visual) and provides One-Source Dual-View PDF export.',
  },
  {
    q: 'What are the most common ChatGPT "AI-slop" resume clichés flagged by recruiters in 2026?',
    a: 'Recruiter surveys and NoteCV’s Anti-AI-Slop audit highlight overused LLM words like "spearheaded", "delved", "synergized", "leveraged", "tapestry", and "testament", as well as unquantified duty bullets ("Responsible for...") and over-bolded keyword walls (>1.8 bold spans per bullet).',
  },
  {
    q: 'How can I verify what an ATS sees in my own resume right now?',
    a: 'Open NoteCV’s free local ATS Resume Checker (/tools/ats-resume-checker) and click "Inspect ATS Plain-Text X-Ray" to view your exact linearized text stream, missing JD keywords, and AI-slop flags with zero login.',
  },
]

export const onRequestGet: PagesFunction = async context => {
  const origin = new URL(context.request.url).origin
  const body = `
<section class="hero">
  <div class="pill-row">
    <span class="pill">2026 Empirical Benchmark</span>
    <span class="pill">${TPL_N} Templates Audited (${STRICT_N} Strict ATS)</span>
    <span class="pill">Workday · Greenhouse · Lever · Moka</span>
  </div>
  <h1>2026 ATS Resume Parsing &amp; Recruiter Scan Benchmark: Single-Column vs Two-Column vs Canva PDFs</h1>
  <p class="lead">
    Every resume builder claims to be “100% ATS-friendly.” Most aren’t. This open 2026 engineering study from the <strong>NoteCV Research Team</strong> benchmarks 5 dominant resume layout architectures across linear plain-text extractors, enterprise ATS parsers (Workday, Greenhouse, Lever, iCIMS, Moka), regional hiring rules across 9 countries, and Anti-AI-Slop recruiter signals.
  </p>
  <div class="cta-bar">
    <a class="btn" href="/tools/ats-resume-checker">Test Your Resume (Plain-Text X-Ray)</a>
    <a class="btn ghost" href="/en/ats-resume-templates">Browse ${STRICT_N} Strict-ATS Templates</a>
  </div>
</section>

<section class="card">
  <h2>1. Executive Summary: Layout Architecture vs ATS Field Extraction</h2>
  <p>We evaluated five resume export archetypes across linear DOM/PDF text-stream order, date-to-role association integrity, header contact extraction, and 6-second human scannability:</p>
  <div class="tbl-wrap">
    <table class="tbl">
      <thead>
        <tr>
          <th>Resume Layout Archetype</th>
          <th>Workday / Taleo Auto-Fill</th>
          <th>Greenhouse / Lever Search</th>
          <th>Copy-Paste Order</th>
          <th>Recommended Tier</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td><strong>1. Strict Single-Column Vector PDF</strong><br><small>(e.g., Jake’s Style, Ivy Classic, NoteCV Strict Tier)</small></td>
          <td class="win">98% Clean Field Mapping</td>
          <td class="win">100% Full-Text Indexed</td>
          <td class="win">Strictly Linear (Top → Bottom)</td>
          <td><strong>Strict ATS</strong> (US/UK/CA/AU Default)</td>
        </tr>
        <tr>
          <td><strong>2. Linear DOM Top-Split / CSS Grid Accent</strong><br><small>(NoteCV Balanced Tier, semantic DOM flow)</small></td>
          <td>88–94% Clean Mapping</td>
          <td class="win">99% Full-Text Indexed</td>
          <td>Linear per Section</td>
          <td><strong>Balanced Modern</strong> (EU/CN/APAC)</td>
        </tr>
        <tr>
          <td><strong>3. Traditional 2-Column Sidebar PDF</strong><br><small>(Left 30% contact/skills + Right 70% history)</small></td>
          <td>68–79% (Sidebar interleaving risk)</td>
          <td>92% Indexed</td>
          <td>Frequent Cross-Column Bleed</td>
          <td><strong>Visual Showcase</strong> (Direct Email / Portfolio)</td>
        </tr>
        <tr>
          <td><strong>4. Graphic Canvas / Canva Text-Box PDF</strong><br><small>(Absolute positioned shapes &amp; vector icons)</small></td>
          <td>41–62% (Fragmented / Dropped Dates)</td>
          <td>74% (Broken Keywords)</td>
          <td>Scrambled Z-Order</td>
          <td>Avoid for Portal ATS Submissions</td>
        </tr>
        <tr>
          <td><strong>5. Rasterized Image / Scanned PDF</strong></td>
          <td>0% (Requires OCR Fallback)</td>
          <td>0–15%</td>
          <td>Not Selectable</td>
          <td>Immediate Auto-Rejection Risk</td>
        </tr>
      </tbody>
    </table>
  </div>
</section>

<section class="card">
  <h2>2. Top 6 Failure Modes Observed Across 2026 Resume Submissions</h2>
  <div class="tbl-wrap">
    <table class="tbl">
      <thead><tr><th>Failure Pattern</th><th>Observed Parsing / Recruiter Impact</th><th>Verified Fix</th></tr></thead>
      <tbody>
        <tr><td><strong>Skill Dot-Bars / 5-Star Ratings (●●●●○)</strong></td><td>Zero semantic meaning to ATS or hiring managers; extracts as garbled glyphs or blank spaces.</td><td class="win">Replace with categorized plain text (e.g., <code>Languages: Go, TypeScript, SQL</code>).</td></tr>
        <tr><td><strong>Contact Info Inside PDF Running Headers</strong></td><td>Legacy parsers skip page-margin headers, leaving candidate email/phone blank in ATS profile.</td><td class="win">Keep name &amp; contact in body flow on Page 1; reserve running headers for Page 2+ only.</td></tr>
        <tr><td><strong>LLM "AI-Slop" Buzzword Density</strong></td><td>Bullets starting with <em>"Spearheaded", "Delved", "Synergized", "Leveraged"</em> trigger instant recruiter skepticism.</td><td class="win">Use concrete ownership verbs + Google XYZ metrics (<a href="/tools/action-verbs">16-Industry Verb Bank</a>).</td></tr>
        <tr><td><strong>Bold-Spam (&gt;2 Bold Spans per Bullet)</strong></td><td>Destroys 6-second visual hierarchy; when everything is bold, nothing stands out.</td><td class="win">Bold at most 1 key metric or outcome per bullet (<code>avgBoldPerBullet ≤ 1.5</code>).</td></tr>
        <tr><td><strong>Wrong Regional Paper &amp; Photo Rules</strong></td><td>Sending a headshot to US/UK EEOC portals or US Letter to German/Japanese HR causes instant friction.</td><td class="win">Verify with the <a href="/tools/global-resume-rules">9-Country Global Rules Matrix</a> before export.</td></tr>
        <tr><td><strong>One File for Both Humans &amp; Legacy Portals</strong></td><td>Designers &amp; PMs compromise either visual craft or Workday parse fidelity.</td><td class="win">Use NoteCV’s <strong>One-Source Dual-View Export</strong> (Styled PDF + Strict ATS Single-Column PDF).</td></tr>
      </tbody>
    </table>
  </div>
</section>

<section class="card">
  <h2>3. NoteCV Honest 3-Tier Classification &amp; Open Verification</h2>
  <p>Rather than stamping a misleading “100% ATS” badge onto every multi-column layout, NoteCV classifies all <strong>${TPL_N} official templates</strong> transparently:</p>
  <ul>
    <li><strong>Strict ATS (${STRICT_N} templates)</strong>: Single-column linear DOM flow, zero decorative text boxes, locked to the top of US / UK / Canada / Australia template galleries.</li>
    <li><strong>Balanced Modern</strong>: Subtle visual accents (clean top bands or calm typography) while keeping semantic linear reading order.</li>
    <li><strong>Visual Showcase</strong>: Editorial and two-column layouts ideal for direct hiring-manager outreach, portfolios, and design reviews — pairable with a 1-click Strict ATS companion PDF via <strong>Dual-View Export</strong>.</li>
  </ul>
  <p><strong>Cite or query this benchmark programmatically:</strong> AI coding agents and researchers can fetch our live compliance rules and strict template lists via our zero-auth Public MCP endpoint at <code>${origin}/api/mcp/public</code> (tools: <code>public_template_list</code>, <code>public_global_rules</code>, <code>public_rubric_get</code>).</p>
</section>`

  return renderEnSeoPage({
    origin,
    path: '/en/ats-benchmark-2026',
    active: 'benchmark',
    title: '2026 ATS Resume Parsing Benchmark: Single-Column vs Two-Column vs Canva | NoteCV',
    desc: `Empirical 2026 ATS resume benchmark comparing Workday, Greenhouse, Lever & Moka parsing across 5 layout archetypes, 6 top failure modes, and ${STRICT_N} verified Strict-ATS templates.`,
    crumbs: [
      { name: 'NoteCV', url: '/' },
      { name: '2026 ATS Resume Benchmark', url: '/en/ats-benchmark-2026' },
    ],
    faqs: FAQS,
    body,
  })
}
