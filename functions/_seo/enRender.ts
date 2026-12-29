// English Global SEO + GEO SSR Renderer (/en/ats-resume-templates, /en/master-cv, /en/alternatives/*)
// Pure #FFFFFF canvas, Sunlit Pure-Flat Blue #126CE0, zero drop shadows, 100/100 SEO+GEO Schema & Zero-JS HTML
import { BRAND, brandHostOf, brandOgImageUrl } from '../../shared/brand'
import { coverHref } from '../../shared/compose'
import { DESIGN_TOKENS } from '../../shared/designTokens'
import { renderHreflangLinks } from '../../shared/hreflang'
import catalog from '../../web/src/features/templates/catalog.json'
import { CSP_HEADER, esc, ldScript, SSR_BRAND_MARK_HTML, SSR_NAV_CSS, type Crumb } from './render'

interface CatalogItem {
  name?: string
  slug?: string
  tags?: string[]
}
const CATALOG = catalog as Readonly<Record<string, CatalogItem>>

export interface EnFaq {
  q: string
  a: string
}

export interface EnTemplatePick {
  id: string
  enTitle: string
  paper: 'US Letter' | 'A4'
  badge: string
  summary: string
}

export const CURATED_EN_ATS_TEMPLATES: ReadonlyArray<EnTemplatePick> = [
  {
    id: 'fg_01_ivy_classic',
    enTitle: 'Ivy League Classic Finance & IB',
    paper: 'US Letter',
    badge: 'ATS Photo-Free',
    summary: 'Single-column Harvard/Wharton hierarchy engineered for investment banking, consulting, and Fortune 500 ATS parsers.',
  },
  {
    id: 'fg_02_silicon_mono',
    enTitle: 'Silicon Valley Software Engineer',
    paper: 'US Letter',
    badge: 'SWE & Tech',
    summary: 'Clean scannable engineering layout highlighting systems scale, GitHub projects, and crisp technical skills without text-box traps.',
  },
  {
    id: 'fg_04_mbb_consulting',
    enTitle: 'MBB Strategy Consulting',
    paper: 'US Letter',
    badge: 'Impact Metrics',
    summary: 'Executive density tuned for McKinsey, BCG, and Bain resumes with strong action-verb and quantified outcome hierarchy.',
  },
  {
    id: 'fg_05_faang_product',
    enTitle: 'Senior Product Manager (Growth)',
    paper: 'US Letter',
    badge: 'PM & GTM',
    summary: 'Balances product launches, cross-functional ownership, and business KPIs on one clean US Letter page.',
  },
  {
    id: 'fg_09_staff_architect',
    enTitle: 'Staff Architect (2-Page Senior)',
    paper: 'US Letter',
    badge: '2-Page Senior',
    summary: 'Built for Staff/Principal engineers and engineering managers needing room for architecture, patents, and org leadership.',
  },
  {
    id: 'fg_10_singapore_global',
    enTitle: 'UK / EU / APAC International CV',
    paper: 'A4',
    badge: 'A4 Global',
    summary: 'GDPR-friendly photo-optional A4 structure tuned for London, Berlin, Amsterdam, Singapore, and Sydney hiring standards.',
  },
  {
    id: 'fg_13_phd_fellowship',
    enTitle: 'Academic PhD & Research CV',
    paper: 'A4',
    badge: 'Academic CV',
    summary: 'Multi-page academic CV with dedicated blocks for publications, ORCID, Google Scholar, grants, and teaching experience.',
  },
  {
    id: 'fg_20_metro_clean',
    enTitle: 'Cloud-Native & SRE Modern Clean',
    paper: 'US Letter',
    badge: 'Modern ATS',
    summary: 'Subtle top accent line with strictly linear ATS reading order for cloud infrastructure, DevOps, and platform roles.',
  },
]

const C = DESIGN_TOKENS.colors
const R = DESIGN_TOKENS.radii

