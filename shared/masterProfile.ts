// 大简历个人档案（通用名片头）双向解析、CVMD 1.0 合成、摘要与派生脱敏工具（前后端 / MCP 共用，不含求职意向）

export interface MasterProfileImage {
  caption: string
  url: string
}

export interface MasterProfileCustomField {
  label: string
  value: string
}

export interface MasterProfileData {
  // 基础身份与学历
  name: string
  englishName: string
  gender: string
  birthDate: string
  ethnicity: string
  politicalStatus: string
  hometown: string
  hukou: string
  maritalStatus: string
  healthStatus: string
  experienceYears: string
  highestDegree: string
  graduationSchool: string
  major: string
  professionalTitle: string
  // 联系方式、地址与证件
  phone: string
  email: string
  wechat: string
  qq: string
  city: string
  postalCode: string
  visaStatus: string
  address: string
  emergencyContact: string
  idCard: string
  // 学术与科研档案
  researchInterests: string
  labAffiliation: string
  googleScholar: string
  orcid: string
  researchGate: string
  languageScores: string
  // 主页、代码与作品集
  github: string
  website: string
  linkedin: string
  portfolio: string
  // 头像、附件图片与自定义扩展字段
  avatarUrl: string
  extraImages: MasterProfileImage[]
  customFields: MasterProfileCustomField[]
  // 欧洲 / 跨国与体制内扩展字段（向后兼容可选）
  xing?: string
  academicTitle?: string
  noticePeriod?: string
  workPermit?: string
  permisB?: string
  alternanceRhythm?: string
  partyJoinDate?: string
  awardsPunishments?: string
  familyMembers?: string
}

export type MasterProfile = MasterProfileData

export const POLITICAL_STATUS_PRESETS = ['中共党员', '中共预备党员', '共青团员', '群众', '民主党派'] as const

export const DEGREE_PRESETS = ['本科', '硕士研究生', '博士研究生', '博士后', '大专'] as const

export const CUSTOM_FIELD_PRESETS: ReadonlyArray<{ label: string; placeholder: string }> = [
  { label: '到岗时间', placeholder: '随时到岗 / 1 个月内' },
  { label: '驾照类型', placeholder: 'C1' },
  { label: '计算机等级', placeholder: '全国计算机二级 / 软考中级' },
  { label: '兵役情况', placeholder: '已退伍 / 未服兵役' },
  { label: '个人座右铭', placeholder: '一句话简介或个人特质' },
]

export function emptyMasterProfile(): MasterProfileData {
  return {
    name: '',
    englishName: '',
    gender: '',
    birthDate: '',
    ethnicity: '',
    politicalStatus: '',
    hometown: '',
    hukou: '',
    maritalStatus: '',
    healthStatus: '',
    experienceYears: '',
    highestDegree: '',
    graduationSchool: '',
    major: '',
    professionalTitle: '',
    phone: '',
    email: '',
    wechat: '',
    qq: '',
    city: '',
    postalCode: '',
    visaStatus: '',
    address: '',
    emergencyContact: '',
    idCard: '',
    researchInterests: '',
    labAffiliation: '',
    googleScholar: '',
    orcid: '',
    researchGate: '',
    languageScores: '',
    github: '',
    website: '',
    linkedin: '',
    portfolio: '',
    avatarUrl: '',
    extraImages: [],
    customFields: [],
    xing: '',
    academicTitle: '',
    noticePeriod: '',
    workPermit: '',
    permisB: '',
    alternanceRhythm: '',
    partyJoinDate: '',
    awardsPunishments: '',
    familyMembers: '',
  }
}

const IMAGE_RE = /!\[([^\]]*)\]\(([^\s)]+)\)/g

function cleanCell(v: string | undefined): string {
  return (v || '').replace(/[\r\n]+/g, ' ').trim()
}

function isAvatarAltOrUrl(alt: string, url: string): boolean {
  const a = alt.trim()
  const u = url.trim()
  return (
    a === '个人头像' ||
    a.includes('头像') ||
    a.includes('頭像') ||
    a.includes('証明写真') ||
    a.includes('顔写真') ||
    a.includes('증명사진') ||
    a.includes('프로필 사진') ||
    /avatar|profile\s*photo|headshot|profilfoto|bewerbungsfoto|photo\s+de\s+profil|portrait/i.test(a) ||
    /\/images\/avatar-placeholder\.svg$/i.test(u) ||
    /^\/images\/avatars\/[a-z0-9_-]+\.(?:webp|png|jpe?g|svg)$/i.test(u)
  )
}

function formatLinkToken(icon: string, raw: string): string {
  const v = cleanCell(raw)
  if (!v) return ''
  return `${icon} ${v}`
}

function stripMdLink(raw: string): string {
  const m = raw.trim().match(/^\[([^\]]+)\]\(([^)]+)\)$/)
  if (!m) return raw.trim()
  const label = m[1].trim()
  const href = m[2].trim()
  return /\./.test(label) ? label : href
}

function escapeMdAsterisks(v: string): string {
  return v.replace(/\\?\*/g, '\\*')
}

function unescapeMdAsterisks(v: string): string {
  return v.replace(/\\\*/g, '*')
}

type ProfileLocaleKey = 'zh' | 'zh-TW' | 'en' | 'de' | 'fr' | 'ja' | 'ko'

interface ProfileHeaderLabels {
  sep: string
  includeContactLabels: boolean
  gender: string
  birthDate: string
  ethnicity: string
  politicalStatus: string
  partyJoinDate: string
  hometown: string
  hukou: string
  maritalStatus: string
  healthStatus: string
  highestDegree: string
  graduationSchool: string
  major: string
  experienceYears: string
  professionalTitle: string
  academicTitle: string
  phone: string
  email: string
  qq: string
  city: string
  postalCode: string
  visaStatus: string
  workPermit: string
  noticePeriod: string
  permisB: string
  alternanceRhythm: string
  address: string
  emergencyContact: string
  idCard: string
  researchInterests: string
  labAffiliation: string
  languageScores: string
  googleScholar: string
  orcid: string
  researchGate: string
  portfolio: string
  awardsPunishments: string
  familyMembers: string
  avatarAlt: string
  unnamed: string
  defaultImgCaption: string
  attachmentsHeading: string
}

