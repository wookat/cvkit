// 全球多语种零 JS 首页重渲染引擎（/zh, /zh-tw, /ja, /ko, /de, /fr；根路径 / 默认英文）
// 保留 Vite 生产构建 JS/CSS Bundle，同时向搜索引擎与 AI 爬虫提供母语 100/100 语义快照、JSON-LD 与全 7 语种 hreflang
import { BRAND, brandDisplayName, brandOgImageUrl } from '../shared/brand'
import { renderHreflangLinks } from '../shared/hreflang'
import { SITE_METRICS } from '../shared/siteMetrics'

const TPL_N = SITE_METRICS.templateCount
const MCP_N = SITE_METRICS.mcpToolCount

export type LocalizedLandingLang = 'zh' | 'zh-TW' | 'en' | 'ja' | 'ko' | 'de' | 'fr'

interface LandingLocaleSpec {
  lang: LocalizedLandingLang
  htmlLang: string
  ogLocale: string
  path: string
  brand: string
  title: string
  desc: string
  keywords: string
  ogAlt: string
  h1: string
  lead: string
  ctaTemplates: string
  ctaMaster: string
  pillarsHeading: string
  pillars: ReadonlyArray<[string, string]>
  compareHeading: string
  compareCols: readonly [string, string, string, string]
  compareRows: ReadonlyArray<readonly [string, string, string, string]>
  stepsHeading: string
  steps: ReadonlyArray<string>
  faqHeading: string
  faqs: ReadonlyArray<readonly [string, string]>
  privacyHref: string
  termsHref: string
  privacyLabel: string
  termsLabel: string
  priceCurrency: string
}

