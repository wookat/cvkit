// cvkit 主应用壳：48px Figma Studio UI3 扁平顶栏 + 懒加载 ⌘K 命令面板 + 56px 移动端底部 4-Tab 导航 + SPA History 路由 + 静默 SSO
import { Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { brandDisplayName } from '../../shared/brand'
import type { MasterSummary } from '../../shared/types'
import { useFeedback } from './components/Feedback'
import LanguageSwitcher from './components/LanguageSwitcher'
import LoginPromptModal from './components/LoginPromptModal'
import { useAuth } from './core/auth'
import { useI18n, type I18nKey } from './core/i18n'
import { lazyWithRetry } from './core/lazyWithRetry'
import { localStore } from './core/localStore'
import { navigate, useAppRoute, type PageKey } from './core/router'
import { syncAllLocalToCloud } from './core/sync'
import { useTheme } from './core/theme'
import { useRepo } from './core/useRepo'
import {
  Alert,
  Badge,
  BrandMark,
  Button,
  DropdownMenu,
  ErrorBoundary,
  Icon,
  IconButton,
  Skeleton,
  type IconName,
} from './design-system'

const CommandPalette = lazyWithRetry(() => import('./components/CommandPalette'))
const Landing = lazyWithRetry(() => import('./features/landing/Landing'))
const AuthPage = lazyWithRetry(() => import('./features/auth/AuthPage'))
const ResumeList = lazyWithRetry(() => import('./features/resume/ResumeList'))
const TemplateGallery = lazyWithRetry(() => import('./features/templates/TemplateGallery'))
const EditorPage = lazyWithRetry(() => import('./features/resume/EditorPage'))
const LiveWatchPage = lazyWithRetry(() => import('./features/resume/LiveWatchPage'))
const MasterManagerPage = lazyWithRetry(() => import('./features/master/MasterManagerPage'))
const AccountPage = lazyWithRetry(() => import('./features/account/AccountPage'))
const AdminPage = lazyWithRetry(() => import('./features/admin/AdminPage'))
const CommunityPage = lazyWithRetry(() => import('./features/community/CommunityPage'))
const ProgressPage = lazyWithRetry(() => import('./features/progress/ProgressPage'))
const BuilderChat = lazyWithRetry(() => import('./features/builder/BuilderChat'))
const DocsPage = lazyWithRetry(() => import('./features/docs/DocsPage'))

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

const CORE_TABS: ReadonlyArray<{ key: PageKey; labelKey: I18nKey; mobileKey: I18nKey; icon: IconName }> = [
  { key: 'templates', labelKey: 'nav.templates', mobileKey: 'nav.templatesShort', icon: 'layout-grid' },
  { key: 'resumes', labelKey: 'nav.resumes', mobileKey: 'nav.resumesShort', icon: 'file-text' },
  { key: 'master', labelKey: 'nav.master', mobileKey: 'nav.masterShort', icon: 'layers' },
  { key: 'progress', labelKey: 'nav.progress', mobileKey: 'nav.progressShort', icon: 'briefcase' },
]

const PAGE_TITLE_KEY: Readonly<Record<PageKey, I18nKey | null>> = {
  landing: null,
  login: 'nav.login',
  templates: 'nav.templates',
  editor: 'nav.editor',
  live: 'nav.live',
  resumes: 'nav.resumes',
  master: 'nav.master',
  progress: 'nav.progress',
  community: 'nav.community',
  account: 'nav.account',
  admin: 'nav.adminFull',
  builder: 'nav.builder',
  docs: 'nav.docs',
}

export default function App() {
  const { status, isAuthed, me, login, logout, refreshMe } = useAuth()
  const repo = useRepo()
  const { toast, confirm } = useFeedback()
  const { dark, toggleDark } = useTheme()
  const { locale, t } = useI18n()

  const route = useAppRoute()
  const hasDrafts = localStore.hasSyncableData()
  const [lastEditor, setLastEditor] = useState<{ templateId: string; resumeId?: string } | null>(null)
  const [cmdOpen, setCmdOpen] = useState(false)
  const [cmdMounted, setCmdMounted] = useState(false)
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false)

  const [masters, setMasters] = useState<MasterSummary[]>([])
  const [masterId, setMasterId] = useState('')
  const [err, setErr] = useState('')
  const [syncing, setSyncing] = useState(false)
  const [syncMsg, setSyncMsg] = useState('')
  const [syncTick, setSyncTick] = useState(0)
  const [loginPrompt, setLoginPrompt] = useState<{ open: boolean; reason?: string }>({ open: false })
  const autoSyncBusyRef = useRef(false)
  const autoSyncDoneUserRef = useRef<string | null>(null)

  useEffect(() => {
    if (route.page === 'editor' && (route.resumeId || route.templateId)) {
      setLastEditor({ templateId: route.templateId, resumeId: route.resumeId })
    }
  }, [route.page, route.resumeId, route.templateId])

  useEffect(() => {
    if (route.page === 'master' && route.masterId && masters.some(m => m.id === route.masterId)) {
      setMasterId(route.masterId)
    }
  }, [route.page, route.masterId, masters])

  useEffect(() => {
    if (cmdOpen) setCmdMounted(true)
  }, [cmdOpen])

  // 全局 ⌘K / Ctrl+K 打开命令面板（兼容 IME、不抢占 macOS 输入框/编辑器内 Ctrl+K）
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.isComposing || e.altKey || e.shiftKey) return
      if (e.key.toLowerCase() !== 'k') return
      const isMac =
        typeof navigator !== 'undefined' && /mac|iphone|ipad/i.test(navigator.platform || navigator.userAgent)
      const active = document.activeElement as HTMLElement | null
      const inEditable = Boolean(
        active &&
          (active.tagName === 'INPUT' ||
            active.tagName === 'TEXTAREA' ||
            active.isContentEditable ||
            active.closest('.cm-editor')),
      )
      if (isMac && e.ctrlKey && !e.metaKey && inEditable) return
      if (e.metaKey || e.ctrlKey) {
        e.preventDefault()
        setCmdOpen(v => !v)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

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

  // 登录后自动将浏览器中的未同步简历、母库、收藏与投递记录全量同步到云端，不再滞留本地
  useEffect(() => {
    if (status === 'loading') return
    if (!isAuthed) {
      autoSyncDoneUserRef.current = null
      return
    }
    const uidKey = me?.userId || 'authed'
    if (!localStore.hasSyncableData()) {
      return
    }
    if (autoSyncBusyRef.current || autoSyncDoneUserRef.current === uidKey) return
    autoSyncBusyRef.current = true
    setSyncing(true)
    syncAllLocalToCloud()
      .then(async res => {
        autoSyncDoneUserRef.current = uidKey
        const parts = [
          res.syncedResumes ? `${res.syncedResumes} 份简历` : '',
          res.syncedMasters ? `${res.syncedMasters} 份母库` : '',
          res.syncedProgress ? `${res.syncedProgress} 条投递` : '',
        ].filter(Boolean)
        setSyncTick(t => t + 1)
        await refreshMe()
        if (parts.length > 0) {
          toast(`已自动将 ${parts.join('、')} 同步到云端`, 'success')
        }
      })
      .catch((e: unknown) => {
        autoSyncDoneUserRef.current = uidKey
        setErr(`自动云端同步遇到网络异常：${(e instanceof Error ? e.message : String(e)).slice(0, 120)}`)
      })
      .finally(() => {
        autoSyncBusyRef.current = false
        setSyncing(false)
      })
  }, [status, isAuthed, me?.userId, refreshMe, toast])

  const paletteNode = cmdMounted ? (
    <Suspense fallback={null}>
      <CommandPalette
        open={cmdOpen}
        dark={dark}
        onClose={() => setCmdOpen(false)}
        onNavigate={page => {
          navigate({ page })
        }}
        onPickTemplate={tplId => {
          navigate({ page: 'editor', templateId: tplId })
        }}
        loadResumes={() => repo.resumes()}
        onOpenResume={resumeId => {
          navigate({ page: 'editor', resumeId })
        }}
        onStartWithAi={() => {
          if (route.page === 'editor') {
            window.dispatchEvent(new CustomEvent('cvkit:open-agent'))
          } else {
            navigate({ page: 'editor', templateId: 'fg_26_cn_tech_senior', openAi: true })
          }
        }}
        onToggleDark={toggleDark}
      />
    </Suspense>
  ) : null

  // 全白标独立登录 / 注册页（/login, /register，全程停留在 notecv.com）
  if (route.page === 'login') {
    return (
      <ErrorBoundary fallbackTitle="登录页加载遇到意外错误">
        <Suspense fallback={PAGE_FALLBACK}>
          <AuthPage
            initialMode={route.authMode ?? 'login'}
            returnTo={route.returnTo}
            initialError={route.authError}
          />
        </Suspense>
      </ErrorBoundary>
    )
  }

  // 正式产品官网落地页（/ 永远可访问；已登录与有草稿用户展示直达工作台入口）
  if (route.page === 'landing') {
    return (
      <>
        <Suspense fallback={PAGE_FALLBACK}>
          <Landing
            isAuthed={isAuthed}
            authLoading={status === 'loading'}
            userName={me?.name || me?.email || ''}
            hasDrafts={hasDrafts}
            onEnter={() => navigate({ page: 'templates' })}
            onGoMaster={() => navigate({ page: 'master' })}
            onGoResumes={() => navigate({ page: 'resumes' })}
            onGoCommunity={() => navigate({ page: 'community' })}
            onGoAccount={() => navigate({ page: 'account' })}
            onGoAccountAgent={() => navigate({ page: 'account' }, { hash: 'agent' })}
            onGoDocs={() => navigate({ page: 'docs' })}
            onPickTemplate={tplId => navigate({ page: 'editor', templateId: tplId })}
            onOpenResume={id => navigate({ page: 'editor', resumeId: id })}
            onStartWithAi={() => navigate({ page: 'editor', templateId: 'fg_26_cn_tech_senior', openAi: true })}
            onLogin={() => login()}
          />
        </Suspense>
        {paletteNode}
      </>
    )
  }

  // 零登录实时观摩页面（/live/:id?t=<watchToken>）
  if (route.page === 'live' && route.resumeId) {
    return (
      <ErrorBoundary fallbackTitle="实时观摩视图渲染失败">
        <Suspense fallback={PAGE_FALLBACK}>
          <LiveWatchPage resumeId={route.resumeId} watchToken={route.watchToken} />
        </Suspense>
      </ErrorBoundary>
    )
  }

  // 全屏沉浸式 Figma UI3 编辑器工作台（支持官方模板 / 已有简历 / 社区原创皮肤）
  if (route.page === 'editor' && (route.templateId || route.resumeId || route.communityTemplateId)) {
    return (
      <ErrorBoundary fallbackTitle="编辑器渲染遇到意外错误">
        <Suspense fallback={PAGE_FALLBACK}>
          <EditorPage
            templateId={route.templateId}
            communityTemplateId={route.communityTemplateId}
            exampleId={route.exampleId}
            masterId={masterId}
            masters={masters}
            onSelectMaster={setMasterId}
            onMastersChanged={pref => loadMasters(pref)}
            resumeId={route.resumeId}
            initialOpenAi={route.openAi}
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
        {paletteNode}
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
      const msg = `同步完成：已上传 ${parts.join('、') || '本地数据'} 至云端`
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
    <div className="min-h-screen flex flex-col bg-[var(--surface-card)] text-[var(--ink-primary)]">
      {/* 60px 纯白极简顶栏（零投影、1px 极细柔蓝底线、圆润清爽导航与用户胶囊） */}
      <header className="sticky top-0 z-[var(--z-header)] h-[60px] border-b border-[var(--border-default)] bg-[var(--surface-card)]">
        <div className="max-w-[1360px] mx-auto h-full px-4 sm:px-6 flex items-center gap-3">
          <button
            type="button"
            title={t('nav.homeTitle')}
            onClick={() => navigate({ page: 'landing' })}
            className="inline-flex items-center gap-2 font-semibold text-[15px] tracking-normal text-[var(--ink-primary)] mr-1 sm:mr-3 cursor-pointer shrink-0"
          >
            <BrandMark size={20} />
            <span>{brandDisplayName(locale)}</span>
          </button>

          <span className="lg:hidden text-xs font-medium text-[var(--ink-secondary)] truncate">
            {PAGE_TITLE_KEY[route.page] ? t(PAGE_TITLE_KEY[route.page]!) : brandDisplayName(locale)}
          </span>

          <nav aria-label="主导航" className="hidden lg:flex items-center gap-1.5">
            {CORE_TABS.map(tab => {
              const active = route.page === tab.key
              return (
                <button
                  key={tab.key}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => navigate({ page: tab.key })}
                  className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-[13px] font-medium cursor-pointer transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)] font-semibold'
                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)]'
                  }`}
                >
                  <Icon name={tab.icon} size={14} />
                  <span>{t(tab.labelKey)}</span>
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
                  className={`inline-flex items-center gap-1 h-8 px-3 rounded-full text-[13px] font-medium cursor-pointer transition-colors whitespace-nowrap ${
                    route.page === 'community'
                      ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)] font-semibold'
                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)]'
                  }`}
                >
                  <span>{t('nav.discover')}</span>
                  <Icon name="chevron-down" size={13} />
                </button>
              )}
              items={[
                {
                  id: 'community',
                  label: t('nav.community'),
                  icon: 'book-open',
                  onSelect: () => navigate({ page: 'community' }),
                },
                {
                  id: 'gallery',
                  label: t('nav.gallery'),
                  icon: 'external-link',
                  href: '/gallery',
                  external: true,
                },
              ]}
            />

            <button
              type="button"
              aria-current={route.page === 'docs' ? 'page' : undefined}
              onClick={() => navigate({ page: 'docs' })}
              className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-[13px] font-medium cursor-pointer transition-colors whitespace-nowrap ${
                route.page === 'docs'
                  ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)] font-semibold'
                  : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)]'
              }`}
            >
              <Icon name="book-open" size={14} />
              <span>{t('nav.docs')}</span>
            </button>

            {me?.canReadAdmin && (
              <button
                type="button"
                aria-current={route.page === 'admin' ? 'page' : undefined}
                onClick={() => navigate({ page: 'admin' })}
                className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-[13px] font-medium cursor-pointer transition-colors whitespace-nowrap ${
                  route.page === 'admin'
                    ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)] font-semibold'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)]'
                }`}
              >
                <Icon name="shield" size={14} />
                <span>{t('nav.admin')}</span>
              </button>
            )}
          </nav>

          <div className="flex-1" />

          {/* 右侧清爽操作区：圆润搜索胶囊 + 继续编辑 + 中/EN 切换 + 深浅切换 + 柔和用户胶囊 */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              aria-label="打开全局命令面板"
              className="hidden md:inline-flex items-center gap-2.5 h-8 px-3.5 rounded-full bg-[var(--surface-subtle)] hover:bg-[var(--surface-hover)] text-[12.5px] text-[var(--ink-muted)] hover:text-[var(--ink-primary)] cursor-pointer transition-colors"
            >
              <Icon name="search" size={13.5} />
              <span>{t('nav.searchPlaceholder')}</span>
              <kbd className="font-studio-mono text-[10.5px] px-1.5 py-0.5 rounded-[var(--radius-sm)] bg-[var(--surface-card)] border border-[var(--border-default)] text-[var(--ink-muted)]">
                ⌘K
              </kbd>
            </button>

            {lastEditor && (
              <Button
                variant="accent"
                size="sm"
                icon="edit"
                className="hidden sm:inline-flex rounded-full"
                onClick={() =>
                  navigate({
                    page: 'editor',
                    resumeId: lastEditor.resumeId,
                    templateId: lastEditor.templateId,
                  })
                }
              >
                {t('nav.continueEdit')}
              </Button>
            )}

            <LanguageSwitcher />

            <IconButton
              icon={dark ? 'sun' : 'moon'}
              label={dark ? t('nav.themeToLight') : t('nav.themeToDark')}
              size="sm"
              className="rounded-full"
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
                    className="inline-flex items-center gap-2 h-8 pl-1 pr-2.5 rounded-full bg-[var(--surface-subtle)] hover:bg-[var(--surface-hover)] cursor-pointer transition-colors"
                  >
                    <span className="w-6 h-6 rounded-full bg-[var(--accent-soft)] text-[var(--accent-fg)] text-[11.5px] font-semibold flex items-center justify-center">
                      {userInitial}
                    </span>
                    <span className="hidden sm:inline text-[12.5px] font-medium text-[var(--ink-primary)] max-w-[110px] truncate">
                      {me.name || me.email}
                    </span>
                    <Badge tone={me.tier === 'free' ? 'neutral' : 'accent'}>{me.tier.toUpperCase()}</Badge>
                  </button>
                )}
                items={[
                  {
                    id: 'account',
                    label: t('nav.account'),
                    icon: 'user',
                    onSelect: () => navigate({ page: 'account' }),
                  },
                  {
                    id: 'community-m',
                    label: t('nav.communityShort'),
                    icon: 'book-open',
                    onSelect: () => navigate({ page: 'community' }),
                  },
                  ...(me.canReadAdmin
                    ? [
                        {
                          id: 'admin-m',
                          label: t('nav.adminFull'),
                          icon: 'shield' as const,
                          onSelect: () => navigate({ page: 'admin' }),
                        },
                      ]
                    : []),
                  {
                    id: 'logout',
                    label: t('nav.logout'),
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
                  label={t('nav.account')}
                  size="sm"
                  className="rounded-full"
                  onClick={() => navigate({ page: 'account' })}
                />
                <Button variant="primary" size="sm" className="rounded-full" onClick={() => login()}>
                  <span className="hidden sm:inline">{t('nav.loginLocal')}</span>
                  <span className="sm:hidden">{t('nav.login')}</span>
                </Button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* 状态与同步横幅 */}
      {(hasLocalToSync || syncMsg || err) && (
        <div className="max-w-[1360px] w-full mx-auto px-3.5 sm:px-5 pt-3 space-y-2">
          {hasLocalToSync && localSum && (
            <Alert
              tone="info"
              action={
                <div className="flex items-center gap-2">
                  <Button variant="primary" size="sm" loading={syncing} onClick={() => void runSyncAll()}>
                    {t('nav.syncNow')}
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
                    {t('nav.discard')}
                  </Button>
                </div>
              }
            >
              {t('nav.localDraftDetected')}
              {locale === 'en'
                ? [
                    localSum.resumes ? `${localSum.resumes} resume(s)` : '',
                    localSum.items ? `${localSum.items} master item(s)` : '',
                    localSum.customMasters ? `${localSum.customMasters} master profile(s)` : '',
                    localSum.favorites ? `${localSum.favorites} favorite(s)` : '',
                    localSum.progress ? `${localSum.progress} application(s)` : '',
                    localSum.extraMasters ? `${localSum.extraMasters} extra master(s)` : '',
                  ]
                    .filter(Boolean)
                    .join(', ') || 'unsynced changes'
                : [
                    localSum.resumes ? `${localSum.resumes} 份简历` : '',
                    localSum.items ? `${localSum.items} 条母库经历` : '',
                    localSum.customMasters ? `${localSum.customMasters} 份母库档案` : '',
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
              action={<IconButton icon="x" label="关闭提示" size="sm" onClick={() => setSyncMsg('')} />}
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

      {/* 主内容区 */}
      <main aria-label="主要内容" className="flex-1 pb-20 lg:pb-8">
        <ErrorBoundary>
          <Suspense fallback={PAGE_FALLBACK}>
            {route.page === 'templates' ? (
              <TemplateGallery
                onPick={id => navigate({ page: 'editor', templateId: id })}
                onPickCommunity={ctplId => navigate({ page: 'editor', communityTemplateId: ctplId })}
                onOpenResume={id => navigate({ page: 'editor', resumeId: id })}
              />
            ) : route.page === 'resumes' ? (
              <ResumeList
                key={syncTick}
                masters={masters}
                masterId={masterId}
                onSelectMaster={setMasterId}
                onEdit={id => navigate({ page: 'editor', resumeId: id })}
                onRequireLogin={reason => setLoginPrompt({ open: true, reason })}
                onSynced={() => {
                  setSyncTick(t => t + 1)
                  void refreshMe()
                }}
              />
            ) : route.page === 'master' ? (
              <MasterManagerPage
                masterId={route.masterId || masterId}
                masters={masters}
                initialTab={route.masterTab}
                initialOpenCapture={route.openCapture}
                initialOpenJd={route.openJd}
                initialOpenAi={route.openAi}
                onSelectMaster={nextId => {
                  setMasterId(nextId)
                  navigate({ ...route, page: 'master', masterId: nextId }, { replace: true })
                }}
                onMastersChanged={pref => loadMasters(pref)}
                onRequireLogin={reason => setLoginPrompt({ open: true, reason })}
                onGoTemplates={() => navigate({ page: 'templates' })}
              />
            ) : route.page === 'account' ? (
              <AccountPage onLocalChanged={() => setSyncTick(t => t + 1)} />
            ) : route.page === 'admin' ? (
              <AdminPage />
            ) : route.page === 'community' ? (
              <CommunityPage
                initialTab={route.communityTab}
                initialId={route.communityId}
                onRequireLogin={reason => setLoginPrompt({ open: true, reason })}
              />
            ) : route.page === 'progress' ? (
              <ProgressPage
                key={syncTick}
                onOpenResume={id => navigate({ page: 'editor', resumeId: id })}
              />
            ) : route.page === 'docs' ? (
              <DocsPage
                slug={route.docSlug}
                onSelectSlug={nextSlug => navigate({ page: 'docs', docSlug: nextSlug })}
                onGoTemplates={() => navigate({ page: 'templates' })}
                onGoAgentHub={() => navigate({ page: 'account' }, { hash: 'agent' })}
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

      {/* 移动端/平板（<1024px）更多工具上拉面板 */}
      {mobileMoreOpen && (
        <div className="lg:hidden fixed inset-0 z-[var(--z-modal)]">
          <button
            type="button"
            aria-label="关闭更多工具菜单"
            onClick={() => setMobileMoreOpen(false)}
            className="absolute inset-0 bg-black/35 cursor-pointer"
          />
          <div className="absolute bottom-14 inset-x-0 bg-[var(--surface-card)] border-t border-[var(--border-default)] p-3 space-y-1.5">
            <button
              type="button"
              onClick={() => {
                setMobileMoreOpen(false)
                setCmdOpen(true)
              }}
              className="w-full h-10 px-3 rounded-[var(--radius-md)] flex items-center gap-2.5 text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)] cursor-pointer"
            >
              <Icon name="search" size={15} className="text-[var(--accent-fg)]" />
              <span>{t('nav.searchPlaceholder')}</span>
            </button>
            {lastEditor && (
              <button
                type="button"
                onClick={() => {
                  setMobileMoreOpen(false)
                  navigate({ page: 'editor', resumeId: lastEditor.resumeId, templateId: lastEditor.templateId })
                }}
                className="w-full h-10 px-3 rounded-[var(--radius-md)] flex items-center gap-2.5 text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)] cursor-pointer"
              >
                <Icon name="edit" size={15} className="text-[var(--accent-fg)]" />
                <span>{t('nav.continueEdit')}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setMobileMoreOpen(false)
                navigate({ page: 'community' })
              }}
              className="w-full h-10 px-3 rounded-[var(--radius-md)] flex items-center gap-2.5 text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)] cursor-pointer"
            >
              <Icon name="book-open" size={15} className="text-[var(--accent-fg)]" />
              <span>{t('nav.community')}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMoreOpen(false)
                navigate({ page: 'docs' })
              }}
              className="w-full h-10 px-3 rounded-[var(--radius-md)] flex items-center gap-2.5 text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)] cursor-pointer"
            >
              <Icon name="book-open" size={15} className="text-[var(--accent-fg)]" />
              <span>{t('nav.docs')}</span>
            </button>
            <a
              href="/gallery"
              onClick={() => setMobileMoreOpen(false)}
              className="w-full h-10 px-3 rounded-[var(--radius-md)] flex items-center gap-2.5 text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)]"
            >
              <Icon name="external-link" size={15} className="text-[var(--accent-fg)]" />
              <span>{t('nav.gallery')}</span>
            </a>
            <button
              type="button"
              onClick={() => {
                setMobileMoreOpen(false)
                navigate({ page: 'account' })
              }}
              className="w-full h-10 px-3 rounded-[var(--radius-md)] flex items-center gap-2.5 text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)] cursor-pointer"
            >
              <Icon name="user" size={15} className="text-[var(--accent-fg)]" />
              <span>{t('nav.account')}</span>
            </button>
          </div>
        </div>
      )}

      {/* 移动端/平板（<1024px）扁平 56px 底部 5-Tab 导航（模板 / 简历 / 母库 / 投递 / 更多） */}
      <nav
        aria-label="移动端主导航"
        className="lg:hidden fixed bottom-0 inset-x-0 z-[var(--z-header)] border-t border-[var(--border-default)] bg-[var(--surface-card)] pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-5 h-14">
          {CORE_TABS.map(tab => {
            const active = route.page === tab.key && !mobileMoreOpen
            return (
              <button
                key={tab.key}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => {
                  setMobileMoreOpen(false)
                  navigate({ page: tab.key })
                }}
                className={`flex flex-col items-center justify-center gap-0.5 min-h-[48px] text-[11px] font-medium cursor-pointer transition-colors ${
                  active ? 'text-[var(--accent-fg)] font-semibold' : 'text-[var(--ink-secondary)]'
                }`}
              >
                <Icon name={tab.icon} size={18} />
                <span>{t(tab.mobileKey)}</span>
              </button>
            )
          })}
          <button
            type="button"
            aria-expanded={mobileMoreOpen}
            onClick={() => setMobileMoreOpen(v => !v)}
            className={`flex flex-col items-center justify-center gap-0.5 min-h-[48px] text-[11px] font-medium cursor-pointer transition-colors ${
              mobileMoreOpen ||
              route.page === 'community' ||
              route.page === 'account' ||
              route.page === 'docs'
                ? 'text-[var(--accent-fg)] font-semibold'
                : 'text-[var(--ink-secondary)]'
            }`}
          >
            <Icon name="more-horizontal" size={18} />
            <span>{t('nav.moreShort')}</span>
          </button>
        </div>
      </nav>

      <LoginPromptModal
        open={loginPrompt.open}
        reason={loginPrompt.reason}
        onClose={() => setLoginPrompt({ open: false })}
      />
      {paletteNode}
    </div>
  )
}