const EN_SEO_CSS = `*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}body{margin:0;background:${C.surfaceCard};color:${C.inkPrimary};font:14px/1.7 ${DESIGN_TOKENS.fonts.sans}}
a{color:${C.primary}}.wrap{max-width:${DESIGN_TOKENS.containers.workspace};margin:0 auto;padding:0 20px}
${SSR_NAV_CSS}
.crumbs{font-size:12px;color:${C.inkMuted};margin:16px 0 8px}.crumbs ol{list-style:none;padding:0;margin:0;display:flex;flex-wrap:wrap;gap:6px}.crumbs li+li:before{content:"›";margin-right:6px;color:${C.borderStrong}}.crumbs a{color:${C.inkMuted};text-decoration:none}.crumbs a:hover{color:${C.inkPrimary}}
.hero{padding:14px 0 24px}.hero h1{font-size:28px;line-height:1.25;margin:6px 0 12px;letter-spacing:-0.015em}.hero p.lead{font-size:15px;color:${C.inkSecondary};margin:0 0 16px;max-width:820px}
.pill-row{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 14px}.pill{display:inline-flex;align-items:center;padding:3px 11px;border-radius:${R.full};background:${C.accentSoft};color:${C.accentFg};font-size:12px;font-weight:600}
.cta-bar{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin:14px 0 6px}
.btn{display:inline-flex;align-items:center;justify-content:center;background:${C.primary};color:#FFFFFF;padding:9px 18px;border-radius:${R.full};text-decoration:none;font-weight:600;font-size:13.5px;white-space:nowrap;border:1px solid transparent}.btn:hover{background:${C.primaryHover}}
.btn.ghost{background:${C.surfaceSubtle};color:${C.inkPrimary};border:1px solid ${C.borderDefault}}.btn.ghost:hover{border-color:${C.borderStrong};background:${C.surfaceHover}}
.card{background:${C.surfaceCard};border:1px solid ${C.borderDefault};border-radius:${R.xl};padding:22px 24px;margin:0 0 18px}
.card h2{font-size:18px;line-height:1.35;margin:0 0 12px;letter-spacing:-0.01em}.card h3{font-size:14.5px;margin:0 0 6px}.card p{margin:8px 0;color:${C.inkSecondary}}.card ul,.card ol{padding-left:20px;margin:8px 0;color:${C.inkSecondary}}.card li{margin:5px 0}.card strong{color:${C.inkPrimary}}
.tbl-wrap{overflow-x:auto}.tbl{width:100%;border-collapse:collapse;font-size:13.5px;margin:8px 0}
.tbl th,.tbl td{padding:10px 12px;border:1px solid ${C.borderDefault};text-align:left;vertical-align:top}
.tbl th{background:${C.surfaceSubtle};color:${C.inkPrimary};font-weight:600}
.tbl td.win{background:${C.accentSoft};color:${C.inkPrimary};font-weight:500}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:18px}
.tpl{background:${C.surfaceCard};border:1px solid ${C.borderDefault};border-radius:${R.xl};overflow:hidden;display:flex;flex-direction:column}.tpl:hover{border-color:${C.brandRing}}
.tpl .thumb{display:block;background:${DESIGN_TOKENS.stages.blue};padding:14px 14px 10px;aspect-ratio:210/297;overflow:hidden}.tpl img{width:100%;height:100%;object-fit:contain;object-position:top;display:block;border:1px solid ${C.borderDefault};background:#FFFFFF}
.tpl-b{padding:14px 15px 16px;display:flex;flex-direction:column;gap:8px;flex:1}.tpl h3 a{color:${C.inkPrimary};text-decoration:none}
.tpl .meta{display:flex;gap:6px;flex-wrap:wrap}.tpl .tag{font-size:11px;padding:2px 8px;border-radius:${R.full};background:${C.surfaceSubtle};color:${C.inkSecondary};font-weight:500}.tpl .tag.acc{background:${C.accentSoft};color:${C.accentFg}}
.tpl p{font-size:12.5px;margin:0;color:${C.inkSecondary};flex:1}.tpl .row{display:flex;align-items:center;gap:10px;margin-top:4px}.tpl .lnk{font-size:12.5px;text-decoration:none}.tpl .lnk:hover{text-decoration:underline}
.steps{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:14px}
.step{border:1px solid ${C.borderDefault};border-radius:${R.lg};padding:16px;background:${C.surfaceCard}}.step .num{display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;border-radius:${R.full};background:${C.accentSoft};color:${C.accentFg};font-size:12px;font-weight:700;margin-bottom:8px}
.faq{border-top:1px solid ${C.borderDefault};padding:11px 0}.faq summary{font-weight:600;cursor:pointer;color:${C.inkPrimary}}.faq p{margin:6px 0 0;color:${C.inkSecondary}}
.foot{margin-top:44px;border-top:1px solid ${C.borderDefault};background:${C.surfaceCard};padding:28px 0 22px;font-size:12.5px}.foot .cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:18px}.foot h3{margin:0 0 8px;font-size:12.5px;color:${C.inkPrimary}}.foot a{display:block;color:${C.inkMuted};text-decoration:none;margin:5px 0}.foot a:hover{color:${C.inkPrimary}}.foot .copy{color:${C.inkMuted};margin-top:20px;text-align:center}
@media(max-width:760px){.hero h1{font-size:22px}.card{padding:16px}}`