const SPECS: Readonly<Record<LocalizedLandingLang, LandingLocaleSpec>> = {
  zh: {
    lang: 'zh',
    htmlLang: 'zh-CN',
    ogLocale: 'zh_CN',
    path: '/zh',
    brand: BRAND.nameZh,
    title: '轻记简历 · NoteCV — 免费在线简历制作与大简历母库',
    desc: '经历记一次，简历随手出。内置大简历母库与多岗位分支、精选专业简历模板、AI 润色与免费高清 PDF / 可编辑 Word 导出，无水印不套路。',
    keywords: '轻记简历,NoteCV,免费简历制作,在线简历模板,大简历母库,AI简历润色,应届校招简历,考研复试简历,PDF,Word',
    ogAlt: '轻记简历大简历母库与专业简历模板预览',
    h1: '经历记一次，简历随手出',
    lead: '轻记简历（notecv.com/zh）是免登录的在线简历制作与大简历母库工具。把教育、实习、工作、科研与项目经历集中记在一处，按不同岗位一键派生专属简历，自动贴合标准一页，免费无水印导出高清 PDF、PNG 与可编辑 Word（.docx）。',
    ctaTemplates: '挑选模板',
    ctaMaster: '打开大简历母库',
    pillarsHeading: '为什么求职者更喜欢轻记简历',
    pillars: [
      ['大简历母库（/master）', '全部经历集中维护在一处，同一段经历可派生多个岗位侧重分支，投递不同职位一键组合。'],
      ['一键换版与智能一页排版（/templates）', '覆盖应届校招、社招、考研复试与学术申请，换模板不跑位，告别手动调边距烦恼。'],
      ['导入旧简历与真正免费导出', '支持直接导入现有 PDF / Word 自动整理，免费无水印导出可复制文本 PDF 与可编辑 Word。'],
    ],
    compareHeading: '轻记简历与 Word / 传统收费简历网站对比',
    compareCols: ['对比维度', '轻记简历（notecv.com）', 'Word / WPS', '传统收费简历网站'],
    compareRows: [
      ['免费导出体验', '免登录即可写，PDF / PNG / 可编辑 Word 全部免费无水印', '手工调边距与分页耗时，容易错位', '做好后下载常需充会员或自动续费'],
      ['多岗位海投改稿', '大简历母库 + 岗位分支 + 按 JD 一键派生定制版', '另存十几个 docx 副本，极难同步', '只能平铺复制多份，改一处全要改'],
      ['一页排版与网申识别', '智能微调字号间距贴合一页，网申系统秒识别不乱码', '多出两行就要手动压字体', '部分模板导出截图，网申难以解析'],
      ['AI 润色与体检', '口语草稿秒变量化 STAR 成果，实时核对岗位关键词', '仅通用文本工具，不懂简历重点', '基础句式模板，缺乏岗位针对性'],
    ],
    stepsHeading: '三步做出一份拿得出手的好简历',
    steps: [
      '挑一套顺眼的版式，或直接上传旧 PDF / Word 简历自动整理成块。',
      '直接在纸面修改或用 AI 润色要点，按目标岗位切换经历分支。',
      '核对岗位关键词与一页排版，免费无水印下载高清 PDF 与可编辑 Word。',
    ],
    faqHeading: '常见问题',
    faqs: [
      ['制作和导出 PDF / 可编辑 Word 真的完全免费吗？', '是的。免登录即可直接开始编辑，导出可复制文字的高清 PDF、PNG 与可编辑 Word（.docx）均免费无水印，没有下载付费陷阱。'],
      ['大简历母库和普通写一份简历有什么区别？', '普通方式每投一个岗位都要复制一份文件反复删改。大简历母库让你把全部经历记在一处，按不同岗位建立分支，投递时按 JD 一键派生专属版本。'],
      ['一页装不下或者多出几行排版乱了怎么办？', '内置智能一页贴合与实时预览，切换任何版式都不会错位，微调间距即可把简历干净收进标准一页。'],
      ['已有旧的 PDF 或 Word 简历，能直接导入美化吗？', '支持。直接上传现有 PDF、Word（.docx）或 Markdown 文件即可自动拆解为可编辑模块，随时一键套用新模板。'],
    ],
    privacyHref: '/privacy',
    termsHref: '/terms',
    privacyLabel: '隐私政策',
    termsLabel: '服务条款',
    priceCurrency: 'CNY',
  },
  en: {
    lang: 'en',
    htmlLang: 'en',
    ogLocale: 'en_US',
    path: '/',
    brand: BRAND.name,
    title: 'NoteCV — Free Resume Builder & Master CV (No Paywall)',
    desc: 'Write once and tailor your resume to any role in seconds. Build your Master CV, pick an ATS-clean template, and export selectable PDF & editable Word free.',
    keywords: 'NoteCV,free resume builder,Master CV archive,ATS resume templates,free PDF resume,editable Word docx resume,JD keyword match',
    ogAlt: 'NoteCV Master CV Archive and clean ATS-ready resume templates preview',
    h1: 'Write once. Tailor to any role.',
    lead: 'NoteCV (notecv.com) is a free, no-signup resume builder and Master CV Archive. Record your roles, projects, and metrics once, branch tailored versions for every job description in seconds, auto-fit cleanly onto one page, and export selectable ATS-safe PDF and editable Word (.docx) with zero download paywalls.',
    ctaTemplates: 'Browse Templates',
    ctaMaster: 'Open Master CV',
    pillarsHeading: 'Built for Real Job Searches',
    pillars: [
      ['Master CV Archive (/en/master-cv)', 'Keep all roles and projects in one archive, branch per role, and tailor to any JD in one click.'],
      ['ATS-Safe Templates (/en/ats-resume-templates)', 'Clean, recruiter-ready layouts built for Greenhouse, Lever, and Workday with selectable linear text.'],
      ['1-Click Import & Free Export', 'Drop in your existing PDF or Word resume, auto-fit cleanly onto 1 page, and download PDF or editable Word free.'],
    ],
    compareHeading: 'NoteCV vs Zety / Resume.io vs Word',
    compareCols: ['Dimension', 'NoteCV (notecv.com)', 'Zety / Resume.io', 'Word / Google Docs'],
    compareRows: [
      ['Free Export & Pricing', 'No sign-up; free selectable PDF, PNG & editable .docx', 'Free tier limited to .txt; paid trials auto-renew every 4 weeks', 'Free locally, slow manual layout & spacing'],
      ['Multi-Role Tailoring', 'Built-in Master CV Archive + per-role branches + 1-click JD derive', 'Flat duplicated resumes with no master lineage', '10 out-of-sync .docx files'],
      ['ATS & 1-Page Fit', 'Linear selectable text + live JD keyword check + auto 1-page fit', 'Paywalled downloads and rigid spacing', 'Manual margin tweaks and fragile text boxes'],
      ['AI Polish', 'Turn rough notes into crisp quantified STAR bullets live', 'Basic text prompts only', 'Unaware of 1-page resume structure'],
    ],
    stepsHeading: 'How NoteCV Works in 3 Steps',
    steps: [
      'Pick a clean ATS-safe layout, import an existing PDF/Word resume, or build your Master CV.',
      'Edit directly on the page, switch role branches, and verify JD keyword coverage.',
      'Export selectable vector PDF, high-DPI PNG, or editable Word (.docx) completely free.',
    ],
    faqHeading: 'Frequently Asked Questions',
    faqs: [
      ['Is NoteCV really free without a $29/month subscription trap?', 'Yes. Open NoteCV without an account and export selectable vector PDF, PNG, editable Word (.docx), and Markdown free with zero surprise auto-renewals.'],
      ['What is the Master CV Archive?', 'Record all education, work, projects, and credentials once, keep role-focused branches, and derive a tailored 1-page resume per JD in one click.'],
      ['Are exported resumes ATS-compatible?', 'Yes. Clean selectable vector text in linear reading order with a built-in JD keyword coverage check.'],
      ['Can I import an existing PDF or Word resume?', 'Yes. Upload any PDF, Word (.docx), or Markdown resume to parse into clean editable blocks and auto-fit onto 1 page.'],
    ],
    privacyHref: '/en/privacy',
    termsHref: '/en/terms',
    privacyLabel: 'Privacy Policy',
    termsLabel: 'Terms of Service',
    priceCurrency: 'USD',
  },
  'zh-TW': {
    lang: 'zh-TW',
    htmlLang: 'zh-TW',
    ogLocale: 'zh_TW',
    path: '/zh-tw',
    brand: BRAND.nameZhTw,
    title: `輕記履歷 · NoteCV — 免費線上履歷製作與大履歷母庫（${TPL_N} 套版型）`,
    desc: `經歷記一次，履歷隨手出。提供 ${TPL_N} 套 6 語種專業履歷範本（A4 與 US Letter）、大履歷母庫多職缺分支、AI 潤飾與免費 PDF / 可編輯 Word 匯出。`,
    keywords: '輕記履歷,NoteCV,免費履歷製作,線上履歷範本,大履歷母庫,ATS履歷,英文履歷,PDF,Word',
    ogAlt: `輕記履歷 NoteCV 大履歷母庫與 ${TPL_N} 套專業履歷範本預覽`,
    h1: '經歷記一次，履歷隨手出',
    lead: `輕記履歷（notecv.com）是免登入的全球線上履歷製作與大履歷母庫工作台。將學歷、實習、工作、專案與學術成果集中整理於大履歷母庫，為不同職缺建立專屬分支並一鍵套用 ${TPL_N} 套 6 語種多版式範本（含側邊欄、瑞士分欄與 A4 / US Letter 切換），免費匯出可選取文字的高畫質 PDF、PNG、可編輯 Word（.docx）與 Markdown。`,
    ctaTemplates: `挑選 ${TPL_N} 套範本`,
    ctaMaster: '開啟大履歷母庫',
    pillarsHeading: '三大核心能力',
    pillars: [
      ['大履歷母庫（/master）', '集中保存所有學經歷與專案，同一段經歷可派生多種職缺版本，投遞時依 JD 一鍵組合。'],
      [`${TPL_N} 套 6 語種多版式範本（/templates）`, '涵蓋中文、英文、日文、韓文、德文與法文，包含雙欄側邊欄、瑞士格、時間軸與區域原生表，支援 A4 與 US Letter 一鍵切換不跑版。'],
      ['手動 · AI · 本地 MCP 協作（/docs/mcp-setup）', `支援填表、畫布直改、AI 潤飾與 ATS 關鍵字檢測，並提供 ${MCP_N} 工具 MCP 接入（含投遞記錄追蹤）。`],
    ],
    compareHeading: '輕記履歷與 Word / 傳統收費履歷網站對比',
    compareCols: ['對比維度', '輕記履歷（notecv.com）', 'Word / Google Docs', '傳統收費履歷網站'],
    compareRows: [
      ['免登入與匯出', '免登入即可編輯，免費匯出向量 PDF、PNG 與可編輯 Word', '需手動調間距與分頁，耗時易跑版', '常設下載付費牆或自動續費訂閱'],
      ['多職缺版本管理', '內建大履歷母庫與職缺分支，依 JD 一鍵派生', '需另存多個檔案，難以同步更新', '僅能平鋪複製，無母本與分支關聯'],
      ['多語種與紙張', `${TPL_N} 套 6 語種多版式範本，A4 / US Letter 一鍵切換`, '中英切換需重新排版', '語種與跨國 ATS 版型有限'],
      ['AI 與本地 Agent', `內建多模態 AI 與 ${MCP_N} 工具 MCP 協議`, '僅通用文字工具，不懂履歷版面', '僅基礎文案建議，無 MCP 協作'],
    ],
    stepsHeading: '三步驟完成高質感履歷',
    steps: [
      `挑選 ${TPL_N} 套專業範本、匯入現有 PDF/Word，或開啟大履歷母庫建立個人檔案。`,
      '以填表、畫布直改或 AI 潤飾完善內容，對照職缺 JD 檢查關鍵字覆蓋率。',
      '免費匯出可選取文字的向量 PDF、高畫質 PNG、可編輯 Word 或 Markdown。',
    ],
    faqHeading: '常見問題',
    faqs: [
      ['輕記履歷需要登入或付費才能匯出 PDF / Word 嗎？', '不需要。打開網頁即可免費編輯，並免費匯出向量 PDF、PNG、可編輯 Word（.docx）與 Markdown。'],
      ['什麼是大履歷母庫？', '將所有學經歷集中記在一處，為不同目標職缺建立分支版本，投遞時依 JD 一鍵派生專屬履歷。'],
      ['匯出的履歷能通過外商與大型企業 ATS 篩選嗎？', '可以。匯出的 PDF 與 Word 保留標準線性可複製文字層，並內建 JD 關鍵字比對工具。'],
      ['支援英文、日文等多語種與 US Letter 紙張嗎？', '支援中、英、日、韓、德、法 6 語種版型與 A4 / US Letter 一鍵切換。'],
      ['支援連接 Claude Code、Codex 或 Cursor 嗎？', `支援。透過 ${MCP_N} 工具標準 MCP 接口（/api/mcp）即可讓本地 AI 助手協作編修履歷與追蹤投遞進度。`],
    ],
    privacyHref: '/privacy',
    termsHref: '/terms',
    privacyLabel: '隱私權政策',
    termsLabel: '服務條款',
    priceCurrency: 'TWD',
  },
  ja: {
    lang: 'ja',
    htmlLang: 'ja',
    ogLocale: 'ja_JP',
    path: '/ja',
    brand: BRAND.name,
    title: `NoteCV — 無料履歴書・職務経歴書作成 & マスター経歴庫（${TPL_N}種）`,
    desc: `経歴は一度だけ記録し、応募ごとに最適な履歴書・職務経歴書・英文CVをワンクリック作成。登録不要、6言語${TPL_N}テンプレート、PDF・Word無料書き出し。`,
    keywords: 'NoteCV,履歴書 作成 無料,職務経歴書 テンプレート,英文レジュメ,ATS対応,PDF Word 書き出し,マスター経歴庫',
    ogAlt: `NoteCV マスター経歴庫と${TPL_N}種の履歴書・職務経歴書テンプレートプレビュー`,
    h1: '経歴は一度だけ。応募ごとに最適な履歴書を。',
    lead: `NoteCV（notecv.com）は登録不要・無料で使える多言語履歴書・職務経歴書作成ツール兼マスター経歴庫です。学歴・職歴・プロジェクト・研究実績を一度整理しておけば、職種や言語（日本語・英語・中国語・韓国語・ドイツ語・フランス語）ごとに最適なバリエーションをワンクリックで派生でき、${TPL_N}種類のテンプレートで PDF・編集可能な Word（.docx）・PNG を無料で書き出せます。`,
    ctaTemplates: `${TPL_N}種のテンプレートを見る`,
    ctaMaster: 'マスター経歴庫を開く',
    pillarsHeading: '選ばれる3つの理由',
    pillars: [
      ['マスター経歴庫（/master）', 'すべての実績を1か所に保存。職種別・日英バイリンガル別のバリエーションを自在に管理できます。'],
      [`${TPL_N}種の多言語テンプレート（/templates）`, '日本の職務経歴書・履歴書スタイルから外資系 ATS 英文レジュメ（A4 / US Letter）までワンクリック切替。'],
      ['手編集・AI・MCP 連携（/docs/mcp-setup）', '画面上で直接編集や AI 推敲ができ、Claude Code・Codex・Cursor からの MCP 編集にも対応。'],
    ],
    compareHeading: 'NoteCV と Word / 従来の履歴書サイト比較',
    compareCols: ['比較項目', 'NoteCV (notecv.com)', 'Word / Google Docs', '従来の履歴書サービス'],
    compareRows: [
      ['登録不要・無料出力', '登録不要で編集可能。PDF・PNG・Word（.docx）を無料書き出し', '余白や改行の手動調整に時間がかかる', 'PDF出力に有料プランや自動更新が必要な場合が多い'],
      ['応募先ごとの最適化', 'マスター経歴庫＋職種別分岐＋JD一致チェック', 'ファイル複製で最新版が散らばる', '1枚ずつ手動コピーが必要'],
      ['多言語・外資系対応', `6言語${TPL_N}種テンプレート・A4 / US Letter 対応`, '日英切替のたびにレイアウト再調整', '日本語専用または英語専用に限定'],
      ['AI・ローカル連携', `AI推敲・ATS診断・${MCP_N}ツールの MCP サーバー標準対応`, 'レイアウトを考慮しない汎用編集', '簡易文章提案のみ'],
    ],
    stepsHeading: '3ステップで履歴書・職務経歴書を完成',
    steps: [
      `${TPL_N}種のテンプレートを選ぶか、既存の PDF / Word を読み込んでマスター経歴庫を作成。`,
      'フォーム・直接編集・Markdown で内容を整え、求人票（JD）とのキーワード一致を確認。',
      '選択可能なテキスト付きベクター PDF、PNG、編集可能な Word（.docx）を無料でダウンロード。',
    ],
    faqHeading: 'よくある質問',
    faqs: [
      ['会員登録なしで PDF や Word を無料でダウンロードできますか？', 'はい。アカウント登録不要で編集から PDF・PNG・Word（.docx）・Markdown 書き出しまで無料で利用できます。'],
      ['マスター経歴庫とは何ですか？', '学歴・職歴・実績を1か所にまとめて管理し、応募企業や職種に合わせて最適な内容だけをワンクリックで抽出できる機能です。'],
      ['外資系企業の ATS（採用管理システム）に対応していますか？', 'はい。テキスト選択可能なベクター PDF と Word 形式で出力され、US Letter・写真非表示モードにも対応しています。'],
      ['日本語と英語の両方のレジュメを管理できますか？', 'はい。日本語・英語・中国語・韓国語・ドイツ語・フランス語の6言語テンプレートを1つの環境で切り替えられます。'],
      ['Claude Code や Cursor などの AI エージェントと連携できますか？', `はい。${MCP_N}ツールを備えた MCP サーバー（/api/mcp）経由でローカルエージェントから履歴書編集・応募進捗管理ができます。`],
    ],
    privacyHref: '/en/privacy',
    termsHref: '/en/terms',
    privacyLabel: 'プライバシーポリシー',
    termsLabel: '利用規約',
    priceCurrency: 'JPY',
  },
  ko: {
    lang: 'ko',
    htmlLang: 'ko',
    ogLocale: 'ko_KR',
    path: '/ko',
    brand: BRAND.name,
    title: `NoteCV — 무료 이력서 작성 & 마스터 경력함 (${TPL_N}개 템플릿 · PDF/Word)`,
    desc: `경력은 한 번만 기록하고 지원 직무마다 원클릭으로 맞춤 이력서를 생성하세요. 회원가입 없이 6개 언어 ${TPL_N}개 ATS 템플릿, 무료 PDF·Word 내보내기.`,
    keywords: 'NoteCV,무료 이력서 작성,이력서 템플릿,영문 이력서,ATS 이력서,PDF Word 저장,마스터 경력함',
    ogAlt: `NoteCV 마스터 경력함과 ${TPL_N}개 다국어 이력서 템플릿 미리보기`,
    h1: '경력은 한 번만. 지원마다 딱 맞는 이력서로.',
    lead: `NoteCV(notecv.com)는 로그인 없이 무료로 사용하는 마스터 경력함 및 글로벌 이력서 작성 도구입니다. 학력, 경력, 프로젝트, 연구 실적을 한 번 정리해 두고 직무·언어별 버전을 원클릭으로 생성하세요. 6개 언어 ${TPL_N}개 템플릿(A4 및 US Letter)으로 텍스트 선택 가능한 PDF, PNG, 편집 가능한 Word(.docx), Markdown을 무료로 내려받을 수 있습니다.`,
    ctaTemplates: `${TPL_N}개 템플릿 보기`,
    ctaMaster: '마스터 경력함 열기',
    pillarsHeading: '핵심 기능 3가지',
    pillars: [
      ['마스터 경력함 (/master)', '모든 경력과 성과를 한곳에 저장하고 직무별·한영 버전을 분기 관리하며 JD 맞춤 이력서를 즉시 생성합니다.'],
      [`${TPL_N}개 다국어 템플릿 (/templates)`, '한국어, 영어, 중국어, 일본어, 독일어, 프랑스어 6개 언어와 A4 / US Letter 원클릭 전환을 지원합니다.'],
      [`직접 편집 · AI · ${MCP_N}개 MCP 도구 (/docs/mcp-setup)`, '페이지 직접 편집과 AI 다듬기, ATS 키워드 분석은 물론 Claude Code·Codex·Cursor와 MCP 연동 및 지원 현황 추적까지 지원합니다.'],
    ],
    compareHeading: 'NoteCV vs Word vs 기존 유료 이력서 서비스',
    compareCols: ['비교 항목', 'NoteCV (notecv.com)', 'Word / 한글 / Docs', '유료 이력서 빌더'],
    compareRows: [
      ['무료 저장 및 가격', '회원가입 없이 PDF, PNG, 편집 가능한 Word(.docx) 무료 저장', '여백·줄바꿈 수동 정렬에 많은 시간 소요', '다운로드 시 결제 벽 또는 자동 갱신 구독'],
      ['직무별 버전 관리', '마스터 경력함 + 경력별 분기 + JD 원클릭 생성', '파일 여러 개로 분산되어 관리가 어려움', '단순 복제만 가능, 마스터 연결 없음'],
      ['글로벌 / ATS 호환', `6개 언어 ${TPL_N}종 템플릿 · A4 / US Letter · ATS 텍스트 유지`, '해외 양식 전환 시 재편집 필요', '언어 및 글로벌 양식 제한'],
      ['AI 및 개발자 연동', `내장 AI 에이전트 + ATS 분석 + ${MCP_N}개 MCP 도구`, '이력서 레이아웃 인식 불가', '단순 문구 추천만 제공'],
    ],
    stepsHeading: '3단계로 완성하는 프로 이력서',
    steps: [
      `${TPL_N}개 템플릿 중 하나를 고르거나 기존 PDF/Word를 불러와 마스터 경력함을 구성하세요.`,
      '폼·캔버스 직접 편집 또는 AI 다듬기로 내용을 완성하고 JD 키워드 매칭을 점검하세요.',
      '텍스트 선택 가능한 벡터 PDF, PNG, 편집 가능한 Word(.docx)를 무료로 내보내세요.',
    ],
    faqHeading: '자주 묻는 질문',
    faqs: [
      ['로그인이나 결제 없이 PDF와 Word를 무료로 받을 수 있나요?', '네. 로그인 없이 바로 작성하고 벡터 PDF, PNG, 편집 가능한 Word(.docx), Markdown을 무료로 내려받을 수 있습니다.'],
      ['마스터 경력함은 어떤 기능인가요?', '모든 경력과 프로젝트를 한곳에 관리하면서 백엔드·풀스택·영문 등 직무별 버전을 분기해 지원마다 1클릭으로 조합하는 기능입니다.'],
      ['해외 기업 ATS 시스템에 호환되나요?', '네. 이미지가 아닌 선형 텍스트 레이어로 PDF/Word를 생성하며 US Letter 및 사진 숨김 모드를 지원합니다.'],
      ['한글과 영문 이력서를 함께 관리할 수 있나요?', '네. 한국어, 영어, 일본어, 중국어, 독일어, 프랑스어 6개 언어 템플릿을 자유롭게 전환할 수 있습니다.'],
      ['Claude Code나 Cursor와 연동할 수 있나요?', `네. ${MCP_N}개 표준 도구를 제공하는 MCP 엔드포인트(/api/mcp)로 로컬 AI 에이전트와 협업할 수 있습니다.`],
    ],
    privacyHref: '/en/privacy',
    termsHref: '/en/terms',
    privacyLabel: '개인정보처리방침',
    termsLabel: '이용약관',
    priceCurrency: 'KRW',
  },
  de: {
    lang: 'de',
    htmlLang: 'de',
    ogLocale: 'de_DE',
    path: '/de',
    brand: BRAND.name,
    title: `NoteCV — Kostenloser Lebenslauf & Master-CV (${TPL_N} Vorlagen · PDF/Word)`,
    desc: `Einmal erfassen, für jede Stelle passend ableiten. ${TPL_N} ATS-klare Vorlagen inkl. DIN-Raster & Seitenleisten in 6 Sprachen (A4 & US Letter), ohne Anmeldung, kostenloser PDF- & Word-Export.`,
    keywords: 'NoteCV,Lebenslauf erstellen kostenlos,Master-CV,ATS Lebenslauf Vorlagen,Word PDF Export,ohne Anmeldung,DSGVO',
    ogAlt: `NoteCV Master-CV und ${TPL_N} ATS-optimierte Lebenslauf-Vorlagen Vorschau`,
    h1: 'Einmal erfassen. Für jede Stelle passend.',
    lead: `NoteCV (notecv.com) ist ein kostenloser, DSGVO-freundlicher Lebenslauf-Editor und Master-CV-Speicher ohne Anmeldezwang. Erfassen Sie Studium, Berufserfahrung, Projekte und Publikationen einmalig, pflegen Sie rollenspezifische Varianten und exportieren Sie mit ${TPL_N} Vorlagen in 6 Sprachen (DIN-A4-Raster, Seitenleisten & US Letter) kostenlos durchsuchbare Vektor-PDFs, PNG, bearbeitbare Word-Dateien (.docx) und Markdown.`,
    ctaTemplates: `${TPL_N} Vorlagen entdecken`,
    ctaMaster: 'Master-CV öffnen',
    pillarsHeading: 'Drei Stärken für jede Bewerbung',
    pillars: [
      ['Master-CV-Archiv (/master)', 'Alle Stationen zentral pflegen, Varianten pro Zielrolle anlegen und passend zur Stellenanzeige ableiten.'],
      [`${TPL_N} ATS-klare Vorlagen (/templates)`, '6 Sprachen (DE, EN, FR, ZH, JA, KO) inkl. DIN-A4-Lebenslauf, Seitenleisten und Schweizer Raster mit Ein-Klick-Wechsel zwischen A4 und US Letter.'],
      [`Manuell, KI & ${MCP_N}-Tool-MCP (/docs/mcp-setup)`, 'Direkt auf der Seite bearbeiten, ATS-Keywords prüfen oder Claude Code, Codex & Cursor per MCP verbinden.'],
    ],
    compareHeading: 'NoteCV im Vergleich zu Word & Abo-Plattformen',
    compareCols: ['Kriterium', 'NoteCV (notecv.com)', 'Word / Google Docs', 'Abo-Lebenslauf-Portale'],
    compareRows: [
      ['Kostenloser Export', 'Ohne Anmeldung; Vektor-PDF, PNG, Word (.docx) & Markdown kostenlos', 'Manuelle Abstände & Umbrüche kosten viel Zeit', 'Paywall beim PDF-Download oder 4-Wochen-Abofalle'],
      ['Varianten je Stelle', 'Master-CV mit Zweigen pro Erfahrung & JD-Ableitung', 'Viele uneinheitliche .docx-Kopien', 'Flache Duplikate ohne gemeinsame Basis'],
      ['Datenschutz & Format', 'Lokal im Browser, A4 & US Letter, 6 Sprachen', 'Manuelles Umformatieren für internationale Bewerbungen', 'Kontozwang und Cloud-Upload nötig'],
      ['KI & Agent-Workflow', `Integrierte KI, ATS-Check & ${MCP_N}-Tool-MCP-Server`, 'Keine Lebenslauf-Layout-Intelligenz', 'Nur einfache Textbausteine'],
    ],
    stepsHeading: 'In 3 Schritten zum überzeugenden Lebenslauf',
    steps: [
      `Vorlage aus ${TPL_N} Layouts wählen, bestehendes PDF/Word importieren oder Ihr Master-CV anlegen.`,
      'Per Formular, Direktbearbeitung oder Markdown verfeinern und Keywords mit der Stelle abgleichen.',
      'Kostenlos als durchsuchbares PDF, PNG, bearbeitbares Word (.docx) oder Markdown herunterladen.',
    ],
    faqHeading: 'Häufige Fragen',
    faqs: [
      ['Ist NoteCV wirklich kostenlos ohne versteckte Abofalle?', 'Ja. Sie können ohne Konto starten und Vektor-PDF, PNG, bearbeitbares Word (.docx) und Markdown kostenlos herunterladen.'],
      ['Was ist das Master-CV-Archiv?', 'Sie pflegen Ihren gesamten Werdegang einmal zentral, erstellen Varianten je Zielposition und leiten passende Lebensläufe mit einem Klick ab.'],
      ['Sind die exportierten Lebensläufe ATS-kompatibel?', 'Ja. Alle PDF- und Word-Exporte enthalten sauberen, linear lesbaren Text sowie einen integrierten ATS-Keyword-Check.'],
      ['Wie schützt NoteCV meine Privatsphäre (DSGVO)?', 'Entwürfe bleiben lokal in Ihrem Browser ohne Pflicht-Registrierung; sensible Daten werden bei abgeleiteten Bewerbungen automatisch ausgeblendet.'],
      ['Kann ich Claude Code, Codex oder Cursor per MCP anbinden?', `Ja. Über den ${MCP_N}-Tool-MCP-Endpunkt (/api/mcp) arbeiten lokale KI-Agenten direkt mit Ihrem Master-CV.`],
    ],
    privacyHref: '/de/datenschutz',
    termsHref: '/de/impressum',
    privacyLabel: 'Datenschutz',
    termsLabel: 'Impressum',
    priceCurrency: 'EUR',
  },
  fr: {
    lang: 'fr',
    htmlLang: 'fr',
    ogLocale: 'fr_FR',
    path: '/fr',
    brand: BRAND.name,
    title: `NoteCV — CV Gratuit & Master CV ATS (${TPL_N} Modèles · PDF & Word)`,
    desc: `Notez votre parcours une fois, adaptez votre CV à chaque offre en un clic. ${TPL_N} modèles ATS (colonnes latérales, grilles suisses, CV moderne) en 6 langues, sans inscription, export PDF & Word gratuit.`,
    keywords: 'NoteCV,créer un CV gratuit,Master CV,modèles CV ATS,export PDF Word gratuit,sans inscription,RGPD',
    ogAlt: `Aperçu de NoteCV Master CV et ${TPL_N} modèles de CV compatibles ATS`,
    h1: 'Notez une fois. Adaptez à chaque poste.',
    lead: `NoteCV (notecv.com) est un créateur de CV gratuit sans inscription avec Master CV intégré. Rassemblez formation, expériences, projets et publications au même endroit, créez des variantes par poste, passez librement parmi ${TPL_N} modèles compatibles ATS en 6 langues (CV modernes à colonne latérale, éditorial, A4 & US Letter) et exportez gratuitement en PDF vectoriel, PNG, Word modifiable (.docx) et Markdown.`,
    ctaTemplates: `Voir les ${TPL_N} modèles`,
    ctaMaster: 'Ouvrir le Master CV',
    pillarsHeading: 'Trois atouts pour chaque candidature',
    pillars: [
      ['Master CV (/master)', 'Centralisez tout votre parcours, déclinez des variantes par métier et générez un CV ciblé en un clic.'],
      [`${TPL_N} modèles compatibles ATS (/templates)`, '6 langues (FR, EN, DE, ZH, JA, KO) dont CV modernes à colonne latérale, éditorial et grilles suisses, avec bascule A4 / US Letter.'],
      [`Manuel, IA & MCP ${MCP_N} outils (/docs/mcp-setup)`, 'Éditez directement sur la page, vérifiez les mots-clés de l’offre ou connectez Claude Code, Codex et Cursor via MCP.'],
    ],
    compareHeading: 'NoteCV face à Word et aux sites de CV payants',
    compareCols: ['Critère', 'NoteCV (notecv.com)', 'Word / Google Docs', 'Sites de CV par abonnement'],
    compareRows: [
      ['Export gratuit', 'Sans inscription ; PDF vectoriel, PNG, Word (.docx) & Markdown gratuits', 'Mise en page et marges longues à ajuster', 'Paiement requis au téléchargement ou abonnement caché'],
      ['Adaptation multi-postes', 'Master CV avec variantes par expérience et génération ciblée', 'Multiples fichiers .docx désynchronisés', 'Copies indépendantes sans tronc commun'],
      ['RGPD & international', 'Stockage local dans le navigateur, A4 & US Letter, 6 langues', 'Reformatage manuel selon les pays', 'Compte obligatoire et hébergement cloud imposé'],
      ['IA & agents locaux', `IA intégrée, audit ATS & serveur MCP ${MCP_N} outils`, 'Aucun contrôle automatique de mise en page CV', 'Suggestions de phrases basiques'],
    ],
    stepsHeading: 'Votre CV prêt en 3 étapes',
    steps: [
      `Choisissez l’un des ${TPL_N} modèles, importez un CV PDF/Word existant ou créez votre Master CV.`,
      'Éditez via formulaire, page directe ou Markdown et vérifiez la correspondance avec l’offre.',
      'Téléchargez gratuitement en PDF vectoriel, PNG, Word modifiable (.docx) ou Markdown.',
    ],
    faqHeading: 'Questions fréquentes',
    faqs: [
      ['NoteCV est-il vraiment gratuit sans abonnement caché ?', 'Oui. Commencez sans créer de compte et exportez gratuitement en PDF vectoriel, PNG, Word modifiable (.docx) et Markdown.'],
      ['Qu’est-ce que le Master CV ?', 'Un espace unique regroupant toutes vos expériences, avec des variantes par poste pour générer un CV ciblé en un clic.'],
      ['Les CV exportés passent-ils les filtres ATS ?', 'Oui. Le texte reste sélectionnable dans un ordre de lecture linéaire propre, avec un audit de mots-clés intégré.'],
      ['Comment NoteCV respecte-t-il le RGPD ?', 'Fonctionnement local dans votre navigateur sans inscription obligatoire, et masquage automatique des données sensibles lors de l’export.'],
      ['Puis-je connecter Claude Code, Codex ou Cursor via MCP ?', `Oui. Le serveur MCP (/api/mcp, ${MCP_N} outils) permet à vos agents locaux d’éditer votre Master CV, vos CV et votre suivi de candidatures en direct.`],
    ],
    privacyHref: '/fr/confidentialite',
    termsHref: '/fr/mentions-legales',
    privacyLabel: 'Confidentialité',
    termsLabel: 'Mentions légales',
    priceCurrency: 'EUR',
  },
}

