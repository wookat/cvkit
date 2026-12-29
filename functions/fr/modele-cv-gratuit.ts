import { SITE_METRICS } from '../../shared/siteMetrics'
import { intlTemplateCardsHtml, renderIntlSeoPage } from '../_seo/intlRender'

const TPL_N = SITE_METRICS.templateCount
const FR_N = SITE_METRICS.langCounts.fr

const FAQS: ReadonlyArray<readonly [string, string]> = [
  ['Les modèles de CV NoteCV sont-ils vraiment gratuits en PDF et Word sans abonnement ?', 'Oui. Commencez immédiatement sans créer de compte ni carte bancaire, et téléchargez gratuitement en PDF vectoriel sélectionnable, PNG, Word modifiable (.docx) et Markdown.'],
  ['Les CV créés sur NoteCV passent-ils les logiciels ATS et respectent-ils le RGPD ?', 'Oui. Tous les exports conservent un texte linéaire propre lisible par les ATS (Workday, Greenhouse, Lever) et vos brouillons restent stockés localement dans votre navigateur selon les principes du RGPD.'],
  ['Puis-je créer un CV en français (A4) et un CV en anglais (US Letter) depuis le même parcours ?', `Oui. Enregistrez votre parcours une seule fois dans le Master CV (/master), créez des variantes en français et en anglais, puis basculez entre ${TPL_N} modèles A4 et US Letter en un clic.`],
  ['Comment adapter rapidement mon CV sur une seule page ?', 'NoteCV recalibre automatiquement les marges et l’interlignage pour faire tenir votre CV proprement sur une page A4 sans décaler vos blocs.'],
]

export const onRequestGet: PagesFunction = async context => {
  const origin = new URL(context.request.url).origin
  const body = `
<section class="hero">
  <div class="pill-row">
    <span class="pill">Sans inscription · RGPD local</span>
    <span class="pill">Format A4 &amp; Compatible ATS</span>
    <span class="pill">PDF &amp; Word (.docx) gratuits</span>
  </div>
  <h1>Modèles de CV Gratuits Compatibles ATS (A4 · Export PDF &amp; Word sans abonnement)</h1>
  <p class="lead">
    Créez un CV moderne, clair et lisible par les recruteurs comme par les filtres ATS — sans inscription ni piège d’abonnement au téléchargement. NoteCV (notecv.com) réunit un Master CV pour adapter votre parcours à chaque offre en un clic, ${TPL_N} modèles en 6 langues (A4 et US Letter) et l’export gratuit en PDF vectoriel et Word modifiable (<code>.docx</code>).
  </p>
  <div class="cta-bar">
    <a class="btn" href="/templates">Voir les ${TPL_N} modèles gratuits</a>
    <a class="btn ghost" href="/master">Ouvrir le Master CV</a>
  </div>
</section>

<section class="card">
  <h2>Modèles de CV en français (${FR_N} modèles · Format A4 · ATS)</h2>
  <p>Cliquez sur un modèle pour l’éditer immédiatement sans compte et le télécharger gratuitement.</p>
  ${intlTemplateCardsHtml('fr', { useFree: 'Utiliser gratuit', details: 'Détails', atsBadge: 'Français · A4' })}
</section>

<section class="card">
  <h2>Normes CV France / Europe francophone vs International</h2>
  <div class="tbl-wrap">
    <table class="tbl">
      <thead><tr><th>Critère</th><th>France / Belgique / Suisse</th><th>UK / US / International</th><th>Avantage NoteCV</th></tr></thead>
      <tbody>
        <tr><td><strong>Format papier</strong></td><td class="win">A4 (210×297 mm) · 1 page privilégiée</td><td>US Letter ou A4</td><td>Bascule instantanée A4 / US Letter + ajustement 1 page</td></tr>
        <tr><td><strong>Compatibilité ATS</strong></td><td class="win">Indispensable grands groupes &amp; tech</td><td>Standard généralisé</td><td>Texte vectoriel linéaire + audit mots-clés de l’offre</td></tr>
        <tr><td><strong>Confidentialité RGPD</strong></td><td class="win">Protection stricte des données</td><td>Données minimales</td><td>Stockage local navigateur sans inscription obligatoire</td></tr>
        <tr><td><strong>Formats d’export</strong></td><td class="win">PDF &amp; Word demandés par les cabinets</td><td>PDF / .docx</td><td>Export gratuit PDF, PNG, Word (.docx) et Markdown</td></tr>
      </tbody>
    </table>
  </div>
</section>`

  return renderIntlSeoPage({
    origin,
    path: '/fr/modele-cv-gratuit',
    lang: 'fr',
    ogLocale: 'fr_FR',
    currency: 'EUR',
    homeHref: '/fr',
    title: 'Modèles de CV Gratuits ATS (A4 · Export PDF & Word) | NoteCV',
    desc: 'Téléchargez gratuitement nos modèles de CV en français compatibles ATS (format A4), sans inscription et respectueux du RGPD. Export PDF vectoriel et Word (.docx) offert.',
    navLabels: { templates: 'Modèles', master: 'Master CV', guide: 'Guide CV', docs: 'Manuel', cta: 'Créer gratuit' },
    crumbs: [
      { name: 'NoteCV Français', url: '/fr' },
      { name: 'Modèles de CV Gratuits', url: '/fr/modele-cv-gratuit' },
    ],
    faqHeading: 'Questions fréquentes',
    faqs: FAQS,
    body,
  })
}
