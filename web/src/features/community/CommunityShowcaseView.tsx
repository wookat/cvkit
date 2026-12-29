// 作品广场：聚合用户公开分享的真实简历案例 (/api/gallery) 与社区审核上架的原创模板皮肤 (/api/community-templates)
import { useEffect, useState } from 'react'
import { DEFAULT_TEMPLATE_ID } from '../../../../shared/templateCatalogMeta'
import type { CommunityTemplateItem, GalleryResumeSummary } from '../../../../shared/types'
import { api } from '../../core/api/client'
import { useI18n } from '../../core/i18n'
import { navigate } from '../../core/router'
import { Badge, Button, EmptyState, Icon, MediaFrame, SectionHeader, Skeleton } from '../../design-system'
import { CATALOG_MAP, coverImgSrc } from '../resume/composer'
import { formatShortDate } from './communityShared'

const STAGE_POOL = ['blue', 'purple', 'green', 'neutral', 'coral', 'amber'] as const

export default function CommunityShowcaseView() {
  const { locale } = useI18n()
  const isEn = locale !== 'zh' && locale !== 'zh-TW'
  const [resumes, setResumes] = useState<GalleryResumeSummary[] | null>(null)
  const [skins, setSkins] = useState<CommunityTemplateItem[] | null>(null)

  useEffect(() => {
    api.gallery().then(setResumes).catch(() => setResumes([]))
    api.communityTemplates().then(setSkins).catch(() => setSkins([]))
  }, [])

  return (
    <div className="space-y-8">
      {/* Section 1: Public Shared Resumes */}
      <section className="space-y-4">
        <SectionHeader
          title={isEn ? 'Public Resume Gallery' : '用户公开简历案例'}
          description={
            isEn
              ? 'Real resumes shared publicly by NoteCV users. Inspect full typography or clone the exact template skin.'
              : '由轻记简历用户主动开启公开分享的真实简历案例，点开可查看完整渲染效果并一键套用同款皮肤。'
          }
          badge={resumes ? resumes.length : undefined}
          actions={
            <a
              href="/gallery"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 h-8 px-3.5 rounded-full bg-[var(--accent-soft)] text-[12px] font-medium text-[var(--accent-fg)] hover:bg-[var(--accent-soft-hover)] transition-colors"
            >
              <span>{isEn ? 'Open Standalone Gallery' : '打开独立广场页'}</span>
              <Icon name="external-link" size={12} />
            </a>
          }
        />

        {resumes === null ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            <Skeleton className="h-64" />
            <Skeleton className="h-64" />
            <Skeleton className="h-64" />
            <Skeleton className="h-64" />
          </div>
        ) : resumes.length === 0 ? (
          <EmptyState
            icon="layout-grid"
            title={isEn ? 'No public resumes yet' : '暂无公开分享的简历案例'}
            description={
              isEn
                ? 'Enable Public Share on any resume in the Studio editor to showcase it here.'
                : '在简历编辑器右上角开启「公开分享」（注意脱敏手机号）即可展示到广场。'
            }
            action={
              <Button variant="primary" size="sm" onClick={() => navigate({ page: 'templates' })}>
                {isEn ? 'Pick a Template' : '挑选模板开始制作'}
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {resumes.map((r, idx) => {
              const safeTpl = CATALOG_MAP[r.templateId] ? r.templateId : DEFAULT_TEMPLATE_ID
              const tplEntry = CATALOG_MAP[safeTpl]
              return (
                <div key={r.id} className="group space-y-2">
                  <a href={`/r/${encodeURIComponent(r.id)}`} target="_blank" rel="noreferrer" className="block">
                    <MediaFrame ratio="a4" interactive stage={STAGE_POOL[idx % STAGE_POOL.length]}>
                      <img
                        src={coverImgSrc(safeTpl, tplEntry?.slug)}
                        alt={r.title || '公开简历'}
                        loading="lazy"
                        className="w-full h-full object-contain object-top"
                      />
                    </MediaFrame>
                  </a>
                  <div className="space-y-1 px-0.5">
                    <a
                      href={`/r/${encodeURIComponent(r.id)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="block text-[13px] font-semibold text-[var(--ink-primary)] group-hover:text-[var(--accent-fg)] truncate"
                    >
                      {r.title || (isEn ? 'Untitled Resume' : '未命名简历')}
                    </a>
                    <div className="flex items-center justify-between gap-1 text-[11px] text-[var(--ink-muted)]">
                      <span className="truncate">{tplEntry?.name || safeTpl}</span>
                      <span className="font-studio-mono shrink-0">{formatShortDate(r.updatedAt)}</span>
                    </div>
                    <Button
                      variant="accent"
                      size="xs"
                      className="w-full"
                      onClick={() => navigate({ page: 'editor', templateId: safeTpl })}
                    >
                      {isEn ? 'Use Same Template' : '套用同款皮肤'}
                    </Button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>

      {/* Section 2: Community Creator Templates */}
      <section className="space-y-4">
        <SectionHeader
          title={isEn ? 'Community Creator Skins' : '社区原创模板皮肤'}
          description={
            isEn
              ? 'Custom CSS skins designed and published by the NoteCV community — open directly in the editor.'
              : '创作者基于官方基底定制 CSS 投稿并审核上架的原创皮肤，点选直接进入编辑器编辑。'
          }
          badge={skins ? skins.length : undefined}
          actions={
            <Button variant="secondary" size="sm" onClick={() => navigate({ page: 'templates' })}>
              {isEn ? `Browse All ${Object.keys(CATALOG_MAP).length} Official Templates` : '前往模板中心投稿或浏览'}
            </Button>
          }
        />

        {skins === null ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            <Skeleton className="h-64" />
            <Skeleton className="h-64" />
          </div>
        ) : skins.length === 0 ? (
          <EmptyState
            icon="palette"
            title={isEn ? 'No approved community skins yet' : '暂无已上架的社区原创皮肤'}
            description={
              isEn
                ? 'Customize CSS in the Studio editor and submit your original design to the gallery.'
                : '在编辑器定制你的专属 CSS 皮肤并投稿，审核通过后将展示在这里与模板中心。'
            }
          />
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {skins.map((skin, idx) => {
              const baseEntry = CATALOG_MAP[skin.baseTemplateId]
              return (
                <button
                  key={skin.id}
                  type="button"
                  onClick={() => navigate({ page: 'editor', communityTemplateId: skin.id })}
                  className="group text-left space-y-2 cursor-pointer"
                >
                  <div className="relative">
                    <MediaFrame ratio="a4" interactive stage={STAGE_POOL[(idx + 2) % STAGE_POOL.length]}>
                      <img
                        src={coverImgSrc(skin.baseTemplateId, baseEntry?.slug)}
                        alt={skin.name}
                        loading="lazy"
                        className="w-full h-full object-contain object-top"
                      />
                    </MediaFrame>
                    <div className="absolute top-2 left-2">
                      <Badge tone="component">{isEn ? 'Creator' : '原创'}</Badge>
                    </div>
                  </div>
                  <div className="space-y-0.5 px-0.5">
                    <div className="text-[13px] font-semibold text-[var(--ink-primary)] group-hover:text-[var(--accent-fg)] truncate">
                      {skin.name}
                    </div>
                    <div className="flex items-center justify-between gap-1 text-[11px] text-[var(--ink-muted)]">
                      <span className="truncate">{skin.authorName || (isEn ? 'NoteCV Creator' : '轻记简历创作者')}</span>
                      <span className="font-studio-mono shrink-0">{skin.usesCount} {isEn ? 'uses' : '次'}</span>
                    </div>
                  </div>
                </button>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
