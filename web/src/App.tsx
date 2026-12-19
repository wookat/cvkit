// cvkit 主应用壳：52px 单行桌面 App Shell + 56px 移动端底部 4-Tab 导航 + SPA History 路由 + 静默 SSO
import { Suspense, lazy, useCallback, useEffect, useState } from 'react'
import type { MasterSummary } from '../../shared/types'
import { useFeedback } from './components/Feedback'
import LoginPromptModal from './components/LoginPromptModal'
import { useAuth } from './core/auth'
import { localStore } from './core/localStore'
import { navigate, useAppRoute, type PageKey } from './core/router'
import { syncAllLocalToCloud } from './core/sync'
import { useTheme } from './core/theme'
import { useRepo } from './core/useRepo'
import {
  Alert,
  Badge,
  Button,
  DropdownMenu,
  ErrorBoundary,
  Icon,
  IconButton,
  Skeleton,
  type IconName,
} from './design-system'
const Landing = lazy(() => import('./features/landing/Landing'))
const ResumeList = lazy(() => import('./features/resume/ResumeList'))
const TemplateGallery = lazy(() => import('./features/templates/TemplateGallery'))
const EditorPage = lazy(() => import('./features/resume/EditorPage'))
const MasterManagerPage = lazy(() => import('./features/master/MasterManagerPage'))
const AccountPage = lazy(() => import('./features/account/AccountPage'))
const AdminPage = lazy(() => import('./features/admin/AdminPage'))
const CommunityPage = lazy(() => import('./features/community/CommunityPage'))
const ProgressPage = lazy(() => import('./features/progress/ProgressPage'))
const BuilderChat = lazy(() => import('./features/builder/BuilderChat'))

const PAGE_FALLBACK = (
  <div className="max-w-5xl mx-auto p-6 space-y-4">
    <Skeleton className="h-7 w-48" />
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      <Skeleton className="h-44" />
      <Skeleton className="h-44" />
      <Skeleton className="h-44" />
    </div>
  </div>
)

const CORE_TABS: ReadonlyArray<{ key: PageKey; label: string; mobileLabel: string; icon: IconName }> = [
  { key: 'templates', label: '模板中心', mobileLabel: '模板', icon: 'layout-grid' },
  { key: 'resumes', label: '我的简历', mobileLabel: '简历', icon: 'file-text' },
  { key: 'master', label: '大简历母库', mobileLabel: '母库', icon: 'layers' },
  { key: 'progress', label: '投递进度', mobileLabel: '投递', icon: 'briefcase' },
]

const PAGE_TITLE: Readonly<Record<PageKey, string>> = {
  landing: 'cvkit',
  templates: '模板中心',
  editor: '简历编辑器',
  resumes: '我的简历',
  master: '大简历母库',
  progress: '投递进度',
  community: '社区讨论',
  account: '账号与会员',
  admin: '管理后台',
  builder: 'AI 访谈建库',
}

