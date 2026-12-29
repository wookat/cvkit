import { describe, expect, it } from 'vitest'
import {
  REGION_PROFILES,
  detectRegionProfile,
  localeFromGeoCountry,
} from './localeRegion'
import {
  anonymizeResumeMarkdown,
  emptyMasterProfile,
  parseHeaderMdToProfile,
  projectProfileForScenario,
  serializeMasterProfileToHeaderMd,
} from './masterProfile'
import {
  ICON_GALLERY_ITEMS,
  ICON_NAME_SET,
  renderInlineSvgIcon,
  resolveIconGlyphKey,
} from './mth/icons'
import {
  SCENARIO_AXES,
  SCENARIO_AXIS_IDS,
  getLocalizedTemplateName,
  getTemplateAtsTier,
  type AtsTier,
  type CatalogEntry,
  type QualityTier,
} from './templateCatalogMeta'
import {
  DE_STOP_WORDS,
  FR_STOP_WORDS,
  analyzeResumeAts,
} from '../web/src/features/resume/atsAnalyzer'
import { matchCatalogEntry, resolveScenarioGroup } from '../web/src/features/templates/taxonomy'

describe('Phase 0A: templateCatalogMeta & taxonomy upgrades', () => {
  it('exposes licensed-pro scenario axis, updated trade-freelance labels, and AtsTier/QualityTier types', () => {
    expect(SCENARIO_AXIS_IDS).toContain('licensed-pro')
    expect(SCENARIO_AXIS_IDS).toHaveLength(9)

    const licensed = SCENARIO_AXES.find(a => a.id === 'licensed-pro')
    expect(licensed).toEqual({
      id: 'licensed-pro',
      label: '持证专技（医护/律师/CPA）',
      labelEn: 'Licensed Pros (MD/JD/CPA)',
    })

    const trades = SCENARIO_AXES.find(a => a.id === 'trade-freelance')
    expect(trades).toEqual({
      id: 'trade-freelance',
      label: '技工制造 / 自由顾问',
      labelEn: 'Trades & Freelance',
    })

    const sampleEntry: CatalogEntry = {
      name: '德企高级工程师（DIN A4）',
      nameEn: 'German Senior Engineer (DIN A4)',
      nameLocal: 'Lebenslauf Senior Softwareentwickler',
      slug: 'fg-196-de-software-eng',
      archetype: 'de-lebenslauf-grid',
      tier: 'flagship',
      lang: 'de',
      atsTier: 'compatible' as AtsTier,
      qualityTier: 'S' as QualityTier,
      tagsLocal: ['DIN A4', 'DSGVO', 'Technik'],
      descEn: 'Clean German Lebenslauf layout with crisp chronological grid.',
    }

    expect(getLocalizedTemplateName(sampleEntry, 'zh')).toBe('德企高级工程师（DIN A4）')
    expect(getLocalizedTemplateName(sampleEntry, 'zh-TW')).toBe('德企高级工程师（DIN A4）')
    expect(getLocalizedTemplateName(sampleEntry, 'de')).toBe('Lebenslauf Senior Softwareentwickler')
    expect(getLocalizedTemplateName(sampleEntry, 'de-DE')).toBe('Lebenslauf Senior Softwareentwickler')
    expect(getLocalizedTemplateName(sampleEntry, 'en')).toBe('German Senior Engineer (DIN A4)')

    // Fallback chain for ja/ko/de/fr when nameLocal is absent
    const noLocal: CatalogEntry = {
      name: '英文常春藤经典',
      nameEn: 'Ivy Classic ATS',
      slug: 'fg-01-ivy-classic',
      tier: 'flagship',
      lang: 'en',
    }
    expect(getLocalizedTemplateName(noLocal, 'ja')).toBe('Ivy Classic ATS')
    expect(getLocalizedTemplateName(noLocal, 'fr')).toBe('Ivy Classic ATS')
    expect(getLocalizedTemplateName({ name: '仅中文名', slug: 'x', tier: 'flagship', lang: 'zh' }, 'en')).toBe('仅中文名')
  })

  it('derives honest ATS tiers via getTemplateAtsTier and maps public-licensed in taxonomy', () => {
    // Explicit atsTier always wins
    expect(getTemplateAtsTier({ atsTier: 'strict', archetype: 'sidebar-dark-left' })).toBe('strict')
    expect(getTemplateAtsTier({ atsTier: 'visual', ats: true, archetype: 'ivy-classic' })).toBe('visual')

    // Derived from archetype / ats flag
    expect(getTemplateAtsTier({ archetype: 'ivy-classic', ats: true })).toBe('strict')
    expect(getTemplateAtsTier({ archetype: 'academic-latex', ats: true })).toBe('strict')
    expect(getTemplateAtsTier({ archetype: 'de-lebenslauf-grid', ats: true })).toBe('compatible')
    expect(getTemplateAtsTier({ archetype: 'timeline-track', ats: true })).toBe('compatible')
    expect(getTemplateAtsTier({ archetype: 'sidebar-dark-left', ats: true })).toBe('visual')
    expect(getTemplateAtsTier({ archetype: 'jp-rirekisho-grid', ats: true })).toBe('visual')
    expect(getTemplateAtsTier({ archetype: 'cn-bento-card', ats: true })).toBe('visual')
    expect(getTemplateAtsTier({ ats: false, archetype: 'ivy-classic' })).toBe('visual')
    expect(getTemplateAtsTier({ ats: true })).toBe('strict')
    expect(getTemplateAtsTier({})).toBe('compatible')

    // Taxonomy resolves legacy public-licensed rows cleanly into licensed-pro
    const legacyLicensed: CatalogEntry = {
      name: '三甲护理模板',
      slug: 'fg-45',
      tier: 'flagship',
      lang: 'zh',
      scenarioId: 'public-licensed',
      scenarioGroup: 'trade-freelance',
    }
    expect(resolveScenarioGroup(legacyLicensed)).toBe('licensed-pro')
    expect(matchCatalogEntry(legacyLicensed, { scenarioGroup: 'licensed-pro' })).toBe(true)
    expect(matchCatalogEntry(legacyLicensed, { scenarioGroup: 'trade-freelance' })).toBe(false)
  })
})