const PROFILE_HEADER_LABELS: Readonly<Record<ProfileLocaleKey, ProfileHeaderLabels>> = {
  zh: {
    sep: '：',
    includeContactLabels: false,
    gender: '性别',
    birthDate: '出生年月',
    ethnicity: '民族',
    politicalStatus: '政治面貌',
    partyJoinDate: '入党时间',
    hometown: '籍贯',
    hukou: '户口所在地',
    maritalStatus: '婚姻状况',
    healthStatus: '健康状况',
    highestDegree: '最高学历',
    graduationSchool: '毕业院校',
    major: '专业',
    experienceYears: '工作年限',
    professionalTitle: '职称资格',
    academicTitle: '学术头衔',
    phone: '手机',
    email: '邮箱',
    qq: 'QQ',
    city: '现居城市',
    postalCode: '邮编',
    visaStatus: '签证许可',
    workPermit: '工作许可',
    noticePeriod: '到岗时间',
    permisB: '驾驶证',
    alternanceRhythm: '校企交替节奏',
    address: '家庭地址',
    emergencyContact: '紧急联系人',
    idCard: '身份证号',
    researchInterests: '研究方向',
    labAffiliation: '所属实验室/导师',
    languageScores: '外语与标化',
    googleScholar: 'Google Scholar',
    orcid: 'ORCID',
    researchGate: 'ResearchGate/DBLP',
    portfolio: '作品集',
    awardsPunishments: '奖惩情况',
    familyMembers: '家庭成员',
    avatarAlt: '个人头像',
    unnamed: '未命名档案',
    defaultImgCaption: '个人图片',
    attachmentsHeading: '### 个人图片与附件',
  },
  'zh-TW': {
    sep: '：',
    includeContactLabels: false,
    gender: '性別',
    birthDate: '出生年月',
    ethnicity: '族群',
    politicalStatus: '政治面貌',
    partyJoinDate: '入黨時間',
    hometown: '籍貫',
    hukou: '戶籍地',
    maritalStatus: '婚姻狀況',
    healthStatus: '健康狀況',
    highestDegree: '最高學歷',
    graduationSchool: '畢業院校',
    major: '主修專業',
    experienceYears: '工作年資',
    professionalTitle: '專業職稱',
    academicTitle: '學術頭銜',
    phone: '電話',
    email: '電子郵箱',
    qq: 'QQ',
    city: '現居城市',
    postalCode: '郵遞區號',
    visaStatus: '簽證狀態',
    workPermit: '工作許可',
    noticePeriod: '可到職時間',
    permisB: '駕駛證',
    alternanceRhythm: '產學交替節奏',
    address: '聯絡地址',
    emergencyContact: '緊急聯絡人',
    idCard: '身分證字號',
    researchInterests: '研究方向',
    labAffiliation: '所屬實驗室/指導教授',
    languageScores: '語言檢定',
    googleScholar: 'Google Scholar',
    orcid: 'ORCID',
    researchGate: 'ResearchGate/DBLP',
    portfolio: '作品集',
    awardsPunishments: '獎懲紀錄',
    familyMembers: '家庭成員',
    avatarAlt: '個人頭像',
    unnamed: '未命名檔案',
    defaultImgCaption: '個人圖片',
    attachmentsHeading: '### 個人圖片與附件',
  },
  en: {
    sep: ': ',
    includeContactLabels: true,
    gender: 'Gender',
    birthDate: 'DOB',
    ethnicity: 'Ethnicity',
    politicalStatus: 'Affiliation',
    partyJoinDate: 'Join Date',
    hometown: 'Hometown',
    hukou: 'Registration',
    maritalStatus: 'Marital Status',
    healthStatus: 'Health',
    highestDegree: 'Degree',
    graduationSchool: 'University',
    major: 'Major',
    experienceYears: 'Experience',
    professionalTitle: 'Title',
    academicTitle: 'Academic Title',
    phone: 'Phone',
    email: 'Email',
    qq: 'QQ',
    city: 'City',
    postalCode: 'Postal Code',
    visaStatus: 'Visa',
    workPermit: 'Work Auth',
    noticePeriod: 'Notice Period',
    permisB: 'Driver License',
    alternanceRhythm: 'Work-Study Rhythm',
    address: 'Address',
    emergencyContact: 'Emergency Contact',
    idCard: 'ID Number',
    researchInterests: 'Research Interests',
    labAffiliation: 'Lab / Advisor',
    languageScores: 'Languages',
    googleScholar: 'Google Scholar',
    orcid: 'ORCID',
    researchGate: 'ResearchGate/DBLP',
    portfolio: 'Portfolio',
    awardsPunishments: 'Honors & Conduct',
    familyMembers: 'Family',
    avatarAlt: 'Profile Avatar',
    unnamed: 'Untitled Profile',
    defaultImgCaption: 'Attachment',
    attachmentsHeading: '### Attachments',
  },
  de: {
    sep: ': ',
    includeContactLabels: true,
    gender: 'Geschlecht',
    birthDate: 'Geburtsdatum',
    ethnicity: 'Herkunft',
    politicalStatus: 'Zugehörigkeit',
    partyJoinDate: 'Beitrittsdatum',
    hometown: 'Geburtsort',
    hukou: 'Meldeort',
    maritalStatus: 'Familienstand',
    healthStatus: 'Gesundheitsstatus',
    highestDegree: 'Abschluss',
    graduationSchool: 'Hochschule',
    major: 'Studienfach',
    experienceYears: 'Berufserfahrung',
    professionalTitle: 'Position',
    academicTitle: 'Akademischer Grad',
    phone: 'Telefon',
    email: 'E-Mail',
    qq: 'QQ',
    city: 'Wohnort',
    postalCode: 'PLZ',
    visaStatus: 'Visum',
    workPermit: 'Arbeitserlaubnis',
    noticePeriod: 'Kündigungsfrist',
    permisB: 'Führerschein',
    alternanceRhythm: 'Dualer Rhythmus',
    address: 'Adresse',
    emergencyContact: 'Notfallkontakt',
    idCard: 'Ausweisnummer',
    researchInterests: 'Forschungsgebiete',
    labAffiliation: 'Institut / Betreuung',
    languageScores: 'Sprachen',
    googleScholar: 'Google Scholar',
    orcid: 'ORCID',
    researchGate: 'ResearchGate/DBLP',
    portfolio: 'Portfolio',
    awardsPunishments: 'Auszeichnungen',
    familyMembers: 'Familie',
    avatarAlt: 'Profilfoto',
    unnamed: 'Unbenanntes Profil',
    defaultImgCaption: 'Anhang',
    attachmentsHeading: '### Anhänge',
  },
  fr: {
    sep: ': ',
    includeContactLabels: true,
    gender: 'Genre',
    birthDate: 'Date de naissance',
    ethnicity: 'Origine',
    politicalStatus: 'Affiliation',
    partyJoinDate: "Date d'adhésion",
    hometown: 'Lieu de naissance',
    hukou: 'Résidence',
    maritalStatus: 'Situation familiale',
    healthStatus: 'Santé',
    highestDegree: 'Diplôme',
    graduationSchool: 'Université',
    major: 'Spécialité',
    experienceYears: 'Expérience',
    professionalTitle: 'Titre',
    academicTitle: 'Titre académique',
    phone: 'Téléphone',
    email: 'E-mail',
    qq: 'QQ',
    city: 'Ville',
    postalCode: 'Code postal',
    visaStatus: 'Visa',
    workPermit: 'Autorisation de travail',
    noticePeriod: 'Préavis',
    permisB: 'Permis B',
    alternanceRhythm: "Rythme d'alternance",
    address: 'Adresse',
    emergencyContact: "Contact d'urgence",
    idCard: "Pièce d'identité",
    researchInterests: 'Axes de recherche',
    labAffiliation: 'Laboratoire',
    languageScores: 'Langues',
    googleScholar: 'Google Scholar',
    orcid: 'ORCID',
    researchGate: 'ResearchGate/DBLP',
    portfolio: 'Portfolio',
    awardsPunishments: 'Distinctions',
    familyMembers: 'Famille',
    avatarAlt: 'Photo de profil',
    unnamed: 'Profil sans titre',
    defaultImgCaption: 'Pièce jointe',
    attachmentsHeading: '### Pièces jointes',
  },
  ja: {
    sep: ': ',
    includeContactLabels: true,
    gender: '性別',
    birthDate: '生年月日',
    ethnicity: '国籍',
    politicalStatus: '所属',
    partyJoinDate: '加入年月',
    hometown: '出身地',
    hukou: '本籍',
    maritalStatus: '配偶者',
    healthStatus: '健康状態',
    highestDegree: '最終学歴',
    graduationSchool: '出身校',
    major: '専攻',
    experienceYears: '経験年数',
    professionalTitle: '資格・職位',
    academicTitle: '学位・称号',
    phone: '電話',
    email: 'メール',
    qq: 'QQ',
    city: '現住所',
    postalCode: '郵便番号',
    visaStatus: '在留資格',
    workPermit: '就労資格',
    noticePeriod: '入社可能時期',
    permisB: '運転免許',
    alternanceRhythm: '勤務形態',
    address: '詳細住所',
    emergencyContact: '緊急連絡先',
    idCard: '身分証番号',
    researchInterests: '研究分野',
    labAffiliation: '所属研究室',
    languageScores: '語学力',
    googleScholar: 'Google Scholar',
    orcid: 'ORCID',
    researchGate: 'ResearchGate/DBLP',
    portfolio: 'ポートフォリオ',
    awardsPunishments: '賞罰',
    familyMembers: '家族構成',
    avatarAlt: '証明写真',
    unnamed: '無題プロフィール',
    defaultImgCaption: '添付画像',
    attachmentsHeading: '### 添付資料',
  },
  ko: {
    sep: ': ',
    includeContactLabels: true,
    gender: '성별',
    birthDate: '생년월일',
    ethnicity: '국적',
    politicalStatus: '소속',
    partyJoinDate: '가입일',
    hometown: '출신지',
    hukou: '등록지',
    maritalStatus: '결혼 여부',
    healthStatus: '건강 상태',
    highestDegree: '최종학력',
    graduationSchool: '출신학교',
    major: '전공',
    experienceYears: '경력',
    professionalTitle: '직함/자격',
    academicTitle: '학위/직함',
    phone: '연락처',
    email: '이메일',
    qq: 'QQ',
    city: '거주지',
    postalCode: '우편번호',
    visaStatus: '비자 상태',
    workPermit: '취업 비자',
    noticePeriod: '입사 가능 시기',
    permisB: '운전면허',
    alternanceRhythm: '근무 형태',
    address: '상세 주소',
    emergencyContact: '비상 연락처',
    idCard: '신분증 번호',
    researchInterests: '연구 분야',
    labAffiliation: '소속 연구실',
    languageScores: '어학 성적',
    googleScholar: 'Google Scholar',
    orcid: 'ORCID',
    researchGate: 'ResearchGate/DBLP',
    portfolio: '포트폴리오',
    awardsPunishments: '상벌사항',
    familyMembers: '가족관계',
    avatarAlt: '증명사진',
    unnamed: '이름 없는 프로필',
    defaultImgCaption: '첨부 이미지',
    attachmentsHeading: '### 첨부 자료',
  },
}

