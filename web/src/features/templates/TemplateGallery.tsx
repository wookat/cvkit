// 模板社区：Figma Community 4 列柔和色块舞台（零投影）+ 零闪烁样式预热缓存 + 点阵画布 Base UI 预览弹窗
import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useFeedback } from '../../components/Feedback'
import QuickImportButton from '../../components/QuickImportButton'
import { useI18n, type I18nKey } from '../../core/i18n'
import { useRepo } from '../../core/useRepo'
import { Badge, Button, Dialog, EmptyState, Icon, Skeleton, Tabs } from '../../design-system'
import { CATALOG_MAP, coverImgSrc, skinHref, SORTED_CATALOG_ENTRIES, type CatalogEntry } from '../resume/composer'
import { getCachedSkinBundle, loadSkinBundle, preloadBaseCss, preloadSkinBundle } from '../resume/cssCache'
import { loadTemplateSeed, type TemplateSeed } from '../resume/useTemplateSeed'
import {
  cleanCardTags,
  matchTaxonomy,
  matchTemplateMeta,
  SCENARIO_PRESETS,
  TAXONOMY_GROUPS,
  type ScenarioPreset,
  type TaxonomyFilter,
} from './taxonomy'

const PreviewPane = lazy(() => import('../resume/PreviewPane'))

const ALL_ENTRIES: ReadonlyArray<readonly [string, CatalogEntry]> = SORTED_CATALOG_ENTRIES
const FLAGSHIP_COUNT = ALL_ENTRIES.filter(([, t]) => t.tier === 'flagship').length