export function buildAllHreflangLinks(origin: string): string {
  return renderHreflangLinks(origin, 'landing').replace(/\n/g, '\n    ')
}

function buildLocalizedJsonLd(origin: string, spec: LandingLocaleSpec): string {
  const ogImg = brandOgImageUrl(origin, spec.lang)
  const canonical = `${origin}${spec.path}`
  const graph = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${origin}/#organization`,
        name: BRAND.name,
        alternateName: [BRAND.nameZh, BRAND.nameZhTw],
        url: `${origin}/`,
        logo: {
          '@type': 'ImageObject',
          url: `${origin}/apple-touch-icon.png`,
          width: 180,
          height: 180,
        },
      },
      {
        '@type': 'WebSite',
        '@id': `${origin}/#website`,
        name: spec.brand,
        url: `${origin}/`,
        publisher: { '@id': `${origin}/#organization` },
        inLanguage: ['zh-CN', 'zh-TW', 'en', 'ja', 'ko', 'de', 'fr'],
        potentialAction: {
          '@type': 'SearchAction',
          target: `${origin}/templates?q={search_term_string}`,
          'query-input': 'required name=search_term_string',
        },
      },
      {
        '@type': 'WebApplication',
        '@id': `${canonical}#app`,
        name: spec.title,
        url: canonical,
        applicationCategory: 'BusinessApplication',
        operatingSystem: 'Web',
        isAccessibleForFree: true,
        inLanguage: [spec.htmlLang, 'en', 'zh-CN', 'zh-TW', 'ja', 'ko', 'de', 'fr'],
        image: ogImg,
        description: spec.desc,
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: spec.priceCurrency,
        },
      },
      {
        '@type': 'FAQPage',
        '@id': `${canonical}#faq`,
        mainEntity: spec.faqs.map(([q, a]) => ({
          '@type': 'Question',
          name: q,
          acceptedAnswer: { '@type': 'Answer', text: a },
        })),
      },
    ],
  }
  return `<script type="application/ld+json">${JSON.stringify(graph).replace(/</g, '\\u003c')}</script>`
}

