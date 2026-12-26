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
  name: string
  gender: string
  birthDate: string
  ethnicity: string
  politicalStatus: string
  hometown: string
  maritalStatus: string
  phone: string
  email: string
  wechat: string
  city: string
  address: string
  idCard: string
  github: string
  website: string
  linkedin: string
  avatarUrl: string
  extraImages: MasterProfileImage[]
  customFields: MasterProfileCustomField[]
}

export const POLITICAL_STATUS_PRESETS = ['中共党员', '中共预备党员', '共青团员', '群众', '民主党派'] as const

export function emptyMasterProfile(): MasterProfileData {
  return {
    name: '',
    gender: '',
    birthDate: '',
    ethnicity: '',
    politicalStatus: '',
    hometown: '',
    maritalStatus: '',
    phone: '',
    email: '',
    wechat: '',
    city: '',
    address: '',
    idCard: '',
    github: '',
    website: '',
    linkedin: '',
    avatarUrl: '',
    extraImages: [],
    customFields: [],
  }
}

const IMAGE_RE = /!\[([^\]]*)\]\(([^\s)]+)\)/g

function cleanCell(v: string): string {
  return v.replace(/[\r\n]+/g, ' ').trim()
}

function isAvatarAltOrUrl(alt: string, url: string): boolean {
  const a = alt.trim()
  const u = url.trim()
  return (
    a === '个人头像' ||
    a.includes('头像') ||
    /avatar/i.test(a) ||
    /\/images\/avatar-placeholder\.svg$/i.test(u) ||
    /^\/images\/avatars\/[a-z0-9_-]+\.(?:webp|png|jpe?g|svg)$/i.test(u)
  )
}

function formatLinkToken(icon: string, raw: string): string {
  const v = cleanCell(raw)
  if (!v) return ''
  if (/^\[.+\]\(.+\)$/.test(v)) return `${icon} ${v}`
  return `${icon} ${v}`
}

function stripMdLink(raw: string): string {
  const m = raw.trim().match(/^\[([^\]]+)\]\(([^)]+)\)$/)
  if (!m) return raw.trim()
  // 如果展示文本本身就是网址或域名，保留更整洁的展示文本；否则返回真实链接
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

