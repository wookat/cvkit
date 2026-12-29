// 旗舰模板社区：官方旗舰 · 社区原创皮肤 · 我的收藏 | 地区自适应排序 + 三级诚实 ATS 徽章 + 原生语种标题
import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { detectRegionProfile, readEdgeGeoCountry, type RegionSortPolicy } from '../../../../shared/localeRegion'
import {
  DEFAULT_TEMPLATE_ID,
  getLocalizedTemplateName,
  getTemplateAtsTier,
  type AtsTier,
  type TemplateLang,
} from '../../../../shared/templateCatalogMeta'
import type { CommunityTemplateItem, TemplateStatEntry } from '../../../../shared/types'
import { useFeedback } from '../../components/Feedback'
import QuickImportButton from '../../components/QuickImportButton'
import ResumeThumb from '../../components/ResumeThumb'
import { api } from '../../core/api/client'
import { useI18n, type I18nKey } from '../../core/i18n'
import { useRepo } from '../../core/useRepo'
import { WORKSPACE_COPY } from '../../core/workspaceCopy'
import { Badge, Button, Dialog, EmptyState, Icon, Popover, SearchInput, Select, Skeleton, Tabs } from '../../design-system'
import { CATALOG_MAP, coverImgSrc, skinHref, SORTED_CATALOG_ENTRIES, type CatalogEntry } from '../resume/composer'
import { getCachedSkinBundle, loadSkinBundle, preloadBaseCss, preloadSkinBundle } from '../resume/cssCache'
import { loadTemplateSeed, type TemplateSeed } from '../resume/useTemplateSeed'
import { buildAffinityProfile, recordTemplateSignal } from './affinity'
import {
  cleanCardTags,
  getLayoutFamily,
  INDUSTRY_AXES,
  LAYOUT_FAMILY_IDS,
  matchCatalogEntry,
  resolveScenarioGroup,
  SCENARIO_AXES,
  SCENARIO_PRESETS,
  sortTemplates,
  STYLE_AXES,
  TEMPLATE_LANGUAGES,
  type LayoutFamilyId,
  type ScenarioPreset,
  type TemplateFilterState,
  type TemplateSortMode,
} from './taxonomy'

export interface GalleryFilterState extends TemplateFilterState {
  atsTier?: AtsTier
  newGrad?: boolean
  ukAu2Page?: boolean
  visualSidebar?: boolean
}

export interface GalleryQuickPreset {
  id: string
  labelZh: string
  labelEn: string
  filter: GalleryFilterState
}

function stripInternalLangPrefix(name: string): string {
  return name.replace(/^(?:EN|JP|JA|KR|KO|DE|FR|CN|DACH)\s+/i, '').trim()
}

export function getLocalizedTplTitle(meta: CatalogEntry, locale: string): string {
  const raw = getLocalizedTemplateName(meta, locale)
  const loc = (locale || 'en').toLowerCase()
  if (loc === 'zh' || loc.startsWith('zh-')) return raw
  return stripInternalLangPrefix(raw)
}

export function getAtsBadgeSpec(
  tier: AtsTier,
  isZh: boolean,
): { label: string; shortLabel: string; className: string } {
  if (tier === 'strict') {
    return {
      label: isZh ? 'ATS 严苛单栏' : 'ATS-Strict',
      shortLabel: isZh ? 'ATS 严苛单栏' : 'ATS-Strict',
      className:
        'bg-[var(--status-success-bg)] text-[var(--status-success-fg)] border border-[var(--status-success-border)]',
    }
  }
  if (tier === 'visual') {
    return {
      label: isZh ? '视觉直投（支持一源双生）' : 'Visual · Dual ATS Export',
      shortLabel: isZh ? '视觉直投（支持一源双生）' : 'Visual · Dual ATS Export',
      className:
        'bg-[var(--status-warning-bg)] text-[var(--status-warning-fg)] border border-[var(--status-warning-border)]',
    }
  }
  return {
    label: isZh ? 'ATS 兼容' : 'ATS-Friendly',
    shortLabel: isZh ? 'ATS 兼容' : 'ATS-Friendly',
    className: 'bg-[var(--accent-soft)] text-[var(--accent-fg)] border border-transparent',
  }
}

