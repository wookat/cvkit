// Politique de confidentialité française conforme au RGPD (Règlement UE 2016/679)
import { BRAND, brandHostOf, brandOgImageUrl } from '../../shared/brand'
import { DESIGN_TOKENS } from '../../shared/designTokens'
import { CSP_HEADER, esc, ldScript, SSR_BRAND_MARK_HTML, SSR_NAV_CSS } from '../_seo/render'

const EFFECTIVE_DATE = '2026-12-28'
const CONTACT_PRIVACY = 'privacy@notecv.com'
const CONTACT_SUPPORT = 'support@notecv.com'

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
.tbl th{background:${C.surfaceSubtle};color:${C.inkPrimary};font-weight:600}
.foot{margin-top:42px;border-top:1px solid ${C.borderDefault};padding:22px 0 28px;font-size:12px;color:${C.inkMuted}}
.foot-in{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px}
.foot a{color:${C.inkMuted};text-decoration:none;margin-right:14px}.foot a:hover{color:${C.inkPrimary}}
@media(max-width:720px){.hero h1{font-size:21px}.card{padding:16px}}`

export const onRequestGet: PagesFunction = async context => {
  const origin = new URL(context.request.url).origin
  const host = brandHostOf(origin)
  const canonical = `${origin}/fr/confidentialite`
  const ogImg = brandOgImageUrl(origin, 'fr')
  const title = `Politique de confidentialité (RGPD) — Stockage Local-First | ${BRAND.name}`
  const desc = `Comment ${BRAND.name} (${host}) protège vos données personnelles selon le RGPD : stockage local dans votre navigateur sans inscription, zéro traceur publicitaire, synchronisation cloud facultative et droits complets.`

  const crumbs = [
    { name: `${BRAND.name} Français`, url: '/fr' },
    { name: 'Confidentialité (RGPD)', url: '/fr/confidentialite' },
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
        email: CONTACT_PRIVACY,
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
<link rel="alternate" hreflang="de" href="${esc(`${origin}/de/datenschutz`)}">
<link rel="alternate" hreflang="en" href="${esc(`${origin}/en/privacy`)}">
<link rel="alternate" hreflang="zh-CN" href="${esc(`${origin}/privacy`)}">
<link rel="alternate" hreflang="x-default" href="${esc(`${origin}/en/privacy`)}">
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
<header class="cv-top"><div class="cv-top-in"><a class="cv-brand" href="/fr">${SSR_BRAND_MARK_HTML}<span>${esc(BRAND.name)}</span></a><nav class="cv-nav" aria-label="Navigation confidentialité"><a href="/fr/modele-cv-gratuit">Modèles CV</a><a href="/master">Master CV</a><a href="/fr/mentions-legales">Mentions légales</a><a href="/fr/confidentialite" class="on" aria-current="page">Confidentialité</a></nav><span class="cv-sp"></span><a class="cv-cta" href="/templates">Créer gratuit</a></div></header>
<main class="wrap">
  <nav class="crumbs" aria-label="Fil d'Ariane"><ol>${crumbs
    .map((c, i) => (i === crumbs.length - 1 ? `<li aria-current="page">${esc(c.name)}</li>` : `<li><a href="${c.url}">${esc(c.name)}</a></li>`))
    .join('')}</ol></nav>
  <section class="hero">
    <h1>Politique de confidentialité (RGPD)</h1>
    <p class="lead">Votre parcours professionnel est strictement personnel. ${esc(BRAND.name)} repose sur une architecture <strong>Local-First (respectueuse du RGPD dès la conception)</strong> : rédigez et exportez vos CV dans votre navigateur sans créer de compte, sans traceurs publicitaires ni paywall caché, et sans jamais entraîner de modèles d’IA sur vos candidatures.</p>
    <div class="meta">
      <span class="pill">RGPD · Local-First · Zéro cookie publicitaire</span>
      <span>Mise à jour : ${EFFECTIVE_DATE}</span>
      <span>${esc(host)}</span>
    </div>
  </section>

  <section class="card">
    <h2>1. Où vivent vos données et comment elles sont protégées</h2>
    <table class="tbl">
      <thead><tr><th>Catégorie de données</th><th>Stockage</th><th>Garanties &amp; base légale (RGPD)</th></tr></thead>
      <tbody>
        <tr><td><strong>Brouillons sans compte (Invité)</strong></td><td>Exclusivement en local dans votre navigateur (<code>localStorage</code>)</td><td>Aucun envoi automatique en base serveur ; maîtrise totale sur votre appareil (art. 6.1.b RGPD lors d’un export demandé).</td></tr>
        <tr><td><strong>Champs sensibles du Master CV</strong></td><td>Local dans le navigateur ou espace cloud privé</td><td>Numéros d’identité, adresse postale complète et contacts d’urgence sont masqués automatiquement lors de la dérivation d’un CV ou d’un appel IA.</td></tr>
        <tr><td><strong>Synchronisation cloud facultative</strong></td><td>Infrastructure Cloudflare D1 &amp; R2 (chiffrement HTTPS/TLS)</td><td>Uniquement si vous choisissez de créer un compte (art. 6.1.a / 6.1.b RGPD). Les jetons MCP personnels (<code>cvk_*</code>) sont conservés uniquement sous forme de condensat irréversible SHA-256.</td></tr>
        <tr><td><strong>Assistant IA &amp; clé personnelle (BYOK)</strong></td><td>Traitement transitoire à la demande</td><td>Vos CV ne sont jamais utilisés pour entraîner des modèles d’IA. En mode BYOK, votre clé API reste strictement dans votre navigateur.</td></tr>
      </tbody>
    </table>
  </section>

  <section class="card">
    <h2>2. Zéro publicité, zéro courtier en données, zéro paywall caché</h2>
    <ul>
      <li><strong>Aucun traceur publicitaire</strong> : ${esc(BRAND.name)} n’intègre ni régies publicitaires, ni cookies de ciblage tiers, ni revente de profils aux cabinets de recrutement.</li>
      <li><strong>Téléchargement libre sans compte</strong> : l’export en PDF vectoriel sélectionnable, PNG, Word modifiable (<code>.docx</code>) et Markdown ne requiert ni inscription ni carte bancaire.</li>
      <li><strong>Sécurité &amp; prévention des abus</strong> : des compteurs d’IP hachés assurent la limitation de débit sur les points d’accès gratuits (intérêt légitime, art. 6.1.f RGPD).</li>
    </ul>
  </section>

  <section class="card">
    <h2>3. Partage public &amp; communauté</h2>
    <p>Par défaut, tous vos CV et votre Master CV sont strictement privés. Un lien public <code>/r/:id</code> n’est accessible que si vous activez explicitement le partage, révocable en un clic à tout moment. Pensez à masquer vos coordonnées personnelles avant toute publication communautaire.</p>
  </section>

  <section class="card">
    <h2>4. Vos droits au titre du RGPD et de la loi Informatique et Libertés</h2>
    <ul>
      <li><strong>Droit d’accès et de portabilité (art. 15 et 20)</strong> : exportez l’intégralité de vos CV et de votre Master CV à tout moment en formats ouverts (Markdown <code>.md</code>, Word <code>.docx</code>, PDF, JSON) sans verrouillage.</li>
      <li><strong>Droit de rectification et d’effacement (art. 16 et 17)</strong> : supprimez individuellement vos CV, blocs Master CV, images ou le stockage local directement dans l’application, ou demandez la suppression intégrale de votre compte cloud via <a href="mailto:${CONTACT_PRIVACY}">${CONTACT_PRIVACY}</a>.</li>
      <li><strong>Limitation, opposition et retrait du consentement (art. 7.3, 18 et 21)</strong> : désactivez un partage public ou révoquez un jeton MCP instantanément depuis vos paramètres.</li>
      <li><strong>Réclamation</strong> : vous pouvez saisir la CNIL (<a href="https://www.cnil.fr" rel="noopener noreferrer">cnil.fr</a>) ou toute autorité de contrôle européenne compétente.</li>
    </ul>
  </section>

  <section class="card">
    <h2>5. Contact protection des données</h2>
    <p>Pour exercer vos droits RGPD ou poser une question sécurité/confidentialité, écrivez à <a href="mailto:${CONTACT_PRIVACY}">${CONTACT_PRIVACY}</a> (support général : <a href="mailto:${CONTACT_SUPPORT}">${CONTACT_SUPPORT}</a>). Consultez également nos <a href="/fr/mentions-legales">mentions légales (LCEN)</a>.</p>
  </section>
</main>
<footer class="foot"><div class="wrap foot-in">
  <div>
    <a href="/fr">${esc(BRAND.name)} Français</a>
    <a href="/fr/mentions-legales">Mentions légales</a>
    <a href="/fr/confidentialite">Confidentialité (RGPD)</a>
    <a href="/fr/modele-cv-gratuit">Modèles CV</a>
    <a href="/en/privacy">Privacy (EN)</a>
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
