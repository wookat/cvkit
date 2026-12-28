// NoteCV / 轻记简历 官网落地页（英语国际优先 /，多语种各自独立纯净呈现）
// 视觉原则：纯白底面 + 晴空蓝 + 零投影；聚焦真实求职痛点（免费导出 · 大简历母库 · 旧稿导入与一页排版）
import { useState } from 'react'
import { brandDisplayName, brandHostOf } from '../../../../shared/brand'
import { localeFromGeoCountry, readEdgeGeoCountry } from '../../../../shared/localeRegion'
import LanguageSwitcher from '../../components/LanguageSwitcher'
import QuickImportButton from '../../components/QuickImportButton'
import ResumeThumb from '../../components/ResumeThumb'
import { trackFunnelEvent } from '../../core/analytics'
import {
  LOCALE_MANUAL_KEY,
  LOCALE_META_MAP,
  normalizeLocale,
  SUPPORTED_LOCALES,
  useI18n,
  type Locale,
} from '../../core/i18n'
import { navigate } from '../../core/router'
import { useTheme } from '../../core/theme'
import { Accordion, Badge, BrandMark, Button, DropdownMenu, Icon, IconButton, SwatchPicker, Switch, type IconName } from '../../design-system'
import { CATALOG_MAP, coverImgSrc } from '../resume/composer'
import { LANDING_COPY, type GalleryCatKey, type HeroDemoBranch } from './landingCopy'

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

// 100% 纯英语模板分类池（融合侧边栏、通栏分栏、瑞士左栏、杂志分栏、时间轴、卡片网格与经典单栏）
const EN_CATEGORY_TEMPLATES: Readonly<Record<GalleryCatKey, ReadonlyArray<string>>> = {
  featured: [
    'fg_250_en_qiufeng_creative_pm',
    'fg_251_en_halftone_marketing',
    'fg_252_en_authority_framed_fin',
    'fg_253_en_industrial_nameplate',
    'fg_254_en_dark_right_elegant',
    'fg_256_en_date_left_flow',
    'fg_257_en_double_rule_exec',
    'fg_213_en_sidebar_dark_swe',
  ],
  tech: [
    'fg_254_en_dark_right_elegant',
    'fg_256_en_date_left_flow',
    'fg_213_en_sidebar_dark_swe',
    'fg_217_en_banner_split_eng',
    'fg_221_en_bento_startup',
    'fg_02_silicon_mono',
    'fg_09_staff_architect',
    'fg_53_en_ml_infra_swe',
  ],
  business: [
    'fg_252_en_authority_framed_fin',
    'fg_257_en_double_rule_exec',
    'fg_253_en_industrial_nameplate',
    'fg_216_en_banner_split_exec',
    'fg_220_en_timeline_consulting',
    'fg_01_ivy_classic',
    'fg_04_mbb_consulting',
    'fg_95_en_pe_vc_associate',
  ],
  campus: [
    'fg_250_en_qiufeng_creative_pm',
    'fg_251_en_halftone_marketing',
    'fg_255_en_diagonal_coral_pm',
    'fg_214_en_sidebar_tint_pm',
    'fg_218_en_swiss_marginalia_uk',
    'fg_219_en_editorial_creative',
    'fg_215_en_sidebar_right_data',
    'fg_222_en_sidebar_dark_uk_ux',
  ],
  academic: [
    'fg_11_latex_academic',
    'fg_12_ai_researcher',
    'fg_13_phd_fellowship',
    'fg_14_clinical_medical',
    'fg_15_faculty_tenure',
    'fg_178_en_master_cs_us',
    'fg_179_en_master_fin_uk',
    'fg_180_en_master_ds_eu',
  ],
  extra: [
    'fg_252_en_authority_framed_fin',
    'fg_257_en_double_rule_exec',
    'fg_216_en_banner_split_exec',
    'fg_08_boardroom_vp',
    'fg_09_staff_architect',
    'fg_145_en_exec_vp_prod_2p',
    'fg_149_en_freelance_cto_2p',
    'fg_81_en_global_supply_chain',
  ],
}

