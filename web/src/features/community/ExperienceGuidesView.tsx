// 简历经验宝典（6 大赛道 × 13 篇旗舰交互指南，单一数据源 shared/experienceGuides.ts）
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  EXPERIENCE_TRACKS,
  getExperienceGuideBySlug,
  getExperienceGuidesByLang,
  type ExperienceGuide,
  type ExperienceTrackId,
} from '../../../../shared/experienceGuides'
import { getLocalizedTemplateName } from '../../../../shared/templateCatalogMeta'
import type { GuideEngagement } from '../../../../shared/types'
import { useFeedback } from '../../components/Feedback'
import ResumeThumb from '../../components/ResumeThumb'
import { api } from '../../core/api/client'
import { useI18n } from '../../core/i18n'
import { navigate } from '../../core/router'
import {
  Accordion,
  Badge,
  Button,
  Card,
  EmptyState,
  FilterBar,
  Icon,
  MediaFrame,
  SearchInput,
  SectionHeader,
} from '../../design-system'
import { CATALOG_MAP, coverImgSrc } from '../resume/composer'
import { EngagementPanel, getTrackLabel } from './communityShared'

const STAGE_POOL = ['blue', 'purple', 'green', 'neutral', 'coral', 'amber'] as const

function ExperienceGuideDetail({
  guide,
  onBack,
  onSelectSlug,
  onRequireLogin,
}: {
  guide: ExperienceGuide
  onBack: () => void
  onSelectSlug: (slug: string) => void
  onRequireLogin?: (reason: string) => void
}) {
  const { locale } = useI18n()
  const isEn = locale !== 'zh' && locale !== 'zh-TW'
  const { toast } = useFeedback()
  const [eng, setEng] = useState<GuideEngagement>({ slug: guide.slug, likes: 0, likedByMe: false, comments: [] })

  const loadEngagement = useCallback(async () => {
    try {
      const data = await api.guideEngagement(guide.slug)
      setEng(data)
    } catch {
      // keep default empty engagement if offline
    }
  }, [guide.slug])

  useEffect(() => {
    void loadEngagement()
  }, [loadEngagement])

  const copyFormula = async (formula: string, openMaster = false) => {
    try {
      await navigator.clipboard.writeText(formula)
      toast(
        openMaster
          ? isEn
            ? 'Formula copied — opening Master Library AI capture'
            : '已复制改写公式，正在打开大简历母库 AI 润色'
          : isEn
            ? 'Rewrite formula copied to clipboard'
            : '已复制改写公式到剪贴板',
        'success',
      )
    } catch {
      // clipboard unavailable in non-secure context
    }
    if (openMaster) {
      navigate({ page: 'master', openCapture: true, prefill: formula })
    }
  }

  const mainTplId = guide.templates[0]
  const mainTplEntry = CATALOG_MAP[mainTplId]
  const mainTplName = mainTplEntry ? getLocalizedTemplateName(mainTplEntry, locale) : mainTplId

  return (
    <div className="max-w-[960px] mx-auto space-y-6">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <Button variant="ghost" size="sm" icon="arrow-left" onClick={onBack}>
          {isEn ? 'All Experience Guides' : '返回全部简历经验宝典'}
        </Button>
        <div className="flex items-center gap-2 flex-wrap">
          {(!guide.lang || guide.lang === 'zh') && (
            <a
              href={`/jianli/${encodeURIComponent(guide.slug)}/fanwen`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-card)] text-[12.5px] font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)] hover:border-[var(--border-strong)] transition-colors"
            >
              <span>{isEn ? 'Full Sample Page' : '查看渲染范文'}</span>
              <Icon name="external-link" size={12.5} />
            </a>
          )}
          <Button
            variant="accent"
            size="sm"
            icon="sparkles"
            onClick={() => navigate({ page: 'master', openCapture: true })}
          >
            {isEn ? 'Open Master Library' : '去大简历母库沉淀'}
          </Button>
          <Button
            variant="primary"
            size="sm"
            icon="edit"
            onClick={() => navigate({ page: 'editor', templateId: mainTplId })}
          >
            {isEn ? `Use "${mainTplName}"` : `套用「${mainTplName}」`}
          </Button>
        </div>
      </div>

      {/* Hero Header */}
      <Card variant="sky" padding="lg" className="space-y-3">
        <div className="flex items-center gap-2 flex-wrap">
          <Badge tone="accent">{getTrackLabel(guide.track, isEn)}</Badge>
          <span className="font-studio-mono text-[11px] text-[var(--ink-muted)]">
            {isEn ? `Updated ${guide.updated}` : `更新于 ${guide.updated}`}
          </span>
        </div>
        <h2 className="text-[20px] sm:text-[22px] font-semibold tracking-normal text-[var(--ink-primary)]">
          {isEn ? guide.nameEn : `${guide.name}简历经验宝典`}
        </h2>
        <p className="text-[13.5px] leading-relaxed text-[var(--ink-secondary)]">
          {isEn ? guide.introEn : guide.intro}
        </p>
        <p className="text-[12px] text-[var(--ink-muted)]">{guide.audience}</p>
      </Card>

      {/* 6-Second Recruiter Checklist */}
      <section className="space-y-3">
        <SectionHeader
          title={isEn ? '6-Second Screening Checklist' : 'HR / 导师 6 秒初筛自查清单'}
          description={isEn ? 'Verify these hard signals on screen one before exporting PDF.' : '导出投递前，先确认第一屏是否一眼满足以下硬信号'}
          badge={isEn ? `${guide.sixSecondChecklist.length} items` : `${guide.sixSecondChecklist.length} 项`}
        />
        <Card padding="md">
          <ul className="space-y-2.5">
            {guide.sixSecondChecklist.map((item, idx) => (
              <li key={item} className="flex items-start gap-2.5 text-[13px] text-[var(--ink-primary)] leading-relaxed">
                <Icon name="check-circle" size={16} className="text-[var(--status-success-fg)] mt-0.5 shrink-0" />
                <span>
                  <span className="font-studio-mono text-[11px] text-[var(--ink-muted)] mr-1.5">0{idx + 1}</span>
                  {item}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      </section>

      {/* Mandatory vs Banned Comparison */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        <div className="rounded-[var(--radius-lg)] border border-[var(--status-success-border)] bg-[var(--status-success-bg)]/55 p-4 space-y-2.5">
          <div className="flex items-center gap-1.5 text-[13px] font-semibold text-[var(--status-success-fg)]">
            <Icon name="check" size={15} />
            <span>{isEn ? 'Must-Have Fields' : '必含硬核要素'}</span>
          </div>
          <ul className="space-y-1.5 text-[12.5px] text-[var(--ink-primary)]">
            {guide.mandatoryFields.map(f => (
              <li key={f} className="flex items-start gap-2">
                <span className="text-[var(--status-success-fg)] font-bold">·</span>
                <span>{f}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-[var(--radius-lg)] border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)]/55 p-4 space-y-2.5">
          <div className="flex items-center gap-1.5 text-[13px] font-semibold text-[var(--status-danger-fg)]">
            <Icon name="alert-circle" size={15} />
            <span>{isEn ? 'Common Rejections / Red Flags' : '高频踩坑与雷区'}</span>
          </div>
          <ul className="space-y-1.5 text-[12.5px] text-[var(--ink-primary)]">
            {guide.bannedFields.map(f => (
              <li key={f} className="flex items-start gap-2">
                <span className="text-[var(--status-danger-fg)] font-bold">×</span>
                <span>{f}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Interactive Before / After Diff Cards */}
      <section className="space-y-3">
        <SectionHeader
          title={isEn ? 'Before / After Bullet Rewrites' : '改前 / 改后实战 Diff 对比与公式'}
          description={isEn ? 'Copy any rewrite formula or jump straight into Master Library AI polish.' : '支持一键复制改写公式，或直接携带公式进入大简历母库让 AI 按你的经历改写'}
          badge={isEn ? `${guide.rewrites.length} examples` : `${guide.rewrites.length} 组示范`}
        />
        <div className="space-y-3">
          {guide.rewrites.map((rw, idx) => (
            <Card key={rw.bad} padding="md" className="space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="rounded-[var(--radius-md)] border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)]/50 p-3 space-y-1">
                  <div className="text-[11px] font-semibold text-[var(--status-danger-fg)]">
                    {isEn ? `Before #${idx + 1}` : `改前 #${idx + 1}`}
                  </div>
                  <p className="text-[13px] text-[var(--ink-primary)] leading-relaxed">{rw.bad}</p>
                </div>
                <div className="rounded-[var(--radius-md)] border border-[var(--status-success-border)] bg-[var(--status-success-bg)]/50 p-3 space-y-1">
                  <div className="text-[11px] font-semibold text-[var(--status-success-fg)]">
                    {isEn ? `After #${idx + 1}` : `改后 #${idx + 1}`}
                  </div>
                  <p className="text-[13px] text-[var(--ink-primary)] leading-relaxed">{rw.good}</p>
                </div>
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-[var(--border-default)] text-[12px]">
                <div className="space-y-0.5 min-w-0">
                  <div className="text-[var(--ink-secondary)]">
                    <span className="font-semibold text-[var(--ink-primary)]">{isEn ? 'Why: ' : '提分逻辑：'}</span>
                    {rw.why}
                  </div>
                  <div className="font-studio-mono text-[11.5px] text-[var(--accent-fg)]">
                    {isEn ? 'Formula: ' : '改写公式：'}
                    {rw.formula}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <Button variant="secondary" size="xs" icon="copy" onClick={() => void copyFormula(rw.formula, false)}>
                    {isEn ? 'Copy Formula' : '复制公式'}
                  </Button>
                  <Button variant="accent" size="xs" icon="sparkles" onClick={() => void copyFormula(rw.formula, true)}>
                    {isEn ? 'AI Polish in Master' : '去大简历 AI 改写'}
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* Playbook Sections */}
      <section className="space-y-3">
        <SectionHeader title={isEn ? 'Structured Writing Playbook' : '分步写作拆解'} />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {guide.sections.map(sec => (
            <Card key={sec.h} padding="md" className="space-y-2">
              <h3 className="text-[14px] font-semibold text-[var(--ink-primary)]">{sec.h}</h3>
              {sec.p?.map(p => (
                <p key={p} className="text-[12.5px] leading-relaxed text-[var(--ink-secondary)]">
                  {p}
                </p>
              ))}
              {sec.bullets && (
                <ul className="space-y-1.5 text-[12.5px] text-[var(--ink-secondary)] list-disc pl-4">
                  {sec.bullets.map(b => (
                    <li key={b} className="leading-relaxed">
                      {b}
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          ))}
        </div>
      </section>

      {/* Matched Official Flagship Templates */}
      <section className="space-y-3">
        <SectionHeader
          title={isEn ? 'Matched Flagship Templates' : '配套官方旗舰模板（点选即开写）'}
          badge={`${guide.templates.length} 套`}
        />
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3.5">
          {guide.templates.map((tplId, idx) => {
            const entry = CATALOG_MAP[tplId]
            return (
              <button
                key={tplId}
                type="button"
                onClick={() => navigate({ page: 'editor', templateId: tplId })}
                className="group text-left space-y-2 cursor-pointer"
              >
                <div className="relative">
                  <MediaFrame ratio="a4" interactive stage={STAGE_POOL[idx % STAGE_POOL.length]}>
                    <ResumeThumb
                      src={coverImgSrc(tplId, entry?.slug)}
                      alt={entry?.name || tplId}
                      eager={idx < 3}
                      className="border-0"
                    />
                  </MediaFrame>
                  {idx === 0 && (
                    <div className="absolute top-2 left-2">
                      <Badge tone="accent">{isEn ? 'Top Pick' : '主推'}</Badge>
                    </div>
                  )}
                </div>
                <div className="space-y-0.5 px-0.5">
                  <div className="text-[12px] font-semibold text-[var(--ink-primary)] group-hover:text-[var(--accent-fg)] truncate">
                    {isEn ? entry?.nameEn || entry?.name || tplId : entry?.name || tplId}
                  </div>
                  <div className="text-[11px] text-[var(--ink-muted)] truncate">
                    {isEn ? 'Click to edit free' : '点击免费在线套用'}
                  </div>
                </div>
              </button>
            )
          })}
        </div>
      </section>

      {/* FAQs Accordion */}
      <section className="space-y-3">
        <SectionHeader title={isEn ? 'Frequently Asked Questions' : '高频问答'} />
        <Accordion
          defaultOpenIds={[`${guide.slug}-faq-0`]}
          items={guide.guideFaqs.map((f, i) => ({
            id: `${guide.slug}-faq-${i}`,
            title: f.q,
            content: <p className="text-[13px] leading-relaxed text-[var(--ink-secondary)]">{f.a}</p>,
          }))}
        />
      </section>

      {/* Related Guides */}
      {guide.related.length > 0 && (
        <div className="flex items-center gap-2 flex-wrap pt-2">
          <span className="text-[12px] font-medium text-[var(--ink-muted)]">
            {isEn ? 'Related Guides:' : '相关专题：'}
          </span>
          {guide.related.map(rSlug => {
            const relGuide = getExperienceGuideBySlug(rSlug)
            if (!relGuide) return null
            return (
              <Button key={rSlug} variant="secondary" size="xs" onClick={() => onSelectSlug(rSlug)}>
                {isEn ? relGuide.nameEn : relGuide.name}
              </Button>
            )
          })}
        </div>
      )}

      {/* Polymorphic Engagement (guide:<slug>) */}
      <EngagementPanel
        targetId={`guide:${guide.slug}`}
        likes={eng.likes}
        likedByMe={eng.likedByMe}
        comments={eng.comments}
        onReload={loadEngagement}
        onRequireLogin={onRequireLogin}
        placeholder={isEn ? 'Ask a question or share your tip for this track…' : '围绕这个方向的简历写法补充你的心得或提问…'}
      />
    </div>
  )
}

export default function ExperienceGuidesView({
  selectedSlug,
  onSelectSlug,
  onRequireLogin,
}: {
  selectedSlug?: string
  onSelectSlug: (slug?: string) => void
  onRequireLogin?: (reason: string) => void
}) {
  const { locale } = useI18n()
  const isEn = locale !== 'zh' && locale !== 'zh-TW'
  const [track, setTrack] = useState<ExperienceTrackId | 'all'>('all')
  const [q, setQ] = useState('')

  const activeGuide = selectedSlug ? getExperienceGuideBySlug(selectedSlug) : undefined

  const localeGuides = useMemo(() => getExperienceGuidesByLang(locale), [locale])
  const filtered = useMemo(() => {
    const kw = q.trim().toLowerCase()
    return localeGuides.filter(g => {
      if (track !== 'all' && g.track !== track) return false
      if (!kw) return true
      return (
        g.name.toLowerCase().includes(kw) ||
        g.nameEn.toLowerCase().includes(kw) ||
        g.intro.toLowerCase().includes(kw) ||
        g.introEn.toLowerCase().includes(kw) ||
        g.kw.some(k => k.toLowerCase().includes(kw))
      )
    })
  }, [localeGuides, track, q])

  if (activeGuide) {
    return (
      <ExperienceGuideDetail
        guide={activeGuide}
        onBack={() => onSelectSlug(undefined)}
        onSelectSlug={slug => onSelectSlug(slug)}
        onRequireLogin={onRequireLogin}
      />
    )
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <FilterBar className="flex-1 min-w-0">
          <button
            type="button"
            onClick={() => setTrack('all')}
            className={`h-8 px-3 rounded-full text-[12.5px] font-medium cursor-pointer transition-colors shrink-0 ${
              track === 'all'
                ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)] font-semibold'
                : 'bg-[var(--surface-subtle)] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
            }`}
          >
            {isEn ? `All (${localeGuides.length})` : `全部赛道 (${localeGuides.length})`}
          </button>
          {EXPERIENCE_TRACKS.map(tr => (
            <button
              key={tr.id}
              type="button"
              onClick={() => setTrack(prev => (prev === tr.id ? 'all' : tr.id))}
              className={`h-8 px-3 rounded-full text-[12.5px] font-medium cursor-pointer transition-colors shrink-0 ${
                track === tr.id
                  ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)] font-semibold'
                  : 'bg-[var(--surface-subtle)] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
              }`}
            >
              {isEn ? tr.labelEn : tr.labelZh}
            </button>
          ))}
        </FilterBar>
        <SearchInput
          ariaLabel={isEn ? 'Search experience guides' : '搜索简历经验专题'}
          placeholder={isEn ? 'Search role, PhD, ATS, campus…' : '搜索岗位、保研、申博、公考、海外…'}
          value={q}
          onChange={setQ}
          className="w-full sm:w-64 shrink-0"
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon="book-open"
          title={isEn ? 'No matching guides' : '没有匹配的经验专题'}
          description={isEn ? 'Try another keyword or clear track filters.' : '试试换一个关键词或清空赛道筛选。'}
          action={
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setTrack('all')
                setQ('')
              }}
            >
              {isEn ? 'Reset Filters' : `查看全部 ${localeGuides.length} 篇`}
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((guide, idx) => {
            const leadTpl = guide.templates[0]
            const entry = CATALOG_MAP[leadTpl]
            return (
              <Card
                key={guide.slug}
                interactive
                padding="md"
                onClick={() => onSelectSlug(guide.slug)}
                className="flex flex-col justify-between gap-3.5"
              >
                <div className="flex items-start gap-3">
                  <div className="w-[72px] shrink-0">
                    <ResumeThumb
                      src={coverImgSrc(leadTpl, entry?.slug)}
                      alt={isEn ? guide.nameEn : guide.name}
                      eager={idx < 6}
                      className="rounded-[var(--radius-md)]"
                    />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <Badge tone="accent">{getTrackLabel(guide.track, isEn)}</Badge>
                    </div>
                    <h3 className="text-[14.5px] font-semibold text-[var(--ink-primary)] leading-snug">
                      {isEn ? guide.nameEn : guide.name}
                    </h3>
                    <p className="text-[12px] leading-relaxed text-[var(--ink-secondary)] line-clamp-3">
                      {isEn ? guide.introEn : guide.intro}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-[var(--border-default)] text-[11.5px] text-[var(--ink-muted)]">
                  <div className="flex items-center gap-2 font-studio-mono">
                    <span>{guide.rewrites.length} {isEn ? 'diffs' : '组改写'}</span>
                    <span>·</span>
                    <span>{guide.templates.length} {isEn ? 'templates' : '套模板'}</span>
                  </div>
                  <span className="inline-flex items-center gap-1 font-medium text-[var(--accent-fg)]">
                    <span>{isEn ? 'Open Guide' : '查看宝典'}</span>
                    <Icon name="arrow-right" size={12} />
                  </span>
                </div>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