export default function App() {
  const { status, isAuthed, me, login, logout, refreshMe } = useAuth()
  const repo = useRepo()
  const { toast, confirm } = useFeedback()
  const { dark, toggleDark } = useTheme()

  const [entered, setEntered] = useState(() => localStore.hasSyncableData())
  const route = useAppRoute(entered || isAuthed)
  const [lastEditor, setLastEditor] = useState<{ templateId: string; resumeId?: string } | null>(null)

  const [masters, setMasters] = useState<MasterSummary[]>([])
  const [masterId, setMasterId] = useState('')
  const [err, setErr] = useState('')
  const [syncing, setSyncing] = useState(false)
  const [syncMsg, setSyncMsg] = useState('')
  const [syncTick, setSyncTick] = useState(0)
  const [loginPrompt, setLoginPrompt] = useState<{ open: boolean; reason?: string }>({ open: false })

  useEffect(() => {
    if (isAuthed) setEntered(true)
  }, [isAuthed])

  useEffect(() => {
    if (route.page === 'editor' && (route.resumeId || route.templateId)) {
      setLastEditor({ templateId: route.templateId, resumeId: route.resumeId })
    }
  }, [route.page, route.resumeId, route.templateId])

  const loadMasters = useCallback(
    (preferredId?: string) => {
      repo
        .masters()
        .then(ms => {
          setMasters(ms)
          setMasterId(cur => {
            if (preferredId && ms.some(m => m.id === preferredId)) return preferredId
            if (ms.length && !ms.some(m => m.id === cur)) return ms[0].id
            return cur
          })
        })
        .catch((e: unknown) => setErr(e instanceof Error ? e.message : String(e)))
    },
    [repo],
  )

  useEffect(() => {
    if (status === 'loading') return
    loadMasters()
  }, [status, isAuthed, syncTick, loadMasters])

  // 首访无草稿落地页
  if (route.page === 'landing') {
    return (
      <Suspense fallback={PAGE_FALLBACK}>
        <Landing
          onEnter={() => {
            setEntered(true)
            navigate({ page: 'templates' })
          }}
          onPickTemplate={tplId => {
            setEntered(true)
            navigate({ page: 'editor', templateId: tplId })
          }}
          onLogin={() => login()}
        />
      </Suspense>
    )
  }

  // 全屏沉浸式编辑器工作台
  if (route.page === 'editor' && (route.templateId || route.resumeId)) {
    return (
      <ErrorBoundary fallbackTitle="编辑器渲染遇到意外错误">
        <Suspense fallback={PAGE_FALLBACK}>
          <EditorPage
            templateId={route.templateId}
            exampleId={route.exampleId}
            masterId={masterId}
            resumeId={route.resumeId}
            onDraftCreated={newId => {
              setLastEditor({ templateId: route.templateId, resumeId: newId })
            }}
            onResumeIdChange={nextId => {
              setLastEditor({ templateId: route.templateId, resumeId: nextId })
              navigate({ page: 'editor', resumeId: nextId }, { replace: true })
              setSyncTick(t => t + 1)
            }}
            onBack={() => {
              navigate({ page: route.resumeId ? 'resumes' : 'templates' })
            }}
          />
        </Suspense>
      </ErrorBoundary>
    )
  }

  const hasLocalToSync = isAuthed && localStore.hasSyncableData()
  const localSum = hasLocalToSync ? localStore.summary() : null

  const runSyncAll = async () => {
    setSyncing(true)
    setErr('')
    setSyncMsg('')
    try {
      const res = await syncAllLocalToCloud()
      const parts = [
        res.syncedResumes ? `${res.syncedResumes} 份简历` : '',
        res.syncedMasters ? `${res.syncedMasters} 份母库` : '',
        res.syncedProgress ? `${res.syncedProgress} 条投递` : '',
      ].filter(Boolean)
      const tail = res.quotaReached
        ? `（剩余 ${res.skippedResumes} 份超出免费云端额度，已继续保留在本地草稿中）`
        : ''
      const msg = `同步完成：已上传 ${parts.join('、') || '本地收藏'}${tail}`
      setSyncMsg(msg)
      toast(msg, 'success')
      setSyncTick(t => t + 1)
      await refreshMe()
    } catch (e: unknown) {
      setErr(`同步失败：${(e instanceof Error ? e.message : String(e)).slice(0, 120)}`)
    } finally {
      setSyncing(false)
    }
  }

  const userInitial = (me?.name || me?.email || 'Z').slice(0, 1).toUpperCase()

  return (
    <div className="min-h-screen flex flex-col bg-[var(--surface-canvas)] text-[var(--ink-primary)]">
      {/* 52px 静谧单行 App Shell（桌面 & 移动端均绝不折行） */}
      <header className="sticky top-0 z-[var(--z-header)] h-[52px] border-b border-[var(--border-default)] bg-[var(--surface-card)]/95 backdrop-blur-md">
        <div className="max-w-7xl mx-auto h-full px-3.5 sm:px-6 flex items-center gap-2">
          {/* 品牌字标 */}
          <button
            type="button"
            onClick={() => navigate({ page: 'templates' })}
            className="font-atelier-serif font-bold text-[18px] tracking-tight text-[var(--ink-primary)] mr-1 sm:mr-3 cursor-pointer shrink-0"
          >
            cvkit
          </button>

          {/* 移动端与窄平板当前页名（<1024px 切紧凑顶栏 + 底部导航，避免 768-1023px 顶栏拥挤） */}
          <span className="lg:hidden text-xs font-medium text-[var(--ink-secondary)] truncate">
            {PAGE_TITLE[route.page]}
          </span>

          {/* 桌面端（>=1024px）4 核心 Tab + 发现下拉 + 管理员后台 */}
          <nav aria-label="主导航" className="hidden lg:flex items-center gap-1">
            {CORE_TABS.map(tab => {
              const active = route.page === tab.key
              return (
                <button
                  key={tab.key}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => navigate({ page: tab.key })}
                  className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-[var(--radius-md)] text-[13px] font-medium cursor-pointer transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)] font-semibold'
                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)]'
                  }`}
                >
                  <Icon name={tab.icon} size={14} />
                  <span>{tab.label}</span>
                </button>
              )
            })}

            <DropdownMenu
              align="left"
              trigger={({ open, toggle }) => (
                <button
                  type="button"
                  aria-expanded={open}
                  aria-haspopup="menu"
                  onClick={toggle}
                  className={`inline-flex items-center gap-1 h-8 px-2.5 rounded-[var(--radius-md)] text-[13px] font-medium cursor-pointer transition-colors whitespace-nowrap ${
                    route.page === 'community'
                      ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)] font-semibold'
                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)]'
                  }`}
                >
                  <span>发现</span>
                  <Icon name="chevron-down" size={13} />
                </button>
              )}
              items={[
                {
                  id: 'community',
                  label: '社区讨论与面经',
                  icon: 'book-open',
                  onSelect: () => navigate({ page: 'community' }),
                },
                {
                  id: 'gallery',
                  label: '公开简历广场',
                  icon: 'external-link',
                  href: '/gallery',
                  external: true,
                },
              ]}
            />

            {me?.canReadAdmin && (
              <button
                type="button"
                aria-current={route.page === 'admin' ? 'page' : undefined}
                onClick={() => navigate({ page: 'admin' })}
                className={`inline-flex items-center gap-1 h-8 px-2.5 rounded-[var(--radius-md)] text-[13px] font-medium cursor-pointer transition-colors whitespace-nowrap ${
                  route.page === 'admin'
                    ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)] font-semibold'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)]'
                }`}
              >
                <Icon name="shield" size={14} />
                <span>后台</span>
              </button>
            )}
          </nav>

          <div className="flex-1" />

          {/* 右侧紧凑操作区：继续编辑（按需） + 明暗切换 + 单一账号胶囊 */}
          <div className="flex items-center gap-1.5 shrink-0">
            {lastEditor && (
              <Button
                variant="accent"
                size="sm"
                icon="edit"
                className="hidden sm:inline-flex"
                onClick={() =>
                  navigate({
                    page: 'editor',
                    resumeId: lastEditor.resumeId,
                    templateId: lastEditor.templateId,
                  })
                }
              >
                继续编辑
              </Button>
            )}

            <IconButton
              icon={dark ? 'sun' : 'moon'}
              label={dark ? '切换至浅色暖纸模式' : '切换至深色曜石模式'}
              size="sm"
              onClick={toggleDark}
            />

            {isAuthed && me ? (
              <DropdownMenu
                align="right"
                trigger={({ open, toggle }) => (
                  <button
                    type="button"
                    aria-expanded={open}
                    aria-haspopup="menu"
                    aria-label="账号菜单"
                    onClick={toggle}
                    className="inline-flex items-center gap-2 h-8 pl-1.5 pr-2.5 rounded-full border border-[var(--border-default)] bg-[var(--surface-subtle)] hover:border-[var(--border-strong)] cursor-pointer transition-colors"
                  >
                    <span className="w-5 h-5 rounded-full bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)] text-[11px] font-semibold flex items-center justify-center">
                      {userInitial}
                    </span>
                    <span className="hidden sm:inline text-xs font-medium text-[var(--ink-primary)] max-w-[110px] truncate">
                      {me.name || me.email}
                    </span>
                    <Badge tone={me.tier === 'free' ? 'neutral' : 'accent'}>{me.tier.toUpperCase()}</Badge>
                  </button>
                )}
                items={[
                  {
                    id: 'account',
                    label: '账号与会员',
                    icon: 'user',
                    onSelect: () => navigate({ page: 'account' }),
                  },
                  {
                    id: 'community-m',
                    label: '社区与面经',
                    icon: 'book-open',
                    onSelect: () => navigate({ page: 'community' }),
                  },
                  ...(me.canReadAdmin
                    ? [
                        {
                          id: 'admin-m',
                          label: '管理后台',
                          icon: 'shield' as const,
                          onSelect: () => navigate({ page: 'admin' }),
                        },
                      ]
                    : []),
                  {
                    id: 'logout',
                    label: '退出登录',
                    icon: 'log-out',
                    danger: true,
                    dividerBefore: true,
                    onSelect: () => logout(),
                  },
                ]}
              />
            ) : (
              <div className="flex items-center gap-1.5">
                <IconButton
                  icon="user"
                  label="账号方案与本地备份"
                  size="sm"
                  onClick={() => navigate({ page: 'account' })}
                />
                <Button variant="primary" size="sm" onClick={() => login()}>
                  <span className="hidden sm:inline">本地模式 · 登录</span>
                  <span className="sm:hidden">登录</span>
                </Button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* 状态与同步横幅（Warm Paper 语义 Alert，零暗色白块） */}
      {(hasLocalToSync || syncMsg || err) && (
        <div className="max-w-7xl w-full mx-auto px-3.5 sm:px-6 pt-3 space-y-2">
          {hasLocalToSync && localSum && (
            <Alert
              tone="info"
              action={
                <div className="flex items-center gap-2">
                  <Button variant="primary" size="sm" loading={syncing} onClick={() => void runSyncAll()}>
                    一键同步云端
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={async () => {
                      const ok = await confirm('确认丢弃全部未同步的本地草稿？丢弃后无法找回。', {
                        title: '丢弃本地草稿',
                        danger: true,
                      })
                      if (!ok) return
                      localStore.clearAll()
                      setSyncTick(t => t + 1)
                      toast('已清空未同步的本地草稿')
                    }}
                  >
                    丢弃
                  </Button>
                </div>
              }
            >
              检测到本地草稿：
              {[
                localSum.resumes ? `${localSum.resumes} 份简历` : '',
                localSum.items ? `${localSum.items} 条母库经历` : '',
                localSum.favorites ? `${localSum.favorites} 个模板收藏` : '',
                localSum.progress ? `${localSum.progress} 条投递记录` : '',
                localSum.extraMasters ? `${localSum.extraMasters} 个新建母库` : '',
              ]
                .filter(Boolean)
                .join('、') || '未同步内容'}
            </Alert>
          )}
          {syncMsg && (
            <Alert
              tone="success"
              action={
                <IconButton icon="x" label="关闭提示" size="sm" onClick={() => setSyncMsg('')} />
              }
            >
              {syncMsg}
            </Alert>
          )}
          {err && (
            <Alert
              tone="danger"
              action={<IconButton icon="x" label="关闭错误" size="sm" onClick={() => setErr('')} />}
            >
              {err}
            </Alert>
          )}
        </div>
      )}

      {/* 主内容区（<1024px 底部预留 64px 避免被底部导航遮挡） */}
      <main aria-label="主要内容" className="flex-1 pb-20 lg:pb-8">
        <ErrorBoundary>
          <Suspense fallback={PAGE_FALLBACK}>
            {route.page === 'templates' ? (
              <TemplateGallery onPick={id => navigate({ page: 'editor', templateId: id })} />
            ) : route.page === 'resumes' ? (
              <ResumeList
                key={syncTick}
                onEdit={id => navigate({ page: 'editor', resumeId: id })}
                onRequireLogin={reason => setLoginPrompt({ open: true, reason })}
                onSynced={() => {
                  setSyncTick(t => t + 1)
                  void refreshMe()
                }}
              />
            ) : route.page === 'master' ? (
              <MasterManagerPage
                masterId={masterId}
                masters={masters}
                onSelectMaster={setMasterId}
                onMastersChanged={pref => loadMasters(pref)}
                onRequireLogin={reason => setLoginPrompt({ open: true, reason })}
                onGoTemplates={() => navigate({ page: 'templates' })}
              />
            ) : route.page === 'account' ? (
              <AccountPage onLocalChanged={() => setSyncTick(t => t + 1)} />
            ) : route.page === 'admin' ? (
              <AdminPage />
            ) : route.page === 'community' ? (
              <CommunityPage onRequireLogin={reason => setLoginPrompt({ open: true, reason })} />
            ) : route.page === 'progress' ? (
              <ProgressPage
                key={syncTick}
                onOpenResume={id => navigate({ page: 'editor', resumeId: id })}
              />
            ) : (
              <BuilderChat
                masterId={masterId}
                onDone={() => {
                  setSyncTick(t => t + 1)
                  navigate({ page: 'master' })
                }}
                onRequireLogin={reason => setLoginPrompt({ open: true, reason })}
              />
            )}
          </Suspense>
        </ErrorBoundary>
      </main>

      {/* 移动端/平板（<1024px）固定 56px 底部 4-Tab 导航栏（每项触控区 >= 48x48px，尊重安全区） */}
      <nav
        aria-label="移动端主导航"
        className="lg:hidden fixed bottom-0 inset-x-0 z-[var(--z-header)] border-t border-[var(--border-default)] bg-[var(--surface-card)]/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-4 h-14">
          {CORE_TABS.map(tab => {
            const active = route.page === tab.key
            return (
              <button
                key={tab.key}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => navigate({ page: tab.key })}
                className={`flex flex-col items-center justify-center gap-0.5 min-h-[48px] text-[11px] font-medium cursor-pointer transition-colors ${
                  active ? 'text-[var(--accent-fg)] font-semibold' : 'text-[var(--ink-secondary)]'
                }`}
              >
                <Icon name={tab.icon} size={18} />
                <span>{tab.mobileLabel}</span>
              </button>
            )
          })}
        </div>
      </nav>

      <LoginPromptModal
        open={loginPrompt.open}
        reason={loginPrompt.reason}
        onClose={() => setLoginPrompt({ open: false })}
      />
    </div>
  )
}
