// /en — English Zero-JS GEO/SEO Landing Page backed by the live Vite SPA asset bundle (100/100 AI citability + instant React hydration)
import { BRAND, brandOgImageUrl } from '../../shared/brand'

const EN_TITLE = 'NoteCV — Free Master CV & ATS Resume Builder (200 Templates)'
const EN_DESC =
  'Build your Master CV once and tailor resumes to any JD in one click. No sign-up, zero $29/mo trap, 200 ATS templates (US Letter & A4), free PDF & Word.'
const EN_KEYWORDS =
  'NoteCV,free resume builder,Master CV archive,ATS resume templates,no sign up resume builder,free PDF Word resume,US Letter A4 CV,multilingual resume,MCP resume agent'
const EN_OG_ALT = 'NoteCV Master CV Archive and 200 ATS-clean resume templates workspace preview'

function buildEnJsonLd(origin: string): string {
  const ogImg = brandOgImageUrl(origin, 'en')
  const graph = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${origin}/#organization`,
        name: BRAND.name,
        url: `${origin}/`,
        logo: {
          '@type': 'ImageObject',
          url: `${origin}/apple-touch-icon.png`,
          width: 180,
          height: 180,
        },
        knowsAbout: [
          'Master CV Archive & Multi-Role Resume Branching',
          'ATS-Friendly Resume Templates (US Letter & A4)',
          'Free Vector PDF & Editable Word (.docx) Resume Export',
          'Multilingual Resume Builder (EN, ZH, JA, KO, DE, FR)',
          'AI Agent & Model Context Protocol (MCP) Resume Editing',
        ],
      },
      {
        '@type': 'WebSite',
        '@id': `${origin}/#website`,
        name: BRAND.name,
        url: `${origin}/`,
        publisher: { '@id': `${origin}/#organization` },
        inLanguage: ['en', 'zh-CN'],
        potentialAction: {
          '@type': 'SearchAction',
          target: `${origin}/templates?q={search_term_string}`,
          'query-input': 'required name=search_term_string',
        },
      },
      {
        '@type': 'WebApplication',
        '@id': `${origin}/en#app`,
        name: 'NoteCV — Free Master CV Archive & Global Resume Builder',
        url: `${origin}/en`,
        applicationCategory: 'BusinessApplication',
        operatingSystem: 'Web',
        isAccessibleForFree: true,
        inLanguage: ['en', 'zh-CN', 'ja', 'ko', 'de', 'fr'],
        image: ogImg,
        description: EN_DESC,
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'USD',
        },
        featureList: [
          'Master CV Archive: store all career, project, and academic history once with multi-role branches and 1-click JD tailoring',
          '200 pixel-calibrated templates across 6 languages supporting both US Letter (8.5×11 in) and A4 (210×297 mm)',
          'No login required & GDPR local-first storage with automatic redaction of sensitive personal fields on derived resumes',
          '4 synchronized editing modes: Structured Form, Direct Canvas Click-to-Edit, CVMD 1.0 Markdown, and Scoped Custom CSS',
          'Built-in multimodal AI Agent, live ATS keyword audit, and 39-tool MCP integration for Claude Code, Codex, Antigravity & Cursor',
          'Free ATS-clean selectable vector PDF, high-DPI PNG, editable Word (.docx), and Markdown export with zero renewal traps',
        ],
      },
      {
        '@type': 'FAQPage',
        '@id': `${origin}/en#faq`,
        mainEntity: [
          {
            '@type': 'Question',
            name: 'Is NoteCV really free without a $29/month subscription trap?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'Yes. You can open NoteCV without creating an account, edit locally in your browser, switch across 200 official templates, and export selectable vector PDF, PNG, editable Word (.docx), and Markdown for free — with zero surprise 4-week auto-renewals.',
            },
          },
          {
            '@type': 'Question',
            name: 'What is the Master CV Archive and how does it beat copying Word files?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'Instead of maintaining 10 scattered Word documents for different job roles, you record your complete education, work, projects, publications, and academic IDs once in NoteCV Master CV Archive. Each experience supports multiple role-tailored branches (e.g., Backend Scale, Full-Stack, 1-Page Concise, Bilingual), letting you derive a JD-matched resume in one click.',
            },
          },
          {
            '@type': 'Question',
            name: 'Are NoteCV resumes compatible with US, UK, and European ATS parsers?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'Yes. Exported PDFs and .docx files preserve clean, selectable text in strict linear reading order without hidden text-box traps. NoteCV supports photo-free US Letter formats for North America, A4 formats for UK/EU/Asia, and an instant built-in ATS keyword matcher.',
            },
          },
          {
            '@type': 'Question',
            name: 'How does NoteCV handle GDPR and sensitive personal details?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'NoteCV is local-first: you can draft and export resumes directly in your browser without uploading data to the cloud. Sensitive Master CV fields (ID numbers, street addresses, emergency contacts) are automatically redacted whenever you derive an application resume or invoke AI polishing.',
            },
          },
          {
            '@type': 'Question',
            name: 'Does NoteCV support multilingual resumes and both US Letter and A4?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'Yes. NoteCV ships 200 original flagship templates across English, Chinese, Japanese, Korean, German, and French with one-click switching between US Letter (8.5×11 in) and A4 (210×297 mm).',
            },
          },
          {
            '@type': 'Question',
            name: 'Can I connect Claude Code, Codex, Antigravity, or Cursor via MCP?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'Yes. Create a personal token in Account Settings and connect any MCP client to /api/mcp (39 standard tools) using the 1-line guide at /docs/mcp-setup to update your Master CV, tailor bullets, run ATS audits, and watch live edits in real time.',
            },
          },
        ],
      },
    ],
  }
  return `<script type="application/ld+json">${JSON.stringify(graph).replace(/</g, '\\u003c')}</script>`
}

