// 轻记简历 · NoteCV 官网落地页：9 板块视觉叙事（实时交互画布 · 分类模板墙 · 3 大产品实景交互图 · 三步流程 · 8 大场景 · 开放 AI 协作 · 折叠 FAQ · 收口 CTA · 4 栏页脚）
import { useState } from 'react'
import { brandDisplayName, brandHostOf } from '../../../../shared/brand'
import LanguageSwitcher from '../../components/LanguageSwitcher'
import QuickImportButton from '../../components/QuickImportButton'
import ResumeThumb from '../../components/ResumeThumb'
import { trackFunnelEvent } from '../../core/analytics'
import { LOCALE_META_MAP, SUPPORTED_LOCALES, useI18n, type Locale } from '../../core/i18n'
import { navigate } from '../../core/router'
import { useTheme } from '../../core/theme'
import { Accordion, Badge, BrandMark, Button, Icon, IconButton, SwatchPicker, Switch, type IconName } from '../../design-system'
import { CATALOG_MAP, coverImgSrc, SORTED_CATALOG_ENTRIES } from '../resume/composer'
import { LANDING_COPY, type GalleryCatKey } from './landingCopy'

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
  { hex: '#126CE0', label: 'Sunlit Blue' },
  { hex: '#18181B', label: 'Ink Black' },
  { hex: '#0E8A56', label: 'Emerald' },
  { hex: '#4F46E5', label: 'Indigo' },
  { hex: '#C2410C', label: 'Amber' },
] as const

const FEATURED_BY_LOCALE: Readonly<Record<Locale, ReadonlyArray<string>>> = {
  zh: [
    'fg_25_cn_campus_pro',
    'fg_26_cn_tech_senior',
    'fg_37_cn_mechanical_eng',
    'fg_40_cn_grad_reexam',
    'fg_42_cn_accounting_cpa',
    'fg_44_cn_media_pr',
    'fg_45_cn_medical_nurse',
    'fg_01_ivy_classic',
  ],
  'zh-TW': [
    'fg_26_cn_tech_senior',
    'fg_10_singapore_global',
    'fg_25_cn_campus_pro',
    'fg_01_ivy_classic',
    'fg_42_cn_accounting_cpa',
    'fg_02_silicon_mono',
    'fg_44_cn_media_pr',
    'fg_13_phd_fellowship',
  ],
  en: [
    'fg_01_ivy_classic',
    'fg_02_silicon_mono',
    'fg_04_mbb_consulting',
    'fg_05_faang_product',
    'fg_09_staff_architect',
    'fg_10_singapore_global',
    'fg_13_phd_fellowship',
    'fg_20_metro_clean',
  ],
  ja: [
    'fg_181_ja_shokumu_swe',
    'fg_182_ja_shokumu_pm',
    'fg_183_ja_shokumu_shosha',
    'fg_184_ja_shokumu_mfg',
    'fg_02_silicon_mono',
    'fg_10_singapore_global',
    'fg_01_ivy_classic',
    'fg_13_phd_fellowship',
  ],
  ko: [
    'fg_189_ko_backend_swe',
    'fg_190_ko_game_client',
    'fg_191_ko_semiconductor',
    'fg_192_ko_product_growth',
    'fg_02_silicon_mono',
    'fg_05_faang_product',
    'fg_10_singapore_global',
    'fg_01_ivy_classic',
  ],
  de: [
    'fg_195_de_automotive_eng',
    'fg_196_de_software_eng',
    'fg_197_de_master_study',
    'fg_10_singapore_global',
    'fg_02_silicon_mono',
    'fg_04_mbb_consulting',
    'fg_13_phd_fellowship',
    'fg_20_metro_clean',
  ],
  fr: [
    'fg_198_fr_luxury_brand',
    'fg_199_fr_finance_audit',
    'fg_200_fr_ingenieur_data',
    'fg_10_singapore_global',
    'fg_01_ivy_classic',
    'fg_04_mbb_consulting',
    'fg_02_silicon_mono',
    'fg_13_phd_fellowship',
  ],
}

const CATEGORY_TEMPLATES: Readonly<Record<Exclude<GalleryCatKey, 'featured'>, ReadonlyArray<string>>> = {
  campus: [
    'fg_25_cn_campus_pro',
    'fg_48_cn_frontend_campus',
    'fg_51_cn_java_campus',
    'fg_87_cn_campus_backend_intern',
    'fg_88_cn_campus_algo_intern',
    'fg_89_cn_campus_pm_intern',
    'fg_02_silicon_mono',
    'fg_05_faang_product',
  ],
  tech: [
    'fg_02_silicon_mono',
    'fg_26_cn_tech_senior',
    'fg_09_staff_architect',
    'fg_27_cn_architect',
    'fg_20_metro_clean',
    'fg_21_graphite_tech',
    'fg_181_ja_shokumu_swe',
    'fg_196_de_software_eng',
  ],
  business: [
    'fg_01_ivy_classic',
    'fg_04_mbb_consulting',
    'fg_05_faang_product',
    'fg_29_cn_product_metrics',
    'fg_31_cn_finance_ib',
    'fg_42_cn_accounting_cpa',
    'fg_44_cn_media_pr',
    'fg_199_fr_finance_audit',
  ],
  academic: [
    'fg_40_cn_grad_reexam',
    'fg_13_phd_fellowship',
    'fg_11_latex_academic',
    'fg_14_clinical_medical',
    'fg_92_cn_campus_ic_grad',
    'fg_93_cn_campus_mech_grad',
    'fg_197_de_master_study',
    'fg_45_cn_medical_nurse',
  ],
  global: [
    'fg_01_ivy_classic',
    'fg_10_singapore_global',
    'fg_181_ja_shokumu_swe',
    'fg_189_ko_backend_swe',
    'fg_195_de_automotive_eng',
    'fg_198_fr_luxury_brand',
    'fg_04_mbb_consulting',
    'fg_20_metro_clean',
  ],
}

const GLOBAL_STRIP_TEMPLATES: ReadonlyArray<{ id: string; tag: string; paper: 'A4' | 'US Letter' }> = [
  { id: 'fg_01_ivy_classic', tag: 'English · US', paper: 'US Letter' },
  { id: 'fg_26_cn_tech_senior', tag: '简体中文', paper: 'A4' },
  { id: 'fg_181_ja_shokumu_swe', tag: '日本語', paper: 'A4' },
  { id: 'fg_196_de_software_eng', tag: 'Deutsch', paper: 'A4' },
]

const SCENARIO_ICONS: Readonly<Record<string, IconName>> = {
  campus: 'sparkles',
  social: 'briefcase',
  kaoyan: 'book-open',
  finance: 'briefcase',
  phd: 'book-open',
  global: 'globe',
  eu: 'globe',
  jpkr: 'globe',
  master: 'layers',
  progress: 'check',
}

type MasterBranchKey = 'origin' | 'backend' | 'fullstack' | 'english'

interface DemoBranch {
  key: MasterBranchKey
  labelZh: string
  labelEn: string
  roleZh: string
  roleEn: string
  bulletsZh: readonly string[]
  bulletsEn: readonly string[]
}

