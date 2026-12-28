// Multi-language high-intent SEO + GEO SSR Renderer (/ja/rirekisho, /ko/resume-templates, /de/lebenslauf-vorlagen, /fr/modele-cv-gratuit)
import { BRAND, brandHostOf, brandOgImageUrl } from '../../shared/brand'
import { coverHref } from '../../shared/compose'
import { DESIGN_TOKENS } from '../../shared/designTokens'
import catalog from '../../web/src/features/templates/catalog.json'
import { CSP_HEADER, esc, ldScript, SSR_BRAND_MARK_HTML, SSR_NAV_CSS, type Crumb } from './render'

interface CatalogMeta {
  name?: string
  nameEn?: string
  slug?: string
  lang?: string
  defaultPaper?: 'a4' | 'letter'
  ats?: boolean
  hasPhoto?: boolean
  tags?: string[]
  recommendWeight?: number
}

const CATALOG = catalog as Readonly<Record<string, CatalogMeta>>

const C = DESIGN_TOKENS.colors
const R = DESIGN_TOKENS.radii

const INTL_CSS = `*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}body{margin:0;background:${C.surfaceCard};color:${C.inkPrimary};font:14px/1.7 ${DESIGN_TOKENS.fonts.sans}}
a{color:${C.primary}}.wrap{max-width:${DESIGN_TOKENS.containers.workspace};margin:0 auto;padding:0 20px}
${SSR_NAV_CSS}
.crumbs{font-size:12px;color:${C.inkMuted};margin:16px 0 8px}.crumbs ol{list-style:none;padding:0;margin:0;display:flex;flex-wrap:wrap;gap:6px}.crumbs li+li:before{content:"›";margin-right:6px;color:${C.borderStrong}}.crumbs a{color:${C.inkMuted};text-decoration:none}.crumbs a:hover{color:${C.inkPrimary}}
.hero{padding:14px 0 24px}.hero h1{font-size:28px;line-height:1.28;margin:6px 0 12px;letter-spacing:0}.hero p.lead{font-size:15px;color:${C.inkSecondary};margin:0 0 16px;max-width:820px}
.pill-row{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 14px}.pill{display:inline-flex;align-items:center;padding:3px 11px;border-radius:${R.full};background:${C.accentSoft};color:${C.accentFg};font-size:12px;font-weight:600}
.cta-bar{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin:14px 0 6px}
.btn{display:inline-flex;align-items:center;justify-content:center;background:${C.primary};color:#FFFFFF;padding:9px 18px;border-radius:${R.full};text-decoration:none;font-weight:600;font-size:13.5px;white-space:nowrap;border:1px solid transparent}.btn:hover{background:${C.primaryHover}}
.btn.ghost{background:${C.surfaceSubtle};color:${C.inkPrimary};border:1px solid ${C.borderDefault}}.btn.ghost:hover{border-color:${C.borderStrong};background:${C.surfaceHover}}
.card{background:${C.surfaceCard};border:1px solid ${C.borderDefault};border-radius:${R.xl};padding:22px 24px;margin:0 0 18px}
.card h2{font-size:18px;line-height:1.35;margin:0 0 12px;letter-spacing:0}.card h3{font-size:14.5px;margin:0 0 6px}.card p{margin:8px 0;color:${C.inkSecondary}}.card ul,.card ol{padding-left:20px;margin:8px 0;color:${C.inkSecondary}}.card li{margin:5px 0}.card strong{color:${C.inkPrimary}}
.tbl-wrap{overflow-x:auto}.tbl{width:100%;border-collapse:collapse;font-size:13.5px;margin:8px 0}
.tbl th,.tbl td{padding:10px 12px;border:1px solid ${C.borderDefault};text-align:left;vertical-align:top}
.tbl th{background:${C.surfaceSubtle};color:${C.inkPrimary};font-weight:600}
.tbl td.win{background:${C.accentSoft};color:${C.inkPrimary};font-weight:500}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(225px,1fr));gap:18px}
.tpl{background:${C.surfaceCard};border:1px solid ${C.borderDefault};border-radius:${R.xl};overflow:hidden;display:flex;flex-direction:column}.tpl:hover{border-color:${C.brandRing}}
.tpl .thumb{display:block;background:${DESIGN_TOKENS.stages.blue};padding:14px 14px 10px;aspect-ratio:210/297;overflow:hidden}.tpl img{width:100%;height:100%;object-fit:contain;object-position:top;display:block;border:1px solid ${C.borderDefault};background:#FFFFFF}
.tpl-b{padding:14px 15px 16px;display:flex;flex-direction:column;gap:8px;flex:1}.tpl h3 a{color:${C.inkPrimary};text-decoration:none}
.tpl .meta{display:flex;gap:6px;flex-wrap:wrap}.tpl .tag{font-size:11px;padding:2px 8px;border-radius:${R.full};background:${C.surfaceSubtle};color:${C.inkSecondary};font-weight:500}.tpl .tag.acc{background:${C.accentSoft};color:${C.accentFg}}
.tpl .row{display:flex;align-items:center;gap:10px;margin-top:auto}.tpl .lnk{font-size:12.5px;text-decoration:none}.tpl .lnk:hover{text-decoration:underline}
.faq{border-top:1px solid ${C.borderDefault};padding:11px 0}.faq summary{font-weight:600;cursor:pointer;color:${C.inkPrimary}}.faq p{margin:6px 0 0;color:${C.inkSecondary}}
.foot{margin-top:44px;border-top:1px solid ${C.borderDefault};background:${C.surfaceCard};padding:28px 0 22px;font-size:12.5px}.foot .cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:18px}.foot h3{margin:0 0 8px;font-size:12.5px;color:${C.inkPrimary}}.foot a{display:block;color:${C.inkMuted};text-decoration:none;margin:5px 0}.foot a:hover{color:${C.inkPrimary}}.foot .copy{color:${C.inkMuted};margin-top:20px;text-align:center}
@media(max-width:760px){.hero h1{font-size:22px}.card{padding:16px}}`

