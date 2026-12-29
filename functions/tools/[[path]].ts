// /tools & /tools/:slug 免费零 API 求职微工具矩阵边缘 SEO HTML 壳（支持 ATS 体检、强动词库、XYZ 改写器、全球 9 国规范自查）
import { ACTION_VERB_CATEGORIES } from '../../shared/actionVerbsData'
import { GLOBAL_RESUME_RULES } from '../../shared/globalResumeRules'
import { esc } from '../_seo/render'
import { serveSpaSeo, spaSnapshotShell } from '../_spaSeo'

interface ToolSeoMeta {
  slug: string
  title: string
  desc: string
  h1: string
  lead: string
  keywords: string
}

const TOOL_META: Record<string, ToolSeoMeta> = {
  hub: {
    slug: '',
    title: 'Free Resume Tools: ATS Checker, Action Verbs, XYZ Bullet Rewriter & Global CV Rules | NoteCV',
    desc: 'Four 100% free, zero-login browser tools for job seekers: Live ATS & Anti-AI-Slop Checker, 16-Industry Action Verbs & KPI Bank, Google XYZ Bullet Rewriter, and 9-Country Global Resume Rules.',
    h1: 'Free Resume & Career Micro-Tools (Zero Login · Runs Locally)',
    lead: 'Check ATS parsability & AI-slop flags, upgrade weak resume verbs across 16 industries, score bullets with Google XYZ, and verify photo/paper rules across 9 countries — completely free with zero data uploaded.',
    keywords: 'free ats resume checker, resume action verbs, google xyz bullet rewriter, global resume rules, 免费简历体检, 简历强动词',
  },
  'ats-resume-checker': {
    slug: 'ats-resume-checker',
    title: 'Free ATS Resume Checker, Plain-Text X-Ray & Anti-AI-Slop Detector | NoteCV',
    desc: 'Paste your resume and job description for an instant local ATS score, Plain-Text X-Ray view, missing JD keywords, skill-bar warnings, and ChatGPT AI-slop detection — zero sign-up required.',
    h1: 'Free ATS Resume Checker & Plain-Text X-Ray (Anti-AI-Slop)',
    lead: 'Inspect exactly what Workday, Greenhouse, and Moka see in your resume: missing JD keywords, multi-column text traps, dot-bar hazards, quantified metrics ratio, and overused AI clichés.',
    keywords: 'free ats resume checker, ats plain text x-ray, ai resume detector, jd keyword matcher, 免费ATS简历诊断',
  },
  'action-verbs': {
    slug: 'action-verbs',
    title: 'Resume Action Verbs & Quantified KPI Bank (16 Industries · EN & ZH) | NoteCV',
    desc: 'Browse 200+ strong recruiter-tested resume action verbs, weak-verb replacements, and measurable KPI formulas across 16 industries including Software Engineering, AI/ML, Finance, Consulting, and Healthcare.',
    h1: '16-Industry Resume Action Verbs & Quantified KPI Bank',
    lead: 'Replace weak duties ("Responsible for", "Worked on", "负责/参与") and AI clichés with crisp ownership verbs and concrete metric templates.',
    keywords: 'resume action verbs, strong resume verbs, resume kpi examples, 简历强动词, 简历量化指标',
  },
  'bullet-rewriter': {
    slug: 'bullet-rewriter',
    title: 'Google XYZ / STAR Resume Bullet Grader & Rewriter (Free) | NoteCV',
    desc: 'Score any resume bullet point from 0 to 100 on Action Verb, Quantified Impact (Y), Mechanism (Z), length hygiene, and AI-slop flags, then build a crisp XYZ bullet and send it straight to your Master CV.',
    h1: 'Google XYZ / STAR Resume Bullet Grader & Formula Builder',
    lead: 'Follow Google’s proven "Accomplished [X] as measured by [Y], by doing [Z]" framework and verify your bullet instantly with zero API wait.',
    keywords: 'google xyz resume formula, star bullet rewriter, resume bullet checker, STAR法则简历改写',
  },
  'global-resume-rules': {
    slug: 'global-resume-rules',
    title: 'Global Resume Rules Checker: US, UK, Canada, Australia, China, Japan, Korea, DACH & France | NoteCV',
    desc: 'Compare exact resume standards across 9 hiring regions: photo legality, US Letter vs A4 paper size, page limits, ATS dominance, must-exclude fields, and compliant templates.',
    h1: '9-Country Global Resume Rules & Compliance Matrix',
    lead: 'Applying internationally? Check photo laws (EEOC / Equality Act / AGG / RGPD), paper size, page count, and regional recruiter expectations before you export.',
    keywords: 'international resume rules, us vs uk resume, german lebenslauf rules, japan shokumu keirekisho, french cv alternance',
  },
}