function normalizeProfileLocale(locale?: string): ProfileLocaleKey {
  if (!locale) return 'zh'
  const raw = locale.trim().toLowerCase()
  if (!raw || raw === 'zh' || raw === 'zh-cn' || raw === 'zh-sg') return 'zh'
  if (raw === 'zh-tw' || raw === 'zh-hk' || raw === 'zh-mo' || raw.includes('hant')) return 'zh-TW'
  if (raw === 'de' || raw.startsWith('de-')) return 'de'
  if (raw === 'fr' || raw.startsWith('fr-')) return 'fr'
  if (raw === 'ja' || raw.startsWith('ja-')) return 'ja'
  if (raw === 'ko' || raw.startsWith('ko-')) return 'ko'
  return 'en'
}

/** 将结构化个人档案合成为标准 CVMD 1.0 通用名片头 Markdown（自动适配多语言标签、有/无头像与多张附件图，不带求职意向） */
export function serializeMasterProfileToHeaderMd(profile: MasterProfileData, locale?: string): string {
  const loc = normalizeProfileLocale(locale)
  const L = PROFILE_HEADER_LABELS[loc]
  const kv = (label: string, value: string) => `${label}${L.sep}${value}`

  const lines: string[] = []
  const name = cleanCell(profile.name)
  const englishName = cleanCell(profile.englishName)
  if (name) {
    lines.push(englishName ? `# ${name} (${englishName})` : `# ${name}`)
  } else if (englishName) {
    lines.push(`# ${englishName}`)
  }

  const identityParts: string[] = []
  if (cleanCell(profile.gender)) identityParts.push(kv(L.gender, cleanCell(profile.gender)))
  if (cleanCell(profile.birthDate)) identityParts.push(kv(L.birthDate, cleanCell(profile.birthDate)))
  if (cleanCell(profile.ethnicity)) identityParts.push(kv(L.ethnicity, cleanCell(profile.ethnicity)))
  if (cleanCell(profile.politicalStatus)) identityParts.push(kv(L.politicalStatus, cleanCell(profile.politicalStatus)))
  if (cleanCell(profile.partyJoinDate)) identityParts.push(kv(L.partyJoinDate, cleanCell(profile.partyJoinDate)))
  if (cleanCell(profile.hometown)) identityParts.push(kv(L.hometown, cleanCell(profile.hometown)))
  if (cleanCell(profile.hukou)) identityParts.push(kv(L.hukou, cleanCell(profile.hukou)))
  if (cleanCell(profile.maritalStatus)) identityParts.push(kv(L.maritalStatus, cleanCell(profile.maritalStatus)))
  if (cleanCell(profile.healthStatus)) identityParts.push(kv(L.healthStatus, cleanCell(profile.healthStatus)))
  if (identityParts.length) lines.push(`:user: ${identityParts.join(' · ')}`)

  const eduRoleParts: string[] = []
  if (cleanCell(profile.academicTitle)) eduRoleParts.push(kv(L.academicTitle, cleanCell(profile.academicTitle)))
  if (cleanCell(profile.highestDegree)) eduRoleParts.push(kv(L.highestDegree, cleanCell(profile.highestDegree)))
  if (cleanCell(profile.graduationSchool)) eduRoleParts.push(kv(L.graduationSchool, cleanCell(profile.graduationSchool)))
  if (cleanCell(profile.major)) eduRoleParts.push(kv(L.major, cleanCell(profile.major)))
  if (cleanCell(profile.experienceYears)) eduRoleParts.push(kv(L.experienceYears, cleanCell(profile.experienceYears)))
  if (cleanCell(profile.professionalTitle)) eduRoleParts.push(kv(L.professionalTitle, cleanCell(profile.professionalTitle)))
  if (eduRoleParts.length) lines.push(`:school: ${eduRoleParts.join(' · ')}`)

  const contactParts: string[] = []
  if (cleanCell(profile.phone)) {
    contactParts.push(
      L.includeContactLabels ? `:phone: ${kv(L.phone, cleanCell(profile.phone))}` : `:phone: ${cleanCell(profile.phone)}`,
    )
  }
  if (cleanCell(profile.email)) {
    contactParts.push(
      L.includeContactLabels ? `:email: ${kv(L.email, cleanCell(profile.email))}` : `:email: ${cleanCell(profile.email)}`,
    )
  }
  if (cleanCell(profile.wechat)) contactParts.push(`:wechat: ${cleanCell(profile.wechat)}`)
  if (cleanCell(profile.qq)) contactParts.push(kv(L.qq, cleanCell(profile.qq)))
  if (contactParts.length) lines.push(contactParts.join(' · '))

  const locParts: string[] = []
  if (cleanCell(profile.city)) locParts.push(`:location: ${kv(L.city, cleanCell(profile.city))}`)
  if (cleanCell(profile.postalCode)) locParts.push(kv(L.postalCode, cleanCell(profile.postalCode)))
  if (cleanCell(profile.visaStatus)) locParts.push(kv(L.visaStatus, cleanCell(profile.visaStatus)))
  if (cleanCell(profile.workPermit)) locParts.push(kv(L.workPermit, cleanCell(profile.workPermit)))
  if (cleanCell(profile.noticePeriod)) locParts.push(kv(L.noticePeriod, cleanCell(profile.noticePeriod)))
  if (cleanCell(profile.permisB)) locParts.push(kv(L.permisB, cleanCell(profile.permisB)))
  if (cleanCell(profile.alternanceRhythm)) locParts.push(kv(L.alternanceRhythm, cleanCell(profile.alternanceRhythm)))
  if (cleanCell(profile.address)) locParts.push(`:home: ${kv(L.address, cleanCell(profile.address))}`)
  if (cleanCell(profile.emergencyContact)) locParts.push(kv(L.emergencyContact, cleanCell(profile.emergencyContact)))
  if (cleanCell(profile.idCard)) locParts.push(kv(L.idCard, escapeMdAsterisks(cleanCell(profile.idCard))))
  if (locParts.length) lines.push(locParts.join(' · '))

  const civicExtraParts: string[] = []
  if (cleanCell(profile.awardsPunishments)) civicExtraParts.push(kv(L.awardsPunishments, cleanCell(profile.awardsPunishments)))
  if (cleanCell(profile.familyMembers)) civicExtraParts.push(kv(L.familyMembers, cleanCell(profile.familyMembers)))
  if (civicExtraParts.length) lines.push(civicExtraParts.join(' · '))

  const academicParts: string[] = []
  if (cleanCell(profile.researchInterests)) academicParts.push(kv(L.researchInterests, cleanCell(profile.researchInterests)))
  if (cleanCell(profile.labAffiliation)) academicParts.push(kv(L.labAffiliation, cleanCell(profile.labAffiliation)))
  if (cleanCell(profile.languageScores)) academicParts.push(kv(L.languageScores, cleanCell(profile.languageScores)))
  if (academicParts.length) lines.push(academicParts.join(' · '))

  const academicLinks: string[] = []
  if (cleanCell(profile.googleScholar)) academicLinks.push(kv(L.googleScholar, cleanCell(profile.googleScholar)))
  if (cleanCell(profile.orcid)) academicLinks.push(kv(L.orcid, cleanCell(profile.orcid)))
  if (cleanCell(profile.researchGate)) academicLinks.push(kv(L.researchGate, cleanCell(profile.researchGate)))
  if (academicLinks.length) lines.push(academicLinks.join(' · '))

  const linkParts: string[] = []
  if (cleanCell(profile.github)) linkParts.push(formatLinkToken(':github:', profile.github))
  if (cleanCell(profile.website)) linkParts.push(formatLinkToken(':globe:', profile.website))
  if (cleanCell(profile.linkedin)) linkParts.push(formatLinkToken(':linkedin:', profile.linkedin))
  if (cleanCell(profile.xing)) linkParts.push(formatLinkToken(':xing:', cleanCell(profile.xing)))
  if (cleanCell(profile.portfolio)) linkParts.push(kv(L.portfolio, cleanCell(profile.portfolio)))
  if (linkParts.length) lines.push(linkParts.join(' · '))

  const customParts = (profile.customFields ?? [])
    .map(f => ({ label: cleanCell(f.label), value: cleanCell(f.value) }))
    .filter(f => f.label && f.value)
    .map(f => kv(f.label, f.value))
  if (customParts.length) lines.push(customParts.join(' · '))

  const avatarUrl = cleanCell(profile.avatarUrl)
  const extraImages = (profile.extraImages ?? [])
    .map(img => ({ caption: cleanCell(img.caption) || L.defaultImgCaption, url: cleanCell(img.url) }))
    .filter(img => img.url)

  const blocks: string[] = []
  if (lines.length || avatarUrl) {
    if (avatarUrl) {
      blocks.push(
        '::: header',
        '::: cols 78L 22R',
        ...(lines.length ? lines : [`# ${L.unnamed}`]),
        '|||',
        `![${L.avatarAlt}](${avatarUrl})`,
        ':::',
        ':::',
      )
    } else {
      blocks.push('::: header', ...lines, ':::')
    }
  }

  if (extraImages.length) {
    const imgTokens = extraImages.map(img => `![${img.caption}](${img.url})`)
    const rows: string[] = []
    for (let i = 0; i < imgTokens.length; i += 3) {
      const slice = imgTokens.slice(i, i + 3)
      if (slice.length === 1) rows.push(slice[0])
      else if (slice.length === 2) rows.push(`{50C 50C} ${slice[0]} || ${slice[1]}`)
      else rows.push(`{33C 33C 34C} ${slice[0]} || ${slice[1]} || ${slice[2]}`)
    }
    blocks.push('', L.attachmentsHeading, ...rows)
  }

  return blocks.join('\n').trim()
}