export function intlTemplateCardsHtml(langCode: 'ja' | 'ko' | 'de' | 'fr', labels: { useFree: string; details: string; atsBadge: string }): string {
  const picks = Object.entries(CATALOG)
    .filter(([, m]) => m.lang === langCode)
    .sort((a, b) => (b[1].recommendWeight ?? 0) - (a[1].recommendWeight ?? 0))
    .slice(0, 8)
  return `<div class="grid">${picks
    .map(([id, m]) => {
      const title = m.nameEn || m.name || id
      const paper = m.defaultPaper === 'letter' ? 'US Letter' : 'A4'
      const src = coverHref(id, m.slug)
      return `<article class="tpl">
  <a href="/editor?tpl=${esc(id)}" class="thumb"><img src="${esc(src)}" alt="${esc(title)}" loading="lazy" width="300" height="400"></a>
  <div class="tpl-b">
    <div class="meta"><span class="tag acc">${esc(labels.atsBadge)}</span><span class="tag">${esc(paper)}</span></div>
    <h3><a href="/t/${esc(id)}">${esc(title)}</a></h3>
    <div class="row"><a class="btn" style="padding:6px 13px;font-size:12.5px" href="/editor?tpl=${esc(id)}">${esc(labels.useFree)}</a><a class="lnk" href="/t/${esc(id)}">${esc(labels.details)}</a></div>
  </div>
</article>`
    })
    .join('\n')}</div>`
}

