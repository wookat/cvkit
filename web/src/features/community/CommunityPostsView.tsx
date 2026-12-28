// 社区实战广场：帖子筛选、发帖/编辑弹窗（可挂载本人已公开简历与官方模板）、详情与互动（Design System v2）
import { useCallback, useEffect, useMemo, useState } from 'react'
import type {
  CommunityPostType,
  CommunityTrack,
  PostDetail,
  PostSummary,
  ResumeSummary,
} from '../../../../shared/types'
import { useFeedback } from '../../components/Feedback'
import RichMarkdown from '../../components/RichMarkdown'
import { api } from '../../core/api/client'
import { useAuth } from '../../core/auth'
import { useI18n } from '../../core/i18n'
import { navigate } from '../../core/router'
import {
  Alert,
  Avatar,
  Badge,
  Button,
  Card,
  Combobox,
  Dialog,
  EmptyState,
  FilterBar,
  Icon,
  Input,
  MediaFrame,
  RadioGroup,
  SearchInput,
  Select,
  Skeleton,
  Textarea,
} from '../../design-system'
import { CATALOG_MAP, coverImgSrc, SORTED_CATALOG_ENTRIES } from '../resume/composer'
import {
  EngagementPanel,
  formatShortDate,
  getTrackLabel,
  getTrackSelectOptions,
  parseTags,
  POST_TYPE_META,
} from './communityShared'

interface PostFormState {
  title: string
  postType: CommunityPostType
  track: CommunityTrack
  tags: string
  contentMd: string
  resumeId: string
  templateId: string
}

const EMPTY_POST_FORM: PostFormState = {
  title: '',
  postType: 'critique',
  track: '',
  tags: '',
  contentMd: '',
  resumeId: '',
  templateId: '',
}

