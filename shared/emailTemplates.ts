// 全球 7 语种规范化邮件模板与 4 级语言判定引擎（Sunlit Pure-Flat v4 视觉规范 · 全邮箱客户端 Table 兼容 · 配套纯文本回退）
// 语种：en / zh / zh-TW / ja / ko / de / fr
// 场景：auth_register_otp / auth_login_otp / auth_reset_otp / auth_password_changed

export type EmailLocale = 'en' | 'zh' | 'zh-TW' | 'ja' | 'ko' | 'de' | 'fr'

export type AuthEmailTemplateKey =
  | 'otp'
  | 'auth_register_otp'
  | 'auth_login_otp'
  | 'auth_reset_otp'
  | 'auth_password_changed'

export interface EmailTemplateBundle {
  key: AuthEmailTemplateKey
  locale: EmailLocale
  brandName: string
  fromDisplay: string
  subject: string
  preheader: string
  html: string
  text: string
  variables: readonly string[]
}

export const SUPPORTED_EMAIL_LOCALES: ReadonlyArray<EmailLocale> = [
  'en',
  'zh',
  'zh-TW',
  'ja',
  'ko',
  'de',
  'fr',
]

export function normalizeEmailLocale(raw: string | null | undefined): EmailLocale | null {
  const s = (raw || '').trim().toLowerCase().replace(/_/g, '-')
  if (!s) return null
  if (s === 'zh-tw' || s === 'zh-hk' || s === 'zh-mo' || s === 'zh-hant' || s.includes('hant')) return 'zh-TW'
  if (s === 'zh' || s === 'zh-cn' || s === 'zh-sg' || s.startsWith('zh-hans') || s.startsWith('zh')) return 'zh'
  if (s === 'en' || s.startsWith('en-')) return 'en'
  if (s === 'ja' || s.startsWith('ja-')) return 'ja'
  if (s === 'ko' || s.startsWith('ko-')) return 'ko'
  if (s === 'de' || s.startsWith('de-')) return 'de'
  if (s === 'fr' || s.startsWith('fr-')) return 'fr'
  return null
}

/** 解析浏览器 Accept-Language 请求头，按 q 权重取首个受支持语种 */
export function parseAcceptLanguageHeader(header: string | null | undefined): EmailLocale | null {
  if (!header || !header.trim()) return null
  const entries = header
    .split(',')
    .map(part => {
      const [tagRaw, ...params] = part.trim().split(';')
      let q = 1
      for (const p of params) {
        const m = p.trim().match(/^q=([0-9.]+)$/i)
        if (m) {
          const parsed = Number.parseFloat(m[1])
          if (Number.isFinite(parsed)) q = parsed
        }
      }
      return { tag: tagRaw.trim(), q }
    })
    .filter(x => x.tag && x.q > 0)
    .sort((a, b) => b.q - a.q)

  for (const item of entries) {
    const loc = normalizeEmailLocale(item.tag)
    if (loc) return loc
  }
  return null
}

const COUNTRY_TO_LOCALE: Readonly<Record<string, EmailLocale>> = {
  CN: 'zh',
  TW: 'zh-TW',
  HK: 'zh-TW',
  MO: 'zh-TW',
  JP: 'ja',
  KR: 'ko',
  DE: 'de',
  AT: 'de',
  LI: 'de',
  FR: 'fr',
  MC: 'fr',
}

export function localeFromCountryCode(cfCountry: string | null | undefined): EmailLocale | null {
  const code = (cfCountry || '').trim().toUpperCase()
  if (!code || code === 'XX' || code === 'T1') return null
  return COUNTRY_TO_LOCALE[code] ?? 'en'
}

/**
 * 4 级权威邮件语言判定链路：
 * 1. explicitLocale（当前页面/请求显式选择的 UI 语种，最高优先级）
 * 2. userLocale（账号已持久化的偏好语种）
 * 3. acceptLanguage（浏览器 Accept-Language 请求头）
 * 4. cfCountry（Cloudflare CF-IPCountry 边缘地区兜底；其余全球地区默认 en）
 */
export function resolveEmailLocale(input: {
  explicitLocale?: string | null
  userLocale?: string | null
  acceptLanguage?: string | null
  cfCountry?: string | null
}): EmailLocale {
  return (
    normalizeEmailLocale(input.explicitLocale) ??
    normalizeEmailLocale(input.userLocale) ??
    parseAcceptLanguageHeader(input.acceptLanguage) ??
    localeFromCountryCode(input.cfCountry) ??
    'en'
  )
}