// 100% 纯中文模板分类池（首屏直呈深色顶栏双栏秋风款、半页暖沙、建筑外框、黑框铭牌、深海蓝右栏、左日期灰带、斜切角标与双细线）
const ZH_CATEGORY_TEMPLATES: Readonly<Record<GalleryCatKey, ReadonlyArray<string>>> = {
  featured: [
    'fg_241_cn_qiufeng_dark_swe',
    'fg_243_cn_halftone_brand',
    'fg_248_cn_date_left_campus',
    'fg_246_cn_dark_right_architect',
    'fg_244_cn_authority_frame_exec',
    'fg_245_cn_industrial_nameplate',
    'fg_247_cn_diagonal_modern_ux',
    'fg_249_cn_double_rule_finance',
  ],
  campus: [
    'fg_248_cn_date_left_campus',
    'fg_211_cn_bento_card_campus',
    'fg_212_cn_bento_card_pm',
    'fg_25_cn_campus_pro',
    'fg_48_cn_frontend_campus',
    'fg_51_cn_java_campus',
    'fg_87_cn_campus_backend_intern',
    'fg_88_cn_campus_algo_intern',
  ],
  tech: [
    'fg_241_cn_qiufeng_dark_swe',
    'fg_246_cn_dark_right_architect',
    'fg_201_cn_sidebar_dark_tech',
    'fg_207_cn_banner_split_exec',
    'fg_248_cn_date_left_campus',
    'fg_210_cn_timeline_rail_swe',
    'fg_26_cn_tech_senior',
    'fg_27_cn_architect',
  ],
  business: [
    'fg_242_cn_qiufeng_emerald_pm',
    'fg_243_cn_halftone_brand',
    'fg_244_cn_authority_frame_exec',
    'fg_245_cn_industrial_nameplate',
    'fg_249_cn_double_rule_finance',
    'fg_247_cn_diagonal_modern_ux',
    'fg_203_cn_sidebar_tint_pm',
    'fg_205_cn_sidebar_right_consult',
  ],
  academic: [
    'fg_40_cn_grad_reexam',
    'fg_157_cn_baoyan_cs_ai',
    'fg_161_cn_phd_cs_2p',
    'fg_164_cn_academic_faculty_3p',
    'fg_249_cn_double_rule_finance',
    'fg_92_cn_campus_ic_grad',
    'fg_93_cn_campus_mech_grad',
    'fg_211_cn_bento_card_campus',
  ],
  extra: [
    'fg_250_en_qiufeng_creative_pm',
    'fg_251_en_halftone_marketing',
    'fg_252_en_authority_framed_fin',
    'fg_254_en_dark_right_elegant',
    'fg_256_en_date_left_flow',
    'fg_257_en_double_rule_exec',
    'fg_213_en_sidebar_dark_swe',
    'fg_01_ivy_classic',
  ],
}

const LOCALE_FEATURED_TEMPLATES: Readonly<Partial<Record<Locale, ReadonlyArray<string>>>> = {
  ja: [
    'fg_223_ja_rirekisho_jis_grad',
    'fg_262_ja_date_left_modern',
    'fg_263_ja_double_rule_exec',
    'fg_226_ja_sidebar_modern_ux',
    'fg_227_ja_banner_split_gaishi',
    'fg_181_ja_shokumu_swe',
    'fg_224_ja_rirekisho_jis_mid',
    'fg_228_ja_timeline_consultant',
  ],
  ko: [
    'fg_264_ko_industrial_nameplate',
    'fg_265_ko_authority_framed_swe',
    'fg_229_ko_profile_table_swe',
    'fg_232_ko_sidebar_right_design',
    'fg_230_ko_profile_table_corp',
    'fg_231_ko_profile_table_grad',
    'fg_189_ko_backend_swe',
    'fg_193_ko_brand_marketing',
  ],
  de: [
    'fg_258_de_diagonal_lebenslauf',
    'fg_259_de_date_left_modern',
    'fg_233_de_lebenslauf_it',
    'fg_236_de_swiss_grid_pm',
    'fg_234_de_lebenslauf_fin',
    'fg_235_de_lebenslauf_eng',
    'fg_195_de_automotive_eng',
    'fg_197_de_master_study',
  ],
  fr: [
    'fg_260_fr_halftone_creative',
    'fg_261_fr_dark_right_conseil',
    'fg_237_fr_cv_moderne_tech',
    'fg_238_fr_cv_moderne_mkt',
    'fg_240_fr_editorial_design',
    'fg_239_fr_cv_moderne_fin',
    'fg_198_fr_luxury_brand',
    'fg_199_fr_finance_audit',
  ],
}

const SCENARIO_ICONS: Readonly<Record<string, IconName>> = {
  campus: 'sparkles',
  social: 'briefcase',
  tech: 'code',
  kaoyan: 'book-open',
  finance: 'briefcase',
  product: 'sparkles',
  phd: 'book-open',
  exec: 'briefcase',
  global: 'globe',
  master: 'layers',
  progress: 'check',
}

function getGalleryIds(locale: Locale, cat: GalleryCatKey): string[] {
  if (locale === 'zh' || locale === 'zh-TW') {
    return ZH_CATEGORY_TEMPLATES[cat].filter(id => Boolean(CATALOG_MAP[id]))
  }
  if (cat === 'featured' && LOCALE_FEATURED_TEMPLATES[locale]) {
    return (LOCALE_FEATURED_TEMPLATES[locale] ?? EN_CATEGORY_TEMPLATES.featured).filter(id => Boolean(CATALOG_MAP[id]))
  }
  return EN_CATEGORY_TEMPLATES[cat].filter(id => Boolean(CATALOG_MAP[id]))
}

const SWITCH_BANNER_DISMISS_KEY = 'notecv:locale-hint-dismissed'