/** 将结构化个人档案合成为标准 CVMD 1.0 通用名片头 Markdown（自动适配有/无头像与多张附件图，不带求职意向） */
export function serializeMasterProfileToHeaderMd(profile: MasterProfileData): string {
  const lines: string[] = []
  const name = cleanCell(profile.name)
  if (name) lines.push(`# ${name}`)

  const identityParts: string[] = []
  if (cleanCell(profile.gender)) identityParts.push(`性别：${cleanCell(profile.gender)}`)
  if (cleanCell(profile.birthDate)) identityParts.push(`出生年月：${cleanCell(profile.birthDate)}`)
  if (cleanCell(profile.ethnicity)) identityParts.push(`民族：${cleanCell(profile.ethnicity)}`)
  if (cleanCell(profile.politicalStatus)) identityParts.push(`政治面貌：${cleanCell(profile.politicalStatus)}`)
  if (cleanCell(profile.hometown)) identityParts.push(`籍贯：${cleanCell(profile.hometown)}`)
  if (cleanCell(profile.maritalStatus)) identityParts.push(`婚姻状况：${cleanCell(profile.maritalStatus)}`)
  if (identityParts.length) lines.push(`:user: ${identityParts.join(' · ')}`)

  const contactParts: string[] = []
  if (cleanCell(profile.phone)) contactParts.push(`:phone: ${cleanCell(profile.phone)}`)
  if (cleanCell(profile.email)) contactParts.push(`:email: ${cleanCell(profile.email)}`)
  if (cleanCell(profile.wechat)) contactParts.push(`:wechat: ${cleanCell(profile.wechat)}`)
  if (contactParts.length) lines.push(contactParts.join(' · '))

  const locParts: string[] = []
  if (cleanCell(profile.city)) locParts.push(`:location: 现居城市：${cleanCell(profile.city)}`)
  if (cleanCell(profile.address)) locParts.push(`:home: 家庭地址：${cleanCell(profile.address)}`)
  if (cleanCell(profile.idCard)) locParts.push(`身份证号：${escapeMdAsterisks(cleanCell(profile.idCard))}`)
  if (locParts.length) lines.push(locParts.join(' · '))

  const linkParts: string[] = []
  if (cleanCell(profile.github)) linkParts.push(formatLinkToken(':github:', profile.github))
  if (cleanCell(profile.website)) linkParts.push(formatLinkToken(':globe:', profile.website))
  if (cleanCell(profile.linkedin)) linkParts.push(formatLinkToken(':linkedin:', profile.linkedin))
  if (linkParts.length) lines.push(linkParts.join(' · '))

  const customParts = (profile.customFields ?? [])
    .map(f => ({ label: cleanCell(f.label), value: cleanCell(f.value) }))
    .filter(f => f.label && f.value)
    .map(f => `${f.label}：${f.value}`)
  if (customParts.length) lines.push(customParts.join(' · '))

  const avatarUrl = cleanCell(profile.avatarUrl)
  const extraImages = (profile.extraImages ?? [])
    .map(img => ({ caption: cleanCell(img.caption) || '个人图片', url: cleanCell(img.url) }))
    .filter(img => img.url)

  const blocks: string[] = []
  if (lines.length || avatarUrl) {
    if (avatarUrl) {
      blocks.push(
        '::: header',
        '::: cols 78L 22R',
        ...(lines.length ? lines : ['# 未命名档案']),
        '|||',
        `![个人头像](${avatarUrl})`,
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
    blocks.push('', '### 个人图片与附件', ...rows)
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
  const kvMatch = /^https?:\/\//i.test(t) ? null : t.match(/^([^：:]{1,16})[：:]\s*(.+)$/)
  const label = kvMatch ? kvMatch[1].trim() : ''
  const val = kvMatch ? kvMatch[2].trim() : t

  if (icon === 'phone' || icon === 'mobile' || label === '手机号' || label === '手机' || label === '电话') {
    if (!out.phone) out.phone = val
    return
  }
  if (icon === 'email' || icon === 'mail' || label === '邮箱' || label === '电子邮箱' || label === 'Email') {
    if (!out.email) out.email = stripMdLink(val)
    return
  }
  if (icon === 'wechat' || label === '微信号' || label === '微信') {
    if (!out.wechat) out.wechat = val
    return
  }
  if (icon === 'github' || label.toLowerCase() === 'github') {
    if (!out.github) out.github = stripMdLink(val)
    return
  }
  if (icon === 'globe' || icon === 'web' || icon === 'blog' || label === '个人主页' || label === '博客' || label === '网站') {
    if (!out.website) out.website = stripMdLink(val)
    return
  }
  if (icon === 'linkedin' || label.toLowerCase() === 'linkedin' || label === '领英' || label === '学术主页') {
    if (!out.linkedin) out.linkedin = stripMdLink(val)
    return
  }
  if (label === '性别') {
    if (!out.gender) out.gender = val
    return
  }
  if (label === '出生年月' || label === '出生日期' || label === '生日') {
    if (!out.birthDate) out.birthDate = val
    return
  }
  if (label === '民族') {
    if (!out.ethnicity) out.ethnicity = val
    return
  }
  if (label === '政治面貌' || label === '党派') {
    if (!out.politicalStatus) out.politicalStatus = val
    return
  }
  if (label === '籍贯' || label === '户籍') {
    if (!out.hometown) out.hometown = val
    return
  }
  if (label === '婚姻状况' || label === '婚育状况') {
    if (!out.maritalStatus) out.maritalStatus = val
    return
  }
  if (label === '现居城市' || label === '所在城市' || label === '城市' || (icon === 'location' && !label)) {
    if (!out.city) out.city = val
    return
  }
  if (label === '家庭地址' || label === '家庭住址' || label === '地址' || label === '联系地址' || (icon === 'home' && !label)) {
    if (!out.address) out.address = val
    return
  }
  if (
    label === '身份证号' ||
    label === '身份证' ||
    label === '身份证号码' ||
    label === '证件号' ||
    label === '证件号码' ||
    /^id\s*card$/i.test(label)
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
    if (/^#{2,3}\s*个人图片与附件\s*$/.test(line)) continue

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
      // 去掉图片后如果该行已无其他文本，继续下一行
      const remainder = line.replace(IMAGE_RE, '').replace(/\|\|/g, '').trim()
      if (!remainder) continue
      line = remainder
    }

    // 主标题作为姓名
    const h1 = line.match(/^#\s+(.+)$/)
    if (h1 && !out.name) {
      out.name = h1[1].trim()
      continue
    }

    // 去掉行首通用 :user: 图标后再按「·」或「|」切分
    const strippedUser = line.replace(/^:user:\s*/i, '')
    const segments = strippedUser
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
const RAW_CN_ID_RE = /\b[1-9]\d{5}(?:19|20)\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])\d{3}[\dXx]\b/g

/** 从大简历派生外部投递简历时，自动脱敏高敏身份信息（身份证号、详细家庭住址）与母库附件图片集，保留对外联系名片、现居城市与头像 */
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
    parsed.extraImages.length > 0

  if (hasStructured && (parsed.idCard || parsed.address || parsed.extraImages.length > 0)) {
    return serializeMasterProfileToHeaderMd({
      ...parsed,
      idCard: '',
      address: '',
      extraImages: [],
      customFields: parsed.customFields.filter(
        f => !/身份证|证件号|家庭地址|家庭住址|id\s*card/i.test(f.label),
      ),
    })
  }

  // 非结构化自定义 headerMd：正则兜底去除身份证、详细家庭住址与附件图区块
  return raw
    .replace(/\n*###\s*个人图片与附件[\s\S]*$/m, '')
    .replace(SENSITIVE_ID_LINE_RE, '')
    .replace(SENSITIVE_ADDR_LINE_RE, '')
    .replace(RAW_CN_ID_RE, '[已脱敏]')
    .replace(/\s*·\s*·\s*/g, ' · ')
    .replace(/^\s*·\s*|\s*·\s*$/gm, '')
    .trim()
}

/** 发送至外部 LLM / BYOK 大模型上下文前强制脱敏身份证号与详细家庭住址，遵守「仅存个人大简历」隐私边界 */
export function redactHeaderForAi(headerMd: string): string {
  return stripSensitiveHeaderForResume(headerMd)
}