interface LocaleEmailDict {
  htmlLang: string
  brandName: string
  tagline: string
  homeUrl: string
  privacyUrl: string
  termsUrl: string
  privacyLabel: string
  termsLabel: string
  codeLabel: string
  expiresLine: string
  securityNotice: string
  ignoreNotice: string
  autoMailNote: string
  register: {
    subject: string
    preheader: string
    title: string
    intro: string
  }
  login: {
    subject: string
    preheader: string
    title: string
    intro: string
  }
  reset: {
    subject: string
    preheader: string
    title: string
    intro: string
    warning: string
  }
  genericOtp: {
    subject: string
    preheader: string
    title: string
    intro: string
  }
  pwdChanged: {
    subject: string
    preheader: string
    title: string
    intro: string
    detail: string
    ctaLabel: string
    warning: string
  }
}

const EMAIL_DICTS: Readonly<Record<EmailLocale, LocaleEmailDict>> = {
  en: {
    htmlLang: 'en',
    brandName: 'NoteCV',
    tagline: 'Write once. Tailor to any role.',
    homeUrl: 'https://notecv.com',
    privacyUrl: 'https://notecv.com/en/privacy',
    termsUrl: 'https://notecv.com/en/terms',
    privacyLabel: 'Privacy Policy',
    termsLabel: 'Terms of Service',
    codeLabel: 'VERIFICATION CODE',
    expiresLine: 'Expires in {{expires_minutes}} minutes',
    securityNotice: 'Never share this code with anyone. NoteCV staff will never ask for it.',
    ignoreNotice: 'If you did not request this email, you can safely ignore it.',
    autoMailNote: 'This is an automated security email from NoteCV (notecv.com).',
    register: {
      subject: '[NoteCV] Confirm your email — {{code}}',
      preheader: 'Your NoteCV verification code is {{code}}. Valid for {{expires_minutes}} minutes.',
      title: 'Confirm your email address',
      intro: 'Welcome to NoteCV. Enter the 6-digit code below to finish creating your account and sync your Master CV across devices.',
    },
    login: {
      subject: '[NoteCV] Your sign-in code — {{code}}',
      preheader: 'Use code {{code}} to sign in to NoteCV. Valid for {{expires_minutes}} minutes.',
      title: 'Sign in to NoteCV',
      intro: 'Enter the verification code below to sign in securely to your NoteCV account.',
    },
    reset: {
      subject: '[NoteCV] Password reset code — {{code}}',
      preheader: 'Use code {{code}} to reset your NoteCV password.',
      title: 'Reset your password',
      intro: 'We received a request to reset the password for your NoteCV account. Enter the verification code below to choose a new password.',
      warning: 'If you did not request a password reset, please ignore this email — your password will remain unchanged.',
    },
    genericOtp: {
      subject: '[{{brand}}] Verification code: {{code}}',
      preheader: 'Your verification code is {{code}}. Valid for {{expires_minutes}} minutes.',
      title: 'Verification code',
      intro: 'Enter the 6-digit verification code below to continue on {{brand}}.',
    },
    pwdChanged: {
      subject: '[NoteCV] Your password was changed',
      preheader: 'Security alert: your NoteCV account password was just updated.',
      title: 'Your password was updated',
      intro: 'This is a confirmation that the password for your NoteCV account was recently changed.',
      detail: 'If you made this change, no further action is needed.',
      ctaLabel: 'Review account security',
      warning: 'If you did not make this change, reset your password immediately to protect your account.',
    },
  },
  zh: {
    htmlLang: 'zh-CN',
    brandName: '轻记简历',
    tagline: '经历记一次，简历随手出',
    homeUrl: 'https://notecv.com/zh',
    privacyUrl: 'https://notecv.com/privacy',
    termsUrl: 'https://notecv.com/terms',
    privacyLabel: '隐私政策',
    termsLabel: '服务条款',
    codeLabel: '邮箱验证码',
    expiresLine: '{{expires_minutes}} 分钟内有效',
    securityNotice: '请勿将验证码泄露给任何人，轻记简历工作人员绝不会向你索要验证码。',
    ignoreNotice: '如果这不是你本人的操作，请直接忽略此邮件。',
    autoMailNote: '此邮件由轻记简历（notecv.com）系统自动发送，请勿直接回复。',
    register: {
      subject: '【轻记简历】注册验证码：{{code}}',
      preheader: '你的轻记简历注册验证码为 {{code}}，{{expires_minutes}} 分钟内有效。',
      title: '验证你的邮箱，完成账号创建',
      intro: '欢迎加入轻记简历。请在页面输入下方 6 位验证码，即可完成注册并开启大简历母库与多端云同步。',
    },
    login: {
      subject: '【轻记简历】登录验证码：{{code}}',
      preheader: '你的轻记简历登录验证码为 {{code}}，{{expires_minutes}} 分钟内有效。',
      title: '安全登录轻记简历',
      intro: '请在登录页输入下方 6 位验证码，验证通过后即可进入你的工作台。',
    },
    reset: {
      subject: '【轻记简历】重置密码验证码：{{code}}',
      preheader: '你正在重置轻记简历登录密码，验证码为 {{code}}。',
      title: '重置你的登录密码',
      intro: '我们收到了你的密码重置请求。请在页面输入下方 6 位验证码并设置新密码。',
      warning: '若非本人发起重置请求，请忽略此邮件，你的原密码不会被更改。',
    },
    genericOtp: {
      subject: '【{{brand}}】验证码：{{code}}',
      preheader: '你的验证码为 {{code}}，{{expires_minutes}} 分钟内有效。',
      title: '邮箱验证码',
      intro: '请在页面输入下方 6 位验证码以完成 {{brand}} 的身份验证。',
    },
    pwdChanged: {
      subject: '【轻记简历】你的登录密码已修改',
      preheader: '安全提醒：你的轻记简历账号密码刚刚已完成更新。',
      title: '你的登录密码已成功修改',
      intro: '这是一封安全确认通知：你的轻记简历账号登录密码已刚刚完成更新。',
      detail: '如果这是你本人操作，无需进行任何其他处理。',
      ctaLabel: '前往账号安全中心',
      warning: '如果并非你本人操作，请立即前往登录页通过「忘记密码」重置并检查活跃设备。',
    },
  },
  'zh-TW': {
    htmlLang: 'zh-TW',
    brandName: '輕記履歷',
    tagline: '經歷記一次，履歷隨手出',
    homeUrl: 'https://notecv.com/zh-tw',
    privacyUrl: 'https://notecv.com/privacy',
    termsUrl: 'https://notecv.com/terms',
    privacyLabel: '隱私權政策',
    termsLabel: '服務條款',
    codeLabel: '信箱驗證碼',
    expiresLine: '{{expires_minutes}} 分鐘內有效',
    securityNotice: '請勿將驗證碼透露給任何人，輕記履歷團隊絕不會向你索取驗證碼。',
    ignoreNotice: '如果這不是你本人的操作，請直接忽略此信件。',
    autoMailNote: '此信件由輕記履歷（notecv.com）系統自動寄出，請勿直接回覆。',
    register: {
      subject: '【輕記履歷】註冊驗證碼：{{code}}',
      preheader: '你的輕記履歷註冊驗證碼為 {{code}}，{{expires_minutes}} 分鐘內有效。',
      title: '驗證電子信箱，完成帳號建立',
      intro: '歡迎加入輕記履歷。請在頁面輸入下方 6 位驗證碼，即可完成註冊並同步你的大履歷母庫。',
    },
    login: {
      subject: '【輕記履歷】登入驗證碼：{{code}}',
      preheader: '你的輕記履歷登入驗證碼為 {{code}}，{{expires_minutes}} 分鐘內有效。',
      title: '安全登入輕記履歷',
      intro: '請在登入頁面輸入下方 6 位驗證碼，驗證後即可進入工作台。',
    },
    reset: {
      subject: '【輕記履歷】重設密碼驗證碼：{{code}}',
      preheader: '你正在重設輕記履歷登入密碼，驗證碼為 {{code}}。',
      title: '重設你的登入密碼',
      intro: '我們收到了你的密碼重設請求。請在頁面輸入下方 6 位驗證碼並設定新密碼。',
      warning: '若非本人操作，請忽略此信件，你的原本密碼不會受到任何影響。',
    },
    genericOtp: {
      subject: '【{{brand}}】驗證碼：{{code}}',
      preheader: '你的驗證碼為 {{code}}，{{expires_minutes}} 分鐘內有效。',
      title: '信箱驗證碼',
      intro: '請輸入下方 6 位驗證碼以完成 {{brand}} 身分驗證。',
    },
    pwdChanged: {
      subject: '【輕記履歷】你的登入密碼已更新',
      preheader: '安全提醒：你的輕記履歷帳號密碼剛剛已更新。',
      title: '你的登入密碼已成功更新',
      intro: '這是一封安全確認通知：你的輕記履歷帳號密碼剛剛已成功變更。',
      detail: '如果這是你本人操作，不需要進行任何其他步驟。',
      ctaLabel: '檢視帳號安全',
      warning: '如果並非你本人操作，請立即重設密碼以保護你的帳號安全。',
    },
  },
  ja: {
    htmlLang: 'ja',
    brandName: 'NoteCV',
    tagline: '経歴は一度だけ。応募ごとに最適な履歴書を。',
    homeUrl: 'https://notecv.com/ja',
    privacyUrl: 'https://notecv.com/en/privacy',
    termsUrl: 'https://notecv.com/en/terms',
    privacyLabel: 'プライバシーポリシー',
    termsLabel: '利用規約',
    codeLabel: '認証コード',
    expiresLine: '有効期限：{{expires_minutes}}分間',
    securityNotice: 'このコードは第三者に共有しないでください。NoteCV運営がコードをお尋ねすることはありません。',
    ignoreNotice: 'このメールに心当たりがない場合は、このまま破棄してください。',
    autoMailNote: 'このメールは NoteCV（notecv.com）より自動送信されています。',
    register: {
      subject: '【NoteCV】登録確認コード：{{code}}',
      preheader: 'NoteCVの登録確認コードは {{code}} です（{{expires_minutes}}分間有効）。',
      title: 'メールアドレスの確認',
      intro: 'NoteCVへようこそ。以下の6桁の確認コードを入力してアカウント作成を完了してください。',
    },
    login: {
      subject: '【NoteCV】ログイン認証コード：{{code}}',
      preheader: 'NoteCVのログイン認証コードは {{code}} です（{{expires_minutes}}分間有効）。',
      title: 'NoteCV にログイン',
      intro: '以下の6桁の認証コードを入力して、安全にログインしてください。',
    },
    reset: {
      subject: '【NoteCV】パスワード再設定コード：{{code}}',
      preheader: 'パスワード再設定用の認証コードは {{code}} です。',
      title: 'パスワードの再設定',
      intro: 'パスワード再設定のリクエストを受け付けました。以下の6桁のコードを入力し、新しいパスワードを設定してください。',
      warning: '心当たりがない場合はこのメールを無視してください。現在のパスワードは変更されません。',
    },
    genericOtp: {
      subject: '【{{brand}}】認証コード：{{code}}',
      preheader: '認証コードは {{code}} です（{{expires_minutes}}分間有効）。',
      title: '認証コードのご案内',
      intro: '{{brand}} での本人確認のため、以下の6桁のコードを入力してください。',
    },
    pwdChanged: {
      subject: '【NoteCV】パスワードが変更されました',
      preheader: 'セキュリティ通知：NoteCVアカウントのパスワードが更新されました。',
      title: 'パスワードを更新しました',
      intro: 'NoteCVアカウントのログインパスワードが変更されたことをお知らせします。',
      detail: 'ご自身の操作であれば、追加の対応は必要ありません。',
      ctaLabel: 'アカウント設定を確認',
      warning: '心当たりがない場合は、直ちにパスワードを再設定してください。',
    },
  },
  ko: {
    htmlLang: 'ko',
    brandName: 'NoteCV',
    tagline: '경력은 한 번만. 지원마다 딱 맞는 이력서로.',
    homeUrl: 'https://notecv.com/ko',
    privacyUrl: 'https://notecv.com/en/privacy',
    termsUrl: 'https://notecv.com/en/terms',
    privacyLabel: '개인정보처리방침',
    termsLabel: '이용약관',
    codeLabel: '인증 코드',
    expiresLine: '{{expires_minutes}}분 동안 유효',
    securityNotice: '인증 코드를 타인과 절대 공유하지 마세요. NoteCV는 코드를 요청하지 않습니다.',
    ignoreNotice: '본인이 요청하지 않은 경우 이 이메일을 무시하셔도 됩니다.',
    autoMailNote: '이 이메일은 NoteCV(notecv.com)에서 자동으로 발송되었습니다.',
    register: {
      subject: '[NoteCV] 회원가입 인증 코드: {{code}}',
      preheader: 'NoteCV 회원가입 인증 코드는 {{code}}입니다 ({{expires_minutes}}분 유효).',
      title: '이메일 주소를 확인해 주세요',
      intro: 'NoteCV에 오신 것을 환영합니다. 아래 6자리 인증 코드를 입력해 계정 생성을 완료하세요.',
    },
    login: {
      subject: '[NoteCV] 로그인 인증 코드: {{code}}',
      preheader: 'NoteCV 로그인 인증 코드는 {{code}}입니다 ({{expires_minutes}}분 유효).',
      title: 'NoteCV 안전 로그인',
      intro: '아래 6자리 인증 코드를 입력하여 계정에 로그인하세요.',
    },
    reset: {
      subject: '[NoteCV] 비밀번호 재설정 코드: {{code}}',
      preheader: '비밀번호 재설정 인증 코드는 {{code}}입니다.',
      title: '비밀번호 재설정',
      intro: '비밀번호 재설정 요청이 접수되었습니다. 아래 6자리 코드를 입력하고 새 비밀번호를 설정해 주세요.',
      warning: '본인이 요청하지 않았다면 이 메일을 무시해 주세요. 기존 비밀번호는 유지됩니다.',
    },
    genericOtp: {
      subject: '[{{brand}}] 인증 코드: {{code}}',
      preheader: '인증 코드는 {{code}}입니다 ({{expires_minutes}}분 유효).',
      title: '이메일 인증 코드',
      intro: '{{brand}} 본인 확인을 위해 아래 6자리 인증 코드를 입력해 주세요.',
    },
    pwdChanged: {
      subject: '[NoteCV] 비밀번호가 변경되었습니다',
      preheader: '보안 알림: NoteCV 계정 비밀번호가 업데이트되었습니다.',
      title: '비밀번호가 변경되었습니다',
      intro: 'NoteCV 계정의 비밀번호가 방금 성공적으로 변경되었음을 알려드립니다.',
      detail: '본인이 직접 변경한 경우 별도의 조치가 필요하지 않습니다.',
      ctaLabel: '계정 보안 확인',
      warning: '본인이 변경하지 않았다면 즉시 비밀번호를 재설정해 주세요.',
    },
  },
  de: {
    htmlLang: 'de',
    brandName: 'NoteCV',
    tagline: 'Einmal erfassen. Für jede Stelle passend.',
    homeUrl: 'https://notecv.com/de',
    privacyUrl: 'https://notecv.com/en/privacy',
    termsUrl: 'https://notecv.com/en/terms',
    privacyLabel: 'Datenschutz',
    termsLabel: 'Nutzungsbedingungen',
    codeLabel: 'BESTÄTIGUNGSCODE',
    expiresLine: 'Gültig für {{expires_minutes}} Minuten',
    securityNotice: 'Gib diesen Code niemals weiter. NoteCV fragt niemals nach deinem Code.',
    ignoreNotice: 'Falls du diese E-Mail nicht angefordert hast, kannst du sie einfach ignorieren.',
    autoMailNote: 'Automatische Sicherheits-E-Mail von NoteCV (notecv.com).',
    register: {
      subject: '[NoteCV] E-Mail bestätigen — {{code}}',
      preheader: 'Dein NoteCV-Bestätigungscode lautet {{code}} ({{expires_minutes}} Min. gültig).',
      title: 'E-Mail-Adresse bestätigen',
      intro: 'Willkommen bei NoteCV. Gib den 6-stelligen Code unten ein, um dein Konto abzuschließen und dein Master-CV zu synchronisieren.',
    },
    login: {
      subject: '[NoteCV] Dein Anmeldecode — {{code}}',
      preheader: 'Nutze den Code {{code}} zur Anmeldung bei NoteCV.',
      title: 'Bei NoteCV anmelden',
      intro: 'Gib den 6-stelligen Code unten ein, um dich sicher bei deinem NoteCV-Konto anzumelden.',
    },
    reset: {
      subject: '[NoteCV] Code zum Passwort-Reset — {{code}}',
      preheader: 'Nutze den Code {{code}}, um dein NoteCV-Passwort zurückzusetzen.',
      title: 'Passwort zurücksetzen',
      intro: 'Wir haben eine Anfrage zum Zurücksetzen deines Passworts erhalten. Gib den Code unten ein, um ein neues Passwort festzulegen.',
      warning: 'Falls du dies nicht angefordert hast, ignoriere diese E-Mail — dein Passwort bleibt unverändert.',
    },
    genericOtp: {
      subject: '[{{brand}}] Bestätigungscode: {{code}}',
      preheader: 'Dein Bestätigungscode lautet {{code}} ({{expires_minutes}} Min. gültig).',
      title: 'Bestätigungscode',
      intro: 'Gib den 6-stelligen Code unten ein, um bei {{brand}} fortzufahren.',
    },
    pwdChanged: {
      subject: '[NoteCV] Dein Passwort wurde geändert',
      preheader: 'Sicherheitshinweis: Dein NoteCV-Passwort wurde soeben aktualisiert.',
      title: 'Dein Passwort wurde aktualisiert',
      intro: 'Dies ist eine Bestätigung, dass das Passwort deines NoteCV-Kontos kürzlich geändert wurde.',
      detail: 'Wenn du diese Änderung selbst vorgenommen hast, ist nichts weiter zu tun.',
      ctaLabel: 'Kontosicherheit prüfen',
      warning: 'Falls du dies nicht warst, setze dein Passwort bitte sofort zurück.',
    },
  },
  fr: {
    htmlLang: 'fr',
    brandName: 'NoteCV',
    tagline: 'Notez une fois. Adaptez à chaque poste.',
    homeUrl: 'https://notecv.com/fr',
    privacyUrl: 'https://notecv.com/en/privacy',
    termsUrl: 'https://notecv.com/en/terms',
    privacyLabel: 'Confidentialité',
    termsLabel: 'Conditions',
    codeLabel: 'CODE DE VÉRIFICATION',
    expiresLine: 'Valable {{expires_minutes}} minutes',
    securityNotice: 'Ne partagez jamais ce code. L’équipe NoteCV ne vous le demandera jamais.',
    ignoreNotice: 'Si vous n’êtes pas à l’origine de cette demande, ignorez simplement cet e-mail.',
    autoMailNote: 'E-mail de sécurité envoyé automatiquement par NoteCV (notecv.com).',
    register: {
      subject: '[NoteCV] Confirmez votre e-mail — {{code}}',
      preheader: 'Votre code de vérification NoteCV est {{code}} (valable {{expires_minutes}} min).',
      title: 'Confirmez votre adresse e-mail',
      intro: 'Bienvenue sur NoteCV. Saisissez le code à 6 chiffres ci-dessous pour finaliser la création de votre compte et synchroniser votre Master CV.',
    },
    login: {
      subject: '[NoteCV] Votre code de connexion — {{code}}',
      preheader: 'Utilisez le code {{code}} pour vous connecter à NoteCV.',
      title: 'Connexion à NoteCV',
      intro: 'Saisissez le code à 6 chiffres ci-dessous pour vous connecter en toute sécurité à votre compte NoteCV.',
    },
    reset: {
      subject: '[NoteCV] Code de réinitialisation — {{code}}',
      preheader: 'Utilisez le code {{code}} pour réinitialiser votre mot de passe NoteCV.',
      title: 'Réinitialisez votre mot de passe',
      intro: 'Nous avons reçu une demande de réinitialisation de mot de passe. Saisissez le code ci-dessous pour en définir un nouveau.',
      warning: 'Si vous n’êtes pas à l’origine de cette demande, ignorez cet e-mail : votre mot de passe reste inchangé.',
    },
    genericOtp: {
      subject: '[{{brand}}] Code de vérification : {{code}}',
      preheader: 'Votre code de vérification est {{code}} (valable {{expires_minutes}} min).',
      title: 'Code de vérification',
      intro: 'Saisissez le code à 6 chiffres ci-dessous pour continuer sur {{brand}}.',
    },
    pwdChanged: {
      subject: '[NoteCV] Votre mot de passe a été modifié',
      preheader: 'Alerte de sécurité : votre mot de passe NoteCV vient d’être mis à jour.',
      title: 'Mot de passe mis à jour',
      intro: 'Nous vous confirmons que le mot de passe de votre compte NoteCV a bien été modifié.',
      detail: 'Si vous êtes à l’origine de cette action, aucune démarche supplémentaire n’est nécessaire.',
      ctaLabel: 'Vérifier la sécurité du compte',
      warning: 'Si vous n’avez pas effectué cette modification, réinitialisez immédiatement votre mot de passe.',
    },
  },
}