export function enTemplateCardHtml(pick: EnTemplatePick): string {
  const item = CATALOG[pick.id]
  const src = coverHref(pick.id, item?.slug)
  return `<article class="tpl">
  <a href="/editor?tpl=${esc(pick.id)}" class="thumb"><img src="${esc(src)}" alt="${esc(pick.enTitle)} ATS-friendly resume template preview on NoteCV" loading="lazy" width="300" height="400"></a>
  <div class="tpl-b">
    <div class="meta"><span class="tag acc">${esc(pick.badge)}</span><span class="tag">${esc(pick.paper)}</span></div>
    <h3><a href="/editor?tpl=${esc(pick.id)}">${esc(pick.enTitle)}</a></h3>
    <p>${esc(pick.summary)}</p>
    <div class="row"><a class="btn" style="padding:6px 13px;font-size:12.5px" href="/editor?tpl=${esc(pick.id)}">Use Free</a><a class="lnk" href="/t/${esc(pick.id)}">Details</a></div>
  </div>
</article>`
}

export function enFaqHtml(faqs: ReadonlyArray<EnFaq>, heading = 'Frequently Asked Questions'): string {
  return `<section class="card"><h2 id="faq">${esc(heading)}</h2>${faqs
    .map(f => `<details class="faq" open><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`)
    .join('')}</section>`
}

export type EnNavActive = 'home' | 'ats' | 'master' | 'zety' | 'resume-io' | 'canva' | 'flowcv' | 'overleaf' | 'teal' | 'benchmark'

function enHeaderHtml(active: EnNavActive): string {
  const items: Array<{ key: EnNavActive; href: string; label: string }> = [
    { key: 'ats', href: '/en/ats-resume-templates', label: 'ATS Templates' },
    { key: 'master', href: '/en/master-cv', label: 'Master CV' },
    { key: 'zety', href: '/en/alternatives/zety', label: 'vs Zety' },
    { key: 'resume-io', href: '/en/alternatives/resume-io', label: 'vs Resume.io' },
    { key: 'canva', href: '/en/alternatives/canva', label: 'vs Canva' },
    { key: 'flowcv', href: '/en/alternatives/flowcv', label: 'vs FlowCV' },
  ]
  return `<header class="cv-top"><div class="cv-top-in"><a class="cv-brand" href="/">${SSR_BRAND_MARK_HTML}<span>${esc(BRAND.name)}</span></a><nav class="cv-nav" aria-label="Main Navigation">${items
    .map(i => `<a href="${i.href}"${active === i.key ? ' class="on" aria-current="page"' : ''}>${esc(i.label)}</a>`)
    .join('')}<a href="/templates">Templates</a><a href="/docs">Guide</a></nav><span class="cv-sp"></span><a class="cv-cta" href="/templates">Start Free</a></div></header>`
}

function enFooterHtml(origin: string): string {
  return `<footer class="foot"><div class="wrap"><div class="cols">
    <div><h3>Workspace</h3><a href="/">NoteCV Home</a><a href="/templates">Templates</a><a href="/master">Master CV Archive</a><a href="/resumes">My Resumes</a><a href="/progress">Application Tracker</a></div>
    <div><h3>English Guides &amp; Benchmarks</h3><a href="/en/ats-resume-templates">Free ATS Resume Templates</a><a href="/en/ats-benchmark-2026">2026 ATS Benchmark Study</a><a href="/en/master-cv">Master CV &amp; Role Branching</a><a href="/tools/ats-resume-checker">Free ATS &amp; Career Tools</a><a href="/en/alternatives/overleaf-jakes-resume">vs Overleaf / Jake’s Resume</a><a href="/en/alternatives/teal">Free Teal Alternative</a><a href="/en/alternatives/zety">Free Zety Alternative</a><a href="/en/alternatives/resume-io">Free Resume.io Alternative</a><a href="/en/alternatives/canva">ATS-Safe Canva Alternative</a><a href="/en/alternatives/flowcv">Free FlowCV Alternative</a></div>
    <div><h3>Global Guides</h3><a href="/ja/rirekisho">日本語 履歴書・職務経歴書</a><a href="/ja/shokumu-keirekisho">日本語 職務経歴書ガイド</a><a href="/ko/resume-templates">한국어 이력서 템플릿</a><a href="/ko/career-description">한국어 경력기술서 작성법</a><a href="/de/lebenslauf-vorlagen">Deutsch Lebenslauf (A4)</a><a href="/fr/modele-cv-gratuit">Français Modèle CV Gratuit</a><a href="/fr/cv-alternance">Français CV Alternance</a><a href="/jianli">中文职业简历指南</a></div>
    <div><h3>Resources &amp; Legal</h3><a href="/docs">User Guide</a><a href="/docs/mcp-setup">Developer MCP Setup</a><a href="/llms.txt">llms.txt</a><a href="/en/privacy">Privacy Policy</a><a href="/en/terms">Terms of Service</a></div>
  </div><p class="copy">© ${new Date().getFullYear()} ${esc(BRAND.name)} · ${esc(brandHostOf(origin))}</p></div></footer>`
}

