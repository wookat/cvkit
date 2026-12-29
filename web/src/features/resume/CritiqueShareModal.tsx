// 编辑器「求诊 / 脱敏分享」弹窗：一键仿真脱敏快照（不改原稿）+ 私人红笔外链 + 诊所发布 + 小红书 3:4 红笔听劝图 / Reddit 脱敏 PNG 生成
import { useMemo, useState } from 'react'
import { anonymizeResumeMarkdown } from '../../../../shared/masterProfile'
import type { CommunityTrack } from '../../../../shared/types'
import { useFeedback } from '../../components/Feedback'
import { api } from '../../core/api/client'
import { useAuth } from '../../core/auth'
import { useI18n } from '../../core/i18n'
import { isLocalId } from '../../core/localStore'
import { navigate } from '../../core/router'
import { Badge, Button, Dialog, Icon, Input, Select } from '../../design-system'
import { analyzeResumeAts } from './atsAnalyzer'

interface CritiqueShareModalProps {
  open: boolean
  onClose: () => void
  resumeId?: string
  templateId: string
  title: string
  contentMd: string
  paperOpts?: Record<string, unknown>
  onRequireLogin?: () => void
}

function renderSocialRoastCardPng(input: {
  title: string
  anonymizedMd: string
  atsScore: number
  aiSlopCount: number
  quantifiedRatio: string
  mode: 'xhs-3x4' | 'reddit-png'
  targetRole: string
  funnel: string
  isZh: boolean
}): string {
  const w = input.mode === 'xhs-3x4' ? 900 : 1080
  const h = input.mode === 'xhs-3x4' ? 1200 : 1350
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) return ''

  // Clean paper editorial background
  ctx.fillStyle = input.mode === 'xhs-3x4' ? '#F8FAFC' : '#FFFFFF'
  ctx.fillRect(0, 0, w, h)

  // Header banner
  ctx.fillStyle = '#0F172A'
  ctx.fillRect(0, 0, w, 128)
  ctx.fillStyle = '#FFFFFF'
  ctx.font = 'bold 30px "Inter", "Noto Sans SC", sans-serif'
  ctx.fillText(
    input.mode === 'xhs-3x4'
      ? input.isZh
        ? '求听劝 · 简历红笔诊断（已自动脱敏）'
        : 'Roast My Resume · Anonymized Preview'
      : 'Anonymized Resume for Critique (PII Stripped)',
    40,
    56,
  )
  ctx.fillStyle = '#94A3B8'
  ctx.font = '18px "Inter", "Noto Sans SC", sans-serif'
  const metaLine = [
    input.targetRole ? `${input.isZh ? '目标岗位' : 'Role'}: ${input.targetRole}` : '',
    input.funnel ? `${input.isZh ? '投递漏斗' : 'Funnel'}: ${input.funnel}` : '',
    `ATS ${input.atsScore}/100`,
    input.aiSlopCount > 0 ? `${input.isZh ? 'AI味预警' : 'AI-Slop'}: ${input.aiSlopCount}` : '',
  ]
    .filter(Boolean)
    .join('  ·  ')
  ctx.fillText(metaLine || `ATS ${input.atsScore}/100 · ${input.quantifiedRatio}`, 40, 96)

  // Paper card
  ctx.fillStyle = '#FFFFFF'
  ctx.strokeStyle = '#E2E8F0'
  ctx.lineWidth = 2
  ctx.fillRect(36, 154, w - 72, h - 236)
  ctx.strokeRect(36, 154, w - 72, h - 236)

  // Render clean stripped lines from anonymized markdown
  const lines = input.anonymizedMd
    .replace(/:::\s*[^\n]*/g, '')
    .replace(/\{[0-9LCRJ\s]+\}/g, '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/:[a-z0-9-]+:/gi, '')
    .split('\n')
    .map(l => l.replace(/\*\*/g, '').replace(/`/g, '').replace(/\|\|/g, ' · ').trim())
    .filter(Boolean)

  let y = 200
  const maxY = h - 110
  for (const raw of lines) {
    if (y > maxY) break
    const isH1 = raw.startsWith('# ')
    const isH2 = raw.startsWith('## ')
    const text = raw.replace(/^#+\s*/, '')
    if (isH1) {
      ctx.fillStyle = '#0F172A'
      ctx.font = 'bold 26px "Inter", "Noto Sans SC", sans-serif'
      ctx.fillText(text.slice(0, 48), 64, y)
      y += 38
    } else if (isH2) {
      y += 8
      ctx.fillStyle = '#1D4ED8'
      ctx.font = 'bold 20px "Inter", "Noto Sans SC", sans-serif'
      ctx.fillText(text.slice(0, 56), 64, y)
      ctx.fillStyle = '#E2E8F0'
      ctx.fillRect(64, y + 8, w - 128, 1.5)
      y += 32
    } else {
      ctx.fillStyle = '#334155'
      ctx.font = '16px "Inter", "Noto Sans SC", sans-serif'
      const chunks = text.match(/.{1,54}/g) ?? [text]
      for (const ch of chunks.slice(0, 2)) {
        if (y > maxY) break
        ctx.fillText(ch, 64, y)
        y += 24
      }
    }
  }

  // Subtle footer attribution
  ctx.fillStyle = '#64748B'
  ctx.font = '15px "Inter", "Noto Sans SC", sans-serif'
  ctx.fillText(
    input.isZh
      ? '轻记简历 · NoteCV（notecv.com）免费无水印 PDF/Word · 欢迎直接在画布红笔批注'
      : 'NoteCV (notecv.com) · Free ATS PDF/Word & Canvas Red-Pen Critique',
    40,
    h - 32,
  )

  return canvas.toDataURL('image/png')
}

export default function CritiqueShareModal({
  open,
  onClose,
  resumeId,
  templateId,
  title,
  contentMd,
  paperOpts,
  onRequireLogin,
}: CritiqueShareModalProps) {
  const { isAuthed } = useAuth()
  const { locale, isZh } = useI18n()
  const { toast } = useFeedback()

  const [generalizeCompanies, setGeneralizeCompanies] = useState(true)
  const [hideAvatar, setHideAvatar] = useState(true)
  const [visibility, setVisibility] = useState<'unlisted' | 'public'>('unlisted')
  const [track, setTrack] = useState<CommunityTrack>('tech')
  const [targetRole, setTargetRole] = useState('')
  const [yoe, setYoe] = useState('')
  const [funnel, setFunnel] = useState('')
  const [busy, setBusy] = useState(false)
  const [createdUrl, setCreatedUrl] = useState('')

  const langCode = (['zh', 'en', 'ja', 'ko', 'de', 'fr'].includes(locale) ? locale : 'en') as
    | 'zh'
    | 'en'
    | 'ja'
    | 'ko'
    | 'de'
    | 'fr'

  const preview = useMemo(
    () =>
      anonymizeResumeMarkdown(contentMd, {
        locale: langCode,
        generalizeCompanies,
        hideAvatar,
      }),
    [contentMd, langCode, generalizeCompanies, hideAvatar],
  )

  const ats = useMemo(() => analyzeResumeAts(contentMd), [contentMd])

  const handleCreateSnapshot = async () => {
    if (!isAuthed) {
      onRequireLogin?.()
      return
    }
    setBusy(true)
    try {
      const targetRid = resumeId && !isLocalId(resumeId) ? resumeId : 'draft'
      const res = await api.createSnapshot(targetRid, {
        templateId,
        title: title || (isZh ? '脱敏求诊快照' : 'Anonymized Resume Snapshot'),
        lang: langCode,
        track,
        contentMd,
        paperOpts,
        anonymize: true,
        generalizeCompanies,
        hideAvatar,
        visibility,
        expiresInDays: 30,
        atsSummary: {
          score: ats.score,
          wordCount: ats.wordCount,
          metricsCount: ats.metricsCount,
          aiSlopFlags: ats.aiSlopFlags,
        },
        critiqueMeta: {
          targetRole: targetRole.trim() || undefined,
          yoe: yoe.trim() || undefined,
          market: isZh ? '中国大陆' : 'Global',
          funnel: funnel.trim() || undefined,
        },
      })
      const absUrl = `${window.location.origin}${res.reviewUrl}`
      setCreatedUrl(absUrl)
      try {
        await navigator.clipboard.writeText(absUrl)
      } catch {}
      toast(
        visibility === 'public'
          ? isZh
            ? '已发布脱敏快照到简历诊所并复制链接！'
            : 'Published anonymized snapshot to Resume Clinic & copied link!'
          : isZh
            ? '已生成私人红笔协作外链并复制到剪贴板！'
            : 'Private red-pen review link created & copied!',
        'success',
      )
    } catch (e: unknown) {
      toast(e instanceof Error ? e.message : isZh ? '生成快照失败' : 'Failed to create snapshot', 'error')
    } finally {
      setBusy(false)
    }
  }

  const handleDownloadSocialCard = (mode: 'xhs-3x4' | 'reddit-png') => {
    const dataUrl = renderSocialRoastCardPng({
      title,
      anonymizedMd: preview.contentMd,
      atsScore: ats.score,
      aiSlopCount: ats.aiSlopFlags.length,
      quantifiedRatio: `${ats.metricsCount} metrics`,
      mode,
      targetRole: targetRole.trim(),
      funnel: funnel.trim(),
      isZh,
    })
    if (!dataUrl) return
    const a = document.createElement('a')
    a.href = dataUrl
    a.download = mode === 'xhs-3x4' ? 'notecv-xhs-roast-3x4.png' : 'notecv-anonymized-critique.png'
    a.click()
    toast(
      mode === 'xhs-3x4'
        ? isZh
          ? '已导出小红书 3:4 脱敏求听劝长图'
          : 'Exported 3:4 social roast card PNG'
        : isZh
          ? '已导出脱敏高清求诊 PNG'
          : 'Exported anonymized PNG for Reddit / Discord',
      'success',
    )
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={isZh ? '一键脱敏求诊 & 私人红笔外链' : 'Anonymized Critique & Red-Pen Review Link'}
      description={
        isZh
          ? '独立生成仿真脱敏快照（绝不修改你的原简历），可发给学长/朋友画红笔，或一键导出小红书/Reddit 脱敏求诊图。'
          : 'Creates a separate anonymized snapshot without touching your original resume. Share privately or post to the Clinic.'
      }
      size="lg"
    >
      <div className="space-y-4">
        {/* Privacy switches + summary */}
        <div className="rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-subtle)]/60 p-3.5 space-y-2.5">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <span className="text-[12.5px] font-semibold text-[var(--ink-primary)] flex items-center gap-1.5">
              <Icon name="shield" size={14} className="text-[var(--status-success-fg)]" />
              {isZh ? '自动隐私脱敏保护（原稿零改动）' : 'Automatic PII Protection (Original Untouched)'}
            </span>
            <Badge tone="success">
              {isZh ? `已自动保护 ${preview.replacements.length} 类隐私项` : `${preview.replacements.length} PII rules applied`}
            </Badge>
          </div>
          <div className="flex items-center gap-4 flex-wrap text-[12.5px] text-[var(--ink-secondary)]">
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={generalizeCompanies}
                onChange={e => setGeneralizeCompanies(e.target.checked)}
              />
              <span>{isZh ? '泛化知名公司名（如“头部互联网大厂”）' : 'Generalize known company names'}</span>
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input type="checkbox" checked={hideAvatar} onChange={e => setHideAvatar(e.target.checked)} />
              <span>{isZh ? '替换真实证件照为安全占位图' : 'Replace avatar photo with placeholder'}</span>
            </label>
          </div>
        </div>

        {/* Structured Critique Context */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <Input
            label={isZh ? '目标岗位' : 'Target Role'}
            placeholder={isZh ? '如：Go 后端 / 暑期实习' : 'e.g., New Grad SWE'}
            value={targetRole}
            onChange={e => setTargetRole(e.target.value)}
          />
          <Input
            label={isZh ? '年限 / 届别' : 'YoE / Level'}
            placeholder={isZh ? '如：2026届 / 3年社招' : 'e.g., 0 YoE / 4 YoE'}
            value={yoe}
            onChange={e => setYoe(e.target.value)}
          />
          <Input
            label={isZh ? '当前投递漏斗' : 'Application Funnel'}
            placeholder={isZh ? '如：投60份→2面' : 'e.g., 100 apps -> 2 screens'}
            value={funnel}
            onChange={e => setFunnel(e.target.value)}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <Select
            label={isZh ? '分享范围' : 'Visibility'}
            value={visibility}
            onChange={e => setVisibility(e.target.value as 'unlisted' | 'public')}
            options={[
              {
                value: 'unlisted',
                label: isZh ? '私人协作外链（仅持链接可见，适合微信/学长改稿）' : 'Private Link Only (Unlisted)',
              },
              {
                value: 'public',
                label: isZh ? '公开到 NoteCV 简历诊所（同行红笔互评）' : 'Public in NoteCV Resume Clinic',
              },
            ]}
          />
          <Select
            label={isZh ? '所属赛道' : 'Track'}
            value={track}
            onChange={e => setTrack(e.target.value as CommunityTrack)}
            options={[
              { value: 'tech', label: isZh ? '技术 / AI / 工程' : 'Tech & Engineering' },
              { value: 'campus', label: isZh ? '校招 / 实习' : 'Campus & Intern' },
              { value: 'ops-pivot', label: isZh ? '产品 / 金融 / 运营转岗' : 'Product / Finance / Pivot' },
              { value: 'academic', label: isZh ? '考研 / 保研 / 学术' : 'Academic & PhD' },
              { value: 'public', label: isZh ? '体制 / 央国企 / 持证' : 'Public Sector & Licensed' },
              { value: 'global', label: isZh ? '海外求职 / 跨国' : 'Global / Overseas' },
            ]}
          />
        </div>

        {/* Result link box */}
        {createdUrl && (
          <div className="rounded-[var(--radius-md)] border border-[var(--status-success-border)] bg-[var(--status-success-bg)]/50 p-3 flex items-center justify-between gap-2 flex-wrap">
            <div className="min-w-0 flex-1">
              <div className="text-[11.5px] font-semibold text-[var(--status-success-fg)]">
                {isZh ? '脱敏红笔批注链接已就绪（30 天有效）' : 'Anonymized red-pen link ready (30 days)'}
              </div>
              <div className="text-[12px] font-mono text-[var(--ink-primary)] truncate">{createdUrl}</div>
            </div>
            <div className="flex items-center gap-1.5">
              <Button
                variant="secondary"
                size="sm"
                icon="copy"
                onClick={() => {
                  void navigator.clipboard.writeText(createdUrl)
                  toast(isZh ? '链接已复制' : 'Copied', 'success')
                }}
              >
                {isZh ? '复制' : 'Copy'}
              </Button>
              <Button
                variant="primary"
                size="sm"
                icon="external-link"
                onClick={() => {
                  const id = createdUrl.split('/review/')[1]
                  onClose()
                  if (id) navigate({ page: 'review', snapshotId: id })
                }}
              >
                {isZh ? '打开画布' : 'Open Canvas'}
              </Button>
            </div>
          </div>
        )}

        {/* Action bar: Online Canvas PR Link + Offline Social Roast PNGs */}
        <div className="flex items-center justify-between gap-2 flex-wrap pt-2 border-t border-[var(--border-subtle)]">
          <div className="flex items-center gap-2 flex-wrap">
            <Button variant="secondary" size="sm" icon="image" onClick={() => handleDownloadSocialCard('xhs-3x4')}>
              {isZh ? '导出小红书 3:4 听劝图' : 'Export 3:4 Roast Card'}
            </Button>
            <Button variant="ghost" size="sm" icon="download" onClick={() => handleDownloadSocialCard('reddit-png')}>
              {isZh ? '导出脱敏 PNG' : 'Export Anonymized PNG'}
            </Button>
          </div>
          <Button variant="primary" size="sm" icon="sparkles" loading={busy} onClick={() => void handleCreateSnapshot()}>
            {visibility === 'public'
              ? isZh
                ? '脱敏并发布至简历诊所'
                : 'Publish to Clinic'
              : isZh
                ? '生成私人红笔批注外链'
                : 'Create Private Review Link'}
          </Button>
        </div>
      </div>
    </Dialog>
  )
}
