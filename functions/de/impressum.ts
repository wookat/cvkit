// Deutsches Impressum gemäß § 5 DDG (Digitale-Dienste-Gesetz)
import { BRAND, brandHostOf, brandOgImageUrl } from '../../shared/brand'
import { DESIGN_TOKENS } from '../../shared/designTokens'
import { CSP_HEADER, esc, ldScript, SSR_BRAND_MARK_HTML, SSR_NAV_CSS } from '../_seo/render'

const EFFECTIVE_DATE = '2026-12-28'
const CONTACT_SUPPORT = 'support@notecv.com'
const CONTACT_PRIVACY = 'privacy@notecv.com'

const C = DESIGN_TOKENS.colors
const R = DESIGN_TOKENS.radii

const LEGAL_CSS = `*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}body{margin:0;background:${C.surfaceCard};color:${C.inkPrimary};font:14px/1.75 ${DESIGN_TOKENS.fonts.sans}}
a{color:${C.primary}}
.wrap{max-width:860px;margin:0 auto;padding:0 20px}
${SSR_NAV_CSS}
.crumbs{font-size:12px;color:${C.inkMuted};margin:18px 0 8px}.crumbs ol{list-style:none;padding:0;margin:0;display:flex;flex-wrap:wrap;gap:6px}.crumbs li+li:before{content:"›";margin-right:6px;color:${C.borderStrong}}.crumbs a{color:${C.inkMuted};text-decoration:none}.crumbs a:hover{color:${C.inkPrimary}}
.hero{padding:12px 0 18px;border-bottom:1px solid ${C.borderDefault};margin-bottom:22px}
.hero h1{font-size:26px;line-height:1.3;margin:0 0 8px;letter-spacing:0}
.hero .lead{font-size:14.5px;color:${C.inkSecondary};margin:0 0 10px}
.hero .meta{font-size:12px;color:${C.inkMuted};display:flex;gap:14px;flex-wrap:wrap}
.pill{display:inline-flex;align-items:center;padding:2px 10px;border-radius:${R.full};background:${C.accentSoft};color:${C.accentFg};font-size:11.5px;font-weight:600}
.card{background:${C.surfaceCard};border:1px solid ${C.borderDefault};border-radius:${R.xl};padding:20px 24px;margin:0 0 16px}
.card h2{font-size:17px;line-height:1.35;margin:0 0 10px;letter-spacing:0}
.card p{margin:8px 0;color:${C.inkSecondary}}
.card ul{padding-left:20px;margin:8px 0;color:${C.inkSecondary}}
.card li{margin:5px 0}
.card strong{color:${C.inkPrimary}}
.tbl{width:100%;border-collapse:collapse;font-size:13px;margin:10px 0}
.tbl th,.tbl td{padding:9px 11px;border:1px solid ${C.borderDefault};text-align:left;vertical-align:top}
.tbl th{width:220px;background:${C.surfaceSubtle};color:${C.inkPrimary};font-weight:600}
.foot{margin-top:42px;border-top:1px solid ${C.borderDefault};padding:22px 0 28px;font-size:12px;color:${C.inkMuted}}
.foot-in{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px}
.foot a{color:${C.inkMuted};text-decoration:none;margin-right:14px}.foot a:hover{color:${C.inkPrimary}}
@media(max-width:720px){.hero h1{font-size:21px}.card{padding:16px}.tbl th{width:auto}}`

