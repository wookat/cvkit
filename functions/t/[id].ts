// /t/:id 模板详情多语种自适应 SEO/GEO 页：按模板自身语种（en/zh/ja/ko/de/fr）输出原生母语 HTML、属性规格表、FAQ、同语种相关模板互链与完整 JSON-LD
import { BRAND } from '../../shared/brand'
import { coverHref } from '../../shared/compose'
import { DESIGN_TOKENS } from '../../shared/designTokens'
import { SITE_METRICS } from '../../shared/siteMetrics'
import catalog from '../../web/src/features/templates/catalog.json'
import { TPL_IDS } from '../_catalog'
import { occupationsForTemplate } from '../_seo/data'
import { CSP_HEADER, esc, ldScript, SSR_BRAND_MARK_HTML, SSR_NAV_CSS, ssrHeaderHtml } from '../_seo/render'

interface CatalogMeta {
  name?: string
  nameEn?: string
  nameLocal?: string
  slug?: string
  lang?: string
  defaultPaper?: 'a4' | 'letter'
  ats?: boolean
  atsTier?: 'strict' | 'compatible' | 'visual'
  hasPhoto?: boolean
  pages?: number
  industry?: string
  scenarioId?: string
  recommendWeight?: number
  tags?: string[]
  tagsLocal?: string[]
  desc?: string
  descEn?: string
}

const CATALOG = catalog as Readonly<Record<string, CatalogMeta>>
const TPL_SET = new Set<string>(TPL_IDS)
const TPL_N = SITE_METRICS.templateCount
const MCP_N = SITE_METRICS.mcpToolCount

type TplLocale = 'en' | 'zh' | 'ja' | 'ko' | 'de' | 'fr'

interface TplLocaleCopy {
  htmlLang: string
  ogLocale: string
  brand: string
  homeHref: string
  homeLabel: string
  templatesLabel: string
  backLabel: string
  guideHref: string
  guideLabel: string
  ctaUse: string
  ctaMaster: string
  currency: string
  titleSuffix: string
  fallbackDesc: (name: string, paper: string) => string
  leadNote: string
  specHeading: string
  specLabels: { lang: string; paper: string; ats: string; photo: string; pages: string; exports: string }
  langName: string
  atsStrict: string
  atsCompatible: string
  atsVisual: string
  atsTagStrict: string
  atsTagVisual: string
  photoYes: string
  photoNo: string
  photoFreeTag: string
  pageUnit: (n: number) => string
  exportsVal: string
  relatedHeading: string
  faqHeading: string
  faqs: (name: string, paper: string) => ReadonlyArray<readonly [string, string]>
  navMaster: string
  navDocs: string
  ctaTop: string
}