export default function Landing({
  isAuthed = false,
  userName = '',
  hasDrafts = false,
  onEnter,
  onGoMaster,
  onGoResumes,
  onGoCommunity,
  onGoAccount,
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
  const { locale, isZh, setLocale, t } = useI18n()
  const copy = LANDING_COPY[locale] ?? LANDING_COPY.en
  const demo = copy.heroDemo
  const brandLabel = brandDisplayName(locale)
  const homePath = LOCALE_META_MAP[locale].landingPath

  // 若访客直接打开显式 `/en` 链接且未手动锁定英文，给出克制的一键母语切换提示条
  const [bannerDismissed, setBannerDismissed] = useState<boolean>(() => {
    try {
      return typeof sessionStorage !== 'undefined' && sessionStorage.getItem(SWITCH_BANNER_DISMISS_KEY) === '1'
    } catch {
      return false
    }
  })
  const manualLocaleLocked = (() => {
    try {
      return typeof localStorage !== 'undefined' && localStorage.getItem(LOCALE_MANUAL_KEY) === '1'
    } catch {
      return false
    }
  })()
  const navLocale = typeof navigator !== 'undefined' ? normalizeLocale(navigator.language) : null
  const geoLocale = localeFromGeoCountry(readEdgeGeoCountry())
  const preferredNonEnLocale: Locale | null =
    navLocale && navLocale !== 'en' ? navLocale : geoLocale && geoLocale !== 'en' ? geoLocale : null
  const suggestedLocale: Locale | null =
    !bannerDismissed && !manualLocaleLocked && locale === 'en' && preferredNonEnLocale
      ? preferredNonEnLocale
      : null
  const suggestedCopy = suggestedLocale ? LANDING_COPY[suggestedLocale] : null

  const [demoTab, setDemoTab] = useState<'master' | 'form'>('master')
  const [heroAccent, setHeroAccent] = useState('#126CE0')
  const [activeBranchKey, setActiveBranchKey] = useState<HeroDemoBranch['key']>('origin')
  const [activeMasterBlock, setActiveMasterBlock] = useState<'work' | 'edu' | 'proj'>('work')
  const [demoCols, setDemoCols] = useState<'2col' | '3col'>('3col')
  const [entries, setEntries] = useState({ intern1: true, intern2: true, research: true })

  // 模板墙分类切换 + 展台 #3 互动状态（一页排版紧凑度 + 导出格式）
  const [galleryCat, setGalleryCat] = useState<GalleryCatKey>('featured')
  const [activeDerivedIdx, setActiveDerivedIdx] = useState(0)
  const [fitMode, setFitMode] = useState<'balanced' | 'compact'>('compact')
  const [exportPick, setExportPick] = useState<'pdf' | 'docx' | 'png'>('pdf')

  const branchObj = demo.branches.find(b => b.key === activeBranchKey) ?? demo.branches[0]
  const goMaster = onGoMaster ?? onEnter
  const galleryIds = getGalleryIds(locale, galleryCat)

  return (
    <div className="min-h-screen flex flex-col bg-[var(--surface-card)] text-[var(--ink-primary)]">
      {/* 极克制单行母语切换提示（仅在英文根站 `/` 且访客浏览器为非英语时出现，一键切换或关闭） */}
      {suggestedLocale && suggestedCopy && (
        <div className="border-b border-[var(--border-default)] bg-[var(--surface-sky)] text-[12.5px] text-[var(--ink-secondary)]">
          <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-2 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 flex-wrap">
              <span>{suggestedCopy.switchPrompt}</span>
              <button
                type="button"
                onClick={() => setLocale(suggestedLocale)}
                className="font-semibold text-[var(--accent-fg)] hover:underline cursor-pointer"
              >
                {suggestedCopy.switchCta} →
              </button>
            </div>
            <button
              type="button"
              aria-label="Dismiss"
              onClick={() => {
                setBannerDismissed(true)
                try {
                  sessionStorage.setItem(SWITCH_BANNER_DISMISS_KEY, '1')
                } catch {
                  // ignore
                }
              }}
              className="p-1 rounded hover:bg-[var(--surface-subtle)] text-[var(--ink-muted)] hover:text-[var(--ink-primary)] cursor-pointer shrink-0"
            >
              <Icon name="x" size={14} />
            </button>
          </div>
        </div>
      )}

      {/* 全站统一 64px 纯白顶栏（首页不误高亮子页面，自适应 375px–1920px+） */}
      <header className="sticky top-0 z-[var(--z-header)] h-[56px] sm:h-[64px] border-b border-[var(--border-default)] bg-[var(--surface-card)]">
        <div className="max-w-[1360px] 2xl:max-w-[1520px] mx-auto h-full px-3.5 sm:px-6 lg:px-8 flex items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-6 h-full">
            <a
              href={homePath}
              className="flex items-center gap-2.5 font-semibold text-[16.5px] tracking-normal text-[var(--ink-primary)] shrink-0"
            >
              <BrandMark size={24} />
              <span>{brandLabel}</span>
            </a>
            <nav aria-label={t('nav.templates')} className="hidden md:flex items-center gap-1 h-full text-[14px] font-medium">
              <button
                type="button"
                onClick={onEnter}
                className="h-full px-3.5 inline-flex items-center text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer transition-colors"
              >
                {t('nav.templates')}
              </button>
              <button
                type="button"
                onClick={goMaster}
                className="h-full px-3.5 inline-flex items-center text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer transition-colors"
              >
                {t('nav.master')}
              </button>
              <button
                type="button"
                onClick={onGoResumes}
                className="h-full px-3.5 inline-flex items-center text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer transition-colors"
              >
                {t('nav.resumes')}
              </button>
              {onGoCommunity && (
                <button
                  type="button"
                  onClick={onGoCommunity}
                  className="h-full px-3.5 inline-flex items-center text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer transition-colors"
                >
                  {t('nav.communityShort')}
                </button>
              )}
              {onGoDocs && (
                <button
                  type="button"
                  onClick={onGoDocs}
                  className="h-full px-3.5 inline-flex items-center text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer transition-colors"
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
              onClick={toggleDark}
            />
            <div className="md:hidden">
              <DropdownMenu
                align="right"
                widthClass="min-w-[184px]"
                trigger={({ open, toggle }) => (
                  <IconButton
                    icon="menu"
                    label={t('nav.templates')}
                    variant={open ? 'secondary' : 'ghost'}
                    size="sm"
                    aria-expanded={open}
                    aria-haspopup="menu"
                    onClick={toggle}
                  />
                )}
                items={[
                  { id: 'tpls', label: t('nav.templates'), icon: 'layout-grid', onSelect: onEnter },
                  { id: 'master', label: t('nav.master'), icon: 'layers', onSelect: goMaster },
                  { id: 'resumes', label: t('nav.resumes'), icon: 'file-text', onSelect: onGoResumes },
                  ...(onGoCommunity ? [{ id: 'comm', label: t('nav.communityShort'), icon: 'palette' as const, onSelect: onGoCommunity }] : []),
                  ...(onGoDocs ? [{ id: 'docs', label: t('nav.docsShort'), icon: 'book-open' as const, onSelect: onGoDocs }] : []),
                  isAuthed
                    ? { id: 'account', label: userName || t('landing.nav.account'), icon: 'user', dividerBefore: true, onSelect: onGoAccount }
                    : { id: 'login', label: t('nav.login'), icon: 'user', dividerBefore: true, onSelect: onLogin },
                ]}
              />
            </div>
            {isAuthed ? (
              <button
                type="button"
                onClick={onGoAccount}
                className="hidden sm:inline-flex items-center gap-2 h-9 pl-1.5 pr-3 rounded-full border border-[var(--border-default)] bg-[var(--surface-card)] hover:bg-[var(--surface-sky)] text-[13px] font-medium text-[var(--ink-primary)] cursor-pointer transition-colors"
              >
                <span className="w-6 h-6 rounded-full bg-[var(--accent-soft)] text-[var(--accent-fg)] text-[11.5px] font-semibold flex items-center justify-center shrink-0">
                  {(userName || 'U').slice(0, 1).toUpperCase()}
                </span>
                <span className="max-w-[96px] truncate">{userName || t('landing.nav.account')}</span>
              </button>
            ) : (
              <Button variant="ghost" size="sm" className="hidden sm:inline-flex" onClick={onLogin}>
                {t('nav.login')}
              </Button>
            )}
            <Button
              variant="primary"
              size="sm"
              className="px-4"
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

      <main className="flex-1 bg-[var(--surface-card)]">
        {/* 1. 纯白 12 栏 Split Hero：左 5 栏精简 4 拍，右 7 栏无边框 #EFF4FA 实时工作台纸垫 */}
        <section className="max-w-[1320px] 2xl:max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pt-7 pb-10 sm:pt-10 sm:pb-14 lg:pt-12 lg:pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 xl:gap-12 items-center">
            {/* 左 5 栏 */}
            <div className="lg:col-span-5 space-y-4 sm:space-y-5 text-left">
              <h1
                className={`text-[30px] sm:text-[42px] xl:text-[46px] font-bold leading-[1.16] text-[var(--ink-primary)] ${
                  isZh ? 'tracking-normal' : 'tracking-[-0.025em]'
                }`}
              >
                {copy.heroTitleLine1}
                <br />
                <span className="text-[var(--action-primary-bg)]">{copy.heroTitleAccent}</span>
              </h1>

              <p className="text-[15px] sm:text-[15.5px] text-[var(--ink-secondary)] leading-[1.72] max-w-[450px]">
                {copy.heroSub}
              </p>

              {/* 永不孤零零换行的双主按钮行 + 轻量化旧稿导入入口 */}
              <div className="space-y-3 pt-1">
                <div className="flex flex-wrap items-center gap-3">
                  <Button
                    variant="primary"
                    size="lg"
                    iconRight="arrow-right"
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
                    onClick={() => {
                      trackFunnelEvent('master_open', locale)
                      goMaster()
                    }}
                  >
                    {t('nav.master')}
                  </Button>
                </div>

                {onOpenResume && (
                  <div>
                    <QuickImportButton
                      size="sm"
                      variant="ghost"
                      className="px-0 text-[var(--ink-secondary)] hover:text-[var(--accent-fg)] hover:bg-transparent"
                      onImported={onOpenResume}
                    />
                  </div>
                )}
              </div>

              {/* 单行克制信任短句（去掉盒装统计块与多余截断） */}
              <ul className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-5 border-t border-[var(--border-default)] text-[12.5px] text-[var(--ink-muted)]">
                {copy.heroHighlights.slice(0, 3).map(item => (
                  <li key={item} className="inline-flex items-center gap-1.5">
                    <Icon name="check" size={13} className="text-[var(--action-primary-bg)] shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* 右 7 栏：无边框柔和 #EFF4FA 纸垫承载实时交互母库 + A4 成稿 */}
            <div className="lg:col-span-7">
              <div className="rounded-[var(--radius-xl)] bg-[var(--surface-canvas)] p-4 sm:p-5 space-y-3.5">
                {/* 顶栏：模式切换 + 主题色盘 + 岗位匹配徽章 */}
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
                    <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[var(--status-success-bg)] text-[var(--status-success-fg)] text-[11px] font-semibold">
                      <Icon name="check" size={11} />
                      <span>{demo.matchBadge}</span>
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
                              <span>{demo.workLabel}</span>
                            </span>
                            <span className="font-studio-mono">{demo.workPeriod}</span>
                          </div>
                          <div className="text-[13px] font-semibold text-[var(--ink-primary)]">
                            {demo.workOrg}
                          </div>
                          <div className="flex items-center gap-1 flex-wrap pt-0.5">
                            {demo.branches.map(b => {
                              const on = activeBranchKey === b.key
                              return (
                                <button
                                  key={b.key}
                                  type="button"
                                  aria-pressed={on}
                                  onClick={e => {
                                    e.stopPropagation()
                                    setActiveBranchKey(b.key)
                                    setActiveMasterBlock('work')
                                  }}
                                  className={`h-6 px-2 rounded-full text-[11px] font-medium cursor-pointer transition-colors ${
                                    on
                                      ? 'bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)]'
                                      : 'bg-[var(--surface-card)] border border-[var(--border-default)] text-[var(--ink-secondary)] hover:border-[var(--brand-ring)] hover:text-[var(--accent-fg)]'
                                  }`}
                                >
                                  {b.label}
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
                              <span>{demo.eduLabel}</span>
                            </span>
                            <span className="font-studio-mono">{demo.eduPeriod}</span>
                          </div>
                          <div className="text-[12.5px] font-semibold text-[var(--ink-primary)]">
                            {demo.eduOrg}
                          </div>
                          <div className="text-[11px] text-[var(--ink-muted)]">{demo.eduDetail}</div>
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
                              <span>{demo.projLabel}</span>
                            </span>
                            <span className="font-studio-mono">{demo.projPeriod}</span>
                          </div>
                          <div className="text-[12.5px] font-semibold text-[var(--ink-primary)]">
                            {demo.projName}
                          </div>
                          <div className="text-[11px] text-[var(--ink-muted)]">{demo.projDetail}</div>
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

                    {/* 右侧完整简历成稿纸面 */}
                    <div className="md:col-span-7 flex flex-col">
                      <div className="w-full flex-1 bg-[#FFFFFF] text-[#18181B] border border-[var(--border-floating)] rounded-[var(--radius-sm)] p-4 sm:p-5 text-[9.5px] leading-[1.55] flex flex-col justify-between transition-colors">
                        <div>
                          <div
                            className="pb-2 mb-2.5 border-b flex items-baseline justify-between gap-2"
                            style={{ borderColor: `${heroAccent}44` }}
                          >
                            <div className="min-w-0">
                              <div className="text-[15.5px] font-bold tracking-tight text-[#111114]">
                                {demo.personName}
                              </div>
                              <div className="text-[9px] text-[#52525B] mt-0.5 truncate">{demo.personMeta}</div>
                            </div>
                            <span
                              className="text-[8.5px] font-semibold px-2 py-0.5 rounded-full shrink-0"
                              style={{ backgroundColor: `${heroAccent}16`, color: heroAccent }}
                            >
                              {branchObj.label}
                            </span>
                          </div>

                          <div
                            className={`mb-2 rounded-[var(--radius-sm)] px-1.5 py-1 -mx-1.5 transition-colors ${
                              activeMasterBlock === 'edu' ? 'bg-[#126CE0]/10' : ''
                            }`}
                          >
                            <div className="flex items-center gap-1.5 mb-0.5">
                              <span className="w-1.5 h-1.5 rounded-[1.5px]" style={{ backgroundColor: heroAccent }} />
                              <span className="font-bold text-[10px] text-[#111114]">{demo.eduLabel}</span>
                            </div>
                            <div className="flex items-baseline justify-between font-semibold text-[#18181B] gap-2">
                              <span className="truncate">{demo.eduOrg}</span>
                              <span className="font-studio-mono font-normal text-[#71717A] text-[8.5px] shrink-0">
                                {demo.eduPeriod}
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
                              <span className="font-bold text-[10px] text-[#111114]">{demo.workLabel}</span>
                            </div>
                            <div className="flex items-baseline justify-between font-semibold text-[#18181B] gap-2">
                              <span className="truncate">{branchObj.role}</span>
                              <span className="font-studio-mono font-normal text-[#71717A] text-[8.5px] shrink-0">
                                {demo.workPeriod}
                              </span>
                            </div>
                            <ul className="list-disc pl-3.5 mt-1 space-y-0.5 text-[#3F3F46]">
                              {branchObj.bullets.map(line => (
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
                              <span className="font-bold text-[10px] text-[#111114]">{demo.projLabel}</span>
                            </div>
                            <div className="flex items-baseline justify-between font-semibold text-[#18181B] gap-2">
                              <span className="truncate">{demo.projName}</span>
                              <span className="font-studio-mono font-normal text-[#71717A] text-[8.5px] shrink-0">
                                {demo.projPeriod}
                              </span>
                            </div>
                            <ul className="list-disc pl-3.5 mt-0.5 space-y-0.5 text-[#3F3F46]">
                              <li>{demo.projBullet}</li>
                            </ul>
                          </div>
                        </div>

                        <div className="pt-2 border-t border-[#E4E4E7]">
                          <div className="flex items-center gap-1.5 mb-0.5">
                            <span className="w-1.5 h-1.5 rounded-[1.5px]" style={{ backgroundColor: heroAccent }} />
                            <span className="font-bold text-[10px] text-[#111114]">{demo.skillsLabel}</span>
                          </div>
                          <div className="text-[#3F3F46]">{demo.skillsText}</div>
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
                              ['intern1', demo.formRows[0]],
                              ['intern2', demo.formRows[1]],
                              ['research', demo.formRows[2]],
                            ] as const
                          ).map(([k, label]) => (
                            <div
                              key={k}
                              className="flex items-center justify-between px-3 py-2 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-subtle)]/50"
                            >
                              <span className="text-[12px] text-[var(--ink-primary)] font-medium truncate pr-2">{label}</span>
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
                          <div className="text-[15.5px] font-bold text-[#111114]">{demo.formPersonName}</div>
                          <div className="text-[9px] text-[#52525B] mt-0.5">{demo.formPersonMeta}</div>
                        </div>

                        {entries.intern1 && (
                          <div className="mb-2.5">
                            <div className="flex items-center gap-1.5 mb-0.5">
                              <span className="w-1.5 h-1.5 rounded-[1.5px]" style={{ backgroundColor: heroAccent }} />
                              <span className="font-bold text-[10px] text-[#111114]">{demo.formExpTitle}</span>
                            </div>
                            <div
                              className={`grid gap-1 font-semibold text-[#18181B] ${
                                demoCols === '3col' ? 'grid-cols-3' : 'grid-cols-2'
                              }`}
                            >
                              <span>{demo.formRow1Org}</span>
                              {demoCols === '3col' && (
                                <span className="text-center font-normal text-[#52525B]">{demo.formRow1Role}</span>
                              )}
                              <span className="text-right font-studio-mono font-normal text-[#71717A] text-[8.5px]">
                                2024–2025
                              </span>
                            </div>
                            <p className="mt-0.5 text-[#3F3F46]">{demo.formRow1Desc}</p>
                          </div>
                        )}

                        {entries.intern2 && (
                          <div className="mb-2.5">
                            <div
                              className={`grid gap-1 font-semibold text-[#18181B] ${
                                demoCols === '3col' ? 'grid-cols-3' : 'grid-cols-2'
                              }`}
                            >
                              <span>{demo.formRow2Org}</span>
                              {demoCols === '3col' && (
                                <span className="text-center font-normal text-[#52525B]">{demo.formRow2Role}</span>
                              )}
                              <span className="text-right font-studio-mono font-normal text-[#71717A] text-[8.5px]">
                                2023–2024
                              </span>
                            </div>
                            <p className="mt-0.5 text-[#3F3F46]">{demo.formRow2Desc}</p>
                          </div>
                        )}

                        {entries.research && (
                          <div>
                            <div className="flex items-center gap-1.5 mb-0.5">
                              <span className="w-1.5 h-1.5 rounded-[1.5px]" style={{ backgroundColor: heroAccent }} />
                              <span className="font-bold text-[10px] text-[#111114]">{demo.formRow3Title}</span>
                            </div>
                            <p className="text-[#3F3F46]">{demo.formRow3Desc}</p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* 底部画布状态条：实时联动提示 + 免费导出格式徽章 */}
                <div className="flex items-center justify-between gap-2 flex-wrap pt-2.5 border-t border-[var(--border-default)]/75 text-[11px] text-[var(--ink-muted)]">
                  <span className="inline-flex items-center gap-1.5 font-medium text-[var(--ink-secondary)]">
                    <span className="w-1.5 h-1.5 rounded-full bg-[var(--status-success-fg)]" aria-hidden="true" />
                    <span>{copy.studioStatus}</span>
                  </span>
                  <div className="flex items-center gap-1 font-studio-mono text-[10px]">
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

        {/* 2. 纯白画布互动模板画廊（去蓝底条纹，直接用柔和无框纸垫托起高清模板） */}
        <section id="templates-showcase" className="border-t border-[var(--border-default)] bg-[var(--surface-card)] py-12 sm:py-16">
          <div className="max-w-[1320px] 2xl:max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 space-y-5 sm:space-y-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <h2 className="text-[22px] sm:text-[28px] font-semibold text-[var(--ink-primary)] leading-tight">
                  {copy.galleryHeading}
                </h2>
                <p className="text-[13.5px] sm:text-[14px] text-[var(--ink-secondary)] mt-1.5">{copy.gallerySub}</p>
              </div>
              <Button variant="secondary" size="sm" iconRight="arrow-right" onClick={onEnter} className="self-start md:self-auto">
                {copy.ctaPrimary}
              </Button>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 flex-nowrap overflow-x-auto no-scrollbar sm:flex-wrap pb-1 sm:pb-0 -mx-1 px-1">
              {copy.galleryCats.map(cat => {
                const active = galleryCat === cat.key
                return (
                  <button
                    key={cat.key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setGalleryCat(cat.key)}
                    className={`h-8 px-3.5 sm:px-4 rounded-full text-[13px] sm:text-[13.5px] cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)] font-medium'
                        : 'bg-transparent text-[var(--ink-secondary)] hover:bg-[var(--surface-sky)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    {cat.label}
                  </button>
                )
              })}
            </div>

            <div className="grid grid-cols-1 min-[360px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5 lg:gap-6">
              {galleryIds.map((id, idx) => {
                const meta = CATALOG_MAP[id]
                if (!meta) return null
                const displayName = !isZh && meta.nameEn
                  ? meta.nameEn.replace(/^(?:EN|JP|KR|DE|FR|CN|DACH)\s+/i, '')
                  : meta.name
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      trackFunnelEvent('template_pick', locale)
                      onPickTemplate(id)
                    }}
                    className="group text-left cursor-pointer flex flex-col"
                  >
                    <div
                      className="rounded-[var(--radius-xl)] p-2.5 sm:p-4 aspect-[210/278] overflow-hidden flex items-start justify-center relative"
                      style={{ background: STAGE_VARS[idx % STAGE_VARS.length] }}
                    >
                      <div className="w-full h-full border border-[var(--border-default)] rounded-[var(--radius-sm)] bg-white overflow-hidden">
                        <ResumeThumb src={coverImgSrc(id, meta.slug)} alt={displayName} />
                      </div>
                      <span className="absolute bottom-3.5 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-full bg-[var(--action-primary-bg)] text-white text-[12.5px] font-medium opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                        {t('tpl.useThis')} →
                      </span>
                    </div>
                    <div className="pt-2.5 sm:pt-3 px-1 flex flex-col sm:flex-row sm:items-center justify-between gap-0.5 sm:gap-2">
                      <div className="text-[13px] sm:text-[14px] font-semibold text-[var(--ink-primary)] truncate">
                        {displayName}
                      </div>
                      <span className="flex items-center gap-1 text-[10.5px] sm:text-[11px] font-studio-mono text-[var(--ink-muted)] shrink-0">
                        PDF · DOCX
                      </span>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>
        </section>

        {/* 3. 产品实景展台 #1（纯白底面 + 无框 #EFF4FA 纸垫） */}
        <section className="py-12 sm:py-16 border-t border-[var(--border-default)] bg-[var(--surface-card)]">
          <div className="max-w-[1320px] 2xl:max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-7 rounded-[var(--radius-xl)] bg-[var(--surface-canvas)] p-5 sm:p-6 space-y-4">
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

              <div className="flex items-center justify-center gap-2 text-[11.5px] font-semibold text-[var(--accent-fg)]">
                <Icon name="arrow-down" size={14} />
                <span>{copy.showcase1.derivedTitle}</span>
                <Icon name="arrow-down" size={14} />
              </div>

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

        {/* 4. 产品实景展台 #2（纯白底面 + 无框柔和纸垫） */}
        <section className="py-12 sm:py-16 border-t border-[var(--border-default)] bg-[var(--surface-card)]">
          <div className="max-w-[1320px] 2xl:max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-5 space-y-5 order-2 lg:order-1">
              <Badge tone="accent" size="md">{copy.showcase2.eyebrow}</Badge>
              <h2 className="text-[24px] sm:text-[28px] font-semibold leading-[1.24] text-[var(--ink-primary)]">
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

            <div className="lg:col-span-7 order-1 lg:order-2 rounded-[var(--radius-xl)] bg-[var(--surface-canvas)] p-5 sm:p-6 space-y-3.5">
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

        {/* 5. 产品实景展台 #3（纯白底面 + 无框柔和纸垫） */}
        <section className="py-12 sm:py-16 border-t border-[var(--border-default)] bg-[var(--surface-card)]">
          <div className="max-w-[1320px] 2xl:max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-7 rounded-[var(--radius-xl)] bg-[var(--surface-canvas)] p-5 sm:p-6 space-y-3.5">
              {/* 1) 旧简历自动导入卡 */}
              <div className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] px-4 py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-[var(--radius-md)] bg-[var(--accent-soft)] text-[var(--accent-fg)] flex items-center justify-center shrink-0">
                    <Icon name="upload" size={16} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[13px] font-semibold text-[var(--ink-primary)] truncate">
                      {copy.showcase3.importFileLabel}
                    </div>
                    <div className="text-[11.5px] text-[var(--ink-muted)]">PDF / Word (.docx)</div>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--status-success-bg)] text-[var(--status-success-fg)] text-[11px] font-semibold shrink-0">
                  <Icon name="check" size={11} />
                  <span>{copy.showcase3.importDoneBadge}</span>
                </span>
              </div>

              {/* 2) 互动一页排版密度切换 */}
              <div className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[var(--ink-primary)]">
                    <Icon name="sliders" size={14} className="text-[var(--accent-fg)]" />
                    <span>{copy.showcase3.fitLabel}</span>
                  </span>
                  <div className="inline-flex rounded-full bg-[var(--surface-subtle)] p-0.5">
                    {(['balanced', 'compact'] as const).map(mode => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setFitMode(mode)}
                        className={`px-3 py-1 rounded-full text-[11.5px] font-semibold cursor-pointer transition-colors ${
                          fitMode === mode
                            ? 'bg-[var(--action-primary-bg)] text-white'
                            : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                        }`}
                      >
                        {mode === 'balanced' ? copy.showcase3.fitBalanced : copy.showcase3.fitCompact}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="h-2 w-full rounded-full bg-[var(--surface-subtle)] overflow-hidden">
                  <div
                    className={`h-full rounded-full bg-[var(--status-success-fg)] transition-all ${
                      fitMode === 'compact' ? 'w-full' : 'w-[94%]'
                    }`}
                  />
                </div>
                <div className="text-[12px] text-[var(--ink-secondary)] flex items-center gap-1.5">
                  <Icon name="check-circle" size={14} className="text-[var(--status-success-fg)] shrink-0" />
                  <span>{fitMode === 'compact' ? copy.showcase3.fitResultCompact : copy.showcase3.fitResultBalanced}</span>
                </div>
              </div>

              {/* 3) 真正免费零水印导出选择卡 */}
              <div className="rounded-[var(--radius-lg)] border border-[var(--brand-ring)]/55 bg-[var(--surface-card)] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[var(--ink-primary)]">
                    <Icon name="download" size={14} className="text-[var(--accent-fg)]" />
                    <span>{copy.showcase3.exportLabel}</span>
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-[var(--status-success-bg)] text-[var(--status-success-fg)] text-[11px] font-bold">
                    {copy.showcase3.exportBadge}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {copy.showcase3.exportItems.map(item => {
                    const active = exportPick === item.key
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => setExportPick(item.key)}
                        className={`text-left rounded-[var(--radius-md)] border p-3 cursor-pointer transition-colors space-y-1 ${
                          active
                            ? 'border-[var(--brand-ring)] bg-[var(--surface-sky)]'
                            : 'border-[var(--border-default)] bg-[var(--surface-subtle)]/40 hover:border-[var(--border-floating)]'
                        }`}
                      >
                        <div className="text-[12.5px] font-semibold text-[var(--ink-primary)]">{item.title}</div>
                        <div className="text-[11px] text-[var(--ink-muted)] leading-snug">{item.note}</div>
                      </button>
                    )
                  })}
                </div>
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
              <div className="pt-1 flex flex-wrap items-center gap-2.5">
                <Button variant="primary" size="md" iconRight="arrow-right" onClick={onEnter}>
                  {copy.showcase3.cta}
                </Button>
                {onOpenResume && <QuickImportButton size="md" variant="secondary" onImported={onOpenResume} />}
              </div>
            </div>
          </div>
        </section>

        {/* 6. 三步清晰流程（纯白底面） */}
        <section className="py-12 sm:py-16 border-t border-[var(--border-default)] bg-[var(--surface-card)]">
          <div className="max-w-[1320px] 2xl:max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 space-y-8 sm:space-y-9">
            <div className="text-center max-w-[600px] mx-auto">
              <h2 className="text-[24px] sm:text-[28px] font-semibold text-[var(--ink-primary)]">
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
                  <span className="inline-flex items-center justify-center h-8 px-3 rounded-full bg-[var(--accent-soft)] text-[var(--accent-fg)] font-studio-mono text-[13px] font-semibold">
                    {step.num}
                  </span>
                  <h3 className="text-[16px] font-semibold text-[var(--ink-primary)]">{step.title}</h3>
                  <p className="text-[13.5px] leading-relaxed text-[var(--ink-secondary)]">{step.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 7. 8 大本土求职场景直达网格（纯白底面） */}
        <section className="py-12 sm:py-16 border-t border-[var(--border-default)] bg-[var(--surface-card)]">
          <div className="max-w-[1320px] 2xl:max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 space-y-7">
            <div className="text-center max-w-[620px] mx-auto">
              <h2 className="text-[24px] sm:text-[28px] font-semibold text-[var(--ink-primary)]">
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
                  <div className="w-9 h-9 rounded-full bg-[var(--accent-soft)] text-[var(--accent-fg)] flex items-center justify-center">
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
        </section>

        {/* 8. 折叠式常见问题（纯白底面） */}
        <section className="py-14 sm:py-16 border-t border-[var(--border-default)] bg-[var(--surface-card)]">
          <div className="max-w-[920px] mx-auto px-4 sm:px-6 space-y-7">
            <div className="text-center">
              <h2 className="text-[24px] sm:text-[28px] font-semibold text-[var(--ink-primary)]">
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

        {/* 9. 收口行动区（纯白底面内的一块无框柔和晴蓝收口带） */}
        <section className="py-12 sm:py-16 border-t border-[var(--border-default)] bg-[var(--surface-card)]">
          <div className="max-w-[1320px] 2xl:max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
            <div className="rounded-[var(--radius-xl)] bg-[var(--surface-sky)] px-6 py-12 sm:px-12 text-center space-y-5">
              <h2 className="text-[24px] sm:text-[30px] font-semibold text-[var(--ink-primary)]">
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

      {/* 结构化 4 栏页脚（极客 MCP 接入与多语种入口均安静收于页脚） */}
      <footer className="border-t border-[var(--border-default)] bg-[var(--surface-card)] py-10 px-4 sm:px-6 lg:px-8 text-[12.5px] text-[var(--ink-muted)]">
        <div className="max-w-[1320px] 2xl:max-w-[1440px] mx-auto space-y-8">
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
                <a href="/docs/mcp-setup" className="hover:text-[var(--ink-primary)]">{copy.devMcpLink}</a>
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
                  onClick={e => {
                    e.preventDefault()
                    setLocale(item.code)
                  }}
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