export function renderEnSeoPage(o: {
  origin: string
  path: string
  active: EnNavActive
  title: string
  desc: string
  crumbs: Crumb[]
  faqs: ReadonlyArray<EnFaq>
  body: string
  zhAlternatePath?: string
  hreflangGroup?: 'landing' | 'templates-hub'
}): Response {
  const canonical = `${o.origin}${o.path}`
  const ogImg = brandOgImageUrl(o.origin, 'en')
  const group = o.hreflangGroup ?? (o.path === '/en/ats-resume-templates' ? 'templates-hub' : undefined)
  const hreflangHtml = group
    ? renderHreflangLinks(o.origin, group)
    : o.zhAlternatePath
      ? [
          `<link rel="alternate" hreflang="en" href="${esc(canonical)}" />`,
          `<link rel="alternate" hreflang="zh-CN" href="${esc(`${o.origin}${o.zhAlternatePath}`)}" />`,
          `<link rel="alternate" hreflang="x-default" href="${esc(`${o.origin}${o.zhAlternatePath}`)}" />`,
        ].join('\n')
      : [
          `<link rel="alternate" hreflang="en" href="${esc(canonical)}" />`,
          `<link rel="alternate" hreflang="x-default" href="${esc(canonical)}" />`,
        ].join('\n')

  const graph = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${o.origin}/#organization`,
        name: BRAND.name,
        alternateName: BRAND.nameZh,
        url: `${o.origin}/`,
        logo: {
          '@type': 'ImageObject',
          url: `${o.origin}/apple-touch-icon.png`,
          width: 180,
          height: 180,
        },
      },
      {
        '@type': 'WebSite',
        '@id': `${o.origin}/#website`,
        name: BRAND.name,
        url: `${o.origin}/`,
        publisher: { '@id': `${o.origin}/#organization` },
      },
      {
        '@type': 'WebApplication',
        '@id': `${canonical}#app`,
        name: o.title,
        url: canonical,
        applicationCategory: 'BusinessApplication',
        operatingSystem: 'Web',
        isAccessibleForFree: true,
        inLanguage: ['en', 'zh-CN', 'ja', 'ko', 'de', 'fr'],
        image: ogImg,
        description: o.desc,
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'USD',
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: o.crumbs.map((c, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name: c.name,
          item: `${o.origin}${c.url}`,
        })),
      },
      {
        '@type': 'FAQPage',
        '@id': `${canonical}#faq`,
        mainEntity: o.faqs.map(f => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: { '@type': 'Answer', text: f.a },
        })),
      },
    ],
  }

  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="${BRAND.primaryHex}">
<title>${esc(o.title)}</title>
<meta name="description" content="${esc(o.desc)}">
<link rel="canonical" href="${esc(canonical)}">
${hreflangHtml}
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(BRAND.name)}">
<meta property="og:locale" content="en_US">
<meta property="og:title" content="${esc(o.title)}">
<meta property="og:description" content="${esc(o.desc)}">
<meta property="og:url" content="${esc(canonical)}">
<meta property="og:image" content="${esc(ogImg)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(o.title)}">
<meta name="twitter:description" content="${esc(o.desc)}">
<meta name="twitter:image" content="${esc(ogImg)}">
<link rel="icon" type="image/svg+xml" href="/favicon.svg?v=2">
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png?v=2">
<link rel="manifest" href="/manifest.webmanifest">
<style>${EN_SEO_CSS}</style>
${ldScript(graph)}
</head><body>
${enHeaderHtml(o.active)}
<main class="wrap">
  <nav class="crumbs" aria-label="Breadcrumb"><ol>${o.crumbs
    .map((c, i) => (i === o.crumbs.length - 1 ? `<li aria-current="page">${esc(c.name)}</li>` : `<li><a href="${c.url}">${esc(c.name)}</a></li>`))
    .join('')}</ol></nav>
  ${o.body}
  ${enFaqHtml(o.faqs)}
</main>
${enFooterHtml(o.origin)}
</body></html>`

  return new Response(html, {
    status: 200,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'public, max-age=600, s-maxage=3600',
      'content-security-policy': CSP_HEADER,
      'x-content-type-options': 'nosniff',
      'referrer-policy': 'strict-origin-when-cross-origin',
    },
  })
}
