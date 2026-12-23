// 社区：帖子列表/详情/评论/点赞 + 分类/标签富元数据卡片 + 安全 React Markdown 正文渲染 + 面经浏览/投递
import { type ReactNode, useEffect, useMemo, useState } from 'react'
import type { MianjingEntry, PostDetail, PostSummary } from '../../../../shared/types'
import { useFeedback } from '../../components/Feedback'
import { api } from '../../core/api/client'
import { useAuth } from '../../core/auth'
import { Badge, Button, Card, EmptyState, Icon, Input, Skeleton, Tabs, Textarea } from '../../design-system'

function renderInlineMd(text: string): ReactNode[] {
  const nodes: ReactNode[] = []
  const re = /(\*\*[^*]+\*\*|`[^`]+`|\[([^\]]+)\]\((https?:\/\/[^\s)]+)\))/g
  let last = 0
  let key = 0
  let m = re.exec(text)
  while (m) {
    if (m.index > last) nodes.push(text.slice(last, m.index))
    const token = m[0]
    if (token.startsWith('**') && token.endsWith('**')) {
      nodes.push(
        <strong key={key++} className="font-semibold text-[var(--ink-primary)]">
          {token.slice(2, -2)}
        </strong>,
      )
    } else if (token.startsWith('`') && token.endsWith('`')) {
      nodes.push(
        <code
          key={key++}
          className="px-1.5 py-0.5 rounded-[4px] bg-[var(--surface-subtle)] font-mono text-[12px] text-[var(--ink-primary)]"
        >
          {token.slice(1, -1)}
        </code>,
      )
    } else if (m[2] && m[3]) {
      nodes.push(
        <a
          key={key++}
          href={m[3]}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[var(--accent-fg)] underline underline-offset-2"
        >
          {m[2]}
        </a>,
      )
    }
    last = m.index + token.length
    m = re.exec(text)
  }
  if (last < text.length) nodes.push(text.slice(last))
  return nodes
}

function ArticleMarkdown({ md }: { md: string }) {
  const lines = md.replace(/\r\n/g, '\n').split('\n')
  const blocks: ReactNode[] = []
  let i = 0
  let key = 0

  while (i < lines.length) {
    const line = lines[i].trimEnd()
    const trimmed = line.trim()
    if (!trimmed) {
      i++
      continue
    }
    if (/^---+$/.test(trimmed)) {
      blocks.push(<hr key={key++} className="my-4 border-t border-[var(--border-default)]" />)
      i++
      continue
    }
    const h = /^(#{1,4})\s+(.+)$/.exec(trimmed)
    if (h) {
      const level = h[1].length
      const cls =
        level === 1
          ? 'text-[18px] font-bold text-[var(--ink-primary)] pt-3 pb-1'
          : level === 2
            ? 'text-[16px] font-bold text-[var(--ink-primary)] pt-3 pb-1 border-b border-[var(--border-default)]'
            : 'text-[14.5px] font-semibold text-[var(--ink-primary)] pt-2'
      blocks.push(
        <h3 key={key++} className={cls}>
          {renderInlineMd(h[2])}
        </h3>,
      )
      i++
      continue
    }
    if (trimmed.startsWith('>')) {
      const quotes: string[] = []
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quotes.push(lines[i].trim().replace(/^>\s?/, ''))
        i++
      }
      blocks.push(
        <blockquote
          key={key++}
          className="border-l-2 border-[var(--brand-ring)] bg-[var(--surface-subtle)]/60 pl-3.5 pr-3 py-2 rounded-r-[var(--radius-md)] text-[13.5px] text-[var(--ink-secondary)] space-y-1"
        >
          {quotes.map((q, qi) => (
            <p key={qi}>{renderInlineMd(q)}</p>
          ))}
        </blockquote>,
      )
      continue
    }
    if (/^[-*+]\s+/.test(trimmed)) {
      const items: string[] = []
      while (i < lines.length && /^[-*+]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*+]\s+/, ''))
        i++
      }
      blocks.push(
        <ul key={key++} className="list-disc pl-5 space-y-1.5 text-[14px] text-[var(--ink-primary)]">
          {items.map((it, ii) => (
            <li key={ii}>{renderInlineMd(it)}</li>
          ))}
        </ul>,
      )
      continue
    }
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = []
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''))
        i++
      }
      blocks.push(
        <ol key={key++} className="list-decimal pl-5 space-y-1.5 text-[14px] text-[var(--ink-primary)]">
          {items.map((it, ii) => (
            <li key={ii}>{renderInlineMd(it)}</li>
          ))}
        </ol>,
      )
      continue
    }
    const para: string[] = []
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^(#{1,4}\s+|[-*+]\s+|\d+\.\s+|>|---+$)/.test(lines[i].trim())
    ) {
      para.push(lines[i].trim())
      i++
    }
    blocks.push(
      <p key={key++} className="text-[14px] leading-7 text-[var(--ink-primary)]">
        {renderInlineMd(para.join(' '))}
      </p>,
    )
  }

  return <article className="space-y-3">{blocks}</article>
}

function parsePostTags(raw?: string): string[] {
  if (!raw) return []
  const trimmed = raw.trim()
  if (!trimmed) return []
  if (trimmed.startsWith('[')) {
    try {
      const parsed = JSON.parse(trimmed)
      if (Array.isArray(parsed)) return parsed.map(x => String(x).trim()).filter(Boolean)
    } catch {
      // fallback to delimited split
    }
  }
  return trimmed
    .split(/[,，、\s]+/)
    .map(x => x.trim())
    .filter(Boolean)
}

function formatPostDate(ts?: number): string {
  if (!ts || !Number.isFinite(ts) || ts <= 0) return ''
  try {
    return new Date(ts).toLocaleDateString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit' })
  } catch {
    return ''
  }
}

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
  const [postCategory, setPostCategory] = useState('')
  const [postTag, setPostTag] = useState('')
  const [postQuery, setPostQuery] = useState('')
  const [cur, setCur] = useState<PostDetail | null>(null)
  const [mj, setMj] = useState<MianjingEntry[] | null>(null)
  const [cmt, setCmt] = useState('')
  const [form, setForm] = useState<MianjingForm>(EMPTY_FORM)
  const [submitting, setSubmitting] = useState(false)

  const postCategories = useMemo(() => {
    const set = new Set<string>()
    for (const p of posts ?? []) {
      const c = (p.category || '').trim()
      if (c) set.add(c)
    }
    return [...set]
  }, [posts])

  const topTags = useMemo(() => {
    const freq = new Map<string, number>()
    for (const p of posts ?? []) {
      for (const t of parsePostTags(p.tags)) {
        freq.set(t, (freq.get(t) ?? 0) + 1)
      }
    }
    return [...freq.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 7)
      .map(([tag]) => tag)
  }, [posts])

  const filteredPosts = useMemo(() => {
    if (!posts) return null
    const q = postQuery.trim().toLowerCase()
    return posts.filter(p => {
      if (postCategory && (p.category || '').trim() !== postCategory) return false
      if (postTag && !parsePostTags(p.tags).includes(postTag)) return false
      if (!q) return true
      return (
        (p.title || '').toLowerCase().includes(q) ||
        (p.summary || '').toLowerCase().includes(q) ||
        (p.tags || '').toLowerCase().includes(q) ||
        (p.author || '').toLowerCase().includes(q)
      )
    })
  }, [posts, postCategory, postTag, postQuery])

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
          <h1 className="font-bold text-xl sm:text-2xl text-[var(--ink-primary)]">
            {cur.title}
          </h1>
          <div className="flex items-center gap-2 text-xs text-[var(--ink-muted)] flex-wrap">
            <span className="font-medium text-[var(--ink-secondary)]">{cur.author || 'cvkit 编辑部'}</span>
            {formatPostDate(cur.createdAt) && (
              <>
                <span>·</span>
                <span className="font-studio-mono">{formatPostDate(cur.createdAt)}</span>
              </>
            )}
            {cur.category && <Badge tone="accent">{cur.category}</Badge>}
            {parsePostTags(cur.tags).map(tag => (
              <span
                key={tag}
                className="px-1.5 py-0.5 rounded-[4px] bg-[var(--surface-subtle)] text-[var(--ink-secondary)] text-[11px]"
              >
                #{tag}
              </span>
            ))}
          </div>
        </div>

        <Card padding="lg">
          <ArticleMarkdown md={cur.contentMd || ''} />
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
        <h1 className="font-bold text-xl sm:text-2xl text-[var(--ink-primary)] tracking-tight">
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
        <div className="space-y-4">
          {posts !== null && posts.length > 0 && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              {postCategories.length > 1 ? (
                <div className="flex items-center gap-1 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setPostCategory('')}
                    className={`h-7 px-2.5 rounded-[var(--radius-md)] text-xs font-medium cursor-pointer transition-colors ${
                      !postCategory
                        ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)]'
                        : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    全部 ({posts.length})
                  </button>
                  {postCategories.map(cat => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setPostCategory(prev => (prev === cat ? '' : cat))}
                      className={`h-7 px-2.5 rounded-[var(--radius-md)] text-xs font-medium cursor-pointer transition-colors ${
                        postCategory === cat
                          ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)]'
                          : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              ) : topTags.length > 0 ? (
                <div className="flex items-center gap-1 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setPostTag('')}
                    className={`h-7 px-2.5 rounded-[var(--radius-md)] text-xs font-medium cursor-pointer transition-colors ${
                      !postTag
                        ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)]'
                        : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    全部 ({posts.length})
                  </button>
                  {topTags.map(tag => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => setPostTag(prev => (prev === tag ? '' : tag))}
                      className={`h-7 px-2.5 rounded-[var(--radius-md)] text-xs font-medium cursor-pointer transition-colors ${
                        postTag === tag
                          ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)]'
                          : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]'
                      }`}
                    >
                      #{tag}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="text-xs text-[var(--ink-muted)]">
                  共 <span className="font-studio-mono text-[var(--ink-secondary)]">{posts.length}</span> 篇精选指南
                </div>
              )}

              <div className="relative w-full sm:w-64">
                <Icon
                  name="search"
                  size={13.5}
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--ink-muted)] pointer-events-none"
                />
                <input
                  type="text"
                  aria-label="搜索社区帖子"
                  placeholder="搜索标题、标签或作者…"
                  value={postQuery}
                  onChange={e => setPostQuery(e.target.value)}
                  className="w-full h-8 pl-8 pr-7 rounded-[var(--radius-md)] border-[1.5px] border-transparent bg-[var(--surface-subtle)] hover:bg-[var(--surface-hover)] focus:bg-[var(--surface-card)] focus:border-[var(--brand-ring)] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] text-xs transition-colors"
                />
                {postQuery && (
                  <button
                    type="button"
                    aria-label="清空搜索词"
                    onClick={() => setPostQuery('')}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 h-5 w-5 rounded-[4px] flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-hover)] cursor-pointer"
                  >
                    <Icon name="x" size={12} />
                  </button>
                )}
              </div>
            </div>
          )}

          {filteredPosts === null ? (
            <div className="space-y-3">
              <Skeleton className="h-24" />
              <Skeleton className="h-24" />
              <Skeleton className="h-24" />
            </div>
          ) : !filteredPosts.length ? (
            <EmptyState
              icon="book-open"
              title={posts?.length ? '没有匹配的社区帖子' : '暂无社区帖子'}
              description={
                posts?.length ? '试试切换分类或放宽搜索关键词。' : '求职攻略与简历经验贴将在这里持续更新。'
              }
              action={
                posts?.length ? (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setPostCategory('')
                      setPostTag('')
                      setPostQuery('')
                    }}
                  >
                    清空筛选
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <div className="space-y-2.5">
              {filteredPosts.map(p => {
                const tags = parsePostTags(p.tags).slice(0, 4)
                const dateStr = formatPostDate(p.createdAt)
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => open(p.id)}
                    className="group w-full text-left rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] px-4 py-3.5 hover:border-[var(--brand-ring)] transition-colors cursor-pointer space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                        {p.category && <Badge tone="accent">{p.category}</Badge>}
                        {tags.map(tag => (
                          <span
                            key={tag}
                            className="px-1.5 py-0.5 rounded-[4px] bg-[var(--surface-subtle)] text-[var(--ink-secondary)] text-[11px]"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                      {dateStr && (
                        <span className="font-studio-mono text-[11px] text-[var(--ink-muted)] shrink-0">
                          {dateStr}
                        </span>
                      )}
                    </div>

                    <div className="font-semibold text-[15px] leading-snug text-[var(--ink-primary)] group-hover:text-[var(--accent-fg)] transition-colors">
                      {p.title}
                    </div>

                    {p.summary && (
                      <p className="text-[12.5px] leading-relaxed text-[var(--ink-secondary)] line-clamp-2">
                        {p.summary}
                      </p>
                    )}

                    <div className="flex items-center justify-between gap-2 pt-0.5 text-[11.5px] text-[var(--ink-muted)]">
                      <span>{p.author || 'cvkit 编辑部'}</span>
                      <span className="inline-flex items-center gap-1 text-[var(--accent-fg)] font-medium opacity-80 group-hover:opacity-100">
                        <span>阅读全文</span>
                        <Icon name="arrow-right" size={12} />
                      </span>
                    </div>
                  </button>
                )
              })}
            </div>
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
