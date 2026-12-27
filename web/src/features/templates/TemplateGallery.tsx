// 旗舰模板社区：官方旗舰 (200) · 社区原创 · 我的收藏 | 四态排序（默认推荐/猜你喜欢/使用最多/最热门）| 正交四轴筛选（6 纯语种 × 8 场景 × 7 行业 × 7 风格）
import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { detectRegionProfile } from '../../../../shared/localeRegion'
import { DEFAULT_TEMPLATE_ID, type TemplateLang } from '../../../../shared/templateCatalogMeta'
import type { CommunityTemplateItem, TemplateStatEntry } from '../../../../shared/types'
import { useFeedback } from '../../components/Feedback'
import QuickImportButton from '../../components/QuickImportButton'
import ResumeThumb from '../../components/ResumeThumb'
import { api } from '../../core/api/client'
import { useI18n, type I18nKey } from '../../core/i18n'
import { useRepo } from '../../core/useRepo'
import { Badge, Button, Dialog, EmptyState, FilterBar, Icon, SearchInput, Skeleton, Tabs } from '../../design-system'
import { CATALOG_MAP, coverImgSrc, skinHref, SORTED_CATALOG_ENTRIES, type CatalogEntry } from '../resume/composer'
import { getCachedSkinBundle, loadSkinBundle, preloadBaseCss, preloadSkinBundle } from '../resume/cssCache'
import { loadTemplateSeed, type TemplateSeed } from '../resume/useTemplateSeed'
import { buildAffinityProfile, recordTemplateSignal } from './affinity'
import {
  cleanCardTags,
  INDUSTRY_AXES,
  matchCatalogEntry,
  SCENARIO_AXES,
  SCENARIO_PRESETS,
  sortTemplates,
  STYLE_AXES,
  TEMPLATE_LANGUAGES,
  type ScenarioPreset,
  type TemplateFilterState,
  type TemplateSortMode,
} from './taxonomy'

const PreviewPane = lazy(() => import('../resume/PreviewPane'))

const ALL_ENTRIES: ReadonlyArray<readonly [string, CatalogEntry]> = SORTED_CATALOG_ENTRIES

const LANG_LABEL_MAP: Readonly<Record<TemplateLang, string>> = Object.fromEntries(
  TEMPLATE_LANGUAGES.map(l => [l.code, l.nativeLabel]),
) as Record<TemplateLang, string>

const INDUSTRY_EN_MAP: Readonly<Record<string, string>> = Object.fromEntries(
  INDUSTRY_AXES.map(a => [a.id, a.labelEn]),
)

const STYLE_EN_MAP: Readonly<Record<string, string>> = Object.fromEntries(
  STYLE_AXES.map(a => [a.id, a.labelEn]),
)

const GLOBAL_QUICK_PRESETS: ReadonlyArray<ScenarioPreset> = [
  { id: 'tech', labelZh: '技术研发', labelEn: 'Tech & Eng', filter: { industry: 'tech-ai' } },
  { id: 'finance', labelZh: '金融与咨询', labelEn: 'Finance & Consulting', filter: { industry: 'finance-biz' } },
  { id: 'product', labelZh: '产品与数据', labelEn: 'Product & Data', filter: { industry: 'product-data' } },
  { id: 'design', labelZh: '设计与市场', labelEn: 'Design & Marketing', filter: { industry: 'design-media' } },
  { id: 'phd', labelZh: '学术与申博', labelEn: 'PhD & Academic', filter: { scenarioGroup: 'phd-academic' } },
  { id: 'exec', labelZh: '高管与管理', labelEn: 'Executive', filter: { scenarioGroup: 'executive' } },
  { id: 'multipage', labelZh: '2–3 页深度履历', labelEn: '2–3 Pages', filter: { multiPage: true } },
]

const SORT_OPTIONS: ReadonlyArray<{ value: TemplateSortMode; labelKey: I18nKey }> = [
  { value: 'recommended', labelKey: 'tpl.sortRecommended' },
  { value: 'for-you', labelKey: 'tpl.sortForYou' },
  { value: 'most-used', labelKey: 'tpl.sortMostUsed' },
  { value: 'hottest', labelKey: 'tpl.sortHottest' },
]

const STAGE_VARS = [
  'var(--stage-blue)',
  'var(--stage-purple)',
  'var(--stage-green)',
  'var(--stage-neutral)',
  'var(--stage-coral)',
  'var(--stage-amber)',
] as const

