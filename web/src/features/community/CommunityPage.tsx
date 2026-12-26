// cvkit 简历实战社区与经验宝典主壳（4 频道深链：简历经验 / 实战广场 / 面经反哺 / 作品广场，100% Design System v2）
import { useEffect, useState } from 'react'
import { EXPERIENCE_GUIDES } from '../../../../shared/experienceGuides'
import { useAuth } from '../../core/auth'
import { useI18n } from '../../core/i18n'
import { navigate, type CommunityTab } from '../../core/router'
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
  const isEn = locale === 'en'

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
      onRequireLogin?.(isEn ? 'Sign in to publish a community post.' : '在实战广场发帖需先登录 Zalize 账号。')
      return
    }
    if (tab !== 'posts') switchTab('posts')
    setPostComposerOpen(true)
  }

  const openMjComposer = () => {
    if (!isAuthed) {
      onRequireLogin?.(isEn ? 'Sign in to share an interview debrief.' : '投递面经需先登录 Zalize 账号。')
      return
    }
    if (tab !== 'mianjing') switchTab('mianjing')
    setMjComposerOpen(true)
  }

  return (
    <PageShell tier="workspace" className="space-y-5">
      <PageHeader
        title={isEn ? 'Resume Community & Experience Hub' : '社区与简历经验宝典'}
        subtitle={
          isEn
            ? '6 tracks × 13 interactive playbooks, resume critiques, interview debriefs linked to Master Library, and public showcase.'
            : '6 大赛道 × 13 篇可交互简历经验宝典、挂简历求诊互评、面经反哺母库与公开作品广场。'
        }
        badge={
          <Badge tone="accent">
            {isEn ? `${EXPERIENCE_GUIDES.length} Playbooks` : `${EXPERIENCE_GUIDES.length} 篇原生宝典`}
          </Badge>
        }
        actions={
          <div className="flex items-center gap-2 flex-wrap">
            <Button variant="secondary" size="sm" icon="plus" onClick={openMjComposer}>
              {isEn ? 'Share Interview' : '投递面经'}
            </Button>
            <Button variant="primary" size="sm" icon="edit" onClick={openPostComposer}>
              {isEn ? 'New Post' : '发帖求诊'}
            </Button>
          </div>
        }
      />

      <div className="flex items-center justify-between gap-3 flex-wrap">
        <Tabs<CommunityTab>
          ariaLabel={isEn ? 'Community channels' : '社区频道'}
          value={tab}
          onChange={switchTab}
          options={[
            { value: 'guides', label: isEn ? 'Experience Guides' : '简历经验', icon: 'playbook' },
            { value: 'posts', label: isEn ? 'Community Posts' : '实战广场', icon: 'comment' },
            { value: 'mianjing', label: isEn ? 'Interview Notes' : '面经反哺', icon: 'table' },
            { value: 'showcase', label: isEn ? 'Showcase' : '作品广场', icon: 'layout-grid' },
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
