// cvkit 简历实战社区与经验宝典主壳（4 频道深链：简历经验 / 实战广场 / 面经反哺 / 作品广场，100% Design System v2）
import { useEffect, useState } from 'react'
import { EXPERIENCE_GUIDES } from '../../../../shared/experienceGuides'
import { useAuth } from '../../core/auth'
import { useI18n } from '../../core/i18n'
import { navigate, type CommunityTab } from '../../core/router'
import { fmtCount, WORKSPACE_COPY } from '../../core/workspaceCopy'
import { Badge, Button, PageHeader, PageShell, Tabs } from '../../design-system'
import CommunityPostsView from './CommunityPostsView'
import CommunityShowcaseView from './CommunityShowcaseView'
import ExperienceGuidesView from './ExperienceGuidesView'
import MianjingView from './MianjingView'

export interface CommunityPageProps {
  initialTab?: CommunityTab
  initialId?: string
  onRequireLogin?: (reason: string) => void
}

export default function CommunityPage({ initialTab = 'guides', initialId, onRequireLogin }: CommunityPageProps) {
  const { isAuthed } = useAuth()
  const { locale } = useI18n()
  const cc = (WORKSPACE_COPY[locale] ?? WORKSPACE_COPY.en).community
  const isEn = locale !== 'zh' && locale !== 'zh-TW'

  const [tab, setTab] = useState<CommunityTab>(initialTab)
  const [activeId, setActiveId] = useState<string | undefined>(initialId)
  const [postComposerOpen, setPostComposerOpen] = useState(false)
  const [mjComposerOpen, setMjComposerOpen] = useState(false)

  useEffect(() => {
    setTab(initialTab)
    setActiveId(initialId)
  }, [initialTab, initialId])

  const switchTab = (next: CommunityTab) => {
    setTab(next)
    setActiveId(undefined)
    navigate({ page: 'community', communityTab: next })
  }

  const selectItem = (nextTab: CommunityTab, id?: string) => {
    setTab(nextTab)
    setActiveId(id)
    navigate({ page: 'community', communityTab: nextTab, communityId: id })
  }

  const openPostComposer = () => {
    if (!isAuthed) {
      onRequireLogin?.(isEn ? 'Sign in to publish a community post.' : '在实战广场发帖需先登录账号。')
      return
    }
    if (tab !== 'posts') switchTab('posts')
    setPostComposerOpen(true)
  }

  const openMjComposer = () => {
    if (!isAuthed) {
      onRequireLogin?.(isEn ? 'Sign in to share an interview debrief.' : '投递面经需先登录账号。')
      return
    }
    if (tab !== 'mianjing') switchTab('mianjing')
    setMjComposerOpen(true)
  }

  return (
    <PageShell tier="workspace" className="space-y-5">
      <PageHeader
        title={cc.title}
        subtitle={cc.subtitle}
        badge={
          <Badge tone="accent">{fmtCount(cc.playbooksBadge, { n: EXPERIENCE_GUIDES.length })}</Badge>
        }
        actions={
          <div className="flex items-center gap-2 flex-wrap">
            <Button variant="accent" size="sm" icon="plus" onClick={openMjComposer}>
              {cc.shareInterview}
            </Button>
            <Button variant="primary" size="sm" icon="edit" onClick={openPostComposer}>
              {cc.newPost}
            </Button>
          </div>
        }
      />

      <div className="max-w-full overflow-x-auto no-scrollbar">
        <Tabs<CommunityTab>
          variant="underline"
          ariaLabel={cc.title}
          value={tab}
          onChange={switchTab}
          options={[
            { value: 'guides', label: cc.tabGuides, icon: 'playbook' },
            { value: 'posts', label: cc.tabPosts, icon: 'comment' },
            { value: 'mianjing', label: cc.tabMianjing, icon: 'table' },
            { value: 'showcase', label: cc.tabShowcase, icon: 'layout-grid' },
          ]}
        />
      </div>

      {tab === 'guides' && (
        <ExperienceGuidesView
          selectedSlug={activeId}
          onSelectSlug={slug => selectItem('guides', slug)}
          onRequireLogin={onRequireLogin}
        />
      )}

      {tab === 'posts' && (
        <CommunityPostsView
          selectedId={activeId}
          onSelectId={id => selectItem('posts', id)}
          composerOpen={postComposerOpen}
          onOpenComposer={openPostComposer}
          onCloseComposer={() => setPostComposerOpen(false)}
          onRequireLogin={onRequireLogin}
        />
      )}

      {tab === 'mianjing' && (
        <MianjingView
          selectedId={activeId}
          onSelectId={id => selectItem('mianjing', id)}
          composerOpen={mjComposerOpen}
          onOpenComposer={openMjComposer}
          onCloseComposer={() => setMjComposerOpen(false)}
          onRequireLogin={onRequireLogin}
        />
      )}

      {tab === 'showcase' && <CommunityShowcaseView />}
    </PageShell>
  )
}