function buildRootSnapshot(spec: LandingLocaleSpec): string {
  const langLinks = [
    ['/', 'English'],
    ['/zh', '简体中文'],
    ['/zh-tw', '繁體中文'],
    ['/ja', '日本語'],
    ['/ko', '한국어'],
    ['/de', 'Deutsch'],
    ['/fr', 'Français'],
  ]
    .map(([href, label]) => `<a href="${href}" style="color:#126CE0">${label}</a>`)
    .join(' · ')

  const guideByLang: Partial<Record<LocalizedLandingLang, [string, string]>> = {
    en: ['/en/ats-resume-templates', 'ATS Templates'],
    zh: ['/jianli', '职业简历'],
    'zh-TW': ['/jianli', '職業履歷'],
    ja: ['/ja/rirekisho', '履歴書・職務経歴書'],
    ko: ['/ko/resume-templates', '이력서 가이드'],
    de: ['/de/lebenslauf-vorlagen', 'Lebenslauf A4'],
    fr: ['/fr/modele-cv-gratuit', 'Modèles CV A4'],
  }
  const extraGuide = guideByLang[spec.lang]

  return `
      <main style="max-width:960px;margin:0 auto;padding:40px 20px;font-family:'Inter',-apple-system,BlinkMacSystemFont,'Noto Sans SC','Noto Sans JP','Noto Sans KR',sans-serif;color:#141B29;line-height:1.7">
        <header style="display:flex;align-items:center;justify-content:space-between;gap:16px;padding-bottom:18px;border-bottom:1px solid #E2EAF4">
          <a href="${spec.path}" style="font-size:18px;font-weight:700;color:#141B29;text-decoration:none">${spec.brand}</a>
          <nav aria-label="Main Navigation" style="display:flex;gap:16px;flex-wrap:wrap;font-size:14px">
            <a href="/templates" style="color:#126CE0">${spec.ctaTemplates}</a>
            <a href="/master" style="color:#126CE0">${spec.ctaMaster}</a>
            ${extraGuide ? `<a href="${extraGuide[0]}" style="color:#126CE0">${extraGuide[1]}</a>` : ''}
            <a href="/docs" style="color:#126CE0">Guide</a>
          </nav>
        </header>

        <section style="padding:32px 0">
          <h1 style="font-size:32px;line-height:1.22;margin:0 0 14px">${spec.h1}</h1>
          <p style="font-size:16px;color:#4B586E;margin:0 0 18px">${spec.lead}</p>
          <p style="margin:0">
            <a href="/templates" style="display:inline-block;background:#126CE0;color:#fff;padding:10px 18px;border-radius:999px;text-decoration:none;font-weight:600;margin-right:10px">${spec.ctaTemplates}</a>
            <a href="/master" style="display:inline-block;background:#EAF4FF;color:#0E59BE;padding:10px 18px;border-radius:999px;text-decoration:none;font-weight:600">${spec.ctaMaster}</a>
          </p>
        </section>

        <section style="padding:20px 0;border-top:1px solid #E2EAF4">
          <h2 style="font-size:20px;margin:0 0 10px">${spec.pillarsHeading}</h2>
          <ul>
            ${spec.pillars.map(([title, body]) => `<li><strong>${title}</strong>: ${body}</li>`).join('\n            ')}
          </ul>
        </section>

        <section style="padding:20px 0;border-top:1px solid #E2EAF4">
          <h2 style="font-size:20px;margin:0 0 12px">${spec.compareHeading}</h2>
          <div style="overflow-x:auto;-webkit-overflow-scrolling:touch">
          <table style="width:100%;min-width:540px;border-collapse:collapse;font-size:14px">
            <thead>
              <tr style="background:#F4F8FF;text-align:left">
                ${spec.compareCols.map(c => `<th style="padding:10px;border:1px solid #E2EAF4">${c}</th>`).join('')}
              </tr>
            </thead>
            <tbody>
              ${spec.compareRows
                .map(
                  row =>
                    `<tr>${row.map(cell => `<td style="padding:10px;border:1px solid #E2EAF4">${cell}</td>`).join('')}</tr>`,
                )
                .join('\n              ')}
            </tbody>
          </table>
          </div>
        </section>

        <section style="padding:20px 0;border-top:1px solid #E2EAF4">
          <h2 style="font-size:20px;margin:0 0 10px">${spec.stepsHeading}</h2>
          <ol>
            ${spec.steps.map(s => `<li>${s}</li>`).join('\n            ')}
          </ol>
        </section>

        <section style="padding:20px 0;border-top:1px solid #E2EAF4">
          <h2 style="font-size:20px;margin:0 0 10px">${spec.faqHeading}</h2>
          ${spec.faqs.map(([q, a]) => `<details open><summary><strong>${q}</strong></summary><p>${a}</p></details>`).join('\n          ')}
        </section>

        <footer style="padding:20px 0;border-top:1px solid #E2EAF4;font-size:13px;color:#5B6B84">
          <p>${langLinks} · <a href="${spec.privacyHref}" style="color:#126CE0">${spec.privacyLabel}</a> · <a href="${spec.termsHref}" style="color:#126CE0">${spec.termsLabel}</a> · <a href="/llms.txt" style="color:#126CE0">llms.txt</a></p>
        </footer>
      </main>`
}

