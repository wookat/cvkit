// 免费零 API 求职微工具矩阵（/tools, /tools/ats-resume-checker, /tools/action-verbs, /tools/bullet-rewriter, /tools/global-resume-rules）
// 纯前端浏览器本地运行，零登录零数据上传，无缝导流至大简历母库（?prefill=）与 275 套多语种模板
import { useMemo, useState } from 'react'
import {
  ACTION_VERB_CATEGORIES,
  evaluateBulletXyz,
  WEAK_VERB_REPLACEMENTS,
} from '../../../../shared/actionVerbsData'
import { GLOBAL_RESUME_RULES, type GlobalResumeRule } from '../../../../shared/globalResumeRules'
import { getLocalizedTemplateName } from '../../../../shared/templateCatalogMeta'
import { useFeedback } from '../../components/Feedback'
import { useI18n } from '../../core/i18n'
import { navigate } from '../../core/router'
import { Badge, Button, Card, Icon, Input, PageHeader, PageShell, SectionHeader, Tabs, Textarea } from '../../design-system'
import { analyzeResumeAts } from '../resume/atsAnalyzer'
import { CATALOG_MAP } from '../resume/composer'

export type ToolTabSlug = 'ats-resume-checker' | 'action-verbs' | 'bullet-rewriter' | 'global-resume-rules'

const VALID_SLUGS: ReadonlySet<string> = new Set<ToolTabSlug>([
  'ats-resume-checker',
  'action-verbs',
  'bullet-rewriter',
  'global-resume-rules',
])

const SAMPLE_RESUME_EN = `# Alex Morgan
Austin, TX | alex.morgan@example.com | github.com/alexmorgan | linkedin.com/in/alexmorgan

## Experience
**Northstar Cloud** || Senior Backend Engineer || 2023.04 - Present
- Architected Redis write-through cache and re-indexed 12 PostgreSQL checkout tables, cutting P99 latency from 410ms to 74ms (-82%) at 22k QPS.
- Spearheaded cross-functional migration to Go microservices and leveraged Kafka event streaming across 8 billing domains.
- Responsible for maintaining CI/CD pipelines and mentoring 3 junior engineers.

## Skills
Go, TypeScript, PostgreSQL, Redis, Kubernetes, Terraform, gRPC`

const SAMPLE_JD_EN = `We are hiring a Senior Backend Engineer with deep experience in Go, PostgreSQL, Redis, Kubernetes, Kafka, observability (Prometheus/OpenTelemetry), distributed caching, and low-latency API design.`

const SAMPLE_RESUME_ZH = `# 陈知行
上海 · 138-0000-8826 · chen@example.com · github.com/chenzhixing

## 工作经历
**星云智联科技** || 高级后端工程师 || 2023.05 - 至今
- 重构订单核心分库索引并引入 Redis 多级缓存，将大促 P99 接口延迟由 410ms 压降至 74ms（-82%），平稳支撑 2.2 万 QPS。
- 负责微服务治理并赋能业务中台形成闭环，使用 Go、Kafka、Kubernetes 保障高可用。

## 专业技能
Go, TypeScript, PostgreSQL, Redis, Kafka, Kubernetes, Prometheus`

const SAMPLE_JD_ZH = `岗位要求：精通 Go、PostgreSQL、Redis、Kafka、Kubernetes，具备高并发缓存优化、分布式追踪（OpenTelemetry/Prometheus）与线上性能压测调优经验。`

export interface ToolsHubPageProps {
  toolSlug?: string
}