export const onRequestGet: PagesFunction = async context => {
  const origin = new URL(context.request.url).origin
  const host = brandHostOf(origin)
  const canonical = `${origin}/de/impressum`
  const ogImg = brandOgImageUrl(origin, 'de')
  const title = `Impressum — Angaben gemäß § 5 DDG | ${BRAND.name}`
  const desc = `Gesetzliche Anbieterkennzeichnung (Impressum gemäß § 5 DDG), Kontakt, Redaktions- und Haftungshinweise für ${BRAND.name} (${host}).`

  const crumbs = [
    { name: `${BRAND.name} Deutsch`, url: '/de' },
    { name: 'Impressum', url: '/de/impressum' },
  ]

  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${origin}/#organization`,
        name: BRAND.name,
        alternateName: BRAND.nameZh,
        url: `${origin}/`,
        email: CONTACT_SUPPORT,
        logo: `${origin}/apple-touch-icon.png`,
      },
      {
        '@type': 'WebPage',
        '@id': `${canonical}#webpage`,
        url: canonical,
        name: title,
        description: desc,
        inLanguage: 'de',
        dateModified: EFFECTIVE_DATE,
        isPartOf: { '@id': `${origin}/#website` },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: crumbs.map((c, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name: c.name,
          item: `${origin}${c.url}`,
        })),
      },
    ],
  }

  const html = `<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="${BRAND.primaryHex}">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${esc(canonical)}">
<link rel="alternate" hreflang="de" href="${esc(canonical)}">
<link rel="alternate" hreflang="fr" href="${esc(`${origin}/fr/mentions-legales`)}">
<link rel="alternate" hreflang="en" href="${esc(`${origin}/en/terms`)}">
<link rel="alternate" hreflang="x-default" href="${esc(`${origin}/en/terms`)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(BRAND.name)}">
<meta property="og:locale" content="de_DE">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(canonical)}">
<meta property="og:image" content="${esc(ogImg)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(desc)}">
<meta name="twitter:image" content="${esc(ogImg)}">
<link rel="icon" type="image/svg+xml" href="/favicon.svg?v=2">
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png?v=2">
<style>${LEGAL_CSS}</style>
${ldScript(ld)}
</head><body>
<header class="cv-top"><div class="cv-top-in"><a class="cv-brand" href="/de">${SSR_BRAND_MARK_HTML}<span>${esc(BRAND.name)}</span></a><nav class="cv-nav" aria-label="Rechtliche Navigation"><a href="/de/lebenslauf-vorlagen">Lebenslauf-Vorlagen</a><a href="/master">Master-CV</a><a href="/de/impressum" class="on" aria-current="page">Impressum</a><a href="/de/datenschutz">Datenschutz</a></nav><span class="cv-sp"></span><a class="cv-cta" href="/templates">Kostenlos starten</a></div></header>
<main class="wrap">
  <nav class="crumbs" aria-label="Breadcrumb"><ol>${crumbs
    .map((c, i) => (i === crumbs.length - 1 ? `<li aria-current="page">${esc(c.name)}</li>` : `<li><a href="${c.url}">${esc(c.name)}</a></li>`))
    .join('')}</ol></nav>
  <section class="hero">
    <h1>Impressum</h1>
    <p class="lead">Angaben gemäß § 5 Digitale-Dienste-Gesetz (DDG) sowie Hinweise zu Kontakt, redaktioneller Verantwortung, Urheberrecht und Haftung für den Online-Dienst ${esc(BRAND.name)} (${esc(host)}).</p>
    <div class="meta">
      <span class="pill">§ 5 DDG · Transparenz</span>
      <span>Stand: ${EFFECTIVE_DATE}</span>
      <span>${esc(host)}</span>
    </div>
  </section>

  <section class="card">
    <h2>1. Diensteanbieter &amp; Kontakt</h2>
    <table class="tbl">
      <tbody>
        <tr><th>Angebot / Plattform</th><td><strong>${esc(BRAND.name)}</strong> — Kostenloser Online-Lebenslauf-Editor, Master-CV-Archiv &amp; ATS-Werkzeug</td></tr>
        <tr><th>Domain</th><td><a href="${esc(origin)}/">${esc(host)}</a></td></tr>
        <tr><th>Verantwortlicher Betreiber</th><td>NoteCV Product &amp; Engineering Team (Online-Softwareangebot ohne kostenpflichtige Abonnement-Falle)</td></tr>
        <tr><th>Allgemeiner Kontakt &amp; Support</th><td><a href="mailto:${CONTACT_SUPPORT}">${CONTACT_SUPPORT}</a></td></tr>
        <tr><th>Datenschutz &amp; DSGVO-Anfragen</th><td><a href="mailto:${CONTACT_PRIVACY}">${CONTACT_PRIVACY}</a></td></tr>
        <tr><th>Redaktionell verantwortlich (§ 18 Abs. 2 MStV)</th><td>NoteCV Editorial &amp; Career Standards Team, erreichbar unter <a href="mailto:${CONTACT_SUPPORT}">${CONTACT_SUPPORT}</a></td></tr>
      </tbody>
    </table>
    <p>Für rechtliche Rückfragen, ladungsfähige Auskunftsersuchen oder Behördenkontakte wenden Sie sich bitte direkt an <a href="mailto:${CONTACT_SUPPORT}">${CONTACT_SUPPORT}</a>; Anfragen werden in der Regel innerhalb von 2 Werktagen bearbeitet.</p>
  </section>

  <section class="card">
    <h2>2. Leistungs- &amp; Haftungshinweis</h2>
    <p><strong>${esc(BRAND.name)}</strong> stellt Lebenslauf-Vorlagen, lokale Browser-Editoren, ATS-Prüfungen und optionale KI-Formulierungshilfen als frei zugängliche Software-Werkzeuge bereit. Die Inhalte dienen der allgemeinen Bewerbungsunterstützung und stellen keine individuelle Rechts-, Arbeitsrechts- oder Karriereberatung dar.</p>
    <ul>
      <li><strong>Inhaltliche Verantwortung der Nutzenden</strong>: Sie bleiben allein verantwortlich für die sachliche Richtigkeit aller Angaben (Zeiträume, Abschlüsse, Kennzahlen) in Ihren exportierten Lebensläufen.</li>
      <li><strong>Externe Links</strong>: Trotz sorgfältiger Prüfung übernehmen wir keine Haftung für Inhalte externer verlinkter Seiten; hierfür sind ausschließlich deren jeweilige Betreiber verantwortlich.</li>
    </ul>
  </section>

  <section class="card">
    <h2>3. Urheberrecht &amp; Eigentum an Ihren Dokumenten</h2>
    <p>Alle von Ihnen auf ${esc(BRAND.name)} verfassten Lebensläufe, Master-CV-Bausteine, Varianten und hochgeladenen Medien verbleiben zu <strong>100 % in Ihrem Eigentum</strong>. Die von ${esc(BRAND.name)} bereitgestellten Gestaltungsvorlagen (CSS-Skins, Layout-Strukturen) dürfen für persönliche Bewerbungsunterlagen frei und ohne Wasserzeichen als PDF, Word (<code>.docx</code>), PNG und Markdown genutzt werden.</p>
  </section>

  <section class="card">
    <h2>4. Verbraucherstreitbeilegung (§ 36 VSBG)</h2>
    <p>Wir sind weder verpflichtet noch grundsätzlich bereit, an Streitbeilegungsverfahren vor einer Verbraucherschlichtungsstelle teilzunehmen, bemühen uns jedoch bei jedem Anliegen über <a href="mailto:${CONTACT_SUPPORT}">${CONTACT_SUPPORT}</a> um eine schnelle und kulante direkte Lösung.</p>
  </section>

  <section class="card">
    <h2>5. Weiterführende Hinweise</h2>
    <ul>
      <li><a href="/de/datenschutz">Datenschutzerklärung (DSGVO)</a> — Informationen zu Local-First-Speicherung, Cloudflare-Infrastruktur und Ihren Betroffenenrechten</li>
      <li><a href="/en/terms">Nutzungsbedingungen (Terms of Service)</a> — Transparente Bedingungen der kostenlosen Open-Beta</li>
      <li><a href="/de/lebenslauf-vorlagen">Kostenlose DIN-A4-Lebenslauf-Vorlagen</a> — Alle deutschen Vorlagen direkt im Browser starten</li>
      <li><a href="/de">${esc(BRAND.name)} Startseite (Deutsch)</a></li>
    </ul>
  </section>
</main>
<footer class="foot"><div class="wrap foot-in">
  <div>
    <a href="/de">${esc(BRAND.name)} Deutsch</a>
    <a href="/de/impressum">Impressum</a>
    <a href="/de/datenschutz">Datenschutz</a>
    <a href="/de/lebenslauf-vorlagen">Lebenslauf-Vorlagen</a>
    <a href="/en/terms">Terms (EN)</a>
  </div>
  <span>© ${new Date().getFullYear()} ${esc(BRAND.name)} · ${esc(host)}</span>
</div></footer>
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