export function matchGalleryFilter(
  id: string,
  meta: CatalogEntry,
  filter: GalleryFilterState,
): boolean {
  if (!matchCatalogEntry(meta, filter)) return false
  if (filter.atsTier && getTemplateAtsTier(meta) !== filter.atsTier) return false
  if (filter.newGrad) {
    const sg = resolveScenarioGroup(meta)
    const isGradLike =
      sg === 'campus-intern' ||
      sg === 'grad-school' ||
      /new_grad|intern|master|grad|campus|fellowship|mba/i.test(
        `${id} ${meta.nameEn ?? ''} ${meta.scenarioId ?? ''}`,
      )
    if (!isGradLike) return false
  }
  if (filter.ukAu2Page) {
    const isUkAu =
      meta.defaultPaper === 'a4' &&
      ((meta.pages ?? 1) >= 2 || /_uk_|_au_|london/i.test(`${id} ${meta.nameEn ?? ''}`))
    if (!isUkAu) return false
  }
  if (filter.visualSidebar) {
    const isVisual = getTemplateAtsTier(meta) === 'visual' || getLayoutFamily(meta.archetype) === 'sidebar'
    if (!isVisual) return false
  }
  return true
}

export function sortGalleryTemplatesByRegion<T extends readonly [string, CatalogEntry]>(
  entries: ReadonlyArray<T>,
  policy: RegionSortPolicy,
  stats: Readonly<Record<string, TemplateStatEntry>> = {},
  preferredLang?: TemplateLang,
  preferredPaper?: 'a4' | 'letter',
): T[] {
  const list = [...entries]
  const baseScore = (id: string, meta: CatalogEntry) =>
    (meta.recommendWeight ?? 80) + Math.min(8, Math.log1p(stats[id]?.uses ?? 0))

  if (policy === 'strict-ats-first') {
    const rankBucket = (meta: CatalogEntry): number => {
      const tier = getTemplateAtsTier(meta)
      const isSingle = getLayoutFamily(meta.archetype) === 'classic-single'
      if (tier === 'strict' && !meta.hasPhoto && isSingle) return 0
      if (tier === 'strict' && !meta.hasPhoto) return 1
      if (tier === 'compatible' && !meta.hasPhoto) return 2
      if (tier !== 'visual') return 3
      return 4
    }
    list.sort((a, b) => {
      const ba = rankBucket(a[1])
      const bb = rankBucket(b[1])
      if (ba !== bb) return ba - bb
      const pa = preferredPaper && a[1].defaultPaper === preferredPaper ? 3 : 0
      const pb = preferredPaper && b[1].defaultPaper === preferredPaper ? 3 : 0
      const sa = baseScore(a[0], a[1]) + pa
      const sb = baseScore(b[0], b[1]) + pb
      if (Math.abs(sb - sa) > 1e-6) return sb - sa
      return a[0].localeCompare(b[0])
    })
    return list
  }

  if (policy === 'native-first') {
    const rankNative = (meta: CatalogEntry): number => {
      const matchesLang = Boolean(preferredLang && meta.lang === preferredLang)
      const compliant = !(meta.archetype === 'jp-shokumu' && meta.hasPhoto)
      if (matchesLang && compliant) return 0
      if (matchesLang) return 1
      if (compliant) return 2
      return 3
    }
    list.sort((a, b) => {
      const ra = rankNative(a[1])
      const rb = rankNative(b[1])
      if (ra !== rb) return ra - rb
      const sa = baseScore(a[0], a[1])
      const sb = baseScore(b[0], b[1])
      if (Math.abs(sb - sa) > 1e-6) return sb - sa
      return a[0].localeCompare(b[0])
    })
    return list
  }

  // balanced-visual (CN / HK-TW-SG / EU): keep high-craft structural & classic single-column balanced
  list.sort((a, b) => {
    const sa = baseScore(a[0], a[1])
    const sb = baseScore(b[0], b[1])
    if (Math.abs(sb - sa) > 1e-6) return sb - sa
    return a[0].localeCompare(b[0])
  })
  return list
}