describe('Phase 0A: localeRegion regional sorting & European routing fixes', () => {
  it('assigns regionSortPolicy accurately across all 7 regions', () => {
    expect(REGION_PROFILES.na.regionSortPolicy).toBe('strict-ats-first')
    expect(REGION_PROFILES['uk-au'].regionSortPolicy).toBe('strict-ats-first')
    expect(REGION_PROFILES.cn.regionSortPolicy).toBe('balanced-visual')
    expect(REGION_PROFILES['hk-tw-sg'].regionSortPolicy).toBe('balanced-visual')
    expect(REGION_PROFILES.eu.regionSortPolicy).toBe('balanced-visual')
    expect(REGION_PROFILES.jp.regionSortPolicy).toBe('native-first')
    expect(REGION_PROFILES.kr.regionSortPolicy).toBe('native-first')
  })

  it('handles multilingual European countries CH, BE, LU with optional browserLang while preserving single-arg compatibility', () => {
    // Single-arg backwards-compatible defaults
    expect(localeFromGeoCountry('CH')).toBe('de')
    expect(localeFromGeoCountry('BE')).toBe('en')
    expect(localeFromGeoCountry('LU')).toBe('fr')

    // Browser-language refinement
    expect(localeFromGeoCountry('CH', 'fr-CH')).toBe('fr')
    expect(localeFromGeoCountry('CH', 'de-CH')).toBe('de')
    expect(localeFromGeoCountry('CH', 'it-CH')).toBe('en')
    expect(localeFromGeoCountry('BE', 'fr-BE')).toBe('fr')
    expect(localeFromGeoCountry('BE', 'nl-BE')).toBe('en')
    expect(localeFromGeoCountry('BE', 'de-BE')).toBe('de')
    expect(localeFromGeoCountry('LU', 'fr-LU')).toBe('fr')
    expect(localeFromGeoCountry('LU', 'de-LU')).toBe('de')
  })

  it('routes non-German EU countries to English A4 (en-GB), NOT German, when activeUiLocale is en', () => {
    const nonDeEuCountries = ['NL', 'BE', 'SE', 'NO', 'DK', 'ES', 'IT', 'PL', 'PT', 'FI', 'CZ'] as const
    for (const cc of nonDeEuCountries) {
      const p = detectRegionProfile('en-US', 'en', cc)
      expect(p.code, `country ${cc}`).toBe('eu')
      expect(p.defaultPaper, `country ${cc}`).toBe('a4')
      expect(p.preferredTemplateLang, `country ${cc} must NOT default to de`).toBe('en')
      expect(p.dateLocale, `country ${cc}`).toBe('en-GB')
    }

    // DACH German-speaking gets 'de'
    for (const cc of ['DE', 'AT', 'LI'] as const) {
      const p = detectRegionProfile('en-US', 'en', cc)
      expect(p.preferredTemplateLang, `country ${cc}`).toBe('de')
      expect(p.dateLocale, `country ${cc}`).toBe('de-DE')
    }

    // Multilingual CH / BE / LU respect browserLang
    expect(detectRegionProfile('de-CH', 'en', 'CH').preferredTemplateLang).toBe('de')
    expect(detectRegionProfile('fr-CH', 'en', 'CH').preferredTemplateLang).toBe('fr')
    expect(detectRegionProfile('en-US', 'en', 'CH').preferredTemplateLang).toBe('en')
    expect(detectRegionProfile('fr-BE', 'en', 'BE').preferredTemplateLang).toBe('fr')
    expect(detectRegionProfile('nl-BE', 'en', 'BE').preferredTemplateLang).toBe('en')
    expect(detectRegionProfile('fr-LU', 'en', 'LU').preferredTemplateLang).toBe('fr')
    expect(detectRegionProfile('de-LU', 'en', 'LU').preferredTemplateLang).toBe('de')
    expect(detectRegionProfile('en-US', 'en', 'FR').preferredTemplateLang).toBe('fr')
    expect(detectRegionProfile('en-US', 'en', 'MC').preferredTemplateLang).toBe('fr')
  })
})