function assignLabeledToken(out: MasterProfileData, token: string): void {
  let t = token.trim()
  if (!t) return

  // 图标前缀识别
  const iconMatch = t.match(/^:([a-z0-9_-]+):\s*(.*)$/i)
  let icon = ''
  if (iconMatch) {
    icon = iconMatch[1].toLowerCase()
    t = iconMatch[2].trim()
  }

  // 剥离「标签：值」（避免误把 http:// 或 https:// URL 拆成标签）
  const kvMatch = /^https?:\/\//i.test(t) ? null : t.match(/^([^：:]{1,28})[：:]\s*(.+)$/)
  const label = kvMatch ? kvMatch[1].trim() : ''
  const labelLower = label.toLowerCase()
  const val = kvMatch ? kvMatch[2].trim() : t

  if (
    icon === 'phone' ||
    icon === 'mobile' ||
    label === '手机号' ||
    label === '手机' ||
    label === '电话' ||
    label === '電話' ||
    label === '연락처' ||
    labelLower === 'phone' ||
    labelLower === 'telefon' ||
    labelLower === 'téléphone'
  ) {
    if (!out.phone) out.phone = val
    return
  }
  if (
    icon === 'email' ||
    icon === 'mail' ||
    label === '邮箱' ||
    label === '电子邮箱' ||
    label === '電子郵箱' ||
    label === 'メール' ||
    label === '이메일' ||
    labelLower === 'email' ||
    labelLower === 'e-mail'
  ) {
    if (!out.email) out.email = stripMdLink(val)
    return
  }
  if (icon === 'wechat' || label === '微信号' || label === '微信' || labelLower === 'wechat') {
    if (!out.wechat) out.wechat = val
    return
  }
  if (labelLower === 'qq' || label === 'QQ号' || label === 'QQ 号' || label === '扣扣') {
    if (!out.qq) out.qq = val
    return
  }
  if (icon === 'github' || labelLower === 'github') {
    if (!out.github) out.github = stripMdLink(val)
    return
  }
  if (icon === 'globe' || icon === 'web' || icon === 'blog' || label === '个人主页' || label === '博客' || label === '网站') {
    if (!out.website) out.website = stripMdLink(val)
    return
  }
  if (icon === 'linkedin' || labelLower === 'linkedin' || label === '领英') {
    if (!out.linkedin) out.linkedin = stripMdLink(val)
    return
  }
  if (icon === 'xing' || labelLower === 'xing') {
    if (!out.xing) out.xing = stripMdLink(val)
    return
  }
  if (label === '作品集' || label === 'ポートフォリオ' || label === '포트폴리오' || labelLower === 'portfolio') {
    if (!out.portfolio) out.portfolio = stripMdLink(val)
    return
  }
  if (labelLower === 'google scholar' || label === '谷歌学术' || label === '学术主页') {
    if (!out.googleScholar) out.googleScholar = stripMdLink(val)
    return
  }
  if (labelLower === 'orcid') {
    if (!out.orcid) out.orcid = stripMdLink(val)
    return
  }
  if (
    label === 'ResearchGate/DBLP' ||
    labelLower === 'researchgate' ||
    labelLower === 'dblp' ||
    labelLower === 'arxiv' ||
    label === '学术档案'
  ) {
    if (!out.researchGate) out.researchGate = stripMdLink(val)
    return
  }
  if (
    label === '研究方向' ||
    label === '科研方向' ||
    label === '学术方向' ||
    label === '研究分野' ||
    label === '연구 분야' ||
    labelLower === 'research interests' ||
    labelLower === 'forschungsgebiete' ||
    labelLower === 'axes de recherche'
  ) {
    if (!out.researchInterests) out.researchInterests = val
    return
  }
  if (
    label === '所属实验室/导师' ||
    label === '所屬實驗室/指導教授' ||
    label === '所属实验室' ||
    label === '课题组' ||
    label === '导师' ||
    label === '所属研究室' ||
    label === '소속 연구실' ||
    labelLower === 'lab / advisor' ||
    labelLower === 'institut / betreuung' ||
    labelLower === 'laboratoire'
  ) {
    if (!out.labAffiliation) out.labAffiliation = val
    return
  }
  if (
    label === '外语与标化' ||
    label === '外语成绩' ||
    label === '语言成绩' ||
    label === '語言檢定' ||
    label === '語学力' ||
    label === '어학 성적' ||
    labelLower === 'languages' ||
    labelLower === 'sprachen' ||
    labelLower === 'langues'
  ) {
    if (!out.languageScores) out.languageScores = val
    return
  }
  if (label === '英文名' || label === '英文名/拼音') {
    if (!out.englishName) out.englishName = val
    return
  }
  if (label === '性别' || label === '性別' || label === '성별' || labelLower === 'gender' || labelLower === 'geschlecht' || labelLower === 'genre') {
    if (!out.gender) out.gender = val
    return
  }
  if (
    label === '出生年月' ||
    label === '出生日期' ||
    label === '生日' ||
    label === '生年月日' ||
    label === '생년월일' ||
    labelLower === 'dob' ||
    labelLower === 'geburtsdatum' ||
    labelLower === 'date de naissance'
  ) {
    if (!out.birthDate) out.birthDate = val
    return
  }
  if (label === '民族' || label === '族群' || label === '国籍' || label === '국적' || labelLower === 'ethnicity' || labelLower === 'herkunft' || labelLower === 'origine') {
    if (!out.ethnicity) out.ethnicity = val
    return
  }
  if (label === '政治面貌' || label === '党派' || label === '所属' || label === '소속' || labelLower === 'affiliation' || labelLower === 'zugehörigkeit') {
    if (!out.politicalStatus) out.politicalStatus = val
    return
  }
  if (
    label === '入党时间' ||
    label === '入黨時間' ||
    label === '加入年月' ||
    label === '가입일' ||
    labelLower === 'join date' ||
    labelLower === 'beitrittsdatum' ||
    labelLower === "date d'adhésion"
  ) {
    if (!out.partyJoinDate) out.partyJoinDate = val
    return
  }
  if (
    label === '籍贯' ||
    label === '籍貫' ||
    label === '出身地' ||
    label === '출신지' ||
    labelLower === 'hometown' ||
    labelLower === 'geburtsort' ||
    labelLower === 'lieu de naissance'
  ) {
    if (!out.hometown) out.hometown = val
    return
  }
  if (
    label === '户口所在地' ||
    label === '戶籍地' ||
    label === '户籍' ||
    label === '户口' ||
    label === '本籍' ||
    label === '등록지' ||
    labelLower === 'registration' ||
    labelLower === 'meldeort' ||
    labelLower === 'résidence'
  ) {
    if (!out.hukou) out.hukou = val
    return
  }
  if (
    label === '婚姻状况' ||
    label === '婚姻狀況' ||
    label === '婚育状况' ||
    label === '配偶者' ||
    label === '결혼 여부' ||
    labelLower === 'marital status' ||
    labelLower === 'familienstand' ||
    labelLower === 'situation familiale'
  ) {
    if (!out.maritalStatus) out.maritalStatus = val
    return
  }
  if (
    label === '健康状况' ||
    label === '健康狀況' ||
    label === '健康状態' ||
    label === '건강 상태' ||
    labelLower === 'health' ||
    labelLower === 'gesundheitsstatus' ||
    labelLower === 'santé'
  ) {
    if (!out.healthStatus) out.healthStatus = val
    return
  }
  if (
    label === '工作年限' ||
    label === '工作年資' ||
    label === '届别' ||
    label === '工作经验' ||
    label === '経験年数' ||
    label === '경력' ||
    labelLower === 'experience' ||
    labelLower === 'berufserfahrung' ||
    labelLower === 'expérience'
  ) {
    if (!out.experienceYears) out.experienceYears = val
    return
  }
  if (
    label === '学术头衔' ||
    label === '學術頭銜' ||
    label === '学位・称号' ||
    label === '학위/직함' ||
    labelLower === 'academic title' ||
    labelLower === 'akademischer grad' ||
    labelLower === 'titre académique'
  ) {
    if (!out.academicTitle) out.academicTitle = val
    return
  }
  if (
    label === '最高学历' ||
    label === '最高學歷' ||
    label === '学历' ||
    label === '学位' ||
    label === '最終学歴' ||
    label === '최종학력' ||
    labelLower === 'degree' ||
    labelLower === 'abschluss' ||
    labelLower === 'diplôme'
  ) {
    if (!out.highestDegree) out.highestDegree = val
    return
  }
  if (
    label === '毕业院校' ||
    label === '畢業院校' ||
    label === '院校' ||
    label === '出身校' ||
    label === '출신학교' ||
    labelLower === 'university' ||
    labelLower === 'hochschule' ||
    labelLower === 'université'
  ) {
    if (!out.graduationSchool) out.graduationSchool = val
    return
  }
  if (
    label === '专业' ||
    label === '主修專業' ||
    label === '所学专业' ||
    label === '専攻' ||
    label === '전공' ||
    labelLower === 'major' ||
    labelLower === 'studienfach' ||
    labelLower === 'spécialité'
  ) {
    if (!out.major) out.major = val
    return
  }
  if (
    label === '职称资格' ||
    label === '專業職稱' ||
    label === '职称' ||
    label === '执业资格' ||
    label === '資格・職位' ||
    label === '직함/자격' ||
    labelLower === 'title' ||
    labelLower === 'position' ||
    labelLower === 'titre'
  ) {
    if (!out.professionalTitle) out.professionalTitle = val
    return
  }
  if (
    label === '现居城市' ||
    label === '現居城市' ||
    label === '所在城市' ||
    label === '城市' ||
    label === '現住所' ||
    label === '거주지' ||
    labelLower === 'city' ||
    labelLower === 'wohnort' ||
    labelLower === 'ville' ||
    (icon === 'location' && !label)
  ) {
    if (!out.city) out.city = val
    return
  }
  if (
    label === '邮编' ||
    label === '郵遞區號' ||
    label === '邮政编码' ||
    label === '郵便番号' ||
    label === '우편번호' ||
    labelLower === 'postal code' ||
    labelLower === 'plz' ||
    labelLower === 'code postal'
  ) {
    if (!out.postalCode) out.postalCode = val
    return
  }
  if (label === '签证许可' || label === '签证状态' || label === '簽證狀態' || label === '在留資格' || label === '비자 상태' || labelLower === 'visa' || labelLower === 'visum') {
    if (!out.visaStatus) out.visaStatus = val
    return
  }
  if (
    label === '工作许可' ||
    label === '工作許可' ||
    label === '就労資格' ||
    label === '취업 비자' ||
    labelLower === 'work auth' ||
    labelLower === 'work permit' ||
    labelLower === 'arbeitserlaubnis' ||
    labelLower === 'autorisation de travail'
  ) {
    if (!out.workPermit) out.workPermit = val
    return
  }
  if (
    label === '到岗时间' ||
    label === '可到職時間' ||
    label === '入社可能時期' ||
    label === '입사 가능 시기' ||
    labelLower === 'notice period' ||
    labelLower === 'kündigungsfrist' ||
    labelLower === 'préavis'
  ) {
    if (!out.noticePeriod) out.noticePeriod = val
    return
  }
  if (
    label === '驾驶证' ||
    label === '駕駛證' ||
    label === '運転免許' ||
    label === '운전면허' ||
    labelLower === 'permis b' ||
    labelLower === 'driver license' ||
    labelLower === 'führerschein'
  ) {
    if (!out.permisB) out.permisB = val
    return
  }
  if (
    label === '校企交替节奏' ||
    label === '產學交替節奏' ||
    label === '勤務形態' ||
    label === '근무 형태' ||
    labelLower === "rythme d'alternance" ||
    labelLower === 'work-study rhythm' ||
    labelLower === 'dualer rhythmus'
  ) {
    if (!out.alternanceRhythm) out.alternanceRhythm = val
    return
  }
  if (
    label === '奖惩情况' ||
    label === '獎懲紀錄' ||
    label === '賞罰' ||
    label === '상벌사항' ||
    labelLower === 'honors & conduct' ||
    labelLower === 'auszeichnungen' ||
    labelLower === 'distinctions'
  ) {
    if (!out.awardsPunishments) out.awardsPunishments = val
    return
  }
  if (
    label === '家庭成员' ||
    label === '家庭成員' ||
    label === '家族構成' ||
    label === '가족관계' ||
    labelLower === 'family' ||
    labelLower === 'familie' ||
    labelLower === 'famille'
  ) {
    if (!out.familyMembers) out.familyMembers = val
    return
  }
  if (
    label === '家庭地址' ||
    label === '家庭住址' ||
    label === '地址' ||
    label === '联系地址' ||
    label === '聯絡地址' ||
    label === '詳細住所' ||
    label === '상세 주소' ||
    labelLower === 'address' ||
    labelLower === 'adresse' ||
    (icon === 'home' && !label)
  ) {
    if (!out.address) out.address = val
    return
  }
  if (
    label === '紧急联系人' ||
    label === '紧急联络人' ||
    label === '緊急聯絡人' ||
    label === '緊急連絡先' ||
    label === '비상 연락처' ||
    labelLower === 'emergency contact' ||
    labelLower === 'notfallkontakt' ||
    labelLower === "contact d'urgence"
  ) {
    if (!out.emergencyContact) out.emergencyContact = val
    return
  }
  if (
    label === '身份证号' ||
    label === '身份证' ||
    label === '身份证号码' ||
    label === '身分證字號' ||
    label === '证件号' ||
    label === '证件号码' ||
    label === '身分証番号' ||
    label === '신분증 번호' ||
    /^id\s*(?:card|number)$/i.test(label) ||
    labelLower === 'ausweisnummer' ||
    labelLower === "pièce d'identité"
  ) {
    if (!out.idCard) out.idCard = unescapeMdAsterisks(val)
    return
  }

  // 兜底：任何自定义「标签：值」无损保留到 customFields（跳过旧版求职意向）
  if (label && val && label !== '求职意向' && label !== '期望岗位') {
    out.customFields.push({ label, value: val })
  }
}