export const onRequestGet: PagesFunction = async context => {
  const url = new URL(context.request.url)
  const origin = url.origin
  const rawSlug = url.pathname.replace(/^\/tools\/?/, '').replace(/\/+$/, '') || 'hub'
  const meta = TOOL_META[rawSlug] ?? TOOL_META.hub
  const canonicalPath = meta.slug ? `/tools/${meta.slug}` : '/tools'

  const toolLinksHtml = Object.values(TOOL_META)
    .filter(m => m.slug)
    .map(
      m => `<li style="margin:6px 0"><a href="/tools/${esc(m.slug)}" style="color:#126CE0;font-weight:600;text-decoration:none">${esc(m.h1)}</a> — <span style="color:#4B586E">${esc(m.lead)}</span></li>`,
    )
    .join('\n')

  const extraSnippet =
    rawSlug === 'global-resume-rules'
      ? `<table style="width:100%;border-collapse:collapse;font-size:13px;margin-top:14px">
          <thead><tr style="background:#F7F9FC"><th style="padding:8px;border:1px solid #E2EAF4;text-align:left">Region</th><th style="padding:8px;border:1px solid #E2EAF4;text-align:left">Paper</th><th style="padding:8px;border:1px solid #E2EAF4;text-align:left">Photo</th><th style="padding:8px;border:1px solid #E2EAF4;text-align:left">Length</th></tr></thead>
          <tbody>${GLOBAL_RESUME_RULES.map(
            r => `<tr><td style="padding:8px;border:1px solid #E2EAF4"><strong>${esc(r.nameEn)}</strong></td><td style="padding:8px;border:1px solid #E2EAF4">${esc(r.paper)}</td><td style="padding:8px;border:1px solid #E2EAF4">${esc(r.photoRuleEn)}</td><td style="padding:8px;border:1px solid #E2EAF4">${esc(r.lengthEn)}</td></tr>`,
          ).join('')}</tbody>
        </table>`
      : rawSlug === 'action-verbs'
        ? `<p style="font-size:13px;color:#4B586E;margin-top:12px">Industries covered (${ACTION_VERB_CATEGORIES.length}): ${ACTION_VERB_CATEGORIES.map(c => esc(c.nameEn)).join(' · ')}.</p>`
        : ''

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebApplication',
        name: meta.h1,
        description: meta.desc,
        url: `${origin}${canonicalPath}`,
        applicationCategory: 'BusinessApplication',
        operatingSystem: 'Web',
        isAccessibleForFree: true,
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'NoteCV', item: `${origin}/` },
          { '@type': 'ListItem', position: 2, name: 'Free Resume Tools', item: `${origin}/tools` },
          ...(meta.slug ? [{ '@type': 'ListItem', position: 3, name: meta.h1, item: `${origin}${canonicalPath}` }] : []),
        ],
      },
    ],
  }

  const snapshotHtml = spaSnapshotShell(
    `
    <section style="padding:26px 0 14px">
      <h1 style="font-size:28px;line-height:1.25;margin:0 0 10px">${esc(meta.h1)}</h1>
      <p style="font-size:15px;color:#4B586E;margin:0 0 14px">${esc(meta.lead)}</p>
      <ul style="padding-left:20px;margin:14px 0">${toolLinksHtml}</ul>
      ${extraSnippet}
    </section>
  `,
    { brand: 'NoteCV', homeHref: '/' },
  )

  return serveSpaSeo(context, {
    canonicalPath,
    lang: 'en',
    htmlLang: 'en',
    ogLocale: 'en_US',
    title: meta.title,
    desc: meta.desc,
    keywords: meta.keywords,
    jsonLd,
    snapshotHtml,
  })
}
