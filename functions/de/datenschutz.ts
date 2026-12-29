// Deutsche Datenschutzerklärung gemäß DSGVO (EU-Datenschutz-Grundverordnung)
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
  const canonical = `${origin}/de/datenschutz`
  const ogImg = brandOgImageUrl(origin, 'de')
  const title = `Datenschutzerklärung (DSGVO) — Local-First Lebenslauf-Datenschutz | ${BRAND.name}`
  const desc = `Wie ${BRAND.name} (${host}) Ihre Bewerbungsdaten gemäß DSGVO schützt: Local-First im Browser ohne Kontozwang, keine Werbe-Tracker, optionale Cloudflare-Cloud und volle Löschrechte.`

  const crumbs = [
    { name: `${BRAND.name} Deutsch`, url: '/de' },
    { name: 'Datenschutz (DSGVO)', url: '/de/datenschutz' },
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
<link rel="alternate" hreflang="fr" href="${esc(`${origin}/fr/confidentialite`)}">
<link rel="alternate" hreflang="en" href="${esc(`${origin}/en/privacy`)}">
<link rel="alternate" hreflang="zh-CN" href="${esc(`${origin}/privacy`)}">
<link rel="alternate" hreflang="x-default" href="${esc(`${origin}/en/privacy`)}">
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
<header class="cv-top"><div class="cv-top-in"><a class="cv-brand" href="/de">${SSR_BRAND_MARK_HTML}<span>${esc(BRAND.name)}</span></a><nav class="cv-nav" aria-label="Datenschutz Navigation"><a href="/de/lebenslauf-vorlagen">Lebenslauf-Vorlagen</a><a href="/master">Master-CV</a><a href="/de/impressum">Impressum</a><a href="/de/datenschutz" class="on" aria-current="page">Datenschutz</a></nav><span class="cv-sp"></span><a class="cv-cta" href="/templates">Kostenlos starten</a></div></header>
<main class="wrap">
  <nav class="crumbs" aria-label="Breadcrumb"><ol>${crumbs
    .map((c, i) => (i === crumbs.length - 1 ? `<li aria-current="page">${esc(c.name)}</li>` : `<li><a href="${c.url}">${esc(c.name)}</a></li>`))
    .join('')}</ol></nav>
  <section class="hero">
    <h1>Datenschutzerklärung (DSGVO)</h1>
    <p class="lead">Ihr Lebenslauf enthält besonders schützenswerte persönliche Daten. ${esc(BRAND.name)} folgt dem Prinzip <strong>Privacy by Design (Local-First)</strong>: Sie bearbeiten und exportieren Lebensläufe direkt in Ihrem Browser ohne Anmeldezwang, ohne Werbe-Tracker, ohne Paywall-Datensammlung und ohne KI-Modelltraining auf Ihren Bewerbungsunterlagen.</p>
    <div class="meta">
      <span class="pill">DSGVO · Local-First · Keine Werbe-Cookies</span>
      <span>Stand: ${EFFECTIVE_DATE}</span>
      <span>${esc(host)}</span>
    </div>
  </section>

  <section class="card">
    <h2>1. Datenverarbeitung im Überblick (Local-First vs. optionale Cloud)</h2>
    <table class="tbl">
      <thead><tr><th>Datenbereich</th><th>Speicherort</th><th>Schutz &amp; Rechtsgrundlage (DSGVO)</th></tr></thead>
      <tbody>
        <tr><td><strong>Gast-Entwürfe ohne Konto</strong></td><td>Ausschließlich lokal in Ihrem Browser (<code>localStorage</code>)</td><td>Kein automatischer Datenbank-Upload; volle lokale Kontrolle (Art. 6 Abs. 1 lit. b DSGVO bei aktivem Export).</td></tr>
        <tr><td><strong>Sensible Master-CV-Felder</strong></td><td>Lokal im Browser oder in Ihrem geschützten Konto</td><td>Ausweisnummern, vollständige Privatadresse und Notfallkontakte werden beim Ableiten von Bewerbungen und vor KI-Aufrufen automatisch ausgeblendet.</td></tr>
        <tr><td><strong>Optionale Cloud-Synchronisierung</strong></td><td>Cloudflare D1 &amp; R2 (TLS-verschlüsselte Übertragung)</td><td>Nur nach freiwilliger Anmeldung (Art. 6 Abs. 1 lit. a / b DSGVO); persönliche MCP-Tokens (<code>cvk_*</code>) werden serverseitig ausschließlich als Einweg-SHA-256-Hash gespeichert.</td></tr>
        <tr><td><strong>KI-Assistent &amp; BYOK</strong></td><td>Flüchtige Verarbeitung für Ihre konkrete Anfrage</td><td>Kein Training von Basis-KI-Modellen mit Ihren Lebensläufen. Bei BYOK (eigener API-Key) verbleibt der Schlüssel lokal in Ihrem Browser.</td></tr>
      </tbody>
    </table>
  </section>

  <section class="card">
    <h2>2. Keine Werbe-Tracker, kein Tracking-Paywall-Profiling</h2>
    <ul>
      <li><strong>Keine Drittanbieter-Werbecookies</strong>: ${esc(BRAND.name)} bindet keine Werbenetzwerke, Datenbroker oder seitenübergreifende Tracking-Cookies ein.</li>
      <li><strong>Kein Kontozwang für PDF/Word-Download</strong>: Sie müssen keine E-Mail-Adresse und keine Zahlungsdaten hinterlegen, um Ihren Lebenslauf als PDF, PNG, Word (<code>.docx</code>) oder Markdown herunterzuladen.</li>
      <li><strong>Missbrauchsschutz</strong>: Für öffentliche Gratis-Endpunkte (Gast-KI und Cloud-Export) werden lediglich gehashte IP-Zähler zur Ratenbegrenzung eingesetzt (berechtigtes Interesse gemäß Art. 6 Abs. 1 lit. f DSGVO).</li>
    </ul>
  </section>

  <section class="card">
    <h2>3. Optionale öffentliche Freigabe &amp; Community</h2>
    <p>Sämtliche Lebensläufe und Master-CV-Daten sind standardmäßig privat. Eine öffentliche Freigabe unter <code>/r/:id</code> erfolgt ausschließlich auf Ihre ausdrückliche Aktivierung hin und lässt sich jederzeit mit einem Klick wieder deaktivieren. Bitte entfernen oder anonymisieren Sie persönliche Kontaktdaten, bevor Sie Entwürfe öffentlich zur Rückmeldung teilen.</p>
  </section>

  <section class="card">
    <h2>4. Ihre Betroffenenrechte nach DSGVO (Art. 15–21)</h2>
    <ul>
      <li><strong>Auskunft &amp; Datenübertragbarkeit (Art. 15, 20 DSGVO)</strong>: Exportieren Sie alle Lebensläufe und Ihr Master-CV jederzeit ohne Plattformbindung in offenen Formaten (Markdown <code>.md</code>, Word <code>.docx</code>, PDF, JSON).</li>
      <li><strong>Berichtigung &amp; Löschung (Art. 16, 17 DSGVO)</strong>: Löschen Sie einzelne Entwürfe, Master-CV-Blöcke, Bilder oder den gesamten Browser-Speicher jederzeit direkt in der Anwendung. Für die vollständige Löschung eines Cloud-Kontos genügt eine E-Mail an <a href="mailto:${CONTACT_PRIVACY}">${CONTACT_PRIVACY}</a>.</li>
      <li><strong>Einschränkung, Widerspruch &amp; Widerruf (Art. 7 Abs. 3, 18, 21 DSGVO)</strong>: Widerrufen Sie MCP-Tokens oder öffentliche Links jederzeit sofort in den Kontoeinstellungen.</li>
      <li><strong>Beschwerderecht (Art. 77 DSGVO)</strong>: Sie haben das Recht, sich bei einer zuständigen Datenschutz-Aufsichtsbehörde zu beschweren.</li>
    </ul>
  </section>

  <section class="card">
    <h2>5. Kontakt für Datenschutzanfragen</h2>
    <p>Verantwortlicher Kontakt für DSGVO-Anfragen, Löschaufträge und Sicherheitsmeldungen: <a href="mailto:${CONTACT_PRIVACY}">${CONTACT_PRIVACY}</a> (allgemeiner Support: <a href="mailto:${CONTACT_SUPPORT}">${CONTACT_SUPPORT}</a>). Rechtliche Anbieterangaben finden Sie in unserem <a href="/de/impressum">Impressum</a>.</p>
  </section>
</main>
<footer class="foot"><div class="wrap foot-in">
  <div>
    <a href="/de">${esc(BRAND.name)} Deutsch</a>
    <a href="/de/impressum">Impressum</a>
    <a href="/de/datenschutz">Datenschutz</a>
    <a href="/de/lebenslauf-vorlagen">Lebenslauf-Vorlagen</a>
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