function PreviewSkeleton() {
  return (
    <div className="p-6 flex justify-center">
      <div className="w-[620px] max-w-full aspect-[210/297] bg-white border border-[var(--border-default)] p-8 space-y-5">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-zinc-100">
          <div className="space-y-2 flex-1">
            <Skeleton className="h-6 w-40" />
            <Skeleton className="h-3.5 w-64" />
          </div>
          <Skeleton className="h-16 w-16 rounded-full shrink-0" />
        </div>
        <div className="space-y-3">
          <Skeleton className="h-4 w-24" />
          <Skeleton lines={4} />
        </div>
        <div className="space-y-3">
          <Skeleton className="h-4 w-28" />
          <Skeleton lines={5} />
        </div>
        <div className="space-y-3">
          <Skeleton className="h-4 w-24" />
          <Skeleton lines={4} />
        </div>
      </div>
    </div>
  )
}

export default function TemplateGallery({
  onPick,
  onPickCommunity,
  onOpenResume,
}: {
  onPick: (id: string) => void
  onPickCommunity?: (ctplId: string) => void
  onOpenResume?: (resumeId: string) => void
}) {
  const repo = useRepo()
  const { toast } = useFeedback()
  const { locale, isZh, t: tr } = useI18n()

  const regionProfile = useMemo(
    () => detectRegionProfile(typeof navigator !== 'undefined' ? navigator.language : '', locale),
    [locale],
  )
  const defaultLang: TemplateLang =
    locale === 'zh' || locale === 'zh-TW'
      ? 'zh'
      : locale === 'ja' || locale === 'ko' || locale === 'de' || locale === 'fr'
        ? locale
        : 'en'
  const browserLang: TemplateLang = regionProfile.preferredTemplateLang

  const [favs, setFavs] = useState<string[]>([])
  const [usedTemplateIds, setUsedTemplateIds] = useState<string[]>([])
  const [tab, setTab] = useState<'official' | 'community' | 'favorites'>('official')
  const [sortMode, setSortMode] = useState<TemplateSortMode>('recommended')
  const [stats, setStats] = useState<Record<string, TemplateStatEntry>>({})
  const [signalRev, setSignalRev] = useState(0)
  const [communityTpls, setCommunityTpls] = useState<CommunityTemplateItem[]>([])
  const [filter, setFilter] = useState<TemplateFilterState>({ lang: defaultLang })
  const [q, setQ] = useState('')
  const [activeScenario, setActiveScenario] = useState<string>('')

  useEffect(() => {
    setFilter(prev => (prev.lang === defaultLang ? prev : { ...prev, lang: defaultLang }))
    setActiveScenario('')
  }, [defaultLang])
  const [pvTargetId, setPvTargetId] = useState<string | null>(null)
  const [pv, setPv] = useState<{ id: string; seed: TemplateSeed } | null>(null)
  const [pvSwitching, setPvSwitching] = useState(false)
  const pvReqRef = useRef(0)
  const bodyRef = useRef<HTMLDivElement>(null)
  const activeItemRef = useRef<HTMLButtonElement>(null)
  const [zoom, setZoom] = useState(0.85)

  useEffect(() => {
    repo.favorites().then(setFavs).catch(() => {})
    repo
      .resumes()
      .then(list => setUsedTemplateIds(list.map(r => r.templateId).filter(Boolean)))
      .catch(() => {})
    api
      .communityTemplates()
      .then(setCommunityTpls)
      .catch(() => {})
    api
      .templateStats()
      .then(setStats)
      .catch(() => {})
    // 进入模板社区即后台预热共享样式与预览组件分包，消除首次点击白屏与黑白样式闪烁
    void preloadBaseCss()
    void import('../resume/PreviewPane').catch(() => {})
  }, [repo])

  const favSet = useMemo(() => new Set(favs), [favs])

  const affinity = useMemo(
    () => buildAffinityProfile(CATALOG_MAP, { favorites: favs, usedTemplateIds }),
    // signalRev refreshes localStorage signal reads after preview/use/favorite
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [favs, usedTemplateIds, signalRev],
  )

  const shown = useMemo(() => {
    if (tab === 'community') return []
    const query = q.trim().toLowerCase()
    const filtered = ALL_ENTRIES.filter(([id, t]) => {
      if (tab === 'favorites' && !favSet.has(id)) return false
      if (!matchCatalogEntry(t, filter)) return false
      if (!query) return true
      return (
        t.name.toLowerCase().includes(query) ||
        (t.nameEn ?? '').toLowerCase().includes(query) ||
        id.toLowerCase().includes(query) ||
        (t.scenarioId ?? '').toLowerCase().includes(query) ||
        (t.desc ?? '').toLowerCase().includes(query) ||
        (t.tags ?? []).some(x => x.toLowerCase().includes(query))
      )
    })
    return sortTemplates(filtered, sortMode, stats, affinity, browserLang)
  }, [tab, favSet, filter, q, sortMode, stats, affinity, browserLang])

  const shownCommunity = useMemo(() => {
    const query = q.trim().toLowerCase()
    const langVal = filter.lang ?? 'all'
    return communityTpls.filter(item => {
      if (langVal !== 'all' && item.lang !== langVal) return false
      if (filter.letterOnly && item.paperSize !== 'letter') return false
      if (!query) return true
      return (
        item.name.toLowerCase().includes(query) ||
        item.authorName.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query) ||
        item.tags.some(x => x.toLowerCase().includes(query))
      )
    })
  }, [communityTpls, filter.lang, filter.letterOnly, q])

  const hasFilter = Boolean(
    (filter.lang && filter.lang !== defaultLang) ||
      filter.scenarioGroup ||
      filter.industry ||
      filter.style ||
      filter.withPhoto ||
      filter.multiPage ||
      filter.letterOnly ||
      q.trim(),
  )

  const warmTemplate = useCallback((id: string, slug?: string) => {
    void loadTemplateSeed(id).catch(() => {})
    preloadSkinBundle(skinHref(slug ?? CATALOG_MAP[id]?.slug ?? id))
  }, [])

  const pickOfficial = useCallback(
    (id: string) => {
      warmTemplate(id)
      recordTemplateSignal(id, 'use')
      setSignalRev(v => v + 1)
      void api.trackTemplateUse(id).catch(() => {})
      onPick(id)
    },
    [onPick, warmTemplate],
  )

  const closePreview = useCallback(() => {
    pvReqRef.current += 1
    setPvTargetId(null)
    setPv(null)
    setPvSwitching(false)
  }, [])

  const openPreview = useCallback(
    async (id: string) => {
      const reqId = ++pvReqRef.current
      const metaSlug = CATALOG_MAP[id]?.slug ?? id
      const cssUrl = skinHref(metaSlug)
      const isWarm = Boolean(getCachedSkinBundle(cssUrl))

      recordTemplateSignal(id, 'preview')
      setSignalRev(v => v + 1)
      setPvTargetId(id)
      if (!isWarm) setPvSwitching(true)

      try {
        const [seed] = await Promise.all([
          loadTemplateSeed(id),
          loadSkinBundle(cssUrl).catch(() => ''),
        ])
        const actualSkin = skinHref(seed.slug ?? `cv-${id}`)
        if (actualSkin !== cssUrl) {
          await loadSkinBundle(actualSkin).catch(() => '')
        }
        if (pvReqRef.current !== reqId) return
        setPv({ id, seed })
      } catch {
        if (pvReqRef.current !== reqId) return
        setPvTargetId(null)
        toast('预览加载失败，已直接进入编辑器', 'info')
        pickOfficial(id)
      } finally {
        if (pvReqRef.current === reqId) setPvSwitching(false)
      }
    },
    [pickOfficial, toast],
  )

  const toggleFav = async (id: string) => {
    const nextOn = !favSet.has(id)
    setFavs(prev => (nextOn ? (prev.includes(id) ? prev : [...prev, id]) : prev.filter(x => x !== id)))
    if (nextOn) {
      recordTemplateSignal(id, 'favorite')
      setSignalRev(v => v + 1)
    }
    try {
      await repo.setFavorite(id, nextOn)
    } catch {
      setFavs(prev => (nextOn ? prev.filter(x => x !== id) : prev.includes(id) ? prev : [...prev, id]))
      toast('收藏状态保存失败，请稍后重试', 'error')
    }
  }

  const dialogOpen = Boolean(pvTargetId || pv)
  const activeId = pvTargetId ?? pv?.id ?? null

  useEffect(() => {
    if (!dialogOpen) return
    const el = bodyRef.current
    const fitPreview = () => {
      const avail = (el?.clientWidth ?? 820) - 48
      const baseW = (pv?.id && CATALOG_MAP[pv.id]?.defaultPaper === 'letter' ? 816 : 794) + 3
      setZoom(Math.min(1, Math.max(0.4, avail / baseW)))
    }
    fitPreview()
    const ro = new ResizeObserver(fitPreview)
    if (el) ro.observe(el)
    return () => ro.disconnect()
  }, [dialogOpen, pv])

  useEffect(() => {
    if (!activeId) return
    activeItemRef.current?.scrollIntoView({ block: 'nearest' })
  }, [activeId])

  useEffect(() => {
    if (!activeId || shown.length <= 1) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
      if (document.querySelector('[cmdk-root]')) return
      const idx = shown.findIndex(([id]) => id === activeId)
      if (idx < 0) return
      e.preventDefault()
      const nextIdx = e.key === 'ArrowDown' ? (idx + 1) % shown.length : (idx - 1 + shown.length) % shown.length
      void openPreview(shown[nextIdx][0])
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [activeId, shown, openPreview])

  const pvMeta = activeId ? CATALOG_MAP[activeId] ?? null : null
  const pvIsFav = activeId ? favSet.has(activeId) : false

  const resetFilters = () => {
    setFilter({ lang: defaultLang })
    setQ('')
    setActiveScenario('')
  }

  const applyScenario = (preset: ScenarioPreset) => {
    if (activeScenario === preset.id) {
      resetFilters()
      return
    }
    if (tab === 'community') setTab('official')
    setQ('')
    setFilter({ lang: defaultLang, ...preset.filter })
    setActiveScenario(preset.id)
  }

  const officialDefaultCount = useMemo(
    () => ALL_ENTRIES.filter(([, meta]) => meta.lang === defaultLang).length,
    [defaultLang],
  )
  const visiblePresets = useMemo(
    () => (isZh ? SCENARIO_PRESETS.filter(p => p.id !== 'global-ja' && p.id !== 'global-ko') : GLOBAL_QUICK_PRESETS),
    [isZh],
  )
  const visibleScenarioAxes = useMemo(
    () => (isZh ? SCENARIO_AXES : SCENARIO_AXES.filter(a => a.id !== 'public-sector' && a.id !== 'grad-school' && a.id !== 'campus-intern' && a.id !== 'social')),
    [isZh],
  )

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-6 space-y-5">
      {/* 标题、顶层频道切换（官方旗舰 200 / 社区原创 / 我的收藏）与搜索 */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-3.5 pb-5 border-b border-[var(--border-default)]">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-[22px] sm:text-[24px] font-semibold tracking-normal text-[var(--ink-primary)]">
              {tr('tpl.title')}
            </h1>
            <Badge tone="accent" size="md" className="font-studio-mono">
              {tab === 'community'
                ? `${shownCommunity.length} / ${communityTpls.length}`
                : `${shown.length}`}
            </Badge>
          </div>
          <p className="text-[13px] text-[var(--ink-secondary)]">{tr('tpl.subtitle')}</p>
        </div>

        <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
          {onOpenResume && <QuickImportButton variant="secondary" size="sm" onImported={onOpenResume} />}
          <Tabs
            ariaLabel="模板频道"
            value={tab}
            onChange={v => {
              setActiveScenario('')
              setTab(v)
            }}
            options={[
              { value: 'official', label: tr('tpl.tabOfficial', { count: officialDefaultCount }) },
              { value: 'community', label: tr('tpl.tabCommunity', { count: communityTpls.length }) },
              { value: 'favorites', label: tr('tpl.tabFavorites', { count: favs.length }) },
            ]}
          />

          <SearchInput
            value={q}
            onChange={val => {
              setActiveScenario('')
              setQ(val)
            }}
            ariaLabel="搜索模板名称、行业、风格或语种"
            placeholder={tr('tpl.searchPlaceholder')}
            className="w-full sm:w-60 min-w-[180px]"
          />

          {hasFilter && (
            <Button variant="ghost" size="sm" onClick={resetFilters}>
              {tr('tpl.clearFilter')}
            </Button>
          )}
        </div>
      </div>

      {/* 快捷场景预设 + 四态排序栏 + 正交四轴零重叠筛选器 */}
      <div className="space-y-2 pb-1">
        {tab !== 'community' && (
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-2 pb-2 border-b border-[var(--border-default)]/70">
            <FilterBar label={!isZh ? 'Quick Pick' : '适合我的'} className="min-w-0 flex-1">
              {visiblePresets.map(preset => {
                const selected = activeScenario === preset.id
                return (
                  <button
                    key={preset.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => applyScenario(preset)}
                    className={`shrink-0 text-[12.5px] font-medium px-3 h-8 rounded-full border cursor-pointer transition-colors ${
                      selected
                        ? 'border-transparent bg-[var(--accent-soft)] text-[var(--accent-fg)] font-semibold'
                        : 'border-transparent bg-[var(--surface-subtle)] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    {!isZh ? preset.labelEn : preset.labelZh}
                  </button>
                )
              })}
              {defaultLang !== 'en' && defaultLang !== 'zh' && (
                <button
                  type="button"
                  aria-pressed={filter.lang === 'en'}
                  onClick={() => {
                    setActiveScenario('')
                    setFilter(prev => ({ ...prev, lang: prev.lang === 'en' ? defaultLang : 'en' }))
                  }}
                  className={`shrink-0 text-[12.5px] font-medium px-3 h-8 rounded-full border cursor-pointer transition-colors ${
                    filter.lang === 'en'
                      ? 'border-transparent bg-[var(--accent-soft)] text-[var(--accent-fg)] font-semibold'
                      : 'border-[var(--border-default)] bg-[var(--surface-card)] text-[var(--ink-secondary)] hover:border-[var(--brand-ring)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  English
                </button>
              )}
            </FilterBar>

            {/* 四态排序（默认推荐 / 猜你喜欢 / 使用最多 / 最热门） */}
            <fieldset className="flex items-center gap-1 flex-wrap shrink-0 border-0 p-0 m-0" aria-label={tr('tpl.sortLabel')}>
              <span className="text-[11px] font-medium text-[var(--ink-muted)] mr-1">{tr('tpl.sortLabel')}</span>
              {SORT_OPTIONS.map(opt => {
                const active = sortMode === opt.value
                return (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSortMode(opt.value)}
                    className={`h-8 px-3 rounded-full text-[12px] font-medium cursor-pointer transition-colors ${
                      active
                        ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)] font-semibold'
                        : 'bg-[var(--surface-subtle)] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    {tr(opt.labelKey)}
                  </button>
                )
              })}
            </fieldset>
          </div>
        )}

        {tab !== 'community' && (
          <>
            {/* 轴 1：求职场景 */}
            <FilterBar label={tr('tpl.axisScenario')}>
              <button
                type="button"
                onClick={() => {
                  setActiveScenario('')
                  setFilter(prev => ({ ...prev, scenarioGroup: undefined }))
                }}
                className={`shrink-0 text-[12px] font-medium px-3 h-7 rounded-full cursor-pointer transition-colors ${
                  !filter.scenarioGroup
                    ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)]'
                    : 'bg-transparent text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]'
                }`}
              >
                {tr('tpl.all')}
              </button>
              {visibleScenarioAxes.map(opt => {
                const selected = filter.scenarioGroup === opt.id
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setActiveScenario('')
                      setFilter(prev => ({ ...prev, scenarioGroup: selected ? undefined : opt.id }))
                    }}
                    className={`shrink-0 text-[12px] font-medium px-3 h-7 rounded-full cursor-pointer transition-colors ${
                      selected
                        ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)]'
                        : 'bg-transparent text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    {(locale !== 'zh' && locale !== 'zh-TW') ? opt.labelEn : opt.label}
                  </button>
                )
              })}
            </FilterBar>

            {/* 轴 3：纯行业方向（7 大类，与场景零重叠） */}
            <FilterBar label={tr('tpl.axisIndustry')}>
              <button
                type="button"
                onClick={() => {
                  setActiveScenario('')
                  setFilter(prev => ({ ...prev, industry: undefined }))
                }}
                className={`shrink-0 text-[12px] font-medium px-3 h-7 rounded-full cursor-pointer transition-colors ${
                  !filter.industry
                    ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)]'
                    : 'bg-transparent text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]'
                }`}
              >
                {tr('tpl.all')}
              </button>
              {INDUSTRY_AXES.map(opt => {
                const selected = filter.industry === opt.id
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setActiveScenario('')
                      setFilter(prev => ({ ...prev, industry: selected ? undefined : opt.id }))
                    }}
                    className={`shrink-0 text-[12px] font-medium px-3 h-7 rounded-full cursor-pointer transition-colors ${
                      selected
                        ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)]'
                        : 'bg-transparent text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    {(locale !== 'zh' && locale !== 'zh-TW') ? opt.labelEn : opt.label}
                  </button>
                )
              })}
            </FilterBar>

            {/* 轴 4：纯视觉风格（7 大类）+ 版式属性切换（带证件照 / 多页 / US Letter） */}
            <FilterBar label={tr('tpl.axisStyle')}>
              <button
                type="button"
                onClick={() => {
                  setActiveScenario('')
                  setFilter(prev => ({ ...prev, style: undefined }))
                }}
                className={`shrink-0 text-[12px] font-medium px-3 h-7 rounded-full cursor-pointer transition-colors ${
                  !filter.style
                    ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)]'
                    : 'bg-transparent text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]'
                }`}
              >
                {tr('tpl.all')}
              </button>
              {STYLE_AXES.map(opt => {
                const selected = filter.style === opt.id
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setActiveScenario('')
                      setFilter(prev => ({ ...prev, style: selected ? undefined : opt.id }))
                    }}
                    className={`shrink-0 text-[12px] font-medium px-3 h-7 rounded-full cursor-pointer transition-colors ${
                      selected
                        ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)]'
                        : 'bg-transparent text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    {(locale !== 'zh' && locale !== 'zh-TW') ? opt.labelEn : opt.label}
                  </button>
                )
              })}
              <span className="h-4 w-px bg-[var(--border-default)] mx-1 shrink-0" aria-hidden="true" />
              {(
                [
                  ['withPhoto', 'tpl.togglePhoto'],
                  ['multiPage', 'tpl.toggleMultiPage'],
                  ['letterOnly', 'tpl.toggleLetter'],
                ] as const
              ).map(([key, labelKey]) => {
                const active = Boolean(filter[key])
                return (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setActiveScenario('')
                      setFilter(prev => ({ ...prev, [key]: !prev[key] }))
                    }}
                    className={`shrink-0 text-[12px] font-medium px-3 h-7 rounded-full border cursor-pointer transition-colors ${
                      active
                        ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-fg)] font-semibold'
                        : 'border-[var(--border-default)] bg-transparent text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    {tr(labelKey)}
                  </button>
                )
              })}
            </FilterBar>
          </>
        )}
      </div>

      {/* 4 列柔和色块舞台（社区原创 / 官方旗舰 / 我的收藏 · 零投影 · 100% 真实 WebP 封面） */}
      {tab === 'community' ? (
        !shownCommunity.length ? (
          <EmptyState
            icon="palette"
            title={communityTpls.length ? '没有匹配的社区原创模板' : '还没有已上架的社区原创模板'}
            description={
              communityTpls.length
                ? '试试清空搜索词或切换语言筛选。'
                : '在编辑器中写好你的自定义 CSS 皮肤与脱敏示例简历，点击「Markdown → 投稿模板」（或顶栏 ··· → 投稿为官方模板），审核通过后将在这里署名展示！'
            }
            action={
              <Button variant="primary" size="sm" onClick={() => pickOfficial(DEFAULT_TEMPLATE_ID)}>
                去编辑器设计并投稿我的模板
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-5 gap-y-7">
            {shownCommunity.map((item, idx) => {
              const baseMeta = CATALOG_MAP[item.baseTemplateId] ?? CATALOG_MAP[DEFAULT_TEMPLATE_ID]
              const baseId = CATALOG_MAP[item.baseTemplateId] ? item.baseTemplateId : DEFAULT_TEMPLATE_ID
              return (
                <div key={item.id} className="group">
                  <div
                    className="relative rounded-[var(--radius-xl)] p-4 pb-3 border-[1.5px] border-transparent group-hover:border-[var(--brand-ring)] transition-colors"
                    style={{ backgroundColor: STAGE_VARS[idx % STAGE_VARS.length] }}
                  >
                    <button
                      type="button"
                      aria-label={`使用社区原创模板 ${item.name}`}
                      onMouseEnter={() => warmTemplate(baseId, baseMeta?.slug)}
                      onClick={() => {
                        warmTemplate(baseId, baseMeta?.slug)
                        if (onPickCommunity) onPickCommunity(item.id)
                        else pickOfficial(baseId)
                      }}
                      className="w-full block text-left cursor-pointer"
                    >
                      <ResumeThumb src={coverImgSrc(baseId, baseMeta?.slug)} alt={item.name} eager={idx < 8} />
                    </button>
                    <div className="absolute top-2.5 left-2.5 flex items-center gap-1 pointer-events-none">
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[var(--radius-sm)] bg-[var(--surface-card)]/95 border border-[var(--border-default)] text-[10.5px] font-semibold text-[var(--accent-fg)]">
                        {item.primaryColor && (
                          <span
                            className="w-2 h-2 rounded-full shrink-0 border border-black/10"
                            style={{ backgroundColor: item.primaryColor }}
                          />
                        )}
                        {item.customCss ? '自定义 CSS' : '社区原创'}
                      </span>
                    </div>
                  </div>
                  <div className="mt-2.5 space-y-1.5">
                    <div className="font-semibold text-[13px] leading-snug text-[var(--ink-primary)] truncate">
                      {item.name}
                    </div>
                    {item.description && (
                      <div className="text-[11px] text-[var(--ink-secondary)] line-clamp-1">{item.description}</div>
                    )}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0 text-[11px] text-[var(--ink-muted)]">
                        <span className="px-1.5 py-0.5 rounded-[var(--radius-sm)] bg-[var(--surface-subtle)] text-[var(--ink-secondary)] truncate">
                          {item.category}
                        </span>
                        <span className="truncate">by {item.authorName}</span>
                        {item.usesCount > 0 && (
                          <span className="font-studio-mono shrink-0">{item.usesCount} 用</span>
                        )}
                      </div>
                      <Button
                        variant="secondary"
                        size="sm"
                        className="shrink-0"
                        onClick={() => {
                          warmTemplate(baseId, baseMeta?.slug)
                          if (onPickCommunity) onPickCommunity(item.id)
                          else pickOfficial(baseId)
                        }}
                      >
                        {tr('tpl.use')}
                      </Button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )
      ) : !shown.length ? (
        <EmptyState
          icon="search"
          title={tab === 'favorites' && !favs.length ? '还没有收藏任何模板' : tr('tpl.emptyTitle')}
          description={
            tab === 'favorites' && !favs.length
              ? '浏览 200 套官方旗舰模板，点卡片右上角爱心即可收藏常用皮肤。'
              : tr('tpl.emptyDesc', { total: ALL_ENTRIES.length })
          }
          action={
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                setTab('official')
                resetFilters()
              }}
            >
              {tr('tpl.emptyAction')}
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-5 gap-y-7">
          {shown.map(([id, t], idx) => {
            const isFav = favSet.has(id)
            const tags = cleanCardTags(t.tags ?? [], 2)
            const st = stats[id]
            return (
              <div key={id} className="group">
                <div
                  className="relative rounded-[var(--radius-xl)] p-4 pb-3 border-[1.5px] border-transparent group-hover:border-[var(--brand-ring)] transition-colors cursor-pointer"
                  style={{ backgroundColor: STAGE_VARS[idx % STAGE_VARS.length] }}
                >
                  <button
                    type="button"
                    aria-label={`预览模板 ${t.name}`}
                    onClick={() => void openPreview(id)}
                    onMouseEnter={() => warmTemplate(id, t.slug)}
                    onFocus={() => warmTemplate(id, t.slug)}
                    className="w-full block text-left cursor-pointer"
                  >
                    <ResumeThumb src={coverImgSrc(id, t.slug)} alt={t.name} eager={idx < 8} />
                  </button>

                  {(t.pages ?? 1) >= 2 && (
                    <span className="absolute top-2.5 left-2.5 pointer-events-none px-1.5 py-0.5 rounded-[var(--radius-sm)] bg-[var(--surface-card)]/95 border border-[var(--border-default)] font-studio-mono text-[10.5px] font-semibold text-[var(--ink-primary)]">
                      {t.pages ?? 1} {(locale !== 'zh' && locale !== 'zh-TW') ? 'Pages' : '页'}
                    </span>
                  )}

                  <button
                    type="button"
                    aria-label={isFav ? `取消收藏 ${t.name}` : `收藏模板 ${t.name}`}
                    aria-pressed={isFav}
                    onClick={e => {
                      e.stopPropagation()
                      void toggleFav(id)
                    }}
                    className={`absolute top-2.5 right-2.5 h-7 w-7 rounded-[var(--radius-md)] border flex items-center justify-center cursor-pointer transition-colors ${
                      isFav
                        ? 'bg-[var(--status-danger-bg)] text-[var(--status-danger-fg)] border-[var(--status-danger-border)]'
                        : 'bg-[var(--surface-card)] text-[var(--ink-secondary)] border-[var(--border-default)] opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100 hover:text-[var(--status-danger-fg)]'
                    }`}
                  >
                    <Icon name={isFav ? 'heart-filled' : 'heart'} size={13.5} />
                  </button>
                </div>

                <div className="mt-2.5 space-y-1.5">
                  <div className="font-semibold text-[13px] leading-snug text-[var(--ink-primary)] line-clamp-2 sm:truncate">
                    {!isZh && t.nameEn ? t.nameEn : t.name}
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      {t.lang !== defaultLang && (
                        <span className="font-studio-mono text-[10.5px] font-semibold px-1.5 py-0.5 rounded-[var(--radius-sm)] bg-[var(--accent-soft)] text-[var(--accent-fg)] shrink-0">
                          {LANG_LABEL_MAP[t.lang] ?? t.lang.toUpperCase()}
                        </span>
                      )}
                      <span className="text-[11px] px-1.5 py-0.5 rounded-[var(--radius-sm)] bg-[var(--surface-subtle)] text-[var(--ink-secondary)] truncate">
                        {!isZh
                          ? (INDUSTRY_EN_MAP[t.industry ?? ''] || STYLE_EN_MAP[t.style ?? ''] || 'ATS Clean')
                          : (tags[0] || '通用版式')}
                      </span>
                      {st && st.uses > 0 && (
                        <span className="font-studio-mono text-[10.5px] text-[var(--ink-muted)] shrink-0">
                          {st.uses} {(locale !== 'zh' && locale !== 'zh-TW') ? (st.uses === 1 ? 'use' : 'uses') : '用'}
                        </span>
                      )}
                    </div>
                    <Button
                      variant="accent"
                      size="sm"
                      className="shrink-0"
                      onMouseEnter={() => warmTemplate(id, t.slug)}
                      onClick={() => pickOfficial(id)}
                    >
                      {tr('tpl.use')}
                    </Button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* 模板预览 Dialog（Base UI + 点阵画布 + 零闪烁切换 + 键盘 ↑/↓ 切换） */}
      <Dialog
        open={dialogOpen}
        onClose={closePreview}
        title={pvMeta ? (locale === 'en' && pvMeta.nameEn ? pvMeta.nameEn : pvMeta.name) : activeId ?? '模板预览'}
        description={
          pvMeta
            ? [
                LANG_LABEL_MAP[pvMeta.lang],
                `${pvMeta.pages ?? 1}${(locale !== 'zh' && locale !== 'zh-TW') ? 'P' : ' 页'}`,
                pvMeta.defaultPaper === 'letter' ? 'US Letter' : 'A4',
                ...cleanCardTags(pvMeta.tags ?? [], 3),
              ].join(' · ')
            : undefined
        }
        size="xl"
        bodyClassName="p-0 flex min-h-0"
        headerExtra={
          activeId ? (
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                icon={pvIsFav ? 'heart-filled' : 'heart'}
                onClick={() => void toggleFav(activeId)}
              >
                <span className="hidden sm:inline">{pvIsFav ? tr('tpl.favorited') : tr('tpl.favorite')}</span>
              </Button>
              <Button
                variant="primary"
                size="sm"
                iconRight="arrow-right"
                onClick={() => {
                  const picked = activeId
                  closePreview()
                  pickOfficial(picked)
                }}
              >
                {tr('tpl.useThis')}
              </Button>
            </div>
          ) : null
        }
      >
        {dialogOpen && (
          <>
            <aside
              aria-label="当前筛选模板列表"
              className="hidden md:flex flex-col w-52 shrink-0 border-r border-[var(--border-default)] bg-[var(--surface-card)]"
            >
              <div className="px-3 py-2 border-b border-[var(--border-default)] text-[11px] font-medium text-[var(--ink-muted)] flex items-center justify-between">
                <span>{tr('tpl.currentList', { count: shown.length })}</span>
                <span className="font-studio-mono">↑ / ↓</span>
              </div>
              <div className="flex-1 overflow-y-auto p-2 space-y-0.5">
                {shown.map(([id, t]) => {
                  const active = id === activeId
                  return (
                    <button
                      key={id}
                      ref={active ? activeItemRef : undefined}
                      type="button"
                      onMouseEnter={() => warmTemplate(id, t.slug)}
                      onClick={() => void openPreview(id)}
                      className={`w-full text-left px-2.5 py-2 rounded-[var(--radius-md)] text-xs cursor-pointer transition-colors ${
                        active
                          ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)] font-semibold'
                          : 'text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)]'
                      }`}
                    >
                      <div className="truncate">{locale === 'en' && t.nameEn ? t.nameEn : t.name}</div>
                      <div
                        className={`text-[11px] truncate mt-0.5 ${
                          active ? 'text-[var(--accent-fg)]/80' : 'text-[var(--ink-muted)]'
                        }`}
                      >
                        {cleanCardTags(t.tags ?? [], 2).join(' · ') || id}
                      </div>
                    </button>
                  )
                })}
              </div>
            </aside>

            <div ref={bodyRef} className="relative flex-1 min-w-0 overflow-auto canvas-stage">
              {pvSwitching && pv && (
                <div className="sticky top-2 z-20 mx-auto w-fit px-2.5 py-1 rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--surface-card)] text-[11px] text-[var(--ink-secondary)] pointer-events-none">
                  {tr('tpl.switchingCss')}
                </div>
              )}
              {!pv ? (
                <PreviewSkeleton />
              ) : (
                <Suspense fallback={<PreviewSkeleton />}>
                  <PreviewPane
                    md={pv.seed.content ?? ''}
                    skinCss={skinHref(pv.seed.slug ?? `cv-${pv.id}`)}
                    seed={pv.seed}
                    opts={{ zoom }}
                    targetPages={CATALOG_MAP[pv.id]?.pages ?? null}
                    templateName={CATALOG_MAP[pv.id]?.name}
                  />
                </Suspense>
              )}
            </div>
          </>
        )}
      </Dialog>
    </div>
  )
}
