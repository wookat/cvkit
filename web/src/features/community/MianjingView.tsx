// 面经反哺频道：赛道/关键词筛选、响应式表格、可点开全文详情 + 被深挖简历原句联动大简历母库 + 投递弹窗（Design System v2）
import { useCallback, useEffect, useState } from 'react'
import type { CommunityTrack, MianjingDetail, MianjingEntry } from '../../../../shared/types'
import { useFeedback } from '../../components/Feedback'
import RichMarkdown from '../../components/RichMarkdown'
import { api } from '../../core/api/client'
import { useAuth } from '../../core/auth'
import { useI18n } from '../../core/i18n'
import { navigate } from '../../core/router'
import {
  Badge,
  Button,
  Card,
  Checkbox,
  DataTable,
  Dialog,
  EmptyState,
  Icon,
  Input,
  SearchInput,
  Select,
  Skeleton,
  Textarea,
} from '../../design-system'
import { EngagementPanel, formatShortDate, getTrackLabel, getTrackSelectOptions } from './communityShared'

interface MianjingFormState {
  title: string
  track: CommunityTrack
  companyName: string
  roleName: string
  resumeClaim: string
  grade: string
  batch: string
  round: string
  result: string
  school: string
  major: string
  contentMd: string
  anonymous: boolean
}

const EMPTY_MJ: MianjingFormState = {
  title: '',
  track: 'tech',
  companyName: '',
  roleName: '',
  resumeClaim: '',
  grade: '',
  batch: '',
  round: '',
  result: '',
  school: '',
  major: '',
  contentMd: '',
  anonymous: true,
}