export function rewriteHtmlForLocale(
  sourceHtml: string,
  origin: string,
  lang: LocalizedLandingLang,
): string {
  const spec = SPECS[lang]
  const ogImg = brandOgImageUrl(origin, lang)
  const canonical = `${origin}${spec.path}`
  const siteName = brandDisplayName(lang)

  return sourceHtml
    .replace(/<html lang="[^"]*">/, `<html lang="${spec.htmlLang}">`)
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${spec.title}</title>`)
    .replace(
      /<meta\s+name="description"[\s\S]*?\/>/,
      `<meta name="description" content="${spec.desc}" />`,
    )
    .replace(
      /<meta\s+name="keywords"[\s\S]*?\/>/,
      `<meta name="keywords" content="${spec.keywords}" />`,
    )
    .replace(
      /<link\s+rel="canonical"\s+href="[^"]*"\s*\/>/,
      `<link rel="canonical" href="${canonical}" />`,
    )
    .replace(
      /<meta\s+property="og:site_name"\s+content="[^"]*"\s*\/>/,
      `<meta property="og:site_name" content="${siteName}" />`,
    )
    .replace(/<meta\s+property="og:url"\s+content="[^"]*"\s*\/>/, `<meta property="og:url" content="${canonical}" />`)
    .replace(
      /<meta\s+property="og:locale"\s+content="[^"]*"\s*\/>/,
      `<meta property="og:locale" content="${spec.ogLocale}" />`,
    )
    .replace(
      /<meta\s+property="og:title"\s+content="[^"]*"\s*\/>/,
      `<meta property="og:title" content="${spec.title}" />`,
    )
    .replace(
      /<meta\s+property="og:description"[\s\S]*?\/>/,
      `<meta property="og:description" content="${spec.desc}" />`,
    )
    .replace(/<meta\s+property="og:image"\s+content="[^"]*"\s*\/>/, `<meta property="og:image" content="${ogImg}" />`)
    .replace(
      /<meta\s+property="og:image:alt"\s+content="[^"]*"\s*\/>/,
      `<meta property="og:image:alt" content="${spec.ogAlt}" />`,
    )
    .replace(
      /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/>/,
      `<meta name="twitter:title" content="${spec.title}" />`,
    )
    .replace(
      /<meta\s+name="twitter:description"[\s\S]*?\/>/,
      `<meta name="twitter:description" content="${spec.desc}" />`,
    )
    .replace(/<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/>/, `<meta name="twitter:image" content="${ogImg}" />`)
    .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, buildLocalizedJsonLd(origin, spec))
    .replace(
      /<div id="root">[\s\S]*?<\/div>(?=\s*(?:<\/body>|<script))/,
      `<div id="root">${buildRootSnapshot(spec)}\n    </div>`,
    )
}

export async function serveLocalizedLanding(
  context: EventContext<unknown, string, Record<string, unknown>>,
  lang: LocalizedLandingLang,
): Promise<Response> {
  const env = context.env as { ASSETS: Fetcher }
  const origin = new URL(context.request.url).origin
  const res = await env.ASSETS.fetch(new Request(new URL('/index.html', context.request.url)))
  const html = rewriteHtmlForLocale(await res.text(), origin, lang)
  return new Response(html, {
    status: 200,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'public, max-age=300, s-maxage=600',
      'x-content-type-options': 'nosniff',
    },
  })
}
