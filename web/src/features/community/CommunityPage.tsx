// NoteCV 社区 v2 资产型协作中心：
// - CN/EN：两大高聚合频道「画布 PR 简历诊所（脱敏红笔互评 + 实盘转化雷达）」+「赛道实盘库（母语经验宝典 × 真面经反哺 × 精选范例）」，向下兼容旧深链 guides/posts/mianjing/showcase
// - JA/KO/DE/FR：零运营成本原生母语「精选攻略 + 官方可克隆范本墙」，彻底屏蔽中文 UGC 泄漏
import { useEffect, useMemo, useState } from 'react'
import { getExperienceGuidesByLang } from '../../../../shared/experienceGuides'
import { getLocalizedTemplateName } from '../../../../shared/templateCatalogMeta'
import type { CommunityOutcomesPayload, ResumeSnapshotSummary } from '../../../../shared/types'
import ResumeThumb from '../../components/ResumeThumb'
import { api } from '../../core/api/client'
import { useAuth } from '../../core/auth'
import { useI18n } from '../../core/i18n'
import { navigate, type CommunityTab } from '../../core/router'
import { fmtCount, WORKSPACE_COPY } from '../../core/workspaceCopy'
import { Badge, Button, Card, EmptyState, Icon, PageHeader, PageShell, SectionHeader, Tabs } from '../../design-system'
import { CATALOG_MAP, coverImgSrc } from '../resume/composer'
import CommunityPostsView from './CommunityPostsView'
import CommunityShowcaseView from './CommunityShowcaseView'
import ExperienceGuidesView from './ExperienceGuidesView'
import MianjingView from './MianjingView'
import { formatShortDate, getTrackLabel } from './communityShared'

export interface CommunityPageProps {
  initialTab?: CommunityTab
  initialId?: string
  onRequireLogin?: (reason: string) => void
}

type PrimaryChannel = 'clinic' | 'hub'
type HubSubTab = 'guides' | 'mianjing' | 'showcase'

