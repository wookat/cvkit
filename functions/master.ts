// /master 边缘同源 HTML 注入：保留大简历母库 SPA 工作台，同时向搜索引擎与 AI 爬虫提供完整结构化说明、对比表、HowTo 与 FAQ Schema
import { serveSpaSeo, spaSnapshotShell } from './_spaSeo'

const FAQS: ReadonlyArray<readonly [string, string]> = [
  [
    'What is the NoteCV Master CV Archive (大简历母库)?',
    'A structured personal career archive where you store all education, work experience, internships, research, publications, and academic IDs (ORCID, Google Scholar) once. Each experience supports multiple role-specific branches so you can generate a tailored 1-page resume for any job description in one click.',
  ],
  [
    'How does automatic privacy redaction work when deriving resumes?',
    'Sensitive fields saved in your Master CV Archive — such as ID card numbers, full street addresses, and emergency contacts — are automatically stripped whenever you derive a tailored resume or invoke AI polishing.',
  ],
  [
    'Can I use the Master CV Archive manually, with Cloud AI, and with local AI agents (MCP)?',
    'Yes. You can edit blocks and branches manually in the browser, use the built-in multimodal Cloud AI Agent to turn spoken notes into STAR bullets or match a JD, or connect Claude Code, Codex, Antigravity, and Cursor via 39 standard MCP tools at /api/mcp.',
  ],
  [
    'Is exporting from the Master CV Archive free without a subscription?',
    'Yes. Start without creating an account in local-first browser storage, switch across 265 templates (A4 & US Letter), and export selectable PDF, high-DPI PNG, editable Word (.docx), and Markdown completely free.',
  ],
]

export const onRequestGet: PagesFunction = async context => {
  const origin = new URL(context.request.url).origin
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebApplication',
        '@id': `${origin}/master#app`,
        name: 'NoteCV Master CV Archive (大简历母库)',
        url: `${origin}/master`,
        applicationCategory: 'BusinessApplication',
        operatingSystem: 'Web',
        isAccessibleForFree: true,
        inLanguage: ['en', 'zh-CN', 'zh-TW', 'ja', 'ko', 'de', 'fr'],
        description:
          'Record every career milestone, project, and credential once with per-experience role branches, chronological edit timeline, automatic privacy redaction, and 1-click JD resume derivation across 265 templates.',
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      },
      {
        '@type': 'HowTo',
        name: 'How to Build a Master CV Archive and Derive Tailored Resumes per JD',
        step: [
          { '@type': 'HowToStep', position: 1, name: 'Import or Capture Career History Once', text: 'Import an existing PDF/Word resume or dictate rough notes into structured Master CV blocks.' },
          { '@type': 'HowToStep', position: 2, name: 'Create Role-Specific Branches', text: 'Branch any experience into multiple tailored expressions (e.g., Backend Scale, Full-Stack, 1-Page Concise, Bilingual).' },
          { '@type': 'HowToStep', position: 3, name: 'Derive by Job Description & Export Free', text: 'Paste a target JD to select matching branches, apply any of 265 ATS-clean templates, and export selectable PDF or editable Word (.docx) free.' },
        ],
      },
      {
        '@type': 'FAQPage',
        mainEntity: FAQS.map(([q, a]) => ({
          '@type': 'Question',
          name: q,
          acceptedAnswer: { '@type': 'Answer', text: a },
        })),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'NoteCV', item: `${origin}/` },
          { '@type': 'ListItem', position: 2, name: 'Master CV Archive', item: `${origin}/master` },
        ],
      },
    ],
  }

  const snapshotHtml = spaSnapshotShell(`
    <section style="padding:26px 0 18px">
      <h1 style="font-size:30px;line-height:1.25;margin:0 0 12px">Master CV Archive (大简历母库) — Write Career History Once, Branch for Every Role</h1>
      <p style="font-size:15.5px;color:#4B586E;margin:0 0 16px">
        Stop maintaining ten out-of-sync Word copies. NoteCV Master CV Archive keeps all your education, work, internships, research, projects, and academic identifiers (ORCID, Google Scholar) in one structured repository — with per-experience role branches, chronological version timeline, automatic sensitive-field redaction, and 1-click JD tailoring across 265 templates.
      </p>
      <p style="margin:0"><a href="/templates" style="color:#126CE0;font-weight:600">Browse 265 Templates</a> · <a href="/en/master-cv" style="color:#126CE0">English Master CV Guide</a> · <a href="/docs/mcp-setup" style="color:#126CE0">Connect Local AI via MCP</a></p>
    </section>

    <section style="padding:18px 0;border-top:1px solid #E2EAF4">
      <h2 style="font-size:20px;margin:0 0 10px">Core Capabilities</h2>
      <ul>
        <li><strong>Per-Experience Role Branching</strong>: Maintain an original master entry alongside role-specific or language-specific branches (e.g., Backend, Full-Stack, 1-Page Executive, English/Chinese/Japanese).</li>
        <li><strong>1-Click JD Derivation &amp; Auto-Redaction</strong>: Paste any job description to assemble the strongest matching blocks while automatically redacting ID card numbers, home addresses, and private contacts.</li>
        <li><strong>3-Way Collaboration</strong>: Edit manually, polish spoken notes into quantified STAR bullets with the built-in Cloud AI Agent, or connect Claude Code / Codex / Cursor via 39 MCP tools.</li>
        <li><strong>Live Split Preview &amp; Timeline</strong>: Preview your full chronological life archive in pure-doc mode or any of 265 official templates, and track edits chronologically.</li>
      </ul>
    </section>

    <section style="padding:18px 0;border-top:1px solid #E2EAF4">
      <h2 style="font-size:20px;margin:0 0 10px">Frequently Asked Questions</h2>
      ${FAQS.map(([q, a]) => `<details open><summary><strong>${q}</strong></summary><p>${a}</p></details>`).join('\n')}
    </section>
  `)

  return serveSpaSeo(context, {
    canonicalPath: '/master',
    lang: 'en',
    title: 'Master CV Archive (大简历母库) — Branch Experiences & Tailor per JD | NoteCV',
    desc: 'Store your complete career history once in NoteCV Master CV Archive, branch per-role versions, auto-redact sensitive details, and derive ATS-safe resumes for any JD in 1 click.',
    keywords: 'Master CV archive,大简历母库,resume branching,JD resume tailoring,free resume builder,NoteCV,轻记简历',
    hreflangs: [
      { lang: 'en', path: '/en/master-cv' },
      { lang: 'zh-CN', path: '/master' },
      { lang: 'x-default', path: '/master' },
    ],
    jsonLd,
    snapshotHtml,
  })
}
