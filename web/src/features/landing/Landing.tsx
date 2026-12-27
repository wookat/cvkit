// 产品官网落地页（/）：纯白晴蓝扁平设计系统 · 统一品牌主标 · 交互式「大简历母库多分支 / 极简填表」双模演示 · 三大核心壁垒 · 8 套跨行业精选 · GEO 对比表 & FAQ
import { useState } from 'react'
import { BRAND, brandDisplayName, brandHostOf } from '../../../../shared/brand'
import { detectRegionProfile } from '../../../../shared/localeRegion'
import QuickImportButton from '../../components/QuickImportButton'
import ResumeThumb from '../../components/ResumeThumb'
import { trackFunnelEvent } from '../../core/analytics'
import { useI18n } from '../../core/i18n'
import { useTheme } from '../../core/theme'
import { Badge, BrandMark, Button, DropdownMenu, Icon, IconButton, SwatchPicker, Switch } from '../../design-system'
import { CATALOG_MAP, coverImgSrc, SORTED_CATALOG_ENTRIES } from '../resume/composer'
import { cleanCardTags } from '../templates/taxonomy'

const CROSS_INDUSTRY_FEATURED = [
  'fg_25_cn_campus_pro',
  'fg_26_cn_tech_senior',
  'fg_37_cn_mechanical_eng',
  'fg_40_cn_grad_reexam',
  'fg_42_cn_accounting_cpa',
  'fg_44_cn_media_pr',
  'fg_45_cn_medical_nurse',
  'fg_01_ivy_classic',
].filter(id => Boolean(CATALOG_MAP[id]))

const TOTAL_TEMPLATES = SORTED_CATALOG_ENTRIES.length

const STAGE_VARS = [
  'var(--stage-blue)',
  'var(--stage-purple)',
  'var(--stage-green)',
  'var(--stage-neutral)',
  'var(--stage-coral)',
  'var(--stage-amber)',
] as const

const HERO_SWATCHES = [
  { hex: '#126CE0', label: '晴空蓝' },
  { hex: '#0F4C81', label: '深海蓝' },
  { hex: '#047857', label: '青翠绿' },
  { hex: '#4F46E5', label: '靛青蓝' },
  { hex: '#141B29', label: '墨石黑' },
] as const

type MasterBranchKey = 'origin' | 'backend' | 'fullstack' | 'english'

const MASTER_BRANCHES: ReadonlyArray<{
  key: MasterBranchKey
  labelZh: string
  labelEn: string
  roleZh: string
  roleEn: string
  bulletsZh: readonly string[]
  bulletsEn: readonly string[]
}> = [
  {
    key: 'origin',
    labelZh: '母本 · 原始母本',
    labelEn: 'Origin · Master',
    roleZh: '高级研发工程师 · AI 协同平台',
    roleEn: 'Senior Software Engineer · AI Platform',
    bulletsZh: [
      '带队 4 人从 0 到 1 搭建企业级文档协同与 Agent 工作台，服务 12 万+ 活跃用户与 300+ 企业团队。',
      '设计边缘云无服务器架构，支撑高峰 2,400 QPS，单月基础设施成本下降 68%。',
    ],
    bulletsEn: [
      'Led a 4-engineer squad building an AI document & agent workbench serving 120k+ active users.',
      'Architected serverless edge APIs sustaining 2,400 peak QPS while reducing monthly infra spend by 68%.',
    ],
  },
  {
    key: 'backend',
    labelZh: '后端高并发版',
    labelEn: 'Backend Scale',
    roleZh: '后端架构师 · 分布式边缘网关',
    roleEn: 'Backend Architect · Distributed Edge',
    bulletsZh: [
      '主导多区域边缘缓存与队列削峰改造，峰值 2,400 QPS 下核心接口 P99 延迟由 310ms 降至 42ms。',
      '构建零停机 D1/R2 读写分离与内容寻址媒体网关，单月云成本压降 68%，可用性达 99.98%。',
    ],
    bulletsEn: [
      'Cut P99 API latency from 310ms to 42ms at 2,400 peak QPS via edge caching and queue backpressure.',
      'Built content-addressed object storage and read-replicated SQL layer achieving 99.98% uptime (-68% cost).',
    ],
  },
  {
    key: 'fullstack',
    labelZh: '全栈与前端版',
    labelEn: 'Full-Stack UI',
    roleZh: '全栈技术负责人 · 实时画布工作台',
    roleEn: 'Full-Stack Lead · Live Canvas Studio',
    bulletsZh: [
      '重构 React 19 + TypeScript 实时 A4 排版画布与三态编辑器，首屏 LCP 由 2.7s 优化至 1.05s。',
      '沉淀统一设计 Token 与 200 套模板像素回归门禁，页面迭代缺陷率下降 74%。',
    ],
    bulletsEn: [
      'Rebuilt the React 19 + TypeScript live A4 canvas editor, improving LCP from 2.7s to 1.05s.',
      'Shipped unified design tokens and a 200-template visual regression gate, cutting UI regressions by 74%.',
    ],
  },
  {
    key: 'english',
    labelZh: '英文专业版',
    labelEn: 'Global English',
    roleZh: 'Senior Full-Stack & AI Platform Engineer',
    roleEn: 'Senior Full-Stack & AI Platform Engineer',
    bulletsZh: [
      'Spearheaded a 4-engineer team delivering an AI-native resume workbench for 120k+ global users.',
      'Reduced cloud infra spend by 68% at 2,400 peak QPS while launching a 39-tool MCP agent interface.',
    ],
    bulletsEn: [
      'Spearheaded a 4-engineer team delivering an AI-native resume workbench for 120k+ global users.',
      'Reduced cloud infra spend by 68% at 2,400 peak QPS while launching a 39-tool MCP agent interface.',
    ],
  },
] as const

const PERSONAS = [
  {
    icon: 'list' as const,
    tone: 'bg-[var(--accent-soft)] text-[var(--accent-fg)]',
    tagKey: 'landing.persona1.tag' as const,
    titleKey: 'landing.persona1.title' as const,
    descKey: 'landing.persona1.desc' as const,
  },
  {
    icon: 'layout-grid' as const,
    tone: 'bg-[var(--status-success-bg)] text-[var(--status-success-fg)]',
    tagKey: 'landing.persona2.tag' as const,
    titleKey: 'landing.persona2.title' as const,
    descKey: 'landing.persona2.desc' as const,
  },
  {
    icon: 'wand' as const,
    tone: 'bg-[var(--comp-soft)] text-[var(--comp-fg)]',
    tagKey: 'landing.persona3.tag' as const,
    titleKey: 'landing.persona3.title' as const,
    descKey: 'landing.persona3.desc' as const,
  },
] as const

const COMPARE_ROWS: ReadonlyArray<{
  dimZh: string
  dimEn: string
  cvkitZh: string
  cvkitEn: string
  wordZh: string
  wordEn: string
  paidZh: string
  paidEn: string
}> = [
  {
    dimZh: '免登录与导出收费',
    dimEn: 'No-Login & Pricing',
    cvkitZh: '免登录即写，高清矢量 PDF / PNG / 可编辑 Word / MD 免费导出',
    cvkitEn: 'Start without login; free vector PDF, PNG, editable .docx & MD — zero $29/mo renewal trap',
    wordZh: '本地免费，但手动调边距与换页耗时易错位',
    wordEn: 'Free locally, tedious manual spacing and broken page breaks',
    paidZh: '多数需先注册，导出高清 PDF 或换模板常遇付费墙',
    paidEn: 'Free tier stuck on .txt; $2 trial auto-renews at ~$26–$30 every 4 weeks',
  },
  {
    dimZh: '多岗位版本管理',
    dimEn: 'Multi-Role Tailoring',
    cvkitZh: '内置「大简历母库」+ 经历分支 + 按 JD 一键派生投递',
    cvkitEn: 'Built-in Master CV Archive + role branches + 1-click JD derive',
    wordZh: '手动另存 10 个 .docx 文件，改一处全要重改',
    wordEn: 'Scattered .docx copies with no shared master source',
    paidZh: '仅平铺复制多份简历，缺乏母本与分支血缘',
    paidEn: 'Flat duplicated resumes with no lineage or branching',
  },
  {
    dimZh: '模板与排版自由度',
    dimEn: 'Templates & Editing',
    cvkitZh: '200 套 6 语种旗舰模板，填表 / 画布 / Markdown / CSS 四态同步',
    cvkitEn: '200 flagship 6-language templates; Form, Canvas, MD & Custom CSS',
    wordZh: '增删一行字容易整页垮版，换模板等于重写',
    wordEn: 'One line edit breaks pagination; restyling means retyping',
    paidZh: '免费模板稀少，固定表单无法控源码或细调版式',
    paidEn: 'Few free skins; rigid forms with zero Markdown or CSS control',
  },
  {
    dimZh: 'ATS 机筛与隐私保护',
    dimEn: 'ATS & Privacy',
    cvkitZh: '可复制文本层 + 内置 ATS 体检 + 派生时自动脱敏身份证/住址',
    cvkitEn: 'Clean selectable text + live ATS audit + auto privacy redaction',
    wordZh: '若用文本框/复杂表格极易被大厂 ATS 解析乱码',
    wordEn: 'Text boxes and nested tables frequently break ATS parsers',
    paidZh: '部分导出图片化 PDF，难以自查 JD 关键词缺口',
    paidEn: 'Some export raster PDFs with limited ATS transparency',
  },
  {
    dimZh: 'AI 与本地 Agent 协同',
    dimEn: 'AI & Local MCP',
    cvkitZh: '云端多模态 AI Agent + 39 工具标准 MCP 一句话接入本地工具',
    cvkitEn: 'Cloud multimodal AI Agent + 39-tool MCP for Claude/Codex/Cursor',
    wordZh: '仅通用文本润色，不懂一页排版与岗位匹配',
    wordEn: 'Generic text plugins unaware of page fit or resume layout',
    paidZh: '基础单轮改写，不支持本地 Agent 协议与实时联调',
    paidEn: 'Basic single-turn rewrite; no MCP or local agent workflow',
  },
] as const