export default function CommunityPage({ initialTab = 'hub', initialId, onRequireLogin }: CommunityPageProps) {
  const { isAuthed } = useAuth()
  const { locale } = useI18n()
  const cc = (WORKSPACE_COPY[locale] ?? WORKSPACE_COPY.en).community
  const isZh = locale === 'zh' || locale === 'zh-TW'
  const isEn = locale === 'en'
  const isIntlNativeOnly = !isZh && !isEn // ja / ko / de / fr -> native playbooks + native cloneable exemplars (zero CN UGC leak)
  const contentLang = isZh ? 'zh' : locale

  const nativeGuides = useMemo(() => getExperienceGuidesByLang(locale), [locale])
  const nativeTemplates = useMemo(
    () =>
      Object.entries(CATALOG_MAP)
        .filter(([, m]) => m.lang === contentLang)
        .sort((a, b) => (b[1].recommendWeight ?? 0) - (a[1].recommendWeight ?? 0))
        .slice(0, 12),
    [contentLang],
  )

  const resolvePrimary = (t: CommunityTab): PrimaryChannel =>
    t === 'clinic' || t === 'posts' ? 'clinic' : 'hub'

  const resolveSub = (t: CommunityTab): HubSubTab =>
    t === 'mianjing' ? 'mianjing' : t === 'showcase' ? 'showcase' : 'guides'

  const [channel, setChannel] = useState<PrimaryChannel>(() => resolvePrimary(initialTab))
  const [hubSub, setHubSub] = useState<HubSubTab>(() => resolveSub(initialTab))
  const [activeId, setActiveId] = useState<string | undefined>(initialId)
  const [postComposerOpen, setPostComposerOpen] = useState(false)
  const [mjComposerOpen, setMjComposerOpen] = useState(false)

  // Live Clinic Snapshots + Give-to-Get Outcomes Radar
  const [snapshots, setSnapshots] = useState<ResumeSnapshotSummary[]>([])
  const [outcomes, setOutcomes] = useState<CommunityOutcomesPayload | null>(null)
  const [loadingClinic, setLoadingClinic] = useState(false)

  useEffect(() => {
    setChannel(resolvePrimary(initialTab))
    setHubSub(resolveSub(initialTab))
    setActiveId(initialId)
  }, [initialTab, initialId])

  useEffect(() => {
    if (isIntlNativeOnly) return
    setLoadingClinic(true)
    Promise.all([
      api.snapshots ? api.snapshots({ lang: isZh ? 'zh' : 'en', limit: 24 }).catch(() => []) : Promise.resolve([]),
      api.communityOutcomes ? api.communityOutcomes().catch(() => null) : Promise.resolve(null),
    ])
      .then(([snaps, out]) => {
        setSnapshots(snaps)
        setOutcomes(out)
      })
      .finally(() => setLoadingClinic(false))
  }, [isZh, isIntlNativeOnly])

  const switchChannel = (next: PrimaryChannel) => {
    setChannel(next)
    setActiveId(undefined)
    navigate({ page: 'community', communityTab: next })
  }

  const switchHubSub = (next: HubSubTab) => {
    setChannel('hub')
    setHubSub(next)
    setActiveId(undefined)
    navigate({ page: 'community', communityTab: next })
  }

  const selectItem = (nextTab: CommunityTab, id?: string) => {
    setChannel(resolvePrimary(nextTab))
    setHubSub(resolveSub(nextTab))
    setActiveId(id)
    navigate({ page: 'community', communityTab: nextTab, communityId: id })
  }

  const openPostComposer = () => {
    if (!isAuthed) {
      onRequireLogin?.(isZh ? '发帖求诊需先登录账号。' : 'Sign in to post in the Resume Clinic.')
      return
    }
    if (channel !== 'clinic') switchChannel('clinic')
    setPostComposerOpen(true)
  }

  const openMjComposer = () => {
    if (!isAuthed) {
      onRequireLogin?.(isZh ? '分享面经反哺需先登录账号。' : 'Sign in to share an interview debrief.')
      return
    }
    if (channel !== 'hub' || hubSub !== 'mianjing') switchHubSub('mianjing')
    setMjComposerOpen(true)
  }

  // JA / KO / DE / FR zero-ops native hub (100% mother-tongue playbooks + cloneable native templates)
  if (isIntlNativeOnly) {
    return (
      <PageShell tier="workspace" className="space-y-6">
        <PageHeader
          title={cc.title}
          subtitle={cc.subtitle}
          badge={<Badge tone="accent">{fmtCount(cc.playbooksBadge, { n: nativeGuides.length })}</Badge>}
          actions={
            <Button variant="primary" size="sm" icon="layout-grid" onClick={() => navigate({ page: 'templates' })}>
              {locale === 'ja'
                ? 'テンプレート一覧'
                : locale === 'ko'
                  ? '템플릿 전체 보기'
                  : locale === 'de'
                    ? 'Alle Vorlagen'
                    : 'Tous les modèles'}
            </Button>
          }
        />

        <ExperienceGuidesView
          selectedSlug={activeId}
          onSelectSlug={slug => selectItem('guides', slug)}
          onRequireLogin={onRequireLogin}
        />

        <section className="space-y-3 pt-2">
          <SectionHeader
            title={
              locale === 'ja'
                ? '日本語テンプレート・実例サンプル（ワンクリック複製）'
                : locale === 'ko'
                  ? '한국어 이력서·경력기술서 실전 샘플 (원클릭 복제)'
                  : locale === 'de'
                    ? 'Deutschsprachige Lebenslauf-Muster (1-Klick-Vorlage)'
                    : 'Exemples de CV français prêts à personnaliser'
            }
            badge={`${nativeTemplates.length}`}
          />
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {nativeTemplates.map(([id, meta]) => (
              <Card
                key={id}
                interactive
                padding="sm"
                onClick={() => navigate({ page: 'editor', templateId: id })}
                className="space-y-2.5"
              >
                <ResumeThumb
                  src={coverImgSrc(id, meta.slug)}
                  alt={getLocalizedTemplateName(meta, locale)}
                  className="rounded-[var(--radius-md)]"
                />
                <div className="space-y-1">
                  <div className="text-[13px] font-semibold text-[var(--ink-primary)] line-clamp-1">
                    {getLocalizedTemplateName(meta, locale)}
                  </div>
                  <div className="text-[11px] text-[var(--ink-muted)]">
                    {meta.pages ?? 1}P · {meta.defaultPaper === 'letter' ? 'US Letter' : 'A4'}
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </section>
      </PageShell>
    )
  }

  return (
    <PageShell tier="workspace" className="space-y-5">
      <PageHeader
        title={isZh ? '轻记简历 · 简历诊所与赛道实盘库' : 'NoteCV Resume Clinic & Career Playbooks'}
        subtitle={
          isZh
            ? '一键脱敏发画布红笔求诊，同行逐行提交 Diff 改写建议并一键同步编辑器 / MCP；结合母语宝典与真实面经防穿帮。'
            : 'Drop anonymized resumes for GitHub-PR style red-pen line critiques, browse real interview debriefs, and apply verified playbooks.'
        }
        badge={<Badge tone="accent">{fmtCount(cc.playbooksBadge, { n: nativeGuides.length })}</Badge>}
        actions={
          <div className="flex items-center gap-2 flex-wrap">
            <Button variant="ghost" size="sm" icon="sparkles" onClick={() => navigate({ page: 'tools', toolSlug: 'ats-resume-checker' })}>
              {isZh ? '免费 ATS/去 AI 味体检' : 'Free ATS Checker'}
            </Button>
            <Button variant="accent" size="sm" icon="plus" onClick={openMjComposer}>
              {cc.shareInterview}
            </Button>
            <Button variant="primary" size="sm" icon="edit" onClick={openPostComposer}>
              {isZh ? '发起简历求诊' : 'Request Critique'}
            </Button>
          </div>
        }
      />

      {/* Streamlined 2 Primary Hubs (Community Skins moved to /templates!) */}
      <div className="flex items-center justify-between gap-3 flex-wrap border-b border-[var(--border-default)] pb-1">
        <Tabs<PrimaryChannel>
          variant="underline"
          ariaLabel={cc.title}
          value={channel}
          onChange={switchChannel}
          options={[
            {
              value: 'hub',
              label: isZh ? '赛道实盘库（宝典 · 面经 · 范例）' : 'Track Hub (Playbooks · Debriefs · Samples)',
              icon: 'playbook',
            },
            {
              value: 'clinic',
              label: isZh ? '画布 PR 简历诊所' : 'Canvas PR Resume Clinic',
              icon: 'comment',
            },
          ]}
        />
        <Button variant="ghost" size="sm" icon="palette" onClick={() => navigate({ page: 'templates' })}>
          {isZh ? '社区原创皮肤已归位至「模板中心」→' : 'Community Skins live in Templates →'}
        </Button>
      </div>

      {/* HUB 1: Canvas PR Critique Clinic + Give-to-Get Outcomes Radar */}
      {channel === 'clinic' && (
        <div className="space-y-6">
          {/* Interactive Anonymized Canvas Snapshots Strip */}
          <section className="space-y-3">
            <SectionHeader
              title={isZh ? '可交互脱敏红笔诊所（点击简历任意行插红笔 PR，作者采纳获 +3 AI 额度）' : 'Interactive Anonymized Canvas Clinic'}
              description={
                isZh
                  ? '在编辑器顶栏点击「求诊 / 分享」即可一键生成独立脱敏快照与私人红笔外链，绝不修改原简历。'
                  : 'Click "Critique / Share" in the Editor toolbar to generate an anonymized snapshot without editing your original draft.'
              }
              badge={`${snapshots.length}`}
            />
            {loadingClinic ? (
              <div className="text-[12.5px] text-[var(--ink-muted)] py-4">{isZh ? '加载诊所快照中…' : 'Loading clinic snapshots…'}</div>
            ) : snapshots.length === 0 ? (
              <EmptyState
                icon="edit"
                title={isZh ? '暂无公开脱敏求诊快照' : 'No public clinic snapshots yet'}
                description={isZh ? '打开任意简历点击顶部「求诊 / 分享」即可发布第一份脱敏红笔快照。' : 'Open any resume and click Critique / Share to publish the first anonymized snapshot.'}
              />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {snapshots.map(snap => {
                  const tpl = CATALOG_MAP[snap.templateId]
                  return (
                    <Card
                      key={snap.id}
                      interactive
                      padding="md"
                      onClick={() => navigate({ page: 'review', snapshotId: snap.id })}
                      className="flex flex-col justify-between gap-3"
                    >
                      <div className="flex items-start gap-3">
                        <div className="w-[62px] shrink-0">
                          <ResumeThumb
                            src={snap.coverUrl || coverImgSrc(snap.templateId, tpl?.slug)}
                            alt={snap.title}
                            className="rounded-[var(--radius-sm)]"
                          />
                        </div>
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <Badge tone="success">{isZh ? '已脱敏' : 'PII Safe'}</Badge>
                            <Badge tone="accent">{getTrackLabel(snap.track, !isZh)}</Badge>
                          </div>
                          <h3 className="text-[14px] font-semibold text-[var(--ink-primary)] line-clamp-2 leading-snug">
                            {snap.title}
                          </h3>
                          {snap.critiqueMeta?.funnel && (
                            <p className="text-[11.5px] text-[var(--status-warning-fg)] font-medium">
                              {snap.critiqueMeta.funnel}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center justify-between pt-2 border-t border-[var(--border-default)] text-[11.5px] text-[var(--ink-muted)]">
                        <span>
                          {snap.pinCount ?? 0} {isZh ? '枚红笔' : 'pins'} · {snap.adoptedCount ?? 0}{' '}
                          {isZh ? '已采纳' : 'accepted'}
                        </span>
                        <span className="text-[var(--action-primary-bg)] font-medium inline-flex items-center gap-1">
                          {isZh ? '进画布打红笔' : 'Open Canvas'}
                          <Icon name="arrow-right" size={12} />
                        </span>
                      </div>
                    </Card>
                  )
                })}
              </div>
            )}
          </section>

          {/* Give-to-Get Real Outcome Radar */}
          {outcomes && (
            <Card variant="sky" padding="md" className="space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="text-[14px] font-semibold text-[var(--ink-primary)]">
                      {isZh ? '实盘投递约面率雷达（Give-to-Get 共享情报）' : 'Real Outcome Conversion Radar (Give-to-Get)'}
                    </span>
                    <Badge tone={outcomes.unlocked ? 'success' : 'neutral'}>
                      {outcomes.unlocked
                        ? isZh
                          ? '已解锁'
                          : 'Unlocked'
                        : isZh
                          ? '贡献解锁'
                          : 'Contribute to Unlock'}
                    </Badge>
                  </div>
                  <p className="text-[12px] text-[var(--ink-secondary)]">
                    {outcomes.unlocked
                      ? isZh
                        ? `聚合脱敏实盘投递样本 ${outcomes.totalApplications} 条，辅助判断真实高召回模板与阶段转化。`
                        : `Aggregated from ${outcomes.totalApplications} anonymized tracked applications.`
                      : isZh
                        ? `记录 ≥3 条投递进度（当前 ${outcomes.requirements.currentProgress}/3）、分享 1 条真实面经，或在上方画布贡献 1 枚被采纳的红笔即可免费解锁完整分模板约面率雷达。`
                        : `Log 3+ applications (${outcomes.requirements.currentProgress}/3), share 1 interview debrief, or earn 1 accepted red-pen PR to unlock template callback rates.`}
                  </p>
                </div>
                {!outcomes.unlocked && (
                  <Button variant="primary" size="sm" onClick={() => navigate({ page: 'progress' })}>
                    {isZh ? '去记投递解锁' : 'Log Applications'}
                  </Button>
                )}
              </div>
              {outcomes.unlocked && outcomes.topTemplates.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                  {outcomes.topTemplates.slice(0, 3).map(row => (
                    <div
                      key={row.templateId}
                      className="rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-card)] px-3 py-2 flex items-center justify-between"
                    >
                      <span className="text-[12.5px] font-medium text-[var(--ink-primary)] truncate">
                        {CATALOG_MAP[row.templateId]
                          ? getLocalizedTemplateName(CATALOG_MAP[row.templateId], locale)
                          : row.templateId}
                      </span>
                      <Badge tone="success">{row.interviewRatePct}%</Badge>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )}

          {/* Structured Critique & Rewrite Case Posts */}
          <CommunityPostsView
            selectedId={activeId}
            onSelectId={id => selectItem('posts', id)}
            composerOpen={postComposerOpen}
            onOpenComposer={openPostComposer}
            onCloseComposer={() => setPostComposerOpen(false)}
            onRequireLogin={onRequireLogin}
          />
        </div>
      )}

      {/* HUB 2: Track Hub (Native Playbooks + Mianjing Anti-Grill + Real Samples) */}
      {channel === 'hub' && (
        <div className="space-y-4">
          <div className="flex items-center gap-2 flex-wrap">
            {(
              [
                { id: 'guides', label: isZh ? `简历经验宝典 (${nativeGuides.length})` : `Playbooks (${nativeGuides.length})` },
                { id: 'mianjing', label: isZh ? '面经反哺 & 防穿帮库' : 'Interview Debriefs' },
                { id: 'showcase', label: isZh ? '公开上岸范例墙' : 'Public Sample Wall' },
              ] as const
            ).map(item => (
              <button
                key={item.id}
                type="button"
                onClick={() => switchHubSub(item.id)}
                className={`h-8 px-3.5 rounded-full text-[12.5px] font-medium cursor-pointer transition-colors ${
                  hubSub === item.id
                    ? 'bg-[var(--action-primary-bg)] text-white'
                    : 'bg-[var(--surface-subtle)] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {hubSub === 'guides' && (
            <ExperienceGuidesView
              selectedSlug={activeId}
              onSelectSlug={slug => selectItem('guides', slug)}
              onRequireLogin={onRequireLogin}
            />
          )}

          {hubSub === 'mianjing' && (
            <MianjingView
              selectedId={activeId}
              onSelectId={id => selectItem('mianjing', id)}
              composerOpen={mjComposerOpen}
              onOpenComposer={openMjComposer}
              onCloseComposer={() => setMjComposerOpen(false)}
              onRequireLogin={onRequireLogin}
            />
          )}

          {hubSub === 'showcase' && <CommunityShowcaseView />}
        </div>
      )}

      {/* Keep unused import clean */}
      <span className="sr-only">{formatShortDate(0, locale)}</span>
    </PageShell>
  )
}