describe('Phase 0A: masterProfile localization, scenario projection & anonymization', () => {
  const richProfile = {
    ...emptyMasterProfile(),
    name: '陈知行',
    englishName: 'Zhixing Chen',
    gender: '男',
    birthDate: '1997-06',
    ethnicity: '汉族',
    politicalStatus: '中共党员',
    partyJoinDate: '2019-05',
    hometown: '浙江杭州',
    hukou: '上海集体户',
    maritalStatus: '未婚',
    awardsPunishments: '省级优秀毕业生',
    familyMembers: '父/母（国企退休）',
    phone: '+49 170 1234 5678',
    email: 'zhixing.chen@example.com',
    city: 'Berlin',
    address: 'Friedrichstraße 123, 10117 Berlin',
    idCard: '33010619970615001X',
    xing: 'xing.com/profile/Zhixing_Chen',
    academicTitle: 'Dr. rer. nat.',
    noticePeriod: '3 Monate',
    workPermit: 'EU Blue Card',
    permisB: 'Permis B',
    alternanceRhythm: '3 semaines entreprise / 1 semaine école',
    avatarUrl: '/images/avatars/tech-m.webp',
    extraImages: [{ caption: 'Certificate', url: '/i/abc123456789.webp' }],
  }

  it('serializes localized headers for en/de/fr/ja/ko with ZERO leaked Chinese labels and round-trips cleanly', () => {
    const enMd = serializeMasterProfileToHeaderMd(
      {
        ...emptyMasterProfile(),
        name: 'Alex Rivera',
        phone: '+1 415-555-0199',
        email: 'alex@example.com',
        city: 'San Francisco, CA',
        workPermit: 'US Citizen',
        noticePeriod: '2 weeks',
        avatarUrl: '/images/avatars/tech-m.webp',
        extraImages: [{ caption: 'AWS Cert', url: '/i/1234567890ab.webp' }],
      },
      'en',
    )
    expect(enMd).toContain('Phone: +1 415-555-0199')
    expect(enMd).toContain('Email: alex@example.com')
    expect(enMd).toContain('City: San Francisco, CA')
    expect(enMd).toContain('Work Auth: US Citizen')
    expect(enMd).toContain('### Attachments')
    expect(enMd).not.toMatch(/[\u4e00-\u9fff]/)

    const parsedEn = parseHeaderMdToProfile(enMd)
    expect(parsedEn.phone).toBe('+1 415-555-0199')
    expect(parsedEn.email).toBe('alex@example.com')
    expect(parsedEn.city).toBe('San Francisco, CA')
    expect(parsedEn.workPermit).toBe('US Citizen')
    expect(parsedEn.noticePeriod).toBe('2 weeks')
    expect(parsedEn.avatarUrl).toBe('/images/avatars/tech-m.webp')

    const deMd = serializeMasterProfileToHeaderMd(
      {
        ...emptyMasterProfile(),
        name: 'Lukas Weber',
        academicTitle: 'Dr. rer. nat.',
        city: 'München',
        noticePeriod: '3 Monate',
        workPermit: 'Unbefristet',
        xing: 'xing.com/profile/Lukas_Weber',
        avatarUrl: '/images/avatars/tech-m.webp',
      },
      'de',
    )
    expect(deMd).toContain('Wohnort: München')
    expect(deMd).toContain('Kündigungsfrist: 3 Monate')
    expect(deMd).toContain('Arbeitserlaubnis: Unbefristet')
    expect(deMd).toContain(':xing: xing.com/profile/Lukas_Weber')
    expect(deMd).toContain('![Profilfoto]')
    expect(deMd).not.toMatch(/[\u4e00-\u9fff]/)
    const parsedDe = parseHeaderMdToProfile(deMd)
    expect(parsedDe.city).toBe('München')
    expect(parsedDe.noticePeriod).toBe('3 Monate')
    expect(parsedDe.workPermit).toBe('Unbefristet')
    expect(parsedDe.xing).toBe('xing.com/profile/Lukas_Weber')
    expect(parsedDe.academicTitle).toBe('Dr. rer. nat.')

    const frMd = serializeMasterProfileToHeaderMd(
      {
        ...emptyMasterProfile(),
        name: 'Camille Laurent',
        city: 'Paris',
        permisB: 'Permis B',
        alternanceRhythm: '3 sem. / 1 sem.',
        avatarUrl: '/images/avatars/campus-f.webp',
      },
      'fr',
    )
    expect(frMd).toContain('Ville: Paris')
    expect(frMd).toContain('Permis B: Permis B')
    expect(frMd).toContain("Rythme d'alternance: 3 sem. / 1 sem.")
    expect(frMd).toContain('![Photo de profil]')
    expect(frMd).not.toMatch(/[\u4e00-\u9fff]/)
    const parsedFr = parseHeaderMdToProfile(frMd)
    expect(parsedFr.city).toBe('Paris')
    expect(parsedFr.permisB).toBe('Permis B')
    expect(parsedFr.alternanceRhythm).toBe('3 sem. / 1 sem.')

    const jaMd = serializeMasterProfileToHeaderMd(
      {
        ...emptyMasterProfile(),
        name: '佐藤 健',
        city: '東京都渋谷区',
        birthDate: '1996年5月10日',
        avatarUrl: '/images/avatars/tech-m.webp',
      },
      'ja',
    )
    expect(jaMd).toContain('現住所: 東京都渋谷区')
    expect(jaMd).toContain('生年月日: 1996年5月10日')
    expect(jaMd).not.toContain('现居城市')
    expect(jaMd).not.toContain('个人头像')

    const koMd = serializeMasterProfileToHeaderMd(
      {
        ...emptyMasterProfile(),
        name: '김도윤',
        city: '서울특별시 강남구',
        birthDate: '1995.03.12',
        avatarUrl: '/images/avatars/tech-m.webp',
      },
      'ko',
    )
    expect(koMd).toContain('거주지: 서울특별시 강남구')
    expect(koMd).toContain('생년월일: 1995.03.12')
    expect(koMd).not.toMatch(/[\u4e00-\u9fff]/)
  })

  it('projects profile safely per scenario (Western EEOC, CN Public Sector, EU GDPR) without mutating input', () => {
    const snapshotBefore = JSON.stringify(richProfile)

    const usUk = projectProfileForScenario(richProfile, 'global-us-uk', 'en')
    expect(usUk.idCard).toBe('')
    expect(usUk.address).toBe('')
    expect(usUk.gender).toBe('')
    expect(usUk.birthDate).toBe('')
    expect(usUk.ethnicity).toBe('')
    expect(usUk.hometown).toBe('')
    expect(usUk.hukou).toBe('')
    expect(usUk.politicalStatus).toBe('')
    expect(usUk.partyJoinDate).toBe('')
    expect(usUk.maritalStatus).toBe('')
    expect(usUk.awardsPunishments).toBe('')
    expect(usUk.familyMembers).toBe('')
    expect(usUk.avatarUrl).toBe('')
    expect(usUk.email).toBe('zhixing.chen@example.com')

    const civil = projectProfileForScenario(richProfile, 'public-sector', 'zh')
    expect(civil.politicalStatus).toBe('中共党员')
    expect(civil.partyJoinDate).toBe('2019-05')
    expect(civil.ethnicity).toBe('汉族')
    expect(civil.hometown).toBe('浙江杭州')
    expect(civil.awardsPunishments).toBe('省级优秀毕业生')
    expect(civil.avatarUrl).toBe('/images/avatars/tech-m.webp')
    expect(civil.idCard).toBe('')
    expect(civil.address).toBe('')

    const euDe = projectProfileForScenario(richProfile, 'global-eu-apac', 'de')
    expect(euDe.workPermit).toBe('EU Blue Card')
    expect(euDe.noticePeriod).toBe('3 Monate')
    expect(euDe.permisB).toBe('Permis B')
    expect(euDe.alternanceRhythm).toContain('3 semaines')
    expect(euDe.xing).toBe('xing.com/profile/Zhixing_Chen')
    expect(euDe.academicTitle).toBe('Dr. rer. nat.')
    expect(euDe.idCard).toBe('')
    expect(euDe.politicalStatus).toBe('')
    expect(euDe.ethnicity).toBe('')
    expect(euDe.hukou).toBe('')

    // Pure function guarantee: input untouched
    expect(JSON.stringify(richProfile)).toBe(snapshotBefore)
  })

  it('anonymizes PII, avatars, and optionally companies while preserving exact line count and CVMD structure', () => {
    const zhMd = [
      '::: header',
      '::: cols 78L 22R',
      '# 张伟明',
      ':phone: 139-8765-4321 · :email: zhangwm@realmail.cn · :wechat: zwm_real88 · QQ：987654321',
      ':github: github.com/zhangweiming · :linkedin: linkedin.com/in/zhangweiming',
      '家庭地址：上海市浦东新区张江路 188 号 3 栋 402 · 身份证号：32010219960415123X',
      '|||',
      '![个人头像](/images/avatars/tech-m.webp)',
      ':::',
      ':::',
      '',
      '## 工作经历',
      '{70L 30R} **字节跳动** · 高级后端工程师 || 2022.06 – 2025.08',
      '- 负责阿里云与腾讯混合云网关迁移，吞吐提升 45%，延迟降低 38%。',
    ].join('\n')

    const res = anonymizeResumeMarkdown(zhMd, {
      locale: 'zh',
      generalizeCompanies: true,
      hideAvatar: true,
    })

    // Exact line count and CVMD structure preserved
    expect(res.contentMd.split('\n')).toHaveLength(zhMd.split('\n').length)
    expect(res.contentMd).toContain('::: header')
    expect(res.contentMd).toContain('::: cols 78L 22R')
    expect(res.contentMd).toContain('{70L 30R}')

    // PII scrubbed cleanly
    expect(res.contentMd).toContain('# 林知夏')
    expect(res.contentMd).not.toContain('张伟明')
    expect(res.contentMd).toContain('138-****-0000')
    expect(res.contentMd).not.toContain('139-8765-4321')
    expect(res.contentMd).toContain('candidate@notecv.example')
    expect(res.contentMd).not.toContain('zhangwm@realmail.cn')
    expect(res.contentMd).not.toContain('zwm_real88')
    expect(res.contentMd).not.toContain('987654321')
    expect(res.contentMd).toContain('github.com/candidate')
    expect(res.contentMd).toContain(':linkedin: linkedin.com/in/candidate')
    expect(res.contentMd).not.toContain('32010219960415123X')
    expect(res.contentMd).not.toContain('张江路 188 号')
    expect(res.contentMd).toContain('家庭地址：[地址已脱敏] · 身份证号：110101-XXXX-0000')
    expect(res.contentMd).toContain('![个人头像](/images/avatar-placeholder.svg)')

    // Companies generalized & dates untouched
    expect(res.contentMd).toContain('[某头部互联网大厂]')
    expect(res.contentMd).not.toContain('字节跳动')
    expect(res.contentMd).toContain('2022.06 – 2025.08')
    expect(res.replacements.length).toBeGreaterThanOrEqual(8)

    // English + international phone + Goldman Sachs / Google / McKinsey
    const enMd = [
      '# Sarah Jenkins',
      '+1 (415) 890-1234 | sarah.jenkins@corp.io | linkedin.com/in/sjenkins',
      '742 Evergreen Terrace, San Francisco, CA',
      '## Experience',
      '- Senior Quant at Goldman Sachs and Google, advising McKinsey clients on metadata pipelines.',
    ].join('\n')

    const enRes = anonymizeResumeMarkdown(enMd, {
      locale: 'en',
      generalizeCompanies: true,
    })
    expect(enRes.contentMd).toContain('# Alex Rivera')
    expect(enRes.contentMd).toContain('+1 (555) 010-0199')
    expect(enRes.contentMd).toContain('candidate@notecv.example')
    expect(enRes.contentMd).toContain('[Leading Investment Bank]')
    expect(enRes.contentMd).toContain('[Top-Tier Tech Company]')
    expect(enRes.contentMd).toContain('[Leading Consulting Firm]')
    // Word boundary safety: "metadata" must NOT be falsely replaced by Meta!
    expect(enRes.contentMd).toContain('metadata pipelines')
    expect(enRes.contentMd).not.toContain('742 Evergreen Terrace')

    // Locale-specific pseudonyms
    expect(anonymizeResumeMarkdown('# 山田 太郎', { locale: 'ja' }).contentMd).toBe('# 佐藤 健')
    expect(anonymizeResumeMarkdown('# 박지훈', { locale: 'ko' }).contentMd).toBe('# 김도윤')
    expect(anonymizeResumeMarkdown('# Hans Müller', { locale: 'de' }).contentMd).toBe('# Lukas Weber')
    expect(anonymizeResumeMarkdown('# Jean Dupont', { locale: 'fr' }).contentMd).toBe('# Camille Laurent')
  })
})

