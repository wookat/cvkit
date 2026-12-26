// 产品官网落地页（/）：大众化全行业定位 · 扁平零阴影 Figma Studio UI3 视觉 · 互动「左填表→右成稿」演示 · 3 类人群价值卡片 · 8 套跨行业精选模板 · 底部极简开发者入口
import { useState } from 'react'
import { BRAND, brandHostOf } from '../../../../shared/brand'
import QuickImportButton from '../../components/QuickImportButton'
import ResumeThumb from '../../components/ResumeThumb'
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

const SEO_LINKS = [
  ['qianduan', '前端工程师简历'],
  ['java-houduan', 'Java 后端简历'],
  ['shuju-fenxi', '数据分析师简历'],
  ['xinmeiti-yunying', '新媒体运营简历'],
  ['hushi', '护士简历模板'],
] as const

export default function Landing({
  isAuthed = false,
  authLoading = false,
  userName = '',
  hasDrafts = false,
  onEnter,
  onGoResumes,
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
  onGoResumes: () => void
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
  const [heroAccent, setHeroAccent] = useState('#126CE0')
  const [demoCols, setDemoCols] = useState<'2col' | '3col'>('3col')
  const [entries, setEntries] = useState({ intern1: true, intern2: true, research: true })

  return (
    <div className="min-h-screen flex flex-col bg-[var(--surface-card)] text-[var(--ink-primary)]">
      {/* 60px 纯白极简官网顶栏 */}
      <header className="sticky top-0 z-[var(--z-header)] h-[60px] border-b border-[var(--border-default)] bg-[var(--surface-card)]">
        <div className="max-w-[1200px] mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-6">
            <a
              href="/"
              className="flex items-center gap-2 font-semibold text-[15px] tracking-normal text-[var(--ink-primary)] shrink-0"
            >
              <BrandMark size={20} />
              <span>cvkit</span>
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
                onClick={onGoResumes}
                className="h-8 px-3.5 rounded-full text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)] cursor-pointer transition-colors"
              >
                {t('nav.resumes')}
              </button>
              <button
                type="button"
                onClick={onGoDocs}
                className="h-8 px-3.5 rounded-full text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)] cursor-pointer transition-colors"
              >
                {t('nav.docs')}
              </button>
              <a
                href="/gallery"
                className="inline-flex items-center gap-1 h-8 px-3.5 rounded-full text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)] transition-colors"
              >
                <span>{t('landing.nav.gallery')}</span>
                <Icon name="external-link" size={12} />
              </a>
            </nav>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <div className="md:hidden">
              <DropdownMenu
                align="right"
                widthClass="min-w-[168px]"
                trigger={({ open, toggle }) => (
                  <IconButton
                    icon="menu"
                    label={locale === 'en' ? 'Navigation menu' : '打开导航菜单'}
                    size="sm"
                    aria-expanded={open}
                    onClick={toggle}
                  />
                )}
                items={[
                  { id: 'nav-tpl', label: t('nav.templates'), icon: 'layout-grid', onSelect: onEnter },
                  { id: 'nav-res', label: t('nav.resumes'), icon: 'file-text', onSelect: onGoResumes },
                  ...(onGoDocs
                    ? [{ id: 'nav-docs', label: t('nav.docs'), icon: 'book-open' as const, onSelect: onGoDocs }]
                    : []),
                  {
                    id: 'nav-gallery',
                    label: t('landing.nav.gallery'),
                    icon: 'external-link',
                    onSelect: () => {
                      window.location.href = '/gallery'
                    },
                  },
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
        {/* 1. 清晰直白的主视觉 Hero */}
        <section className="max-w-[820px] mx-auto text-center pt-12 sm:pt-16 pb-10 px-5">
          <div className="mb-5 flex justify-center">
            <Badge
              tone="accent"
              size="md"
              className="max-w-full flex-wrap justify-center whitespace-normal text-center leading-snug py-1"
            >
              <Icon name="sparkles" size={12} />
              <span>{t('landing.hero.badge', { total: TOTAL_TEMPLATES })}</span>
            </Badge>
          </div>

          <h1
            className={`text-[28px] sm:text-[38px] font-bold leading-[1.2] text-[var(--ink-primary)] ${
              locale === 'en' ? 'tracking-[-0.03em]' : 'tracking-normal'
            }`}
          >
            {t('landing.hero.h1')}
          </h1>

          <p className="mt-4 text-[14px] sm:text-[16px] text-[var(--ink-secondary)] max-w-[640px] mx-auto leading-[1.7]">
            {t('landing.hero.subtitle')}
          </p>

          <div className="mt-7 grid grid-cols-1 sm:flex sm:items-center sm:justify-center gap-2.5 max-w-[520px] sm:max-w-none mx-auto">
            <Button variant="primary" size="lg" iconRight="arrow-right" className="w-full sm:w-auto" onClick={onEnter}>
              {t('landing.hero.ctaStart')}
            </Button>
            {onStartWithAi && (
              <Button variant="accent" size="lg" icon="sparkles" className="w-full sm:w-auto" onClick={onStartWithAi}>
                {locale === 'en' ? 'Build with AI Agent' : 'AI Agent 对话做简历'}
              </Button>
            )}
            {onOpenResume && (
              <QuickImportButton
                variant="secondary"
                size="lg"
                className="w-full sm:w-auto"
                onImported={onOpenResume}
              />
            )}
          </div>
          {(isAuthed || hasDrafts) && (
            <div className="mt-3 flex justify-center">
              <Button variant="ghost" size="sm" icon="file-text" onClick={onGoResumes}>
                {t('landing.hero.ctaResumes')}
              </Button>
            </div>
          )}
        </section>

        {/* 2. 核心互动展示：左边填表加减段/切列数/换色 → 右边实时成稿 A4 */}
        <section className="max-w-[1200px] mx-auto px-4 sm:px-6 pb-14">
          <div className="rounded-[var(--radius-xl)] border border-[var(--border-default)] canvas-stage p-4 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-3 flex-wrap pb-3 border-b border-[var(--border-default)]/70">
              <div className="flex items-center gap-2 text-[12px] text-[var(--ink-secondary)]">
                <span className="font-semibold text-[var(--ink-primary)] hidden lg:inline">{t('landing.demo.title')}</span>
                <span className="font-semibold text-[var(--ink-primary)] lg:hidden">
                  {locale === 'en' ? 'Interactive Form & Live A4 Preview' : '交互式填表 · 实时成稿体验'}
                </span>
                <span className="hidden sm:inline text-[var(--ink-muted)]">· {t('landing.demo.hint')}</span>
              </div>
              <Badge tone="success">{t('landing.demo.fitBadge')}</Badge>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              {/* 左：交互式迷你填表卡片 */}
              <div className="lg:col-span-5 rounded-[var(--radius-xl)] bg-[var(--surface-card)] border border-[var(--border-default)] p-4 flex flex-col justify-between gap-4">
                <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-[12px] font-semibold text-[var(--ink-primary)]">{t('landing.demo.cardLabel')}</span>
                  <span className="text-[11px] text-[var(--ink-muted)]">
                    {locale === 'en' ? 'Zero syntax' : '所填即所得'}
                  </span>
                </div>

                {/* 列数切换：2列 vs 3列 */}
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

                {/* 多段经历开关 */}
                <div className="space-y-1.5">
                  <div className="text-[11px] font-medium text-[var(--ink-muted)]">{t('landing.demo.entriesLabel')}</div>
                  <div className="space-y-1.5 text-xs">
                    <div className="px-3 py-2 rounded-[var(--radius-md)] bg-[var(--surface-subtle)] flex items-center justify-between gap-2">
                      <span className="font-medium truncate">
                        {locale === 'en' ? 'Entry 1 · Internship Experience' : '经历 1 · 核心实习经历'}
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
                        {locale === 'en' ? 'Entry 2 · Campus / Second Role' : '经历 2 · 第二段实践经历'}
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
                        {locale === 'en' ? 'Module · Research & Projects' : '模块 · 项目与科研成果'}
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

                {/* 配色切换 */}
                <div className="space-y-1.5">
                  <div className="text-[11px] font-medium text-[var(--ink-muted)]">{t('landing.demo.colorLabel')}</div>
                  <SwatchPicker value={heroAccent} options={HERO_SWATCHES} onChange={setHeroAccent} />
                </div>
                </div>

                <Button variant="primary" size="md" iconRight="arrow-right" className="w-full" onClick={onEnter}>
                  {t('landing.demo.enter')}
                </Button>
              </div>

              {/* 右：实时同步的 210:297 A4 零阴影成稿画板 */}
              <div className="lg:col-span-7 flex flex-col items-center justify-center">
                <div className="w-full max-w-[400px]">
                  <div className="flex items-center justify-between mb-1.5 text-[11px]">
                    <span className="font-medium" style={{ color: heroAccent }}>
                      {locale === 'en' ? 'Live A4 Resume Preview' : '实时简历预览 · A4 一页版'}
                    </span>
                    <span className="font-studio-mono text-[var(--ink-muted)]">210 × 297 mm</span>
                  </div>
                  <div
                    className="aspect-[210/297] w-full bg-[var(--paper-bg,#FFFFFF)] text-[#18181B] border-[1.5px] p-5 sm:p-6 overflow-hidden text-[10px] leading-[1.58] transition-colors"
                    style={{ borderColor: heroAccent }}
                  >
                    <div className="pb-2.5 mb-3 border-b" style={{ borderColor: `${heroAccent}44` }}>
                      <div className="text-[17px] font-bold tracking-tight text-[#111114]">
                        {locale === 'en' ? 'Lin Zhiyuan' : '林知远'}
                      </div>
                      <div className="text-[9.5px] text-[#52525B] mt-0.5">
                        {locale === 'en'
                          ? 'Product & Operations · Shanghai · 138-0013-8000 · zhiyuan@example.com'
                          : '上海 · 138-0013-8000 · zhiyuan.lin@example.com · 本科应届'}
                      </div>
                    </div>

                    {/* 教育经历 */}
                    <div className="mb-2.5">
                      <div className="flex items-center gap-1.5 mb-1">
                        <span className="w-1.5 h-1.5 rounded-[1.5px]" style={{ backgroundColor: heroAccent }} />
                        <span className="font-bold text-[10.5px] text-[#111114]">
                          {locale === 'en' ? 'Education' : '教育经历'}
                        </span>
                      </div>
                      {demoCols === '3col' ? (
                        <div className="grid grid-cols-3 items-baseline text-[#18181B]">
                          <span className="font-semibold text-left truncate">
                            {locale === 'en' ? 'Zhejiang Univ.' : '浙江大学'}
                          </span>
                          <span className="text-center text-[#3F3F46] truncate">
                            {locale === 'en' ? 'B.Eng · GPA 3.85' : '工业工程 · 本科'}
                          </span>
                          <span className="text-right font-studio-mono text-[#71717A] text-[9px]">2022–2026</span>
                        </div>
                      ) : (
                        <div className="flex items-baseline justify-between text-[#18181B]">
                          <span className="font-semibold truncate">
                            {locale === 'en' ? 'Zhejiang Univ. · B.Eng (GPA 3.85)' : '浙江大学 · 工业工程（本科）'}
                          </span>
                          <span className="font-studio-mono text-[#71717A] text-[9px] shrink-0">2022–2026</span>
                        </div>
                      )}
                    </div>

                    {/* 实习/工作经历 */}
                    {(entries.intern1 || entries.intern2) && (
                      <div className="mb-2.5">
                        <div className="flex items-center gap-1.5 mb-1">
                          <span className="w-1.5 h-1.5 rounded-[1.5px]" style={{ backgroundColor: heroAccent }} />
                          <span className="font-bold text-[10.5px] text-[#111114]">
                            {locale === 'en' ? 'Experience' : '实习与实践经历'}
                          </span>
                        </div>

                        {entries.intern1 && (
                          <div className="mb-2">
                            {demoCols === '3col' ? (
                              <div className="grid grid-cols-3 items-baseline font-semibold text-[#18181B]">
                                <span className="text-left truncate">
                                  {locale === 'en' ? 'Xingchen Tech' : '星辰智造科技'}
                                </span>
                                <span className="text-center font-normal text-[#3F3F46] truncate">
                                  {locale === 'en' ? 'Product Intern' : '产品与运营实习生'}
                                </span>
                                <span className="text-right font-studio-mono font-normal text-[#71717A] text-[9px]">
                                  2025.06–09
                                </span>
                              </div>
                            ) : (
                              <div className="flex items-baseline justify-between font-semibold text-[#18181B]">
                                <span className="truncate">
                                  {locale === 'en' ? 'Xingchen Tech · Product Intern' : '星辰智造科技 · 产品与运营实习生'}
                                </span>
                                <span className="font-studio-mono font-normal text-[#71717A] text-[9px] shrink-0">
                                  2025.06–09
                                </span>
                              </div>
                            )}
                            <ul className="list-disc pl-4 mt-0.5 space-y-0.5 text-[#3F3F46]">
                              <li>
                                {locale === 'en'
                                  ? 'Redesigned onboarding funnel, lifting day-7 retention from 24% to 38%.'
                                  : '梳理新用户首次引导流程，推动 7 日留存率由 24% 提升至 38%。'}
                              </li>
                              <li>
                                {locale === 'en'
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
                                <span className="text-left truncate">
                                  {locale === 'en' ? 'Yunfan Studio' : '云帆咨询'}
                                </span>
                                <span className="text-center font-normal text-[#3F3F46] truncate">
                                  {locale === 'en' ? 'Research Intern' : '行业分析实习生'}
                                </span>
                                <span className="text-right font-studio-mono font-normal text-[#71717A] text-[9px]">
                                  2024.07–09
                                </span>
                              </div>
                            ) : (
                              <div className="flex items-baseline justify-between font-semibold text-[#18181B]">
                                <span className="truncate">
                                  {locale === 'en' ? 'Yunfan Studio · Research Intern' : '云帆咨询 · 行业分析实习生'}
                                </span>
                                <span className="font-studio-mono font-normal text-[#71717A] text-[9px] shrink-0">
                                  2024.07–09
                                </span>
                              </div>
                            )}
                            <ul className="list-disc pl-4 mt-0.5 space-y-0.5 text-[#3F3F46]">
                              <li>
                                {locale === 'en'
                                  ? 'Conducted 25+ user interviews and delivered a 30-page competitive study.'
                                  : '独立访谈 25+ 位一线用户，输出 30 页竞品与增长策略分析报告。'}
                              </li>
                            </ul>
                          </div>
                        )}
                      </div>
                    )}

                    {/* 项目/科研经历 */}
                    {entries.research && (
                      <div className="mb-2.5">
                        <div className="flex items-center gap-1.5 mb-1">
                          <span className="w-1.5 h-1.5 rounded-[1.5px]" style={{ backgroundColor: heroAccent }} />
                          <span className="font-bold text-[10.5px] text-[#111114]">
                            {locale === 'en' ? 'Projects & Research' : '项目与科研成果'}
                          </span>
                        </div>
                        <div className="flex items-baseline justify-between font-semibold text-[#18181B]">
                          <span className="truncate">
                            {locale === 'en' ? 'Smart Supply-Chain Optimization Study' : '制造产线排产优化课题（第一作者）'}
                          </span>
                          <span className="font-studio-mono font-normal text-[#71717A] text-[9px] shrink-0">
                            2024–2025
                          </span>
                        </div>
                        <ul className="list-disc pl-4 mt-0.5 space-y-0.5 text-[#3F3F46]">
                          <li>
                            {locale === 'en'
                              ? 'Reduced simulation bottleneck wait time by 21% and won National First Prize.'
                              : '建立混合调度模型，产线瓶颈等待时间下降 21%，获国家级竞赛一等奖。'}
                          </li>
                        </ul>
                      </div>
                    )}

                    {/* 技能与证书 */}
                    <div>
                      <div className="flex items-center gap-1.5 mb-1">
                        <span className="w-1.5 h-1.5 rounded-[1.5px]" style={{ backgroundColor: heroAccent }} />
                        <span className="font-bold text-[10.5px] text-[#111114]">
                          {locale === 'en' ? 'Skills & Certificates' : '技能与证书'}
                        </span>
                      </div>
                      <div className="text-[#3F3F46]">
                        {locale === 'en'
                          ? 'SQL · Python · Excel Modeling · CET-6 (612) · National Scholarship'
                          : 'Excel 数据建模 · SQL / Python · 大学英语六级（612 分）· 国家奖学金'}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3. 3 类用户群体价值卡片 */}
        <section className="max-w-[1200px] mx-auto px-4 sm:px-6 pb-14 space-y-5">
          <h2 className="text-[18px] sm:text-[22px] font-semibold tracking-normal text-[var(--ink-primary)] text-center">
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

        {/* 4. 跨行业 8 套精选模板 */}
        <section className="max-w-[1200px] mx-auto px-4 sm:px-6 pb-14">
          <div className="flex items-end justify-between gap-4 mb-5 flex-wrap">
            <div>
              <h2 className="text-[18px] sm:text-[22px] font-semibold tracking-normal text-[var(--ink-primary)]">
                {t('landing.featured.title')}
              </h2>
              <p className="text-[12.5px] text-[var(--ink-secondary)] mt-1">{t('landing.featured.subtitle')}</p>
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
                    <ResumeThumb src={coverImgSrc(id, tpl.slug)} alt={tpl.name} />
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

        {/* 底部极简 1 行开发者入口条（不喧宾夺主，直达账号中心 AI 助手接入） */}
        <section className="max-w-[1200px] mx-auto px-4 sm:px-6 pb-12">
          <div className="rounded-[var(--radius-xl)] border border-[var(--border-default)] bg-[var(--surface-sky)] px-5 py-3.5 flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2 text-xs text-[var(--ink-secondary)] min-w-0">
              <Icon name="code" size={14} className="text-[var(--accent-fg)] shrink-0" />
              <span>{t('landing.devbar.text')}</span>
            </div>
            <Button
              variant="accent"
              size="sm"
              iconRight="arrow-right"
              onClick={onGoAccountAgent ?? onGoAccount}
            >
              {t('landing.devbar.cta')}
            </Button>
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--border-default)] bg-[var(--surface-card)] py-6 px-4 text-[12px] text-[var(--ink-muted)]">
        <div className="max-w-[1200px] mx-auto space-y-3">
          <nav aria-label="按职业找简历" className="flex flex-wrap justify-center gap-x-4 gap-y-1.5">
            <a href="/docs" className="hover:text-[var(--ink-primary)] hover:underline">
              {t('nav.docs')}
            </a>
            <a href="/jianli" className="hover:text-[var(--ink-primary)] hover:underline">
              {t('landing.footer.byRole')}
            </a>
            {SEO_LINKS.map(([slug, label]) => (
              <a key={slug} href={`/jianli/${slug}`} className="hover:text-[var(--ink-primary)] hover:underline">
                {label}
              </a>
            ))}
            <a href="/jianli/hushi/zenmexie" className="hover:text-[var(--ink-primary)] hover:underline">
              护士简历怎么写
            </a>
            <a href="/jianli/qianduan/fanwen" className="hover:text-[var(--ink-primary)] hover:underline">
              前端简历范文
            </a>
          </nav>
          <div className="text-center font-studio-mono text-[11px]">
            {BRAND.name} · {brandHostOf(typeof location !== 'undefined' ? location.origin : '')}
          </div>
        </div>
      </footer>
    </div>
  )
}
