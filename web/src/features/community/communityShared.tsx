// 社区共享原语与交互组件：赛道/类型标签、举报弹窗、通用点赞与评论面板（Design System v2）
import { useState } from 'react'
import { EXPERIENCE_TRACKS } from '../../../../shared/experienceGuides'
import type {
  CommunityPostType,
  CommunityReportTarget,
  CommunityTrack,
  PostComment,
} from '../../../../shared/types'
import { useFeedback } from '../../components/Feedback'
import { api } from '../../core/api/client'
import { useAuth } from '../../core/auth'
import { useI18n } from '../../core/i18n'
import {
  Avatar,
  Badge,
  Button,
  Dialog,
  Input,
  RadioGroup,
  Textarea,
  type BadgeTone,
  type SelectOption,
} from '../../design-system'

export const POST_TYPE_META: Record<
  CommunityPostType,
  { zh: string; en: string; descZh: string; descEn: string; tone: BadgeTone }
> = {
  critique: {
    zh: '简历求诊',
    en: 'Resume Critique',
    descZh: '挂上公开脱敏简历，请大家精准指出改稿提分点',
    descEn: 'Attach a public resume and ask for focused feedback',
    tone: 'component',
  },
  rewrite: {
    zh: '改写复盘',
    en: 'Rewrite Case',
    descZh: '分享改前/改后对比、量化思路与投递转化复盘',
    descEn: 'Share before/after diffs and interview callback results',
    tone: 'success',
  },
  experience: {
    zh: '求职经验',
    en: 'Job Experience',
    descZh: '行业投递节奏、转岗/申博/出海心得与实战避坑',
    descEn: 'Recruiting timelines, career pivots, PhD or global tips',
    tone: 'accent',
  },
  discussion: {
    zh: '讨论交流',
    en: 'Discussion',
    descZh: '工具工作流、母库整理心得与开放问答交流',
    descEn: 'Workflow tips, master library setups, and open Q&A',
    tone: 'neutral',
  },
}

export function getTrackLabel(track: CommunityTrack | string, isEn: boolean): string {
  if (!track) return isEn ? 'General' : '通用'
  const found = EXPERIENCE_TRACKS.find(t => t.id === track)
  if (!found) return track
  return isEn ? found.labelEn : found.labelZh
}

export function getTrackSelectOptions(isEn: boolean, includeAll = true): SelectOption[] {
  const base: SelectOption[] = includeAll
    ? [{ value: '', label: isEn ? 'All Tracks' : '全部赛道' }]
    : [{ value: '', label: isEn ? 'General (No Specific Track)' : '通用 / 不限赛道' }]
  for (const tr of EXPERIENCE_TRACKS) {
    base.push({ value: tr.id, label: isEn ? tr.labelEn : tr.labelZh })
  }
  return base
}

export function parseTags(raw?: string): string[] {
  if (!raw) return []
  const trimmed = raw.trim()
  if (!trimmed) return []
  if (trimmed.startsWith('[')) {
    try {
      const parsed = JSON.parse(trimmed)
      if (Array.isArray(parsed)) return parsed.map(x => String(x).trim()).filter(Boolean)
    } catch {
      // fallback
    }
  }
  return trimmed
    .split(/[,，、\s]+/)
    .map(x => x.trim())
    .filter(Boolean)
}

export function formatShortDate(ts?: number, locale?: string): string {
  if (!ts || !Number.isFinite(ts) || ts <= 0) return ''
  try {
    const loc =
      locale === 'ja'
        ? 'ja-JP'
        : locale === 'ko'
          ? 'ko-KR'
          : locale === 'de'
            ? 'de-DE'
            : locale === 'fr'
              ? 'fr-FR'
              : locale === 'en'
                ? 'en-US'
                : 'zh-CN'
    return new Date(ts).toLocaleDateString(loc, { year: 'numeric', month: '2-digit', day: '2-digit' })
  } catch {
    return ''
  }
}