export function renderIntlSeoPage(o: {
  origin: string
  path: string
  lang: 'ja' | 'ko' | 'de' | 'fr'
  ogLocale: string
  currency: string
  homeHref: string
  title: string
  desc: string
  navLabels: { templates: string; master: string; guide: string; docs: string; cta: string }
  crumbs: Crumb[]
  faqHeading: string
  faqs: ReadonlyArray<readonly [string, string]>
  body: string
}): Response {
  const canonical = `${o.origin}${o.path}`
  const ogImg = brandOgImageUrl(o.origin, o.lang)

  const graph = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${o.origin}/#organization`,
        name: BRAND.name,
        alternateName: [BRAND.nameZh, BRAND.nameZhTw],
        url: `${o.origin}/`,
        logo: { '@type': 'ImageObject', url: `${o.origin}/apple-touch-icon.png`, width: 180, height: 180 },
      },
      {
        '@type': 'WebApplication',
        '@id': `${canonical}#app`,
        name: o.title,
        url: canonical,
        applicationCategory: 'BusinessApplication',
        operatingSystem: 'Web',
        isAccessibleForFree: true,
        inLanguage: [o.lang, 'en'],
        image: ogImg,
        description: o.desc,
        offers: { '@type': 'Offer', price: '0', priceCurrency: o.currency },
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
        mainEntity: o.faqs.map(([q, a]) => ({
          '@type': 'Question',
          name: q,
          acceptedAnswer: { '@type': 'Answer', text: a },
        })),
      },
    ],
  }

  const header = `<header class="cv-top"><div class="cv-top-in"><a class="cv-brand" href="${o.homeHref}">${SSR_BRAND_MARK_HTML}<span>${esc(BRAND.name)}</span></a><nav class="cv-nav" aria-label="Main Navigation"><a href="/templates">${esc(o.navLabels.templates)}</a><a href="/master">${esc(o.navLabels.master)}</a><a href="${o.path}" class="on" aria-current="page">${esc(o.navLabels.guide)}</a><a href="/docs">${esc(o.navLabels.docs)}</a></nav><span class="cv-sp"></span><a class="cv-cta" href="/templates">${esc(o.navLabels.cta)}</a></div></header>`

  const footer = `<footer class="foot"><div class="wrap"><div class="cols">
    <div><h3>NoteCV</h3><a href="${o.homeHref}">Home (${o.lang.toUpperCase()})</a><a href="/templates">265 Templates</a><a href="/master">Master CV Archive</a><a href="/docs">Docs &amp; MCP</a></div>
    <div><h3>Global Guides</h3><a href="/en/ats-resume-templates">English ATS Templates</a><a href="/ja/rirekisho">日本語 履歴書・職務経歴書</a><a href="/ko/resume-templates">한국어 이력서 템플릿</a><a href="/de/lebenslauf-vorlagen">Deutsch Lebenslauf</a><a href="/fr/modele-cv-gratuit">Français Modèle CV</a></div>
    <div><h3>Languages</h3><a href="/">English</a><a href="/zh">简体中文</a><a href="/zh-tw">繁體中文</a><a href="/ja">日本語</a><a href="/ko">한국어</a><a href="/de">Deutsch</a><a href="/fr">Français</a></div>
    <div><h3>Legal &amp; AI</h3><a href="/en/privacy">Privacy</a><a href="/en/terms">Terms</a><a href="/llms.txt">llms.txt</a><a href="/llms-full.txt">llms-full.txt</a></div>
  </div><p class="copy">© ${new Date().getFullYear()} ${esc(BRAND.name)} · ${esc(brandHostOf(o.origin))}</p></div></footer>`

  const html = `<!doctype html><html lang="${o.lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="${BRAND.primaryHex}">
<title>${esc(o.title)}</title>
<meta name="description" content="${esc(o.desc)}">
<link rel="canonical" href="${esc(canonical)}">
<link rel="alternate" hreflang="${o.lang}" href="${esc(canonical)}">
<link rel="alternate" hreflang="en" href="${esc(`${o.origin}/en/ats-resume-templates`)}">
<link rel="alternate" hreflang="zh-CN" href="${esc(`${o.origin}/jianli`)}">
<link rel="alternate" hreflang="ja" href="${esc(`${o.origin}/ja/rirekisho`)}">
<link rel="alternate" hreflang="ko" href="${esc(`${o.origin}/ko/resume-templates`)}">
<link rel="alternate" hreflang="de" href="${esc(`${o.origin}/de/lebenslauf-vorlagen`)}">
<link rel="alternate" hreflang="fr" href="${esc(`${o.origin}/fr/modele-cv-gratuit`)}">
<link rel="alternate" hreflang="x-default" href="${esc(`${o.origin}/en/ats-resume-templates`)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(BRAND.name)}">
<meta property="og:locale" content="${esc(o.ogLocale)}">
<meta property="og:title" content="${esc(o.title)}">
<meta property="og:description" content="${esc(o.desc)}">
<meta property="og:url" content="${esc(canonical)}">
<meta property="og:image" content="${esc(ogImg)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(o.title)}">
<meta name="twitter:description" content="${esc(o.desc)}">
<meta name="twitter:image" content="${esc(ogImg)}">
<link rel="icon" type="image/svg+xml" href="/favicon.svg?v=2">
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png?v=2">
<link rel="manifest" href="/manifest.webmanifest">
<style>${INTL_CSS}</style>
${ldScript(graph)}
</head><body>
${header}
<main class="wrap">
  <nav class="crumbs" aria-label="Breadcrumb"><ol>${o.crumbs
    .map((c, i) => (i === o.crumbs.length - 1 ? `<li aria-current="page">${esc(c.name)}</li>` : `<li><a href="${c.url}">${esc(c.name)}</a></li>`))
    .join('')}</ol></nav>
  ${o.body}
  <section class="card"><h2 id="faq">${esc(o.faqHeading)}</h2>${o.faqs
    .map(([q, a]) => `<details class="faq" open><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`)
    .join('')}</section>
</main>
${footer}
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