function getLocalizedTplTags(
  meta: CatalogEntry,
  isZh: boolean,
  layoutLabels: Readonly<Record<LayoutFamilyId, string>>,
  max = 3,
): string[] {
  if (isZh) return cleanCardTags(meta.tags ?? [], max)
  if (meta.tagsLocal && meta.tagsLocal.length > 0) {
    return meta.tagsLocal.slice(0, max)
  }
  const out: string[] = []
  const layoutLbl = layoutLabels[getLayoutFamily(meta.archetype)]
  if (layoutLbl) out.push(layoutLbl)
  const indLbl = INDUSTRY_EN_MAP[meta.industry ?? '']
  if (indLbl && !out.includes(indLbl)) out.push(indLbl)
  const styleLbl = STYLE_EN_MAP[meta.style ?? '']
  if (styleLbl && !out.includes(styleLbl)) out.push(styleLbl)
  return out.slice(0, max)
}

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

export const GLOBAL_QUICK_PRESETS: ReadonlyArray<GalleryQuickPreset> = [
  {
    id: 'ats-single',
    labelZh: 'ATS 严苛单栏',
    labelEn: 'ATS Single-Column',
    filter: { atsTier: 'strict', layout: 'classic-single' },
  },
  { id: 'new-grad', labelZh: '应届与实习', labelEn: 'New Grad & Intern', filter: { newGrad: true } },
  { id: 'us-letter', labelZh: 'US Letter', labelEn: 'US Letter', filter: { letterOnly: true } },
  { id: 'uk-au-2p', labelZh: '英澳 2 页 CV', labelEn: 'UK / AU 2-Page', filter: { ukAu2Page: true } },
  { id: 'sidebar', labelZh: '视觉与双栏', labelEn: 'Visual & Sidebar', filter: { visualSidebar: true } },
  { id: 'tech', labelZh: '技术研发', labelEn: 'Tech & Eng', filter: { industry: 'tech-ai' } },
  { id: 'finance', labelZh: '金融与咨询', labelEn: 'Finance & Consulting', filter: { industry: 'finance-biz' } },
  { id: 'phd', labelZh: '学术与申博', labelEn: 'PhD & Academic', filter: { scenarioGroup: 'phd-academic' } },
  { id: 'licensed', labelZh: '持证专技', labelEn: 'Licensed Pros', filter: { scenarioGroup: 'licensed-pro' } },
  { id: 'exec', labelZh: '高管与管理', labelEn: 'Executive', filter: { scenarioGroup: 'executive' } },
]