const COPY: Readonly<Record<TplLocale, TplLocaleCopy>> = {
  en: {
    htmlLang: 'en',
    ogLocale: 'en_US',
    brand: BRAND.name,
    homeHref: '/',
    homeLabel: 'NoteCV',
    templatesLabel: 'Templates',
    backLabel: `← Back to all ${TPL_N} resume templates`,
    guideHref: '/en/ats-resume-templates',
    guideLabel: 'Free ATS Resume Guide',
    ctaUse: 'Use This Template Free →',
    ctaMaster: 'Fill from Master CV',
    currency: 'USD',
    titleSuffix: 'Free ATS Resume Template | NoteCV',
    fallbackDesc: (n, p) => `${n} — free ATS-friendly ${p} resume template on NoteCV. Edit online without sign-up, tailor with Master CV branches, and download selectable PDF & editable Word (.docx) free.`,
    leadNote: `Edit directly in your browser without creating an account: switch between structured form, direct canvas click-to-edit, CVMD 1.0 Markdown, or connect Claude Code / Cursor via ${MCP_N} MCP tools. Export selectable PDF, PNG, and editable Word (.docx) free.`,
    specHeading: 'Template Specifications',
    specLabels: { lang: 'Language', paper: 'Paper Size', ats: 'ATS Parser Ready', photo: 'Photo Layout', pages: 'Recommended Length', exports: 'Free Export Formats' },
    langName: 'English',
    atsStrict: 'Strict Single-Column ATS — linear selectable vector text (Workday / Greenhouse / Lever)',
    atsCompatible: 'ATS-Compatible — selectable vector text with structured sections',
    atsVisual: 'Visual Layout — designed for direct recruiter review (selectable text layer)',
    atsTagStrict: 'ATS-Friendly',
    atsTagVisual: 'Visual Layout',
    photoYes: 'Optional profile photo slot (toggleable)',
    photoNo: 'Photo-free ATS standard',
    photoFreeTag: 'Photo-Free',
    pageUnit: n => `${n} page${n > 1 ? 's' : ''} (auto-fit adjustable)`,
    exportsVal: 'Vector PDF · High-DPI PNG · Editable Word (.docx) · Markdown',
    relatedHeading: 'More English Resume Templates',
    faqHeading: 'Frequently Asked Questions',
    faqs: (n, p) => [
      [`Is the ${n} template really free to download as PDF and Word?`, `Yes. You can customize ${n} immediately without signing up and download selectable vector PDF, PNG, editable Word (.docx), and Markdown completely free.`],
      [`Will ${n} pass Greenhouse, Lever, and Workday ATS parsers?`, `Yes. NoteCV exports clean selectable text in strict linear reading order on ${p} (switchable between US Letter and A4 in one click) alongside a live JD keyword matcher.`],
      ['Can I reuse my experience across multiple templates without retyping?', `Yes. Save your career history once in NoteCV Master CV Archive (/master) and switch across all ${TPL_N} templates or branch per role in one click.`],
    ],
    navMaster: 'Master CV',
    navDocs: 'Guide',
    ctaTop: 'Start Free',
  },
  zh: {
    htmlLang: 'zh-CN',
    ogLocale: 'zh_CN',
    brand: BRAND.nameZh,
    homeHref: '/zh',
    homeLabel: '首页',
    templatesLabel: '模板中心',
    backLabel: `← 返回 ${TPL_N} 套旗舰模板中心`,
    guideHref: '/jianli',
    guideLabel: '职业简历指南',
    ctaUse: '免费使用此模板 →',
    ctaMaster: '用大简历母库一键套用',
    currency: 'CNY',
    titleSuffix: `免费在线简历模板 | ${BRAND.nameZh}`,
    fallbackDesc: (n, p) => `${n}免费在线简历模板（${p}），免登录支持填表、画布直改与 Markdown 编辑，配合大简历母库一键派生，免费无水印导出高清 PDF / PNG / 可编辑 Word。`,
    leadNote: `使用 ${BRAND.nameZh} 免登录在线编辑此模板：支持填表编辑 / 画布直改 / CVMD 1.0 Markdown / AI Agent MCP（${MCP_N} 工具）四种模式，智能贴合一页，免费无水印导出高清 PDF / PNG / 可编辑 Word（.docx）。`,
    specHeading: '模板规格参数',
    specLabels: { lang: '模板语种', paper: '默认纸张', ats: '网申 ATS 兼容', photo: '证件照版式', pages: '建议页数', exports: '免费导出格式' },
    langName: '简体中文',
    atsStrict: '严格单栏 ATS（可复制矢量文字层，高兼容主流网申系统）',
    atsCompatible: '兼容网申 ATS（保留标准可复制矢量文字层）',
    atsVisual: '视觉展示型（保留可复制矢量文字层，建议同步导出单栏 ATS 版）',
    atsTagStrict: 'ATS 友好',
    atsTagVisual: '视觉排版',
    photoYes: '含证件照位（可一键隐藏）',
    photoNo: '无照片极简 ATS 版式',
    photoFreeTag: '无照片',
    pageUnit: n => `${n} 页（支持智能一页微调）`,
    exportsVal: '高清 PDF · PNG · 可编辑 Word (.docx) · Markdown',
    relatedHeading: '同类型推荐简历模板',
    faqHeading: '常见问题',
    faqs: (n, p) => [
      [`「${n}」导出 PDF 和可编辑 Word 需要收费或会员吗？`, `完全免费。免登录即可在线修改「${n}」，免费无水印导出可复制文字的高清 PDF、PNG、可编辑 Word（.docx）与 Markdown。`],
      [`这款模板支持一键切换纸张和网申 ATS 解析吗？`, `支持。默认采用 ${p} 规格并可一键切换 A4 / US Letter，导出文件保持标准线性文字层，方便招聘系统准确提取信息。`],
      ['多岗位投递时可以复用之前的简历内容吗？', '可以。在「大简历母库」（/master）集中维护全部经历和岗位分支，按不同职位 JD 一键套用此模板生成定制简历。'],
    ],
    navMaster: '大简历母库',
    navDocs: '使用指南',
    ctaTop: '免费制作简历',
  },
  ja: {
    htmlLang: 'ja',
    ogLocale: 'ja_JP',
    brand: BRAND.name,
    homeHref: '/ja',
    homeLabel: 'NoteCV 日本語',
    templatesLabel: 'テンプレート一覧',
    backLabel: `← ${TPL_N}種のテンプレート一覧に戻る`,
    guideHref: '/ja/rirekisho',
    guideLabel: '履歴書・職務経歴書ガイド',
    ctaUse: 'このテンプレートを無料で使う →',
    ctaMaster: 'マスター経歴庫から自動入力',
    currency: 'JPY',
    titleSuffix: '無料履歴書・職務経歴書テンプレート | NoteCV',
    fallbackDesc: (n, p) => `${n} — 登録不要で使える NoteCV 無料テンプレート（${p}）。履歴書・職務経歴書をオンライン編集し、PDF・編集可能な Word (.docx) を無料でダウンロード。`,
    leadNote: `アカウント登録不要でそのまま編集可能。フォーム・直接編集・Markdown・AI推敲・${MCP_N}ツール MCP 連携に対応し、A4 / US Letter 切替と PDF・Word（.docx）・PNG の無料書き出しができます。`,
    specHeading: 'テンプレート仕様',
    specLabels: { lang: '対応言語', paper: '用紙サイズ', ats: 'ATS 対応', photo: '証明写真枠', pages: '推奨ページ数', exports: '無料書き出し形式' },
    langName: '日本語',
    atsStrict: '厳格 ATS 対応（単一カラム・テキスト選択可能なベクターPDF）',
    atsCompatible: 'ATS 互換（テキスト選択可能なベクターPDF出力）',
    atsVisual: 'デザイン重視（テキスト選択可能）',
    atsTagStrict: 'ATS対応',
    atsTagVisual: 'デザイン重視',
    photoYes: '証明写真あり（非表示切替可）',
    photoNo: '写真なしスッキリ構成',
    photoFreeTag: '写真なし',
    pageUnit: n => `${n} ページ（余白自動調整対応）`,
    exportsVal: 'ベクター PDF · PNG · 編集可能 Word (.docx) · Markdown',
    relatedHeading: '関連する日本語テンプレート',
    faqHeading: 'よくある質問',
    faqs: (n, p) => [
      [`${n} は会員登録なしで PDF・Word 書き出しできますか？`, `はい。ログイン不要で編集し、選択可能テキスト付き PDF、PNG、編集可能な Word（.docx）を無料でダウンロードできます。`],
      ['用紙サイズやレイアウトは調整できますか？', `標準は ${p} で、A4 と US Letter をワンクリック切替でき、文字サイズや行間も1ページに収まるよう自動調整できます。`],
      ['応募企業ごとに内容を変えられますか？', 'はい。マスター経歴庫（/master）に経歴を一度登録すれば、職種・企業ごとのバリエーションをワンクリックで作成できます。'],
    ],
    navMaster: 'マスター経歴庫',
    navDocs: 'ガイド',
    ctaTop: '無料で作成',
  },
  ko: {
    htmlLang: 'ko',
    ogLocale: 'ko_KR',
    brand: BRAND.name,
    homeHref: '/ko',
    homeLabel: 'NoteCV 한국어',
    templatesLabel: '템플릿 갤러리',
    backLabel: `← ${TPL_N}개 이력서 템플릿 모두 보기`,
    guideHref: '/ko/resume-templates',
    guideLabel: '한국어 이력서 가이드',
    ctaUse: '이 템플릿 무료 사용하기 →',
    ctaMaster: '마스터 경력함으로 채우기',
    currency: 'KRW',
    titleSuffix: '무료 이력서·경력기술서 템플릿 | NoteCV',
    fallbackDesc: (n, p) => `${n} — 로그인 없이 바로 편집하는 NoteCV 무료 ${p} 이력서 템플릿. ATS 호환 PDF, 편집 가능한 Word(.docx), PNG 무료 저장.`,
    leadNote: `회원가입 없이 브라우저에서 바로 편집하세요. 폼 편집, 캔버스 직접 수정, Markdown, AI 다듬기 및 ${MCP_N}개 MCP 도구를 지원하며 PDF·Word(.docx)·PNG를 무료로 내려받을 수 있습니다.`,
    specHeading: '템플릿 사양',
    specLabels: { lang: '언어', paper: '기본 용지', ats: 'ATS 호환', photo: '증명사진', pages: '권장 분량', exports: '무료 내보내기' },
    langName: '한국어',
    atsStrict: '엄격한 단일 컬럼 ATS (선형 텍스트 선택 가능 벡터 PDF)',
    atsCompatible: 'ATS 호환 (선형 텍스트 선택 가능 벡터 PDF)',
    atsVisual: '시각 강조형 (텍스트 선택 가능)',
    atsTagStrict: 'ATS 호환',
    atsTagVisual: '비주얼형',
    photoYes: '사진 영역 포함 (숨김 가능)',
    photoNo: '사진 없는 ATS 표준형',
    photoFreeTag: '무사진',
    pageUnit: n => `${n}페이지 (자동 분량 조절)`,
    exportsVal: '벡터 PDF · 고해상도 PNG · Word (.docx) · Markdown',
    relatedHeading: '관련 한국어 이력서 템플릿',
    faqHeading: '자주 묻는 질문',
    faqs: (n, p) => [
      [`${n} 템플릿은 PDF와 Word 저장이 무료인가요?`, `네. 회원가입이나 결제 없이 ${n}을 편집하고 벡터 PDF, PNG, 편집 가능한 Word(.docx), Markdown을 무료로 다운로드할 수 있습니다.`],
      ['국내외 채용 시스템(ATS)에 호환되나요?', `네. 기본 ${p} 규격(A4/US Letter 원클릭 전환)과 선형 텍스트 레이어로 ATS 파싱 오류를 방지합니다.`],
      ['직무별로 여러 버전을 관리할 수 있나요?', '네. 마스터 경력함(/master)에 경력을 한 번 정리해 두고 직무별 분기를 원클릭으로 조합할 수 있습니다.'],
    ],
    navMaster: '마스터 경력함',
    navDocs: '가이드',
    ctaTop: '무료 시작',
  },
  de: {
    htmlLang: 'de',
    ogLocale: 'de_DE',
    brand: BRAND.name,
    homeHref: '/de',
    homeLabel: 'NoteCV Deutsch',
    templatesLabel: 'Vorlagen',
    backLabel: `← Alle ${TPL_N} Lebenslauf-Vorlagen ansehen`,
    guideHref: '/de/lebenslauf-vorlagen',
    guideLabel: 'Lebenslauf-Ratgeber (A4 · DSGVO)',
    ctaUse: 'Vorlage kostenlos nutzen →',
    ctaMaster: 'Aus Master-CV füllen',
    currency: 'EUR',
    titleSuffix: 'Kostenlose Lebenslauf-Vorlage | NoteCV',
    fallbackDesc: (n, p) => `${n} — kostenlose, ATS-kompatible ${p} Lebenslauf-Vorlage auf NoteCV. Ohne Anmeldung DSGVO-freundlich bearbeiten und gratis als PDF & Word (.docx) exportieren.`,
    leadNote: `Ohne Registrierung direkt im Browser anpassen (DSGVO-freundlich lokal): Formular, Direktbearbeitung, Markdown, KI-Optimierung und ${MCP_N} MCP-Tools. Durchsuchbares PDF und bearbeitbares Word (.docx) kostenlos herunterladen.`,
    specHeading: 'Vorlagen-Details',
    specLabels: { lang: 'Sprache', paper: 'Papierformat', ats: 'ATS-Kompatibel', photo: 'Bewerbungsfoto', pages: 'Seitenumfang', exports: 'Kostenlose Exporte' },
    langName: 'Deutsch',
    atsStrict: 'Strikter ATS-Standard — einspaltiger, linear durchsuchbarer Text-Layer',
    atsCompatible: 'ATS-kompatibel — sauberer, linear durchsuchbarer Text-Layer',
    atsVisual: 'Visueller Stil mit durchsuchbarem Text',
    atsTagStrict: 'ATS-kompatibel',
    atsTagVisual: 'Visuelles Layout',
    photoYes: 'Optionales Bewerbungsfoto (ausblendbar)',
    photoNo: 'Ohne Foto (internationaler ATS-Standard)',
    photoFreeTag: 'Ohne Foto',
    pageUnit: n => `${n} Seite${n > 1 ? 'n' : ''} (automatisch skalierbar)`,
    exportsVal: 'Vektor-PDF · PNG · Word (.docx) · Markdown',
    relatedHeading: 'Weitere deutsche Lebenslauf-Vorlagen',
    faqHeading: 'Häufige Fragen',
    faqs: (n, p) => [
      [`Ist der PDF- und Word-Export für „${n}“ wirklich kostenlos?`, `Ja. Sie können „${n}“ ohne Konto bearbeiten und kostenlos als Vektor-PDF, PNG, bearbeitbares Word (.docx) oder Markdown exportieren.`],
      ['Entspricht die Vorlage DIN A4 und DSGVO?', `Ja. Standardmäßig auf ${p} ausgelegt (Ein-Klick-Wechsel zwischen DIN A4 und US Letter) mit lokaler Browser-Speicherung ohne Kontozwang.`],
      ['Kann ich meinen Lebenslauf schnell pro Stelle anpassen?', 'Ja. Mit dem Master-CV (/master) pflegen Sie Stationen einmalig und leiten passende Varianten je Stellenanzeige ab.'],
    ],
    navMaster: 'Master-CV',
    navDocs: 'Anleitung',
    ctaTop: 'Kostenlos starten',
  },
  fr: {
    htmlLang: 'fr',
    ogLocale: 'fr_FR',
    brand: BRAND.name,
    homeHref: '/fr',
    homeLabel: 'NoteCV Français',
    templatesLabel: 'Modèles',
    backLabel: `← Voir les ${TPL_N} modèles de CV`,
    guideHref: '/fr/modele-cv-gratuit',
    guideLabel: 'Guide CV Gratuit (A4 · RGPD)',
    ctaUse: 'Utiliser ce modèle gratuitement →',
    ctaMaster: 'Remplir depuis Master CV',
    currency: 'EUR',
    titleSuffix: 'Modèle de CV Gratuit ATS | NoteCV',
    fallbackDesc: (n, p) => `${n} — modèle de CV gratuit compatible ATS (${p}) sur NoteCV. Éditez sans inscription (RGPD) et exportez gratuitement en PDF vectoriel et Word (.docx).`,
    leadNote: `Personnalisez directement dans votre navigateur sans inscription (stockage local RGPD) : formulaire, édition directe, Markdown, IA et ${MCP_N} outils MCP. Export gratuit en PDF sélectionnable, PNG et Word modifiable (.docx).`,
    specHeading: 'Caractéristiques du modèle',
    specLabels: { lang: 'Langue', paper: 'Format papier', ats: 'Compatible ATS', photo: 'Photo', pages: 'Longueur recommandée', exports: 'Exports gratuits' },
    langName: 'Français',
    atsStrict: 'Standard ATS strict — colonne unique, texte vectoriel linéaire sélectionnable',
    atsCompatible: 'Compatible ATS — texte vectoriel linéaire sélectionnable',
    atsVisual: 'Design soigné avec texte sélectionnable',
    atsTagStrict: 'Compatible ATS',
    atsTagVisual: 'Design soigné',
    photoYes: 'Emplacement photo optionnel',
    photoNo: 'Sans photo (norme ATS internationale)',
    photoFreeTag: 'Sans photo',
    pageUnit: n => `${n} page${n > 1 ? 's' : ''} (ajustement automatique)`,
    exportsVal: 'PDF vectoriel · PNG · Word (.docx) · Markdown',
    relatedHeading: 'Autres modèles de CV en français',
    faqHeading: 'Questions fréquentes',
    faqs: (n, p) => [
      [`Le modèle « ${n} » est-il vraiment gratuit en PDF et Word ?`, `Oui. Modifiez « ${n} » sans créer de compte et téléchargez gratuitement en PDF vectoriel, PNG, Word modifiable (.docx) et Markdown.`],
      ['Le format est-il compatible ATS et A4 / RGPD ?', `Oui. Configuré en ${p} (bascule A4 / US Letter en un clic) avec texte linéaire propre et fonctionnement local respectueux du RGPD.`],
      ['Comment adapter ce CV à plusieurs offres rapidement ?', 'Centralisez vos expériences dans le Master CV (/master) et générez un CV ciblé par offre en un clic.'],
    ],
    navMaster: 'Master CV',
    navDocs: 'Guide',
    ctaTop: 'Créer gratuitement',
  },
}