const LANG_OPTIONS: ReadonlyArray<{ value: 'all' | 'zh' | 'en' | 'bilingual'; labelKey: I18nKey }> = [
  { value: 'all', labelKey: 'tpl.langAll' },
  { value: 'zh', labelKey: 'tpl.langZh' },
  { value: 'en', labelKey: 'tpl.langEn' },
  { value: 'bilingual', labelKey: 'tpl.langBilingual' },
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
  onOpenResume,
}: {
  onPick: (id: string) => void
  onOpenResume?: (resumeId: string) => void
}) {
  const repo = useRepo()
  const { toast } = useFeedback()
  const { locale, t: tr } = useI18n()

  const [favs, setFavs] = useState<string[]>([])
  const [onlyFav, setOnlyFav] = useState(false)
  const [tier, setTier] = useState<'all' | 'flagship'>('all')
  const [langFilter, setLangFilter] = useState<'all' | 'zh' | 'en' | 'bilingual'>('all')
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState<TaxonomyFilter>({})
  const [activeScenario, setActiveScenario] = useState<string>('')
  const [pvTargetId, setPvTargetId] = useState<string | null>(null)
  const [pv, setPv] = useState<{ id: string; seed: TemplateSeed } | null>(null)
  const [pvSwitching, setPvSwitching] = useState(false)
  const pvReqRef = useRef(0)
  const bodyRef = useRef<HTMLDivElement>(null)
  const activeItemRef = useRef<HTMLButtonElement>(null)
  const [zoom, setZoom] = useState(0.85)

  useEffect(() => {
    repo.favorites().then(setFavs).catch(() => {})
    // 进入模板社区即后台预热共享样式与预览组件分包，消除首次点击白屏与黑白样式闪烁
    void preloadBaseCss()
    void import('../resume/PreviewPane').catch(() => {})
  }, [repo])

  const favSet = useMemo(() => new Set(favs), [favs])

  const shown = useMemo(() => {
    const query = q.trim().toLowerCase()
    return ALL_ENTRIES.filter(([id, t]) => {
      if (onlyFav && !favSet.has(id)) return false
      if (!matchTemplateMeta(t, { tier, lang: langFilter })) return false
      if (!matchTaxonomy(t.tags ?? [], filter)) return false
      if (!query) return true
      return (
        t.name.toLowerCase().includes(query) ||
        id.toLowerCase().includes(query) ||
        (t.tags ?? []).some(x => x.toLowerCase().includes(query))
      )
    })
  }, [onlyFav, favSet, tier, langFilter, filter, q])

  const hasFilter = Boolean(
    onlyFav || tier !== 'all' || langFilter !== 'all' || q.trim() || filter.stage || filter.role || filter.style,
  )

  const warmTemplate = useCallback((id: string, slug?: string) => {
    void loadTemplateSeed(id).catch(() => {})
    preloadSkinBundle(skinHref(slug ?? CATALOG_MAP[id]?.slug ?? id))
  }, [])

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

      setPvTargetId(id)
      if (!isWarm) setPvSwitching(true)

      try {
        // 并行拉取模板 seed 与完整合并 CSS 包，两者同时就绪后再挂载预览，彻底杜绝无样式黑白文本闪屏
        const [seed] = await Promise.all([
          loadTemplateSeed(id),
          loadSkinBundle(cssUrl).catch(() => ''),
        ])
        // 若 seed.slug 与 catalog slug 不同，再确保真实 skinCss 也已就绪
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
        onPick(id)
      } finally {
        if (pvReqRef.current === reqId) setPvSwitching(false)
      }
    },
    [onPick, toast],
  )

  const toggleFav = async (id: string) => {
    const nextOn = !favSet.has(id)
    setFavs(prev => (nextOn ? (prev.includes(id) ? prev : [...prev, id]) : prev.filter(x => x !== id)))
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
    setOnlyFav(false)
    setTier('all')
    setLangFilter('all')
    setQ('')
    setFilter({})
    setActiveScenario('')
  }

  const applyScenario = (preset: ScenarioPreset) => {
    if (activeScenario === preset.id) {
      resetFilters()
      return
    }
    setOnlyFav(false)
    setQ('')
    setTier(preset.tier ?? 'all')
    setLangFilter(preset.lang ?? 'all')
    setFilter({ ...preset.filter })
    setActiveScenario(preset.id)
  }

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-6 space-y-5">
      {/* 标题与搜索行（去外框盒子，清爽留白） */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-[var(--border-default)]">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-[20px] sm:text-[22px] font-bold tracking-tight text-[var(--ink-primary)]">
              {tr('tpl.title')}
            </h1>
            <Badge tone="neutral" size="md" className="font-studio-mono">
              {tr('tpl.count', { shown: shown.length, total: ALL_ENTRIES.length })}
            </Badge>
          </div>
          <p className="text-xs text-[var(--ink-secondary)]">
            {tr('tpl.subtitle')}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
          {onOpenResume && <QuickImportButton variant="secondary" size="sm" onImported={onOpenResume} />}
          <Tabs
            ariaLabel="模板层级"
            value={tier}
            onChange={v => {
              setActiveScenario('')
              setTier(v)
            }}
            options={[
              { value: 'all', label: tr('tpl.tierAll', { count: ALL_ENTRIES.length }) },
              { value: 'flagship', label: tr('tpl.tierFlagship', { count: FLAGSHIP_COUNT }) },
            ]}
          />
          <button
            type="button"
            onClick={() => {
              setActiveScenario('')
              setOnlyFav(v => !v)
            }}
            className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-[var(--radius-md)] text-xs font-medium cursor-pointer transition-colors ${
              onlyFav
                ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)]'
                : 'bg-[var(--surface-subtle)] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
            }`}
          >
            <Icon
              name={onlyFav ? 'heart-filled' : 'heart'}
              size={13.5}
              className={onlyFav ? '' : 'text-[var(--status-danger-fg)]'}
            />
            <span>{tr('tpl.favorites', { count: favs.length })}</span>
          </button>

          <div className="relative flex-1 sm:flex-none sm:w-64">
            <Icon
              name="search"
              size={13.5}
              className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--ink-muted)] pointer-events-none"
            />
            <input
              type="text"
              aria-label="搜索模板名称、标签或编号"
              placeholder={tr('tpl.searchPlaceholder')}
              value={q}
              onChange={e => {
                setActiveScenario('')
                setQ(e.target.value)
              }}
              className="w-full h-8 pl-8 pr-7 rounded-[var(--radius-md)] border-[1.5px] border-transparent bg-[var(--surface-subtle)] hover:bg-[var(--surface-hover)] focus:bg-[var(--surface-card)] focus:border-[var(--brand-ring)] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] text-xs transition-colors"
            />
            {q && (
              <button
                type="button"
                aria-label="清空搜索词"
                onClick={() => setQ('')}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 h-5 w-5 rounded-[4px] flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-hover)] cursor-pointer"
              >
                <Icon name="x" size={12} />
              </button>
            )}
          </div>

          {hasFilter && (
            <Button variant="ghost" size="sm" onClick={resetFilters}>
              {tr('tpl.clearFilter')}
            </Button>
          )}
        </div>
      </div>

      {/* 一键「适合我的场景」全行业快速定位 + 无边框扁平多轴筛选 */}
      <div className="space-y-2.5 pb-1">
        <div className="flex items-center gap-2 min-w-0 pb-2 border-b border-[var(--border-default)]/70">
          <span className="text-[11px] font-semibold text-[var(--ink-primary)] w-16 shrink-0">
            {locale === 'en' ? 'Quick Pick' : '适合我的'}
          </span>
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar flex-nowrap sm:flex-wrap min-w-0 pr-5 sm:pr-0">
            {SCENARIO_PRESETS.map(preset => {
              const selected = activeScenario === preset.id
              return (
                <button
                  key={preset.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => applyScenario(preset)}
                  className={`shrink-0 text-xs font-medium px-2.5 h-7 rounded-[var(--radius-md)] border cursor-pointer transition-colors ${
                    selected
                      ? 'border-[var(--brand-ring)] bg-[var(--accent-soft)] text-[var(--accent-fg)]'
                      : 'border-[var(--border-default)] bg-[var(--surface-card)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  {locale === 'en' ? preset.labelEn : preset.labelZh}
                </button>
              )
            })}
          </div>
        </div>

        <div className="flex items-center gap-2 min-w-0">
          <span className="text-[11px] font-medium text-[var(--ink-muted)] w-16 shrink-0">{tr('tpl.langLabel')}</span>
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar flex-nowrap sm:flex-wrap min-w-0 pr-5 sm:pr-0 [mask-image:linear-gradient(to_right,black_88%,transparent)] sm:[mask-image:none]">
            {LANG_OPTIONS.map(opt => {
              const selected = langFilter === opt.value
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    setActiveScenario('')
                    setLangFilter(opt.value)
                  }}
                  className={`shrink-0 text-xs font-medium px-2.5 h-7 rounded-[var(--radius-md)] cursor-pointer transition-colors ${
                    selected
                      ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)]'
                      : 'bg-transparent text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  {tr(opt.labelKey)}
                </button>
              )
            })}
          </div>
        </div>
        {TAXONOMY_GROUPS.map(group => {
          const activeVal = filter[group.key] || ''
          return (
            <div key={group.key} className="flex items-center gap-2 min-w-0">
              <span className="text-[11px] font-medium text-[var(--ink-muted)] w-16 shrink-0">
                {locale === 'en' ? group.labelEn : group.label}
              </span>
              <div className="flex items-center gap-1 overflow-x-auto no-scrollbar flex-nowrap sm:flex-wrap min-w-0 pr-5 sm:pr-0 [mask-image:linear-gradient(to_right,black_88%,transparent)] sm:[mask-image:none]">
                <button
                  type="button"
                  onClick={() => {
                    setActiveScenario('')
                    setFilter(prev => ({ ...prev, [group.key]: undefined }))
                  }}
                  className={`shrink-0 text-xs font-medium px-2.5 h-7 rounded-[var(--radius-md)] cursor-pointer transition-colors ${
                    !activeVal
                      ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)]'
                      : 'bg-transparent text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  {tr('tpl.all')}
                </button>
                {group.options.map(opt => {
                  const selected = activeVal === opt.value
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        setActiveScenario('')
                        setFilter(prev => ({
                          ...prev,
                          [group.key]: selected ? undefined : opt.value,
                        }))
                      }}
                      className={`shrink-0 text-xs font-medium px-2.5 h-7 rounded-[var(--radius-md)] cursor-pointer transition-colors ${
                        selected
                          ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)]'
                          : 'bg-transparent text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]'
                      }`}
                    >
                      {locale === 'en' && opt.labelEn ? opt.labelEn : opt.label}
                    </button>
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>

      {/* 4 列柔和色块舞台（Figma Community 风格 · 零投影 · 清晰 A4 比例） */}
      {!shown.length ? (
        <EmptyState
          icon="search"
          title={tr('tpl.emptyTitle')}
          description={tr('tpl.emptyDesc', { total: ALL_ENTRIES.length })}
          action={
            <Button variant="primary" size="sm" onClick={resetFilters}>
              {tr('tpl.emptyAction')}
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-6 gap-y-8">
          {shown.map(([id, t], idx) => {
            const isFav = favSet.has(id)
            const tags = cleanCardTags(t.tags ?? [], 2)
            return (
              <div key={id} className="group">
                <div
                  className="relative rounded-[10px] p-4 pb-3 border-[1.5px] border-transparent group-hover:border-[var(--brand-ring)] transition-colors cursor-pointer"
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
                    <div className="aspect-[210/297] w-full overflow-hidden bg-white border border-[var(--border-default)]">
                      <img
                        src={coverImgSrc(id, t.slug)}
                        alt={t.name}
                        loading={idx < 8 ? 'eager' : 'lazy'}
                        decoding="async"
                        className="w-full h-full object-contain object-top"
                      />
                    </div>
                  </button>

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
                    {t.name}
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      {t.tier === 'flagship' ? (
                        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-[4px] bg-[var(--accent-soft)] text-[var(--accent-fg)] shrink-0">
                          {tr('tpl.badgeFlagship')}
                        </span>
                      ) : (
                        <span className="font-studio-mono text-[10.5px] text-[var(--ink-muted)] shrink-0">
                          #{id}
                        </span>
                      )}
                      {t.defaultPaper === 'letter' && (
                        <span className="font-studio-mono text-[10px] px-1 py-0.5 rounded-[4px] bg-[var(--comp-soft)] text-[var(--comp-fg)] shrink-0">
                          Letter
                        </span>
                      )}
                      <span className="text-[11px] px-1.5 py-0.5 rounded-[4px] bg-[var(--surface-subtle)] text-[var(--ink-secondary)] truncate">
                        {tags[0] || 'ATS 通用'}
                      </span>
                    </div>
                    <Button
                      variant="secondary"
                      size="sm"
                      className="shrink-0"
                      onMouseEnter={() => warmTemplate(id, t.slug)}
                      onClick={() => {
                        warmTemplate(id, t.slug)
                        onPick(id)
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
      )}

      {/* 模板预览 Dialog（Base UI + 点阵画布 + 零闪烁切换 + 键盘 ↑/↓ 切换） */}
      <Dialog
        open={dialogOpen}
        onClose={closePreview}
        title={pvMeta?.name ?? activeId ?? '模板预览'}
        description={pvMeta ? cleanCardTags(pvMeta.tags ?? [], 4).join(' · ') : undefined}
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
                  onPick(picked)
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
                      <div className="truncate">{t.name}</div>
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