export function MianjingComposerDialog({
  open,
  onClose,
  onCreated,
}: {
  open: boolean
  onClose: () => void
  onCreated: (id: string) => void
}) {
  const { locale } = useI18n()
  const isEn = locale !== 'zh' && locale !== 'zh-TW'
  const { toast } = useFeedback()
  const [form, setForm] = useState<MianjingFormState>(EMPTY_MJ)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (open) setForm(EMPTY_MJ)
  }, [open])

  const submit = async () => {
    if (!form.title.trim()) {
      toast(isEn ? 'Please enter a title' : '请填写面经标题', 'error')
      return
    }
    setSubmitting(true)
    try {
      const res = await api.submitMianjing({
        ...form,
        title: form.title.trim(),
        companyName: form.companyName.trim(),
        roleName: form.roleName.trim(),
        resumeClaim: form.resumeClaim.trim(),
        contentMd: form.contentMd.trim(),
      })
      toast(isEn ? 'Interview note published' : '面经投递成功', 'success')
      onClose()
      onCreated(res.id)
    } catch (e: unknown) {
      toast(`${isEn ? 'Submit failed' : '投递失败'}：${e instanceof Error ? e.message : String(e)}`, 'error')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="lg"
      title={isEn ? 'Share Interview Debrief' : '投递面经与简历反哺'}
      description={
        isEn
          ? 'Record the questions asked and which exact line on your resume triggered deep follow-ups.'
          : '记录真实面试问题与被面试官深挖的简历原句，帮助自己与他人反哺打磨大简历母库。'
      }
      footer={
        <>
          <Button variant="ghost" size="sm" onClick={onClose}>
            {isEn ? 'Cancel' : '取消'}
          </Button>
          <Button variant="primary" size="sm" loading={submitting} onClick={() => void submit()}>
            {isEn ? 'Publish Note' : '提交面经'}
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Input
            label={isEn ? 'Title *' : '面经标题 *'}
            wrapperClassName="sm:col-span-2"
            placeholder={isEn ? 'e.g. ByteDance Frontend R1 — Virtual List & Perf' : '如：字节前端一面深挖虚拟滚动与首屏优化'}
            value={form.title}
            onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
          />
          <Select
            label={isEn ? 'Track' : '所属赛道'}
            value={form.track}
            onValueChange={v => setForm(f => ({ ...f, track: v as CommunityTrack }))}
            options={getTrackSelectOptions(isEn, false)}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Input
            label={isEn ? 'Company / Org' : '公司 / 单位'}
            placeholder={isEn ? 'Company name' : '如：字节跳动 / 某三甲医院'}
            value={form.companyName}
            onChange={e => setForm(f => ({ ...f, companyName: e.target.value }))}
          />
          <Input
            label={isEn ? 'Role' : '应聘岗位'}
            placeholder={isEn ? 'e.g. SWE Intern' : '如：前端开发 / AI 算法 / 选调生'}
            value={form.roleName}
            onChange={e => setForm(f => ({ ...f, roleName: e.target.value }))}
          />
          <Input
            label={isEn ? 'Batch' : '招聘批次'}
            placeholder={isEn ? '2026 Fall / Summer' : '如：2026 秋招 / 社招'}
            value={form.batch}
            onChange={e => setForm(f => ({ ...f, batch: e.target.value }))}
          />
          <Input
            label={isEn ? 'Round' : '面试轮次'}
            placeholder={isEn ? 'R1 / R2 / HR' : '如：一面 / 二面 / 终面'}
            value={form.round}
            onChange={e => setForm(f => ({ ...f, round: e.target.value }))}
          />
          <Input
            label={isEn ? 'Outcome' : '面试结果'}
            placeholder={isEn ? 'Passed / Offer / Pending' : '如：通过 / OC / 待定'}
            value={form.result}
            onChange={e => setForm(f => ({ ...f, result: e.target.value }))}
          />
          <Input
            label={isEn ? 'Grade / Exp' : '届别 / 年限'}
            placeholder={isEn ? '2026 MS / 3 YOE' : '如：2026 届硕士 / 3 年社招'}
            value={form.grade}
            onChange={e => setForm(f => ({ ...f, grade: e.target.value }))}
          />
        </div>

        <Input
          label={isEn ? 'Resume Line Grilled by Interviewer (Optional)' : '被面试官深挖的简历原句（选填，强烈推荐）'}
          placeholder={
            isEn
              ? 'Paste the exact bullet point that triggered deep follow-up questions…'
              : '例：「引入虚拟滚动与 Web Worker，将 10 万行表格首屏渲染从 4.2s 降至 0.6s」'
          }
          value={form.resumeClaim}
          onChange={e => setForm(f => ({ ...f, resumeClaim: e.target.value }))}
        />

        <Textarea
          label={isEn ? 'Interview Questions & Debrief (Markdown)' : '面经正文（支持 Markdown，记录问题与复盘）'}
          rows={6}
          placeholder={isEn ? 'List interview questions, coding challenges, and lessons learned…' : '记录面试官逐层追问的问题、手撕题与复盘改进方向…'}
          value={form.contentMd}
          onChange={e => setForm(f => ({ ...f, contentMd: e.target.value }))}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label={isEn ? 'School (Optional)' : '院校背景（选填）'}
            value={form.school}
            onChange={e => setForm(f => ({ ...f, school: e.target.value }))}
          />
          <Input
            label={isEn ? 'Major (Optional)' : '专业方向（选填）'}
            value={form.major}
            onChange={e => setForm(f => ({ ...f, major: e.target.value }))}
          />
        </div>

        <Checkbox
          checked={form.anonymous}
          onCheckedChange={checked => setForm(f => ({ ...f, anonymous: checked }))}
          label={isEn ? 'Publish anonymously (hide author identity)' : '匿名发布（隐藏个人账号信息）'}
        />
      </div>
    </Dialog>
  )
}

export default function MianjingView({
  selectedId,
  onSelectId,
  composerOpen,
  onOpenComposer,
  onCloseComposer,
  onRequireLogin,
}: {
  selectedId?: string
  onSelectId: (id?: string) => void
  composerOpen: boolean
  onOpenComposer: () => void
  onCloseComposer: () => void
  onRequireLogin?: (reason: string) => void
}) {
  const { isAuthed, me } = useAuth()
  const { locale } = useI18n()
  const isEn = locale !== 'zh' && locale !== 'zh-TW'
  const { toast, confirm } = useFeedback()

  const [list, setList] = useState<MianjingEntry[] | null>(null)
  const [track, setTrack] = useState<CommunityTrack>('')
  const [q, setQ] = useState('')
  const [detail, setDetail] = useState<MianjingDetail | null>(null)
  const [loadingDetail, setLoadingDetail] = useState(false)

  const loadList = useCallback(async () => {
    try {
      const data = await api.mianjing({ track: track || undefined, q: q.trim() || undefined })
      setList(data)
    } catch {
      setList([])
    }
  }, [track, q])

  useEffect(() => {
    const t = window.setTimeout(() => void loadList(), q ? 220 : 0)
    return () => window.clearTimeout(t)
  }, [loadList, q])

  const loadDetail = useCallback(
    async (id: string) => {
      setLoadingDetail(true)
      try {
        const d = await api.mianjingDetail(id)
        setDetail(d)
      } catch (e: unknown) {
        toast(`${isEn ? 'Failed to load debrief' : '加载面经失败'}：${e instanceof Error ? e.message : String(e)}`, 'error')
        setDetail(null)
        onSelectId(undefined)
      } finally {
        setLoadingDetail(false)
      }
    },
    [isEn, onSelectId, toast],
  )

  useEffect(() => {
    if (selectedId) void loadDetail(selectedId)
    else setDetail(null)
  }, [selectedId, loadDetail])

  const handleDelete = async (m: MianjingDetail) => {
    const ok = await confirm(
      isEn ? 'It will be removed from the public interview bank.' : '删除后将不再在面经反哺库展示。',
      {
        title: isEn ? 'Delete this interview note?' : '确认删除这篇面经？',
        danger: true,
      },
    )
    if (!ok) return
    try {
      await api.deleteMianjing(m.id)
      toast(isEn ? 'Deleted' : '面经已删除', 'success')
      onSelectId(undefined)
      void loadList()
    } catch (e: unknown) {
      toast(`${isEn ? 'Delete failed' : '删除失败'}：${e instanceof Error ? e.message : String(e)}`, 'error')
    }
  }

  if (selectedId) {
    if (loadingDetail && !detail) {
      return (
        <div className="max-w-[820px] mx-auto space-y-4">
          <Skeleton className="h-8 w-32" />
          <Skeleton className="h-48" />
        </div>
      )
    }
    if (!detail) return null

    const canDelete = Boolean(
      isAuthed && (detail.isMine || (detail.userId && me?.userId === detail.userId) || me?.canWriteAdmin),
    )

    return (
      <div className="max-w-[840px] mx-auto space-y-5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <Button variant="ghost" size="sm" icon="arrow-left" onClick={() => onSelectId(undefined)}>
            {isEn ? 'Back to Interview Notes' : '返回面经反哺库'}
          </Button>
          {canDelete && (
            <Button variant="danger" size="xs" icon="trash" onClick={() => void handleDelete(detail)}>
              {isEn ? 'Delete' : '删除'}
            </Button>
          )}
        </div>

        <div className="space-y-2.5">
          <div className="flex items-center gap-1.5 flex-wrap">
            <Badge tone="accent">{getTrackLabel(detail.track, isEn)}</Badge>
            {detail.companyName && <Badge tone="neutral">{detail.companyName}</Badge>}
            {detail.roleName && <Badge tone="neutral">{detail.roleName}</Badge>}
            {detail.round && <Badge tone="neutral">{detail.round}</Badge>}
            {detail.result && <Badge tone="success">{detail.result}</Badge>}
          </div>
          <h2 className="text-[20px] sm:text-[22px] font-semibold tracking-normal text-[var(--ink-primary)]">
            {detail.title}
          </h2>
          <div className="flex items-center gap-2 text-[12px] text-[var(--ink-muted)] flex-wrap">
            {detail.batch && <span>{detail.batch}</span>}
            {detail.grade && (
              <>
                <span>·</span>
                <span>{detail.grade}</span>
              </>
            )}
            {detail.school && (
              <>
                <span>·</span>
                <span>
                  {detail.school}
                  {detail.major ? ` · ${detail.major}` : ''}
                </span>
              </>
            )}
            <span>·</span>
            <span className="font-studio-mono">{formatShortDate(detail.createdAt)}</span>
          </div>
        </div>

        {detail.resumeClaim && (
          <Card variant="sky" padding="md" className="space-y-2.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-1.5 text-[12px] font-semibold text-[var(--accent-fg)]">
                <Icon name="quote" size={14} />
                <span>{isEn ? 'Resume Claim Deep-Dived in Interview' : '面试中被重点深挖的简历原句'}</span>
              </div>
              <Button
                variant="accent"
                size="xs"
                icon="sparkles"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(detail.resumeClaim)
                  } catch {
                    // ignore
                  }
                  toast(
                    isEn
                      ? 'Copied claim — opening Master Library to strengthen this bullet'
                      : '已复制原句，前往大简历母库强化这段经历与追问预案',
                    'success',
                  )
                  navigate({ page: 'master', openCapture: true, prefill: detail.resumeClaim })
                }}
              >
                {isEn ? 'Strengthen in Master Library' : '去大简历母库强化这段经历 →'}
              </Button>
            </div>
            <p className="text-[13.5px] font-medium text-[var(--ink-primary)] leading-relaxed">
              「{detail.resumeClaim}」
            </p>
          </Card>
        )}

        <Card padding="lg">
          {detail.contentMd ? (
            <article>
              <RichMarkdown text={detail.contentMd} />
            </article>
          ) : (
            <p className="text-[13px] text-[var(--ink-muted)]">
              {isEn ? 'No detailed write-up provided.' : '作者暂未填写详细文字复盘。'}
            </p>
          )}
        </Card>

        <EngagementPanel
          targetId={`mj:${detail.id}`}
          reportTargetType="mianjing"
          reportTargetId={detail.id}
          likes={detail.likes}
          likedByMe={detail.likedByMe}
          comments={detail.comments}
          onReload={() => loadDetail(detail.id)}
          onRequireLogin={onRequireLogin}
          placeholder={isEn ? 'Discuss this interview or share how you would answer…' : '交流这道面试追问的答题思路或反哺简历的经验…'}
        />
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <Select
          aria-label={isEn ? 'Filter interview notes by track' : '按赛道筛选面经'}
          controlSize="sm"
          wrapperClassName="w-44"
          value={track}
          onValueChange={v => setTrack(v as CommunityTrack)}
          options={getTrackSelectOptions(isEn, true)}
        />
        <SearchInput
          ariaLabel={isEn ? 'Search interview notes' : '搜索公司、岗位或面经标题'}
          placeholder={isEn ? 'Search company, role, title…' : '搜索公司、岗位或面经标题…'}
          value={q}
          onChange={setQ}
          className="w-full sm:w-64"
        />
      </div>

      <DataTable
        loading={list === null}
        empty={
          list && list.length === 0 ? (
            <EmptyState
              icon="table"
              title={isEn ? 'No interview notes yet' : '面经反哺库暂时为空'}
              description={
                isEn
                  ? 'Share a real interview debrief and note which resume line was probed.'
                  : '欢迎投递第一篇面经复盘，记录被深挖的简历原句，反哺完善大简历母库。'
              }
              action={
                <Button variant="primary" size="sm" icon="plus" onClick={onOpenComposer}>
                  {isEn ? 'Share Interview Note' : '投递第一篇面经'}
                </Button>
              }
            />
          ) : undefined
        }
        mobileCards={
          list && list.length > 0 ? (
            <div className="space-y-2.5">
              {list.map(m => (
                <Card key={m.id} interactive padding="md" onClick={() => onSelectId(m.id)} className="space-y-2">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <Badge tone="accent">{getTrackLabel(m.track, isEn)}</Badge>
                    {m.companyName && <Badge tone="neutral">{m.companyName}</Badge>}
                    {m.round && <Badge tone="neutral">{m.round}</Badge>}
                    {m.result && <Badge tone="success">{m.result}</Badge>}
                  </div>
                  <div className="text-[14px] font-semibold text-[var(--ink-primary)]">{m.title}</div>
                  {m.resumeClaim && (
                    <div className="text-[12px] text-[var(--accent-fg)] bg-[var(--surface-sky)] px-2.5 py-1.5 rounded-[var(--radius-md)] line-clamp-2">
                      {isEn ? 'Grilled claim: ' : '深挖原句：'}{m.resumeClaim}
                    </div>
                  )}
                  {m.summary && <p className="text-[12px] text-[var(--ink-secondary)] line-clamp-2">{m.summary}</p>}
                </Card>
              ))}
            </div>
          ) : undefined
        }
      >
        <thead>
          <tr>
            <th className="p-3">{isEn ? 'Title & Resume Claim' : '面经标题 / 被深挖的简历原句'}</th>
            <th className="p-3">{isEn ? 'Company / Role' : '公司与岗位'}</th>
            <th className="p-3">{isEn ? 'Track' : '赛道'}</th>
            <th className="p-3">{isEn ? 'Round / Result' : '轮次与结果'}</th>
            <th className="p-3 text-right">{isEn ? 'Date' : '时间'}</th>
          </tr>
        </thead>
        <tbody>
          {(list ?? []).map(m => (
            <tr
              key={m.id}
              onClick={() => onSelectId(m.id)}
              className="hover:bg-[var(--surface-subtle)]/70 cursor-pointer transition-colors"
            >
              <td className="p-3 max-w-md space-y-1">
                <div className="font-semibold text-[13px] text-[var(--ink-primary)] hover:text-[var(--accent-fg)]">
                  {m.title}
                </div>
                {m.resumeClaim ? (
                  <div className="text-[11.5px] text-[var(--accent-fg)] truncate">
                    {isEn ? 'Grilled claim: ' : '深挖原句：'}{m.resumeClaim}
                  </div>
                ) : m.summary ? (
                  <div className="text-[11.5px] text-[var(--ink-muted)] truncate">{m.summary}</div>
                ) : null}
              </td>
              <td className="p-3 text-[var(--ink-secondary)] whitespace-nowrap">
                <div className="font-medium text-[var(--ink-primary)]">{m.companyName || '—'}</div>
                {m.roleName && <div className="text-[11px] text-[var(--ink-muted)]">{m.roleName}</div>}
              </td>
              <td className="p-3 whitespace-nowrap">
                <Badge tone="accent">{getTrackLabel(m.track, isEn)}</Badge>
              </td>
              <td className="p-3 whitespace-nowrap">
                <div className="flex items-center gap-1.5">
                  {m.round && <Badge tone="neutral">{m.round}</Badge>}
                  <Badge tone={m.result ? 'success' : 'neutral'}>{m.result || '—'}</Badge>
                </div>
              </td>
              <td className="p-3 text-right font-studio-mono text-[11px] text-[var(--ink-muted)] whitespace-nowrap">
                {formatShortDate(m.createdAt)}
              </td>
            </tr>
          ))}
        </tbody>
      </DataTable>

      <MianjingComposerDialog
        open={composerOpen}
        onClose={onCloseComposer}
        onCreated={id => {
          void loadList()
          onSelectId(id)
        }}
      />
    </div>
  )
}