const INDUSTRY_LABELS: Readonly<Record<Exclude<TplLocale, 'zh'>, Readonly<Record<string, string>>>> = {
  en: {
    tech: 'Software & Tech',
    finance: 'Finance & IB',
    consulting: 'Strategy Consulting',
    product: 'Product & Growth',
    data: 'Data & AI',
    academic: 'Academic & PhD',
    design: 'Design & UX',
    marketing: 'Marketing & Brand',
    engineering: 'Engineering',
    medical: 'Healthcare & Biotech',
    legal: 'Legal & Compliance',
    executive: 'Executive Leadership',
    general: 'Professional Resume',
  },
  ja: {
    tech: 'IT・エンジニア',
    finance: '金融・コンサル',
    consulting: '戦略コンサル',
    product: 'PdM・プロダクト',
    data: 'データ・AI',
    academic: '研究・学術',
    design: 'UI/UXデザイン',
    marketing: 'マーケティング',
    engineering: 'メーカー・技術職',
    medical: '医療・医薬',
    legal: '法務・知財',
    executive: 'マネジメント',
    general: 'ビジネス全般',
  },
  ko: {
    tech: 'IT·개발',
    finance: '금융·회계',
    consulting: '전략·컨설팅',
    product: '프로덕트·PM',
    data: '데이터·AI',
    academic: '연구·학술',
    design: 'UI/UX 디자인',
    marketing: '마케팅·브랜드',
    engineering: '엔지니어링·반도체',
    medical: '의료·바이오',
    legal: '법무',
    executive: '임원·리더십',
    general: '일반 직무',
  },
  de: {
    tech: 'IT & Software',
    finance: 'Finanzen & Controlling',
    consulting: 'Beratung & Strategie',
    product: 'Produktmanagement',
    data: 'Data & KI',
    academic: 'Studium & Forschung',
    design: 'Design & UX',
    marketing: 'Marketing & Marke',
    engineering: 'Ingenieurwesen',
    medical: 'Medizin & Pharma',
    legal: 'Recht & Compliance',
    executive: 'Führungskräfte',
    general: 'Tabellarischer Lebenslauf',
  },
  fr: {
    tech: 'Tech & Développement',
    finance: 'Finance & Audit',
    consulting: 'Conseil & Stratégie',
    product: 'Produit & Growth',
    data: 'Data & IA',
    academic: 'Académique & Recherche',
    design: 'Design & Direction Artistique',
    marketing: 'Marketing & Luxe',
    engineering: 'Ingénierie',
    medical: 'Santé & Biotech',
    legal: 'Juridique',
    executive: 'Direction & Cadres',
    general: 'CV Professionnel',
  },
}