const EN_ROOT_SNAPSHOT = `
      <main style="max-width:960px;margin:0 auto;padding:40px 20px;font-family:'Inter',-apple-system,BlinkMacSystemFont,sans-serif;color:#141B29;line-height:1.7">
        <header style="display:flex;align-items:center;justify-content:space-between;gap:16px;padding-bottom:18px;border-bottom:1px solid #E2EAF4">
          <a href="/en" style="font-size:18px;font-weight:700;color:#141B29;text-decoration:none">NoteCV</a>
          <nav aria-label="Main Navigation" style="display:flex;gap:16px;flex-wrap:wrap;font-size:14px">
            <a href="/en/master-cv" style="color:#126CE0">Master CV Archive</a>
            <a href="/en/ats-resume-templates" style="color:#126CE0">ATS Templates</a>
            <a href="/en/alternatives/zety" style="color:#126CE0">vs Zety</a>
            <a href="/en/alternatives/resume-io" style="color:#126CE0">vs Resume.io</a>
            <a href="/docs/mcp-setup" style="color:#126CE0">39-Tool MCP</a>
            <a href="/" style="color:#126CE0">中文版 (简记)</a>
          </nav>
        </header>

        <section style="padding:32px 0">
          <h1 style="font-size:32px;line-height:1.22;margin:0 0 14px">Build Your Master CV Once. Tailor Every Resume in One Click.</h1>
          <p style="font-size:16px;color:#4B586E;margin:0 0 18px">
            NoteCV (notecv.com) is a free, no-login global resume builder and Master CV Archive designed for job seekers who are tired of $29/month subscription traps and broken Word margins. Record your complete career, project, and academic history once, branch role-specific variations (Backend, Full-Stack, 1-Page Concise, Bilingual), and derive ATS-clean resumes across 200 pixel-calibrated templates in 6 languages (English, Chinese, Japanese, Korean, German, French) supporting both US Letter and A4. Export selectable vector PDF, high-DPI PNG, editable Word (.docx), and Markdown for free — manually, with the built-in multimodal AI Agent, or via 39 MCP tools in Claude Code, Codex, Antigravity, and Cursor.
          </p>
          <p style="margin:0">
            <a href="/templates" style="display:inline-block;background:#126CE0;color:#fff;padding:10px 18px;border-radius:999px;text-decoration:none;font-weight:600;margin-right:10px">Explore 200 Templates</a>
            <a href="/master" style="display:inline-block;background:#EAF4FF;color:#0E59BE;padding:10px 18px;border-radius:999px;text-decoration:none;font-weight:600">Open Master CV Archive</a>
          </p>
        </section>

        <section style="padding:20px 0;border-top:1px solid #E2EAF4">
          <h2 style="font-size:20px;margin:0 0 10px">Three Core Pillars Built for Real Global Job Searches</h2>
          <ul>
            <li><strong>Master CV Archive &amp; Role Branching (/en/master-cv)</strong>: Store all career, academic (ORCID, Google Scholar), and personal metadata once, derive multiple role/language branches, and automatically redact sensitive fields when generating target resumes.</li>
            <li><strong>200 ATS-Clean Templates · 6 Languages · US Letter &amp; A4 (/en/ats-resume-templates)</strong>: Switch between photo-free US Letter resumes, UK/EU A4 GDPR-friendly CVs, and bilingual Asia/GCC layouts across 4 synchronized modes (Form, Direct Canvas, CVMD 1.0 Markdown, Scoped Custom CSS).</li>
            <li><strong>Manual + Cloud AI Agent + 39-Tool MCP (/docs/mcp-setup)</strong>: Edit zero-AI manually, run instant JD keyword ATS checks with our multimodal Cloud Agent, or connect local agents (Claude Code, Codex, Antigravity, Cursor) via standard MCP.</li>
          </ul>
        </section>

        <section style="padding:20px 0;border-top:1px solid #E2EAF4">
          <h2 style="font-size:20px;margin:0 0 12px">NoteCV vs Zety / Resume.io vs Word</h2>
          <table style="width:100%;border-collapse:collapse;font-size:14px">
            <thead>
              <tr style="background:#F4F8FF;text-align:left">
                <th style="padding:10px;border:1px solid #E2EAF4">Dimension</th>
                <th style="padding:10px;border:1px solid #E2EAF4">NoteCV (notecv.com)</th>
                <th style="padding:10px;border:1px solid #E2EAF4">Zety / Resume.io</th>
                <th style="padding:10px;border:1px solid #E2EAF4">Word / Google Docs</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style="padding:10px;border:1px solid #E2EAF4">No-login &amp; Pricing</td>
                <td style="padding:10px;border:1px solid #E2EAF4">Start without login; free vector PDF, PNG, editable .docx &amp; MD; zero $29/mo renewal trap</td>
                <td style="padding:10px;border:1px solid #E2EAF4">Free tier limited to .txt; $2 trial rolls into ~$26-$30 every 4 weeks</td>
                <td style="padding:10px;border:1px solid #E2EAF4">Free locally, but manual spacing and page breaks waste hours</td>
              </tr>
              <tr>
                <td style="padding:10px;border:1px solid #E2EAF4">Multi-Role Management</td>
                <td style="padding:10px;border:1px solid #E2EAF4">Built-in Master CV Archive + per-experience branches + 1-click JD derive</td>
                <td style="padding:10px;border:1px solid #E2EAF4">Flat duplicate resumes with no shared master lineage</td>
                <td style="padding:10px;border:1px solid #E2EAF4">10 separate .docx files that drift out of sync</td>
              </tr>
              <tr>
                <td style="padding:10px;border:1px solid #E2EAF4">Regional &amp; Privacy Fit</td>
                <td style="padding:10px;border:1px solid #E2EAF4">US Letter &amp; A4, 6 pure languages, GDPR local-first, auto privacy redaction</td>
                <td style="padding:10px;border:1px solid #E2EAF4">US-centric defaults; account &amp; cloud upload required</td>
                <td style="padding:10px;border:1px solid #E2EAF4">Manual reformatting across Letter/A4 and languages</td>
              </tr>
              <tr>
                <td style="padding:10px;border:1px solid #E2EAF4">AI &amp; Agent Protocol</td>
                <td style="padding:10px;border:1px solid #E2EAF4">Multimodal Cloud AI Agent + 39-tool MCP server + Live Watch</td>
                <td style="padding:10px;border:1px solid #E2EAF4">Basic text suggestions; no MCP or local agent workflow</td>
                <td style="padding:10px;border:1px solid #E2EAF4">Generic text plugins unaware of 1-page resume layout</td>
              </tr>
            </tbody>
          </table>
        </section>

        <section style="padding:20px 0;border-top:1px solid #E2EAF4">
          <h2 style="font-size:20px;margin:0 0 10px">How NoteCV Works in 3 Steps</h2>
          <ol>
            <li>Choose one of 200 templates, import an existing PDF / Word / Markdown resume, or open /master to build your Master CV Archive.</li>
            <li>Edit via Structured Form, Direct Canvas, or Markdown; switch role branches or paste a JD to tailor in one click.</li>
            <li>Run the built-in ATS keyword audit and export clean selectable PDF, PNG, editable Word (.docx), or Markdown for free.</li>
          </ol>
        </section>

        <section style="padding:20px 0;border-top:1px solid #E2EAF4">
          <h2 style="font-size:20px;margin:0 0 10px">Frequently Asked Questions</h2>
          <details open><summary><strong>Is NoteCV really free without a $29/month subscription trap?</strong></summary><p>Yes. Start without sign-up and export selectable vector PDF, PNG, editable Word (.docx), and Markdown for free with zero hidden 4-week auto-renewals.</p></details>
          <details open><summary><strong>What is the Master CV Archive?</strong></summary><p>Record all education, work, projects, and academic details once, create role-tailored branches per experience, and derive JD-matched resumes in one click.</p></details>
          <details open><summary><strong>Are exported resumes ATS-compatible?</strong></summary><p>Yes. Selectable text layers in clean linear reading order with photo-free US Letter &amp; A4 layouts plus built-in ATS keyword matching.</p></details>
          <details open><summary><strong>How does NoteCV protect GDPR privacy and sensitive fields?</strong></summary><p>Local-first in your browser with automatic redaction of ID numbers, street addresses, and emergency contacts on derived resumes and AI calls.</p></details>
          <details open><summary><strong>Which languages and paper sizes are supported?</strong></summary><p>English, Chinese, Japanese, Korean, German, and French across both US Letter (8.5×11 in) and A4 (210×297 mm).</p></details>
          <details open><summary><strong>How do I connect Claude Code, Codex, Antigravity, or Cursor via MCP?</strong></summary><p>Create a personal token in Account Settings and connect any MCP client to /api/mcp (39 tools) using /docs/mcp-setup.</p></details>
        </section>

        <footer style="padding:20px 0;border-top:1px solid #E2EAF4;font-size:13px;color:#5B6B84">
          <p>Explore NoteCV: <a href="/en/ats-resume-templates">ATS Resume Templates</a> · <a href="/en/master-cv">Master CV Archive</a> · <a href="/en/alternatives/zety">Free Zety Alternative</a> · <a href="/en/alternatives/resume-io">Free Resume.io Alternative</a> · <a href="/en/privacy">Privacy Policy</a> · <a href="/en/terms">Terms of Service</a> · <a href="/llms.txt">llms.txt</a></p>
        </footer>
      </main>`

