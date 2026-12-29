import { SITE_METRICS } from '../../shared/siteMetrics'
import { intlTemplateCardsHtml, renderIntlSeoPage } from '../_seo/intlRender'

const TPL_N = SITE_METRICS.templateCount

const FAQS: ReadonlyArray<readonly [string, string]> = [
  ['Que faut-il absolument indiquer en haut d’un CV Alternance ou Stage en France ?', 'Trois informations immédiates dès l’en-tête : l’intitulé précis du poste visé (ex. « Alternance Data Analyst — Master 2 »), votre rythme d’alternance (ex. « 3 semaines entreprise / 1 semaine école ») et votre date de disponibilité + durée du contrat (12 ou 24 mois).'],
  ['Un CV Alternance doit-il obligatoirement tenir sur 1 page A4 ?', 'Oui. En France, un CV étudiant, stage ou alternance qui dépasse 1 page A4 est quasi systématiquement pénalisé. NoteCV ajuste automatiquement vos marges et l’interlignage pour rester net sur une seule page A4.'],
  ['La photo est-elle obligatoire sur un CV français ?', 'Non, elle est facultative et tend même à disparaître dans la tech et les grands groupes soucieux du RGPD et de la non-discrimination. Vous pouvez l’afficher ou la masquer en un clic sur NoteCV.'],
  ['Puis-je exporter mon CV Alternance en PDF et Word gratuitement sans filigrane ?', 'Oui. Aucun compte ni carte bancaire n’est requis : vos brouillons restent locaux dans votre navigateur (conforme RGPD) et les exports PDF vectoriel, Word (.docx) et PNG sont 100 % gratuits.'],
]

export const onRequestGet: PagesFunction = async context => {
  const origin = new URL(context.request.url).origin
  const body = `
<section class="hero">
  <div class="pill-row">
    <span class="pill">1 Page A4 · Rythme d’alternance</span>
    <span class="pill">Compatible ATS &amp; RGPD</span>
    <span class="pill">PDF &amp; Word (.docx) Gratuits</span>
  </div>
  <h1>Modèle CV Alternance &amp; Stage Gratuit (1 Page A4 · Compatible ATS · Sans Abonnement)</h1>
  <p class="lead">
    En France, un recruteur décide en <strong>6 secondes</strong> s’il retient un dossier d’alternance ou de stage de fin d’études. Affichez immédiatement votre <strong>poste visé</strong>, votre <strong>rythme entreprise / école</strong>, vos projets académiques chiffrés et vos niveaux de langues CECRL sur une page A4 impeccable — gratuitement et sans inscription sur <strong>NoteCV</strong>.
  </p>
  <div class="cta-bar">
    <a class="btn" href="/editor?tpl=fg_274_fr_alternance_stage">Utiliser le modèle CV Alternance</a>
    <a class="btn ghost" href="/fr/modele-cv-gratuit">Voir tous les modèles français</a>
  </div>
</section>

<section class="card">
  <h2>Checklist CV Alternance / Stage : Les 5 réflexes qui décrochent l’entretien</h2>
  <div class="tbl-wrap">
    <table class="tbl">
      <thead><tr><th>Bloc du CV</th><th>Exigence recruteur France</th><th>Bon exemple</th></tr></thead>
      <tbody>
        <tr><td><strong>Titre &amp; Rythme</strong></td><td class="win">Visible en 2 secondes sous le nom</td><td><em>Alternance Product Manager · 3 sem. entreprise / 1 sem. école · Sept. 2026 (24 mois)</em></td></tr>
        <tr><td><strong>Projets Académiques</strong></td><td class="win">Compense un parcours court par du concret</td><td><em>Refonte API Python/SQL sur 120k lignes : temps de calcul réduit de 4,2s à 0,6s</em></td></tr>
        <tr><td><strong>Compétences &amp; Outils</strong></td><td class="win">Mots-clés exacts sans barres de points (ATS)</td><td><em>Python, SQL, Power BI, Figma, Git — pas de « 4/5 étoiles » illisibles</em></td></tr>
        <tr><td><strong>Langues (CECRL)</strong></td><td class="win">Niveaux officiels reconnus en Europe</td><td><em>Anglais C1 (TOEIC 945) · Espagnol B2 · Français natif</em></td></tr>
        <tr><td><strong>Format &amp; RGPD</strong></td><td class="win">1 page A4 stricte, sans données sensibles</td><td>Ville uniquement (ex. Lyon 69), zéro numéro de sécurité sociale</td></tr>
      </tbody>
    </table>
  </div>
</section>

<section class="card">
  <h2>Modèles de CV français recommandés (sur ${TPL_N} modèles internationaux)</h2>
  <p>Enregistrez vos stages, associations et projets une fois dans le <a href="/master">Master CV</a> puis déclinez chaque candidature en un clic.</p>
  ${intlTemplateCardsHtml('fr', { useFree: 'Utiliser gratuit', details: 'Détails', atsBadge: 'Alternance · A4' })}
</section>`

  return renderIntlSeoPage({
    origin,
    path: '/fr/cv-alternance',
    lang: 'fr',
    ogLocale: 'fr_FR',
    currency: 'EUR',
    homeHref: '/fr',
    title: 'Modèle CV Alternance & Stage Gratuit (1 Page A4 · ATS · PDF/Word) | NoteCV',
    desc: 'Créez un CV Alternance ou Stage 1 page A4 clair et compatible ATS : rythme entreprise/école mis en avant, niveaux CECRL, zéro inscription et export PDF/Word gratuit.',
    navLabels: { templates: 'Modèles', master: 'Master CV', guide: 'Guide CV', docs: 'Manuel', cta: 'Créer gratuit' },
    crumbs: [
      { name: 'NoteCV Français', url: '/fr' },
      { name: 'CV Alternance & Stage', url: '/fr/cv-alternance' },
    ],
    faqHeading: 'Questions fréquentes sur le CV Alternance',
    faqs: FAQS,
    body,
  })
}
