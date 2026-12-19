// 模板中心：三轴结构化筛选 + 移动端单行横滑胶囊 + 乐观收藏回滚 + 筛选同步的 Dialog 预览窗
import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useFeedback } from '../../components/Feedback'
import { useRepo } from '../../core/useRepo'
import { Badge, Button, Dialog, EmptyState, Icon, Skeleton } from '../../design-system'
import { CATALOG_MAP, coverHref, skinHref, type CatalogEntry } from '../resume/composer'
import { loadTemplateSeed, type TemplateSeed } from '../resume/useTemplateSeed'
import { cleanCardTags, matchTaxonomy, TAXONOMY_GROUPS, type TaxonomyFilter } from './taxonomy'

const PreviewPane = lazy(() => import('../resume/PreviewPane'))

const ALL_ENTRIES: ReadonlyArray<readonly [string, CatalogEntry]> = Object.entries(CATALOG_MAP)

export default function TemplateGallery({ onPick }: { onPick: (id: string) => void }) {
  const repo = useRepo()
  const { toast } = useFeedback()

  const [favs, setFavs] = useState<string[]>([])
  const [onlyFav, setOnlyFav] = useState(false)
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState<TaxonomyFilter>({})
  const [pv, setPv] = useState<{ id: string; seed: TemplateSeed } | null>(null)
  const [pvLoading, setPvLoading] = useState(false)
  const bodyRef = useRef<HTMLDivElement>(null)
  const activeItemRef = useRef<HTMLButtonElement>(null)
  const [zoom, setZoom] = useState(0.85)

  useEffect(() => {
    repo.favorites().then(setFavs).catch(() => {})
  }, [repo])

  const favSet = useMemo(() => new Set(favs), [favs])

  const shown = useMemo(() => {
    const query = q.trim().toLowerCase()
    return ALL_ENTRIES.filter(([id, t]) => {
      if (onlyFav && !favSet.has(id)) return false
      if (!matchTaxonomy(t.tags ?? [], filter)) return false
      if (!query) return true
      return (
        t.name.toLowerCase().includes(query) ||
        id.toLowerCase().includes(query) ||
        (t.tags ?? []).some(x => x.toLowerCase().includes(query))
      )
    })
  }, [onlyFav, favSet, filter, q])

  const hasFilter = Boolean(onlyFav || q.trim() || filter.stage || filter.role || filter.style)

  const openPreview = useCallback(
    async (id: string) => {
      setPvLoading(true)
      try {
        const seed = await loadTemplateSeed(id)
        setPv({ id, seed })
      } catch {
        toast('预览加载失败，已直接进入编辑器', 'info')
        onPick(id)
      } finally {
        setPvLoading(false)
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
      // 失败回滚
      setFavs(prev => (nextOn ? prev.filter(x => x !== id) : prev.includes(id) ? prev : [...prev, id]))
      toast('收藏状态保存失败，请稍后重试', 'error')
    }
  }

  // 预览区自动缩放贴合容器宽度
  useEffect(() => {
    if (!pv) return
    const el = bodyRef.current
    const fitPreview = () => {
      const avail = (el?.clientWidth ?? 820) - 40
      setZoom(Math.min(1, Math.max(0.4, avail / 794)))
    }
    fitPreview()
    const ro = new ResizeObserver(fitPreview)
    if (el) ro.observe(el)
    return () => ro.disconnect()
  }, [pv])

  // 预览打开或切换时自动滚动定位高亮项
  useEffect(() => {
    if (!pv) return
    activeItemRef.current?.scrollIntoView({ block: 'nearest' })
  }, [pv])

  // 预览弹窗支持 ↑/↓ 键盘切换当前筛选结果
  useEffect(() => {
    if (!pv || shown.length <= 1) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
      const idx = shown.findIndex(([id]) => id === pv.id)
      if (idx < 0) return
      e.preventDefault()
      const nextIdx = e.key === 'ArrowDown' ? (idx + 1) % shown.length : (idx - 1 + shown.length) % shown.length
      void openPreview(shown[nextIdx][0])
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [pv, shown, openPreview])

  const pvMeta = pv ? CATALOG_MAP[pv.id] ?? null : null
  const pvIsFav = pv ? favSet.has(pv.id) : false

  const resetFilters = () => {
    setOnlyFav(false)
    setQ('')
    setFilter({})
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 sm:py-6 space-y-5">
      {/* 标题与搜索行 */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <h1 className="font-atelier-serif font-bold text-xl sm:text-2xl text-[var(--ink-primary)] tracking-tight">
            模板中心
          </h1>
          <Badge tone="neutral" size="md">
            {shown.length} / {ALL_ENTRIES.length} 套
          </Badge>
        </div>

        <div className="flex items-center gap-2 sm:ml-auto flex-wrap sm:flex-nowrap">
          <button
            type="button"
            onClick={() => setOnlyFav(v => !v)}
            className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-[var(--radius-md)] border text-xs font-medium cursor-pointer transition-colors ${
              onlyFav
                ? 'bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)] border-transparent'
                : 'bg-[var(--surface-card)] text-[var(--ink-secondary)] border-[var(--border-strong)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)]'
            }`}
          >
            <Icon
              name={onlyFav ? 'heart-filled' : 'heart'}
              size={14}
              className={onlyFav ? '' : 'text-[var(--status-danger-fg)]'}
            />
            <span>收藏 ({favs.length})</span>
          </button>

          <div className="relative flex-1 sm:flex-none sm:w-60">
            <Icon
              name="search"
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--ink-muted)] pointer-events-none"
            />
            <input
              type="search"
              aria-label="搜索模板名称、标签或编号"
              placeholder="搜索岗位、风格或编号…"
              value={q}
              onChange={e => setQ(e.target.value)}
              className="w-full h-9 pl-8 pr-3 rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--surface-card)] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] text-xs focus:outline-none focus:border-[var(--accent-fg)] focus:ring-2 focus:ring-[var(--accent-soft)]"
            />
          </div>

          {hasFilter && (
            <Button variant="ghost" size="sm" onClick={resetFilters}>
              清空筛选
            </Button>
          )}
        </div>
      </div>

      {/* 三轴结构化筛选条：桌面清晰分行，移动端单行横滑不堆叠 */}
      <div className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] px-3.5 py-3 space-y-2.5 shadow-[var(--shadow-sm)]">
        {TAXONOMY_GROUPS.map(group => {
          const activeVal = filter[group.key] || ''
          return (
            <div key={group.key} className="flex items-center gap-2.5 min-w-0">
              <span className="text-[11px] font-semibold text-[var(--ink-muted)] w-14 shrink-0">
                {group.label}
              </span>
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar flex-nowrap sm:flex-wrap py-0.5 min-w-0">
                <button
                  type="button"
                  onClick={() => setFilter(prev => ({ ...prev, [group.key]: undefined }))}
                  className={`shrink-0 text-xs font-medium px-2.5 py-1 rounded-full border cursor-pointer transition-colors ${
                    !activeVal
                      ? 'bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)] border-transparent'
                      : 'bg-[var(--surface-canvas)] text-[var(--ink-secondary)] border-[var(--border-default)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  全部
                </button>
                {group.options.map(opt => {
                  const selected = activeVal === opt.value
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() =>
                        setFilter(prev => ({
                          ...prev,
                          [group.key]: selected ? undefined : opt.value,
                        }))
                      }
                      className={`shrink-0 text-xs font-medium px-2.5 py-1 rounded-full border cursor-pointer transition-colors ${
                        selected
                          ? 'bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)] border-transparent'
                          : 'bg-[var(--surface-canvas)] text-[var(--ink-secondary)] border-[var(--border-default)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>

      {/* 模板卡片网格 */}
      {!shown.length ? (
        <EmptyState
          icon="search"
          title="当前筛选条件下没有匹配的模板"
          description="试试切换求职阶段、放宽岗位方向，或清空关键词查看全部 114 套皮肤。"
          action={
            <Button variant="primary" size="sm" onClick={resetFilters}>
              查看全部模板
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3.5">
          {shown.map(([id, t]) => {
            const isFav = favSet.has(id)
            const tags = cleanCardTags(t.tags ?? [], 2)
            return (
              <div key={id} className="relative group">
                <button
                  type="button"
                  onClick={() => void openPreview(id)}
                  onMouseEnter={() => {
                    void loadTemplateSeed(id).catch(() => {})
                  }}
                  className="w-full text-left rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] overflow-hidden shadow-[var(--shadow-sm)] group-hover:-translate-y-0.5 group-hover:shadow-[var(--shadow-md)] group-hover:border-[var(--border-strong)] transition-all duration-200 cursor-pointer"
                >
                  <div className="aspect-[3/4] w-full overflow-hidden bg-[var(--surface-subtle)]">
                    <img
                      src={coverHref(id, t.slug)}
                      alt={t.name}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover object-top group-hover:scale-[1.02] transition-transform duration-300"
                    />
                  </div>
                  <div className="p-2.5 border-t border-[var(--border-default)]">
                    <div className="font-medium text-xs text-[var(--ink-primary)] truncate">{t.name}</div>
                    <div className="text-[11px] text-[var(--ink-muted)] truncate mt-0.5">
                      {tags.join(' · ') || '通用简历'}
                    </div>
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
                  className={`absolute top-2 right-2 h-8 w-8 rounded-full border flex items-center justify-center shadow-[var(--shadow-sm)] cursor-pointer transition-colors ${
                    isFav
                      ? 'bg-[var(--status-danger-bg)] text-[var(--status-danger-fg)] border-[var(--status-danger-border)]'
                      : 'bg-[var(--surface-card)]/95 text-[var(--ink-secondary)] border-[var(--border-default)] hover:text-[var(--status-danger-fg)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <Icon name={isFav ? 'heart-filled' : 'heart'} size={14} />
                </button>
              </div>
            )
          })}
        </div>
      )}

      {/* 模板预览 Dialog（严格同步当前筛选结果 shown + 焦点陷阱 + 键盘 ↑/↓ 切换） */}
      <Dialog
        open={Boolean(pv)}
        onClose={() => setPv(null)}
        title={pvMeta?.name ?? pv?.id ?? '模板预览'}
        description={pvMeta ? cleanCardTags(pvMeta.tags ?? [], 4).join(' · ') : undefined}
        size="xl"
        bodyClassName="p-0 flex min-h-0"
        headerExtra={
          pv ? (
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                icon={pvIsFav ? 'heart-filled' : 'heart'}
                onClick={() => void toggleFav(pv.id)}
              >
                <span className="hidden sm:inline">{pvIsFav ? '已收藏' : '收藏'}</span>
              </Button>
              <Button
                variant="primary"
                size="sm"
                iconRight="arrow-right"
                onClick={() => {
                  const picked = pv.id
                  setPv(null)
                  onPick(picked)
                }}
              >
                使用此模板
              </Button>
            </div>
          ) : null
        }
      >
        {pv && (
          <>
            <aside
              aria-label="当前筛选模板列表"
              className="hidden md:flex flex-col w-52 shrink-0 border-r border-[var(--border-default)] bg-[var(--surface-card)]"
            >
              <div className="px-3 py-2 border-b border-[var(--border-default)] text-[11px] font-medium text-[var(--ink-muted)] flex items-center justify-between">
                <span>当前列表（{shown.length}）</span>
                <span>↑ / ↓</span>
              </div>
              <div className="flex-1 overflow-y-auto p-2 space-y-1">
                {shown.map(([id, t]) => {
                  const active = id === pv.id
                  return (
                    <button
                      key={id}
                      ref={active ? activeItemRef : undefined}
                      type="button"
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

            <div
              ref={bodyRef}
              className="flex-1 min-w-0 overflow-auto bg-[var(--surface-canvas)] p-4 sm:p-6 flex justify-center items-start"
            >
              {pvLoading ? (
                <div className="w-[560px] max-w-full space-y-3 pt-6">
                  <Skeleton className="h-8 w-2/3" />
                  <Skeleton lines={8} />
                </div>
              ) : (
                <Suspense
                  fallback={
                    <div className="w-[560px] max-w-full space-y-3 pt-6">
                      <Skeleton className="h-8 w-2/3" />
                      <Skeleton lines={8} />
                    </div>
                  }
                >
                  <PreviewPane
                    md={pv.seed.content ?? ''}
                    skinCss={skinHref(pv.seed.slug ?? `cv-${pv.id}`)}
                    seed={pv.seed}
                    opts={{ zoom }}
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
