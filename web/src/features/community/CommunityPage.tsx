// 社区：帖子列表/详情/评论/点赞 + 按 Tab 懒拉取面经浏览/投递（Warm Paper Atelier 原语与零 any）
import { useEffect, useState } from 'react'
import type { MianjingEntry, PostDetail, PostSummary } from '../../../../shared/types'
import { useFeedback } from '../../components/Feedback'
import { api } from '../../core/api/client'
import { useAuth } from '../../core/auth'
import { Badge, Button, Card, EmptyState, Input, Skeleton, Tabs, Textarea } from '../../design-system'

interface MianjingForm {
  title: string
  companyName: string
  grade: string
  batch: string
  round: string
  result: string
  school: string
  major: string
  contentMd: string
  anonymous: boolean
}

const EMPTY_FORM: MianjingForm = {
  title: '',
  companyName: '',
  grade: '',
  batch: '',
  round: '',
  result: '',
  school: '',
  major: '',
  contentMd: '',
  anonymous: true,
}

export default function CommunityPage({ onRequireLogin }: { onRequireLogin?: (reason: string) => void }) {
  const { isAuthed } = useAuth()
  const { toast } = useFeedback()
  const [tab, setTab] = useState<'posts' | 'mj' | 'submit'>('posts')
  const [posts, setPosts] = useState<PostSummary[] | null>(null)
  const [cur, setCur] = useState<PostDetail | null>(null)
  const [mj, setMj] = useState<MianjingEntry[] | null>(null)
  const [cmt, setCmt] = useState('')
  const [form, setForm] = useState<MianjingForm>(EMPTY_FORM)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    api
      .posts()
      .then(setPosts)
      .catch(() => setPosts([]))
  }, [])

  useEffect(() => {
    if (tab === 'mj' && mj === null) {
      api
        .mianjing()
        .then(setMj)
        .catch(() => setMj([]))
    }
  }, [tab, mj])

  const open = (id: string) => {
    void api
      .post(id)
      .then(setCur)
      .catch((e: unknown) => toast(`加载帖子失败：${e instanceof Error ? e.message : String(e)}`, 'error'))
  }

  const like = async () => {
    if (!cur) return
    if (!isAuthed) {
      onRequireLogin?.('点赞帖子需先登录 Zalize 账号。')
      return
    }
    try {
      await api.likePost(cur.id)
      open(cur.id)
    } catch (e: unknown) {
      toast(`点赞失败：${e instanceof Error ? e.message : String(e)}`, 'error')
    }
  }

  const comment = async () => {
    if (!cur) return
    if (!isAuthed) {
      onRequireLogin?.('发表评论需先登录 Zalize 账号。')
      return
    }
    if (!cmt.trim()) return
    try {
      await api.commentPost(cur.id, cmt.trim())
      setCmt('')
      toast('评论已发布', 'success')
      open(cur.id)
    } catch (e: unknown) {
      toast(`发表评论失败：${e instanceof Error ? e.message : String(e)}`, 'error')
    }
  }

  if (cur) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 space-y-5">
        <Button variant="ghost" size="sm" icon="arrow-left" onClick={() => setCur(null)}>
          返回社区列表
        </Button>

        <div className="space-y-2">
          <h1 className="font-atelier-serif font-bold text-xl sm:text-2xl text-[var(--ink-primary)]">
            {cur.title}
          </h1>
          <div className="flex items-center gap-2 text-xs text-[var(--ink-muted)]">
            <span>{cur.author}</span>
            <span>·</span>
            <span>{new Date(cur.createdAt).toLocaleDateString()}</span>
            {cur.category && <Badge tone="neutral">{cur.category}</Badge>}
          </div>
        </div>

        <Card padding="lg">
          <article className="text-sm text-[var(--ink-primary)] leading-7 whitespace-pre-wrap">
            {cur.contentMd}
          </article>
        </Card>

        <div>
          <Button variant="secondary" size="sm" icon="heart" onClick={() => void like()}>
            赞同 ({cur.likes})
          </Button>
        </div>

        <div className="space-y-3 pt-2 border-t border-[var(--border-default)]">
          <h2 className="text-sm font-semibold">全部评论（{cur.comments.length}）</h2>
          {cur.comments.map(x => (
            <div key={x.id} className="text-sm border-b border-[var(--border-default)] pb-2.5 space-y-1">
              <div className="flex items-center gap-2 text-xs">
                <span className="font-semibold text-[var(--ink-primary)]">{x.authorName}</span>
                <span className="text-[var(--ink-muted)]">{new Date(x.createdAt).toLocaleDateString()}</span>
              </div>
              <p className="text-[13px] text-[var(--ink-secondary)]">{x.content}</p>
            </div>
          ))}
          <div className="flex gap-2 pt-1">
            <Input
              aria-label="发表评论"
              wrapperClassName="flex-1"
              placeholder="写下你的经验或问题…"
              value={cmt}
              onChange={e => setCmt(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter') void comment()
              }}
            />
            <Button variant="primary" size="md" onClick={() => void comment()}>
              发表
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-5 sm:py-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h1 className="font-atelier-serif font-bold text-xl sm:text-2xl text-[var(--ink-primary)] tracking-tight">
          社区与面经
        </h1>
        <Tabs
          ariaLabel="社区模块"
          value={tab}
          onChange={setTab}
          options={[
            { value: 'posts', label: '社区帖子', icon: 'book-open' },
            { value: 'mj', label: '面经库', icon: 'table' },
            { value: 'submit', label: '投递面经', icon: 'plus' },
          ]}
        />
      </div>

      {tab === 'posts' && (
        <div className="space-y-3">
          {posts === null ? (
            <div className="space-y-3">
              <Skeleton className="h-20" />
              <Skeleton className="h-20" />
            </div>
          ) : !posts.length ? (
            <EmptyState icon="book-open" title="暂无社区帖子" description="求职攻略与简历经验贴将在这里持续更新。" />
          ) : (
            posts.map(p => (
              <button
                key={p.id}
                type="button"
                onClick={() => open(p.id)}
                className="w-full text-left rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] p-4 shadow-[var(--shadow-sm)] hover:border-[var(--border-strong)] hover:-translate-y-0.5 transition-all cursor-pointer"
              >
                <div className="font-semibold text-sm text-[var(--ink-primary)]">{p.title}</div>
                <div className="text-xs text-[var(--ink-muted)] mt-1.5 flex items-center gap-2 flex-wrap">
                  {p.category && <Badge tone="neutral">{p.category}</Badge>}
                  <span>{p.summary || p.author}</span>
                </div>
              </button>
            ))
          )}
        </div>
      )}

      {tab === 'mj' && (
        <Card padding="none" className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--border-default)] bg-[var(--surface-subtle)] text-[var(--ink-secondary)]">
                  <th className="p-3 font-semibold">标题</th>
                  <th className="p-3 font-semibold">公司</th>
                  <th className="p-3 font-semibold">批次</th>
                  <th className="p-3 font-semibold">轮次</th>
                  <th className="p-3 font-semibold">结果</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-default)]">
                {mj === null ? (
                  <tr>
                    <td colSpan={5} className="p-4">
                      <Skeleton lines={3} />
                    </td>
                  </tr>
                ) : !mj.length ? (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-[var(--ink-muted)]">
                      暂无面经投稿，欢迎切换到「投递面经」分享你的第一份面试复盘。
                    </td>
                  </tr>
                ) : (
                  mj.map(m => (
                    <tr key={m.id} className="hover:bg-[var(--surface-subtle)]/50">
                      <td className="p-3 font-medium text-[var(--ink-primary)]">{m.title}</td>
                      <td className="p-3 text-[var(--ink-secondary)]">{m.companyName}</td>
                      <td className="p-3 text-[var(--ink-secondary)]">{m.batch}</td>
                      <td className="p-3 text-[var(--ink-secondary)]">{m.round}</td>
                      <td className="p-3">
                        <Badge tone="neutral">{m.result || '—'}</Badge>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {tab === 'submit' && (
        <Card padding="lg" className="max-w-xl space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="面经标题 *"
              placeholder="如：字节前端一面复盘"
              value={form.title}
              onChange={e => setForm({ ...form, title: e.target.value })}
            />
            <Input
              label="公司名称 *"
              placeholder="如：字节跳动"
              value={form.companyName}
              onChange={e => setForm({ ...form, companyName: e.target.value })}
            />
            <Input
              label="年级 / 届别"
              placeholder="如：2026 届本科"
              value={form.grade}
              onChange={e => setForm({ ...form, grade: e.target.value })}
            />
            <Input
              label="招聘批次"
              placeholder="如：2026 秋招"
              value={form.batch}
              onChange={e => setForm({ ...form, batch: e.target.value })}
            />
            <Input
              label="面试轮次"
              placeholder="如：一面 / 二面 / HR 面"
              value={form.round}
              onChange={e => setForm({ ...form, round: e.target.value })}
            />
            <Input
              label="面试结果"
              placeholder="如：通过 / OC / 待定"
              value={form.result}
              onChange={e => setForm({ ...form, result: e.target.value })}
            />
            <Input
              label="学校（选填）"
              value={form.school}
              onChange={e => setForm({ ...form, school: e.target.value })}
            />
            <Input
              label="专业（选填）"
              value={form.major}
              onChange={e => setForm({ ...form, major: e.target.value })}
            />
          </div>
          <Textarea
            label="面经正文 *"
            className="h-36"
            placeholder="记录面试高频问题、算法题与复盘心得…"
            value={form.contentMd}
            onChange={e => setForm({ ...form, contentMd: e.target.value })}
          />
          <div className="flex items-center justify-between pt-1">
            <label className="inline-flex items-center gap-2 text-xs text-[var(--ink-secondary)] cursor-pointer">
              <input
                type="checkbox"
                className="accent-[var(--accent-fg)]"
                checked={form.anonymous}
                onChange={e => setForm({ ...form, anonymous: e.target.checked })}
              />
              <span>匿名发布</span>
            </label>
            <Button
              variant="primary"
              size="md"
              loading={submitting}
              onClick={async () => {
                if (!isAuthed) {
                  onRequireLogin?.('投递面经需先登录 Zalize 账号。')
                  return
                }
                setSubmitting(true)
                try {
                  await api.submitMianjing(form)
                  setForm(EMPTY_FORM)
                  toast('面经投递成功', 'success')
                  api.mianjing().then(setMj).catch(() => {})
                  setTab('mj')
                } catch (e: unknown) {
                  toast(`投递失败：${e instanceof Error ? e.message : String(e)}`, 'error')
                } finally {
                  setSubmitting(false)
                }
              }}
            >
              提交面经
            </Button>
          </div>
        </Card>
      )}
    </div>
  )
}
