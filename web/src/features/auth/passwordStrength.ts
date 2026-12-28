// 密码难易度评估引擎（零外部依赖，支持常见弱口令/连续序列/重复字符/含邮箱前缀检测 + NIST 长口令友好）

export type PasswordStrengthScore = 0 | 1 | 2 | 3 | 4
export type PasswordStrengthLevel = 'empty' | 'weak' | 'fair' | 'good' | 'strong'
export type PasswordTipKey = 'empty' | 'tooShort' | 'commonOrPersonal' | 'addVariety' | 'makeStronger' | 'excellent'

export interface PasswordChecks {
  minLength: boolean
  goodLength: boolean
  hasLower: boolean
  hasUpper: boolean
  hasLetter: boolean
  hasDigit: boolean
  hasSymbol: boolean
  hasCaseMix: boolean
  varietyCount: number
  notCommon: boolean
  notPersonal: boolean
}

export interface PasswordStrengthResult {
  score: PasswordStrengthScore
  level: PasswordStrengthLevel
  checks: PasswordChecks
  isAcceptable: boolean
  tipKey: PasswordTipKey
}

const COMMON_WEAK_PASSWORDS = new Set([
  '12345678',
  '123456789',
  '1234567890',
  '00000000',
  '11111111',
  '66666666',
  '88888888',
  '987654321',
  '87654321',
  'password',
  'password1',
  'password123',
  'passw0rd',
  'qwertyui',
  'qwerty123',
  'qwertyuiop',
  'abc12345',
  'abcd1234',
  'admin123',
  'admin1234',
  'iloveyou',
  'letmein1',
  'welcome1',
  '1qaz2wsx',
  'qazwsxedc',
  'zxcvbnm1',
  'asdfghjk',
  'aa123456',
  'a1234567',
  'a12345678',
])

function isSequentialOrRepeated(raw: string): boolean {
  if (raw.length < 4) return false
  // 全部同一字符（如 aaaaaaaa / 11111111）
  if (/^(.)\1+$/.test(raw)) return true
  // 2~3 字符简单循环（如 abababab / 12121212 / abcabcabc）
  if (/^(.{1,3})\1{2,}$/.test(raw)) return true

  // 严格等差连续（如 12345678 / 87654321 / abcdefgh）
  const lower = raw.toLowerCase()
  let asc = true
  let desc = true
  for (let i = 1; i < lower.length; i++) {
    const diff = lower.charCodeAt(i) - lower.charCodeAt(i - 1)
    if (diff !== 1) asc = false
    if (diff !== -1) desc = false
  }
  return asc || desc
}

function containsPersonalToken(password: string, context?: { email?: string; name?: string }): boolean {
  const lower = password.toLowerCase()
  const emailLocal = (context?.email || '').trim().toLowerCase().split('@')[0] || ''
  if (emailLocal.length >= 4 && lower.includes(emailLocal)) return true

  const cleanName = (context?.name || '').trim().toLowerCase().replace(/\s+/g, '')
  if (cleanName.length >= 4 && lower.includes(cleanName)) return true

  return false
}

export function evaluatePasswordStrength(
  password: string,
  context?: { email?: string; name?: string },
): PasswordStrengthResult {
  if (!password) {
    return {
      score: 0,
      level: 'empty',
      checks: {
        minLength: false,
        goodLength: false,
        hasLower: false,
        hasUpper: false,
        hasLetter: false,
        hasDigit: false,
        hasSymbol: false,
        hasCaseMix: false,
        varietyCount: 0,
        notCommon: true,
        notPersonal: true,
      },
      isAcceptable: false,
      tipKey: 'empty',
    }
  }

  const minLength = password.length >= 8
  const goodLength = password.length >= 12
  const hasLower = /[a-z]/.test(password)
  const hasUpper = /[A-Z]/.test(password)
  const hasLetter = hasLower || hasUpper
  const hasDigit = /\d/.test(password)
  const hasSymbol = /[^A-Za-z0-9\s]/.test(password)
  const hasSpace = /\s/.test(password)
  const hasCaseMix = hasLower && hasUpper
  const varietyCount = [hasLower, hasUpper, hasDigit, hasSymbol].filter(Boolean).length
  const normalized = password.trim().toLowerCase()
  const notCommon = !COMMON_WEAK_PASSWORDS.has(normalized) && !isSequentialOrRepeated(password)
  const notPersonal = !containsPersonalToken(password, context)

  const checks: PasswordChecks = {
    minLength,
    goodLength,
    hasLower,
    hasUpper,
    hasLetter,
    hasDigit,
    hasSymbol,
    hasCaseMix,
    varietyCount,
    notCommon,
    notPersonal,
  }

  if (!minLength) {
    return { score: 1, level: 'weak', checks, isAcceptable: false, tipKey: 'tooShort' }
  }

  if (!notCommon || !notPersonal) {
    return { score: 1, level: 'weak', checks, isAcceptable: false, tipKey: 'commonOrPersonal' }
  }

  // NIST 长口令短语支持（>= 16 位且包含空格或足够唯一字符）
  const uniqueChars = new Set(password).size
  if (password.length >= 16 && uniqueChars >= 8 && (hasSpace || varietyCount >= 2)) {
    return { score: 4, level: 'strong', checks, isAcceptable: true, tipKey: 'excellent' }
  }

  if (varietyCount <= 1) {
    if (goodLength && uniqueChars >= 6) {
      return { score: 2, level: 'fair', checks, isAcceptable: true, tipKey: 'addVariety' }
    }
    return { score: 1, level: 'weak', checks, isAcceptable: false, tipKey: 'addVariety' }
  }

  if ((goodLength && varietyCount >= 3) || (password.length >= 10 && varietyCount === 4)) {
    return { score: 4, level: 'strong', checks, isAcceptable: true, tipKey: 'excellent' }
  }

  if (varietyCount >= 3 || (goodLength && varietyCount >= 2)) {
    return { score: 3, level: 'good', checks, isAcceptable: true, tipKey: 'makeStronger' }
  }

  return { score: 2, level: 'fair', checks, isAcceptable: true, tipKey: 'makeStronger' }
}