const ZH_EXTRA_PRESETS: ReadonlyArray<GalleryQuickPreset> = [
  { id: 'licensed', labelZh: '持证专技（医护/律师/CPA）', labelEn: 'Licensed Pros', filter: { scenarioGroup: 'licensed-pro' } },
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
  const wc = WORKSPACE_COPY[locale] ?? WORKSPACE_COPY.en
  const isMainlandZh = locale === 'zh'

  const regionProfile = useMemo(
    () => detectRegionProfile(typeof navigator !== 'undefined' ? navigator.language : '', locale, readEdgeGeoCountry()),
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
  const [filter, setFilter] = useState<GalleryFilterState>({ lang: defaultLang })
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
      .catch(async () => {
        const res = await fetch('/api/community/templates', { credentials: 'same-origin' })
        return res.ok ? ((await res.json()) as CommunityTemplateItem[]) : []
      })
      .then(list => {
        if (Array.isArray(list)) setCommunityTpls(list)
      })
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
      if (!matchGalleryFilter(id, t, filter)) return false
      if (!query) return true
      return (
        t.name.toLowerCase().includes(query) ||
        (t.nameEn ?? '').toLowerCase().includes(query) ||
        (t.nameLocal ?? '').toLowerCase().includes(query) ||
        id.toLowerCase().includes(query) ||
        (t.scenarioId ?? '').toLowerCase().includes(query) ||
        (t.desc ?? '').toLowerCase().includes(query) ||
        (t.descEn ?? '').toLowerCase().includes(query) ||
        (t.tags ?? []).some(x => x.toLowerCase().includes(query)) ||
        (t.tagsLocal ?? []).some(x => x.toLowerCase().includes(query))
      )
    })
    if (sortMode === 'recommended') {
      return sortGalleryTemplatesByRegion(
        filtered,
        regionProfile.regionSortPolicy,
        stats,
        regionProfile.preferredTemplateLang,
        regionProfile.defaultPaper,
      )
    }
    return sortTemplates(filtered, sortMode, stats, affinity, browserLang)
  }, [
    tab,
    favSet,
    filter,
    q,
    sortMode,
    regionProfile.regionSortPolicy,
    regionProfile.preferredTemplateLang,
    regionProfile.defaultPaper,
    stats,
    affinity,
    browserLang,
  ])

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
      filter.layout ||
      filter.atsTier ||
      filter.newGrad ||
      filter.ukAu2Page ||
      filter.visualSidebar ||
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

  const applyScenario = (preset: ScenarioPreset | GalleryQuickPreset) => {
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
  const visiblePresets: ReadonlyArray<GalleryQuickPreset> = useMemo(
    () =>
      isMainlandZh
        ? [...SCENARIO_PRESETS.filter(p => p.id !== 'global-ja' && p.id !== 'global-ko'), ...ZH_EXTRA_PRESETS]
        : GLOBAL_QUICK_PRESETS,
    [isMainlandZh],
  )
  const visibleScenarioAxes = useMemo(
    () =>
      isMainlandZh
        ? SCENARIO_AXES
        : SCENARIO_AXES.filter(a => a.id !== 'public-sector' && a.id !== 'grad-school' && a.id !== 'social'),
    [isMainlandZh],
  )
  const communityTabLabel = isZh
    ? `社区原创皮肤 (${communityTpls.length})`
    : `Community Skins (${communityTpls.length})`

  const granularFilterCount =
    (filter.layout ? 1 : 0) +
    (filter.atsTier ? 1 : 0) +
    (filter.scenarioGroup ? 1 : 0) +
    (filter.industry ? 1 : 0) +
    (filter.style ? 1 : 0) +
    (filter.withPhoto ? 1 : 0) +
    (filter.multiPage ? 1 : 0) +
    (filter.letterOnly ? 1 : 0) +
    (filter.lang && filter.lang !== defaultLang ? 1 : 0)

  return (
    <div className="max-w-[1360px] 2xl:max-w-[1520px] mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7 space-y-5 sm:space-y-6">
      {/* 极简呼吸感页头：标题与副标题在左，导入 + 搜索胶囊在右 */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-3.5 sm:gap-4">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-[20px] sm:text-[24px] font-semibold tracking-normal text-[var(--ink-primary)]">
              {tr('tpl.title')}
            </h1>
            <Badge tone="accent" size="md" className="font-studio-mono">
              {tab === 'community' ? `${shownCommunity.length} / ${communityTpls.length}` : `${shown.length}`}
            </Badge>
          </div>
          <p className="text-[13px] sm:text-[13.5px] text-[var(--ink-secondary)]">{tr('tpl.subtitle')}</p>
        </div>

        <div className="flex items-center gap-2 sm:gap-2.5 flex-wrap sm:flex-nowrap w-full md:w-auto">
          {onOpenResume && <QuickImportButton variant="secondary" size="md" onImported={onOpenResume} />}
          <SearchInput
            value={q}
            onChange={val => {
              setActiveScenario('')
              setQ(val)
            }}
            ariaLabel={tr('tpl.searchPlaceholder')}
            placeholder={tr('tpl.searchPlaceholder')}
            className="flex-1 sm:flex-none sm:w-64 min-w-[180px]"
          />
        </div>
      </div>

      {/* 单行清爽场景筛选 + 频道切换 + 右侧「排序 + 更多筛选」弹出层（390px 零横向溢出） */}
      <div className="space-y-3 pb-4 border-b border-[var(--border-default)]">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          {tab === 'community' ? (
            <div className="max-w-full overflow-x-auto no-scrollbar">
              <Tabs
                ariaLabel={tr('tpl.title')}
                value={tab}
                onChange={v => {
                  setActiveScenario('')
                  setTab(v)
                }}
                options={[
                  { value: 'official', label: tr('tpl.tabOfficial', { count: officialDefaultCount }) },
                  { value: 'community', label: communityTabLabel },
                  { value: 'favorites', label: tr('tpl.tabFavorites', { count: favs.length }) },
                ]}
              />
            </div>
          ) : (
            <div className="flex items-center gap-1.5 flex-nowrap overflow-x-auto no-scrollbar md:flex-wrap min-w-0 w-full xl:w-auto pb-1 md:pb-0 -mx-1 px-1">
              <button
                type="button"
                aria-pressed={!activeScenario && !hasFilter}
                onClick={resetFilters}
                className={`h-8 px-3.5 rounded-full text-[13px] sm:text-[13.5px] cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                  !activeScenario && !hasFilter
                    ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)] font-medium'
                    : 'bg-transparent text-[var(--ink-secondary)] hover:bg-[var(--surface-sky)] hover:text-[var(--ink-primary)]'
                }`}
              >
                {tr('tpl.all')}
              </button>
              {visiblePresets.map(preset => {
                const selected = activeScenario === preset.id
                const presetLabel = isMainlandZh ? preset.labelZh : preset.labelEn
                return (
                  <button
                    key={preset.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => applyScenario(preset)}
                    className={`h-8 px-3.5 rounded-full text-[13px] sm:text-[13.5px] cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                      selected
                        ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)] font-medium'
                        : 'bg-transparent text-[var(--ink-secondary)] hover:bg-[var(--surface-sky)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    {presetLabel}
                  </button>
                )
              })}
            </div>
          )}

          {/* 右侧：频道切换 / 排序下拉 / 更多精细筛选 Popover（移动端折行自适应，零溢出） */}
          <div className="flex items-center gap-2 flex-wrap w-full xl:w-auto justify-between sm:justify-end min-w-0">
            {tab !== 'community' && (
              <div className="max-w-full overflow-x-auto no-scrollbar">
                <Tabs
                  size="sm"
                  ariaLabel={tr('tpl.title')}
                  value={tab}
                  onChange={v => {
                    setActiveScenario('')
                    setTab(v)
                  }}
                  options={[
                    { value: 'official', label: tr('tpl.tabOfficial', { count: officialDefaultCount }) },
                    { value: 'community', label: communityTabLabel },
                    { value: 'favorites', label: tr('tpl.tabFavorites', { count: favs.length }) },
                  ]}
                />
              </div>
            )}

            <div className="flex items-center gap-2 flex-wrap min-w-0">
              {tab !== 'community' && (
                <Select
                  ariaLabel={tr('tpl.sortLabel')}
                  controlSize="sm"
                  wrapperClassName="w-[144px] sm:w-[156px]"
                  className="rounded-full"
                  value={sortMode}
                  onValueChange={v => setSortMode(v as TemplateSortMode)}
                  options={SORT_OPTIONS.map(opt => ({ value: opt.value, label: tr(opt.labelKey) }))}
                />
              )}

              {tab !== 'community' && (
                <Popover
                  align="right"
                  mobileSheet
                  panelClassName="w-[min(560px,92vw)] max-h-[min(74vh,560px)] overflow-y-auto p-4 sm:p-5 space-y-4"
                  trigger={({ open, toggle }) => (
                    <Button
                      variant={open || granularFilterCount > 0 ? 'accent' : 'secondary'}
                      size="sm"
                      icon="sliders"
                      aria-expanded={open}
                      onClick={toggle}
                    >
                      <span>{wc.common.moreFilters}</span>
                      {granularFilterCount > 0 && (
                        <span className="font-studio-mono text-[11px] px-1.5 py-0.2 rounded-full bg-[var(--action-primary-bg)] text-white">
                          {granularFilterCount}
                        </span>
                      )}
                    </Button>
                  )}
                >
                  {close => (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[var(--border-default)]">
                        <span className="text-[13.5px] font-semibold text-[var(--ink-primary)]">
                          {wc.common.refineTemplates}
                        </span>
                        <div className="flex items-center gap-2">
                          {hasFilter && (
                            <Button variant="ghost" size="xs" onClick={resetFilters}>
                              {tr('tpl.clearFilter')}
                            </Button>
                          )}
                          <Button variant="ghost" size="xs" icon="x" onClick={close} aria-label={wc.common.close} />
                        </div>
                      </div>

                    {/* ATS 兼容等级 */}
                    <div className="space-y-1.5">
                      <div className="text-[12px] font-medium text-[var(--ink-muted)]">
                        {isZh ? 'ATS 解析等级' : 'ATS Compatibility'}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {(['strict', 'compatible', 'visual'] as const).map(tier => {
                          const selected = filter.atsTier === tier
                          const badge = getAtsBadgeSpec(tier, isZh)
                          return (
                            <button
                              key={tier}
                              type="button"
                              onClick={() => {
                                setActiveScenario('')
                                setFilter(prev => ({ ...prev, atsTier: selected ? undefined : tier }))
                              }}
                              className={`h-7 px-3 rounded-full text-[12px] cursor-pointer transition-colors ${
                                selected
                                  ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)] font-medium'
                                  : 'bg-[var(--surface-card)] border border-[var(--border-default)] text-[var(--ink-secondary)] hover:border-[var(--brand-ring)]'
                              }`}
                            >
                              {badge.label}
                            </button>
                          )
                        })}
                      </div>
                    </div>

                    {/* 版式结构（双栏侧边栏 / 通栏卡片 / 瑞士德式左栏 / 时间轴 / 日韩表格 / 单栏） */}
                    <div className="space-y-1.5">
                      <div className="text-[12px] font-medium text-[var(--ink-muted)]">{wc.templates.layoutAxis}</div>
                      <div className="flex flex-wrap gap-1.5">
                        {LAYOUT_FAMILY_IDS.map((layoutId: LayoutFamilyId) => {
                          const selected = filter.layout === layoutId
                          return (
                            <button
                              key={layoutId}
                              type="button"
                              onClick={() => {
                                setActiveScenario('')
                                setFilter(prev => ({ ...prev, layout: selected ? undefined : layoutId }))
                              }}
                              className={`h-7 px-3 rounded-full text-[12px] cursor-pointer transition-colors ${
                                selected
                                  ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)] font-medium'
                                  : 'bg-[var(--surface-card)] border border-[var(--border-default)] text-[var(--ink-secondary)] hover:border-[var(--brand-ring)]'
                              }`}
                            >
                              {wc.templates.layouts[layoutId]}
                            </button>
                          )
                        })}
                      </div>
                    </div>

                    {/* 场景 */}
                    <div className="space-y-1.5">
                      <div className="text-[12px] font-medium text-[var(--ink-muted)]">{tr('tpl.axisScenario')}</div>
                      <div className="flex flex-wrap gap-1.5">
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
                              className={`h-7 px-3 rounded-full text-[12px] cursor-pointer transition-colors ${
                                selected
                                  ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)] font-medium'
                                  : 'bg-[var(--surface-card)] border border-[var(--border-default)] text-[var(--ink-secondary)] hover:border-[var(--brand-ring)]'
                              }`}
                            >
                              {!isZh ? opt.labelEn : opt.label}
                            </button>
                          )
                        })}
                      </div>
                    </div>

                    {/* 行业 */}
                    <div className="space-y-1.5">
                      <div className="text-[12px] font-medium text-[var(--ink-muted)]">{tr('tpl.axisIndustry')}</div>
                      <div className="flex flex-wrap gap-1.5">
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
                              className={`h-7 px-3 rounded-full text-[12px] cursor-pointer transition-colors ${
                                selected
                                  ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)] font-medium'
                                  : 'bg-[var(--surface-card)] border border-[var(--border-default)] text-[var(--ink-secondary)] hover:border-[var(--brand-ring)]'
                              }`}
                            >
                              {!isZh ? opt.labelEn : opt.label}
                            </button>
                          )
                        })}
                      </div>
                    </div>

                    {/* 风格与版式属性 */}
                    <div className="space-y-1.5">
                      <div className="text-[12px] font-medium text-[var(--ink-muted)]">{tr('tpl.axisStyle')}</div>
                      <div className="flex flex-wrap gap-1.5">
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
                              className={`h-7 px-3 rounded-full text-[12px] cursor-pointer transition-colors ${
                                selected
                                  ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)] font-medium'
                                  : 'bg-[var(--surface-card)] border border-[var(--border-default)] text-[var(--ink-secondary)] hover:border-[var(--brand-ring)]'
                              }`}
                            >
                              {!isZh ? opt.labelEn : opt.label}
                            </button>
                          )
                        })}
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
                              className={`h-7 px-3 rounded-full text-[12px] cursor-pointer transition-colors ${
                                active
                                  ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)] font-medium'
                                  : 'bg-[var(--surface-card)] border border-[var(--border-default)] text-[var(--ink-secondary)] hover:border-[var(--brand-ring)]'
                              }`}
                            >
                              {tr(labelKey)}
                            </button>
                          )
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </Popover>
            )}

            {hasFilter && (
              <Button variant="ghost" size="sm" onClick={resetFilters}>
                {tr('tpl.clearFilter')}
              </Button>
            )}
            </div>
          </div>
        </div>
      </div>

      {/* 自适应 1→2→3→4→5 列柔和色块舞台（社区原创 / 官方旗舰 / 我的收藏 · 零投影 · 100% 真实 WebP 封面） */}
      {tab === 'community' ? (
        !shownCommunity.length ? (
          <EmptyState
            icon="palette"
            title={communityTpls.length ? tr('tpl.emptyTitle') : wc.templates.noCommunity}
            description={tr('tpl.emptyDesc', { total: ALL_ENTRIES.length })}
            action={
              <Button variant="primary" size="sm" onClick={() => pickOfficial(DEFAULT_TEMPLATE_ID)}>
                {tr('tpl.emptyAction')}
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 min-[360px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-x-3.5 sm:gap-x-5 lg:gap-x-6 gap-y-5 sm:gap-y-7">
            {shownCommunity.map((item, idx) => {
              const baseMeta = CATALOG_MAP[item.baseTemplateId] ?? CATALOG_MAP[DEFAULT_TEMPLATE_ID]
              const baseId = CATALOG_MAP[item.baseTemplateId] ? item.baseTemplateId : DEFAULT_TEMPLATE_ID
              return (
                <div key={item.id} className="group">
                  <div
                    className="relative rounded-[var(--radius-xl)] p-2.5 sm:p-4 pb-2 sm:pb-3 border-[1.5px] border-transparent group-hover:border-[var(--brand-ring)] transition-colors"
                    style={{ backgroundColor: STAGE_VARS[idx % STAGE_VARS.length] }}
                  >
                    <button
                      type="button"
                      aria-label={isZh ? `使用社区原创皮肤 ${item.name}` : `Use community skin ${item.name}`}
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
                        {item.customCss
                          ? isZh
                            ? '自定义 CSS'
                            : 'Custom CSS'
                          : isZh
                            ? '社区皮肤'
                            : 'Community Skin'}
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
                          <span className="font-studio-mono shrink-0">
                            {item.usesCount} {wc.common.usesUnit}
                          </span>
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
          title={tab === 'favorites' && !favs.length ? wc.templates.noFavorites : tr('tpl.emptyTitle')}
          description={
            tab === 'favorites' && !favs.length
              ? wc.templates.noFavoritesDesc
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
        <div className="grid grid-cols-1 min-[360px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-x-3.5 sm:gap-x-5 lg:gap-x-6 gap-y-5 sm:gap-y-7">
          {shown.map(([id, t], idx) => {
            const isFav = favSet.has(id)
            const tags = getLocalizedTplTags(t, isZh, wc.templates.layouts, 2)
            const displayName = getLocalizedTplTitle(t, locale)
            const atsTier = getTemplateAtsTier(t)
            const atsBadge = getAtsBadgeSpec(atsTier, isZh)
            const st = stats[id]
            return (
              <div key={id} className="group">
                <div
                  className="relative rounded-[var(--radius-xl)] p-2.5 sm:p-4 pb-2 sm:pb-3 border-[1.5px] border-transparent group-hover:border-[var(--brand-ring)] transition-colors cursor-pointer"
                  style={{ backgroundColor: STAGE_VARS[idx % STAGE_VARS.length] }}
                >
                  <button
                    type="button"
                    aria-label={isZh ? `预览 ${displayName}` : `Preview ${displayName}`}
                    onClick={() => void openPreview(id)}
                    onMouseEnter={() => warmTemplate(id, t.slug)}
                    onFocus={() => warmTemplate(id, t.slug)}
                    className="w-full block text-left cursor-pointer"
                  >
                    <ResumeThumb src={coverImgSrc(id, t.slug)} alt={displayName} eager={idx < 8} />
                  </button>

                  {(t.pages ?? 1) >= 2 && (
                    <span className="absolute top-2 left-2 sm:top-2.5 sm:left-2.5 pointer-events-none px-1.5 py-0.5 rounded-[var(--radius-sm)] bg-[var(--surface-card)]/95 border border-[var(--border-default)] font-studio-mono text-[10.5px] font-semibold text-[var(--ink-primary)]">
                      {t.pages ?? 1} {wc.common.pagesUnit}
                    </span>
                  )}

                  <button
                    type="button"
                    aria-label={
                      isZh
                        ? isFav
                          ? `取消收藏 ${displayName}`
                          : `收藏模板 ${displayName}`
                        : `${isFav ? tr('tpl.favorited') : tr('tpl.favorite')} ${displayName}`
                    }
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
                    {displayName}
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                      <span
                        data-ats-tier={atsTier}
                        title={atsBadge.label}
                        className={`text-[10.5px] font-medium px-1.5 py-0.5 rounded-[var(--radius-sm)] truncate max-w-[168px] ${atsBadge.className}`}
                      >
                        {atsBadge.shortLabel}
                      </span>
                      {t.lang !== defaultLang && (
                        <span className="font-studio-mono text-[10.5px] font-semibold px-1.5 py-0.5 rounded-[var(--radius-sm)] bg-[var(--accent-soft)] text-[var(--accent-fg)] shrink-0">
                          {LANG_LABEL_MAP[t.lang] ?? t.lang.toUpperCase()}
                        </span>
                      )}
                      {tags[0] && (
                        <span className="hidden sm:inline text-[11px] px-1.5 py-0.5 rounded-[var(--radius-sm)] bg-[var(--surface-subtle)] text-[var(--ink-secondary)] truncate max-w-[110px]">
                          {tags[0]}
                        </span>
                      )}
                      {st && st.uses > 0 && (
                        <span className="hidden xl:inline font-studio-mono text-[10.5px] text-[var(--ink-muted)] shrink-0">
                          {st.uses} {wc.common.usesUnit}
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
        title={pvMeta ? getLocalizedTplTitle(pvMeta, locale) : activeId ?? tr('tpl.title')}
        description={
          pvMeta
            ? [
                getAtsBadgeSpec(getTemplateAtsTier(pvMeta), isZh).label,
                LANG_LABEL_MAP[pvMeta.lang],
                `${pvMeta.pages ?? 1}${!isZh ? 'P' : ' 页'}`,
                pvMeta.defaultPaper === 'letter' ? 'US Letter' : 'A4',
                ...getLocalizedTplTags(pvMeta, isZh, wc.templates.layouts, 2),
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
              aria-label={isZh ? '当前筛选模板列表' : tr('tpl.title')}
              className="hidden md:flex flex-col w-52 shrink-0 border-r border-[var(--border-default)] bg-[var(--surface-card)]"
            >
              <div className="px-3 py-2 border-b border-[var(--border-default)] text-[11px] font-medium text-[var(--ink-muted)] flex items-center justify-between">
                <span>{tr('tpl.currentList', { count: shown.length })}</span>
                <span className="font-studio-mono">↑ / ↓</span>
              </div>
              <div className="flex-1 overflow-y-auto p-2 space-y-0.5">
                {shown.map(([id, t]) => {
                  const active = id === activeId
                  const itemTags = getLocalizedTplTags(t, isZh, wc.templates.layouts, 2)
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
                      <div className="truncate">{getLocalizedTplTitle(t, locale)}</div>
                      <div
                        className={`text-[11px] truncate mt-0.5 ${
                          active ? 'text-[var(--accent-fg)]/80' : 'text-[var(--ink-muted)]'
                        }`}
                      >
                        {itemTags.join(' · ') || id}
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