const MASTER_BRANCHES: ReadonlyArray<DemoBranch> = [
  {
    key: 'origin',
    labelZh: '原始母本',
    labelEn: 'Origin',
    roleZh: '高级研发工程师',
    roleEn: 'Senior Engineer',
    bulletsZh: [
      '带队搭建文档协同平台，服务 12 万+ 活跃用户。',
      '主导边缘云服务架构升级，单月基础设施成本下降 68%。',
    ],
    bulletsEn: [
      'Led a team of 4 building a collaborative platform serving 120k+ users.',
      'Re-architected edge services, cutting monthly infrastructure cost by 68%.',
    ],
  },
  {
    key: 'backend',
    labelZh: '后端方向',
    labelEn: 'Backend',
    roleZh: '分布式后端架构师',
    roleEn: 'Distributed Backend',
    bulletsZh: [
      '重构分布式缓存与消息队列，核心接口 P99 延迟压至 38ms。',
      '支撑高峰 2,400 QPS，服务可用性达 99.98%。',
    ],
    bulletsEn: [
      'Rebuilt distributed caching & queues, cutting P99 latency to 38ms.',
      'Sustained 2,400 peak QPS at 99.98% uptime.',
    ],
  },
  {
    key: 'fullstack',
    labelZh: '全栈方向',
    labelEn: 'Full-Stack',
    roleZh: '全栈技术负责人',
    roleEn: 'Full-Stack Lead',
    bulletsZh: [
      '搭建实时画布与多态文档引擎，首屏 LCP 降至 1.05s。',
      '建立 200 套版式自动化视觉回归门禁。',
    ],
    bulletsEn: [
      'Engineered live canvas & multi-mode editor, cutting LCP to 1.05s.',
      'Built automated visual regression suite covering 200 layouts.',
    ],
  },
  {
    key: 'english',
    labelZh: '英文版',
    labelEn: 'Concise',
    roleZh: 'Staff Platform Engineer',
    roleEn: 'Staff Platform Engineer',
    bulletsZh: [
      'Architected global edge platform serving 120k+ users (-68% infra cost).',
      'Delivered live multi-column editor with 1.05s LCP and zero regressions.',
    ],
    bulletsEn: [
      'Architected global edge platform serving 120k+ users (-68% infra cost).',
      'Delivered live multi-column editor with 1.05s LCP and zero regressions.',
    ],
  },
]