export function PostComposerDialog({
  open,
  editing,
  onClose,
  onSaved,
}: {
  open: boolean
  editing?: PostDetail | null
  onClose: () => void
  onSaved: (postId: string) => void
}) {
  const { locale } = useI18n()
  const isEn = locale !== 'zh' && locale !== 'zh-TW'
  const { toast } = useFeedback()
  const [form, setForm] = useState<PostFormState>(EMPTY_POST_FORM)
  const [sharedResumes, setSharedResumes] = useState<ResumeSummary[]>([])
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) return
    if (editing) {
      setForm({
        title: editing.title,
        postType: editing.postType,
        track: editing.track,
        tags: editing.tags,
        contentMd: editing.contentMd,
        resumeId: editing.resumeId || '',
        templateId: editing.templateId || '',
      })
    } else {
      setForm(EMPTY_POST_FORM)
    }
    api
      .resumes()
      .then(list => setSharedResumes(list.filter(r => Boolean(r.shared))))
      .catch(() => setSharedResumes([]))
  }, [open, editing])

  const templateOptions = useMemo(
    () => [
      { value: '', label: isEn ? 'None (No attached template)' : '暂不关联模板' },
      ...SORTED_CATALOG_ENTRIES.map(([id, entry]) => ({
        value: id,
        label: isEn ? `${entry.nameEn || entry.name} (${id})` : `${entry.name} (${id})`,
        keywords: `${entry.name} ${entry.nameEn || ''} ${entry.tags?.join(' ') || ''} ${id}`,
      })),
    ],
    [isEn],
  )

  const resumeOptions = useMemo(
    () => [
      { value: '', label: isEn ? 'None (No attached public resume)' : '暂不挂载公开简历' },
      ...sharedResumes.map(r => ({
        value: r.id,
        label: `${r.title || '未命名简历'} (${CATALOG_MAP[r.templateId]?.name || r.templateId})`,
      })),
    ],
    [sharedResumes, isEn],
  )

  const submit = async () => {
    if (form.title.trim().length < 2) {
      toast(isEn ? 'Title must be at least 2 characters' : '标题至少 2 个字', 'error')
      return
    }
    if (form.contentMd.trim().length < 10) {
      toast(isEn ? 'Body must be at least 10 characters' : '正文至少 10 个字', 'error')
      return
    }
    setSaving(true)
    try {
      const payload = {
        title: form.title.trim(),
        postType: form.postType,
        track: form.track,
        tags: form.tags.trim(),
        contentMd: form.contentMd.trim(),
        resumeId: form.resumeId || null,
        templateId: form.templateId || null,
      }
      if (editing) {
        await api.updatePost(editing.id, payload)
        toast(isEn ? 'Post updated' : '帖子已更新', 'success')
        onSaved(editing.id)
      } else {
        const res = await api.createPost(payload)
        toast(isEn ? 'Post published' : '帖子发布成功', 'success')
        onSaved(res.id)
      }
      onClose()
    } catch (e: unknown) {
      toast(`${isEn ? 'Failed to save post' : '发布失败'}：${e instanceof Error ? e.message : String(e)}`, 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="lg"
      title={editing ? (isEn ? 'Edit Community Post' : '编辑社区帖子') : isEn ? 'New Community Post' : '发布实战帖子'}
      description={
        isEn
          ? 'Share a resume critique request, before/after rewrite case, or recruiting insight. GitHub, Notion, and arXiv links are welcome.'
          : '支持发「简历求诊」「改写复盘」「求职经验」与「讨论交流」；允许附带 GitHub / 作品集 / 论文链接，禁止代写代考与引流广告。'
      }
      footer={
        <>
          <Button variant="ghost" size="sm" onClick={onClose}>
            {isEn ? 'Cancel' : '取消'}
          </Button>
          <Button variant="primary" size="sm" loading={saving} onClick={() => void submit()}>
            {editing ? (isEn ? 'Save Changes' : '保存修改') : isEn ? 'Publish Post' : '立即发布'}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="space-y-1.5">
          <div className="text-[12px] font-medium text-[var(--ink-secondary)]">
            {isEn ? 'Post Type' : '帖子类型'}
          </div>
          <RadioGroup
            ariaLabel={isEn ? 'Post type' : '帖子类型'}
            variant="card"
            orientation="horizontal"
            value={form.postType}
            onValueChange={v => setForm(f => ({ ...f, postType: v as CommunityPostType }))}
            options={(['critique', 'rewrite', 'experience', 'discussion'] as const).map(k => ({
              value: k,
              label: isEn ? POST_TYPE_META[k].en : POST_TYPE_META[k].zh,
              description: isEn ? POST_TYPE_META[k].descEn : POST_TYPE_META[k].descZh,
            }))}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Input
            label={isEn ? 'Title *' : '帖子标题 *'}
            wrapperClassName="sm:col-span-2"
            placeholder={
              form.postType === 'critique'
                ? isEn
                  ? 'e.g. 2026 Frontend Intern resume critique — low callback rate'
                  : '例：2026 届零实习前端求诊，投递 20 家简历挂 15 家怎么改？'
                : isEn
                  ? 'Write a clear, specific title…'
                  : '写一个明确、具体的标题…'
            }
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

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <Select
              label={isEn ? 'Attach Public Resume (Optional)' : '挂载已公开简历（选填）'}
              value={form.resumeId}
              onValueChange={v => setForm(f => ({ ...f, resumeId: v }))}
              options={resumeOptions}
              hint={
                sharedResumes.length === 0
                  ? isEn
                    ? 'Only resumes with Public Share turned on appear here (redact phone/ID first).'
                    : '仅展示你已在编辑器开启「公开分享」的云端简历（建议先脱敏手机号）'
                  : undefined
              }
            />
          </div>
          <Combobox
            label={isEn ? 'Link Flagship Template (Optional)' : '关联官方旗舰模板（选填）'}
            value={form.templateId}
            onValueChange={v => setForm(f => ({ ...f, templateId: v }))}
            options={templateOptions}
            placeholder={isEn ? `Search ${Object.keys(CATALOG_MAP).length} templates…` : `搜索 ${Object.keys(CATALOG_MAP).length} 套官方旗舰模板…`}
          />
        </div>

        <Input
          label={isEn ? 'Tags (comma-separated)' : '话题标签（逗号分隔，选填）'}
          placeholder={isEn ? 'frontend, STAR, ATS, campus' : '如：前端, STAR 量化, 秋招, 性能优化'}
          value={form.tags}
          onChange={e => setForm(f => ({ ...f, tags: e.target.value }))}
        />

        <Textarea
          label={isEn ? 'Markdown Content *' : '帖子正文（支持 Markdown）*'}
          rows={8}
          placeholder={
            isEn
              ? 'Describe your target role, current blockers, before/after bullets, or GitHub/portfolio links…'
              : '建议写清目标岗位、当前卡点、改前/改后要点，也可附上 GitHub 或作品集链接…'
          }
          value={form.contentMd}
          onChange={e => setForm(f => ({ ...f, contentMd: e.target.value }))}
        />
      </div>
    </Dialog>
  )
}

export default function CommunityPostsView({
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

  const [posts, setPosts] = useState<PostSummary[] | null>(null)
  const [postType, setPostType] = useState<CommunityPostType | ''>('')
  const [track, setTrack] = useState<CommunityTrack>('')
  const [q, setQ] = useState('')
  const [detail, setDetail] = useState<PostDetail | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [editingPost, setEditingPost] = useState<PostDetail | null>(null)

  const loadList = useCallback(async () => {
    try {
      const list = await api.posts({
        type: postType || undefined,
        track: track || undefined,
        q: q.trim() || undefined,
      })
      setPosts(list)
    } catch {
      setPosts([])
    }
  }, [postType, track, q])

  useEffect(() => {
    const t = window.setTimeout(() => void loadList(), q ? 220 : 0)
    return () => window.clearTimeout(t)
  }, [loadList, q])

  const loadDetail = useCallback(
    async (id: string) => {
      setDetailLoading(true)
      try {
        const d = await api.post(id)
        setDetail(d)
      } catch (e: unknown) {
        toast(`${isEn ? 'Failed to load post' : '加载帖子失败'}：${e instanceof Error ? e.message : String(e)}`, 'error')
        setDetail(null)
        onSelectId(undefined)
      } finally {
        setDetailLoading(false)
      }
    },
    [isEn, onSelectId, toast],
  )

  useEffect(() => {
    if (selectedId) {
      void loadDetail(selectedId)
    } else {
      setDetail(null)
    }
  }, [selectedId, loadDetail])

  const handleDeletePost = async (p: PostDetail) => {
    const ok = await confirm(
      isEn ? 'The post will be removed from the public feed.' : '删除后该帖子将从实战广场移除。',
      {
        title: isEn ? 'Delete this post?' : '确认删除这篇帖子？',
        danger: true,
      },
    )
    if (!ok) return
    try {
      await api.deletePost(p.id)
      toast(isEn ? 'Post deleted' : '帖子已删除', 'success')
      onSelectId(undefined)
      void loadList()
    } catch (e: unknown) {
      toast(`${isEn ? 'Delete failed' : '删除失败'}：${e instanceof Error ? e.message : String(e)}`, 'error')
    }
  }

  if (selectedId) {
    if (detailLoading && !detail) {
      return (
        <div className="max-w-[820px] mx-auto space-y-4">
          <Skeleton className="h-8 w-32" />
          <Skeleton className="h-48" />
        </div>
      )
    }
    if (!detail) return null

    const canManage = Boolean(isAuthed && (me?.userId === detail.userId || me?.canWriteAdmin))
    const typeMeta = POST_TYPE_META[detail.postType] ?? POST_TYPE_META.experience
    const tplEntry = detail.templateId ? CATALOG_MAP[detail.templateId] : undefined

    return (
      <div className="max-w-[840px] mx-auto space-y-5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <Button variant="ghost" size="sm" icon="arrow-left" onClick={() => onSelectId(undefined)}>
            {isEn ? 'Back to Posts' : '返回实战广场'}
          </Button>
          {canManage && (
            <div className="flex items-center gap-1.5">
              <Button variant="secondary" size="xs" icon="edit" onClick={() => setEditingPost(detail)}>
                {isEn ? 'Edit' : '编辑'}
              </Button>
              <Button variant="danger" size="xs" icon="trash" onClick={() => void handleDeletePost(detail)}>
                {isEn ? 'Delete' : '删除'}
              </Button>
            </div>
          )}
        </div>

        <div className="space-y-2.5">
          <div className="flex items-center gap-1.5 flex-wrap">
            {detail.pinned && <Badge tone="warning">{isEn ? 'Pinned' : '置顶'}</Badge>}
            <Badge tone={typeMeta.tone}>{isEn ? typeMeta.en : typeMeta.zh}</Badge>
            {detail.track && <Badge tone="neutral">{getTrackLabel(detail.track, isEn)}</Badge>}
            {parseTags(detail.tags).map(tag => (
              <span
                key={tag}
                className="px-1.5 py-0.5 rounded-[var(--radius-sm)] bg-[var(--surface-subtle)] text-[var(--ink-secondary)] text-[11px]"
              >
                #{tag}
              </span>
            ))}
          </div>
          <h2 className="text-[20px] sm:text-[22px] font-semibold tracking-normal text-[var(--ink-primary)]">
            {detail.title}
          </h2>
          <div className="flex items-center gap-2 text-[12px] text-[var(--ink-muted)] flex-wrap">
            <Avatar name={detail.author || 'NoteCV'} size="xs" />
            <span className="font-medium text-[var(--ink-secondary)]">{detail.author}</span>
            <span>·</span>
            <span className="font-studio-mono">{formatShortDate(detail.createdAt)}</span>
            <span>·</span>
            <span className="font-studio-mono">{detail.viewCount} {isEn ? 'views' : '阅读'}</span>
          </div>
        </div>

        {/* Attached Public Resume Card */}
        {detail.attachedResume && (
          <Card variant="accent" padding="md" className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 shrink-0">
                <MediaFrame ratio="a4" stage="none" className="bg-[var(--paper-bg)]">
                  <img
                    src={coverImgSrc(detail.attachedResume.templateId, CATALOG_MAP[detail.attachedResume.templateId]?.slug)}
                    alt={detail.attachedResume.title}
                    className="w-full h-full object-contain object-top"
                  />
                </MediaFrame>
              </div>
              <div className="min-w-0">
                <div className="text-[11px] font-medium text-[var(--accent-fg)]">
                  {isEn ? 'Attached Public Resume' : '作者挂载的公开简历'}
                </div>
                <div className="text-[13.5px] font-semibold text-[var(--ink-primary)] truncate">
                  {detail.attachedResume.title || '公开分享简历'}
                </div>
                <div className="text-[11.5px] text-[var(--ink-secondary)]">
                  {CATALOG_MAP[detail.attachedResume.templateId]?.name || detail.attachedResume.templateId}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <a
                href={`/r/${encodeURIComponent(detail.attachedResume.id)}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-[var(--radius-md)] bg-[var(--action-primary-bg)] text-white text-[12px] font-medium hover:bg-[var(--action-primary-hover)]"
              >
                <span>{isEn ? 'View Public Resume' : '查看公开简历'}</span>
                <Icon name="external-link" size={12} />
              </a>
            </div>
          </Card>
        )}

        <Card padding="lg">
          <article>
            <RichMarkdown text={detail.contentMd || ''} />
          </article>
        </Card>

        {/* Attached Flagship Template Card */}
        {detail.templateId && tplEntry && (
          <Card variant="tonal" padding="md" className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 shrink-0">
                <MediaFrame ratio="a4" stage="none" className="bg-[var(--paper-bg)]">
                  <img
                    src={coverImgSrc(detail.templateId, tplEntry.slug)}
                    alt={tplEntry.name}
                    className="w-full h-full object-contain object-top"
                  />
                </MediaFrame>
              </div>
              <div className="min-w-0">
                <div className="text-[11px] text-[var(--ink-muted)]">
                  {isEn ? 'Linked Official Flagship Template' : '本帖关联的官方旗舰模板'}
                </div>
                <div className="text-[13.5px] font-semibold text-[var(--ink-primary)] truncate">
                  {isEn ? tplEntry.nameEn || tplEntry.name : tplEntry.name}
                </div>
              </div>
            </div>
            <Button
              variant="secondary"
              size="sm"
              icon="edit"
              onClick={() => navigate({ page: 'editor', templateId: detail.templateId! })}
            >
              {isEn ? 'Use This Template' : '一键套用同款模板'}
            </Button>
          </Card>
        )}

        <EngagementPanel
          targetId={detail.id}
          reportTargetType="post"
          reportTargetId={detail.id}
          likes={detail.likes}
          likedByMe={detail.likedByMe}
          comments={detail.comments}
          onReload={() => loadDetail(detail.id)}
          onRequireLogin={onRequireLogin}
        />

        <PostComposerDialog
          open={Boolean(editingPost)}
          editing={editingPost}
          onClose={() => setEditingPost(null)}
          onSaved={id => {
            void loadDetail(id)
            void loadList()
          }}
        />
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <FilterBar className="flex-1 min-w-0">
          <button
            type="button"
            onClick={() => setPostType('')}
            className={`h-8 px-3 rounded-full text-[12.5px] font-medium cursor-pointer transition-colors shrink-0 ${
              !postType
                ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)] font-semibold'
                : 'bg-[var(--surface-subtle)] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
            }`}
          >
            {isEn ? 'All Posts' : '全部帖子'}
          </button>
          {(['critique', 'rewrite', 'experience', 'discussion'] as const).map(k => (
            <button
              key={k}
              type="button"
              onClick={() => setPostType(prev => (prev === k ? '' : k))}
              className={`h-8 px-3 rounded-full text-[12.5px] font-medium cursor-pointer transition-colors shrink-0 ${
                postType === k
                  ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)] font-semibold'
                  : 'bg-[var(--surface-subtle)] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
              }`}
            >
              {isEn ? POST_TYPE_META[k].en : POST_TYPE_META[k].zh}
            </button>
          ))}
        </FilterBar>
        <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto shrink-0">
          <Select
            aria-label={isEn ? 'Filter by track' : '按赛道筛选'}
            controlSize="sm"
            wrapperClassName="w-36"
            value={track}
            onValueChange={v => setTrack(v as CommunityTrack)}
            options={getTrackSelectOptions(isEn, true)}
          />
          <SearchInput
            ariaLabel={isEn ? 'Search posts' : '搜索实战帖子'}
            placeholder={isEn ? 'Search title, tags…' : '搜索标题、标签或摘要…'}
            value={q}
            onChange={setQ}
            className="flex-1 sm:w-52"
          />
        </div>
      </div>

      {!isAuthed && (
        <Alert tone="info">
          {isEn
            ? 'Browse all posts freely. Sign in to publish a resume critique, upvote, or comment.'
            : '免登录可阅读全部实战帖子；登录账号即可发帖求诊、挂载公开简历、点赞与参与讨论。'}
        </Alert>
      )}

      {posts === null ? (
        <div className="space-y-2.5">
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
        </div>
      ) : posts.length === 0 ? (
        <EmptyState
          icon="book-open"
          title={isEn ? 'No matching posts yet' : '暂无符合条件的帖子'}
          description={
            isEn
              ? 'Be the first to start a resume critique or share a before/after rewrite case.'
              : '成为第一个发帖求诊、晒改写对比或分享实战求职心得的同学吧。'
          }
          action={
            <Button variant="primary" size="sm" icon="plus" onClick={onOpenComposer}>
              {isEn ? 'Write First Post' : '发布第一篇帖子'}
            </Button>
          }
        />
      ) : (
        <div className="space-y-2.5">
          {posts.map(p => {
            const typeMeta = POST_TYPE_META[p.postType] ?? POST_TYPE_META.experience
            const tags = parseTags(p.tags).slice(0, 4)
            return (
              <Card
                key={p.id}
                interactive
                padding="md"
                onClick={() => onSelectId(p.id)}
                className="space-y-2"
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {p.pinned && <Badge tone="warning">{isEn ? 'Pinned' : '置顶'}</Badge>}
                    <Badge tone={typeMeta.tone}>{isEn ? typeMeta.en : typeMeta.zh}</Badge>
                    {p.track && <Badge tone="neutral">{getTrackLabel(p.track, isEn)}</Badge>}
                    {p.resumeId && (
                      <Badge tone="accent">{isEn ? 'Resume Attached' : '附公开简历'}</Badge>
                    )}
                    {tags.map(tag => (
                      <span
                        key={tag}
                        className="px-1.5 py-0.5 rounded-[var(--radius-sm)] bg-[var(--surface-subtle)] text-[var(--ink-secondary)] text-[11px]"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                  <span className="font-studio-mono text-[11px] text-[var(--ink-muted)] shrink-0">
                    {formatShortDate(p.createdAt)}
                  </span>
                </div>

                <h3 className="text-[15px] font-semibold text-[var(--ink-primary)] leading-snug">{p.title}</h3>
                {p.summary && (
                  <p className="text-[12.5px] text-[var(--ink-secondary)] line-clamp-2 leading-relaxed">{p.summary}</p>
                )}

                <div className="flex items-center justify-between gap-2 pt-1 text-[11.5px] text-[var(--ink-muted)]">
                  <div className="flex items-center gap-2">
                    <Avatar name={p.author || 'U'} size="xs" />
                    <span>{p.author}</span>
                  </div>
                  <div className="flex items-center gap-3 font-studio-mono">
                    <span className="inline-flex items-center gap-1">
                      <Icon name="heart" size={12} />
                      {p.likes}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Icon name="comment" size={12} />
                      {p.commentCount}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Icon name="eye" size={12} />
                      {p.viewCount}
                    </span>
                  </div>
                </div>
              </Card>
            )
          })}
        </div>
      )}

      <PostComposerDialog
        open={composerOpen}
        onClose={onCloseComposer}
        onSaved={id => {
          void loadList()
          onSelectId(id)
        }}
      />
    </div>
  )
}