const HAN_RE = /\p{Script=Han}/u
// Characters distinctive to Simplified Chinese labels that should never leak into Japanese template tags/descriptions
const SIMPLIFIED_CN_TAG_RE = /[页简历企历书满纯双栏网申风版标专套向照]/

function isSafeNonZhText(locale: Exclude<TplLocale, 'zh'>, text: string): boolean {
  const clean = text.trim()
  if (!clean) return false
  if (locale === 'ja') {
    return !SIMPLIFIED_CN_TAG_RE.test(clean)
  }
  return !HAN_RE.test(clean)
}

function resolveLocalizedTags(locale: TplLocale, meta: CatalogMeta | undefined, rawTags: string[], copy: TplLocaleCopy): string[] {
  if (locale === 'zh') return rawTags
  if (Array.isArray(meta?.tagsLocal) && meta.tagsLocal.length > 0) {
    const cleanLocal = meta.tagsLocal.map(String).filter(t => isSafeNonZhText(locale, t))
    if (cleanLocal.length > 0) return cleanLocal
  }
  const filtered = rawTags.filter(t => isSafeNonZhText(locale, t))
  const out = new Set<string>(filtered)

  const indMap = INDUSTRY_LABELS[locale]
  if (meta?.industry && indMap[meta.industry]) {
    out.add(indMap[meta.industry])
  }
  const isVisual = meta?.atsTier === 'visual' || (meta?.atsTier == null && meta?.ats === false)
  out.add(isVisual ? copy.atsTagVisual : copy.atsTagStrict)
  out.add(meta?.defaultPaper === 'letter' ? 'US Letter' : 'A4')
  if (meta?.hasPhoto === false) {
    out.add(copy.photoFreeTag)
  }
  return Array.from(out).slice(0, 5)
}