export function rewriteHtmlToEnglish(sourceHtml: string, origin: string): string {
  const ogImg = brandOgImageUrl(origin, 'en')
  const canonical = `${origin}/en`
  return sourceHtml
    .replace('<html lang="zh-CN">', '<html lang="en">')
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${EN_TITLE}</title>`)
    .replace(
      /<meta\s+name="description"[\s\S]*?\/>/,
      `<meta name="description" content="${EN_DESC}" />`,
    )
    .replace(
      /<meta\s+name="keywords"[\s\S]*?\/>/,
      `<meta name="keywords" content="${EN_KEYWORDS}" />`,
    )
    .replace(
      /<link\s+rel="canonical"\s+href="[^"]*"\s*\/>/,
      `<link rel="canonical" href="${canonical}" />`,
    )
    .replace(
      /<meta\s+property="og:site_name"\s+content="[^"]*"\s*\/>/,
      `<meta property="og:site_name" content="${BRAND.name}" />`,
    )
    .replace(/<meta\s+property="og:url"\s+content="[^"]*"\s*\/>/, `<meta property="og:url" content="${canonical}" />`)
    .replace(/<meta\s+property="og:locale"\s+content="[^"]*"\s*\/>/, '<meta property="og:locale" content="en_US" />')
    .replace(
      /<meta\s+property="og:locale:alternate"\s+content="[^"]*"\s*\/>/,
      '<meta property="og:locale:alternate" content="zh_CN" />',
    )
    .replace(
      /<meta\s+property="og:title"\s+content="[^"]*"\s*\/>/,
      `<meta property="og:title" content="${EN_TITLE}" />`,
    )
    .replace(
      /<meta\s+property="og:description"[\s\S]*?\/>/,
      `<meta name="og:description" content="${EN_DESC}" />`.replace('name="og:description"', 'property="og:description"'),
    )
    .replace(/<meta\s+property="og:image"\s+content="[^"]*"\s*\/>/, `<meta property="og:image" content="${ogImg}" />`)
    .replace(
      /<meta\s+property="og:image:alt"\s+content="[^"]*"\s*\/>/,
      `<meta property="og:image:alt" content="${EN_OG_ALT}" />`,
    )
    .replace(
      /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/>/,
      `<meta name="twitter:title" content="${EN_TITLE}" />`,
    )
    .replace(
      /<meta\s+name="twitter:description"[\s\S]*?\/>/,
      `<meta name="twitter:description" content="${EN_DESC}" />`,
    )
    .replace(/<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/>/, `<meta name="twitter:image" content="${ogImg}" />`)
    .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, buildEnJsonLd(origin))
    .replace(
      /<div id="root">[\s\S]*?<\/div>(?=\s*(?:<\/body>|<script))/,
      `<div id="root">${EN_ROOT_SNAPSHOT}\n    </div>`,
    )
}

export const onRequestGet: PagesFunction = async context => {
  const env = context.env as { ASSETS: Fetcher }
  const origin = new URL(context.request.url).origin

  const res = await env.ASSETS.fetch(new Request(new URL('/index.html', context.request.url)))
  const html = rewriteHtmlToEnglish(await res.text(), origin)

  return new Response(html, {
    status: 200,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'no-cache, must-revalidate',
      'x-content-type-options': 'nosniff',
    },
  })
}
