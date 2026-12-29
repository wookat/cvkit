// Mentions légales françaises conformes à la loi LCEN (Loi n° 2004-575 pour la confiance dans l'économie numérique)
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
  const canonical = `${origin}/fr/mentions-legales`
  const ogImg = brandOgImageUrl(origin, 'fr')
  const title = `Mentions légales (LCEN) — Éditeur, Hébergement & Droits | ${BRAND.name}`
  const desc = `Mentions légales conformes à la loi LCEN pour ${BRAND.name} (${host}) : éditeur du service, hébergement Cloudflare, propriété intellectuelle et contact.`

  const crumbs = [
    { name: `${BRAND.name} Français`, url: '/fr' },
    { name: 'Mentions légales', url: '/fr/mentions-legales' },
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
        inLanguage: 'fr',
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

  const html = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="${BRAND.primaryHex}">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${esc(canonical)}">
<link rel="alternate" hreflang="fr" href="${esc(canonical)}">
<link rel="alternate" hreflang="de" href="${esc(`${origin}/de/impressum`)}">
<link rel="alternate" hreflang="en" href="${esc(`${origin}/en/terms`)}">
<link rel="alternate" hreflang="x-default" href="${esc(`${origin}/en/terms`)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(BRAND.name)}">
<meta property="og:locale" content="fr_FR">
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
<header class="cv-top"><div class="cv-top-in"><a class="cv-brand" href="/fr">${SSR_BRAND_MARK_HTML}<span>${esc(BRAND.name)}</span></a><nav class="cv-nav" aria-label="Navigation légale"><a href="/fr/modele-cv-gratuit">Modèles CV</a><a href="/master">Master CV</a><a href="/fr/mentions-legales" class="on" aria-current="page">Mentions légales</a><a href="/fr/confidentialite">Confidentialité</a></nav><span class="cv-sp"></span><a class="cv-cta" href="/templates">Créer gratuit</a></div></header>
<main class="wrap">
  <nav class="crumbs" aria-label="Fil d'Ariane"><ol>${crumbs
    .map((c, i) => (i === crumbs.length - 1 ? `<li aria-current="page">${esc(c.name)}</li>` : `<li><a href="${c.url}">${esc(c.name)}</a></li>`))
    .join('')}</ol></nav>
  <section class="hero">
    <h1>Mentions légales</h1>
    <p class="lead">Conformément aux dispositions de la loi n° 2004-575 du 21 juin 2004 pour la confiance dans l’économie numérique (LCEN), voici les informations relatives à l’éditeur, à l’hébergement et aux droits liés au service ${esc(BRAND.name)} (${esc(host)}).</p>
    <div class="meta">
      <span class="pill">Loi LCEN · Transparence</span>
      <span>Mise à jour : ${EFFECTIVE_DATE}</span>
      <span>${esc(host)}</span>
    </div>
  </section>

  <section class="card">
    <h2>1. Éditeur du site et contact</h2>
    <table class="tbl">
      <tbody>
        <tr><th>Service en ligne</th><td><strong>${esc(BRAND.name)}</strong> — Créateur de CV gratuit sans inscription, Master CV &amp; audit ATS</td></tr>
        <tr><th>Adresse web</th><td><a href="${esc(origin)}/">${esc(host)}</a></td></tr>
        <tr><th>Éditeur &amp; direction de publication</th><td>NoteCV Product &amp; Editorial Team</td></tr>
        <tr><th>Contact général &amp; support</th><td><a href="mailto:${CONTACT_SUPPORT}">${CONTACT_SUPPORT}</a></td></tr>
        <tr><th>Contact données personnelles (RGPD)</th><td><a href="mailto:${CONTACT_PRIVACY}">${CONTACT_PRIVACY}</a></td></tr>
      </tbody>
    </table>
  </section>

  <section class="card">
    <h2>2. Hébergement technique</h2>
    <p>Le site <strong>${esc(host)}</strong>, ses pages statiques, ses fonctions Edge et son stockage cloud facultatif (D1 / R2) sont hébergés sur l’infrastructure <strong>Cloudflare Pages / Cloudflare, Inc.</strong> (101 Townsend St, San Francisco, CA 94107, États-Unis · réseau mondial HTTPS/TLS).</p>
  </section>

  <section class="card">
    <h2>3. Propriété intellectuelle &amp; propriété de vos CV</h2>
    <ul>
      <li><strong>Vos contenus vous appartiennent à 100 %</strong> : vous conservez l’intégralité des droits sur chaque CV, Master CV, variante de parcours et visuel que vous rédigez ou importez sur ${esc(BRAND.name)}.</li>
      <li><strong>Modèles et interface</strong> : les modèles de mise en page, feuilles de style et outils logiciels ${esc(BRAND.name)} sont librement utilisables pour vos candidatures personnelles, avec export gratuit et sans filigrane en PDF, Word (<code>.docx</code>), PNG et Markdown.</li>
    </ul>
  </section>

  <section class="card">
    <h2>4. Responsabilité &amp; exactitude des candidatures</h2>
    <p>${esc(BRAND.name)} fournit des outils d’édition, d’analyse ATS et d’aide rédactionnelle par IA à titre d’assistance. L’utilisateur demeure seul responsable de la véracité et de l’exactitude des informations figurant sur ses documents avant envoi aux recruteurs ou établissements.</p>
  </section>

  <section class="card">
    <h2>5. Liens utiles &amp; protection des données</h2>
    <ul>
      <li><a href="/fr/confidentialite">Politique de confidentialité (RGPD)</a> — Stockage Local-First dans le navigateur, absence de traceurs publicitaires et droits CNIL/RGPD</li>
      <li><a href="/en/terms">Conditions générales d’utilisation (Terms of Service)</a></li>
      <li><a href="/fr/modele-cv-gratuit">Modèles de CV gratuits compatibles ATS (format A4)</a></li>
      <li><a href="/fr">Accueil ${esc(BRAND.name)} Français</a></li>
    </ul>
  </section>
</main>
<footer class="foot"><div class="wrap foot-in">
  <div>
    <a href="/fr">${esc(BRAND.name)} Français</a>
    <a href="/fr/mentions-legales">Mentions légales</a>
    <a href="/fr/confidentialite">Confidentialité (RGPD)</a>
    <a href="/fr/modele-cv-gratuit">Modèles CV</a>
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