function resolveLocalizedDesc(locale: TplLocale, meta: CatalogMeta | undefined, seedDesc: string | undefined, copy: TplLocaleCopy, name: string, paper: string): string {
  if (locale === 'zh') {
    return (meta?.desc || seedDesc || '').slice(0, 160) || copy.fallbackDesc(name, paper)
  }
  if (locale === 'en') {
    const enCandidate = (meta?.descEn || '').trim()
    if (enCandidate && !HAN_RE.test(enCandidate)) return enCandidate.slice(0, 160)
    return copy.fallbackDesc(name, paper)
  }
  const nativeCandidate = (meta?.desc || '').trim()
  if (nativeCandidate && isSafeNonZhText(locale, nativeCandidate)) {
    return nativeCandidate.slice(0, 160)
  }
  return copy.fallbackDesc(name, paper)
}

function normalizeTplLocale(raw?: string): TplLocale {
  if (raw === 'en' || raw === 'ja' || raw === 'ko' || raw === 'de' || raw === 'fr') return raw
  return 'zh'
}

function localizedHeader(c: TplLocaleCopy): string {
  if (c.htmlLang === 'zh-CN') return ssrHeaderHtml('templates')
  return `<header class="cv-top"><div class="cv-top-in"><a class="cv-brand" href="${c.homeHref}">${SSR_BRAND_MARK_HTML}<span>${esc(c.brand)}</span></a><nav class="cv-nav" aria-label="Main Navigation"><a href="/templates" class="on" aria-current="page">${esc(c.templatesLabel)}</a><a href="/master">${esc(c.navMaster)}</a><a href="${c.guideHref}">${esc(c.guideLabel)}</a><a href="/docs">${esc(c.navDocs)}</a></nav><span class="cv-sp"></span><a class="cv-cta" href="/templates">${esc(c.ctaTop)}</a></div></header>`
}