const LANDING_FAQS: ReadonlyArray<{ qZh: string; aZh: string; qEn: string; aEn: string }> = [
  {
    qZh: '简记 NoteCV 制作和导出 PDF / Word 简历真的免费吗？必须先注册登录吗？',
    aZh: '打开简记 NoteCV 即可直接挑选模板或建立大简历母库，无需注册登录，草稿自动保存在本地浏览器。基础编辑、全部 200 套官方旗舰模板切换，以及高清矢量 PDF、PNG、可编辑 Word（.docx）和 Markdown 导出均免费可用；登录账号后额外获得多端云同步、公开分享页与个人 MCP 令牌。',
    qEn: 'Is NoteCV really free without a $29/month subscription trap?',
    aEn: 'Yes. Start immediately in your browser without signing up. Core editing, all 200 official flagship templates, and selectable vector PDF, PNG, editable Word (.docx), and Markdown exports are free — with zero surprise 4-week auto-renewals.',
  },
  {
    qZh: '什么是「大简历母库」？它和普通做一份简历有什么区别？',
    aZh: '普通简历工具每投一个岗位都要复制一份文档反复删改。简记 NoteCV 的大简历母库让你像维护个人档案馆一样，把所有教育、实习、工作、科研、项目与个人/学术信息一次性录全；同一段经历可以派生多个岗位侧重分支（如后端高并发版、全栈版、一页精简版、英文版），投递时粘贴目标 JD 即可一键勾选匹配分支并套用任意模板生成定制简历。',
    qEn: 'What is the Master CV Archive and how does it differ from a regular resume file?',
    aEn: 'Instead of juggling 10 separate Word files, NoteCV Master CV Archive stores all your education, work, research, projects, and personal/academic details in one place. Each experience supports multiple role-specific branches, so you can paste any job description and derive a tailored resume in one click.',
  },
  {
    qZh: '导出的简历能通过大厂和外企的 ATS 机筛系统吗？',
    aZh: '可以。简记 NoteCV 导出的矢量 PDF 与 .docx 保留干净、按正常阅读顺序排列的可复制文字层，不会使用破坏解析的浮层文本框或整页截图。编辑器内置 ATS 关键词体检工具，可对照目标 JD 实时检查关键词覆盖、量化成果密度与模块完整度。',
    qEn: 'Are exported resumes compatible with US, UK, and European ATS screeners?',
    aEn: 'Yes. Exported PDFs and .docx files keep clean selectable text in natural reading order with zero floating text-box traps, photo-free US Letter & A4 layouts, and an instant built-in ATS keyword audit.',
  },
  {
    qZh: '大简历母库里填写了身份证号、家庭地址等隐私信息安全吗？',
    aZh: '大简历母库支持完整记录个人档案以便日常查阅与网申填表；当你按 JD 派生投递简历或调用 AI 助手润色时，系统会自动脱敏隐藏身份证号、详细家庭地址与紧急联系人，且默认不把附件图片带入投递简历，避免隐私误泄。',
    qEn: 'How does NoteCV protect GDPR privacy and sensitive personal details?',
    aEn: 'NoteCV is local-first in your browser with no forced cloud upload. ID numbers, full street addresses, and emergency contacts stay in your private archive only and are automatically redacted whenever you derive a resume or call AI rewriting.',
  },
  {
    qZh: '支持英文、日文、韩文、德法语简历以及 US Letter 纸幅吗？',
    aZh: '支持。200 套官方旗舰模板涵盖中、英、日、韩、德、法 6 种纯语种简历版式，覆盖欧美外企、日企履历书/职务经历书、海外申博学术 CV 等场景，并支持 A4（210×297mm）与 US Letter（8.5×11in）双纸幅一键切换。',
    qEn: 'Does NoteCV support multi-language resumes and both US Letter and A4?',
    aEn: 'Yes. The 200 flagship templates cover English, Chinese, Japanese, Korean, German, and French layouts with 1-click switching between US Letter (8.5×11 in) and A4 (210×297 mm).',
  },
  {
    qZh: '怎么用本地的 Claude Code、Codex、Antigravity 或 Cursor 帮我改简历？',
    aZh: '在账号中心生成一个个人 cvk_* 令牌后，可按「使用指南 → MCP 接入」或 /install.md 一句话接入简记 NoteCV 的 39 工具标准 MCP 接口（/api/mcp）。本地 Agent 可直接读取你的大简历母库、新增岗位分支、精确按行改写简历并做 ATS 审计，你还能在实时导播台同步查看每一处修改。',
    qEn: 'How can I connect Claude Code, Codex, Antigravity, or Cursor via MCP?',
    aEn: 'Create a personal token in Account Settings and connect any MCP client to /api/mcp (39 tools) using the 1-line guide at /docs/mcp-setup. Your agent can update your Master CV, patch resumes line-by-line, and stream edits to Live Watch.',
  },
] as const

const SEO_ROLE_LINKS = [
  ['qianduan', '前端工程师简历'],
  ['java-houduan', 'Java 后端简历'],
  ['suanfa', 'AI 算法工程师简历'],
  ['chanpin-jingli', '产品经理简历'],
  ['shuju-fenxi', '数据分析师简历'],
  ['kaoyan-fushi', '考研复试简历'],
  ['hushi', '护士简历模板'],
] as const

