// 官网落地页：纯白晴蓝极简消费级设计 · 7 语种自适应 · 交互画布直出表达 · 少字高留白
import { useState } from 'react'
import { brandDisplayName, brandHostOf } from '../../../../shared/brand'
import LanguageSwitcher from '../../components/LanguageSwitcher'
import QuickImportButton from '../../components/QuickImportButton'
import ResumeThumb from '../../components/ResumeThumb'
import { trackFunnelEvent } from '../../core/analytics'
import { LOCALE_META_MAP, SUPPORTED_LOCALES, useI18n, type Locale } from '../../core/i18n'
import { useTheme } from '../../core/theme'
import { BrandMark, Button, Icon, IconButton, SwatchPicker, Switch } from '../../design-system'
import { CATALOG_MAP, coverImgSrc, SORTED_CATALOG_ENTRIES } from '../resume/composer'

const TOTAL_TEMPLATES = SORTED_CATALOG_ENTRIES.length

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
  const brandLabel = brandDisplayName(locale)
  const homePath = LOCALE_META_MAP[locale].landingPath

  const [demoTab, setDemoTab] = useState<'master' | 'form'>('master')
  const [heroAccent, setHeroAccent] = useState('#126CE0')
  const [activeBranch, setActiveBranch] = useState<MasterBranchKey>('origin')
  const [activeMasterBlock, setActiveMasterBlock] = useState<'work' | 'edu' | 'proj'>('work')
  const [demoCols, setDemoCols] = useState<'2col' | '3col'>('3col')
  const [entries, setEntries] = useState({ intern1: true, intern2: true, research: true })

  const branchObj = MASTER_BRANCHES.find(b => b.key === activeBranch) ?? MASTER_BRANCHES[0]
  const goMaster = onGoMaster ?? onEnter
  const featuredIds = (FEATURED_BY_LOCALE[locale] ?? FEATURED_BY_LOCALE.en).filter(id => Boolean(CATALOG_MAP[id]))
  const showEnglishPaper = !isZh || activeBranch === 'english'

  return (
    <div className="min-h-screen flex flex-col bg-[var(--surface-card)] text-[var(--ink-primary)]">
      {/* 60px 纯白克制顶栏 */}
      <header className="sticky top-0 z-[var(--z-header)] h-[60px] border-b border-[var(--border-default)] bg-[var(--surface-card)]">
        <div className="max-w-[1200px] mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-3">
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
        {/* 1. 极简首屏：一句话标题 + 一句话副标 + 两个清爽主按钮 */}
        <section className="max-w-[840px] mx-auto text-center pt-14 sm:pt-20 pb-10 px-5">
          <h1
            className={`text-[30px] sm:text-[44px] font-bold leading-[1.18] text-[var(--ink-primary)] ${
              isZh ? 'tracking-normal' : 'tracking-[-0.03em]'
            }`}
          >
            {t('landing.hero.h1')}
          </h1>

          <p className="mt-4 text-[15px] sm:text-[17px] text-[var(--ink-secondary)] max-w-[540px] mx-auto leading-relaxed">
            {t('landing.hero.subtitle')}
          </p>

          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-2.5 max-w-[420px] sm:max-w-none mx-auto">
            <Button
              variant="primary"
              size="lg"
              iconRight="arrow-right"
              className="w-full sm:w-auto px-6"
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
              className="w-full sm:w-auto px-6"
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
                variant="ghost"
                className="w-full sm:w-auto"
                onImported={onOpenResume}
              />
            )}
          </div>
        </section>

        {/* 2. 视觉交互演示台：不靠长文解释，点一下立刻明白产品 */}
        <section className="max-w-[1120px] mx-auto px-4 sm:px-6 pb-20">
          <div className="rounded-[var(--radius-xl)] border border-[var(--border-default)] canvas-stage p-4 sm:p-6 space-y-5">
            <div className="flex items-center justify-between gap-3 flex-wrap pb-3.5 border-b border-[var(--border-default)]/70">
              <div className="inline-flex items-center gap-1 p-1 rounded-full bg-[var(--surface-card)] border border-[var(--border-default)]">
                <button
                  type="button"
                  aria-pressed={demoTab === 'master'}
                  onClick={() => setDemoTab('master')}
                  className={`min-h-7 px-3.5 py-1 rounded-full text-[12px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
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
                  className={`min-h-7 px-3.5 py-1 rounded-full text-[12px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                    demoTab === 'form'
                      ? 'bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)]'
                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  {t('editor.mode.form')}
                </button>
              </div>

              <div className="flex items-center gap-3">
                <SwatchPicker value={heroAccent} options={HERO_SWATCHES} onChange={setHeroAccent} />
              </div>
            </div>

            {demoTab === 'master' ? (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                {/* 左：点击切换经历分支 */}
                <div className="lg:col-span-5 flex flex-col justify-between gap-3">
                  <div className="space-y-2.5">
                    <div
                      onClick={() => setActiveMasterBlock('work')}
                      className={`rounded-[var(--radius-xl)] border p-4 bg-[var(--surface-card)] cursor-pointer transition-colors space-y-2.5 ${
                        activeMasterBlock === 'work'
                          ? 'border-[var(--brand-ring)] bg-[var(--surface-sky)]/35'
                          : 'border-[var(--border-default)] hover:border-[var(--border-floating)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[11.5px] text-[var(--ink-muted)]">
                        <span className="inline-flex items-center gap-1.5 font-medium text-[var(--ink-secondary)]">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#126CE0]" aria-hidden="true" />
                          <span>{isZh ? '工作经历' : 'Experience'}</span>
                        </span>
                        <span className="font-studio-mono">2024 – {isZh ? '至今' : 'Now'}</span>
                      </div>
                      <div className="text-[14px] font-semibold text-[var(--ink-primary)]">
                        {isZh ? '星云科技 · 平台研发' : 'Nebula AI · Platform Lead'}
                      </div>
                      <div className="flex items-center gap-1.5 flex-wrap pt-1">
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
                              {isZh ? b.labelZh : b.labelEn}
                            </button>
                          )
                        })}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setActiveMasterBlock('edu')}
                      className={`w-full text-left rounded-[var(--radius-xl)] border p-3.5 bg-[var(--surface-card)] cursor-pointer transition-colors space-y-1 ${
                        activeMasterBlock === 'edu'
                          ? 'border-[var(--brand-ring)] bg-[var(--surface-sky)]/35'
                          : 'border-[var(--border-default)] hover:border-[var(--border-floating)]'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11.5px] text-[var(--ink-muted)]">
                        <span className="inline-flex items-center gap-1.5 font-medium text-[var(--ink-secondary)]">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#0E8A56]" aria-hidden="true" />
                          <span>{isZh ? '教育背景' : 'Education'}</span>
                        </span>
                        <span className="font-studio-mono">2020 – 2023</span>
                      </div>
                      <div className="text-[13.5px] font-semibold text-[var(--ink-primary)]">
                        {isZh ? '浙江大学 · 计算机硕士' : 'Zhejiang Univ. · M.Eng CS'}
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveMasterBlock('proj')}
                      className={`w-full text-left rounded-[var(--radius-xl)] border p-3.5 bg-[var(--surface-card)] cursor-pointer transition-colors space-y-1 ${
                        activeMasterBlock === 'proj'
                          ? 'border-[var(--brand-ring)] bg-[var(--surface-sky)]/35'
                          : 'border-[var(--border-default)] hover:border-[var(--border-floating)]'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11.5px] text-[var(--ink-muted)]">
                        <span className="inline-flex items-center gap-1.5 font-medium text-[var(--ink-secondary)]">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#6D5CE7]" aria-hidden="true" />
                          <span>{isZh ? '项目经历' : 'Projects'}</span>
                        </span>
                        <span className="font-studio-mono">2025 – {isZh ? '至今' : 'Now'}</span>
                      </div>
                      <div className="text-[13.5px] font-semibold text-[var(--ink-primary)]">
                        {isZh ? '轻记简历 · 实时文档引擎' : 'NoteCV · Live Layout Engine'}
                      </div>
                    </button>
                  </div>

                  <Button
                    variant="primary"
                    size="md"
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

                {/* 右：实时联动的简历纸面 */}
                <div className="lg:col-span-7 flex flex-col items-center justify-center">
                  <div className="w-full max-w-[420px]">
                    <div className="aspect-[210/297] w-full bg-[#FFFFFF] text-[#18181B] border border-[var(--border-floating)] rounded-[var(--radius-sm)] p-5 sm:p-6 overflow-hidden text-[10px] leading-[1.62] transition-colors">
                      <div className="pb-2.5 mb-3 border-b" style={{ borderColor: `${heroAccent}44` }}>
                        <div className="text-[17px] font-bold tracking-tight text-[#111114]">
                          {showEnglishPaper ? 'Alex Chen' : '陈知行'}
                        </div>
                        <div className="text-[9.5px] text-[#52525B] mt-0.5">
                          {showEnglishPaper
                            ? 'San Francisco · alex@example.com · github.com/alexchen'
                            : '上海 · 138-0571-8826 · chen@example.com · github.com/chen'}
                        </div>
                      </div>

                      <div
                        className={`mb-2.5 rounded-[var(--radius-sm)] px-1.5 py-1 -mx-1.5 transition-colors ${
                          activeMasterBlock === 'edu' ? 'bg-[#126CE0]/10' : ''
                        }`}
                      >
                        <div className="flex items-center gap-1.5 mb-1">
                          <span className="w-1.5 h-1.5 rounded-[1.5px]" style={{ backgroundColor: heroAccent }} />
                          <span className="font-bold text-[10.5px] text-[#111114]">
                            {showEnglishPaper ? 'Education' : '教育背景'}
                          </span>
                        </div>
                        <div className="flex items-baseline justify-between font-semibold text-[#18181B]">
                          <span className="truncate">
                            {showEnglishPaper
                              ? 'Zhejiang University · M.Eng CS (GPA 3.92)'
                              : '浙江大学 · 计算机科学与技术（硕士 · GPA 3.92）'}
                          </span>
                          <span className="font-studio-mono font-normal text-[#71717A] text-[9px] shrink-0">
                            2020–2023
                          </span>
                        </div>
                      </div>

                      <div
                        className={`mb-2.5 rounded-[var(--radius-sm)] px-1.5 py-1 -mx-1.5 transition-colors ${
                          activeMasterBlock === 'work' ? 'bg-[#126CE0]/10' : ''
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <div className="flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 rounded-[1.5px]" style={{ backgroundColor: heroAccent }} />
                            <span className="font-bold text-[10.5px] text-[#111114]">
                              {showEnglishPaper ? 'Experience' : '工作经历'}
                            </span>
                          </div>
                          <span
                            className="text-[8.5px] font-semibold px-1.5 py-0.5 rounded-full"
                            style={{ backgroundColor: `${heroAccent}18`, color: heroAccent }}
                          >
                            {isZh ? branchObj.labelZh : branchObj.labelEn}
                          </span>
                        </div>
                        <div className="flex items-baseline justify-between font-semibold text-[#18181B]">
                          <span className="truncate">
                            {showEnglishPaper
                              ? `Nebula AI · ${branchObj.roleEn}`
                              : `星云科技 · ${branchObj.roleZh}`}
                          </span>
                          <span className="font-studio-mono font-normal text-[#71717A] text-[9px] shrink-0">
                            {showEnglishPaper ? '2024–Now' : '2024–至今'}
                          </span>
                        </div>
                        <ul className="list-disc pl-4 mt-1 space-y-1 text-[#3F3F46]">
                          {(showEnglishPaper ? branchObj.bulletsEn : branchObj.bulletsZh).map(line => (
                            <li key={line}>{line}</li>
                          ))}
                        </ul>
                      </div>

                      <div
                        className={`mb-2.5 rounded-[var(--radius-sm)] px-1.5 py-1 -mx-1.5 transition-colors ${
                          activeMasterBlock === 'proj' ? 'bg-[#126CE0]/10' : ''
                        }`}
                      >
                        <div className="flex items-center gap-1.5 mb-1">
                          <span className="w-1.5 h-1.5 rounded-[1.5px]" style={{ backgroundColor: heroAccent }} />
                          <span className="font-bold text-[10.5px] text-[#111114]">
                            {showEnglishPaper ? 'Projects' : '项目经历'}
                          </span>
                        </div>
                        <div className="flex items-baseline justify-between font-semibold text-[#18181B]">
                          <span className="truncate">
                            {showEnglishPaper
                              ? 'NoteCV · Multi-Column Layout Engine'
                              : '轻记简历 · 多栏实时排版引擎'}
                          </span>
                          <span className="font-studio-mono font-normal text-[#71717A] text-[9px] shrink-0">
                            {showEnglishPaper ? '2025–Now' : '2025–至今'}
                          </span>
                        </div>
                        <ul className="list-disc pl-4 mt-1 space-y-0.5 text-[#3F3F46]">
                          <li>
                            {showEnglishPaper
                              ? 'Built 200 calibrated templates with clean PDF & editable Word export.'
                              : '支持 200 套版式一键切换与高清 PDF / 可编辑 Word 导出。'}
                          </li>
                        </ul>
                      </div>

                      <div>
                        <div className="flex items-center gap-1.5 mb-1">
                          <span className="w-1.5 h-1.5 rounded-[1.5px]" style={{ backgroundColor: heroAccent }} />
                          <span className="font-bold text-[10.5px] text-[#111114]">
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
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                <div className="lg:col-span-5 rounded-[var(--radius-xl)] bg-[var(--surface-card)] border border-[var(--border-default)] p-4 flex flex-col justify-between gap-4">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-[12.5px] font-semibold text-[var(--ink-primary)]">
                        {t('landing.demo.layoutLabel')}
                      </span>
                      <div className="inline-flex rounded-[var(--radius-md)] border border-[var(--border-default)] p-0.5 bg-[var(--surface-subtle)]">
                        {(['2col', '3col'] as const).map(c => (
                          <button
                            key={c}
                            type="button"
                            onClick={() => setDemoCols(c)}
                            className={`h-6 px-2.5 rounded-[var(--radius-sm)] text-[11px] font-medium cursor-pointer transition-colors ${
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
                          className="flex items-center justify-between px-3 py-2.5 rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-subtle)]/50"
                        >
                          <span className="text-[12.5px] text-[var(--ink-primary)] font-medium">{label}</span>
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

                  <Button variant="primary" size="md" iconRight="arrow-right" className="w-full" onClick={onEnter}>
                    {t('landing.demo.enter')}
                  </Button>
                </div>

                <div className="lg:col-span-7 flex items-center justify-center">
                  <div className="w-full max-w-[420px] aspect-[210/297] bg-[#FFFFFF] text-[#18181B] border border-[var(--border-floating)] rounded-[var(--radius-sm)] p-5 sm:p-6 overflow-hidden text-[10px] leading-[1.62]">
                    <div className="pb-2.5 mb-3 border-b" style={{ borderColor: `${heroAccent}44` }}>
                      <div className="text-[17px] font-bold text-[#111114]">{isZh ? '林见微' : 'Mia Lin'}</div>
                      <div className="text-[9.5px] text-[#52525B] mt-0.5">
                        {isZh ? '产品与研发 · mia@example.com' : 'Product & Engineering · mia@example.com'}
                      </div>
                    </div>

                    {entries.intern1 && (
                      <div className="mb-3">
                        <div className="flex items-center gap-1.5 mb-1">
                          <span className="w-1.5 h-1.5 rounded-[1.5px]" style={{ backgroundColor: heroAccent }} />
                          <span className="font-bold text-[10.5px] text-[#111114]">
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
                          <span className="text-right font-studio-mono font-normal text-[#71717A] text-[9px]">
                            2025.06–09
                          </span>
                        </div>
                        <p className="mt-1 text-[#3F3F46]">
                          {isZh
                            ? '优化检索重排链路，核心指标提升 6.4%，延迟下降 32%。'
                            : 'Optimized ranking pipeline, improving CTR by 6.4% and cutting latency by 32%.'}
                        </p>
                      </div>
                    )}

                    {entries.intern2 && (
                      <div className="mb-3">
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
                          <span className="text-right font-studio-mono font-normal text-[#71717A] text-[9px]">
                            2024.07–09
                          </span>
                        </div>
                        <p className="mt-1 text-[#3F3F46]">
                          {isZh
                            ? '改造时序写入缓冲，单节点吞吐提升 2.1 倍。'
                            : 'Reworked ingestion buffer, doubling single-node throughput.'}
                        </p>
                      </div>
                    )}

                    {entries.research && (
                      <div>
                        <div className="flex items-center gap-1.5 mb-1">
                          <span className="w-1.5 h-1.5 rounded-[1.5px]" style={{ backgroundColor: heroAccent }} />
                          <span className="font-bold text-[10.5px] text-[#111114]">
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
          </div>
        </section>

        {/* 3. 三块精简价值卡（每张仅标题 + 一句短话，无文字墙） */}
        <section className="max-w-[1120px] mx-auto px-4 sm:px-6 pb-20">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {(
              [
                { icon: 'layers' as const, title: t('landing.persona1.title'), desc: t('landing.persona1.desc') },
                { icon: 'layout-grid' as const, title: t('landing.persona2.title'), desc: t('landing.persona2.desc') },
                { icon: 'sparkles' as const, title: t('landing.persona3.title'), desc: t('landing.persona3.desc') },
              ] as const
            ).map(item => (
              <div
                key={item.title}
                className="rounded-[var(--radius-xl)] border border-[var(--border-default)] bg-[var(--surface-card)] p-6 space-y-2.5"
              >
                <div className="w-9 h-9 rounded-[var(--radius-lg)] bg-[var(--accent-soft)] text-[var(--accent-fg)] flex items-center justify-center">
                  <Icon name={item.icon} size={17} />
                </div>
                <h2 className="text-[16px] font-semibold text-[var(--ink-primary)]">{item.title}</h2>
                <p className="text-[13.5px] leading-relaxed text-[var(--ink-secondary)]">{item.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 4. 精选模板画廊（按当前语种自动精选 8 套，极简视觉呈现） */}
        <section className="max-w-[1120px] mx-auto px-4 sm:px-6 pb-20">
          <div className="flex items-end justify-between gap-4 mb-6">
            <div>
              <h2 className="text-[22px] sm:text-[26px] font-bold text-[var(--ink-primary)]">
                {t('landing.featured.title')}
              </h2>
              <p className="text-[13.5px] text-[var(--ink-secondary)] mt-1">{t('landing.featured.subtitle')}</p>
            </div>
            <Button variant="secondary" size="sm" iconRight="arrow-right" onClick={onEnter}>
              {t('landing.featured.all', { total: TOTAL_TEMPLATES })}
            </Button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {featuredIds.map((id, idx) => {
              const meta = CATALOG_MAP[id]
              if (!meta) return null
              const displayName = !isZh && meta.nameEn ? meta.nameEn : meta.name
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
                    className="p-3.5 aspect-[210/270] overflow-hidden flex items-start justify-center"
                    style={{ background: STAGE_VARS[idx % STAGE_VARS.length] }}
                  >
                    <div className="w-full h-full border border-[var(--border-default)] bg-white overflow-hidden">
                      <ResumeThumb src={coverImgSrc(id, meta.slug)} alt={displayName} />
                    </div>
                  </div>
                  <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                    <span className="text-[12.5px] font-medium text-[var(--ink-primary)] truncate">
                      {displayName}
                    </span>
                    <span className="text-[11.5px] font-medium text-[var(--accent-fg)] shrink-0 opacity-80 group-hover:opacity-100">
                      {t('landing.featured.use')} →
                    </span>
                  </div>
                </button>
              )
            })}
          </div>
        </section>

        {/* 5. 安静的一行 AI 助手协作条 */}
        <section className="max-w-[1120px] mx-auto px-4 sm:px-6 pb-16">
          <div className="rounded-[var(--radius-xl)] border border-[var(--border-default)] bg-[var(--surface-sky)] px-5 py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-[13px] text-[var(--ink-secondary)]">
              <Icon name="code" size={16} className="text-[var(--accent-fg)] shrink-0" />
              <span>{t('landing.devbar.text')}</span>
            </div>
            <Button
              variant="secondary"
              size="sm"
              iconRight="arrow-right"
              className="shrink-0"
              onClick={onGoAccountAgent ?? onGoAccount}
            >
              {t('landing.devbar.cta')}
            </Button>
          </div>
        </section>
      </main>

      {/* 极简干练页脚 */}
      <footer className="border-t border-[var(--border-default)] bg-[var(--surface-card)] py-8 px-4 sm:px-6 text-[12px] text-[var(--ink-muted)]">
        <div className="max-w-[1120px] mx-auto flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <a href={homePath} className="inline-flex items-center gap-2 font-bold text-[14px] text-[var(--ink-primary)]">
              <BrandMark size={18} />
              <span>{brandLabel}</span>
              <span className="font-studio-mono text-[11px] font-normal text-[var(--ink-muted)]">
                {brandHostOf(typeof location !== 'undefined' ? location.origin : '')}
              </span>
            </a>

            <div className="flex items-center gap-4 flex-wrap">
              <a href="/templates" className="hover:text-[var(--ink-primary)]">
                {t('nav.templates')}
              </a>
              <a href="/master" className="hover:text-[var(--ink-primary)]">
                {t('nav.master')}
              </a>
              <a href={isZh ? '/jianli' : '/en/ats-resume-templates'} className="hover:text-[var(--ink-primary)]">
                {isZh ? t('landing.footer.byRole') : 'ATS Templates'}
              </a>
              <a href="/docs" className="hover:text-[var(--ink-primary)]">
                {t('nav.docsShort')}
              </a>
              <a href={isZh ? '/privacy' : '/en/privacy'} className="hover:text-[var(--ink-primary)]">
                {isZh ? '隐私政策' : 'Privacy'}
              </a>
              <a href={isZh ? '/terms' : '/en/terms'} className="hover:text-[var(--ink-primary)]">
                {isZh ? '服务条款' : 'Terms'}
              </a>
            </div>
          </div>

          <div className="pt-4 border-t border-[var(--border-default)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-[11.5px]">
            <span>
              © {new Date().getFullYear()} {brandLabel}
            </span>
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