const FONT_STACK =
  "-apple-system,BlinkMacSystemFont,'Segoe UI','PingFang SC','Hiragino Sans GB','Noto Sans SC','Noto Sans JP','Noto Sans KR','Microsoft YaHei',Helvetica,Arial,sans-serif"
const MONO_STACK = "ui-monospace,'SFMono-Regular',Menlo,Monaco,Consolas,'Liberation Mono',monospace"

function buildShellHtml(opts: {
  dict: LocaleEmailDict
  brandText: string
  preheader: string
  title: string
  intro: string
  bodyBlockHtml: string
  warningText: string
}): string {
  const { dict, brandText, preheader, title, intro, bodyBlockHtml, warningText } = opts
  return `<!doctype html>
<html lang="${dict.htmlLang}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <meta name="color-scheme" content="light" />
  <meta name="supported-color-schemes" content="light" />
  <title>${title}</title>
</head>
<body style="margin:0;padding:0;background-color:#EFF4FA;font-family:${FONT_STACK};color:#141B29;-webkit-font-smoothing:antialiased;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;">${preheader}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#EFF4FA;width:100%;margin:0;padding:0;">
    <tr>
      <td align="center" style="padding:36px 16px 40px 16px;">
        <table role="presentation" width="520" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:520px;background-color:#FFFFFF;border:1px solid #E6EDF6;border-radius:16px;overflow:hidden;">
          <tr>
            <td style="height:4px;background-color:#126CE0;font-size:0;line-height:0;">&nbsp;</td>
          </tr>
          <tr>
            <td style="padding:28px 32px 0 32px;">
              <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td style="vertical-align:middle;padding-right:10px;">
                    <img src="https://notecv.com/apple-touch-icon.png" width="28" height="28" alt="${brandText}" style="display:block;width:28px;height:28px;border-radius:7px;border:0;" />
                  </td>
                  <td style="vertical-align:middle;">
                    <span style="font-size:16px;font-weight:700;color:#141B29;letter-spacing:-0.01em;">${brandText}</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:22px 32px 28px 32px;">
              <h1 style="margin:0 0 10px 0;font-size:21px;line-height:1.35;font-weight:700;color:#141B29;">${title}</h1>
              <p style="margin:0 0 22px 0;font-size:14px;line-height:1.68;color:#4B586E;">${intro}</p>
              ${bodyBlockHtml}
              <p style="margin:20px 0 0 0;font-size:12.5px;line-height:1.65;color:#58667C;">${warningText}</p>
            </td>
          </tr>
          <tr>
            <td style="padding:18px 32px 24px 32px;border-top:1px solid #EFF4FA;background-color:#FAFCFF;">
              <p style="margin:0 0 6px 0;font-size:12px;line-height:1.6;color:#7F8EA3;">${dict.autoMailNote}</p>
              <p style="margin:0;font-size:12px;line-height:1.6;color:#7F8EA3;">
                <a href="${dict.homeUrl}" style="color:#126CE0;text-decoration:none;font-weight:500;">notecv.com</a>
                &nbsp;&middot;&nbsp;
                <a href="${dict.privacyUrl}" style="color:#58667C;text-decoration:none;">${dict.privacyLabel}</a>
                &nbsp;&middot;&nbsp;
                <a href="${dict.termsUrl}" style="color:#58667C;text-decoration:none;">${dict.termsLabel}</a>
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`
}