export default function Landing({
  isAuthed = false,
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
  const { locale, isZh, t } = useI18n()
  const copy = LANDING_COPY[locale] ?? LANDING_COPY.en
  const brandLabel = brandDisplayName(locale)
  const homePath = LOCALE_META_MAP[locale].landingPath

  const [demoTab, setDemoTab] = useState<'master' | 'form'>('master')
  const [heroAccent, setHeroAccent] = useState('#126CE0')
  const [activeBranch, setActiveBranch] = useState<MasterBranchKey>('origin')
  const [activeMasterBlock, setActiveMasterBlock] = useState<'work' | 'edu' | 'proj'>('work')
  const [demoCols, setDemoCols] = useState<'2col' | '3col'>('3col')
  const [entries, setEntries] = useState({ intern1: true, intern2: true, research: true })

  // 互动模板分类切换 + 全球纸幅/无照预览演示
  const [galleryCat, setGalleryCat] = useState<GalleryCatKey>('featured')
  const [activeDerivedIdx, setActiveDerivedIdx] = useState(0)
  const [demoPaper, setDemoPaper] = useState<'a4' | 'letter'>(locale === 'en' ? 'letter' : 'a4')
  const [demoPhotoOff, setDemoPhotoOff] = useState(locale === 'en')

  const branchObj = MASTER_BRANCHES.find(b => b.key === activeBranch) ?? MASTER_BRANCHES[0]
  const goMaster = onGoMaster ?? onEnter
  const showEnglishPaper = !isZh || activeBranch === 'english'

  const galleryIds = (
    galleryCat === 'featured'
      ? (FEATURED_BY_LOCALE[locale] ?? FEATURED_BY_LOCALE.en)
      : CATEGORY_TEMPLATES[galleryCat]
  ).filter(id => Boolean(CATALOG_MAP[id]))

  return (
    <div className="min-h-screen flex flex-col bg-[var(--surface-card)] text-[var(--ink-primary)]">
      {/* 60px 纯白克制顶栏 */}
      <header className="sticky top-0 z-[var(--z-header)] h-[60px] border-b border-[var(--border-default)] bg-[var(--surface-card)]">
        <div className="max-w-[1320px] mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-6">
            <a
              href={homePath}
              className="flex items-center gap-2 font-bold text-[16px] tracking-normal text-[var(--ink-primary)] shrink-0"
            >
              <BrandMark size={22} />
              <span>{brandLabel}</span>
            </a>
            <nav aria-label={t('nav.templates')} className="hidden md:flex items-center gap-1 text-[13px] font-medium">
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
                {t('nav.master')}
              </button>
              <button
                type="button"
                onClick={onGoResumes}
                className="h-8 px-3.5 rounded-full text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)] cursor-pointer transition-colors"
              >
                {t('nav.resumes')}
              </button>
              {onGoCommunity && (
                <button
                  type="button"
                  onClick={onGoCommunity}
                  className="h-8 px-3.5 rounded-full text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)] cursor-pointer transition-colors"
                >
                  {t('nav.communityShort')}
                </button>
              )}
              {onGoDocs && (
                <button
                  type="button"
                  onClick={onGoDocs}
                  className="h-8 px-3.5 rounded-full text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)] cursor-pointer transition-colors"
                >
                  {t('nav.docsShort')}
                </button>
              )}
            </nav>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <LanguageSwitcher />
            <IconButton
              icon={dark ? 'sun' : 'moon'}
              label={dark ? t('nav.themeToLight') : t('nav.themeToDark')}
              size="sm"
              className="rounded-full"
              onClick={toggleDark}
            />
            {isAuthed ? (
              <button
                type="button"
                onClick={onGoAccount}
                className="hidden sm:inline-flex items-center gap-2 h-8 pl-1.5 pr-3 rounded-full border border-[var(--border-default)] bg-[var(--surface-card)] hover:bg-[var(--surface-subtle)] text-[12.5px] font-medium text-[var(--ink-primary)] cursor-pointer transition-colors"
              >
                <span className="w-5 h-5 rounded-full bg-[var(--action-primary-bg)] text-white text-[10.5px] font-bold flex items-center justify-center shrink-0">
                  {(userName || 'U').slice(0, 1).toUpperCase()}
                </span>
                <span className="max-w-[96px] truncate">{userName || t('landing.nav.account')}</span>
              </button>
            ) : (
              <Button variant="ghost" size="sm" className="hidden sm:inline-flex rounded-full" onClick={onLogin}>
                {t('nav.login')}
              </Button>
            )}
            <Button
              variant="primary"
              size="sm"
              className="rounded-full px-4"
              onClick={() => {
                trackFunnelEvent('landing_cta', locale)
                onEnter()
              }}
            >
              {isAuthed || hasDrafts ? t('landing.nav.workspace') : t('landing.nav.startFree')}
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* 1. 宽屏 12 栏非对称 Split Hero：左 5 栏核心价值 + CTA + 指标 + 快捷场景，右 7 栏首屏完整实时交互工作台 */}
        <section className="max-w-[1320px] mx-auto px-4 sm:px-6 pt-6 pb-8 lg:pt-8 lg:pb-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 xl:gap-10 items-center">
            {/* 左 5 栏：清晰品牌主张 + 行动按钮 + 硬核指标条 + 快捷分类入口 */}
            <div className="lg:col-span-5 space-y-5 text-left">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--accent-soft)] text-[var(--accent-fg)] text-[12px] font-semibold">
                <Icon name="sparkles" size={13} />
                <span>{copy.heroBadge}</span>
              </div>

              <h1
                className={`text-[34px] sm:text-[42px] xl:text-[48px] font-bold leading-[1.15] text-[var(--ink-primary)] ${
                  isZh ? 'tracking-normal' : 'tracking-[-0.03em]'
                }`}
              >
                {locale === 'zh' ? (
                  <>
                    经历记一次，
                    <br />
                    <span className="text-[var(--accent-fg)]">简历随手出</span>
                  </>
                ) : locale === 'zh-TW' ? (
                  <>
                    經歷記一次，
                    <br />
                    <span className="text-[var(--accent-fg)]">履歷隨手出</span>
                  </>
                ) : (
                  t('landing.hero.h1')
                )}
              </h1>

              <p className="text-[15px] sm:text-[15.5px] text-[var(--ink-secondary)] leading-[1.7] max-w-[500px]">
                {copy.heroSub}
              </p>

              <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
                <Button
                  variant="primary"
                  size="lg"
                  iconRight="arrow-right"
                  className="px-6"
                  onClick={() => {
                    trackFunnelEvent('landing_cta', locale)
                    onEnter()
                  }}
                >
                  {t('landing.hero.ctaStart')}
                </Button>
                <Button
                  variant="accent"
                  size="lg"
                  icon="layers"
                  className="px-5"
                  onClick={() => {
                    trackFunnelEvent('master_open', locale)
                    goMaster()
                  }}
                >
                  {t('nav.master')}
                </Button>
                {onOpenResume && (
                  <QuickImportButton
                    size="lg"
                    variant="secondary"
                    onImported={onOpenResume}
                  />
                )}
              </div>

              {/* 满宽 3 项数字信任条 */}
              <div className="grid grid-cols-3 divide-x divide-[var(--border-default)] rounded-[var(--radius-xl)] border border-[var(--border-default)] bg-[var(--surface-sky)]/70 py-3">
                {copy.heroStats.map(stat => (
                  <div key={stat.value} className="px-3 sm:px-4 text-center">
                    <div className="text-[15px] sm:text-[16px] font-bold text-[var(--ink-primary)]">{stat.value}</div>
                    <div className="text-[11px] text-[var(--ink-muted)] mt-0.5 truncate">{stat.label}</div>
                  </div>
                ))}
              </div>

              {/* 场景分类直达胶囊（点击直接切换下方模板墙并平滑定位） */}
              <div className="space-y-2 pt-0.5">
                <div className="text-[12px] font-medium text-[var(--ink-muted)]">{copy.quickCatsLabel}</div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {copy.galleryCats.map(cat => {
                    const active = galleryCat === cat.key
                    return (
                      <button
                        key={cat.key}
                        type="button"
                        onClick={() => {
                          setGalleryCat(cat.key)
                          document.getElementById('templates-showcase')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                        }}
                        className={`h-7 px-3 rounded-full text-[12px] font-medium cursor-pointer transition-colors ${
                          active
                            ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)] border border-[var(--brand-ring)]/40 font-semibold'
                            : 'bg-[var(--surface-card)] border border-[var(--border-default)] text-[var(--ink-secondary)] hover:border-[var(--brand-ring)] hover:text-[var(--ink-primary)]'
                        }`}
                      >
                        {cat.label}
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>

            {/* 右 7 栏：首屏完整呈现、绝不腰斩的实时交互简历工作台 */}
            <div className="lg:col-span-7">
              <div className="rounded-[var(--radius-xl)] border border-[var(--border-default)] canvas-stage p-3.5 sm:p-4 space-y-3">
                {/* 顶栏：模式切换 + 主题色盘 + ATS 命中徽章 */}
                <div className="flex items-center justify-between gap-2 flex-wrap pb-2.5 border-b border-[var(--border-default)]/75">
                  <div className="inline-flex items-center gap-1 p-0.5 rounded-full bg-[var(--surface-card)] border border-[var(--border-default)]">
                    <button
                      type="button"
                      aria-pressed={demoTab === 'master'}
                      onClick={() => setDemoTab('master')}
                      className={`min-h-7 px-3 py-1 rounded-full text-[12px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                        demoTab === 'master'
                          ? 'bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)]'
                          : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                      }`}
                    >
                      {t('nav.master')}
                    </button>
                    <button
                      type="button"
                      aria-pressed={demoTab === 'form'}
                      onClick={() => setDemoTab('form')}
                      className={`min-h-7 px-3 py-1 rounded-full text-[12px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                        demoTab === 'form'
                          ? 'bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)]'
                          : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                      }`}
                    >
                      {t('editor.mode.form')}
                    </button>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <SwatchPicker value={heroAccent} options={HERO_SWATCHES} onChange={setHeroAccent} />
                    <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[var(--status-success-bg)] text-[var(--status-success-fg)] text-[11px] font-semibold font-studio-mono">
                      <Icon name="check" size={11} />
                      <span>ATS 96%</span>
                    </span>
                  </div>
                </div>

                {demoTab === 'master' ? (
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-stretch">
                    {/* 左侧母库卡片：点击分块或岗位分支实时驱动右侧纸面 */}
                    <div className="md:col-span-5 flex flex-col justify-between gap-2.5">
                      <div className="space-y-2">
                        <div
                          onClick={() => setActiveMasterBlock('work')}
                          className={`rounded-[var(--radius-lg)] border p-3 bg-[var(--surface-card)] cursor-pointer transition-colors space-y-2 ${
                            activeMasterBlock === 'work'
                              ? 'border-[var(--brand-ring)] bg-[var(--surface-sky)]/45'
                              : 'border-[var(--border-default)] hover:border-[var(--border-floating)]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--ink-muted)]">
                            <span className="inline-flex items-center gap-1.5 font-medium text-[var(--ink-secondary)]">
                              <span className="w-1.5 h-1.5 rounded-full bg-[#126CE0]" aria-hidden="true" />
                              <span>{isZh ? '工作经历' : 'Experience'}</span>
                            </span>
                            <span className="font-studio-mono">2024–{isZh ? '至今' : 'Now'}</span>
                          </div>
                          <div className="text-[13px] font-semibold text-[var(--ink-primary)]">
                            {isZh ? '星云科技 · 平台研发' : 'Nebula AI · Platform Lead'}
                          </div>
                          <div className="flex items-center gap-1 flex-wrap pt-0.5">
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
                                  className={`h-6 px-2 rounded-full text-[11px] font-medium cursor-pointer transition-colors ${
                                    on
                                      ? 'bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)]'
                                      : 'bg-[var(--surface-card)] border border-[var(--border-default)] text-[var(--ink-secondary)] hover:border-[var(--brand-ring)] hover:text-[var(--accent-fg)]'
                                  }`}
                                >
                                  {isZh ? b.labelZh : b.labelEn}
                                </button>
                              )
                            })}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => setActiveMasterBlock('edu')}
                          className={`w-full text-left rounded-[var(--radius-lg)] border p-3 bg-[var(--surface-card)] cursor-pointer transition-colors space-y-1 ${
                            activeMasterBlock === 'edu'
                              ? 'border-[var(--brand-ring)] bg-[var(--surface-sky)]/45'
                              : 'border-[var(--border-default)] hover:border-[var(--border-floating)]'
                          }`}
                        >
                          <div className="flex items-center justify-between text-[11px] text-[var(--ink-muted)]">
                            <span className="inline-flex items-center gap-1.5 font-medium text-[var(--ink-secondary)]">
                              <span className="w-1.5 h-1.5 rounded-full bg-[#0E8A56]" aria-hidden="true" />
                              <span>{isZh ? '教育背景' : 'Education'}</span>
                            </span>
                            <span className="font-studio-mono">2020–2023</span>
                          </div>
                          <div className="text-[12.5px] font-semibold text-[var(--ink-primary)]">
                            {isZh ? '浙江大学 · 计算机硕士' : 'Zhejiang Univ. · M.Eng CS'}
                          </div>
                          <div className="text-[11px] text-[var(--ink-muted)]">
                            {isZh ? 'GPA 3.92 / 4.0 · 国家奖学金' : 'GPA 3.92 / 4.0 · Merit Fellow'}
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => setActiveMasterBlock('proj')}
                          className={`w-full text-left rounded-[var(--radius-lg)] border p-3 bg-[var(--surface-card)] cursor-pointer transition-colors space-y-1 ${
                            activeMasterBlock === 'proj'
                              ? 'border-[var(--brand-ring)] bg-[var(--surface-sky)]/45'
                              : 'border-[var(--border-default)] hover:border-[var(--border-floating)]'
                          }`}
                        >
                          <div className="flex items-center justify-between text-[11px] text-[var(--ink-muted)]">
                            <span className="inline-flex items-center gap-1.5 font-medium text-[var(--ink-secondary)]">
                              <span className="w-1.5 h-1.5 rounded-full bg-[#6D5CE7]" aria-hidden="true" />
                              <span>{isZh ? '项目经历' : 'Projects'}</span>
                            </span>
                            <span className="font-studio-mono">2025–{isZh ? '至今' : 'Now'}</span>
                          </div>
                          <div className="text-[12.5px] font-semibold text-[var(--ink-primary)]">
                            {isZh ? '轻记简历 · 实时文档引擎' : 'NoteCV · Live Layout Engine'}
                          </div>
                          <div className="text-[11px] text-[var(--ink-muted)]">
                            {isZh ? '200 套官方版式 · 6 语种导出' : '200 templates · 6 languages'}
                          </div>
                        </button>
                      </div>

                      <Button
                        variant="primary"
                        size="sm"
                        iconRight="arrow-right"
                        className="w-full"
                        onClick={() => {
                          trackFunnelEvent('master_open', locale)
                          goMaster()
                        }}
                      >
                        {t('landing.demo.enter')}
                      </Button>
                    </div>

                    {/* 右侧完整简历成稿纸面（100% 完整展示在首屏内） */}
                    <div className="md:col-span-7 flex flex-col">
                      <div className="w-full flex-1 bg-[#FFFFFF] text-[#18181B] border border-[var(--border-floating)] rounded-[var(--radius-sm)] p-4 sm:p-5 text-[9.5px] leading-[1.55] flex flex-col justify-between transition-colors">
                        <div>
                          <div className="pb-2 mb-2.5 border-b flex items-baseline justify-between gap-2" style={{ borderColor: `${heroAccent}44` }}>
                            <div>
                              <div className="text-[15.5px] font-bold tracking-tight text-[#111114]">
                                {showEnglishPaper ? 'Alex Chen' : '陈知行'}
                              </div>
                              <div className="text-[9px] text-[#52525B] mt-0.5">
                                {showEnglishPaper
                                  ? 'San Francisco · alex@example.com · github.com/alexchen'
                                  : '上海 · 138-0571-8826 · chen@example.com · github.com/chen'}
                              </div>
                            </div>
                            <span
                              className="text-[8.5px] font-semibold px-2 py-0.5 rounded-full shrink-0"
                              style={{ backgroundColor: `${heroAccent}16`, color: heroAccent }}
                            >
                              {isZh ? branchObj.labelZh : branchObj.labelEn}
                            </span>
                          </div>

                          <div
                            className={`mb-2 rounded-[var(--radius-sm)] px-1.5 py-1 -mx-1.5 transition-colors ${
                              activeMasterBlock === 'edu' ? 'bg-[#126CE0]/10' : ''
                            }`}
                          >
                            <div className="flex items-center gap-1.5 mb-0.5">
                              <span className="w-1.5 h-1.5 rounded-[1.5px]" style={{ backgroundColor: heroAccent }} />
                              <span className="font-bold text-[10px] text-[#111114]">
                                {showEnglishPaper ? 'Education' : '教育背景'}
                              </span>
                            </div>
                            <div className="flex items-baseline justify-between font-semibold text-[#18181B] gap-2">
                              <span className="truncate">
                                {showEnglishPaper
                                  ? 'Zhejiang University · M.Eng CS (GPA 3.92)'
                                  : '浙江大学 · 计算机科学与技术（硕士 · GPA 3.92）'}
                              </span>
                              <span className="font-studio-mono font-normal text-[#71717A] text-[8.5px] shrink-0">
                                2020–2023
                              </span>
                            </div>
                          </div>

                          <div
                            className={`mb-2 rounded-[var(--radius-sm)] px-1.5 py-1 -mx-1.5 transition-colors ${
                              activeMasterBlock === 'work' ? 'bg-[#126CE0]/10' : ''
                            }`}
                          >
                            <div className="flex items-center gap-1.5 mb-0.5">
                              <span className="w-1.5 h-1.5 rounded-[1.5px]" style={{ backgroundColor: heroAccent }} />
                              <span className="font-bold text-[10px] text-[#111114]">
                                {showEnglishPaper ? 'Experience' : '工作经历'}
                              </span>
                            </div>
                            <div className="flex items-baseline justify-between font-semibold text-[#18181B] gap-2">
                              <span className="truncate">
                                {showEnglishPaper
                                  ? `Nebula AI · ${branchObj.roleEn}`
                                  : `星云科技 · ${branchObj.roleZh}`}
                              </span>
                              <span className="font-studio-mono font-normal text-[#71717A] text-[8.5px] shrink-0">
                                {showEnglishPaper ? '2024–Now' : '2024–至今'}
                              </span>
                            </div>
                            <ul className="list-disc pl-3.5 mt-1 space-y-0.5 text-[#3F3F46]">
                              {(showEnglishPaper ? branchObj.bulletsEn : branchObj.bulletsZh).map(line => (
                                <li key={line}>{line}</li>
                              ))}
                            </ul>
                          </div>

                          <div
                            className={`mb-2 rounded-[var(--radius-sm)] px-1.5 py-1 -mx-1.5 transition-colors ${
                              activeMasterBlock === 'proj' ? 'bg-[#126CE0]/10' : ''
                            }`}
                          >
                            <div className="flex items-center gap-1.5 mb-0.5">
                              <span className="w-1.5 h-1.5 rounded-[1.5px]" style={{ backgroundColor: heroAccent }} />
                              <span className="font-bold text-[10px] text-[#111114]">
                                {showEnglishPaper ? 'Projects' : '项目经历'}
                              </span>
                            </div>
                            <div className="flex items-baseline justify-between font-semibold text-[#18181B] gap-2">
                              <span className="truncate">
                                {showEnglishPaper
                                  ? 'NoteCV · Multi-Column Layout Engine'
                                  : '轻记简历 · 多栏实时排版引擎'}
                              </span>
                              <span className="font-studio-mono font-normal text-[#71717A] text-[8.5px] shrink-0">
                                {showEnglishPaper ? '2025–Now' : '2025–至今'}
                              </span>
                            </div>
                            <ul className="list-disc pl-3.5 mt-0.5 space-y-0.5 text-[#3F3F46]">
                              <li>
                                {showEnglishPaper
                                  ? 'Built 200 calibrated templates with clean PDF & editable Word export.'
                                  : '支持 200 套版式一键切换与高清 PDF / 可编辑 Word 导出。'}
                              </li>
                            </ul>
                          </div>
                        </div>

                        <div className="pt-2 border-t border-[#E4E4E7]">
                          <div className="flex items-center gap-1.5 mb-0.5">
                            <span className="w-1.5 h-1.5 rounded-[1.5px]" style={{ backgroundColor: heroAccent }} />
                            <span className="font-bold text-[10px] text-[#111114]">
                              {showEnglishPaper ? 'Skills' : '专业技能'}
                            </span>
                          </div>
                          <div className="text-[#3F3F46]">
                            TypeScript · React · Go · Distributed Systems · Cloud Architecture
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-stretch">
                    <div className="md:col-span-5 rounded-[var(--radius-lg)] bg-[var(--surface-card)] border border-[var(--border-default)] p-3.5 flex flex-col justify-between gap-3">
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[12px] font-semibold text-[var(--ink-primary)]">
                            {t('landing.demo.layoutLabel')}
                          </span>
                          <div className="inline-flex rounded-[var(--radius-md)] border border-[var(--border-default)] p-0.5 bg-[var(--surface-subtle)]">
                            {(['2col', '3col'] as const).map(c => (
                              <button
                                key={c}
                                type="button"
                                onClick={() => setDemoCols(c)}
                                className={`h-6 px-2 rounded-[var(--radius-sm)] text-[11px] font-medium cursor-pointer transition-colors ${
                                  demoCols === c
                                    ? 'bg-[var(--surface-card)] text-[var(--ink-primary)]'
                                    : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                                }`}
                              >
                                {c === '2col' ? t('landing.demo.col2') : t('landing.demo.col3')}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="space-y-2">
                          {(
                            [
                              ['intern1', isZh ? '字节跳动 · 算法实习' : 'ByteDance · ML Intern'],
                              ['intern2', isZh ? '阿里云 · 系统研发' : 'Alibaba Cloud · Systems'],
                              ['research', isZh ? '顶会论文与专利' : 'Publications & Patents'],
                            ] as const
                          ).map(([k, label]) => (
                            <div
                              key={k}
                              className="flex items-center justify-between px-3 py-2 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-subtle)]/50"
                            >
                              <span className="text-[12px] text-[var(--ink-primary)] font-medium">{label}</span>
                              <Switch
                                checked={entries[k]}
                                onCheckedChange={val => setEntries(prev => ({ ...prev, [k]: val }))}
                                label={label}
                                hideLabel
                              />
                            </div>
                          ))}
                        </div>
                      </div>

                      <Button variant="primary" size="sm" iconRight="arrow-right" className="w-full" onClick={onEnter}>
                        {t('landing.demo.enter')}
                      </Button>
                    </div>

                    <div className="md:col-span-7 flex flex-col">
                      <div className="w-full flex-1 bg-[#FFFFFF] text-[#18181B] border border-[var(--border-floating)] rounded-[var(--radius-sm)] p-4 sm:p-5 text-[9.5px] leading-[1.55]">
                        <div className="pb-2 mb-2.5 border-b" style={{ borderColor: `${heroAccent}44` }}>
                          <div className="text-[15.5px] font-bold text-[#111114]">{isZh ? '林见微' : 'Mia Lin'}</div>
                          <div className="text-[9px] text-[#52525B] mt-0.5">
                            {isZh ? '产品与研发 · mia@example.com' : 'Product & Engineering · mia@example.com'}
                          </div>
                        </div>

                        {entries.intern1 && (
                          <div className="mb-2.5">
                            <div className="flex items-center gap-1.5 mb-0.5">
                              <span className="w-1.5 h-1.5 rounded-[1.5px]" style={{ backgroundColor: heroAccent }} />
                              <span className="font-bold text-[10px] text-[#111114]">
                                {isZh ? '实习经历' : 'Experience'}
                              </span>
                            </div>
                            <div
                              className={`grid gap-1 font-semibold text-[#18181B] ${
                                demoCols === '3col' ? 'grid-cols-3' : 'grid-cols-2'
                              }`}
                            >
                              <span>{isZh ? '字节跳动' : 'ByteDance'}</span>
                              {demoCols === '3col' && (
                                <span className="text-center font-normal text-[#52525B]">
                                  {isZh ? '算法实习' : 'ML Intern'}
                                </span>
                              )}
                              <span className="text-right font-studio-mono font-normal text-[#71717A] text-[8.5px]">
                                2025.06–09
                              </span>
                            </div>
                            <p className="mt-0.5 text-[#3F3F46]">
                              {isZh
                                ? '优化检索重排链路，核心指标提升 6.4%，延迟下降 32%。'
                                : 'Optimized ranking pipeline, improving CTR by 6.4% and cutting latency by 32%.'}
                            </p>
                          </div>
                        )}

                        {entries.intern2 && (
                          <div className="mb-2.5">
                            <div
                              className={`grid gap-1 font-semibold text-[#18181B] ${
                                demoCols === '3col' ? 'grid-cols-3' : 'grid-cols-2'
                              }`}
                            >
                              <span>{isZh ? '阿里云' : 'Alibaba Cloud'}</span>
                              {demoCols === '3col' && (
                                <span className="text-center font-normal text-[#52525B]">
                                  {isZh ? '系统研发' : 'Systems'}
                                </span>
                              )}
                              <span className="text-right font-studio-mono font-normal text-[#71717A] text-[8.5px]">
                                2024.07–09
                              </span>
                            </div>
                            <p className="mt-0.5 text-[#3F3F46]">
                              {isZh
                                ? '改造时序写入缓冲，单节点吞吐提升 2.1 倍。'
                                : 'Reworked ingestion buffer, doubling single-node throughput.'}
                            </p>
                          </div>
                        )}

                        {entries.research && (
                          <div>
                            <div className="flex items-center gap-1.5 mb-0.5">
                              <span className="w-1.5 h-1.5 rounded-[1.5px]" style={{ backgroundColor: heroAccent }} />
                              <span className="font-bold text-[10px] text-[#111114]">
                                {isZh ? '科研与发表' : 'Research'}
                              </span>
                            </div>
                            <p className="text-[#3F3F46]">
                              {isZh
                                ? '以第一作者发表国际顶会论文 1 篇，获国家发明专利 2 项。'
                                : 'First-author top-tier conference paper and 2 granted patents.'}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* 底部画布状态条：实时联动提示 + 多格式免费导出徽章 */}
                <div className="flex items-center justify-between gap-2 flex-wrap pt-2.5 border-t border-[var(--border-default)]/75 text-[11px] text-[var(--ink-muted)]">
                  <span className="inline-flex items-center gap-1.5 font-medium text-[var(--ink-secondary)]">
                    <span className="w-1.5 h-1.5 rounded-full bg-[var(--status-success-fg)]" aria-hidden="true" />
                    <span>{copy.studioStatus}</span>
                  </span>
                  <div className="flex items-center gap-1 font-studio-mono text-[10px]">
                    <span className="px-2 py-0.5 rounded bg-[var(--surface-card)] border border-[var(--border-default)] text-[var(--ink-secondary)]">
                      A4 / Letter
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-[var(--surface-card)] border border-[var(--border-default)] text-[var(--ink-secondary)]">
                      PDF
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-[var(--surface-card)] border border-[var(--border-default)] text-[var(--ink-secondary)]">
                      DOCX
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-[var(--surface-card)] border border-[var(--border-default)] text-[var(--ink-secondary)]">
                      PNG
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. 互动分类模板画廊（紧接首屏，1920p 下首屏底部直接露出彩色真实模板墙） */}
        <section id="templates-showcase" className="border-t border-[var(--border-default)] bg-[var(--surface-sky)]/45 py-10 sm:py-14">
          <div className="max-w-[1320px] mx-auto px-4 sm:px-6 space-y-7">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <h2 className="text-[24px] sm:text-[30px] font-bold text-[var(--ink-primary)] leading-tight">
                  {copy.galleryHeading}
                </h2>
                <p className="text-[14px] text-[var(--ink-secondary)] mt-1.5">{copy.gallerySub}</p>
              </div>
              <Button variant="secondary" size="sm" iconRight="arrow-right" onClick={onEnter} className="self-start md:self-auto">
                {t('landing.featured.all', { total: TOTAL_TEMPLATES })}
              </Button>
            </div>

            {/* 分类胶囊筛选 */}
            <div className="flex items-center gap-2 flex-wrap">
              {copy.galleryCats.map(cat => {
                const active = galleryCat === cat.key
                return (
                  <button
                    key={cat.key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setGalleryCat(cat.key)}
                    className={`h-9 px-4 rounded-full text-[13px] font-medium cursor-pointer transition-colors ${
                      active
                        ? 'bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)] font-semibold'
                        : 'bg-[var(--surface-card)] border border-[var(--border-default)] text-[var(--ink-secondary)] hover:border-[var(--brand-ring)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    {cat.label}
                  </button>
                )
              })}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
              {galleryIds.map((id, idx) => {
                const meta = CATALOG_MAP[id]
                if (!meta) return null
                const displayName = !isZh && meta.nameEn ? meta.nameEn : meta.name
                const paperTag = meta.defaultPaper === 'letter' ? 'US Letter' : 'A4'
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      trackFunnelEvent('template_pick', locale)
                      onPickTemplate(id)
                    }}
                    className="group text-left rounded-[var(--radius-xl)] border border-[var(--border-default)] hover:border-[var(--brand-ring)] bg-[var(--surface-card)] overflow-hidden transition-colors cursor-pointer flex flex-col"
                  >
                    <div
                      className="p-3.5 sm:p-4 aspect-[210/278] overflow-hidden flex items-start justify-center relative"
                      style={{ background: STAGE_VARS[idx % STAGE_VARS.length] }}
                    >
                      <div className="w-full h-full border border-[var(--border-default)] bg-white overflow-hidden">
                        <ResumeThumb src={coverImgSrc(id, meta.slug)} alt={displayName} />
                      </div>
                      <span className="absolute bottom-3 left-1/2 -translate-x-1/2 px-3.5 py-1.5 rounded-full bg-[var(--action-primary-bg)] text-white text-[12px] font-semibold opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                        {t('tpl.useThis')} →
                      </span>
                    </div>
                    <div className="px-3.5 py-3 space-y-1.5">
                      <div className="text-[13px] font-semibold text-[var(--ink-primary)] truncate">
                        {displayName}
                      </div>
                      <div className="flex items-center justify-between gap-2 text-[11px] font-studio-mono text-[var(--ink-muted)]">
                        <span>{paperTag}</span>
                        <span className="flex items-center gap-1">
                          <span className="px-1.5 py-0.5 rounded bg-[var(--surface-subtle)] text-[var(--ink-secondary)]">PDF</span>
                          <span className="px-1.5 py-0.5 rounded bg-[var(--surface-subtle)] text-[var(--ink-secondary)]">DOCX</span>
                        </span>
                      </div>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>
        </section>

        {/* 3. 产品实景展台 #1（左图右文）：大简历母库 — 1 份母库一键派生 3 份不同岗位简历 */}
        <section className="py-12 sm:py-16 border-t border-[var(--border-default)]">
          <div className="max-w-[1320px] mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* 左：可视化母库 → 3 份派生简历互动图景 */}
            <div className="lg:col-span-7 rounded-[var(--radius-xl)] border border-[var(--border-default)] bg-[var(--surface-sky)] p-5 sm:p-7 space-y-4">
              {/* 母库源头卡 */}
              <div className="rounded-[var(--radius-xl)] border border-[var(--brand-ring)] bg-[var(--surface-card)] p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-[var(--radius-lg)] bg-[var(--action-primary-bg)] text-white flex items-center justify-center shrink-0">
                    <Icon name="layers" size={18} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[14px] font-semibold text-[var(--ink-primary)] truncate">
                      {copy.showcase1.masterLabel}
                    </div>
                    <div className="text-[12px] text-[var(--ink-muted)]">{copy.showcase1.masterSub}</div>
                  </div>
                </div>
                <Badge tone="accent">Master</Badge>
              </div>

              {/* 视觉派生连接提示 */}
              <div className="flex items-center justify-center gap-2 text-[11.5px] font-semibold text-[var(--accent-fg)]">
                <Icon name="arrow-down" size={14} />
                <span>{copy.showcase1.derivedTitle}</span>
                <Icon name="arrow-down" size={14} />
              </div>

              {/* 3 份按岗位派生的成品简历卡 */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {copy.showcase1.derivedCards.map((card, i) => {
                  const selected = activeDerivedIdx === i
                  return (
                    <button
                      key={card.role}
                      type="button"
                      onClick={() => setActiveDerivedIdx(i)}
                      className={`text-left rounded-[var(--radius-lg)] border p-3.5 transition-colors cursor-pointer space-y-2.5 ${
                        selected
                          ? 'bg-[var(--surface-card)] border-[var(--brand-ring)]'
                          : 'bg-[var(--surface-card)]/80 border-[var(--border-default)] hover:border-[var(--border-floating)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <Icon name="file-text" size={15} className="text-[var(--accent-fg)] shrink-0" />
                        <span className="text-[10.5px] font-semibold px-2 py-0.5 rounded-full bg-[var(--status-success-bg)] text-[var(--status-success-fg)]">
                          {card.match}
                        </span>
                      </div>
                      <div className="text-[13px] font-semibold text-[var(--ink-primary)] leading-snug">
                        {card.role}
                      </div>
                      <div className="text-[11px] text-[var(--ink-muted)]">{card.tag}</div>
                      <div className="space-y-1 pt-1">
                        <div className="h-1.5 w-full rounded bg-[var(--accent-soft)]" />
                        <div className="h-1.5 w-4/5 rounded bg-[var(--surface-subtle)]" />
                        <div className="h-1.5 w-2/3 rounded bg-[var(--surface-subtle)]" />
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* 右：精炼卖点 */}
            <div className="lg:col-span-5 space-y-5">
              <Badge tone="accent" size="md">{copy.showcase1.eyebrow}</Badge>
              <h2 className="text-[24px] sm:text-[30px] font-bold leading-[1.22] text-[var(--ink-primary)]">
                {copy.showcase1.title}
              </h2>
              <p className="text-[14.5px] leading-[1.7] text-[var(--ink-secondary)]">
                {copy.showcase1.sub}
              </p>
              <ul className="space-y-2.5 text-[13.5px] text-[var(--ink-primary)]">
                {copy.showcase1.points.map(pt => (
                  <li key={pt} className="flex items-start gap-2.5">
                    <span className="mt-0.5 w-5 h-5 rounded-full bg-[var(--accent-soft)] text-[var(--accent-fg)] flex items-center justify-center shrink-0">
                      <Icon name="check" size={12} />
                    </span>
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
              <div className="pt-1">
                <Button
                  variant="primary"
                  size="md"
                  iconRight="arrow-right"
                  onClick={() => {
                    trackFunnelEvent('master_open', locale)
                    goMaster()
                  }}
                >
                  {copy.showcase1.cta}
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* 4. 产品实景展台 #2（左文右图）：AI 口语变 STAR + 实时 JD 关键词雷达 */}
        <section className="py-12 sm:py-16 border-t border-[var(--border-default)] bg-[var(--surface-sky)]/35">
          <div className="max-w-[1320px] mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-5 space-y-5 order-2 lg:order-1">
              <Badge tone="accent" size="md">{copy.showcase2.eyebrow}</Badge>
              <h2 className="text-[24px] sm:text-[30px] font-bold leading-[1.22] text-[var(--ink-primary)]">
                {copy.showcase2.title}
              </h2>
              <p className="text-[14.5px] leading-[1.7] text-[var(--ink-secondary)]">
                {copy.showcase2.sub}
              </p>
              <ul className="space-y-2.5 text-[13.5px] text-[var(--ink-primary)]">
                {copy.showcase2.points.map(pt => (
                  <li key={pt} className="flex items-start gap-2.5">
                    <span className="mt-0.5 w-5 h-5 rounded-full bg-[var(--accent-soft)] text-[var(--accent-fg)] flex items-center justify-center shrink-0">
                      <Icon name="check" size={12} />
                    </span>
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
              <div className="pt-1">
                <Button
                  variant="primary"
                  size="md"
                  iconRight="arrow-right"
                  onClick={onStartWithAi ?? onEnter}
                >
                  {copy.showcase2.cta}
                </Button>
              </div>
            </div>

            {/* 右：AI 润色前后对比 + ATS 命中雷达实景 */}
            <div className="lg:col-span-7 order-1 lg:order-2 rounded-[var(--radius-xl)] border border-[var(--border-default)] bg-[var(--surface-card)] p-5 sm:p-7 space-y-4">
              {/* 草稿 -> 精修 */}
              <div className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-subtle)]/65 p-4 space-y-1.5">
                <div className="text-[11px] font-semibold text-[var(--ink-muted)]">{copy.showcase2.beforeLabel}</div>
                <p className="text-[13px] text-[var(--ink-secondary)] line-through decoration-[var(--border-strong)]">
                  {copy.showcase2.beforeText}
                </p>
              </div>

              <div className="rounded-[var(--radius-lg)] border border-[var(--brand-ring)] bg-[var(--surface-sky)] p-4 space-y-2">
                <div className="flex items-center gap-1.5 text-[11.5px] font-semibold text-[var(--accent-fg)]">
                  <Icon name="sparkles" size={13} />
                  <span>{copy.showcase2.afterLabel}</span>
                </div>
                <p className="text-[13.5px] font-medium leading-relaxed text-[var(--ink-primary)]">
                  {copy.showcase2.afterText}
                </p>
              </div>

              {/* 实时 ATS 关键词匹配卡 */}
              <div className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12.5px] font-semibold text-[var(--ink-primary)]">
                    {copy.showcase2.atsTitle}
                  </span>
                  <span className="text-[13px] font-bold text-[var(--status-success-fg)] bg-[var(--status-success-bg)] px-2.5 py-0.5 rounded-full">
                    {copy.showcase2.atsScore}
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-[var(--surface-subtle)] overflow-hidden">
                  <div className="h-full w-[92%] rounded-full bg-[var(--action-primary-bg)]" />
                </div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {copy.showcase2.atsMatched.map(kw => (
                    <span
                      key={kw}
                      className="inline-flex items-center gap-1 text-[11.5px] font-medium px-2.5 py-1 rounded-full bg-[var(--accent-soft)] text-[var(--accent-fg)]"
                    >
                      <Icon name="check" size={11} />
                      <span>{kw}</span>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 5. 产品实景展台 #3（左图右文）：全球 6 语种 × A4 / US Letter & 无照 ATS 实时切换 */}
        <section className="py-12 sm:py-16 border-t border-[var(--border-default)]">
          <div className="max-w-[1320px] mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-7 rounded-[var(--radius-xl)] border border-[var(--border-default)] bg-[var(--surface-sky)] p-5 sm:p-6 space-y-4">
              {/* 互动纸幅 & 无照开关条 */}
              <div className="flex items-center justify-between gap-3 flex-wrap rounded-[var(--radius-lg)] bg-[var(--surface-card)] border border-[var(--border-default)] px-4 py-2.5">
                <div className="flex items-center gap-2 text-[12px]">
                  <span className="text-[var(--ink-muted)] font-medium">{copy.showcase3.paperLabel}</span>
                  <div className="inline-flex rounded-full bg-[var(--surface-subtle)] p-0.5">
                    {(['a4', 'letter'] as const).map(p => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setDemoPaper(p)}
                        className={`px-2.5 py-0.5 rounded-full text-[11.5px] font-semibold cursor-pointer transition-colors ${
                          demoPaper === p
                            ? 'bg-[var(--action-primary-bg)] text-white'
                            : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                        }`}
                      >
                        {p === 'a4' ? 'A4' : 'US Letter'}
                      </button>
                    ))}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setDemoPhotoOff(v => !v)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11.5px] font-semibold cursor-pointer transition-colors ${
                    demoPhotoOff
                      ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)]'
                      : 'bg-[var(--surface-subtle)] text-[var(--ink-secondary)]'
                  }`}
                >
                  <Icon name={demoPhotoOff ? 'eye-off' : 'user'} size={12} />
                  <span>{demoPhotoOff ? copy.showcase3.photoOff : copy.showcase3.photoOn}</span>
                </button>
              </div>

              {/* 4 语种真实版式缩略并排 */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {GLOBAL_STRIP_TEMPLATES.map(item => {
                  const meta = CATALOG_MAP[item.id]
                  if (!meta) return null
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onPickTemplate(item.id)}
                      className="group text-left rounded-[var(--radius-lg)] border border-[var(--border-default)] hover:border-[var(--brand-ring)] bg-[var(--surface-card)] overflow-hidden cursor-pointer transition-colors"
                    >
                      <div
                        className={`p-2 bg-[var(--surface-subtle)] overflow-hidden transition-all ${
                          demoPaper === 'letter' ? 'aspect-[85/110]' : 'aspect-[210/297]'
                        }`}
                      >
                        <div className="w-full h-full border border-[var(--border-default)] bg-white overflow-hidden">
                          <ResumeThumb src={coverImgSrc(item.id, meta.slug)} alt={item.tag} />
                        </div>
                      </div>
                      <div className="px-2.5 py-2 flex items-center justify-between gap-1 text-[11px]">
                        <span className="font-semibold text-[var(--ink-primary)] truncate">{item.tag}</span>
                        <span className="font-studio-mono text-[10px] text-[var(--ink-muted)] shrink-0">
                          {demoPaper === 'letter' ? 'Letter' : 'A4'}
                        </span>
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="lg:col-span-5 space-y-5">
              <Badge tone="accent" size="md">{copy.showcase3.eyebrow}</Badge>
              <h2 className="text-[24px] sm:text-[30px] font-bold leading-[1.22] text-[var(--ink-primary)]">
                {copy.showcase3.title}
              </h2>
              <p className="text-[14.5px] leading-[1.7] text-[var(--ink-secondary)]">
                {copy.showcase3.sub}
              </p>
              <ul className="space-y-2.5 text-[13.5px] text-[var(--ink-primary)]">
                {copy.showcase3.points.map(pt => (
                  <li key={pt} className="flex items-start gap-2.5">
                    <span className="mt-0.5 w-5 h-5 rounded-full bg-[var(--accent-soft)] text-[var(--accent-fg)] flex items-center justify-center shrink-0">
                      <Icon name="check" size={12} />
                    </span>
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
              <div className="pt-1">
                <Button variant="primary" size="md" iconRight="arrow-right" onClick={onEnter}>
                  {copy.showcase3.cta}
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* 6. 三步清晰流程 */}
        <section className="py-12 sm:py-16 border-t border-[var(--border-default)] bg-[var(--surface-sky)]/45">
          <div className="max-w-[1320px] mx-auto px-4 sm:px-6 space-y-9">
            <div className="text-center max-w-[600px] mx-auto">
              <h2 className="text-[24px] sm:text-[30px] font-bold text-[var(--ink-primary)]">
                {copy.stepsHeading}
              </h2>
              <p className="text-[14px] text-[var(--ink-secondary)] mt-2">{copy.stepsSub}</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {copy.steps.map(step => (
                <div
                  key={step.num}
                  className="rounded-[var(--radius-xl)] border border-[var(--border-default)] bg-[var(--surface-card)] p-6 space-y-3"
                >
                  <span className="inline-flex items-center justify-center h-8 px-3 rounded-full bg-[var(--accent-soft)] text-[var(--accent-fg)] font-studio-mono text-[13px] font-bold">
                    {step.num}
                  </span>
                  <h3 className="text-[16px] font-semibold text-[var(--ink-primary)]">{step.title}</h3>
                  <p className="text-[13.5px] leading-relaxed text-[var(--ink-secondary)]">{step.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 7. 8 大场景直达网格 + 开放 AI 助手协作卡 */}
        <section className="py-12 sm:py-16 border-t border-[var(--border-default)]">
          <div className="max-w-[1320px] mx-auto px-4 sm:px-6 space-y-12">
            <div className="space-y-7">
              <div className="text-center max-w-[620px] mx-auto">
                <h2 className="text-[24px] sm:text-[30px] font-bold text-[var(--ink-primary)]">
                  {copy.scenariosHeading}
                </h2>
                <p className="text-[14px] text-[var(--ink-secondary)] mt-2">{copy.scenariosSub}</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {copy.scenarios.map(sc => (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => {
                      if (sc.action === 'master') goMaster()
                      else if (sc.action === 'progress') navigate({ page: 'progress' })
                      else if (sc.templateId && CATALOG_MAP[sc.templateId]) onPickTemplate(sc.templateId)
                      else onEnter()
                    }}
                    className="group text-left rounded-[var(--radius-xl)] border border-[var(--border-default)] hover:border-[var(--brand-ring)] bg-[var(--surface-card)] p-5 transition-colors cursor-pointer space-y-2"
                  >
                    <div className="w-9 h-9 rounded-[var(--radius-lg)] bg-[var(--accent-soft)] text-[var(--accent-fg)] flex items-center justify-center">
                      <Icon name={SCENARIO_ICONS[sc.id] ?? 'file-text'} size={17} />
                    </div>
                    <div className="text-[14.5px] font-semibold text-[var(--ink-primary)] flex items-center justify-between gap-2 pt-1">
                      <span>{sc.title}</span>
                      <Icon
                        name="arrow-right"
                        size={14}
                        className="text-[var(--ink-muted)] group-hover:text-[var(--accent-fg)] transition-colors shrink-0"
                      />
                    </div>
                    <p className="text-[12.5px] leading-relaxed text-[var(--ink-secondary)]">{sc.sub}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* 开放本地 AI Agent 协作横卡 */}
            <div className="rounded-[var(--radius-xl)] border border-[var(--border-default)] bg-[var(--surface-sky)] p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="space-y-2.5 max-w-[660px]">
                <Badge tone="accent">{copy.agentEyebrow}</Badge>
                <h3 className="text-[20px] sm:text-[22px] font-bold text-[var(--ink-primary)]">
                  {copy.agentTitle}
                </h3>
                <p className="text-[13.5px] leading-relaxed text-[var(--ink-secondary)]">{copy.agentSub}</p>
                <div className="flex items-center gap-2 flex-wrap pt-1">
                  {['Claude Code', 'Codex', 'Cursor', 'Antigravity'].map(tool => (
                    <span
                      key={tool}
                      className="px-3 py-1 rounded-full bg-[var(--surface-card)] border border-[var(--border-default)] text-[12px] font-medium text-[var(--ink-primary)]"
                    >
                      {tool}
                    </span>
                  ))}
                </div>
              </div>
              <Button
                variant="primary"
                size="md"
                iconRight="arrow-right"
                className="shrink-0 self-start lg:self-center"
                onClick={onGoAccountAgent ?? onGoAccount}
              >
                {copy.agentCta}
              </Button>
            </div>
          </div>
        </section>

        {/* 8. 折叠式常见问题（默认收起，页面干净不臃肿） */}
        <section className="py-12 sm:py-16 border-t border-[var(--border-default)] bg-[var(--surface-sky)]/35">
          <div className="max-w-[920px] mx-auto px-4 sm:px-6 space-y-7">
            <div className="text-center">
              <h2 className="text-[24px] sm:text-[28px] font-bold text-[var(--ink-primary)]">
                {copy.faqHeading}
              </h2>
              <p className="text-[13.5px] text-[var(--ink-secondary)] mt-1.5">{copy.faqSub}</p>
            </div>

            <Accordion
              multiple
              items={copy.faqs.map(f => ({
                id: f.id,
                title: f.title,
                content: f.body,
              }))}
            />
          </div>
        </section>

        {/* 9. 收口行动区 */}
        <section className="py-12 sm:py-16 border-t border-[var(--border-default)]">
          <div className="max-w-[1320px] mx-auto px-4 sm:px-6">
            <div className="rounded-[var(--radius-xl)] border border-[var(--brand-ring)]/40 bg-[var(--surface-sky)] px-6 py-12 sm:px-12 text-center space-y-5">
              <h2 className="text-[24px] sm:text-[32px] font-bold text-[var(--ink-primary)]">
                {copy.ctaTitle}
              </h2>
              <p className="text-[14.5px] text-[var(--ink-secondary)] max-w-[520px] mx-auto">
                {copy.ctaSub}
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                <Button
                  variant="primary"
                  size="lg"
                  iconRight="arrow-right"
                  className="w-full sm:w-auto px-7"
                  onClick={() => {
                    trackFunnelEvent('landing_cta', locale)
                    onEnter()
                  }}
                >
                  {copy.ctaPrimary}
                </Button>
                <Button
                  variant="secondary"
                  size="lg"
                  icon="layers"
                  className="w-full sm:w-auto px-7"
                  onClick={() => {
                    trackFunnelEvent('master_open', locale)
                    goMaster()
                  }}
                >
                  {copy.ctaSecondary}
                </Button>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* 结构化 4 栏页脚 */}
      <footer className="border-t border-[var(--border-default)] bg-[var(--surface-card)] py-10 px-4 sm:px-6 text-[12.5px] text-[var(--ink-muted)]">
        <div className="max-w-[1320px] mx-auto space-y-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            <div className="space-y-2.5">
              <a href={homePath} className="inline-flex items-center gap-2 font-bold text-[15px] text-[var(--ink-primary)]">
                <BrandMark size={20} />
                <span>{brandLabel}</span>
              </a>
              <p className="text-[12px] leading-relaxed text-[var(--ink-secondary)]">
                {t('landing.hero.h1')}
              </p>
              <div className="font-studio-mono text-[11px] text-[var(--ink-muted)]">
                {brandHostOf(typeof location !== 'undefined' ? location.origin : '')}
              </div>
            </div>

            <div className="space-y-2">
              <div className="font-semibold text-[var(--ink-primary)]">{copy.footerCols.product}</div>
              <div className="flex flex-col gap-1.5">
                <a href="/templates" className="hover:text-[var(--ink-primary)]">{t('nav.templates')}</a>
                <a href="/master" className="hover:text-[var(--ink-primary)]">{t('nav.master')}</a>
                <a href="/resumes" className="hover:text-[var(--ink-primary)]">{t('nav.resumes')}</a>
                <a href="/progress" className="hover:text-[var(--ink-primary)]">{t('nav.progress')}</a>
              </div>
            </div>

            <div className="space-y-2">
              <div className="font-semibold text-[var(--ink-primary)]">{copy.footerCols.templates}</div>
              <div className="flex flex-col gap-1.5">
                {isZh ? (
                  <>
                    <a href="/jianli" className="hover:text-[var(--ink-primary)]">职业简历导航</a>
                    <a href="/jianli/qianduan" className="hover:text-[var(--ink-primary)]">前端工程师简历</a>
                    <a href="/jianli/java-houduan" className="hover:text-[var(--ink-primary)]">Java 后端简历</a>
                    <a href="/jianli/kaoyan-fushi" className="hover:text-[var(--ink-primary)]">考研复试简历</a>
                  </>
                ) : (
                  <>
                    <a href="/en/ats-resume-templates" className="hover:text-[var(--ink-primary)]">ATS Resume Templates</a>
                    <a href="/en/master-cv" className="hover:text-[var(--ink-primary)]">Master CV Archive</a>
                    <a href="/en/alternatives/zety" className="hover:text-[var(--ink-primary)]">Free Zety Alternative</a>
                    <a href="/en/alternatives/resume-io" className="hover:text-[var(--ink-primary)]">Free Resume.io Alternative</a>
                  </>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <div className="font-semibold text-[var(--ink-primary)]">{copy.footerCols.resources}</div>
              <div className="flex flex-col gap-1.5">
                <a href="/gallery" className="hover:text-[var(--ink-primary)]">{t('nav.gallery')}</a>
                <a href="/community" className="hover:text-[var(--ink-primary)]">{t('nav.communityShort')}</a>
                <a href="/docs" className="hover:text-[var(--ink-primary)]">{t('nav.docs')}</a>
                <a href={isZh ? '/privacy' : '/en/privacy'} className="hover:text-[var(--ink-primary)]">{copy.privacyLabel}</a>
                <a href={isZh ? '/terms' : '/en/terms'} className="hover:text-[var(--ink-primary)]">{copy.termsLabel}</a>
              </div>
            </div>
          </div>

          <div className="pt-5 border-t border-[var(--border-default)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-[11.5px]">
            <span>© {new Date().getFullYear()} {brandLabel}</span>
            <div className="flex items-center gap-3 flex-wrap">
              {SUPPORTED_LOCALES.map(item => (
                <a
                  key={item.code}
                  href={item.landingPath}
                  className={
                    item.code === locale
                      ? 'text-[var(--ink-primary)] font-medium'
                      : 'hover:text-[var(--ink-primary)]'
                  }
                >
                  {item.nativeLabel}
                </a>
              ))}
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}