export default function ToolsHubPage({ toolSlug }: ToolsHubPageProps) {
  const { locale, isZh } = useI18n()
  const { toast } = useFeedback()

  const activeTool: ToolTabSlug =
    toolSlug && VALID_SLUGS.has(toolSlug) ? (toolSlug as ToolTabSlug) : 'ats-resume-checker'

  const switchTool = (next: ToolTabSlug) => {
    navigate({ page: 'tools', toolSlug: next })
  }

  // Tool 1: ATS & Anti-AI-Slop Checker
  const [resumeInput, setResumeInput] = useState(() => (isZh ? SAMPLE_RESUME_ZH : SAMPLE_RESUME_EN))
  const [jdInput, setJdInput] = useState(() => (isZh ? SAMPLE_JD_ZH : SAMPLE_JD_EN))
  const [showXray, setShowXray] = useState(false)

  const atsReport = useMemo(
    () => analyzeResumeAts(resumeInput, { jd: jdInput.trim() || undefined }),
    [resumeInput, jdInput],
  )

  // Tool 2: Action Verbs & KPI Bank
  const [verbCatId, setVerbCatId] = useState(ACTION_VERB_CATEGORIES[0].id)
  const [verbQuery, setVerbQuery] = useState('')
  const activeVerbCat = useMemo(
    () => ACTION_VERB_CATEGORIES.find(c => c.id === verbCatId) ?? ACTION_VERB_CATEGORIES[0],
    [verbCatId],
  )
  const filteredWeakWords = useMemo(() => {
    const q = verbQuery.trim().toLowerCase()
    const list = WEAK_VERB_REPLACEMENTS.filter(w => (isZh ? true : w.lang === 'en'))
    if (!q) return list
    return list.filter(
      w =>
        w.weak.toLowerCase().includes(q) ||
        w.alternatives.some(a => a.toLowerCase().includes(q)),
    )
  }, [verbQuery, isZh])

  // Tool 3: Google XYZ / STAR Bullet Grader & Formula Builder
  const [bulletLang, setBulletLang] = useState<'zh' | 'en'>(isZh ? 'zh' : 'en')
  const [bulletInput, setBulletInput] = useState(() =>
    isZh
      ? '负责优化推荐系统接口并参与缓存改造，提升了系统稳定性。'
      : 'Responsible for optimizing search APIs and spearheaded caching upgrades.',
  )
  const [xyzX, setXyzX] = useState('')
  const [xyzY, setXyzY] = useState('')
  const [xyzZ, setXyzZ] = useState('')
  const bulletScore = useMemo(() => evaluateBulletXyz(bulletInput, bulletLang), [bulletInput, bulletLang])

  const composedXyz = useMemo(() => {
    const x = xyzX.trim()
    const y = xyzY.trim()
    const z = xyzZ.trim()
    if (!x && !y && !z) return ''
    if (bulletLang === 'zh') {
      return `${z ? `通过${z}，` : ''}${x || '完成核心目标'}${y ? `，实现${y}` : ''}。`
    }
    return `${x || 'Delivered core outcome'}${y ? ` as measured by ${y}` : ''}${z ? `, by ${z}` : ''}.`
  }, [xyzX, xyzY, xyzZ, bulletLang])

  // Tool 4: Global 9-Country Resume Rules Matrix
  const [selectedCountry, setSelectedCountry] = useState<GlobalResumeRule['code']>(isZh ? 'CN' : 'US')
  const activeRule = useMemo(
    () => GLOBAL_RESUME_RULES.find(r => r.code === selectedCountry) ?? GLOBAL_RESUME_RULES[0],
    [selectedCountry],
  )

  const copyText = async (text: string, label?: string) => {
    try {
      await navigator.clipboard.writeText(text)
      toast(isZh ? `已复制：${label || text.slice(0, 24)}` : `Copied: ${label || text.slice(0, 24)}`, 'success')
    } catch {
      toast(isZh ? '复制失败，请手动选中复制' : 'Clipboard copy unavailable', 'error')
    }
  }

  const photoBadgeTone = (p: GlobalResumeRule['photoPolicy']) =>
    p === 'strictly-forbidden' ? 'danger' : p === 'discouraged' ? 'warning' : p === 'expected' ? 'accent' : 'neutral'

  const photoBadgeLabel = (p: GlobalResumeRule['photoPolicy']) => {
    if (isZh) {
      return p === 'strictly-forbidden'
        ? '严禁照片'
        : p === 'discouraged'
          ? '不建议放照片'
          : p === 'expected'
            ? '通常需证件照'
            : '照片可选'
    }
    return p === 'strictly-forbidden'
      ? 'Strictly No Photo'
      : p === 'discouraged'
        ? 'No Photo Recommended'
        : p === 'expected'
          ? 'Photo Expected (Formal)'
          : 'Photo Optional'
  }

  return (
    <PageShell tier="workspace" className="space-y-6">
      <PageHeader
        title={isZh ? '免费求职与简历微工具（纯本地运行 · 零登录）' : 'Free Resume & Career Micro-Tools'}
        subtitle={
          isZh
            ? 'ATS 解析与去 AI 味实时体检、16 行业简历强动词与 KPI 词库、Google XYZ 单句改写评分器、全球 9 国简历合规矩阵 —— 100% 浏览器本地计算，不上传隐私。'
            : 'Live ATS & Anti-AI-Slop checker, 16-industry strong action verbs, Google XYZ bullet grader, and 9-country compliance rules — 100% local in your browser, zero login required.'
        }
        badge={<Badge tone="accent">{isZh ? '4 款工具 · 永久免费' : '4 Free Local Tools'}</Badge>}
        actions={
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" icon="layers" onClick={() => navigate({ page: 'master' })}>
              {isZh ? '打开大简历母库' : 'Open Master CV'}
            </Button>
            <Button variant="primary" size="sm" icon="layout-grid" onClick={() => navigate({ page: 'templates' })}>
              {isZh ? '挑模板写简历' : 'Browse 275 Templates'}
            </Button>
          </div>
        }
      />

      <div className="border-b border-[var(--border-default)] pb-1">
        <Tabs<ToolTabSlug>
          variant="underline"
          ariaLabel={isZh ? '求职微工具切换' : 'Resume micro-tools'}
          value={activeTool}
          onChange={switchTool}
          options={[
            {
              value: 'ats-resume-checker',
              label: isZh ? 'ATS / 去 AI 味体检' : 'ATS & Anti-AI-Slop Checker',
              icon: 'check',
            },
            {
              value: 'action-verbs',
              label: isZh ? '16 行业强动词与 KPI 词库' : '16-Industry Action Verbs',
              icon: 'sparkles',
            },
            {
              value: 'bullet-rewriter',
              label: isZh ? 'XYZ / STAR 经历改写器' : 'XYZ / STAR Bullet Grader',
              icon: 'edit',
            },
            {
              value: 'global-resume-rules',
              label: isZh ? '全球 9 国简历规范自查' : '9-Country Global Rules',
              icon: 'globe',
            },
          ]}
        />
      </div>

      {/* TOOL 1: Live ATS, JD Match, Plain-Text X-Ray & Anti-AI-Slop Checker */}
      {activeTool === 'ats-resume-checker' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-7 space-y-4">
            <Card padding="md" className="space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <h2 className="text-[14.5px] font-semibold text-[var(--ink-primary)]">
                  {isZh ? '1. 粘贴简历纯文本或 Markdown' : '1. Paste Resume Text or Markdown'}
                </h2>
                <div className="flex items-center gap-1.5">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setResumeInput(isZh ? SAMPLE_RESUME_ZH : SAMPLE_RESUME_EN)
                      setJdInput(isZh ? SAMPLE_JD_ZH : SAMPLE_JD_EN)
                    }}
                  >
                    {isZh ? '填入示例' : 'Load Sample'}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setResumeInput('')
                      setJdInput('')
                    }}
                  >
                    {isZh ? '清空' : 'Clear'}
                  </Button>
                </div>
              </div>
              <Textarea
                rows={10}
                value={resumeInput}
                onChange={e => setResumeInput(e.target.value)}
                placeholder={isZh ? '粘贴你的简历内容…' : 'Paste your resume text or Markdown…'}
              />
            </Card>

            <Card padding="md" className="space-y-3">
              <h2 className="text-[14.5px] font-semibold text-[var(--ink-primary)]">
                {isZh ? '2. 粘贴目标职位描述 JD（可选，实时算关键词匹配度）' : '2. Target Job Description (Optional — Live Keyword Match)'}
              </h2>
              <Textarea
                rows={4}
                value={jdInput}
                onChange={e => setJdInput(e.target.value)}
                placeholder={isZh ? '粘贴岗位职责与任职要求…' : 'Paste the job description to uncover missing ATS keywords…'}
              />
            </Card>
          </div>

          <div className="lg:col-span-5 space-y-4">
            <Card padding="md" className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-[12px] text-[var(--ink-muted)]">
                    {isZh ? 'ATS 解析与表达健康分' : 'ATS & Impact Score'}
                  </div>
                  <div className="text-[32px] font-bold leading-tight text-[var(--ink-primary)] tabular-nums">
                    {atsReport.score}
                    <span className="text-[14px] font-normal text-[var(--ink-muted)]"> / 100</span>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5 justify-end">
                  <Badge tone={atsReport.aiSlopFlags.length === 0 ? 'success' : 'warning'}>
                    {isZh
                      ? atsReport.aiSlopFlags.length === 0
                        ? '零 AI 套话'
                        : `${atsReport.aiSlopFlags.length} 处 AI 套话`
                      : atsReport.aiSlopFlags.length === 0
                        ? 'Zero AI Slop'
                        : `${atsReport.aiSlopFlags.length} AI Cliché(s)`}
                  </Badge>
                  <Badge tone={atsReport.metricsCount >= 4 ? 'success' : 'warning'}>
                    {isZh ? `${atsReport.metricsCount} 处量化数字` : `${atsReport.metricsCount} metrics`}
                  </Badge>
                </div>
              </div>

              {atsReport.jdMatch && (
                <div className="p-3 rounded-[var(--radius-md)] bg-[var(--surface-subtle)] border border-[var(--border-default)] space-y-2">
                  <div className="flex items-center justify-between text-[12.5px]">
                    <span className="font-semibold text-[var(--ink-primary)]">
                      {isZh ? 'JD 关键词命中率' : 'JD Keyword Match'}
                    </span>
                    <span className="font-bold text-[var(--accent-fg)] tabular-nums">{atsReport.jdMatch.percent}%</span>
                  </div>
                  {atsReport.jdMatch.missing.length > 0 && (
                    <div className="space-y-1">
                      <div className="text-[11.5px] text-[var(--ink-muted)]">
                        {isZh ? '待补充的高频 JD 词：' : 'Missing JD keywords:'}
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {atsReport.jdMatch.missing.slice(0, 12).map(kw => (
                          <Badge key={kw} tone="warning">
                            {kw}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {atsReport.aiSlopFlags.length > 0 && (
                <div className="p-3 rounded-[var(--radius-md)] border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] space-y-1">
                  <div className="text-[12px] font-semibold text-[var(--ink-primary)]">
                    {isZh ? '检测到疑似 AI 套话 / 空洞高频词' : 'Anti-AI-Slop Detector Flags'}
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {atsReport.aiSlopFlags.map(f => (
                      <Badge key={f} tone="danger">
                        {f}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-2">
                {atsReport.checks.map(chk => (
                  <div
                    key={chk.id}
                    className="flex items-start gap-2 text-[12.5px] p-2 rounded-[var(--radius-md)] border border-[var(--border-default)]"
                  >
                    <Badge tone={chk.status === 'pass' ? 'success' : chk.status === 'warn' ? 'warning' : 'danger'}>
                      {chk.status === 'pass' ? 'OK' : chk.status === 'warn' ? 'WARN' : 'FIX'}
                    </Badge>
                    <div className="min-w-0">
                      <div className="font-medium text-[var(--ink-primary)]">{isZh ? chk.labelZh : chk.labelEn}</div>
                      <div className="text-[11.5px] text-[var(--ink-muted)]">{isZh ? chk.detailZh : chk.detailEn}</div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border-default)]">
                <Button variant="ghost" size="sm" onClick={() => setShowXray(v => !v)}>
                  {showXray
                    ? isZh
                      ? '隐藏 ATS 纯文本透视'
                      : 'Hide Plain-Text X-Ray'
                    : isZh
                      ? '查看 ATS 纯文本 X-Ray'
                      : 'Inspect ATS Plain-Text X-Ray'}
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => navigate({ page: 'master', openCapture: true, prefill: resumeInput.slice(0, 1200) })}
                >
                  {isZh ? '带入大简历母库精修 →' : 'Import into Master CV →'}
                </Button>
              </div>

              {showXray && (
                <pre className="p-3 rounded-[var(--radius-md)] bg-[var(--surface-subtle)] border border-[var(--border-default)] text-[11.5px] font-studio-mono whitespace-pre-wrap max-h-60 overflow-auto text-[var(--ink-secondary)]">
                  {atsReport.plainText || (isZh ? '（空）' : '(empty)')}
                </pre>
              )}
            </Card>
          </div>
        </div>
      )}

      {/* TOOL 2: 16-Industry Action Verbs & Quantified KPI Bank */}
      {activeTool === 'action-verbs' && (
        <div className="space-y-5">
          <div className="flex flex-wrap gap-1.5">
            {ACTION_VERB_CATEGORIES.map(cat => {
              const active = cat.id === activeVerbCat.id
              return (
                <button
                  key={cat.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setVerbCatId(cat.id)}
                  className={`h-8 px-3 rounded-[var(--radius-full)] text-[12.5px] font-medium border cursor-pointer transition-colors ${
                    active
                      ? 'bg-[var(--action-primary-bg)] text-white border-transparent'
                      : 'bg-[var(--surface-card)] text-[var(--ink-secondary)] border-[var(--border-default)] hover:border-[var(--brand-ring)]'
                  }`}
                >
                  {isZh ? cat.nameZh : cat.nameEn}
                </button>
              )
            })}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <Card padding="md" className="lg:col-span-7 space-y-4">
              <SectionHeader
                title={isZh ? `${activeVerbCat.nameZh} · 强动作动词（点击即复制）` : `${activeVerbCat.nameEn} · Power Verbs (Click to Copy)`}
                badge={`${activeVerbCat.verbsEn.length * 2}`}
              />
              <div className="space-y-3">
                <div>
                  <div className="text-[11.5px] font-semibold text-[var(--ink-muted)] mb-2">
                    {isZh ? '中文高频强动词' : 'English Action Verbs'}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(isZh ? activeVerbCat.verbsZh : activeVerbCat.verbsEn).map(v => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => void copyText(v)}
                        className="px-2.5 py-1 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-subtle)] hover:border-[var(--brand-ring)] hover:text-[var(--accent-fg)] text-[12.5px] font-medium text-[var(--ink-primary)] cursor-pointer transition-colors"
                      >
                        {v}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="text-[11.5px] font-semibold text-[var(--ink-muted)] mb-2">
                    {isZh ? '对应英文强动词（外企 / 英文简历）' : 'Chinese Equivalents (Bilingual / CN Roles)'}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(isZh ? activeVerbCat.verbsEn : activeVerbCat.verbsZh).map(v => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => void copyText(v)}
                        className="px-2.5 py-1 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-card)] hover:border-[var(--brand-ring)] text-[12px] text-[var(--ink-secondary)] cursor-pointer transition-colors"
                      >
                        {v}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-[var(--border-default)] space-y-2">
                <div className="text-[12px] font-semibold text-[var(--ink-primary)]">
                  {isZh ? '面试官最认的 6 个量化 KPI 抓手' : 'Top 6 Recruiter-Grade KPIs'}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(isZh ? activeVerbCat.kpiHintsZh : activeVerbCat.kpiHintsEn).map(kpi => (
                    <Badge key={kpi} tone="accent">
                      {kpi}
                    </Badge>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                <div className="p-3 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-subtle)]/50 space-y-1">
                  <Badge tone="danger">{isZh ? '改前 · 流水账' : 'Before · Duty Fluff'}</Badge>
                  <p className="text-[12.5px] text-[var(--ink-secondary)]">
                    {isZh ? activeVerbCat.exampleBeforeZh : activeVerbCat.exampleBeforeEn}
                  </p>
                </div>
                <div className="p-3 rounded-[var(--radius-md)] border border-[var(--brand-ring)] bg-[var(--accent-soft)]/30 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <Badge tone="success">{isZh ? '改后 · 强动词 + XYZ 量化' : 'After · Quantified XYZ'}</Badge>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        void copyText(isZh ? activeVerbCat.exampleAfterZh : activeVerbCat.exampleAfterEn)
                      }
                    >
                      {isZh ? '复制' : 'Copy'}
                    </Button>
                  </div>
                  <p className="text-[12.5px] text-[var(--ink-primary)] font-medium">
                    {isZh ? activeVerbCat.exampleAfterZh : activeVerbCat.exampleAfterEn}
                  </p>
                </div>
              </div>
            </Card>

            <Card padding="md" className="lg:col-span-5 space-y-3">
              <SectionHeader
                title={isZh ? '弱动词 & AI 套话避坑替换表' : 'Weak Verbs & AI-Slop Replacement Table'}
                badge={`${filteredWeakWords.length}`}
              />
              <Input
                value={verbQuery}
                onChange={e => setVerbQuery(e.target.value)}
                placeholder={isZh ? '搜索弱词如 负责 / 赋能 / spearheaded…' : 'Filter cliché e.g. responsible, spearheaded…'}
              />
              <div className="space-y-2 max-h-[420px] overflow-auto pr-1">
                {filteredWeakWords.map(item => (
                  <div
                    key={`${item.lang}-${item.weak}`}
                    className="p-2.5 rounded-[var(--radius-md)] border border-[var(--border-default)] space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12.5px] font-semibold text-[var(--ink-primary)] line-through decoration-[var(--status-danger-fg)]">
                        {item.weak}
                      </span>
                      <Badge tone={item.kind === 'ai-slop' ? 'danger' : 'warning'}>
                        {item.kind === 'ai-slop' ? (isZh ? 'AI 套话' : 'AI Cliché') : isZh ? '弱动词' : 'Weak'}
                      </Badge>
                    </div>
                    <div className="text-[11.5px] text-[var(--ink-muted)]">{isZh ? item.whyZh : item.whyEn}</div>
                    <div className="flex flex-wrap gap-1">
                      {item.alternatives.map(alt => (
                        <button
                          key={alt}
                          type="button"
                          onClick={() => void copyText(alt)}
                          className="px-2 py-0.5 rounded-[var(--radius-sm)] bg-[var(--accent-soft)] text-[var(--accent-fg)] text-[11.5px] font-medium cursor-pointer"
                        >
                          → {alt}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* TOOL 3: Google XYZ / STAR Bullet Grader & Formula Builder */}
      {activeTool === 'bullet-rewriter' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <Card padding="md" className="lg:col-span-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[14.5px] font-semibold text-[var(--ink-primary)]">
                {isZh ? '单条经历 XYZ / STAR 实时评分器' : 'Instant XYZ / STAR Bullet Grader'}
              </h2>
              <div className="flex items-center gap-1">
                <Button variant={bulletLang === 'zh' ? 'primary' : 'ghost'} size="sm" onClick={() => setBulletLang('zh')}>
                  中文
                </Button>
                <Button variant={bulletLang === 'en' ? 'primary' : 'ghost'} size="sm" onClick={() => setBulletLang('en')}>
                  English
                </Button>
              </div>
            </div>

            <Textarea
              rows={4}
              value={bulletInput}
              onChange={e => setBulletInput(e.target.value)}
              placeholder={
                bulletLang === 'zh'
                  ? '输入任意一条简历要点，立即诊断强动词、量化结果与 AI 套话…'
                  : 'Paste any resume bullet to score Action Verb, Metric (Y), Method (Z) & AI-slop…'
              }
            />

            <div className="flex items-center justify-between gap-3 p-3 rounded-[var(--radius-md)] bg-[var(--surface-subtle)] border border-[var(--border-default)]">
              <div className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-[var(--radius-md)] bg-[var(--action-primary-bg)] text-white font-bold text-[18px] flex items-center justify-center">
                  {bulletScore.grade}
                </span>
                <div>
                  <div className="text-[12px] text-[var(--ink-muted)]">{isZh ? '单句得分' : 'Bullet Score'}</div>
                  <div className="text-[20px] font-bold text-[var(--ink-primary)] tabular-nums">
                    {bulletScore.score} / 100
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap gap-1 justify-end">
                <Badge tone={bulletScore.hasStrongVerb ? 'success' : 'warning'}>
                  {isZh ? '强动词' : 'Verb'} {bulletScore.hasStrongVerb ? '✓' : '✗'}
                </Badge>
                <Badge tone={bulletScore.hasMetric ? 'success' : 'warning'}>
                  {isZh ? '量化 Y' : 'Metric Y'} {bulletScore.hasMetric ? '✓' : '✗'}
                </Badge>
                <Badge tone={bulletScore.hasMethod ? 'success' : 'warning'}>
                  {isZh ? '手段 Z' : 'Method Z'} {bulletScore.hasMethod ? '✓' : '✗'}
                </Badge>
                <Badge tone={bulletScore.slopHits.length === 0 ? 'success' : 'danger'}>
                  {isZh ? '去 AI 味' : 'Clean'} {bulletScore.slopHits.length === 0 ? '✓' : '✗'}
                </Badge>
              </div>
            </div>

            {bulletScore.tips.length > 0 && (
              <ul className="space-y-1.5 text-[12.5px] text-[var(--ink-secondary)] pl-4 list-disc">
                {bulletScore.tips.map((tip, i) => (
                  <li key={i}>{tip}</li>
                ))}
              </ul>
            )}
          </Card>

          <Card padding="md" className="lg:col-span-6 space-y-4">
            <SectionHeader
              title={isZh ? 'Google XYZ 填空生成器（填完一键入母库）' : 'Google XYZ Formula Builder'}
              description={
                isZh
                  ? '公式：通过 [Z 关键技术/策略]，完成 [X 核心动作]，实现 [Y 量化前后对比]。'
                  : 'Formula: Accomplished [X] as measured by [Y], by doing [Z].'
              }
            />
            <div className="space-y-3">
              <div>
                <label className="block text-[12px] font-medium text-[var(--ink-secondary)] mb-1">
                  {bulletLang === 'zh' ? 'X · 核心动作与交付物' : 'X · What did you accomplish?'}
                </label>
                <Input
                  value={xyzX}
                  onChange={e => setXyzX(e.target.value)}
                  placeholder={
                    bulletLang === 'zh'
                      ? '例：重构支付结算核心链路并完成高并发压测'
                      : 'e.g., Cut checkout API P99 latency from 420ms to 78ms'
                  }
                />
              </div>
              <div>
                <label className="block text-[12px] font-medium text-[var(--ink-secondary)] mb-1">
                  {bulletLang === 'zh' ? 'Y · 量化指标与前后变化' : 'Y · Measured by what metric?'}
                </label>
                <Input
                  value={xyzY}
                  onChange={e => setXyzY(e.target.value)}
                  placeholder={
                    bulletLang === 'zh'
                      ? '例：P99 延迟由 420ms 降至 78ms（-81%），支撑 2 万 QPS'
                      : 'e.g., 81% faster response time at 20k QPS and +$1.2M GMV'
                  }
                />
              </div>
              <div>
                <label className="block text-[12px] font-medium text-[var(--ink-secondary)] mb-1">
                  {bulletLang === 'zh' ? 'Z · 采用的技术 / 策略 / 机制' : 'Z · How did you do it?'}
                </label>
                <Input
                  value={xyzZ}
                  onChange={e => setXyzZ(e.target.value)}
                  placeholder={
                    bulletLang === 'zh'
                      ? '例：Redis 多级缓存与分库热点索引重构'
                      : 'e.g., introducing Redis write-through caching and PostgreSQL partial indexes'
                  }
                />
              </div>
            </div>

            {composedXyz && (
              <div className="p-3 rounded-[var(--radius-md)] border border-[var(--brand-ring)] bg-[var(--accent-soft)]/30 space-y-2.5">
                <div className="text-[13px] font-medium text-[var(--ink-primary)]">- {composedXyz}</div>
                <div className="flex items-center gap-2 flex-wrap">
                  <Button variant="ghost" size="sm" onClick={() => setBulletInput(composedXyz)}>
                    {isZh ? '送去左侧打分' : 'Grade on Left'}
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => void copyText(`- ${composedXyz}`)}>
                    {isZh ? '复制 Markdown' : 'Copy Bullet'}
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => navigate({ page: 'master', openCapture: true, prefill: `- ${composedXyz}` })}
                  >
                    {isZh ? '存入大简历母库 →' : 'Save to Master CV →'}
                  </Button>
                </div>
              </div>
            )}
          </Card>
        </div>
      )}

      {/* TOOL 4: 9-Country Global Resume Rules Matrix */}
      {activeTool === 'global-resume-rules' && (
        <div className="space-y-5">
          <div className="flex flex-wrap gap-2">
            {GLOBAL_RESUME_RULES.map(rule => {
              const active = rule.code === activeRule.code
              return (
                <button
                  key={rule.code}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedCountry(rule.code)}
                  className={`h-9 px-3.5 rounded-[var(--radius-full)] text-[13px] font-medium border cursor-pointer transition-colors inline-flex items-center gap-1.5 ${
                    active
                      ? 'bg-[var(--action-primary-bg)] text-white border-transparent'
                      : 'bg-[var(--surface-card)] text-[var(--ink-secondary)] border-[var(--border-default)] hover:border-[var(--brand-ring)]'
                  }`}
                >
                  <span>{rule.code}</span>
                  <span>·</span>
                  <span>{isZh ? rule.nameZh : rule.nameEn}</span>
                </button>
              )
            })}
          </div>

          <Card padding="lg" className="space-y-5">
            <div className="flex items-start justify-between gap-4 flex-wrap pb-4 border-b border-[var(--border-default)]">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-[19px] font-bold text-[var(--ink-primary)]">
                    {isZh ? `${activeRule.nameZh}（${activeRule.nameEn}）简历合规规范` : `${activeRule.nameEn} Resume & CV Rules`}
                  </h2>
                  <Badge tone="accent">{activeRule.paper}</Badge>
                  <Badge tone={photoBadgeTone(activeRule.photoPolicy)}>{photoBadgeLabel(activeRule.photoPolicy)}</Badge>
                </div>
                <p className="text-[13px] text-[var(--ink-secondary)]">
                  {isZh ? activeRule.recruiterTipZh : activeRule.recruiterTipEn}
                </p>
              </div>
              <a
                href={activeRule.guideHref}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-[var(--radius-md)] border border-[var(--border-default)] text-[12.5px] font-medium text-[var(--accent-fg)] hover:border-[var(--brand-ring)]"
              >
                <span>{isZh ? '阅读地区完整指南' : 'Read Regional Guide'}</span>
                <Icon name="external-link" size={13} />
              </a>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-3.5 rounded-[var(--radius-md)] bg-[var(--surface-subtle)] border border-[var(--border-default)] space-y-1">
                <div className="text-[11.5px] font-semibold text-[var(--ink-muted)]">
                  {isZh ? '照片与反歧视法规' : 'Photo & Anti-Discrimination Rule'}
                </div>
                <div className="text-[13px] text-[var(--ink-primary)]">
                  {isZh ? activeRule.photoRuleZh : activeRule.photoRuleEn}
                </div>
              </div>
              <div className="p-3.5 rounded-[var(--radius-md)] bg-[var(--surface-subtle)] border border-[var(--border-default)] space-y-1">
                <div className="text-[11.5px] font-semibold text-[var(--ink-muted)]">
                  {isZh ? '标准纸张与页数上限' : 'Paper Size & Page Length'}
                </div>
                <div className="text-[13px] text-[var(--ink-primary)]">
                  {activeRule.paper} · {isZh ? activeRule.lengthZh : activeRule.lengthEn}
                </div>
              </div>
              <div className="p-3.5 rounded-[var(--radius-md)] bg-[var(--surface-subtle)] border border-[var(--border-default)] space-y-1">
                <div className="text-[11.5px] font-semibold text-[var(--ink-muted)]">
                  {isZh ? '主流 ATS 与筛选生态' : 'ATS & Hiring Ecosystem'}
                </div>
                <div className="text-[13px] text-[var(--ink-primary)]">
                  {isZh ? activeRule.atsLevelZh : activeRule.atsLevelEn}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-[var(--radius-md)] border border-[var(--border-default)] space-y-2">
                <div className="text-[13px] font-semibold text-[var(--ink-primary)]">
                  {isZh ? '建议必备要素' : 'Must-Include Elements'}
                </div>
                <ul className="space-y-1.5 pl-4 list-disc text-[12.5px] text-[var(--ink-secondary)]">
                  {(isZh ? activeRule.mustIncludeZh : activeRule.mustIncludeEn).map(item => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
              <div className="p-4 rounded-[var(--radius-md)] border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] space-y-2">
                <div className="text-[13px] font-semibold text-[var(--ink-primary)]">
                  {isZh ? '高危红线（请务必剔除）' : 'Strictly Exclude (Red Flags)'}
                </div>
                <ul className="space-y-1.5 pl-4 list-disc text-[12.5px] text-[var(--ink-secondary)]">
                  {(isZh ? activeRule.mustExcludeZh : activeRule.mustExcludeEn).map(item => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="space-y-2.5 pt-2 border-t border-[var(--border-default)]">
              <div className="text-[13px] font-semibold text-[var(--ink-primary)]">
                {isZh ? '一键启用符合该地区规范的官方模板' : 'Recommended Compliant Templates'}
              </div>
              <div className="flex flex-wrap gap-2">
                {activeRule.recommendedTemplates.map(tplId => {
                  const meta = CATALOG_MAP[tplId]
                  const label = meta ? getLocalizedTemplateName(meta, locale) : tplId
                  return (
                    <Button
                      key={tplId}
                      variant="accent"
                      size="sm"
                      onClick={() => navigate({ page: 'editor', templateId: tplId })}
                    >
                      {label} →
                    </Button>
                  )
                })}
              </div>
            </div>
          </Card>
        </div>
      )}
    </PageShell>
  )
}
