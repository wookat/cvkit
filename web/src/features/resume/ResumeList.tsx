// 我的简历：Figma File Browser 风格（扁平列表/柔和色块缩略双视图 + 实时搜索 + 行内快捷操作 + 批量管理）
import { useCallback, useEffect, useMemo, useState } from 'react'
import type { MasterSummary, ProgressRecord, ResumeSummary } from '../../../../shared/types'
import { useFeedback } from '../../components/Feedback'
import QuickImportButton from '../../components/QuickImportButton'
import ResumeThumb from '../../components/ResumeThumb'
import { useAuth } from '../../core/auth'
import { useI18n } from '../../core/i18n'
import { isLocalId } from '../../core/localStore'
import { navigate } from '../../core/router'
import { syncSingleResumeToCloud } from '../../core/sync'
import { useRepo } from '../../core/useRepo'
import {
  Alert,
  Badge,
  Button,
  DropdownMenu,
  EmptyState,
  Icon,
  SearchInput,
  Skeleton,
  Tabs,
} from '../../design-system'
import { coverImgSrc, templateMeta } from './composer'
import { filterResumesByOrigin, resolveMasterLabel, type ResumeOriginFilter } from './resumeLineage'

async function copyTextSafe(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}

export default function ResumeList({
  masters = [],
  masterId = '',
  onSelectMaster,
  onEdit,
  onRequireLogin,
  onSynced,
}: {
  masters?: MasterSummary[]
  masterId?: string
  onSelectMaster?: (id: string) => void
  onEdit: (resumeId: string) => void
  onRequireLogin?: (reason: string) => void
  onSynced?: () => void
}) {
  const { isAuthed, status: authStatus } = useAuth()
  const repo = useRepo()
  const { toast, confirm, prompt } = useFeedback()
  const { t, locale } = useI18n()
  const isEn = locale === 'en'

  const [list, setList] = useState<ResumeSummary[]>([])
  const [progress, setProgress] = useState<ProgressRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [err, setErr] = useState('')
  const [q, setQ] = useState('')
  const [originFilter, setOriginFilter] = useState<ResumeOriginFilter>('all')
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list')
  const [sel, setSel] = useState<Set<string>>(new Set())
  const [syncingId, setSyncingId] = useState('')

  const activeMaster = useMemo(
    () => masters.find(m => m.id === masterId) ?? masters[0] ?? null,
    [masters, masterId],
  )

  const tog = (id: string) => {
    setSel(prev => {
      const n = new Set(prev)
      if (n.has(id)) n.delete(id)
      else n.add(id)
      return n
    })
  }

  const load = useCallback(() => {
    if (authStatus === 'loading') {
      setLoading(true)
      return
    }
    setLoading(true)
    Promise.all([repo.resumes(), repo.progressList().catch(() => [] as ProgressRecord[])])
      .then(([rs, ps]) => {
        setList(rs)
        setProgress(ps)
        setErr('')
      })
      .catch((e: unknown) => setErr(e instanceof Error ? e.message : String(e)))
      .finally(() => setLoading(false))
  }, [repo, authStatus])

  useEffect(() => {
    load()
  }, [load])

  const progressCountByResume = useMemo(() => {
    const map = new Map<string, number>()
    for (const p of progress) {
      if (p.resumeId) map.set(p.resumeId, (map.get(p.resumeId) ?? 0) + 1)
    }
    return map
  }, [progress])

  const derivedCount = useMemo(() => filterResumesByOrigin(list, 'derived').length, [list])
  const standaloneCount = list.length - derivedCount

  const filtered = useMemo(() => {
    const byOrigin = filterResumesByOrigin(list, originFilter)
    const kw = q.trim().toLowerCase()
    if (!kw) return byOrigin
    return byOrigin.filter(r => {
      const tpl = templateMeta(r.templateId)?.name ?? r.templateId
      const masterName = resolveMasterLabel(r, masters) ?? ''
      return (
        (r.title || '').toLowerCase().includes(kw) ||
        tpl.toLowerCase().includes(kw) ||
        masterName.toLowerCase().includes(kw)
      )
    })
  }, [list, originFilter, q, masters])

  const pickAllowedExtras = (extras?: Array<{ fieldKey: string; valueMd: string }>): Record<string, string> => {
    const out: Record<string, string> = {}
    for (const ex of extras ?? []) {
      if (ex.fieldKey === 'photo' || ex.fieldKey === 'paper_opts' || ex.fieldKey === 'share_on') {
        out[ex.fieldKey] = ex.valueMd
      }
    }
    return out
  }

  const rename = async (r: ResumeSummary) => {
    const fallbackName = templateMeta(r.templateId)?.name ?? r.templateId
    const t = await prompt('重命名简历', r.title || fallbackName, '输入新的简历标题')
    if (t === null || !t.trim()) return
    try {
      await repo.updateResume(r.id, { title: t.trim() })
      toast('已重命名', 'success')
      load()
    } catch (e: unknown) {
      toast(`重命名失败：${e instanceof Error ? e.message : String(e)}`, 'error')
    }
  }

  const copy = async (r: ResumeSummary) => {
    try {
      const src = await repo.resume(r.id)
      const fallbackName = templateMeta(r.templateId)?.name ?? r.templateId
      const n = await repo.createResume({
        templateId: r.templateId,
        title: `${r.title || fallbackName} 副本`,
        masterId: r.masterId ?? undefined,
        originKind: r.originKind,
        targetPages: r.targetPages ?? null,
      })
      if (src.contentMd) await repo.updateResume(n.id, { contentMd: src.contentMd })
      if (src.selections?.length) {
        await repo.saveSelections(
          n.id,
          src.selections.map(x => ({ itemId: x.itemId, variantId: x.variantId, ord: x.ord })),
        )
      }
      const extraMap: Record<string, string> = {}
      for (const ex of src.extras ?? []) {
        if (ex.fieldKey === 'paper_opts' || ex.fieldKey === 'photo') extraMap[ex.fieldKey] = ex.valueMd
      }
      if (Object.keys(extraMap).length) await repo.saveExtras(n.id, extraMap)
      toast('已复制简历副本', 'success')
      load()
    } catch (e: unknown) {
      toast(`复制失败：${e instanceof Error ? e.message : String(e)}`, 'error')
    }
  }

  const del = async (r: ResumeSummary) => {
    const ok = await confirm(`确认删除简历「${r.title || r.templateId}」？删除后无法恢复。`, {
      title: '删除简历',
      danger: true,
    })
    if (!ok) return
    try {
      await repo.deleteResume(r.id)
      toast('已删除简历')
      load()
    } catch (e: unknown) {
      toast(`删除失败：${e instanceof Error ? e.message : String(e)}`, 'error')
    }
  }

  const setShareState = async (r: ResumeSummary, nextOn: boolean) => {
    if (!isAuthed) {
      onRequireLogin?.('生成公开分享链接（/r/:id）需要将简历保存在云端，请先登录 Zalize 账号。')
      return
    }
    if (isLocalId(r.id)) {
      toast('这份简历还在本地草稿中，请先点击「上云」再生成公开链接', 'error')
      return
    }
    try {
      const src = await repo.resume(r.id)
      if (nextOn) {
        const md = src.contentMd || ''
        const detected: string[] = []
        if (/(?:\+?86[\s-]?)?1[3-9]\d[\s-]?\d{4}[\s-]?\d{4}/.test(md)) detected.push('手机号')
        if (/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(md)) detected.push('电子邮箱')
        if (/家庭地址|家庭住址|联系地址/.test(md)) detected.push('家庭地址')
        if (/身份证|证件号|\b[1-9]\d{5}(?:19|20)\d{9}[\dXx]\b/.test(md)) detected.push('身份证号')
        if (/!\[[^\]]*\]\([^)]+\)/.test(md) || src.extras?.some(e => e.fieldKey === 'photo' && e.valueMd)) {
          detected.push('照片/图片')
        }
        const warnLines = isEn
          ? [
              `Enabling public sharing will generate a public link (/r/${r.id}) for "${r.title || r.templateId}" and list it in the public gallery.`,
              detected.length ? `Personal info detected in content: ${detected.join(', ')}. Consider masking sensitive details first.` : '',
              'Enable public sharing now?',
            ]
              .filter(Boolean)
              .join('\n')
          : [
              `开启公开分享后，「${r.title || r.templateId}」将生成公开链接（/r/${r.id}）并展示于公开简历广场。`,
              detected.length ? `系统在正文中检测到以下个人信息：${detected.join('、')}。建议先脱敏或打码后再公开。` : '',
              '确认立即开启公开分享？',
            ]
              .filter(Boolean)
              .join('\n')
        const ok = await confirm(warnLines, { title: isEn ? 'Confirm Public Sharing' : '公开分享隐私确认' })
        if (!ok) return
      }
      const map = pickAllowedExtras(src.extras)
      map.share_on = nextOn ? '1' : '0'
      await repo.saveExtras(r.id, map)
      if (nextOn) {
        const link = `${location.origin}/r/${r.id}`
        const copied = await copyTextSafe(link)
        toast(copied ? '已开启公开分享，链接已复制到剪贴板' : `已开启公开分享：${link}`, copied ? 'success' : 'info')
      } else {
        toast('已关闭公开分享，外链将立即失效')
      }
      load()
    } catch (e: unknown) {
      toast(`更新分享状态失败：${e instanceof Error ? e.message : String(e)}`, 'error')
    }
  }

  const copyShareLink = async (r: ResumeSummary) => {
    const link = `${location.origin}/r/${r.id}`
    const ok = await copyTextSafe(link)
    if (ok) toast(`分享链接已复制：${link}`, 'success')
    else toast(`无法自动复制，请手动复制：${link}`, 'error')
  }

  const syncOne = async (r: ResumeSummary) => {
    setSyncingId(r.id)
    setErr('')
    try {
      await syncSingleResumeToCloud(r.id)
      onSynced?.()
      toast('已同步到云端', 'success')
      load()
    } catch (e: unknown) {
      toast(`同步失败：${e instanceof Error ? e.message : String(e)}`, 'error')
    } finally {
      setSyncingId('')
    }
  }

  const buildMenuItems = (r: ResumeSummary, shared: boolean) => [
    { id: 'rename', label: isEn ? 'Rename' : '重命名', icon: 'edit' as const, onSelect: () => void rename(r) },
    { id: 'copy', label: isEn ? 'Duplicate' : '复制副本', icon: 'copy' as const, onSelect: () => void copy(r) },
    ...(shared
      ? [
          {
            id: 'copy-link',
            label: isEn ? 'Copy public link' : '复制公开链接',
            icon: 'link' as const,
            onSelect: () => void copyShareLink(r),
          },
          {
            id: 'unshare',
            label: isEn ? 'Disable sharing' : '关闭公开分享',
            icon: 'share' as const,
            onSelect: () => void setShareState(r, false),
          },
        ]
      : [
          {
            id: 'share',
            label: isEn ? 'Enable public sharing' : '开启公开分享',
            icon: 'share' as const,
            onSelect: () => void setShareState(r, true),
          },
        ]),
    {
      id: 'delete',
      label: isEn ? 'Delete resume' : '删除简历',
      icon: 'trash' as const,
      danger: true,
      dividerBefore: true,
      onSelect: () => void del(r),
    },
  ]

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-6 space-y-5">
      {/* Figma File Browser 顶栏 */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-[var(--border-default)]">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-[20px] sm:text-[22px] font-semibold tracking-tight text-[var(--ink-primary)]">
              {t('resumes.title')}
            </h1>
            <Badge tone="neutral" size="md" className="font-studio-mono">
              {t('resumes.count', { count: filtered.length })}
            </Badge>
            {!isAuthed && <Badge tone="accent">{t('resumes.localBadge')}</Badge>}
          </div>
          {!isAuthed && (
            <p className="text-[12px] text-[var(--ink-secondary)]">
              {t('resumes.localDesc')}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <SearchInput
            value={q}
            onChange={setQ}
            ariaLabel="搜索简历标题或模板"
            placeholder={t('resumes.searchPlaceholder')}
            className="w-full sm:w-56"
          />

          <Tabs
            size="sm"
            ariaLabel={isEn ? 'Filter by resume origin' : '简历来源筛选'}
            value={originFilter}
            onChange={setOriginFilter}
            options={[
              { value: 'all', label: isEn ? `All (${list.length})` : `全部 (${list.length})` },
              { value: 'derived', label: isEn ? `From Master (${derivedCount})` : `母库派生 (${derivedCount})` },
              { value: 'standalone', label: isEn ? `Standalone (${standaloneCount})` : `独立简历 (${standaloneCount})` },
            ]}
          />

          <Tabs
            size="sm"
            ariaLabel="简历列表视图"
            value={viewMode}
            onChange={setViewMode}
            options={[
              { value: 'list', label: t('resumes.viewList'), icon: 'list' },
              { value: 'grid', label: t('resumes.viewGrid'), icon: 'layout-grid' },
            ]}
          />

          <QuickImportButton variant="secondary" size="md" onImported={onEdit} />

          <Button variant="primary" size="md" icon="plus" onClick={() => navigate({ page: 'templates' })}>
            {t('resumes.newBtn')}
          </Button>
        </div>
      </div>

      {/* 醒目的「大简历母库 · 个人大简历」枢纽横幅卡片（零阴影 · 组件紫语义标识 · 四大高频直达动作） */}
      <section
        aria-label={isEn ? 'Master CV Library hub' : '大简历母库入口'}
        className="rounded-[var(--radius-lg)] border border-[var(--comp-fg)]/35 bg-[var(--comp-soft)]/55 px-4 py-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
      >
        <div className="min-w-0 space-y-1.5">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[var(--radius-sm)] bg-[var(--comp-fg)] text-white text-[11px] font-semibold">
              <Icon name="layers" size={12} />
              <span>{isEn ? 'Master CV Library' : '大简历母库'}</span>
            </span>
            {masters.length > 1 && onSelectMaster ? (
              <select
                aria-label={isEn ? 'Switch active master CV' : '切换当前大简历母库'}
                value={activeMaster?.id ?? ''}
                onChange={e => onSelectMaster(e.target.value)}
                className="h-7 rounded-[var(--radius-md)] border border-[var(--border-control)] bg-[var(--surface-card)] px-2 text-[12.5px] font-semibold text-[var(--ink-primary)] cursor-pointer"
              >
                {masters.map(m => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            ) : (
              <span className="text-[13.5px] font-semibold text-[var(--ink-primary)] truncate">
                {activeMaster?.name || (isEn ? 'My Master CV' : '我的大简历')}
              </span>
            )}
            <Badge tone="neutral" className="font-studio-mono">
              {isEn ? `${activeMaster?.itemCount ?? 0} items` : `${activeMaster?.itemCount ?? 0} 条经历`}
            </Badge>
            <Badge tone="neutral" className="font-studio-mono">
              {isEn ? `${activeMaster?.variantCount ?? 0} branches` : `${activeMaster?.variantCount ?? 0} 个分支`}
            </Badge>
            <Badge tone="component" className="font-studio-mono">
              {isEn
                ? `${activeMaster?.derivedResumeCount ?? derivedCount} derived`
                : `派生 ${activeMaster?.derivedResumeCount ?? derivedCount} 份简历`}
            </Badge>
            <Badge tone="neutral">
              {isEn ? 'Default layout: ' : '默认版式：'}
              {!activeMaster?.defaultTemplateId || activeMaster.defaultTemplateId === 'plain'
                ? isEn
                  ? 'Clean Document'
                  : '极简纯文档'
                : (templateMeta(activeMaster.defaultTemplateId)?.name ?? activeMaster.defaultTemplateId)}
            </Badge>
          </div>
          <p className="text-[12px] text-[var(--ink-secondary)] leading-relaxed">
            {isEn
              ? 'Keep all your education, work, research, and project branches in one master CV. Preview or export anytime, track timeline history, or tailor a targeted resume from any JD.'
              : '一处沉淀全部学习、工作、科研与项目经历及多岗位表达分支；随时预览下载完整大简历、回看修改时间线，或结合目标 JD + 模板一键派生定制简历。'}
          </p>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap shrink-0">
          <Button
            variant="primary"
            size="sm"
            icon="layers"
            onClick={() => navigate({ page: 'master', masterId: activeMaster?.id })}
          >
            {isEn ? 'Open Master CV' : '打开大简历母库'}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            icon="eye"
            onClick={() => navigate({ page: 'master', masterTab: 'preview', masterId: activeMaster?.id })}
          >
            {isEn ? 'Preview & Export' : '预览与下载'}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            icon="sparkles"
            onClick={() => navigate({ page: 'master', openCapture: true, masterId: activeMaster?.id })}
          >
            {isEn ? 'Quick Capture' : '口语记一笔'}
          </Button>
          <Button
            variant="accent"
            size="sm"
            icon="wand"
            onClick={() => navigate({ page: 'master', openJd: true, masterId: activeMaster?.id })}
          >
            {isEn ? 'Tailor by JD' : '按 JD 派生简历'}
          </Button>
        </div>
      </section>

      {/* 批量操作栏 */}
      {sel.size > 0 && (
        <div className="px-3.5 py-2 rounded-[var(--radius-lg)] bg-[var(--accent-soft)] flex items-center justify-between gap-2 flex-wrap">
          <span className="text-xs font-medium text-[var(--accent-fg)]">
            {isEn ? `${sel.size} selected` : `已选中 ${sel.size} 份简历`}
          </span>
          <div className="flex items-center gap-1.5 flex-wrap">
            <Button
              variant="secondary"
              size="sm"
              icon="copy"
              onClick={async () => {
                for (const id of sel) {
                  const r = list.find(x => x.id === id)
                  if (r) await copy(r)
                }
                setSel(new Set())
              }}
            >
              {isEn ? 'Duplicate' : '批量复制'}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              icon="share"
              onClick={async () => {
                if (!isAuthed) {
                  onRequireLogin?.(
                    isEn ? 'Sign in to Zalize to batch-enable public sharing.' : '批量开启公开分享需先登录 Zalize 账号。',
                  )
                  return
                }
                let okCount = 0
                let failCount = 0
                for (const id of sel) {
                  if (isLocalId(id)) continue
                  try {
                    const src = await repo.resume(id)
                    const map = pickAllowedExtras(src.extras)
                    map.share_on = '1'
                    await repo.saveExtras(id, map)
                    okCount++
                  } catch {
                    failCount++
                  }
                }
                toast(
                  isEn
                    ? failCount
                      ? `Shared ${okCount}, ${failCount} failed`
                      : `Enabled public sharing for ${okCount} resumes`
                    : failCount
                      ? `已开启 ${okCount} 份公开分享，${failCount} 份失败`
                      : `已开启 ${okCount} 份公开分享`,
                  failCount ? 'error' : 'success',
                )
                setSel(new Set())
                load()
              }}
            >
              {isEn ? 'Share' : '批量分享'}
            </Button>
            <Button
              variant="danger"
              size="sm"
              icon="trash"
              onClick={async () => {
                const ok = await confirm(
                  isEn ? `Delete ${sel.size} selected resumes?` : `确认删除选中的 ${sel.size} 份简历？`,
                  {
                    title: isEn ? 'Batch Delete' : '批量删除',
                    danger: true,
                  },
                )
                if (!ok) return
                let okCount = 0
                for (const id of sel) {
                  try {
                    await repo.deleteResume(id)
                    okCount++
                  } catch {
                    // continue
                  }
                }
                setSel(new Set())
                toast(isEn ? `Deleted ${okCount} resumes` : `已删除 ${okCount} 份简历`, okCount === sel.size ? 'info' : 'error')
                load()
              }}
            >
              {isEn ? `Delete (${sel.size})` : `删除 (${sel.size})`}
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setSel(new Set())}>
              {isEn ? 'Cancel' : '取消'}
            </Button>
          </div>
        </div>
      )}

      {err && <Alert tone="danger">{err}</Alert>}

      {loading ? (
        <div className="space-y-2">
          <Skeleton className="h-12" />
          <Skeleton className="h-12" />
          <Skeleton className="h-12" />
        </div>
      ) : !list.length ? (
        <EmptyState
          icon="file-text"
          title={t('resumes.emptyTitle')}
          description={t('resumes.emptyDesc')}
          action={
            <Button variant="primary" size="md" iconRight="arrow-right" onClick={() => navigate({ page: 'templates' })}>
              {t('resumes.emptyAction')}
            </Button>
          }
        />
      ) : !filtered.length ? (
        <EmptyState
          icon="search"
          title={t('resumes.noMatchTitle')}
          description={t('resumes.noMatchDesc')}
          action={
            <Button variant="secondary" size="sm" onClick={() => setQ('')}>
              {t('resumes.clearSearch')}
            </Button>
          }
        />
      ) : viewMode === 'list' ? (
        /* Figma File Browser 扁平列表视图（零投影、紧凑行、hover 快捷动作） */
        <div className="border border-[var(--border-default)] rounded-[var(--radius-lg)] overflow-hidden bg-[var(--surface-card)]">
          <div className="hidden sm:grid grid-cols-12 px-4 py-2.5 bg-[var(--surface-subtle)] text-[11px] font-medium text-[var(--ink-muted)]">
            <div className="col-span-5">{t('resumes.colName')}</div>
            <div className="col-span-3">{t('resumes.colTemplate')}</div>
            <div className="col-span-2">{t('resumes.colStatus')}</div>
            <div className="col-span-2 text-right">{t('resumes.colAction')}</div>
          </div>

          {filtered.map(r => {
            const local = isLocalId(r.id) || r.storage === 'local'
            const shared = Boolean(r.shared) && !local
            const tpl = templateMeta(r.templateId)
            const tplDisplay = tpl?.name ?? `模板 ${r.templateId}`
            const boundJobs = progressCountByResume.get(r.id) ?? 0
            const sourceMasterName = resolveMasterLabel(r, masters)
            return (
              <div
                key={r.id}
                className="group grid grid-cols-1 sm:grid-cols-12 items-center gap-2 sm:gap-3 px-4 py-3 border-t border-[var(--border-default)] first:border-t-0 hover:bg-[var(--surface-subtle)] transition-colors"
              >
                <div className="sm:col-span-5 flex items-center gap-2.5 min-w-0">
                  <input
                    type="checkbox"
                    aria-label={`选择简历 ${r.title || tplDisplay}`}
                    className="accent-[var(--action-primary-bg)] shrink-0 cursor-pointer"
                    checked={sel.has(r.id)}
                    onChange={() => tog(r.id)}
                  />
                  <button
                    type="button"
                    onClick={() => onEdit(r.id)}
                    className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
                  >
                    <span className="w-7 h-7 rounded-[6px] bg-[var(--accent-soft)] text-[var(--accent-fg)] flex items-center justify-center shrink-0">
                      <Icon name="file-text" size={14} />
                    </span>
                    <span className="font-medium text-[13px] text-[var(--ink-primary)] truncate group-hover:text-[var(--accent-fg)]">
                      {r.title || tplDisplay}
                    </span>
                  </button>
                </div>

                <div className="sm:col-span-3 flex items-center gap-1.5 text-xs text-[var(--ink-secondary)] pl-7 sm:pl-0">
                  <span className="truncate">{tplDisplay}</span>
                  {r.targetPages && (
                    <Badge tone="neutral" className="font-studio-mono">
                      {r.targetPages}P
                    </Badge>
                  )}
                </div>

                <div className="sm:col-span-2 flex items-center gap-1.5 flex-wrap pl-7 sm:pl-0">
                  {local ? (
                    <Badge tone="neutral">{t('resumes.statusLocal')}</Badge>
                  ) : shared ? (
                    <Badge tone="success">{t('resumes.statusShared')}</Badge>
                  ) : (
                    <Badge tone="accent">{t('resumes.statusCloud')}</Badge>
                  )}
                  {sourceMasterName && (
                    <Badge tone="component" title={r.targetJd ? `${isEn ? 'Target JD: ' : '关联 JD：'}${r.targetJd.slice(0, 100)}` : undefined}>
                      {isEn ? `Master·${sourceMasterName}` : `母库·${sourceMasterName}`}
                    </Badge>
                  )}
                  {boundJobs > 0 && <Badge tone="neutral">{isEn ? `${boundJobs} apps` : `${boundJobs} 投递`}</Badge>}
                </div>

                <div className="sm:col-span-2 flex items-center justify-end gap-1.5 pl-7 sm:pl-0">
                  <span className="font-studio-mono text-[11px] text-[var(--ink-muted)] mr-1 hidden xl:inline">
                    {new Date(r.updatedAt || 0).toLocaleDateString()}
                  </span>
                  <Button variant="secondary" size="sm" onClick={() => onEdit(r.id)}>
                    {t('resumes.edit')}
                  </Button>
                  {isAuthed && local && (
                    <Button
                      variant="accent"
                      size="sm"
                      loading={syncingId === r.id}
                      onClick={() => void syncOne(r)}
                    >
                      {t('editor.syncToCloud')}
                    </Button>
                  )}
                  <DropdownMenu
                    align="right"
                    trigger={({ open, toggle }) => (
                      <Button
                        variant="ghost"
                        size="sm"
                        icon="more-horizontal"
                        aria-label={`更多操作：${r.title || tplDisplay}`}
                        aria-expanded={open}
                        aria-haspopup="menu"
                        onClick={toggle}
                      />
                    )}
                    items={buildMenuItems(r, shared)}
                  />
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        /* Figma File Browser 扁平柔和色块缩略图视图（零阴影） */
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-5 gap-y-7">
          {filtered.map(r => {
            const local = isLocalId(r.id) || r.storage === 'local'
            const shared = Boolean(r.shared) && !local
            const tpl = templateMeta(r.templateId)
            const tplDisplay = tpl?.name ?? `模板 ${r.templateId}`
            const sourceMasterName = resolveMasterLabel(r, masters)
            return (
              <div key={r.id} className="group">
                <div className="relative rounded-[10px] p-3.5 pb-2.5 bg-[var(--stage-neutral)] border-[1.5px] border-transparent group-hover:border-[var(--brand-ring)] transition-colors">
                  <button
                    type="button"
                    aria-label={`继续编辑 ${r.title || tplDisplay}`}
                    onClick={() => onEdit(r.id)}
                    className="w-full block cursor-pointer"
                  >
                    <ResumeThumb src={coverImgSrc(r.templateId, tpl?.slug)} alt={tplDisplay} />
                  </button>
                  <label className="absolute top-2 right-2 h-6 w-6 rounded-[var(--radius-sm)] bg-[var(--surface-card)] border border-[var(--border-default)] flex items-center justify-center cursor-pointer">
                    <input
                      type="checkbox"
                      aria-label={`选择简历 ${r.title || tplDisplay}`}
                      className="accent-[var(--action-primary-bg)]"
                      checked={sel.has(r.id)}
                      onChange={() => tog(r.id)}
                    />
                  </label>
                </div>

                <div className="mt-2.5 flex items-start justify-between gap-2">
                  <div className="min-w-0 space-y-1">
                    <div className="text-[13px] font-semibold text-[var(--ink-primary)] truncate">
                      {r.title || tplDisplay}
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {local && <Badge tone="neutral">{t('resumes.statusLocal')}</Badge>}
                      {shared && <Badge tone="success">{t('resumes.statusShared')}</Badge>}
                      {sourceMasterName && <Badge tone="component">{isEn ? `Master·${sourceMasterName}` : `母库·${sourceMasterName}`}</Badge>}
                      {r.targetPages && <Badge tone="accent">{r.targetPages}P</Badge>}
                      <span className="text-[11px] text-[var(--ink-muted)] truncate">
                        {new Date(r.updatedAt || 0).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                  <DropdownMenu
                    align="right"
                    trigger={({ open, toggle }) => (
                      <Button
                        variant="ghost"
                        size="sm"
                        icon="more-horizontal"
                        aria-label={`更多操作：${r.title || tplDisplay}`}
                        aria-expanded={open}
                        aria-haspopup="menu"
                        onClick={toggle}
                      />
                    )}
                    items={buildMenuItems(r, shared)}
                  />
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
