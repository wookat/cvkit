// 画布 PR 简历诊所独立详情页（/review/:snapshotId）：左侧交互式脱敏简历行选 + 右侧折叠 30 秒 ATS 体检 + 同行红笔 Diff PR + 作者一键 Accept 采纳同步编辑器/MCP
import { useCallback, useEffect, useMemo, useState } from 'react'
import type { ResumeSnapshotDetail, SnapshotReviewTag } from '../../../../shared/types'
import { useFeedback } from '../../components/Feedback'
import { api } from '../../core/api/client'
import { useAuth } from '../../core/auth'
import { useI18n } from '../../core/i18n'
import { navigate } from '../../core/router'
import { Badge, Button, Card, EmptyState, Icon, PageShell, Select, Skeleton, Textarea } from '../../design-system'
import { analyzeResumeAts } from '../resume/atsAnalyzer'

const TAG_LABELS: Record<SnapshotReviewTag, { zh: string; en: string; tone: 'danger' | 'warning' | 'accent' | 'neutral' }> = {
  quantify: { zh: '缺量化指标', en: 'Needs Metrics', tone: 'accent' },
  ai_slop: { zh: 'AI 套话味重', en: 'AI Slop', tone: 'danger' },
  weak_verb: { zh: '动词偏弱', en: 'Weak Verb', tone: 'warning' },
  grill_risk: { zh: '一面易穿帮', en: 'Interview Grill Risk', tone: 'danger' },
  layout: { zh: '排版/溢页', en: 'Layout / Fit', tone: 'neutral' },
  other: { zh: '其他建议', en: 'General', tone: 'neutral' },
}

