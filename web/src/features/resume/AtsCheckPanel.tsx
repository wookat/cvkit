// 内置实时 ATS 纯文本体检与 JD 关键词匹配雷达面板（Figma Studio UI3 扁平零阴影 · 零 AI 额度消耗）
import { useMemo, useState } from 'react'
import { fmtEditor, getEditorCopy } from '../../core/editorCopy'
import { useI18n } from '../../core/i18n'
import { Badge, Button, Icon } from '../../design-system'
import { analyzeResumeAts } from './atsAnalyzer'
import type { PaperSize } from './renderContract'

export default function AtsCheckPanel({
  md,
  pageCount,
  contentHeightPx,
  overflowPx,
  targetPages,
  paperSize,
  hasPhoto,
  atsBlind,
  onEnableAtsBlind,
  jdText: controlledJd,
  onJdChange,
  onAskAi,
}: {
  md: string
  pageCount?: number
  contentHeightPx?: number
  overflowPx?: number
  targetPages?: number | null
  paperSize: PaperSize
  hasPhoto: boolean
  atsBlind: boolean
  onEnableAtsBlind?: () => void
  jdText?: string
  onJdChange?: (jd: string) => void
  onAskAi?: (prompt: string) => void
}) {
  const { locale, t } = useI18n()
  const ec = getEditorCopy(locale)
  const isZh = locale === 'zh' || locale === 'zh-TW'
  const [localJd, setLocalJd] = useState('')
  const jdText = controlledJd !== undefined ? controlledJd : localJd
  const setJdText = (next: string) => {
    if (onJdChange) onJdChange(next)
    else setLocalJd(next)
  }
  const [showPlainText, setShowPlainText] = useState(false)

  const report = useMemo(
    () =>
      analyzeResumeAts(md, {
        jd: jdText,
        pageCount,
        contentHeightPx,
        overflowPx,
        targetPages,
        paperSize,
        hasPhoto,
        atsBlind,
      }),
    [md, jdText, pageCount, contentHeightPx, overflowPx, targetPages, paperSize, hasPhoto, atsBlind],
  )

  const scoreTone =
    report.score >= 85
      ? 'text-[var(--status-success-fg)]'
      : report.score >= 65
        ? 'text-[var(--accent-fg)]'
        : 'text-[var(--status-danger-fg)]'

  const scoreBarColor =
    report.score >= 85
      ? 'var(--status-success-fg)'
      : report.score >= 65
        ? 'var(--action-primary-bg)'
        : 'var(--status-danger-solid)'

  return (
    <div className="divide-y divide-[var(--border-default)] text-xs">
      {/* 1. 评分与基础指标 */}
      <div className="p-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold text-[var(--ink-primary)]">{t('ats.scoreTitle')}</span>
          <span className={`font-studio-mono text-[15px] font-bold ${scoreTone}`}>{report.score}/100</span>
        </div>

        <div className="h-1.5 rounded-full bg-[var(--surface-subtle)] overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-150"
            style={{ width: `${report.score}%`, backgroundColor: scoreBarColor }}
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="p-2.5 rounded-[var(--radius-lg)] bg-[var(--surface-sky)]">
            <div className="text-[10.5px] text-[var(--ink-muted)]">{t('ats.metricsCount')}</div>
            <div className="font-studio-mono text-[13px] font-semibold text-[var(--ink-primary)] mt-0.5">
              {report.metricsCount}
            </div>
          </div>
          <div className="p-2.5 rounded-[var(--radius-lg)] bg-[var(--surface-sky)]">
            <div className="text-[10.5px] text-[var(--ink-muted)]">{t('ats.wordCount')}</div>
            <div className="font-studio-mono text-[13px] font-semibold text-[var(--ink-primary)] mt-0.5">
              {report.wordCount}
            </div>
          </div>
        </div>

        {onAskAi && (report.score < 90 || report.checks.some(c => c.status !== 'pass')) && (
          <Button
            variant="accent"
            size="sm"
            icon="sparkles"
            className="w-full"
            onClick={() => {
              const issues = report.checks
                .filter(c => c.status !== 'pass')
                .map(c => (isZh ? `${c.labelZh}（${c.detailZh}）` : `${c.labelEn} (${c.detailEn})`))
                .join(isZh ? '；' : '; ')
              onAskAi(
                isZh
                  ? `当前 ATS 体检评分 ${report.score}/100（量化指标 ${report.metricsCount} 处）。待优化项：${
                      issues || '进一步提升量化表达与核心成果密度'
                    }。请直接动手修改简历解决这些问题，改完后执行 ATS 复检并汇报提升幅度。`
                  : `Current ATS score is ${report.score}/100 (${report.metricsCount} quantified metrics). Items to improve: ${
                      issues || 'increase quantified impact and concise XYZ wording'
                    }. Directly edit the resume to fix these issues, then re-run run_ats_audit and report the improvement.`,
              )
            }}
          >
            {ec.ats.fixWithAi}
          </Button>
        )}
      </div>

      {/* 2. 结构与合规检查清单 */}
      <div className="p-3 space-y-2">
        <div className="text-[11px] font-semibold text-[var(--ink-primary)]">{t('ats.checksTitle')}</div>
        <div className="space-y-1.5">
          {report.checks.map(chk => {
            const dotClass =
              chk.status === 'pass'
                ? 'bg-[var(--status-success-fg)]'
                : chk.status === 'warn'
                  ? 'bg-[var(--status-warning-fg)]'
                  : 'bg-[var(--status-danger-solid)]'
            return (
              <div
                key={chk.id}
                className="p-2.5 rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] space-y-1"
              >
                <div className="flex items-start gap-1.5">
                  <span className={`w-1.5 h-1.5 rounded-full mt-1.5 shrink-0 ${dotClass}`} />
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] font-medium text-[var(--ink-primary)] leading-snug">
                      {(locale !== 'zh' && locale !== 'zh-TW') ? chk.labelEn : chk.labelZh}
                    </div>
                    <div className="text-[10px] text-[var(--ink-muted)] leading-relaxed mt-0.5">
                      {(locale !== 'zh' && locale !== 'zh-TW') ? chk.detailEn : chk.detailZh}
                    </div>
                  </div>
                </div>
                {chk.id === 'photo-compliance' && chk.status === 'warn' && onEnableAtsBlind && (
                  <Button variant="secondary" size="sm" className="w-full mt-1" onClick={onEnableAtsBlind}>
                    {t('inspector.atsBlindTitle')}
                  </Button>
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* 3. 目标 JD 关键词匹配雷达（本地实时、0 AI 消耗） */}
      <div className="p-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold text-[var(--ink-primary)]">{t('ats.jdTitle')}</span>
          {report.jdMatch && (
            <Badge
              tone={report.jdMatch.percent >= 70 ? 'success' : report.jdMatch.percent >= 40 ? 'accent' : 'warning'}
              className="font-studio-mono"
            >
              {report.jdMatch.percent}%
            </Badge>
          )}
        </div>

        <textarea
          aria-label={t('ats.jdTitle')}
          rows={4}
          value={jdText}
          onChange={e => setJdText(e.target.value)}
          placeholder={t('ats.jdPlaceholder')}
          className="w-full p-2 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-subtle)] focus:bg-[var(--surface-card)] focus:border-[var(--brand-ring)] text-[11px] leading-relaxed text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] resize-y outline-none transition-colors"
        />

        {report.jdMatch && (
          <div className="space-y-2">
            {report.jdMatch.matched.length > 0 && (
              <div className="space-y-1">
                <div className="text-[10.5px] font-medium text-[var(--status-success-fg)]">
                  {t('ats.jdMatched', { count: report.jdMatch.matched.length })}
                </div>
                <div className="flex flex-wrap gap-1">
                  {report.jdMatch.matched.map(kw => (
                    <span
                      key={kw}
                      className="px-2 py-0.5 rounded-full bg-[var(--status-success-bg)] text-[var(--status-success-fg)] font-studio-mono text-[10px]"
                    >
                      {kw}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {report.jdMatch.missing.length > 0 && (
              <div className="space-y-1">
                <div className="text-[10.5px] font-medium text-[var(--status-warning-fg)]">
                  {t('ats.jdMissing', { count: report.jdMatch.missing.length })}
                </div>
                <div className="flex flex-wrap gap-1">
                  {report.jdMatch.missing.map(kw => (
                    <span
                      key={kw}
                      className="px-2 py-0.5 rounded-full border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] text-[var(--status-warning-fg)] font-studio-mono text-[10px]"
                    >
                      {kw}
                    </span>
                  ))}
                </div>
                {onAskAi && (
                  <Button
                    variant="primary"
                    size="sm"
                    icon="sparkles"
                    className="w-full mt-1.5"
                    onClick={() =>
                      onAskAi(
                        isZh
                          ? `对照我粘贴的目标岗位 JD，当前关键词命中率 ${report.jdMatch?.percent ?? 0}%，缺失关键词包括：${report.jdMatch?.missing
                              .slice(0, 12)
                              .join('、')}。请结合我的真实经历自然融入相关关键词、强化匹配表述（严禁捏造未做过的经历），改完后执行 ATS 复检汇报新命中率。`
                          : `Against my pasted target JD, current keyword match is ${report.jdMatch?.percent ?? 0}%. Missing keywords: ${report.jdMatch?.missing
                              .slice(0, 12)
                              .join(', ')}. Naturally weave genuinely relevant keywords into my real experience (never fabricate facts), then run run_ats_audit and report the updated match rate.`,
                      )
                    }
                  >
                    {fmtEditor(ec.ats.weaveKeywordsBtn, { count: report.jdMatch.missing.length })}
                  </Button>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* 4. ATS 纯文本线性提取视图 */}
      <div className="p-3 space-y-2">
        <button
          type="button"
          onClick={() => setShowPlainText(v => !v)}
          className="w-full flex items-center justify-between text-left cursor-pointer"
        >
          <div>
            <div className="text-[11px] font-semibold text-[var(--ink-primary)]">{t('ats.plainTextTitle')}</div>
            <div className="text-[10px] text-[var(--ink-muted)]">{t('ats.plainTextHint')}</div>
          </div>
          <Icon
            name={showPlainText ? 'chevron-down' : 'chevron-right'}
            size={13}
            className="text-[var(--ink-muted)] shrink-0"
          />
        </button>

        {showPlainText && (
          <pre className="max-h-56 overflow-auto p-2.5 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-canvas)] font-studio-mono text-[10px] leading-[1.55] text-[var(--ink-secondary)] whitespace-pre-wrap break-words">
            {report.plainText || '—'}
          </pre>
        )}
      </div>
    </div>
  )
}