describe('Phase 0A: shared/mth/icons distinct academic & regional glyphs', () => {
  it('renders distinct SVG icons for orcid, scholar, arxiv, doi, xing, qiita, zenn, velog', () => {
    const newIcons = ['orcid', 'scholar', 'arxiv', 'doi', 'xing', 'qiita', 'zenn', 'velog'] as const
    const rendered = new Map<string, string>()

    for (const name of newIcons) {
      expect(ICON_NAME_SET.has(name), `${name} missing from ICON_NAME_SET`).toBe(true)
      expect(resolveIconGlyphKey(name)).toBe(name)
      const svg = renderInlineSvgIcon(name)
      expect(svg).toContain('<svg')
      expect(svg).toContain('viewBox="0 0 24 24"')
      expect(svg).toContain('currentColor')
      rendered.set(name, svg)
    }

    // scholar, orcid, and school must NEVER render identical SVGs
    const schoolSvg = renderInlineSvgIcon('school')
    expect(rendered.get('scholar')).not.toBe(schoolSvg)
    expect(rendered.get('orcid')).not.toBe(schoolSvg)
    expect(rendered.get('scholar')).not.toBe(rendered.get('orcid'))

    // All 8 new icons must be pairwise distinct
    expect(new Set(rendered.values()).size).toBe(newIcons.length)

    // Gallery exposes them cleanly
    const galleryNames = new Set(ICON_GALLERY_ITEMS.map(it => it.name))
    for (const name of newIcons) {
      expect(galleryNames.has(name), `${name} missing from ICON_GALLERY_ITEMS`).toBe(true)
    }
  })
})