export default function ClinicReviewView({
  snapshotId,
  onRequireLogin,
}: {
  snapshotId: string
  onRequireLogin?: (reason: string) => void
}) {
  const { isAuthed } = useAuth()
  const { isZh } = useI18n()
  const { toast } = useFeedback()

  const [detail, setDetail] = useState<ResumeSnapshotDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showAts, setShowAts] = useState(false)

  // Selected line for dropping a red-pen PR pin
  const [selectedLine, setSelectedLine] = useState<number | null>(null)
  const [selectedExcerpt, setSelectedExcerpt] = useState('')
  const [selectedSection, setSelectedSection] = useState('')
  const [tag, setTag] = useState<SnapshotReviewTag>('quantify')
  const [comment, setComment] = useState('')
  const [suggestedMd, setSuggestedMd] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [adoptingId, setAdoptingId] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await api.snapshot(snapshotId)
      setDetail(data)
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : isZh ? '快照不存在或已过期' : 'Snapshot not found or expired')
    } finally {
      setLoading(false)
    }
  }, [snapshotId, isZh])

  useEffect(() => {
    void load()
  }, [load])

  const parsedLines = useMemo(() => {
    if (!detail?.contentMd) return []
    let curSection = ''
    return detail.contentMd.split('\n').map((raw, idx) => {
      const trimmed = raw.trim()
      if (trimmed.startsWith('## ')) curSection = trimmed.replace(/^##\s+/, '')
      return {
        lineNo: idx + 1,
        raw,
        section: curSection,
        isDirective: /^:::/i.test(trimmed) || trimmed === '|||' || trimmed === '',
        isHeading: /^#{1,3}\s+/.test(trimmed),
      }
    })
  }, [detail?.contentMd])

  const atsReport = useMemo(
    () => (detail ? analyzeResumeAts(detail.contentMd) : null),
    [detail],
  )

  const pinCountByLine = useMemo(() => {
    const m = new Map<number, number>()
    for (const p of detail?.pins ?? []) {
      if (p.lineStart) m.set(p.lineStart, (m.get(p.lineStart) ?? 0) + 1)
    }
    return m
  }, [detail?.pins])

  const handleSubmitPin = async () => {
    if (!isAuthed) {
      onRequireLogin?.(isZh ? '登录后即可在画布上插红笔批注（作者采纳后获 +3 AI 额度）' : 'Sign in to drop a red-pen PR suggestion.')
      return
    }
    if (comment.trim().length < 4) {
      toast(isZh ? '请至少填写 4 字具体修改建议' : 'Please write at least 4 characters of concrete feedback.', 'error')
      return
    }
    setSubmitting(true)
    try {
      await api.createSnapshotPin(snapshotId, {
        tag,
        lineStart: selectedLine,
        lineEnd: selectedLine,
        sectionTitle: selectedSection,
        excerpt: selectedExcerpt,
        comment: comment.trim(),
        suggestedMd: suggestedMd.trim(),
      })
      setComment('')
      setSuggestedMd('')
      setSelectedLine(null)
      setSelectedExcerpt('')
      toast(isZh ? '已插下红笔批注！作者采纳后你将自动获 +3 AI 额度' : 'Red-pen PR pin added!', 'success')
      await load()
    } catch (e: unknown) {
      toast(e instanceof Error ? e.message : isZh ? '提交批注失败' : 'Failed to submit pin', 'error')
    } finally {
      setSubmitting(false)
    }
  }

  const handleAdopt = async (pinId: string) => {
    setAdoptingId(pinId)
    try {
      const res = await api.adoptSnapshotPin(snapshotId, pinId)
      toast(
        res.adoptedGuidanceId
          ? isZh
            ? '已采纳并同步至编辑器与 MCP 待改清单！打开编辑器或让 Agent 一键改稿'
            : 'Accepted & synced to Editor + MCP guidance queue!'
          : isZh
            ? '已采纳此红笔建议'
            : 'Accepted this suggestion!',
        'success',
      )
      await load()
    } catch (e: unknown) {
      toast(e instanceof Error ? e.message : isZh ? '采纳失败' : 'Failed to adopt', 'error')
    } finally {
      setAdoptingId(null)
    }
  }

  if (loading) {
    return (
      <PageShell tier="workspace" className="space-y-4">
        <Skeleton className="h-10 w-72" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <Skeleton className="h-[520px] lg:col-span-7" />
          <Skeleton className="h-[520px] lg:col-span-5" />
        </div>
      </PageShell>
    )
  }

  if (error || !detail) {
    return (
      <PageShell tier="workspace">
        <EmptyState
          icon="alert-circle"
          title={isZh ? '求诊快照不存在或已过期' : 'Review snapshot not found'}
          description={error || (isZh ? '请确认链接是否正确或返回简历诊所查看最新求诊案例。' : 'Check the link or browse public clinic reviews.')}
          action={
            <Button variant="primary" size="sm" onClick={() => navigate({ page: 'community', communityTab: 'clinic' })}>
              {isZh ? '返回简历诊所' : 'Back to Resume Clinic'}
            </Button>
          }
        />
      </PageShell>
    )
  }

  return (
    <PageShell tier="workspace" className="space-y-4">
      {/* Top context bar */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2.5 flex-wrap">
          <Button variant="ghost" size="sm" icon="arrow-left" onClick={() => navigate({ page: 'community', communityTab: 'clinic' })}>
            {isZh ? '简历诊所' : 'Resume Clinic'}
          </Button>
          <h1 className="text-[18px] font-semibold text-[var(--ink-primary)]">{detail.title}</h1>
          <Badge tone="success">{isZh ? '已自动脱敏' : 'Anonymized'}</Badge>
          {detail.critiqueMeta?.targetRole && <Badge tone="accent">{detail.critiqueMeta.targetRole}</Badge>}
          {detail.critiqueMeta?.yoe && <Badge tone="neutral">{detail.critiqueMeta.yoe}</Badge>}
          {detail.critiqueMeta?.funnel && <Badge tone="warning">{detail.critiqueMeta.funnel}</Badge>}
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            icon="copy"
            onClick={() => {
              void navigator.clipboard.writeText(window.location.href)
              toast(isZh ? '已复制画布红笔链接' : 'Copied review link', 'success')
            }}
          >
            {isZh ? '复制求诊链接' : 'Copy Link'}
          </Button>
          {detail.isOwner && detail.resumeId && (
            <Button
              variant="primary"
              size="sm"
              icon="edit"
              onClick={() => navigate({ page: 'editor', resumeId: detail.resumeId ?? undefined })}
            >
              {isZh ? '回编辑器应用已采纳红笔' : 'Apply in Editor'}
            </Button>
          )}
          <Button
            variant="ghost"
            size="sm"
            icon="layout-grid"
            onClick={() => navigate({ page: 'editor', templateId: detail.templateId })}
          >
            {isZh ? '套用同款皮肤' : 'Use Skin'}
          </Button>
        </div>
      </div>

      {/* Split Canvas + PR Review Column */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Clickable Line-Anchored Anonymized Resume Sheet */}
        <Card padding="md" className="lg:col-span-7 space-y-2">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--border-default)]">
            <span className="text-[12.5px] font-semibold text-[var(--ink-primary)] flex items-center gap-1.5">
              <Icon name="edit" size={14} className="text-[var(--status-danger-fg)]" />
              {isZh ? '点击任意简历行即可插红笔批注（支持改前/改后 Diff）' : 'Click any line below to drop a Red-Pen PR suggestion'}
            </span>
            <span className="text-[11.5px] text-[var(--ink-muted)] font-mono">
              {detail.pins.length} {isZh ? '枚红笔' : 'pins'}
            </span>
          </div>

          <div className="rounded-[var(--radius-md)] border border-[var(--border-default)] bg-white dark:bg-[var(--surface-canvas)] p-4 sm:p-5 space-y-1 font-sans">
            {parsedLines.map(ln => {
              if (ln.isDirective) return null
              const isSelected = selectedLine === ln.lineNo
              const pinCount = pinCountByLine.get(ln.lineNo) ?? 0
              const cleanText = ln.raw
                .replace(/\{[0-9LCRJ\s]+\}/g, '')
                .replace(/:[a-z0-9-]+:/gi, '')
                .replace(/\|\|/g, ' · ')
                .trim()
              if (!cleanText) return null
              return (
                <button
                  key={ln.lineNo}
                  type="button"
                  onClick={() => {
                    setSelectedLine(ln.lineNo)
                    setSelectedExcerpt(cleanText.replace(/^#+\s*/, '').replace(/^[-*]\s*/, '').slice(0, 220))
                    setSelectedSection(ln.section)
                  }}
                  className={`w-full text-left group flex items-start gap-2.5 px-2.5 py-1.5 rounded-[var(--radius-sm)] transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[var(--status-danger-bg)]/80 ring-1 ring-[var(--status-danger-border)]'
                      : pinCount > 0
                        ? 'bg-[var(--accent-soft)]/35 hover:bg-[var(--accent-soft)]/60'
                        : 'hover:bg-[var(--surface-subtle)]'
                  }`}
                >
                  <span className="font-mono text-[10.5px] text-[var(--ink-muted)] w-6 shrink-0 pt-0.5 select-none">
                    L{ln.lineNo}
                  </span>
                  <span
                    className={`flex-1 text-[13px] leading-relaxed ${
                      ln.raw.trim().startsWith('# ')
                        ? 'text-[18px] font-bold text-[var(--ink-primary)]'
                        : ln.raw.trim().startsWith('## ')
                          ? 'text-[14px] font-bold text-[var(--action-primary-bg)] pt-1.5 border-b border-[var(--border-default)] pb-0.5'
                          : 'text-[var(--ink-primary)]'
                    }`}
                  >
                    {cleanText.replace(/^#+\s*/, '')}
                  </span>
                  {pinCount > 0 ? (
                    <span className="shrink-0 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[var(--status-danger-fg)] text-white text-[10.5px] font-semibold">
                      {pinCount}
                    </span>
                  ) : (
                    <span className="shrink-0 opacity-0 group-hover:opacity-100 text-[11px] text-[var(--status-danger-fg)] font-medium">
                      + {isZh ? '红笔' : 'Pin'}
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        </Card>

        {/* Right: Collapsed 30s ATS Pre-check + Pin Composer + Peer PR Feed */}
        <div className="lg:col-span-5 space-y-4">
          {/* Folded 30-Second Mechanical ATS Pre-Check (AI assists silently without hijacking human review) */}
          {atsReport && (
            <Card padding="sm" className="space-y-2">
              <button
                type="button"
                onClick={() => setShowAts(v => !v)}
                className="w-full flex items-center justify-between gap-2 text-left cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <Badge tone={atsReport.score >= 80 ? 'success' : atsReport.score >= 65 ? 'warning' : 'danger'}>
                    ATS {atsReport.score}/100
                  </Badge>
                  <span className="text-[12.5px] font-medium text-[var(--ink-primary)]">
                    {isZh ? '30 秒机械初筛摘要（帮人类点评者省去查排版）' : '30s Mechanical ATS Pre-Check'}
                  </span>
                </div>
                <Icon name={showAts ? 'chevron-up' : 'chevron-down'} size={14} className="text-[var(--ink-muted)]" />
              </button>
              {showAts && (
                <div className="pt-2 border-t border-[var(--border-default)] space-y-1.5 text-[12px] text-[var(--ink-secondary)]">
                  <div>
                    {isZh ? '量化指标：' : 'Quantified metrics: '}
                    <strong>{atsReport.metricsCount}</strong> · {isZh ? '体量：' : 'Words: '}
                    <strong>{atsReport.wordCount}</strong>
                  </div>
                  {atsReport.aiSlopFlags.length > 0 && (
                    <div className="text-[var(--status-danger-fg)]">
                      {isZh ? '检出 AI 味/雷区：' : 'AI-Slop flags: '}
                      {atsReport.aiSlopFlags.join(' · ')}
                    </div>
                  )}
                </div>
              )}
            </Card>
          )}

          {/* Red-Pen PR Pin Composer */}
          <Card padding="md" className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] font-semibold text-[var(--ink-primary)]">
                {selectedLine
                  ? isZh
                    ? `给第 L${selectedLine} 行插红笔建议`
                    : `Drop Red-Pen PR on Line L${selectedLine}`
                  : isZh
                    ? '写一条全局或划行红笔建议'
                    : 'Write a Red-Pen Critique Suggestion'}
              </span>
              {selectedLine && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedLine(null)
                    setSelectedExcerpt('')
                  }}
                  className="text-[11.5px] text-[var(--ink-muted)] hover:text-[var(--ink-primary)] cursor-pointer"
                >
                  {isZh ? '取消行绑定' : 'Clear line'}
                </button>
              )}
            </div>

            {selectedExcerpt && (
              <div className="rounded-[var(--radius-sm)] bg-[var(--status-danger-bg)]/50 border border-[var(--status-danger-border)] px-2.5 py-1.5 text-[12px] text-[var(--ink-primary)] line-clamp-2">
                <span className="font-mono text-[11px] text-[var(--status-danger-fg)] mr-1.5">−</span>
                {selectedExcerpt}
              </div>
            )}

            <Select
              label={isZh ? '问题标签' : 'Issue Tag'}
              value={tag}
              onChange={e => setTag(e.target.value as SnapshotReviewTag)}
              options={(Object.keys(TAG_LABELS) as SnapshotReviewTag[]).map(k => ({
                value: k,
                label: isZh ? TAG_LABELS[k].zh : TAG_LABELS[k].en,
              }))}
            />

            <Textarea
              label={isZh ? '毒辣点评 / 指出硬伤（必填）' : 'Concrete Critique (Required)'}
              rows={2}
              placeholder={
                isZh
                  ? '直接指出问题在哪、一面可能会被追问什么……'
                  : 'Point out the exact weakness or recruiter red flag…'
              }
              value={comment}
              onChange={e => setComment(e.target.value)}
            />

            <Textarea
              label={isZh ? '建议改写句（可选 · 生成红绿 Diff 供作者一键 Accept）' : 'Suggested Bullet Rewrite (Optional · Diff PR)'}
              rows={2}
              placeholder={
                isZh
                  ? '- 建议改写为：引入 XXX，将 P99 耗时由 240ms 降至 42ms…'
                  : '- Suggested XYZ rewrite: Reduced p99 latency by 42% by…'
              }
              value={suggestedMd}
              onChange={e => setSuggestedMd(e.target.value)}
            />

            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] text-[var(--ink-muted)]">
                {isZh ? '作者采纳后自动奖励 +3 AI 额度（防刷水评机制）' : '+3 AI credits awarded only when author Accepts'}
              </span>
              <Button variant="primary" size="sm" loading={submitting} onClick={() => void handleSubmitPin()}>
                {isZh ? '提交红笔 PR' : 'Submit PR Pin'}
              </Button>
            </div>
          </Card>

          {/* Existing PR Pins Feed */}
          <div className="space-y-3">
            {detail.pins.length === 0 ? (
              <Card padding="md" className="text-center text-[12.5px] text-[var(--ink-muted)]">
                {isZh ? '还没有同行红笔批注，点击左侧任意一行成为第一位点评者！' : 'No red-pen pins yet. Click any line on the left to add the first review!'}
              </Card>
            ) : (
              detail.pins.map(pin => {
                const tm = TAG_LABELS[pin.tag] ?? TAG_LABELS.other
                return (
                  <Card
                    key={pin.id}
                    padding="md"
                    className={`space-y-2.5 ${pin.adopted ? 'border-[var(--status-success-border)] bg-[var(--status-success-bg)]/25' : ''}`}
                  >
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <Badge tone={tm.tone}>{isZh ? tm.zh : tm.en}</Badge>
                        {pin.lineStart && <Badge tone="neutral">L{pin.lineStart}</Badge>}
                        {pin.authorRole === 'verified_mentor' && (
                          <Badge tone="accent">{isZh ? '认证前辈' : 'Mentor'}</Badge>
                        )}
                        {pin.adopted && <Badge tone="success">{isZh ? '已采纳 ✓' : 'Accepted ✓'}</Badge>}
                      </div>
                      <span className="text-[11.5px] text-[var(--ink-muted)]">{pin.authorName}</span>
                    </div>

                    {pin.excerpt && (
                      <div className="rounded-[var(--radius-sm)] bg-[var(--status-danger-bg)]/45 px-2.5 py-1.5 text-[12px] text-[var(--ink-secondary)]">
                        <span className="font-mono font-bold text-[var(--status-danger-fg)] mr-1.5">−</span>
                        {pin.excerpt}
                      </div>
                    )}

                    <p className="text-[13px] text-[var(--ink-primary)] leading-relaxed">{pin.comment}</p>

                    {pin.suggestedMd && (
                      <div className="rounded-[var(--radius-sm)] bg-[var(--status-success-bg)]/60 border border-[var(--status-success-border)] px-2.5 py-1.5 text-[12.5px] text-[var(--ink-primary)]">
                        <span className="font-mono font-bold text-[var(--status-success-fg)] mr-1.5">+</span>
                        {pin.suggestedMd}
                      </div>
                    )}

                    {detail.isOwner && !pin.adopted && (
                      <div className="flex justify-end pt-1">
                        <Button
                          variant="accent"
                          size="sm"
                          icon="check"
                          loading={adoptingId === pin.id}
                          onClick={() => void handleAdopt(pin.id)}
                        >
                          {isZh ? '采纳并同步至编辑器 / MCP' : 'Accept & Sync to Editor / MCP'}
                        </Button>
                      </div>
                    )}
                  </Card>
                )
              })
            )}
          </div>
        </div>
      </div>
    </PageShell>
  )
}