export function ReportContentDialog({
  open,
  targetType,
  targetId,
  onClose,
}: {
  open: boolean
  targetType: CommunityReportTarget
  targetId: string
  onClose: () => void
}) {
  const { locale } = useI18n()
  const isEn = locale !== 'zh' && locale !== 'zh-TW'
  const { toast } = useFeedback()
  const [preset, setPreset] = useState(isEn ? 'Spam / Ghostwriting' : '广告引流 / 代写代考')
  const [detail, setDetail] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async () => {
    const reason = detail.trim() ? `${preset}：${detail.trim()}` : preset
    setBusy(true)
    try {
      const res = await api.reportCommunityContent({ targetType, targetId, reason })
      toast(
        res.duplicate
          ? isEn
            ? 'You have already reported this item. Moderators will review it.'
            : '你已举报过该内容，管理员会尽快核实处理'
          : isEn
            ? 'Report submitted. Thank you for keeping the community clean.'
            : '举报已提交，感谢共同维护高质量求职社区',
        'success',
      )
      setDetail('')
      onClose()
    } catch (e: unknown) {
      toast(`${isEn ? 'Failed to submit report' : '举报提交失败'}：${e instanceof Error ? e.message : String(e)}`, 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={isEn ? 'Report Content' : '举报不良内容'}
      description={
        isEn
          ? 'Reports go directly to NoteCV moderators. Legitimate GitHub, portfolio, and arXiv links are allowed.'
          : '举报将提交至管理员社区治理队列。正常 GitHub / 作品集 / 论文链接属于允许内容。'
      }
      size="sm"
      footer={
        <>
          <Button variant="ghost" size="sm" onClick={onClose}>
            {isEn ? 'Cancel' : '取消'}
          </Button>
          <Button variant="danger" size="sm" loading={busy} onClick={() => void submit()}>
            {isEn ? 'Submit Report' : '提交举报'}
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <RadioGroup
          ariaLabel={isEn ? 'Report reason' : '举报原因'}
          value={preset}
          onValueChange={setPreset}
          options={[
            { value: '广告引流 / 代写代考', label: isEn ? 'Spam / Cheating / Proxy Writing' : '垃圾广告 / 代写代考引流' },
            { value: '隐私信息泄露', label: isEn ? 'Exposed Personal Sensitive Data' : '未脱敏的手机号/身份证等隐私泄露' },
            { value: '不实/低质灌水', label: isEn ? 'Misleading or Low-Quality Spam' : '虚假刷屏或低质灌水' },
            { value: '不友善或违规内容', label: isEn ? 'Harassment or Policy Violation' : '不友善攻击或其他违规内容' },
          ]}
        />
        <Textarea
          label={isEn ? 'Additional notes (optional)' : '补充说明（选填）'}
          rows={3}
          placeholder={isEn ? 'Provide brief context for moderators…' : '可简要补充问题所在…'}
          value={detail}
          onChange={e => setDetail(e.target.value)}
        />
      </div>
    </Dialog>
  )
}

export function EngagementPanel({
  targetId,
  reportTargetType,
  reportTargetId,
  likes,
  likedByMe,
  comments,
  onReload,
  onRequireLogin,
  placeholder,
}: {
  targetId: string
  reportTargetType?: CommunityReportTarget
  reportTargetId?: string
  likes: number
  likedByMe: boolean
  comments: PostComment[]
  onReload: () => Promise<void> | void
  onRequireLogin?: (reason: string) => void
  placeholder?: string
}) {
  const { isAuthed, me } = useAuth()
  const { locale } = useI18n()
  const isEn = locale !== 'zh' && locale !== 'zh-TW'
  const { toast } = useFeedback()
  const [cmt, setCmt] = useState('')
  const [liking, setLiking] = useState(false)
  const [sending, setSending] = useState(false)
  const [reportTarget, setReportTarget] = useState<{ type: CommunityReportTarget; id: string } | null>(null)

  const handleLike = async () => {
    if (!isAuthed) {
      onRequireLogin?.(isEn ? 'Sign in to upvote this content.' : '点赞互动需先登录账号。')
      return
    }
    setLiking(true)
    try {
      await api.likePost(targetId)
      await onReload()
    } catch (e: unknown) {
      toast(`${isEn ? 'Failed to upvote' : '点赞失败'}：${e instanceof Error ? e.message : String(e)}`, 'error')
    } finally {
      setLiking(false)
    }
  }

  const handleComment = async () => {
    if (!isAuthed) {
      onRequireLogin?.(isEn ? 'Sign in to join the discussion.' : '发表评论需先登录账号。')
      return
    }
    const text = cmt.trim()
    if (!text) return
    setSending(true)
    try {
      await api.commentPost(targetId, text)
      setCmt('')
      toast(isEn ? 'Comment posted' : '评论已发布', 'success')
      await onReload()
    } catch (e: unknown) {
      toast(`${isEn ? 'Failed to post comment' : '评论失败'}：${e instanceof Error ? e.message : String(e)}`, 'error')
    } finally {
      setSending(false)
    }
  }

  const handleDeleteComment = async (cid: string) => {
    try {
      await api.deleteComment(cid)
      toast(isEn ? 'Comment deleted' : '评论已删除', 'success')
      await onReload()
    } catch (e: unknown) {
      toast(`${isEn ? 'Failed to delete comment' : '删除评论失败'}：${e instanceof Error ? e.message : String(e)}`, 'error')
    }
  }

  return (
    <div className="space-y-4 pt-4 border-t border-[var(--border-default)]">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          <Button
            variant={likedByMe ? 'accent' : 'secondary'}
            size="sm"
            icon={likedByMe ? 'heart-filled' : 'heart'}
            loading={liking}
            onClick={() => void handleLike()}
          >
            {likedByMe ? (isEn ? 'Upvoted' : '已赞同') : isEn ? 'Upvote' : '赞同'} ({likes})
          </Button>
          <Badge tone="neutral">
            {comments.length} {isEn ? 'comments' : '条评论'}
          </Badge>
        </div>

        {reportTargetType && reportTargetId && (
          <Button
            variant="ghost"
            size="xs"
            icon="alert-circle"
            onClick={() => {
              if (!isAuthed) {
                onRequireLogin?.(isEn ? 'Sign in to submit a report.' : '提交举报需先登录账号。')
                return
              }
              setReportTarget({ type: reportTargetType, id: reportTargetId })
            }}
          >
            {isEn ? 'Report' : '举报'}
          </Button>
        )}
      </div>

      <div className="space-y-2.5">
        {comments.length === 0 ? (
          <p className="text-[12.5px] text-[var(--ink-muted)] py-1">
            {isEn ? 'No comments yet — share your experience or ask a question below.' : '还没有评论，欢迎分享你的实操经验或提出疑问。'}
          </p>
        ) : (
          comments.map(item => {
            const canDelete = Boolean(isAuthed && (me?.userId === item.userId || me?.canWriteAdmin))
            return (
              <div
                key={item.id}
                className="flex items-start gap-2.5 p-3 rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)]"
              >
                <Avatar name={item.authorName || 'U'} size="sm" />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-[12px]">
                      <span className="font-semibold text-[var(--ink-primary)]">{item.authorName || (isEn ? 'NoteCV User' : '轻记简历用户')}</span>
                      <span className="font-studio-mono text-[11px] text-[var(--ink-muted)]">
                        {formatShortDate(item.createdAt)}
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      {canDelete && (
                        <Button
                          variant="ghost"
                          size="xs"
                          onClick={() => void handleDeleteComment(item.id)}
                        >
                          {isEn ? 'Delete' : '删除'}
                        </Button>
                      )}
                      {isAuthed && !canDelete && (
                        <Button
                          variant="ghost"
                          size="xs"
                          onClick={() => setReportTarget({ type: 'comment', id: item.id })}
                        >
                          {isEn ? 'Report' : '举报'}
                        </Button>
                      )}
                    </div>
                  </div>
                  <p className="text-[13px] text-[var(--ink-secondary)] whitespace-pre-wrap break-words leading-relaxed">
                    {item.content}
                  </p>
                </div>
              </div>
            )
          })
        )}
      </div>

      <div className="flex items-center gap-2">
        <Input
          aria-label={isEn ? 'Add a comment' : '发表评论'}
          wrapperClassName="flex-1"
          placeholder={placeholder || (isEn ? 'Write a helpful tip, rewrite suggestion, or question…' : '写下你的改写建议、实操经验或问题…')}
          value={cmt}
          onChange={e => setCmt(e.target.value)}
          onKeyDown={e => {
            if (e.key === 'Enter' && !e.nativeEvent.isComposing) void handleComment()
          }}
        />
        <Button variant="primary" size="md" loading={sending} onClick={() => void handleComment()}>
          {isEn ? 'Post' : '发表'}
        </Button>
      </div>

      {reportTarget && (
        <ReportContentDialog
          open
          targetType={reportTarget.type}
          targetId={reportTarget.id}
          onClose={() => setReportTarget(null)}
        />
      )}
    </div>
  )
}