function resolveAtsSpecText(meta: CatalogMeta | undefined, copy: TplLocaleCopy): string {
  if (meta?.atsTier === 'strict') return copy.atsStrict
  if (meta?.atsTier === 'compatible') return copy.atsCompatible
  if (meta?.atsTier === 'visual' || meta?.ats === false) return copy.atsVisual
  return copy.atsStrict
}

export const onRequestGet: PagesFunction = async context => {
  const rawId = String(context.params.id || '')
  const id = rawId.replace(/^cv-/, '')
  if (!TPL_SET.has(id)) return new Response('Template not found', { status: 404 })

  const env = context.env as { ASSETS: Fetcher }
  const origin = new URL(context.request.url).origin
  const r = await env.ASSETS.fetch(new URL(`/seeds/tpl/${encodeURIComponent(id)}.json`, context.request.url))
  if (!r.ok) return new Response('Template not found', { status: 404 })
  const d = (await r.json()) as { name?: string; description?: string; tags?: unknown; slug?: string }

  const meta = CATALOG[id]
  const locale = normalizeTplLocale(meta?.lang)
  const copy = COPY[locale]
  const name =
    locale === 'zh'
      ? meta?.name || d.name || `简历模板 ${id}`
      : meta?.nameLocal || meta?.nameEn || meta?.name || d.name || `Resume Template ${id}`
  const paper = meta?.defaultPaper === 'letter' ? 'US Letter (8.5×11 in)' : 'A4 (210×297 mm)'
  const metaDesc = resolveLocalizedDesc(locale, meta, d.description, copy, name, paper)
  const rawTags: string[] = Array.isArray(meta?.tags) ? meta.tags : Array.isArray(d.tags) ? d.tags.map(String) : []
  const tags = resolveLocalizedTags(locale, meta, rawTags, copy)
  const title = `${name} — ${copy.titleSuffix}`
  const cover = coverHref(id, meta?.slug || d.slug)
  const relOccupations = locale === 'zh' ? occupationsForTemplate(id) : []
  const faqs = copy.faqs(name, paper)
  const canonicalUrl = `${origin}/t/${id}`

  // Pick 4 related templates in the same language (prefer matching industry/scenario)
  const relatedTpls = Object.entries(CATALOG)
    .filter(([otherId, m]) => otherId !== id && normalizeTplLocale(m.lang) === locale)
    .sort((a, b) => {
      const score = (m: CatalogMeta) =>
        (m.industry && m.industry === meta?.industry ? 20 : 0) +
        (m.scenarioId && m.scenarioId === meta?.scenarioId ? 10 : 0) +
        (m.recommendWeight ?? 0) / 100
      return score(b[1]) - score(a[1])
    })
    .slice(0, 4)

  const graph = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: copy.homeLabel, item: `${origin}${copy.homeHref}` },
          { '@type': 'ListItem', position: 2, name: copy.templatesLabel, item: `${origin}/templates` },
          { '@type': 'ListItem', position: 3, name, item: canonicalUrl },
        ],
      },
      {
        '@type': 'CreativeWork',
        '@id': `${canonicalUrl}#template`,
        name,
        description: metaDesc,
        url: canonicalUrl,
        image: `${origin}${cover}`,
        inLanguage: copy.htmlLang,
        isAccessibleForFree: true,
        keywords: tags.join(', '),
        publisher: {
          '@type': 'Organization',
          name: BRAND.name,
          alternateName: [BRAND.nameZh, BRAND.nameZhTw],
          url: `${origin}/`,
          logo: `${origin}/apple-touch-icon.png`,
        },
        offers: { '@type': 'Offer', price: '0', priceCurrency: copy.currency },
      },
      {
        '@type': 'FAQPage',
        '@id': `${canonicalUrl}#faq`,
        mainEntity: faqs.map(([q, a]) => ({
          '@type': 'Question',
          name: q,
          acceptedAnswer: { '@type': 'Answer', text: a },
        })),
      },
    ],
  }

  const relatedHtml = relatedTpls.length
    ? `<section class="subcard"><h2>${esc(copy.relatedHeading)}</h2><div class="rel-grid">${relatedTpls
        .map(([rid, rm]) => {
          const rName = locale === 'zh' ? rm.name || rid : rm.nameLocal || rm.nameEn || rm.name || rid
          const rPaper = rm.defaultPaper === 'letter' ? 'US Letter' : 'A4'
          return `<a class="rel-card" href="/t/${esc(rid)}"><img src="${esc(coverHref(rid, rm.slug))}" alt="${esc(rName)}" loading="lazy" width="220" height="310"><b>${esc(rName)}</b><span>${esc(rPaper)}</span></a>`
        })
        .join('')}</div></section>`
    : ''

  const html = `<!doctype html><html lang="${esc(copy.htmlLang)}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="${BRAND.primaryHex}">
<title>${esc(title)}</title>
<meta name="description" content="${esc(metaDesc)}">
<meta property="og:site_name" content="${esc(copy.brand)}">
<meta property="og:type" content="website">
<meta property="og:locale" content="${esc(copy.ogLocale)}">
<meta property="og:url" content="${esc(canonicalUrl)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(metaDesc)}">
<meta property="og:image" content="${esc(`${origin}${cover}`)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(metaDesc)}">
<meta name="twitter:image" content="${esc(`${origin}${cover}`)}">
<link rel="canonical" href="${esc(canonicalUrl)}">
<link rel="icon" type="image/svg+xml" href="/favicon.svg?v=2">
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png?v=2">
<link rel="manifest" href="/manifest.webmanifest">
${ldScript(graph)}
<style>*{box-sizing:border-box}body{font-family:${DESIGN_TOKENS.fonts.sans};margin:0;background:${DESIGN_TOKENS.colors.surfaceCard};color:${DESIGN_TOKENS.colors.inkPrimary}}
${SSR_NAV_CSS}
.wrap{max-width:${DESIGN_TOKENS.containers.workspace};margin:0 auto;padding:24px 20px 56px}
.card,.subcard{background:${DESIGN_TOKENS.colors.surfaceCard};border:1px solid ${DESIGN_TOKENS.colors.borderDefault};border-radius:${DESIGN_TOKENS.radii.xl};padding:24px;margin-top:16px}
.card{display:flex;gap:26px;flex-wrap:wrap}
.frame{width:320px;max-width:100%;aspect-ratio:210/297;overflow:hidden;border:1px solid ${DESIGN_TOKENS.colors.borderDefault};border-radius:${DESIGN_TOKENS.radii.xl};background:${DESIGN_TOKENS.stages.blue};padding:14px}
.frame img{width:100%;height:100%;object-fit:contain;object-position:top;display:block;border:1px solid ${DESIGN_TOKENS.colors.borderDefault};background:#fff}
h1{font-size:24px;margin:0 0 12px;letter-spacing:0}h2{font-size:17px;margin:0 0 12px;letter-spacing:0}
.tag{display:inline-block;background:${DESIGN_TOKENS.colors.accentSoft};border-radius:${DESIGN_TOKENS.radii.full};padding:2px 10px;font-size:12px;margin:0 6px 6px 0;color:${DESIGN_TOKENS.colors.accentFg};font-weight:500}
.cta-row{display:flex;gap:10px;flex-wrap:wrap;margin-top:16px}
.cta{display:inline-flex;align-items:center;background:${BRAND.primaryHex};color:#fff;padding:10px 20px;border-radius:${DESIGN_TOKENS.radii.full};text-decoration:none;font-size:13.5px;font-weight:600}.cta:hover{background:${BRAND.primaryHoverHex}}
.cta.ghost{background:${DESIGN_TOKENS.colors.surfaceSubtle};color:${DESIGN_TOKENS.colors.inkPrimary};border:1px solid ${DESIGN_TOKENS.colors.borderDefault}}
p{color:${DESIGN_TOKENS.colors.inkSecondary};line-height:1.7;font-size:13.5px}a.back{color:${DESIGN_TOKENS.colors.inkMuted};font-size:13px;text-decoration:none}a.back:hover{color:${DESIGN_TOKENS.colors.inkPrimary}}
.rel a{color:${BRAND.primaryHex};text-decoration:none}.rel a:hover{text-decoration:underline}
.tbl{width:100%;border-collapse:collapse;font-size:13.5px}.tbl th,.tbl td{padding:9px 12px;border:1px solid ${DESIGN_TOKENS.colors.borderDefault};text-align:left}.tbl th{width:200px;background:${DESIGN_TOKENS.colors.surfaceSubtle};color:${DESIGN_TOKENS.colors.inkPrimary};font-weight:600}
.rel-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:14px}
.rel-card{display:block;text-decoration:none;color:${DESIGN_TOKENS.colors.inkPrimary};border:1px solid ${DESIGN_TOKENS.colors.borderDefault};border-radius:${DESIGN_TOKENS.radii.lg};padding:10px}.rel-card:hover{border-color:${BRAND.primaryHex}}
.rel-card img{width:100%;aspect-ratio:210/297;object-fit:contain;object-position:top;background:#fff;border:1px solid ${DESIGN_TOKENS.colors.borderDefault};display:block;margin-bottom:8px}
.rel-card b{display:block;font-size:13px;line-height:1.35;margin-bottom:2px}.rel-card span{font-size:11.5px;color:${DESIGN_TOKENS.colors.inkMuted}}
.faq{border-top:1px solid ${DESIGN_TOKENS.colors.borderDefault};padding:10px 0}.faq summary{font-weight:600;cursor:pointer;font-size:13.5px}.faq p{margin:6px 0 0}</style></head><body>
${localizedHeader(copy)}
<main><div class="wrap">
<a class="back" href="/templates">${esc(copy.backLabel)}</a>
<div class="card">
<div class="frame"><img src="${esc(cover)}" alt="${esc(name)}" fetchpriority="high" width="794"></div>
<div style="flex:1;min-width:260px">
<h1>${esc(name)}</h1>
<div><span class="tag">${esc(copy.langName)}</span><span class="tag">${esc(meta?.defaultPaper === 'letter' ? 'US Letter' : 'A4')}</span>${tags.slice(0, 5).map(t => `<span class="tag">${esc(String(t))}</span>`).join('')}</div>
<p>${esc(metaDesc)}</p>
<p>${esc(copy.leadNote)}</p>
<div class="cta-row">
  <a class="cta" href="/editor?tpl=${esc(id)}">${esc(copy.ctaUse)}</a>
  <a class="cta ghost" href="/master">${esc(copy.ctaMaster)}</a>
</div>
<p class="rel" style="margin-top:16px;font-size:13px"><a href="${esc(copy.guideHref)}">${esc(copy.guideLabel)} →</a>${relOccupations.length ? ` · ${relOccupations.map(o => `<a href="/jianli/${esc(o.slug)}">${esc(o.name)}简历模板</a> · <a href="/jianli/${esc(o.slug)}/zenmexie">${esc(o.name)}怎么写</a>`).join(' · ')}` : ''}</p>
</div></div>
<section class="subcard">
  <h2>${esc(copy.specHeading)}</h2>
  <table class="tbl"><tbody>
    <tr><th>${esc(copy.specLabels.lang)}</th><td>${esc(copy.langName)}</td></tr>
    <tr><th>${esc(copy.specLabels.paper)}</th><td>${esc(paper)}</td></tr>
    <tr><th>${esc(copy.specLabels.ats)}</th><td>${esc(resolveAtsSpecText(meta, copy))}</td></tr>
    <tr><th>${esc(copy.specLabels.photo)}</th><td>${esc(meta?.hasPhoto ? copy.photoYes : copy.photoNo)}</td></tr>
    <tr><th>${esc(copy.specLabels.pages)}</th><td>${esc(copy.pageUnit(meta?.pages || 1))}</td></tr>
    <tr><th>${esc(copy.specLabels.exports)}</th><td>${esc(copy.exportsVal)}</td></tr>
  </tbody></table>
</section>
${relatedHtml}
<section class="subcard">
  <h2>${esc(copy.faqHeading)}</h2>
  ${faqs.map(([q, a]) => `<details class="faq" open><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}
</section>
</div></main></body></html>`

  return new Response(html, {
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'public, max-age=3600',
      'content-security-policy': CSP_HEADER,
      'x-content-type-options': 'nosniff',
    },
  })
}
