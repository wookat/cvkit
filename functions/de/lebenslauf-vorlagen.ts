import { SITE_METRICS } from '../../shared/siteMetrics'
import { intlTemplateCardsHtml, renderIntlSeoPage } from '../_seo/intlRender'

const TPL_N = SITE_METRICS.templateCount
const DE_N = SITE_METRICS.langCounts.de

const FAQS: ReadonlyArray<readonly [string, string]> = [
  ['Sind die deutschen Lebenslauf-Vorlagen auf NoteCV wirklich kostenlos ohne Abofalle?', 'Ja. Sie starten ohne Anmeldung direkt im Browser und laden durchsuchbares Vektor-PDF, PNG, bearbeitbares Word (.docx) und Markdown kostenlos herunter — ohne versteckte 4-Wochen-Abos.'],
  ['Erfüllt NoteCV DIN A4 und DSGVO-Anforderungen für Bewerbungen in DACH?', 'Ja. Alle deutschen Vorlagen nutzen das DIN-A4-Format, speichern Entwürfe standardmäßig lokal im Browser (DSGVO-freundlich ohne Kontozwang) und blenden sensible Daten beim Ableiten automatisch aus.'],
  ['Kann ich Bewerbungsfotos optional ein- oder ausblenden?', 'Ja. Für klassische Bewerbungen in Deutschland, Österreich und der Schweiz lässt sich ein Bewerbungsfoto einfügen; für internationale oder anonyme Bewerbungen schalten Sie es mit einem Klick aus.'],
  ['Wie hilft das Master-CV-Archiv bei mehreren Bewerbungen?', 'Sie erfassen Studium, Berufserfahrung und Projekte einmal im Master-CV (/master), pflegen Varianten je Zielrolle (z. B. Deutsch & Englisch) und leiten für jede Stelle passende Lebensläufe ab.'],
]

export const onRequestGet: PagesFunction = async context => {
  const origin = new URL(context.request.url).origin
  const body = `
<section class="hero">
  <div class="pill-row">
    <span class="pill">Ohne Anmeldung · DSGVO Lokal</span>
    <span class="pill">DIN A4 &amp; US Letter</span>
    <span class="pill">PDF &amp; Word (.docx) kostenlos</span>
  </div>
  <h1>Kostenlose Lebenslauf-Vorlagen (DIN A4 · ATS-kompatibel · PDF &amp; Word)</h1>
  <p class="lead">
    Erstellen Sie einen überzeugenden tabellarischen Lebenslauf für Deutschland, Österreich und die Schweiz — ohne Kontozwang und ohne Abofalle. NoteCV (notecv.com) kombiniert DSGVO-freundliche lokale Bearbeitung, ein zentrales Master-CV-Archiv für schnelle Anpassung pro Stellenanzeige und kostenlose PDF- sowie bearbeitbare Word-Exporte (<code>.docx</code>).
  </p>
  <div class="cta-bar">
    <a class="btn" href="/templates">Alle ${TPL_N} Vorlagen ansehen</a>
    <a class="btn ghost" href="/master">Master-CV öffnen</a>
  </div>
</section>

<section class="card">
  <h2>Deutsche Lebenslauf-Vorlagen (${DE_N} Vorlagen · DIN A4 · ATS-klar)</h2>
  <p>Wählen Sie eine Vorlage und starten Sie sofort kostenlos im Browser — kein Konto erforderlich.</p>
  ${intlTemplateCardsHtml('de', { useFree: 'Kostenlos nutzen', details: 'Details', atsBadge: 'Deutsch · A4' })}
</section>

<section class="card">
  <h2>DACH-Lebenslauf vs. Internationaler ATS-CV im Überblick</h2>
  <div class="tbl-wrap">
    <table class="tbl">
      <thead><tr><th>Kriterium</th><th>DACH (DE / AT / CH)</th><th>UK / US / Global Remote</th><th>NoteCV Lösung</th></tr></thead>
      <tbody>
        <tr><td><strong>Papierformat</strong></td><td class="win">DIN A4 (210×297 mm)</td><td>US Letter oder A4</td><td>1-Klick-Wechsel zwischen DIN A4 und US Letter</td></tr>
        <tr><td><strong>Bewerbungsfoto</strong></td><td class="win">Optional (oft üblich)</td><td>Kein Foto (ATS / Gleichbehandlung)</td><td>Foto-Bereich flexibel ein- oder ausblendbar</td></tr>
        <tr><td><strong>Datenschutz (DSGVO)</strong></td><td class="win">Hohe Sensibilität</td><td>Klare Datensparsamkeit</td><td>Local-First im Browser ohne Pflicht-Registrierung</td></tr>
        <tr><td><strong>ATS-Lesbarkeit</strong></td><td class="win">Immer häufiger bei Konzernen</td><td>Standard (Workday / Greenhouse)</td><td>Linearer durchsuchbarer Text-Layer + Keyword-Check</td></tr>
      </tbody>
    </table>
  </div>
</section>`

  return renderIntlSeoPage({
    origin,
    path: '/de/lebenslauf-vorlagen',
    lang: 'de',
    ogLocale: 'de_DE',
    currency: 'EUR',
    homeHref: '/de',
    title: 'Kostenlose Lebenslauf-Vorlagen (DIN A4 · ATS · PDF & Word) | NoteCV',
    desc: 'Kostenlose, DSGVO-freundliche Lebenslauf-Vorlagen im DIN-A4-Format ohne Anmeldung. Mit Master-CV für jede Stelle anpassen und gratis als PDF & Word (.docx) herunterladen.',
    navLabels: { templates: 'Vorlagen', master: 'Master-CV', guide: 'Lebenslauf-Guide', docs: 'Anleitung', cta: 'Kostenlos starten' },
    crumbs: [
      { name: 'NoteCV Deutsch', url: '/de' },
      { name: 'Lebenslauf-Vorlagen', url: '/de/lebenslauf-vorlagen' },
    ],
    faqHeading: 'Häufige Fragen',
    faqs: FAQS,
    body,
  })
}