function buildOtpBlockHtml(dict: LocaleEmailDict): string {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#F4F8FF;border:1px solid #C5DFFB;border-radius:12px;">
                <tr>
                  <td align="center" style="padding:20px 16px;">
                    <div style="font-size:11px;font-weight:600;letter-spacing:0.08em;color:#0F5EC4;margin-bottom:8px;">${dict.codeLabel}</div>
                    <div style="font-family:${MONO_STACK};font-size:32px;line-height:1.2;font-weight:700;letter-spacing:0.22em;color:#141B29;padding-left:0.22em;">{{code}}</div>
                    <div style="font-size:12px;color:#58667C;margin-top:10px;">${dict.expiresLine}</div>
                  </td>
                </tr>
              </table>`
}

export function buildAuthEmailTemplate(key: AuthEmailTemplateKey, locale: EmailLocale): EmailTemplateBundle {
  const dict = EMAIL_DICTS[locale] ?? EMAIL_DICTS.en
  const fromDisplay = `${dict.brandName} <noreply@notecv.com>`

  if (key === 'auth_password_changed') {
    const sc = dict.pwdChanged
    const bodyBlockHtml = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#F7F9FC;border:1px solid #E6EDF6;border-radius:12px;">
                <tr>
                  <td style="padding:16px 18px;">
                    <p style="margin:0 0 12px 0;font-size:13.5px;line-height:1.6;color:#141B29;">${sc.detail}</p>
                    <a href="https://notecv.com/account" style="display:inline-block;background-color:#126CE0;color:#FFFFFF;font-size:13.5px;font-weight:600;text-decoration:none;padding:10px 20px;border-radius:999px;">${sc.ctaLabel}</a>
                  </td>
                </tr>
              </table>`
    const html = buildShellHtml({
      dict,
      brandText: dict.brandName,
      preheader: sc.preheader,
      title: sc.title,
      intro: sc.intro,
      bodyBlockHtml,
      warningText: sc.warning,
    })
    const text = [
      `${dict.brandName} — ${sc.title}`,
      '',
      sc.intro,
      sc.detail,
      '',
      `${sc.ctaLabel}: https://notecv.com/account`,
      '',
      sc.warning,
      dict.autoMailNote,
    ].join('\n')
    return {
      key,
      locale,
      brandName: dict.brandName,
      fromDisplay,
      subject: sc.subject,
      preheader: sc.preheader,
      html,
      text,
      variables: [],
    }
  }

  const sc =
    key === 'auth_register_otp'
      ? { ...dict.register, warning: `${dict.securityNotice} ${dict.ignoreNotice}`, brandText: dict.brandName, vars: ['code', 'expires_minutes'] as const }
      : key === 'auth_login_otp'
        ? { ...dict.login, warning: `${dict.securityNotice} ${dict.ignoreNotice}`, brandText: dict.brandName, vars: ['code', 'expires_minutes'] as const }
        : key === 'auth_reset_otp'
          ? { ...dict.reset, warning: `${dict.reset.warning} ${dict.securityNotice}`, brandText: dict.brandName, vars: ['code', 'expires_minutes'] as const }
          : { ...dict.genericOtp, warning: `${dict.securityNotice} ${dict.ignoreNotice}`, brandText: '{{brand}}', vars: ['brand', 'code', 'expires_minutes'] as const }

  const html = buildShellHtml({
    dict,
    brandText: sc.brandText,
    preheader: sc.preheader,
    title: sc.title,
    intro: sc.intro,
    bodyBlockHtml: buildOtpBlockHtml(dict),
    warningText: sc.warning,
  })

  const text = [
    `${sc.brandText} — ${sc.title}`,
    '',
    sc.intro,
    '',
    `${dict.codeLabel}: {{code}}`,
    dict.expiresLine,
    '',
    sc.warning,
    dict.autoMailNote,
  ].join('\n')

  return {
    key,
    locale,
    brandName: dict.brandName,
    fromDisplay,
    subject: sc.subject,
    preheader: sc.preheader,
    html,
    text,
    variables: sc.vars,
  }
}

export function renderEmailTemplateVars(
  template: string,
  vars: Record<string, string | number>,
): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, k) => {
    const val = vars[k]
    return val === undefined ? `{{${k}}}` : String(val)
  })
}

export function getAllAuthEmailTemplates(): EmailTemplateBundle[] {
  const keys: AuthEmailTemplateKey[] = [
    'otp',
    'auth_register_otp',
    'auth_login_otp',
    'auth_reset_otp',
    'auth_password_changed',
  ]
  const out: EmailTemplateBundle[] = []
  for (const key of keys) {
    for (const loc of SUPPORTED_EMAIL_LOCALES) {
      out.push(buildAuthEmailTemplate(key, loc))
    }
  }
  return out
}