export default function Landing({
  isAuthed = false,
  authLoading = false,
  userName = '',
  hasDrafts = false,
  onEnter,
  onGoMaster,
  onGoResumes,
  onGoCommunity,
  onGoAccount,
  onGoAccountAgent,
  onGoDocs,
  onPickTemplate,
  onOpenResume,
  onStartWithAi,
  onLogin,
}: {
  isAuthed?: boolean
  authLoading?: boolean
  userName?: string
  hasDrafts?: boolean
  onEnter: () => void
  onGoMaster?: () => void
  onGoResumes: () => void
  onGoCommunity?: () => void
  onGoAccount: () => void
  onGoAccountAgent?: () => void
  onGoDocs?: () => void
  onPickTemplate: (templateId: string) => void
  onOpenResume?: (resumeId: string) => void
  onStartWithAi?: () => void
  onLogin: () => void
}) {
  const { dark, toggleDark } = useTheme()
  const { locale, toggleLocale, t } = useI18n()
  const isEn = locale === 'en'
  const brandLabel = brandDisplayName(locale)
  const regionProfile = detectRegionProfile(typeof navigator !== 'undefined' ? navigator.language : '', locale)

  const [demoTab, setDemoTab] = useState<'master' | 'form'>('master')
  const [heroAccent, setHeroAccent] = useState('#126CE0')
  const [activeBranch, setActiveBranch] = useState<MasterBranchKey>('origin')
  const [activeMasterBlock, setActiveMasterBlock] = useState<'work' | 'edu' | 'proj'>('work')
  const [demoCols, setDemoCols] = useState<'2col' | '3col'>('3col')
  const [entries, setEntries] = useState({ intern1: true, intern2: true, research: true })

  const branchObj = MASTER_BRANCHES.find(b => b.key === activeBranch) ?? MASTER_BRANCHES[0]
  const goMaster = onGoMaster ?? onEnter

  return (
    <div className="min-h-screen flex flex-col bg-[var(--surface-card)] text-[var(--ink-primary)]">
      {/* 60px 纯白统一品牌顶栏 */}
      <header className="sticky top-0 z-[var(--z-header)] h-[60px] border-b border-[var(--border-default)] bg-[var(--surface-card)]">
        <div className="max-w-[1200px] mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-6">
            <a
              href={isEn ? '/en' : '/'}
              className="flex items-center gap-2 font-bold text-[16px] tracking-normal text-[var(--ink-primary)] shrink-0"
            >
              <BrandMark size={22} />
              <span>{brandLabel}</span>
            </a>
            <nav aria-label="官网导航" className="hidden md:flex items-center gap-1 text-[13px] font-medium">
              <button
                type="button"
                onClick={onEnter}
                className="h-8 px-3.5 rounded-full text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)] cursor-pointer transition-colors"
              >
                {t('nav.templates')}
              </button>
              <button
                type="button"
                onClick={goMaster}
                className="h-8 px-3.5 rounded-full text-[var(--accent-fg)] bg-[var(--accent-soft)]/70 hover:bg-[var(--accent-soft)] cursor-pointer transition-colors font-semibold"
              >
                {isEn ? 'Master CV' : '大简历母库'}
              </button>
              <button
                type="button"
                onClick={onGoResumes}
                className="h-8 px-3.5 rounded-full text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)] cursor-pointer transition-colors"
              >
                {t('nav.resumes')}
              </button>
              {onGoCommunity ? (
                <button
                  type="button"
                  onClick={onGoCommunity}
                  className="h-8 px-3.5 rounded-full text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)] cursor-pointer transition-colors"
                >
                  {isEn ? 'Community' : '实战社区'}
                </button>
              ) : (
                <a
                  href="/gallery"
                  className="inline-flex items-center gap-1 h-8 px-3.5 rounded-full text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)] transition-colors"
                >
                  <span>{t('landing.nav.gallery')}</span>
                </a>
              )}
              <button
                type="button"
                onClick={onGoDocs}
                className="h-8 px-3.5 rounded-full text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)] cursor-pointer transition-colors"
              >
                {t('nav.docs')}
              </button>
            </nav>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <div className="md:hidden">
              <DropdownMenu
                align="right"
                widthClass="min-w-[176px]"
                trigger={({ open, toggle }) => (
                  <IconButton
                    icon="menu"
                    label={isEn ? 'Navigation menu' : '打开导航菜单'}
                    size="sm"
                    aria-expanded={open}
                    onClick={toggle}
                  />
                )}
                items={[
                  { id: 'nav-tpl', label: t('nav.templates'), icon: 'layout-grid', onSelect: onEnter },
                  { id: 'nav-master', label: isEn ? 'Master CV' : '大简历母库', icon: 'layers', onSelect: goMaster },
                  { id: 'nav-res', label: t('nav.resumes'), icon: 'file-text', onSelect: onGoResumes },
                  ...(onGoCommunity
                    ? [{ id: 'nav-comm', label: isEn ? 'Community' : '实战社区', icon: 'comment' as const, onSelect: onGoCommunity }]
                    : []),
                  ...(onGoDocs
                    ? [{ id: 'nav-docs', label: t('nav.docs'), icon: 'book-open' as const, onSelect: onGoDocs }]
                    : []),
                ]}
              />
            </div>
            <button
              type="button"
              onClick={toggleLocale}
              aria-label={t('nav.langSwitch')}
              title={t('nav.langSwitch')}
              className="inline-flex items-center justify-center h-7 px-2 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-subtle)] hover:bg-[var(--surface-hover)] font-studio-mono text-[11px] font-semibold text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer transition-colors"
            >
              {t('nav.langBadge')}
            </button>
            <IconButton
              icon={dark ? 'sun' : 'moon'}
              label={dark ? t('nav.themeToLight') : t('nav.themeToDark')}
              size="sm"
              onClick={toggleDark}
            />
            {authLoading ? (
              <span className="inline-block h-7 w-16 rounded-[var(--radius-md)] bg-[var(--surface-subtle)] animate-pulse" aria-hidden="true" />
            ) : isAuthed ? (
              <Button variant="ghost" size="sm" icon="user" onClick={onGoAccount}>
                <span className="hidden sm:inline max-w-[110px] truncate">{userName || t('landing.nav.account')}</span>
                <span className="sm:hidden">{t('landing.nav.accountShort')}</span>
              </Button>
            ) : (
              <Button variant="ghost" size="sm" onClick={onLogin}>
                {t('nav.login')}
              </Button>
            )}
            <Button
              variant="primary"
              size="sm"
              iconRight="arrow-right"
              onClick={isAuthed || hasDrafts ? onGoResumes : onEnter}
            >
              {isAuthed || hasDrafts ? t('landing.nav.workspace') : t('landing.nav.startFree')}
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* 1. 明朗清透主视觉 Hero */}
        <section className="max-w-[960px] mx-auto text-center pt-12 sm:pt-16 pb-10 px-5">
          <div className="mb-5 flex justify-center">
            <div className="inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[var(--accent-soft)] text-[var(--accent-fg)] text-[12px] font-medium leading-snug text-center max-w-full">
              <Icon name="sparkles" size={12} className="shrink-0" />
              <span>
                {isEn
                  ? `${TOTAL_TEMPLATES} 6-Language Templates · Master CV Archive · Free PDF & Word`
                  : `${TOTAL_TEMPLATES} 套 6 语种官方模板 · 大简历母库 · 高清 PDF / Word 免费导出`}
              </span>
            </div>
          </div>

          <h1
            className={`text-[28px] sm:text-[38px] font-bold leading-[1.22] text-[var(--ink-primary)] ${
              isEn ? 'tracking-[-0.03em]' : 'tracking-normal'
            }`}
          >
            {isEn ? (
              <>
                Build your <span className="text-[var(--accent-fg)]">Master CV</span> once.
                <br className="hidden sm:inline" /> Tailor every application in one click.
              </>
            ) : (
              <>
                一次写好<span className="text-[var(--accent-fg)]">大简历母库</span>，
                <br className="sm:hidden" />
                按 JD 一键派生投递
              </>
            )}
          </h1>

          <p className="mt-4 text-[14.5px] sm:text-[16px] text-[var(--ink-secondary)] max-w-[680px] mx-auto leading-[1.72]">
            {isEn
              ? 'No sign-up required. Pick from 200 pixel-calibrated templates or maintain all your life experiences in a structured Master CV Archive with multi-role branches, cloud AI Agent & 39-tool MCP, then export clean ATS-ready PDF and Word for free.'
              : '免登录打开即写——既可以挑选 200 套官方旗舰模板像填表一样几分钟出稿，也能把教育、实习、科研与项目全部沉淀在「大简历母库」，按不同岗位一键派生定制简历，免费导出矢量 PDF 与可编辑 Word。'}
          </p>

          <div className="mt-7 grid grid-cols-1 sm:flex sm:items-center sm:justify-center gap-2.5 max-w-[520px] sm:max-w-none mx-auto">
            <Button
              variant="primary"
              size="lg"
              iconRight="arrow-right"
              className="w-full sm:w-auto"
              onClick={() => {
                trackFunnelEvent('landing_cta', locale)
                onEnter()
              }}
            >
              {isEn ? `Explore ${TOTAL_TEMPLATES} Templates` : `挑选 ${TOTAL_TEMPLATES} 套模板开始`}
            </Button>
            <Button
              variant="accent"
              size="lg"
              icon="layers"
              className="w-full sm:w-auto"
              onClick={() => {
                trackFunnelEvent('master_open', locale)
                goMaster()
              }}
            >
              {isEn ? 'Open Master CV Archive' : '建立我的大简历母库'}
            </Button>
            {onOpenResume && (
              <QuickImportButton
                variant="secondary"
                size="lg"
                className="w-full sm:w-auto"
                onImported={onOpenResume}
              />
            )}
          </div>

          {/* 4 项硬核事实信任条 */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[12.5px] text-[var(--ink-secondary)]">
            {[
              isEn ? 'No sign-up · Zero $29/mo trap' : '免登录即写，草稿存本地',
              isEn ? 'Free vector PDF & editable .docx' : '矢量 PDF / Word 免费导出',
              isEn ? regionProfile.badgeEn : regionProfile.badgeZh,
              isEn ? 'Cloud AI Agent + 39-tool MCP' : '云端 AI Agent + 39 工具 MCP',
            ].map(item => (
              <span key={item} className="inline-flex items-center gap-1.5">
                <Icon name="check" size={13} className="text-[var(--status-success-fg)] shrink-0" />
                <span>{item}</span>
              </span>
            ))}
          </div>

          {(isAuthed || hasDrafts) && (
            <div className="mt-3.5 flex justify-center gap-2">
              <Button variant="ghost" size="sm" icon="file-text" onClick={onGoResumes}>
                {t('landing.hero.ctaResumes')}
              </Button>
              {onStartWithAi && (
                <Button variant="ghost" size="sm" icon="sparkles" onClick={onStartWithAi}>
                  {isEn ? 'AI Agent Builder' : 'AI 对话做简历'}
                </Button>
              )}
            </div>
          )}
        </section>

        {/* 2. 双模互动体验台：大简历母库多分支实时联动 / 极简填表实时排版 */}
        <section className="max-w-[1200px] mx-auto px-4 sm:px-6 pb-16">
          <div className="rounded-[var(--radius-xl)] border border-[var(--border-default)] canvas-stage p-4 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-3 flex-wrap pb-3.5 border-b border-[var(--border-default)]/70">
              <div className="inline-flex items-center gap-1 p-1 rounded-full bg-[var(--surface-card)] border border-[var(--border-default)] max-w-full">
                <button
                  type="button"
                  aria-pressed={demoTab === 'master'}
                  onClick={() => setDemoTab('master')}
                  className={`min-h-7 px-3 sm:px-3.5 py-1 rounded-full text-[12px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                    demoTab === 'master'
                      ? 'bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)]'
                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  <span className="hidden sm:inline">
                    {isEn ? 'Master CV · Role Branches' : '大简历母库 · 切换岗位分支'}
                  </span>
                  <span className="sm:hidden">{isEn ? 'Master Branches' : '大简历多分支'}</span>
                </button>
                <button
                  type="button"
                  aria-pressed={demoTab === 'form'}
                  onClick={() => setDemoTab('form')}
                  className={`min-h-7 px-3 sm:px-3.5 py-1 rounded-full text-[12px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                    demoTab === 'form'
                      ? 'bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)]'
                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  <span className="hidden sm:inline">
                    {isEn ? 'Form Editor · 2/3-Col Live' : '极简填表 · 2列/3列实时排版'}
                  </span>
                  <span className="sm:hidden">{isEn ? 'Form 2/3-Col' : '极简填表排版'}</span>
                </button>
              </div>
              <Badge tone="success">
                {demoTab === 'master'
                  ? isEn
                    ? '✓ Click any branch pill to see live A4 sync'
                    : '✓ 点选左侧分支胶囊，右侧 A4 实时定位切换'
                  : t('landing.demo.fitBadge')}
              </Badge>
            </div>

            {demoTab === 'master' ? (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                {/* 左：迷你大简历母库分块与分支选择器 */}
                <div className="lg:col-span-5 flex flex-col justify-between gap-3.5">
                  <div className="space-y-2.5">
                    {/* 核心经历分块（支持点选 4 个分支实时切换右侧纸面） */}
                    <div
                      onClick={() => setActiveMasterBlock('work')}
                      className={`rounded-[var(--radius-xl)] border p-4 bg-[var(--surface-card)] cursor-pointer transition-colors space-y-2.5 ${
                        activeMasterBlock === 'work'
                          ? 'border-[var(--brand-ring)] bg-[var(--surface-sky)]/35'
                          : 'border-[var(--border-default)] hover:border-[var(--border-floating)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[11.5px]">
                        <span className="inline-flex items-center gap-1.5 font-medium text-[var(--ink-secondary)]">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#126CE0]" aria-hidden="true" />
                          <span>{isEn ? 'Work Experience' : '工作经历'}</span>
                          <span className="text-[var(--border-strong)]">·</span>
                          <span className="font-studio-mono text-[var(--ink-muted)]">
                            {isEn ? '2024.04 – Present' : '2024.04 - 至今'}
                          </span>
                        </span>
                        {activeMasterBlock === 'work' && (
                          <span className="text-[11px] font-medium text-[var(--accent-fg)]">
                            {isEn ? '● Synced' : '● 右侧定位中'}
                          </span>
                        )}
                      </div>
                      <div className="text-[14px] font-semibold text-[var(--ink-primary)]">
                        {isEn ? 'Nebula AI · Platform Engineering Lead' : '星云智联科技 · 高级研发工程师'}
                      </div>
                      <p className="text-[12px] text-[var(--ink-secondary)] leading-relaxed line-clamp-2">
                        {isEn ? branchObj.bulletsEn[0] : branchObj.bulletsZh[0]}
                      </p>
                      <div className="flex items-center gap-1.5 flex-wrap pt-1 border-t border-[var(--border-default)]/70">
                        <span className="text-[11px] text-[var(--ink-muted)] mr-0.5">
                          {isEn ? 'Branches (4)' : '分支 (4)'}
                        </span>
                        {MASTER_BRANCHES.map(b => {
                          const on = activeBranch === b.key
                          return (
                            <button
                              key={b.key}
                              type="button"
                              aria-pressed={on}
                              onClick={e => {
                                e.stopPropagation()
                                setActiveBranch(b.key)
                                setActiveMasterBlock('work')
                              }}
                              className={`h-7 px-2.5 rounded-full text-[11.5px] font-medium cursor-pointer transition-colors ${
                                on
                                  ? 'bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)]'
                                  : 'bg-[var(--surface-card)] border border-[var(--border-default)] text-[var(--ink-secondary)] hover:border-[var(--brand-ring)] hover:text-[var(--accent-fg)]'
                              }`}
                            >
                              {isEn ? b.labelEn : b.labelZh}
                            </button>
                          )
                        })}
                      </div>
                    </div>

                    {/* 教育背景分块（通用必带） */}
                    <button
                      type="button"
                      onClick={() => setActiveMasterBlock('edu')}
                      className={`w-full text-left rounded-[var(--radius-xl)] border p-3.5 bg-[var(--surface-card)] cursor-pointer transition-colors space-y-1.5 ${
                        activeMasterBlock === 'edu'
                          ? 'border-[var(--brand-ring)] bg-[var(--surface-sky)]/35'
                          : 'border-[var(--border-default)] hover:border-[var(--border-floating)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[11.5px]">
                        <span className="inline-flex items-center gap-1.5 font-medium text-[var(--ink-secondary)]">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#0E8A56]" aria-hidden="true" />
                          <span>{isEn ? 'Education' : '教育背景'}</span>
                          <Badge tone="success">{isEn ? 'Always Keep' : '通用必带'}</Badge>
                        </span>
                        <span className="font-studio-mono text-[11px] text-[var(--ink-muted)]">2020 - 2023</span>
                      </div>
                      <div className="text-[13.5px] font-semibold text-[var(--ink-primary)]">
                        {isEn ? 'Zhejiang University · M.Eng Computer Science' : '浙江大学 · 计算机科学与技术（硕士）'}
                      </div>
                    </button>

                    {/* 开源项目分块 */}
                    <button
                      type="button"
                      onClick={() => setActiveMasterBlock('proj')}
                      className={`w-full text-left rounded-[var(--radius-xl)] border p-3.5 bg-[var(--surface-card)] cursor-pointer transition-colors space-y-1.5 ${
                        activeMasterBlock === 'proj'
                          ? 'border-[var(--brand-ring)] bg-[var(--surface-sky)]/35'
                          : 'border-[var(--border-default)] hover:border-[var(--border-floating)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[11.5px]">
                        <span className="inline-flex items-center gap-1.5 font-medium text-[var(--ink-secondary)]">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#6D5CE7]" aria-hidden="true" />
                          <span>{isEn ? 'Projects' : '项目经历'}</span>
                        </span>
                        <span className="font-studio-mono text-[11px] text-[var(--ink-muted)]">
                          {isEn ? '2025 – Present' : '2025 - 至今'}
                        </span>
                      </div>
                      <div className="text-[13.5px] font-semibold text-[var(--ink-primary)]">
                        {isEn ? 'NoteCV · AI-Native Master CV & 200-Template Studio' : '简记 NoteCV · AI 原生大简历母库与 200 模板工作台'}
                      </div>
                    </button>

                    {/* 配色切换 */}
                    <div className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] px-3.5 py-2.5 flex items-center justify-between gap-3">
                      <span className="text-[11.5px] font-medium text-[var(--ink-muted)]">
                        {isEn ? 'Accent Theme' : '一键换主题色'}
                      </span>
                      <SwatchPicker value={heroAccent} options={HERO_SWATCHES} onChange={setHeroAccent} />
                    </div>
                  </div>

                  <Button variant="primary" size="md" iconRight="arrow-right" className="w-full" onClick={goMaster}>
                    {isEn ? 'Build My Master CV Archive' : '立即建立我的大简历母库'}
                  </Button>
                </div>

                {/* 右：实时同步高亮的 A4 纸面 */}
                <div className="lg:col-span-7 flex flex-col items-center justify-center">
                  <div className="w-full max-w-[430px]">
                    <div className="flex items-center justify-between mb-1.5 text-[11px]">
                      <span className="font-medium text-[var(--accent-fg)]">
                        {isEn
                          ? `Live Preview · ${branchObj.labelEn}`
                          : `实时大简历纸面 · ${branchObj.labelZh}`}
                      </span>
                      <span className="font-studio-mono text-[var(--ink-muted)]">
                        {isEn
                          ? `${regionProfile.defaultPaper === 'letter' ? 'US Letter' : 'A4'} · Auto Privacy Redaction`
                          : 'A4 · 自动脱敏隐私字段'}
                      </span>
                    </div>
                    <div className="aspect-[210/297] w-full bg-[var(--paper-bg,#FFFFFF)] text-[#18181B] border border-[var(--border-floating)] rounded-[var(--radius-sm)] p-5 sm:p-6 overflow-hidden text-[10px] leading-[1.6] transition-colors">
                      <div className="pb-2.5 mb-3 border-b" style={{ borderColor: `${heroAccent}44` }}>
                        <div className="text-[17px] font-bold tracking-tight text-[#111114]">
                          {isEn || activeBranch === 'english' ? 'Zhixing Chen' : '陈知行'}
                        </div>
                        <div className="text-[9.5px] text-[#52525B] mt-0.5">
                          {isEn || activeBranch === 'english'
                            ? 'Shanghai · 138-0571-8826 · zhixing@example.com · github.com/chenzhixing'
                            : '上海 · 138-0571-8826 · zhixing@example.com · github.com/chenzhixing'}
                        </div>
                      </div>

                      {/* 教育背景 */}
                      <div
                        className={`mb-2.5 rounded-[var(--radius-sm)] px-1.5 py-1 -mx-1.5 transition-colors ${
                          activeMasterBlock === 'edu' ? 'bg-[#126CE0]/10' : ''
                        }`}
                      >
                        <div className="flex items-center gap-1.5 mb-1">
                          <span className="w-1.5 h-1.5 rounded-[1.5px]" style={{ backgroundColor: heroAccent }} />
                          <span className="font-bold text-[10.5px] text-[#111114]">
                            {isEn || activeBranch === 'english' ? 'Education' : '教育背景'}
                          </span>
                        </div>
                        <div className="flex items-baseline justify-between font-semibold text-[#18181B]">
                          <span className="truncate">
                            {isEn || activeBranch === 'english'
                              ? 'Zhejiang University · M.Eng CS (GPA 3.92/4.0)'
                              : '浙江大学 · 计算机科学与技术（硕士 · GPA 3.92）'}
                          </span>
                          <span className="font-studio-mono font-normal text-[#71717A] text-[9px] shrink-0">
                            2020–2023
                          </span>
                        </div>
                      </div>

                      {/* 工作经历（随左侧分支实时变化） */}
                      <div
                        className={`mb-2.5 rounded-[var(--radius-sm)] px-1.5 py-1 -mx-1.5 transition-colors ${
                          activeMasterBlock === 'work' ? 'bg-[#126CE0]/10' : ''
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <div className="flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 rounded-[1.5px]" style={{ backgroundColor: heroAccent }} />
                            <span className="font-bold text-[10.5px] text-[#111114]">
                              {isEn || activeBranch === 'english' ? 'Experience' : '工作经历'}
                            </span>
                          </div>
                          <span
                            className="text-[8.5px] font-semibold px-1.5 py-0.5 rounded-full"
                            style={{ backgroundColor: `${heroAccent}18`, color: heroAccent }}
                          >
                            {isEn ? branchObj.labelEn : branchObj.labelZh}
                          </span>
                        </div>
                        <div className="flex items-baseline justify-between font-semibold text-[#18181B]">
                          <span className="truncate">
                            {isEn || activeBranch === 'english'
                              ? `Nebula AI · ${branchObj.roleEn}`
                              : `星云智联科技 · ${branchObj.roleZh}`}
                          </span>
                          <span className="font-studio-mono font-normal text-[#71717A] text-[9px] shrink-0">
                            {isEn || activeBranch === 'english' ? '2024.04–Present' : '2024.04–至今'}
                          </span>
                        </div>
                        <ul className="list-disc pl-4 mt-1 space-y-1 text-[#3F3F46]">
                          {(isEn ? branchObj.bulletsEn : branchObj.bulletsZh).map(line => (
                            <li key={line}>{line}</li>
                          ))}
                        </ul>
                      </div>

                      {/* 项目经历 */}
                      <div
                        className={`mb-2.5 rounded-[var(--radius-sm)] px-1.5 py-1 -mx-1.5 transition-colors ${
                          activeMasterBlock === 'proj' ? 'bg-[#126CE0]/10' : ''
                        }`}
                      >
                        <div className="flex items-center gap-1.5 mb-1">
                          <span className="w-1.5 h-1.5 rounded-[1.5px]" style={{ backgroundColor: heroAccent }} />
                          <span className="font-bold text-[10.5px] text-[#111114]">
                            {isEn || activeBranch === 'english' ? 'Featured Project' : '核心项目'}
                          </span>
                        </div>
                        <div className="flex items-baseline justify-between font-semibold text-[#18181B]">
                          <span className="truncate">
                            {isEn || activeBranch === 'english'
                              ? 'NoteCV · Master CV Studio & 39-Tool MCP'
                              : '简记 NoteCV · 大简历母库与 200 模板全栈工作台'}
                          </span>
                          <span className="font-studio-mono font-normal text-[#71717A] text-[9px] shrink-0">
                            {isEn || activeBranch === 'english' ? '2025–Present' : '2025–至今'}
                          </span>
                        </div>
                        <ul className="list-disc pl-4 mt-1 space-y-0.5 text-[#3F3F46]">
                          <li>
                            {isEn || activeBranch === 'english'
                              ? 'Built CVMD 1.0 multi-column layout engine with 200 pixel-calibrated templates and lossless PDF/DOCX export.'
                              : '构建 CVMD 1.0 多栏排版内核，打通 200 套像素回归皮肤与高清 PDF / Word 导出。'}
                          </li>
                        </ul>
                      </div>

                      {/* 专业技能 */}
                      <div>
                        <div className="flex items-center gap-1.5 mb-1">
                          <span className="w-1.5 h-1.5 rounded-[1.5px]" style={{ backgroundColor: heroAccent }} />
                          <span className="font-bold text-[10.5px] text-[#111114]">
                            {isEn || activeBranch === 'english' ? 'Skills' : '专业技能'}
                          </span>
                        </div>
                        <div className="text-[#3F3F46]">
                          TypeScript · React 19 · Go · Distributed Systems · Cloudflare Workers · AI Agent / MCP
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                {/* 左：交互式迷你填表卡片 */}
                <div className="lg:col-span-5 rounded-[var(--radius-xl)] bg-[var(--surface-card)] border border-[var(--border-default)] p-4 flex flex-col justify-between gap-4">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-[12px] font-semibold text-[var(--ink-primary)]">{t('landing.demo.cardLabel')}</span>
                      <span className="text-[11px] text-[var(--ink-muted)]">{isEn ? 'Zero syntax' : '所填即所得'}</span>
                    </div>

                    <div className="space-y-1.5">
                      <div className="text-[11px] font-medium text-[var(--ink-muted)]">{t('landing.demo.layoutLabel')}</div>
                      <div className="grid grid-cols-2 gap-1.5 p-0.5 rounded-[var(--radius-md)] bg-[var(--surface-subtle)]">
                        {(
                          [
                            { v: '2col', label: t('landing.demo.col2') },
                            { v: '3col', label: t('landing.demo.col3') },
                          ] as const
                        ).map(opt => {
                          const active = demoCols === opt.v
                          return (
                            <button
                              key={opt.v}
                              type="button"
                              aria-pressed={active}
                              onClick={() => setDemoCols(opt.v)}
                              className={`h-7 rounded-[var(--radius-md)] text-xs font-medium cursor-pointer transition-colors ${
                                active
                                  ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] border border-[var(--border-default)]'
                                  : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                              }`}
                            >
                              {opt.label}
                            </button>
                          )
                        })}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="text-[11px] font-medium text-[var(--ink-muted)]">{t('landing.demo.entriesLabel')}</div>
                      <div className="space-y-1.5 text-xs">
                        <div className="px-3 py-2 rounded-[var(--radius-md)] bg-[var(--surface-subtle)] flex items-center justify-between gap-2">
                          <span className="font-medium truncate">
                            {isEn ? 'Entry 1 · Internship Experience' : '经历 1 · 核心实习经历'}
                          </span>
                          <Switch
                            checked={entries.intern1}
                            onCheckedChange={v => setEntries(prev => ({ ...prev, intern1: v }))}
                            label="切换经历 1"
                            hideLabel
                          />
                        </div>
                        <div className="px-3 py-2 rounded-[var(--radius-md)] bg-[var(--surface-subtle)] flex items-center justify-between gap-2">
                          <span className="font-medium truncate">
                            {isEn ? 'Entry 2 · Campus / Second Role' : '经历 2 · 第二段实践经历'}
                          </span>
                          <Switch
                            checked={entries.intern2}
                            onCheckedChange={v => setEntries(prev => ({ ...prev, intern2: v }))}
                            label="切换经历 2"
                            hideLabel
                          />
                        </div>
                        <div className="px-3 py-2 rounded-[var(--radius-md)] bg-[var(--surface-subtle)] flex items-center justify-between gap-2">
                          <span className="font-medium truncate">
                            {isEn ? 'Module · Research & Projects' : '模块 · 项目与科研成果'}
                          </span>
                          <Switch
                            checked={entries.research}
                            onCheckedChange={v => setEntries(prev => ({ ...prev, research: v }))}
                            label="切换项目与科研"
                            hideLabel
                          />
                        </div>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="text-[11px] font-medium text-[var(--ink-muted)]">{t('landing.demo.colorLabel')}</div>
                      <SwatchPicker value={heroAccent} options={HERO_SWATCHES} onChange={setHeroAccent} />
                    </div>
                  </div>

                  <Button variant="primary" size="md" iconRight="arrow-right" className="w-full" onClick={onEnter}>
                    {t('landing.demo.enter')}
                  </Button>
                </div>

                {/* 右：实时同步的 A4 成稿画板 */}
                <div className="lg:col-span-7 flex flex-col items-center justify-center">
                  <div className="w-full max-w-[430px]">
                    <div className="flex items-center justify-between mb-1.5 text-[11px]">
                      <span className="font-medium" style={{ color: heroAccent }}>
                        {isEn ? 'Live A4 Resume Preview' : '实时简历预览 · A4 一页版'}
                      </span>
                      <span className="font-studio-mono text-[var(--ink-muted)]">210 × 297 mm</span>
                    </div>
                    <div className="aspect-[210/297] w-full bg-[var(--paper-bg,#FFFFFF)] text-[#18181B] border border-[var(--border-floating)] rounded-[var(--radius-sm)] p-5 sm:p-6 overflow-hidden text-[10px] leading-[1.58] transition-colors">
                      <div className="pb-2.5 mb-3 border-b" style={{ borderColor: `${heroAccent}44` }}>
                        <div className="text-[17px] font-bold tracking-tight text-[#111114]">
                          {isEn ? 'Lin Zhiyuan' : '林知远'}
                        </div>
                        <div className="text-[9.5px] text-[#52525B] mt-0.5">
                          {isEn
                            ? 'Product & Operations · Shanghai · 138-0013-8000 · zhiyuan@example.com'
                            : '上海 · 138-0013-8000 · zhiyuan.lin@example.com · 本科应届'}
                        </div>
                      </div>

                      <div className="mb-2.5">
                        <div className="flex items-center gap-1.5 mb-1">
                          <span className="w-1.5 h-1.5 rounded-[1.5px]" style={{ backgroundColor: heroAccent }} />
                          <span className="font-bold text-[10.5px] text-[#111114]">
                            {isEn ? 'Education' : '教育经历'}
                          </span>
                        </div>
                        {demoCols === '3col' ? (
                          <div className="grid grid-cols-3 items-baseline text-[#18181B]">
                            <span className="font-semibold text-left truncate">{isEn ? 'Zhejiang Univ.' : '浙江大学'}</span>
                            <span className="text-center text-[#3F3F46] truncate">{isEn ? 'B.Eng · GPA 3.85' : '工业工程 · 本科'}</span>
                            <span className="text-right font-studio-mono text-[#71717A] text-[9px]">2022–2026</span>
                          </div>
                        ) : (
                          <div className="flex items-baseline justify-between text-[#18181B]">
                            <span className="font-semibold truncate">
                              {isEn ? 'Zhejiang Univ. · B.Eng (GPA 3.85)' : '浙江大学 · 工业工程（本科）'}
                            </span>
                            <span className="font-studio-mono text-[#71717A] text-[9px] shrink-0">2022–2026</span>
                          </div>
                        )}
                      </div>

                      {(entries.intern1 || entries.intern2) && (
                        <div className="mb-2.5">
                          <div className="flex items-center gap-1.5 mb-1">
                            <span className="w-1.5 h-1.5 rounded-[1.5px]" style={{ backgroundColor: heroAccent }} />
                            <span className="font-bold text-[10.5px] text-[#111114]">
                              {isEn ? 'Experience' : '实习与实践经历'}
                            </span>
                          </div>

                          {entries.intern1 && (
                            <div className="mb-2">
                              {demoCols === '3col' ? (
                                <div className="grid grid-cols-3 items-baseline font-semibold text-[#18181B]">
                                  <span className="text-left truncate">{isEn ? 'Xingchen Tech' : '星辰智造科技'}</span>
                                  <span className="text-center font-normal text-[#3F3F46] truncate">{isEn ? 'Product Intern' : '产品与运营实习生'}</span>
                                  <span className="text-right font-studio-mono font-normal text-[#71717A] text-[9px]">2025.06–09</span>
                                </div>
                              ) : (
                                <div className="flex items-baseline justify-between font-semibold text-[#18181B]">
                                  <span className="truncate">{isEn ? 'Xingchen Tech · Product Intern' : '星辰智造科技 · 产品与运营实习生'}</span>
                                  <span className="font-studio-mono font-normal text-[#71717A] text-[9px] shrink-0">2025.06–09</span>
                                </div>
                              )}
                              <ul className="list-disc pl-4 mt-0.5 space-y-0.5 text-[#3F3F46]">
                                <li>
                                  {isEn
                                    ? 'Redesigned onboarding funnel, lifting day-7 retention from 24% to 38%.'
                                    : '梳理新用户首次引导流程，推动 7 日留存率由 24% 提升至 38%。'}
                                </li>
                                <li>
                                  {isEn
                                    ? 'Built automated weekly KPI reports saving 6 hours of manual work per week.'
                                    : '搭建自动化数据看板，团队每周报表整理耗时缩减 6 小时。'}
                                </li>
                              </ul>
                            </div>
                          )}

                          {entries.intern2 && (
                            <div>
                              {demoCols === '3col' ? (
                                <div className="grid grid-cols-3 items-baseline font-semibold text-[#18181B]">
                                  <span className="text-left truncate">{isEn ? 'Yunfan Studio' : '云帆咨询'}</span>
                                  <span className="text-center font-normal text-[#3F3F46] truncate">{isEn ? 'Research Intern' : '行业分析实习生'}</span>
                                  <span className="text-right font-studio-mono font-normal text-[#71717A] text-[9px]">2024.07–09</span>
                                </div>
                              ) : (
                                <div className="flex items-baseline justify-between font-semibold text-[#18181B]">
                                  <span className="truncate">{isEn ? 'Yunfan Studio · Research Intern' : '云帆咨询 · 行业分析实习生'}</span>
                                  <span className="font-studio-mono font-normal text-[#71717A] text-[9px] shrink-0">2024.07–09</span>
                                </div>
                              )}
                              <ul className="list-disc pl-4 mt-0.5 space-y-0.5 text-[#3F3F46]">
                                <li>
                                  {isEn
                                    ? 'Conducted 25+ user interviews and delivered a 30-page competitive study.'
                                    : '独立访谈 25+ 位一线用户，输出 30 页竞品与增长策略分析报告。'}
                                </li>
                              </ul>
                            </div>
                          )}
                        </div>
                      )}

                      {entries.research && (
                        <div className="mb-2.5">
                          <div className="flex items-center gap-1.5 mb-1">
                            <span className="w-1.5 h-1.5 rounded-[1.5px]" style={{ backgroundColor: heroAccent }} />
                            <span className="font-bold text-[10.5px] text-[#111114]">
                              {isEn ? 'Projects & Research' : '项目与科研成果'}
                            </span>
                          </div>
                          <div className="flex items-baseline justify-between font-semibold text-[#18181B]">
                            <span className="truncate">
                              {isEn ? 'Smart Supply-Chain Optimization Study' : '制造产线排产优化课题（第一作者）'}
                            </span>
                            <span className="font-studio-mono font-normal text-[#71717A] text-[9px] shrink-0">2024–2025</span>
                          </div>
                          <ul className="list-disc pl-4 mt-0.5 space-y-0.5 text-[#3F3F46]">
                            <li>
                              {isEn
                                ? 'Reduced simulation bottleneck wait time by 21% and won National First Prize.'
                                : '建立混合调度模型，产线瓶颈等待时间下降 21%，获国家级竞赛一等奖。'}
                            </li>
                          </ul>
                        </div>
                      )}

                      <div>
                        <div className="flex items-center gap-1.5 mb-1">
                          <span className="w-1.5 h-1.5 rounded-[1.5px]" style={{ backgroundColor: heroAccent }} />
                          <span className="font-bold text-[10.5px] text-[#111114]">
                            {isEn ? 'Skills & Certificates' : '技能与证书'}
                          </span>
                        </div>
                        <div className="text-[#3F3F46]">
                          {isEn
                            ? 'SQL · Python · Excel Modeling · CET-6 (612) · National Scholarship'
                            : 'Excel 数据建模 · SQL / Python · 大学英语六级（612 分）· 国家奖学金'}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* 3. 三大核心产品壁垒 */}
        <section className="max-w-[1200px] mx-auto px-4 sm:px-6 pb-16 space-y-6">
          <div className="text-center max-w-[680px] mx-auto space-y-1.5">
            <h2 className="text-[20px] sm:text-[24px] font-bold tracking-normal text-[var(--ink-primary)]">
              {isEn ? 'Three Core Pillars Built for Real Global Job Searches' : `一次沉淀，终身复用：${BRAND.shortZh}的三大核心能力`}
            </h2>
            <p className="text-[13.5px] text-[var(--ink-secondary)]">
              {isEn
                ? 'Separate your career history from visual layouts so every new application takes minutes instead of hours.'
                : '把「个人经历数据」与「视觉版式皮肤」彻底解耦，让每次投递从反复排版变成 1 分钟精准派生。'}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-6 rounded-[var(--radius-xl)] border border-[var(--border-default)] bg-[var(--surface-card)] flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="w-10 h-10 rounded-[var(--radius-lg)] bg-[var(--accent-soft)] text-[var(--accent-fg)] flex items-center justify-center">
                  <Icon name="layers" size={19} />
                </div>
                <h3 className="text-[16px] font-semibold text-[var(--ink-primary)]">
                  {isEn ? 'Master CV Archive & Branches' : '大简历母库与多岗位分支'}
                </h3>
                <p className="text-[13px] text-[var(--ink-secondary)] leading-relaxed">
                  {isEn
                    ? 'Store your full personal & academic archive (ORCID, Scholar, QQ, attachments), create role-specific branches per experience, track chronological updates, and auto-redact sensitive fields when deriving JD-tailored resumes.'
                    : '完整存放个人与学术档案（支持 QQ、ORCID、Google Scholar 等），同一段经历按岗位派生多个表达分支，附带时间线追溯与隐私自动脱敏，粘贴 JD 一键生成专属简历。'}
                </p>
              </div>
              <button
                type="button"
                onClick={goMaster}
                className="inline-flex items-center gap-1 text-[13px] font-semibold text-[var(--accent-fg)] hover:underline cursor-pointer w-fit"
              >
                <span>{isEn ? 'Open Master CV Archive' : '进入大简历母库'}</span>
                <Icon name="arrow-right" size={13} />
              </button>
            </div>

            <div className="p-6 rounded-[var(--radius-xl)] border border-[var(--border-default)] bg-[var(--surface-card)] flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="w-10 h-10 rounded-[var(--radius-lg)] bg-[var(--status-success-bg)] text-[var(--status-success-fg)] flex items-center justify-center">
                  <Icon name="layout-grid" size={19} />
                </div>
                <h3 className="text-[16px] font-semibold text-[var(--ink-primary)]">
                  {isEn ? `${TOTAL_TEMPLATES} Flagship Templates · 4 Edit Modes` : `${TOTAL_TEMPLATES} 套旗舰模板 · 四态自由编辑`}
                </h3>
                <p className="text-[13px] text-[var(--ink-secondary)] leading-relaxed">
                  {isEn
                    ? 'Switch across 200 pixel-calibrated templates spanning 6 languages (ZH/EN/JA/KO/DE/FR) and A4/US Letter. Edit via Form, Direct Canvas click, CVMD 1.0 multi-column Markdown, or scoped Custom CSS with zero layout drift.'
                    : '覆盖 22 类求职/考研/申博场景与中英日韩德法 6 种纯语种，支持 A4 与 US Letter 一键换肤不乱版；支持填表、画布直改、CVMD 1.0 多栏源码与自定义 CSS 实时同步。'}
                </p>
              </div>
              <button
                type="button"
                onClick={onEnter}
                className="inline-flex items-center gap-1 text-[13px] font-semibold text-[var(--accent-fg)] hover:underline cursor-pointer w-fit"
              >
                <span>{isEn ? 'Browse All Templates' : `浏览 ${TOTAL_TEMPLATES} 套模板`}</span>
                <Icon name="arrow-right" size={13} />
              </button>
            </div>

            <div className="p-6 rounded-[var(--radius-xl)] border border-[var(--border-default)] bg-[var(--surface-card)] flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="w-10 h-10 rounded-[var(--radius-lg)] bg-[var(--comp-soft)] text-[var(--comp-fg)] flex items-center justify-center">
                  <Icon name="sparkles" size={19} />
                </div>
                <h3 className="text-[16px] font-semibold text-[var(--ink-primary)]">
                  {isEn ? 'Manual + Cloud AI + 39-Tool MCP' : '手动 · 云端 Agent · 本地 MCP 三端协同'}
                </h3>
                <p className="text-[13px] text-[var(--ink-secondary)] leading-relaxed">
                  {isEn
                    ? 'Work manually with zero AI, polish drafts and run ATS audits with our multimodal Web Agent, or connect Claude Code, Codex, Antigravity & Cursor via 39 standard MCP tools with Live Watch.'
                    : '既可纯手动微调，也可口述经历交给内置多模态云端 Agent 转写 STAR 与做 ATS 体检；开发者更能通过 39 工具标准 MCP 一句话接入 Claude Code、Codex、Antigravity 与 Cursor。'}
                </p>
              </div>
              <button
                type="button"
                onClick={onGoAccountAgent ?? onGoDocs ?? onGoAccount}
                className="inline-flex items-center gap-1 text-[13px] font-semibold text-[var(--accent-fg)] hover:underline cursor-pointer w-fit"
              >
                <span>{isEn ? 'MCP Integration Setup' : '查看 MCP 一句话接入'}</span>
                <Icon name="arrow-right" size={13} />
              </button>
            </div>
          </div>
        </section>

        {/* 4. 3 类用户群体价值卡片 */}
        <section className="max-w-[1200px] mx-auto px-4 sm:px-6 pb-16 space-y-5">
          <h2 className="text-[20px] sm:text-[24px] font-bold tracking-normal text-[var(--ink-primary)] text-center">
            {t('landing.persona.title')}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {PERSONAS.map(card => (
              <div
                key={card.titleKey}
                className="p-5 rounded-[var(--radius-xl)] bg-[var(--surface-sky)]/75 border border-[var(--border-default)] space-y-2.5"
              >
                <div className="flex items-center gap-2">
                  <div className={`w-8 h-8 rounded-[var(--radius-md)] flex items-center justify-center ${card.tone}`}>
                    <Icon name={card.icon} size={16} />
                  </div>
                  <span className="text-[12.5px] font-semibold text-[var(--ink-secondary)]">{t(card.tagKey)}</span>
                </div>
                <h3 className="text-[14.5px] font-semibold text-[var(--ink-primary)] leading-snug">
                  {t(card.titleKey)}
                </h3>
                <p className="text-[12.5px] text-[var(--ink-secondary)] leading-relaxed">{t(card.descKey)}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 5. 跨行业 8 套精选模板 */}
        <section className="max-w-[1200px] mx-auto px-4 sm:px-6 pb-16">
          <div className="flex items-end justify-between gap-4 mb-5 flex-wrap">
            <div>
              <h2 className="text-[20px] sm:text-[24px] font-bold tracking-normal text-[var(--ink-primary)]">
                {t('landing.featured.title')}
              </h2>
              <p className="text-[13px] text-[var(--ink-secondary)] mt-1">{t('landing.featured.subtitle')}</p>
            </div>
            <Button variant="accent" size="sm" iconRight="arrow-right" onClick={onEnter}>
              {t('landing.featured.all', { total: TOTAL_TEMPLATES })}
            </Button>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-5 gap-y-7">
            {CROSS_INDUSTRY_FEATURED.map((id, idx) => {
              const tpl = CATALOG_MAP[id]
              const tags = cleanCardTags(tpl.tags ?? [], 2)
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onPickTemplate(id)}
                  className="group text-left cursor-pointer"
                >
                  <div
                    className="rounded-[var(--radius-xl)] p-3.5 pb-2.5 border-[1.5px] border-transparent group-hover:border-[var(--brand-ring)] transition-colors"
                    style={{ backgroundColor: STAGE_VARS[idx % STAGE_VARS.length] }}
                  >
                    <ResumeThumb src={coverImgSrc(id, tpl.slug)} alt={`${tpl.name} 简历模板预览`} />
                  </div>
                  <div className="mt-2.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-[13px] font-semibold text-[var(--ink-primary)] truncate">{tpl.name}</div>
                      <div className="text-[11px] text-[var(--ink-muted)] truncate mt-0.5">
                        {tags.join(' · ') || '全行业通用'}
                      </div>
                    </div>
                    <span className="shrink-0 text-[12px] font-medium px-3 py-1 rounded-full bg-[var(--accent-soft)] text-[var(--accent-fg)] group-hover:bg-[var(--action-primary-bg)] group-hover:text-[var(--action-primary-fg)] transition-colors">
                      {t('landing.featured.use')}
                    </span>
                  </div>
                </button>
              )
            })}
          </div>
        </section>

        {/* 6. GEO 高引用价值对比表（cvkit vs Word vs 传统收费简历站） */}
        <section className="max-w-[1200px] mx-auto px-4 sm:px-6 pb-16 space-y-5">
          <div className="text-center max-w-[680px] mx-auto space-y-1.5">
            <h2 className="text-[20px] sm:text-[24px] font-bold tracking-normal text-[var(--ink-primary)]">
              {isEn ? 'NoteCV vs Zety / Resume.io vs Word' : `为什么越来越多求职者改用${brandLabel}`}
            </h2>
            <p className="text-[13px] text-[var(--ink-secondary)]">
              {isEn
                ? 'A transparent, side-by-side look at pricing honesty, Master CV multi-role branching, ATS readiness, and MCP support.'
                : '从免登录体验、多岗位分支维护、排版稳定性到高清 PDF / Word 导出成本，一眼看清差异。'}
            </p>
          </div>

          <div className="rounded-[var(--radius-xl)] border border-[var(--border-default)] bg-[var(--surface-card)] overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-left text-[13px]">
              <thead>
                <tr className="border-b border-[var(--border-default)]">
                  <th className="py-3.5 px-4 font-semibold text-[var(--ink-muted)] w-[18%]">
                    {isEn ? 'Dimension' : '对比维度'}
                  </th>
                  <th className="py-3.5 px-4 font-semibold text-[var(--accent-fg)] bg-[var(--surface-sky)] w-[32%]">
                    <span className="inline-flex items-center gap-2">
                      <BrandMark size={16} />
                      <span>{brandLabel}</span>
                    </span>
                  </th>
                  <th className="py-3.5 px-4 font-semibold text-[var(--ink-secondary)] w-[25%]">
                    {isEn ? 'Word / Google Docs' : 'Word / WPS'}
                  </th>
                  <th className="py-3.5 px-4 font-semibold text-[var(--ink-secondary)] w-[25%]">
                    {isEn ? 'Zety / Resume.io' : '传统收费简历网站'}
                  </th>
                </tr>
              </thead>
              <tbody>
                {COMPARE_ROWS.map(row => (
                  <tr key={row.dimZh} className="border-b border-[var(--border-default)] last:border-b-0">
                    <td className="py-3.5 px-4 font-semibold text-[var(--ink-primary)] align-top">
                      {isEn ? row.dimEn : row.dimZh}
                    </td>
                    <td className="py-3.5 px-4 bg-[var(--surface-sky)]/55 text-[var(--ink-primary)] align-top leading-relaxed">
                      <span className="inline-flex items-start gap-1.5">
                        <Icon name="check" size={14} className="text-[var(--accent-fg)] shrink-0 mt-0.5" />
                        <span>{isEn ? row.cvkitEn : row.cvkitZh}</span>
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-[var(--ink-secondary)] align-top leading-relaxed">
                      {isEn ? row.wordEn : row.wordZh}
                    </td>
                    <td className="py-3.5 px-4 text-[var(--ink-secondary)] align-top leading-relaxed">
                      {isEn ? row.paidEn : row.paidZh}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* 7. 高频决策 FAQ（与 index.html FAQPage Schema 1:1 严格一致） */}
        <section className="max-w-[920px] mx-auto px-4 sm:px-6 pb-16 space-y-5">
          <div className="text-center space-y-1.5">
            <h2 className="text-[20px] sm:text-[24px] font-bold tracking-normal text-[var(--ink-primary)]">
              {isEn ? 'Frequently Asked Questions' : '常见问题解答'}
            </h2>
            <p className="text-[13px] text-[var(--ink-secondary)]">
              {isEn
                ? 'Straight answers about pricing, Master CV privacy, ATS parsing, and MCP agent setup.'
                : '关于免费导出、大简历母库隐私保护、ATS 机筛兼容性与本地 MCP 接入的直接说明。'}
            </p>
          </div>

          <div className="space-y-2.5">
            {LANDING_FAQS.map((item, idx) => (
              <details
                key={item.qZh}
                open={idx === 0}
                className="group rounded-[var(--radius-xl)] border border-[var(--border-default)] bg-[var(--surface-card)] px-5 py-3.5 open:border-[var(--brand-ring)]/55 transition-colors"
              >
                <summary className="list-none flex items-center justify-between gap-3 cursor-pointer text-[14px] font-semibold text-[var(--ink-primary)] select-none">
                  <span>{isEn ? item.qEn : item.qZh}</span>
                  <Icon
                    name="chevron-down"
                    size={16}
                    className="text-[var(--ink-muted)] shrink-0 transition-transform group-open:rotate-180"
                  />
                </summary>
                <p className="mt-2.5 pt-2.5 border-t border-[var(--border-default)]/70 text-[13px] text-[var(--ink-secondary)] leading-[1.75]">
                  {isEn ? item.aEn : item.aZh}
                </p>
              </details>
            ))}
          </div>
        </section>

        {/* 8. 底部轻盈转化收口带 */}
        <section className="max-w-[1200px] mx-auto px-4 sm:px-6 pb-14">
          <div className="rounded-[var(--radius-xl)] border border-[var(--border-default)] bg-[var(--surface-sky)] px-6 py-8 sm:px-10 sm:py-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-[600px]">
              <div className="inline-flex items-center gap-2 text-[12px] font-semibold text-[var(--accent-fg)]">
                <BrandMark size={18} />
                <span>{isEn ? 'Ready in 2 Minutes · Zero Login Required' : '免登录即开即用 · 2 分钟开启你的简历升级'}</span>
              </div>
              <h2 className="text-[20px] sm:text-[24px] font-bold tracking-normal text-[var(--ink-primary)]">
                {isEn
                  ? 'Start your Master CV Archive or pick a template right now'
                  : '现在就挑选一套模板，或整理属于你的一生大简历母库'}
              </h2>
              <p className="text-[13px] text-[var(--ink-secondary)]">
                {isEn
                  ? 'Free PDF & Word export · Built-in Cloud AI Agent · 39-tool MCP ready for Claude Code, Codex & Antigravity.'
                  : '支持免费导出高清 PDF 与可编辑 Word；开发者与 AI 效率玩家可直接前往接入 39 工具 MCP 协议。'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <Button variant="primary" size="lg" iconRight="arrow-right" onClick={onEnter}>
                {isEn ? 'Pick a Template' : '免费挑选模板'}
              </Button>
              <Button variant="secondary" size="lg" icon="layers" onClick={goMaster}>
                {isEn ? 'Master CV' : '进入大简历母库'}
              </Button>
              <Button variant="ghost" size="md" icon="code" onClick={onGoAccountAgent ?? onGoAccount}>
                {isEn ? 'MCP Setup' : 'MCP 接入'}
              </Button>
            </div>
          </div>
        </section>
      </main>

      {/* 结构化 4 栏页脚（统一品牌 + 高质量内链权重分配） */}
      <footer className="border-t border-[var(--border-default)] bg-[var(--surface-card)] py-10 px-4 sm:px-6 text-[12.5px] text-[var(--ink-muted)]">
        <div className="max-w-[1200px] mx-auto space-y-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            <div className="col-span-2 md:col-span-1 space-y-2.5">
              <a href={isEn ? '/en' : '/'} className="inline-flex items-center gap-2 font-bold text-[15px] text-[var(--ink-primary)]">
                <BrandMark size={20} />
                <span>{brandLabel}</span>
              </a>
              <p className="text-[12px] leading-relaxed text-[var(--ink-secondary)]">
                {isEn
                  ? regionProfile.complianceNoteEn
                  : regionProfile.complianceNoteZh}
              </p>
              <div className="font-studio-mono text-[11px] text-[var(--ink-muted)]">
                {brandHostOf(typeof location !== 'undefined' ? location.origin : '')}
              </div>
            </div>

            <div className="space-y-2">
              <div className="font-semibold text-[var(--ink-primary)] text-[12.5px]">
                {isEn ? 'Workspace' : '核心工作台'}
              </div>
              <div className="flex flex-col gap-1.5">
                <a href="/templates" className="hover:text-[var(--ink-primary)]">
                  {isEn ? '200 Flagship Templates' : '200 套官方旗舰模板'}
                </a>
                <a href="/master" className="hover:text-[var(--ink-primary)]">
                  {isEn ? 'Master CV Archive' : '大简历母库与多分支'}
                </a>
                <a href="/resumes" className="hover:text-[var(--ink-primary)]">
                  {isEn ? 'My Resumes' : '我的简历管理'}
                </a>
                <a href="/progress" className="hover:text-[var(--ink-primary)]">
                  {isEn ? 'Job Application Tracker' : '秋招/社招投递看板'}
                </a>
              </div>
            </div>

            <div className="space-y-2">
              <div className="font-semibold text-[var(--ink-primary)] text-[12.5px]">
                {isEn ? 'Guides & Comparisons' : '按职业找简历'}
              </div>
              <div className="flex flex-col gap-1.5">
                {isEn ? (
                  <>
                    <a href="/en/ats-resume-templates" className="hover:text-[var(--ink-primary)]">
                      Free ATS Resume Templates
                    </a>
                    <a href="/en/master-cv" className="hover:text-[var(--ink-primary)]">
                      Master CV &amp; Role Branching
                    </a>
                    <a href="/en/alternatives/zety" className="hover:text-[var(--ink-primary)]">
                      Free Zety Alternative
                    </a>
                    <a href="/en/alternatives/resume-io" className="hover:text-[var(--ink-primary)]">
                      Free Resume.io Alternative
                    </a>
                    <a href="/jianli" className="hover:text-[var(--ink-primary)]">
                      Chinese Role Guides (/jianli)
                    </a>
                  </>
                ) : (
                  <>
                    <a href="/jianli" className="hover:text-[var(--ink-primary)]">
                      职业简历总导航
                    </a>
                    {SEO_ROLE_LINKS.slice(0, 5).map(([slug, label]) => (
                      <a key={slug} href={`/jianli/${slug}`} className="hover:text-[var(--ink-primary)]">
                        {label}
                      </a>
                    ))}
                  </>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <div className="font-semibold text-[var(--ink-primary)] text-[12.5px]">
                {isEn ? 'Community & Docs' : '社区、文档与协议'}
              </div>
              <div className="flex flex-col gap-1.5">
                <a href="/gallery" className="hover:text-[var(--ink-primary)]">
                  {isEn ? 'Public Resume Gallery' : '公开简历广场'}
                </a>
                <a href="/community" className="hover:text-[var(--ink-primary)]">
                  {isEn ? 'Community & Interview Debriefs' : '简历求诊与实战面经'}
                </a>
                <a href="/docs" className="hover:text-[var(--ink-primary)]">
                  {isEn ? 'Docs & CVMD 1.0 Syntax' : '使用指南与 CVMD 语法'}
                </a>
                <a href="/docs/mcp-setup" className="hover:text-[var(--ink-primary)]">
                  {isEn ? 'MCP Setup (39 Tools)' : '本地 Agent MCP 接入'}
                </a>
                <a href="/llms.txt" className="hover:text-[var(--ink-primary)] font-studio-mono text-[11.5px]">
                  llms.txt / GEO Manifest
                </a>
              </div>
            </div>
          </div>

          <div className="pt-5 border-t border-[var(--border-default)] flex flex-col sm:flex-row items-center justify-between gap-2 text-[11.5px]">
            <span>
              © {new Date().getFullYear()} {brandLabel} · {isEn ? 'Free Master CV & Global Resume Studio' : '免费在线简历与大简历母库工作台'}
            </span>
            <div className="flex items-center gap-4 flex-wrap">
              <a href={isEn ? '/' : '/en'} className="hover:text-[var(--ink-primary)]">
                {isEn ? '中文版 (简记)' : 'English (/en)'}
              </a>
              <a href={isEn ? '/en/privacy' : '/privacy'} className="hover:text-[var(--ink-primary)]">
                {isEn ? 'Privacy Policy' : '隐私政策'}
              </a>
              <a href={isEn ? '/en/terms' : '/terms'} className="hover:text-[var(--ink-primary)]">
                {isEn ? 'Terms of Service' : '服务条款'}
              </a>
              <a href="/sitemap.xml" className="hover:text-[var(--ink-primary)] font-studio-mono">
                sitemap.xml
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}