/** 将任意 CVMD 1.0 或旧版 headerMd 反向解析为结构化 MasterProfileData */
export function parseHeaderMdToProfile(headerMd: string): MasterProfileData {
  const out = emptyMasterProfile()
  const raw = (headerMd || '').replace(/\r\n/g, '\n').trim()
  if (!raw) return out

  const lines = raw.split('\n')
  for (const rawLine of lines) {
    let line = rawLine.trim()
    if (!line) continue
    if (/^:::\s*(header|cols\b.*|end)?$/i.test(line) || line === '|||') continue
    if (/^#{2,3}\s*(?:个人图片与附件|個人圖片與附件|Attachments|Anhänge|Pièces jointes|添付資料|첨부 자료)\s*$/i.test(line)) continue

    // 剥离单行多栏前缀 {33C 33C 34C}
    line = line.replace(/^\{[0-9LCRJ\s-]+\}\s*/i, '')

    // 抽取该行图片（头像 vs 其他附件图片）
    const foundImgs = [...line.matchAll(IMAGE_RE)]
    if (foundImgs.length > 0) {
      for (const m of foundImgs) {
        const alt = (m[1] || '').trim()
        const url = (m[2] || '').trim()
        if (!url) continue
        if (!out.avatarUrl && isAvatarAltOrUrl(alt, url)) {
          out.avatarUrl = url
        } else {
          out.extraImages.push({ caption: alt || '个人图片', url })
        }
      }
      const remainder = line.replace(IMAGE_RE, '').replace(/\|\|/g, '').trim()
      if (!remainder) continue
      line = remainder
    }

    // 主标题作为姓名（兼容 "陈知行 (Zhixing Chen)" 双语写法）
    const h1 = line.match(/^#\s+(.+)$/)
    if (h1 && !out.name) {
      const fullTitle = h1[1].trim()
      const enSplit = fullTitle.match(/^(.+?)\s*\(([A-Za-z][A-Za-z0-9\s.'-]{1,40})\)$/)
      if (enSplit) {
        out.name = enSplit[1].trim()
        out.englishName = enSplit[2].trim()
      } else {
        out.name = fullTitle
      }
      continue
    }

    // 去掉行首通用 :user: / :school: 图标后再按「·」或「|」切分
    const strippedPrefix = line.replace(/^:(?:user|school):\s*/i, '')
    const segments = strippedPrefix
      .split(/\s*(?:·|｜|\|\||\s\|\s)\s*/)
      .map(s => s.trim())
      .filter(Boolean)

    for (const seg of segments) {
      assignLabeledToken(out, seg)
    }
  }

  return out
}

/** 折叠态单行个人档案摘要（不出现求职意向） */
export function summarizeMasterProfile(headerMd: string): string {
  const raw = (headerMd || '').trim()
  if (!raw) return ''
  const p = parseHeaderMdToProfile(raw)
  const parts: string[] = []
  if (p.name) parts.push(p.name)
  if (p.gender) parts.push(p.gender)
  if (p.politicalStatus) parts.push(p.politicalStatus)
  if (p.highestDegree) parts.push(p.highestDegree)
  if (p.phone) parts.push(p.phone)
  else if (p.email) parts.push(p.email)
  if (p.city) parts.push(p.city)
  if (p.avatarUrl) parts.push('含头像')
  if (p.extraImages.length > 0) parts.push(`${p.extraImages.length} 张图片`)
  if (parts.length > 0) return parts.join(' · ')
  return raw.split('\n').find(l => l.trim() && !l.trim().startsWith(':::'))?.replace(/^#+\s*/, '').trim() || ''
}

const SENSITIVE_ID_LINE_RE = /(?:·\s*)?(?:身份证号码?|身份证|证件号码?|ID\s*Card)[：:]\s*[0-9Xx\\* -]{6,32}/gi
const SENSITIVE_ADDR_LINE_RE = /(?:·\s*)?(?::home:\s*)?(?:家庭地址|家庭住址|联系地址|详细地址)[：:]\s*[^·\n]+/g
const SENSITIVE_EMERG_LINE_RE = /(?:·\s*)?(?:紧急联系人|紧急联络人)[：:]\s*[^·\n]+/g
const RAW_CN_ID_RE = /\b[1-9]\d{5}(?:19|20)\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])\d{3}[\dXx]\b/g

/** 从大简历派生外部投递简历时，自动脱敏高敏身份信息（身份证号、详细家庭住址、紧急联系人）与母库附件图片集，保留对外联系名片、学术档案、现居城市与头像 */
export function stripSensitiveHeaderForResume(headerMd: string): string {
  const raw = (headerMd || '').trim()
  if (!raw) return ''
  const parsed = parseHeaderMdToProfile(raw)
  const hasStructured =
    Boolean(parsed.name) ||
    Boolean(parsed.phone) ||
    Boolean(parsed.email) ||
    Boolean(parsed.avatarUrl) ||
    Boolean(parsed.idCard) ||
    Boolean(parsed.address) ||
    Boolean(parsed.emergencyContact) ||
    parsed.extraImages.length > 0

  if (hasStructured && (parsed.idCard || parsed.address || parsed.emergencyContact || parsed.extraImages.length > 0)) {
    return serializeMasterProfileToHeaderMd({
      ...parsed,
      idCard: '',
      address: '',
      emergencyContact: '',
      extraImages: [],
      customFields: parsed.customFields.filter(
        f => !/身份证|证件号|家庭地址|家庭住址|紧急联系|id\s*card/i.test(f.label),
      ),
    })
  }

  return raw
    .replace(/\n*###\s*个人图片与附件[\s\S]*$/m, '')
    .replace(SENSITIVE_ID_LINE_RE, '')
    .replace(SENSITIVE_ADDR_LINE_RE, '')
    .replace(SENSITIVE_EMERG_LINE_RE, '')
    .replace(RAW_CN_ID_RE, '[已脱敏]')
    .replace(/\s*·\s*·\s*/g, ' · ')
    .replace(/^\s*·\s*|\s*·\s*$/gm, '')
    .trim()
}

/** 发送至外部 LLM / BYOK 大模型上下文前强制脱敏身份证号、详细家庭住址与紧急联系人，遵守「仅存个人大简历」隐私边界 */
export function redactHeaderForAi(headerMd: string): string {
  return stripSensitiveHeaderForResume(headerMd)
}

/** 按目标求职场景与地区合规规范投影个人档案（纯函数，永不修改原对象） */
export function projectProfileForScenario(
  profile: MasterProfileData,
  scenarioId?: string,
  locale?: string,
): MasterProfileData {
  const sc = (scenarioId || '').trim().toLowerCase()
  const loc = (locale || '').trim().toLowerCase()

  const base: MasterProfileData = {
    ...profile,
    extraImages: [...(profile.extraImages ?? [])],
    customFields: (profile.customFields ?? []).filter(
      f => !/身份证|证件号|家庭地址|家庭住址|紧急联系|id\s*(?:card|number)|ausweisnummer/i.test(f.label),
    ),
    idCard: '',
    address: '',
    emergencyContact: '',
  }

  // 1. 欧洲（德/法 GDPR + 本地职场扩展字段）
  const isEu =
    loc === 'de' ||
    loc.startsWith('de-') ||
    loc === 'fr' ||
    loc.startsWith('fr-') ||
    sc === 'eu' ||
    sc === 'de' ||
    sc === 'fr' ||
    sc.startsWith('eu-') ||
    sc.includes('lebenslauf') ||
    sc.includes('alternance')
  if (isEu) {
    return {
      ...base,
      politicalStatus: '',
      partyJoinDate: '',
      ethnicity: '',
      hukou: '',
      awardsPunishments: '',
      familyMembers: '',
    }
  }

  // 2. 体制内 / 公务员 / 选调生 / 央国企：保留政治面貌、入党时间、民族、籍贯、奖惩与头像，仅剥离身份证号与精确住址
  const isPublicSector =
    sc === 'public-sector' ||
    sc === 'public-civil' ||
    sc === 'public-soe-bank' ||
    sc === 'campus-mgmt-trainee' ||
    sc.startsWith('civil-') ||
    sc.startsWith('soe-')
  if (isPublicSector) {
    return base
  }

  // 3. 欧美出海 / 英文外企 / 西方学术 PhD & CV：遵循 EEOC / 反歧视合规剥离敏感字段（美英同步隐藏头像）
  const isWesternScenario =
    sc === 'overseas' ||
    sc === 'global-us-uk' ||
    sc === 'global-eu-apac' ||
    sc === 'global-overseas-study' ||
    sc === 'academic-phd-apply' ||
    sc === 'academic-cv' ||
    sc === 'phd-academic' ||
    (!sc && (loc === 'en' || loc.startsWith('en-')))
  if (isWesternScenario) {
    const stripPhoto =
      sc === 'global-us-uk' ||
      sc === 'overseas' ||
      sc === 'academic-cv' ||
      sc === 'global-overseas-study' ||
      ((sc === 'academic-phd-apply' || sc === 'phd-academic') && loc !== 'zh' && !loc.startsWith('zh-')) ||
      (!sc && (loc === 'en' || loc.startsWith('en-')))
    return {
      ...base,
      gender: '',
      birthDate: '',
      ethnicity: '',
      hometown: '',
      hukou: '',
      politicalStatus: '',
      partyJoinDate: '',
      maritalStatus: '',
      healthStatus: '',
      awardsPunishments: '',
      familyMembers: '',
      avatarUrl: stripPhoto ? '' : base.avatarUrl,
    }
  }

  // 4. 日韩或其他国内场景：默认仅剥离身份证号、家庭住址与紧急联系人；日韩额外剥离中国大陆特有字段
  if (loc === 'ja' || loc.startsWith('ja-') || loc === 'ko' || loc.startsWith('ko-')) {
    return {
      ...base,
      politicalStatus: '',
      partyJoinDate: '',
      ethnicity: '',
      hukou: '',
    }
  }

  return base
}

export interface AnonymizeOptions {
  locale?: string
  generalizeCompanies?: boolean
  hideAvatar?: boolean
  pseudonym?: string
}

export interface AnonymizeResult {
  contentMd: string
  replacements: string[]
}

const ANON_PSEUDONYMS: Readonly<Record<ProfileLocaleKey, string>> = {
  zh: '林知夏',
  'zh-TW': '林知夏',
  en: 'Alex Rivera',
  ja: '佐藤 健',
  ko: '김도윤',
  de: 'Lukas Weber',
  fr: 'Camille Laurent',
}

interface CompanyRule {
  pattern: RegExp
  zhLabel: string
  enLabel: string
}

const COMPANY_GENERALIZATION_RULES: readonly CompanyRule[] = [
  // Chinese Big Tech (longest first)
  {
    pattern: /(?:字节跳动|抖音集团|腾讯科技|腾讯云|腾讯|阿里巴巴|阿里云|蚂蚁集团|淘天集团|阿里|百度|美团|拼多多|京东科技|京东|快手|小红书|网易|滴滴出行|滴滴|哔哩哔哩|B站|小米|米哈游|携程|华为技术|华为|商汤科技|旷视科技|大疆创新|大疆|比亚迪|蔚来|理想汽车|小鹏汽车)/g,
    zhLabel: '[某头部互联网大厂]',
    enLabel: '[Top-Tier Tech Company]',
  },
  // Chinese Finance & Consulting
  {
    pattern: /(?:中金公司|中信证券|华泰证券|高盛高华|招商银行|工商银行|建设银行|麦肯锡|波士顿咨询|贝恩咨询|普华永道|德勤|安永|毕马威)/g,
    zhLabel: '[某头部金融/咨询机构]',
    enLabel: '[Leading Financial/Consulting Firm]',
  },
  // Global Investment Banks & Hedge Funds
  {
    pattern: /(?<![\p{L}\p{N}/.:-])(?:Goldman Sachs|Morgan Stanley|J\.?P\.?\s*Morgan(?:\s+Chase)?|JPMorgan(?:\s+Chase)?|Citigroup|Bank of America|Barclays|Credit Suisse|Deutsche Bank|BlackRock|Citadel|Jane Street|Two Sigma|Bridgewater)(?![\p{L}\p{N}:]|\.(?:com|org|net|io|cn|dev|ai|de|fr|jp|co)\b)/giu,
    zhLabel: '[某头部国际投行]',
    enLabel: '[Leading Investment Bank]',
  },
  {
    pattern: /(?<![\p{L}\p{N}/.:-])(?:UBS)(?![\p{L}\p{N}:]|\.(?:com|org|net|io|cn|dev|ai|de|fr|jp|co)\b)/gu,
    zhLabel: '[某头部国际投行]',
    enLabel: '[Leading Investment Bank]',
  },
  // Global Consulting & Big 4
  {
    pattern: /(?<![\p{L}\p{N}/.:-])(?:McKinsey\s*&\s*Company|McKinsey|Boston Consulting Group|Bain\s*&\s*Company|PricewaterhouseCoopers|Ernst\s*&\s*Young|Deloitte|Accenture)(?![\p{L}\p{N}:]|\.(?:com|org|net|io|cn|dev|ai|de|fr|jp|co)\b)/giu,
    zhLabel: '[某头部国际咨询机构]',
    enLabel: '[Leading Consulting Firm]',
  },
  {
    pattern: /(?<![\p{L}\p{N}/.:-])(?:BCG|Bain|PwC|EY|KPMG)(?![\p{L}\p{N}:]|\.(?:com|org|net|io|cn|dev|ai|de|fr|jp|co)\b)/gu,
    zhLabel: '[某头部国际咨询机构]',
    enLabel: '[Leading Consulting Firm]',
  },
  // Global Big Tech (safe multi-char or unambiguous case-insensitive; never touches :icon: or domain.com URLs)
  {
    pattern: /(?<![\p{L}\p{N}/.:-])(?:Google DeepMind|Google|Alphabet|Meta Platforms|Facebook|Amazon Web Services|Microsoft|Netflix|NVIDIA|OpenAI|Anthropic|ByteDance|Tencent|Alibaba Cloud|Alibaba|Huawei|Airbnb|LinkedIn|Salesforce|Siemens|Bosch|Databricks|Snowflake|Cloudflare|Shopify|Spotify|SpaceX|TikTok|Rakuten|Mercari|Naver|Kakao|Coupang|Samsung Electronics|Samsung)(?![\p{L}\p{N}:]|\.(?:com|org|net|io|cn|dev|ai|de|fr|jp|co)\b)/giu,
    zhLabel: '[某头部海外科技大厂]',
    enLabel: '[Top-Tier Tech Company]',
  },
  // Case-sensitive short/common-word tech names to avoid false positives (e.g., "meta-analysis", "line", "apple")
  {
    pattern: /(?<![\p{L}\p{N}/.:-])(?:Meta|Amazon|Apple|Stripe|Uber|Oracle|Tesla|SAP|LINE)(?![\p{L}\p{N}:]|\.(?:com|org|net|io|cn|dev|ai|de|fr|jp|co)\b)/gu,
    zhLabel: '[某头部海外科技大厂]',
    enLabel: '[Top-Tier Tech Company]',
  },
]

function inferAnonLocale(md: string, explicitLocale?: string): ProfileLocaleKey {
  if (explicitLocale && explicitLocale.trim()) {
    return normalizeProfileLocale(explicitLocale)
  }
  if (/[\uac00-\ud7af]/.test(md)) return 'ko'
  if (/[\u3040-\u30ff]/.test(md)) return 'ja'
  if (/[\u4e00-\u9fff]/.test(md)) return 'zh'
  if (/\b(?:Berufserfahrung|Lebenslauf|Kündigungsfrist|Studium|Kenntnisse)\b/i.test(md)) return 'de'
  if (/\b(?:Expériences?\s+Professionnelles?|Formation|Compétences|Alternance)\b/i.test(md)) return 'fr'
  return 'en'
}

/** 纯函数简历脱敏引擎：零变异原输入、严格保持 CVMD 栏位与行数不变，用于社区求诊/公开分享/脱敏导出 */
export function anonymizeResumeMarkdown(md: string, opts: AnonymizeOptions = {}): AnonymizeResult {
  const input = String(md || '')
  const loc = inferAnonLocale(input, opts.locale)
  const isZh = loc === 'zh' || loc === 'zh-TW'
  const pseudonym = cleanCell(opts.pseudonym) || ANON_PSEUDONYMS[loc] || 'Alex Rivera'
  const hideAvatar = opts.hideAvatar !== false
  const generalizeCompanies = opts.generalizeCompanies === true

  const replacementSet = new Set<string>()
  const record = (entry: string) => {
    if (entry && !replacementSet.has(entry)) replacementSet.add(entry)
  }

  let originalPrimaryName = ''
  let replacedTopH1 = false

  const lines = input.split('\n')
  const outLines = lines.map(rawLine => {
    let line = rawLine

    // 1. Replace top-level `# Name` with realistic pseudonym (preserving optional ` | Role` or ` — Role` suffix)
    if (!replacedTopH1) {
      const h1Match = line.match(/^(\s*#\s+)(.+?)(\s*)$/)
      if (h1Match) {
        replacedTopH1 = true
        const prefix = h1Match[1]
        const fullTitle = h1Match[2].trim()
        const suffixWs = h1Match[3]
        const roleSplit = fullTitle.match(/^(.+?)(\s+(?:\||—|–)\s+.+)$/)
        const rawName = roleSplit ? roleSplit[1].trim() : fullTitle
        const roleSuffix = roleSplit ? roleSplit[2] : ''
        if (rawName && rawName !== pseudonym) {
          originalPrimaryName = rawName.replace(/\s*\([^)]+\)\s*$/, '').trim()
          line = `${prefix}${pseudonym}${roleSuffix}${suffixWs}`
          record(`name: ${rawName} -> ${pseudonym}`)
        }
      }
    }

    // 2. Hide avatar images while preserving image syntax & layout geometry
    if (hideAvatar && line.includes('![')) {
      line = line.replace(IMAGE_RE, (full, alt: string, url: string) => {
        if (isAvatarAltOrUrl(alt, url) && url !== '/images/avatar-placeholder.svg') {
          record(`avatar: ${url} -> /images/avatar-placeholder.svg`)
          return `![${alt}](/images/avatar-placeholder.svg)`
        }
        return full
      })
    }

    // 3. Mask emails (including mailto links)
    line = line.replace(/mailto:[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/gi, m => {
      if (m.toLowerCase() === 'mailto:candidate@notecv.example') return m
      record(`email: ${m.slice(7)} -> candidate@notecv.example`)
      return 'mailto:candidate@notecv.example'
    })
    line = line.replace(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g, m => {
      if (m.toLowerCase() === 'candidate@notecv.example') return m
      record(`email: ${m} -> candidate@notecv.example`)
      return 'candidate@notecv.example'
    })

    // 4. Mask Chinese 18-digit ID card numbers BEFORE phone regex
    line = line.replace(
      /(?<!\d)[1-9]\d{5}(?:19|20)\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])\d{3}[\dXx](?!\d)/g,
      m => {
        record(`id: ${m} -> 110101-XXXX-0000`)
        return '110101-XXXX-0000'
      },
    )
    line = line.replace(
      /(身份证号码?|身份证|证件号码?|ID\s*(?:Card|Number))([：:]\s*)([0-9A-Za-z\\*-]{8,28})/gi,
      (_m, lbl: string, sep: string, val: string) => {
        if (val === '110101-XXXX-0000') return `${lbl}${sep}${val}`
        record(`id: ${val} -> 110101-XXXX-0000`)
        return `${lbl}${sep}110101-XXXX-0000`
      },
    )

    // 5. Mask Chinese mobile numbers (13x-19x, 11 digits with optional +86/dashes/spaces)
    line = line.replace(/(?<!\d)(?:\+?86[\s-]?)?1[3-9]\d[\s-]?\d{4}[\s-]?\d{4}(?!\d)/g, m => {
      record(`phone: ${m} -> 138-****-0000`)
      return '138-****-0000'
    })

    // 6. Mask international phone numbers (+cc ..., US/CA (xxx) xxx-xxxx or xxx-xxx-xxxx, JP/KR 0x0-xxxx-xxxx)
    line = line.replace(
      /\+\d{1,3}[\s.-]?(?:\(\d{1,4}\)[\s.-]?)?(?:\d[\s.-]?){7,12}\d(?![\d-])/g,
      m => {
        if (m === '+1 (555) 010-0199') return m
        record(`phone: ${m} -> +1 (555) 010-0199`)
        return '+1 (555) 010-0199'
      },
    )
    line = line.replace(
      /(?<![\d-])(?:\(\d{3}\)\s?\d{3}[-\s.]\d{4}|\d{3}[-.]\d{3}[-.]\d{4})(?![\d-])/g,
      m => {
        record(`phone: ${m} -> +1 (555) 010-0199`)
        return '+1 (555) 010-0199'
      },
    )
    line = line.replace(/(?<![\d-])0(?:10|70|80|90)[-\s]?\d{4}[-\s]?\d{4}(?![\d-])/g, m => {
      record(`phone: ${m} -> +1 (555) 010-0199`)
      return '+1 (555) 010-0199'
    })

    // 7. Mask WeChat & QQ handles
    line = line.replace(/(:wechat:\s*)([^\s·|｜,，;；\n]+)/gi, (full, prefix: string, handle: string) => {
      if (handle === 'wechat_candidate') return full
      record(`wechat: ${handle} -> wechat_candidate`)
      return `${prefix}wechat_candidate`
    })
    line = line.replace(/(微信(?:号)?|WeChat)([：:]\s*)([^\s·|｜,，;；\n]+)/gi, (full, lbl: string, sep: string, handle: string) => {
      if (handle === 'wechat_candidate') return full
      record(`wechat: ${handle} -> wechat_candidate`)
      return `${lbl}${sep}wechat_candidate`
    })
    line = line.replace(/(QQ(?:号)?|扣扣)([：:]\s*)([0-9A-Za-z_-]{5,20})/gi, (full, lbl: string, sep: string, handle: string) => {
      if (handle === '10000000') return full
      record(`qq: ${handle} -> 10000000`)
      return `${lbl}${sep}10000000`
    })

    // 8. Mask GitHub & LinkedIn personal slugs
    line = line.replace(
      /(https?:\/\/)?(?:www\.)?github\.com\/([A-Za-z0-9](?:[A-Za-z0-9-]{0,38}))/gi,
      (full, proto: string | undefined, slug: string) => {
        if (slug.toLowerCase() === 'candidate') return full
        const out = `${proto || ''}github.com/candidate`
        record(`github: ${full} -> ${out}`)
        return out
      },
    )
    line = line.replace(
      /(https?:\/\/)?(?:www\.)?linkedin\.com\/in\/([A-Za-z0-9%._-]+)/gi,
      (full, proto: string | undefined, slug: string) => {
        if (slug.toLowerCase() === 'candidate') return full
        const out = `${proto || ''}linkedin.com/in/candidate`
        record(`linkedin: ${full} -> ${out}`)
        return out
      },
    )

    // 9. Mask street addresses (labeled & unlabeled CN/EN/DE/FR)
    const addrPlaceholder = isZh ? '[地址已脱敏]' : '[Address Redacted]'
    line = line.replace(
      /(家庭地址|家庭住址|联系地址|详细地址|通讯地址|住址|Home Address|Street Address|Address|Adresse|Anschrift)([：:]\s*)([^·|｜\n]*?[^\s·|｜\n])(\s*(?=[·|｜\n]|$))/gi,
      (full, lbl: string, sep: string, val: string, tail: string) => {
        const trimmedVal = val.trim()
        if (!trimmedVal || trimmedVal === addrPlaceholder) return full
        record(`address: ${trimmedVal} -> ${addrPlaceholder}`)
        return `${lbl}${sep}${addrPlaceholder}${tail}`
      },
    )
    line = line.replace(
      /(?:[\u4e00-\u9fff]{2,8}(?:省|市))?(?:[\u4e00-\u9fff]{2,8}(?:区|县))[\u4e00-\u9fff0-9A-Za-z\s]{1,18}(?:路|街|大道|巷|弄|胡同|道)\s*\d+\s*号(?:[\u4e00-\u9fff0-9A-Za-z\s-]{0,16}(?:栋|幢|座|单元|楼|层|室))?/g,
      m => {
        record(`address: ${m} -> ${addrPlaceholder}`)
        return addrPlaceholder
      },
    )
    line = line.replace(
      /\b\d{1,5}\s+[A-Z][A-Za-z0-9.\s]{1,28}\s+(?:Street|St\.?|Avenue|Ave\.?|Road|Rd\.?|Boulevard|Blvd\.?|Drive|Dr\.?|Lane|Ln\.?|Way|Court|Ct\.?|Parkway|Pkwy\.?|Terrace|Place|Pl\.?)\b(?:,?\s*(?:Apt|Suite|Ste|Unit|#)\.?\s*[A-Za-z0-9-]+)?/g,
      m => {
        record(`address: ${m} -> [Address Redacted]`)
        return '[Address Redacted]'
      },
    )
    line = line.replace(
      /\b[\p{L}-]{3,28}(?:straße|strasse|str\.|allee|platz|weg)\s+\d{1,4}[a-z]?\b/giu,
      m => {
        record(`address: ${m} -> [Adresse anonymisiert]`)
        return '[Adresse anonymisiert]'
      },
    )
    line = line.replace(
      /\b\d{1,4}(?:\s*(?:bis|ter))?,?\s+(?:rue|avenue|boulevard|place|impasse|allée)\s+[\p{L}\d'\s-]{2,32}\b/giu,
      m => {
        record(`address: ${m} -> [Adresse masquée]`)
        return '[Adresse masquée]'
      },
    )

    // 10. Optional company generalization
    if (generalizeCompanies) {
      for (const rule of COMPANY_GENERALIZATION_RULES) {
        const target = isZh ? rule.zhLabel : rule.enLabel
        line = line.replace(rule.pattern, m => {
          record(`company: ${m} -> ${target}`)
          return target
        })
      }
    }

    return line
  })

  // Also scrub secondary exact occurrences of real full name (e.g., bold author citations / signature lines)
  if (originalPrimaryName.length >= 2) {
    const escapedName = originalPrimaryName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const isLatinName = /^[A-Za-z]/.test(originalPrimaryName)
    const nameRe = isLatinName
      ? new RegExp(`(?<![\\p{L}\\p{N}])${escapedName}(?![\\p{L}\\p{N}])`, 'gu')
      : new RegExp(escapedName, 'g')
    for (let i = 0; i < outLines.length; i++) {
      if (outLines[i].includes(originalPrimaryName)) {
        outLines[i] = outLines[i].replace(nameRe, pseudonym)
      }
    }
  }

  return {
    contentMd: outLines.join('\n'),
    replacements: Array.from(replacementSet),
  }
}