describe('Phase 0A: atsAnalyzer Unicode DE/FR tokenization, Anti-AI-Slop & visual ATS risk checks', () => {
  it('preserves German & French accented words without mid-word truncation and filters DE/FR stopwords', () => {
    expect(DE_STOP_WORDS.has('für')).toBe(true)
    expect(DE_STOP_WORDS.has('und')).toBe(true)
    expect(FR_STOP_WORDS.has('pour')).toBe(true)
    expect(FR_STOP_WORDS.has('avec')).toBe(true)

    const deResume = `# Lukas Weber
lukas@example.de · +49 170 0000 1111

## Berufserfahrung
- Entwicklung von Lösungen für Künstliche Intelligenz und Datenschutz mit Kubernetes (Latenz -40%, Kosten -25%, 99,99% SLA).

## Studium
- TU München — Informatik`

    const deJd =
      'Wir suchen eine Führungskraft mit Erfahrung für Künstliche Intelligenz, Datenschutz, Übersetzung und Größe sowie Kubernetes mit einem starken Team.'

    const deReport = analyzeResumeAts(deResume, { jd: deJd })
    const deMatched = deReport.jdMatch!.matched.map(s => s.toLowerCase())
    const deMissing = deReport.jdMatch!.missing.map(s => s.toLowerCase())

    expect(deMatched).toContain('künstliche')
    expect(deMatched).toContain('datenschutz')
    expect(deMatched).toContain('kubernetes')
    expect(deMissing).toContain('übersetzung')
    expect(deMissing).toContain('führungskraft')
    // Must NEVER slice accented words into fragments like "hrungskraft" or "bersetzung"
    expect(deMissing).not.toContain('hrungskraft')
    expect(deMissing).not.toContain('bersetzung')
    expect(deMissing).not.toContain('und')
    expect(deMissing).not.toContain('für')
    expect(deMissing).not.toContain('mit')

    const frResume = `# Camille Laurent
camille@example.fr · +33 6 12 34 56 78

## Expériences Professionnelles
- Conception d'architectures Sécurité et Réseau sur PostgreSQL (+45% débit, -30% latence, 120 000 utilisateurs).

## Formation
- École Polytechnique`

    const frJd =
      "Nous recherchons un ingénieur pour concevoir des systèmes avec Sécurité, Réseau, Résilience et Écosystème dans votre équipe."

    const frReport = analyzeResumeAts(frResume, { jd: frJd })
    const frMatched = frReport.jdMatch!.matched.map(s => s.toLowerCase())
    const frMissing = frReport.jdMatch!.missing.map(s => s.toLowerCase())

    expect(frMatched).toContain('sécurité')
    expect(frMatched).toContain('réseau')
    expect(frMissing).toContain('résilience')
    expect(frMissing).toContain('écosystème')
    // Must NEVER truncate French accented words or flag stopwords
    expect(frMissing).not.toContain('curit')
    expect(frMissing).not.toContain('pour')
    expect(frMissing).not.toContain('avec')
    expect(frMissing).not.toContain('dans')
    expect(frMissing).not.toContain('nous')
  })

  it('flags Unicode skill dot/star bars, AI slop clichés, dual-column/table layouts, and excessive bolding', () => {
    const riskyEnMd = `# Alex Rivera
alex@example.com

## Experience
::: cols 35L 65R
- **Spearheaded** **cross-functional** **synergized** **cloud** delivery, **leveraged** AI to **delve** into results-driven workflows (passionate builder).
- **Orchestrated** **40%** **faster** **deploys** with **99.9%** **uptime** and **$2M** savings.
|||
### Skills
TypeScript ●●●●○
Kubernetes ★★★★☆
Rust ▓▓▓▒▒
:::

## Education
MIT — B.S. Computer Science`

    const enReport = analyzeResumeAts(riskyEnMd)
    expect(enReport.dotBarCount).toBe(3)
    expect(enReport.checks.find(c => c.id === 'skill-dot-bars')?.status).toBe('fail')

    expect(enReport.aiSlopFlags.length).toBeGreaterThanOrEqual(6)
    expect(enReport.aiSlopFlags.join(' ').toLowerCase()).toContain('spearheaded')
    expect(enReport.aiSlopFlags.join(' ').toLowerCase()).toContain('orchestrated')
    expect(enReport.aiSlopFlags.join(' ').toLowerCase()).toContain('synergized')
    expect(enReport.aiSlopFlags.join(' ').toLowerCase()).toContain('leveraged')
    expect(enReport.aiSlopFlags.join(' ').toLowerCase()).toContain('results-driven')
    expect(enReport.aiSlopFlags.join(' ').toLowerCase()).toContain('delve')
    expect(enReport.aiSlopFlags.join(' ').toLowerCase()).toContain('passionate')
    expect(enReport.checks.find(c => c.id === 'ai-slop')?.status).toBe('warn')

    const layoutCheck = enReport.checks.find(c => c.id === 'layout-ats-risk')
    expect(layoutCheck?.status).toBe('warn')
    expect(layoutCheck?.labelEn).toContain('One-Source Dual Export')

    expect(enReport.checks.find(c => c.id === 'bold-overuse')?.status).toBe('warn')
    expect(enReport.avgBoldPerBullet).toBeGreaterThan(2.5)

    // Chinese AI Slop thresholds: 赋能/抓手/闭环 always, 主导 >= 4, 零差错/零事故 >= 2 + Markdown table detection
    const riskyZhMd = `# 林知夏
lin@example.cn

## 工作经历
- 主导核心中台建设，赋能业务团队形成增长抓手与商业闭环，实现零差错上线。
- 主导多端架构重构，主导全链路监控落地，主导灾备演练达成全年零事故（QPS +60%，成本 -35%，延迟 -40%）。

## 技能矩阵
| 技能 | 熟练度 |
| --- | --- |
| Go | 精通 |`

    const zhReport = analyzeResumeAts(riskyZhMd)
    expect(zhReport.aiSlopFlags).toContain('赋能')
    expect(zhReport.aiSlopFlags).toContain('抓手')
    expect(zhReport.aiSlopFlags).toContain('闭环')
    expect(zhReport.aiSlopFlags.some(f => f.startsWith('主导'))).toBe(true)
    expect(zhReport.aiSlopFlags.some(f => f.startsWith('零差错/零事故'))).toBe(true)
    expect(zhReport.hasMultiColumnOrTable).toBe(true)
    expect(zhReport.checks.find(c => c.id === 'layout-ats-risk')?.status).toBe('warn')

    // Below-threshold Chinese usage (主导 ×2, 零事故 ×1) should NOT falsely trigger those threshold flags
    const cleanZhMd = `# 林知夏
lin@example.cn

## 工作经历
- 主导订单网关性能优化，P99 延迟降低 45%，全年零事故。
- 主导结算对账系统升级，日均处理 300 万笔交易，成本降低 28%。

## 教育背景
- 浙江大学 计算机科学`

    const cleanZhReport = analyzeResumeAts(cleanZhMd)
    expect(cleanZhReport.aiSlopFlags).toEqual([])
    expect(cleanZhReport.dotBarCount).toBe(0)
    expect(cleanZhReport.hasMultiColumnOrTable).toBe(false)
  })
})
