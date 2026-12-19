// cvkit 主应用壳：免登录本地优先 + Z Account 静默 SSO + 独立母库中心 + 免登录 .md/.txt 导入 + 一键云同步
import { Suspense, lazy, useEffect, useMemo, useState } from 'react'
import { api } from './core/api/client'
import { useAuth } from './core/auth'
import { localStore } from './core/localStore'
import { useRepo } from './core/useRepo'
import { parseMarkdownToMasterItems } from './core/mdImport'
import { syncAllLocalToCloud } from './core/sync'
import { getStore, setStore } from './core/storage'
import LoginPromptModal from './components/LoginPromptModal'
import { useFeedback } from './components/Feedback'
import TemplateGallery from './features/templates/TemplateGallery'
import ResumeList from './features/resume/ResumeList'
import Landing from './features/landing/Landing'

const EditorPage = lazy(() => import('./features/resume/EditorPage'))
const MasterManagerPage = lazy(() => import('./features/master/MasterManagerPage'))
const AccountPage = lazy(() => import('./features/account/AccountPage'))
const AdminPage = lazy(() => import('./features/admin/AdminPage'))
const CommunityPage = lazy(() => import('./features/community/CommunityPage'))
const ProgressPage = lazy(() => import('./features/progress/ProgressPage'))
const BuilderChat = lazy(() => import('./features/builder/BuilderChat'))
const L = <div className="p-10 text-center text-neutral-400 text-sm">加载中…</div>

type PageKey = 'templates' | 'editor' | 'resumes' | 'master' | 'account' | 'admin' | 'community' | 'progress' | 'builder'

export default function App() {
  const { status, isAuthed, me, login, logout, refreshMe } = useAuth()
  const repo = useRepo()
  const { toast, confirm } = useFeedback()

  const initParams = useMemo(() => new URLSearchParams(location.search), [])
  const initTpl = initParams.get('tpl') || ''
  const exampleId = initParams.get('ex') || ''
  const initRid = initParams.get('r') || undefined

  const [entered, setEntered] = useState(() => Boolean(initTpl || initRid || localStore.hasSyncableData()))
  const [page, setPage] = useState<PageKey>(() => (initTpl || initRid ? 'editor' : 'templates'))
  const [templateId, setTemplateId] = useState(initTpl)
  const [resumeId, setResumeId] = useState<string | undefined>(initRid)

  const [masters, setMasters] = useState<any[]>([])
  const [masterId, setMasterId] = useState('')
  const [dark, setDark] = useState(() => getStore('theme') === 'dark')
  const [importing, setImporting] = useState(false)
  const [err, setErr] = useState('')
  const [syncing, setSyncing] = useState(false)
  const [syncMsg, setSyncMsg] = useState('')
  const [syncTick, setSyncTick] = useState(0)
  const [loginPrompt, setLoginPrompt] = useState<{ open: boolean; reason?: string }>({ open: false })

  useEffect(() => {
    document.documentElement.classList.toggle('cv-dark', dark)
    setStore('theme', dark ? 'dark' : 'light')
  }, [dark])

  useEffect(() => {
    if (isAuthed) setEntered(true)
  }, [isAuthed])

  const loadMasters = (preferredId?: string) => {
    repo.masters().then(ms => {
      setMasters(ms)
      if (preferredId && ms.some((m: any) => m.id === preferredId)) {
        setMasterId(preferredId)
      } else if (ms.length && !ms.some((m: any) => m.id === masterId)) {
        setMasterId(ms[0].id)
      }
    }).catch(e => setErr(String(e?.message || e)))
  }

  useEffect(() => {
    if (status === 'loading') return
    loadMasters()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, isAuthed, syncTick])

  if (location.pathname === '/' && !entered && !isAuthed && !initTpl && !initRid) {
    return <Landing onEnter={() => setEntered(true)} onLogin={() => login()} />
  }

  if (page === 'editor' && (templateId || resumeId)) {
    return (
      <Suspense fallback={L}>
        <EditorPage
          templateId={templateId || ''}
          exampleId={exampleId}
          masterId={masterId}
          resumeId={resumeId}
          onResumeIdChange={nextId => {
            setResumeId(nextId)
            setSyncTick(t => t + 1)
          }}
          onBack={() => {
            const hadResume = Boolean(resumeId)
            setResumeId(undefined)
            setPage(hadResume ? 'resumes' : 'templates')
            try { history.replaceState({}, '', '/') } catch {}
          }}
        />
      </Suspense>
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
      const tail = res.quotaReached ? `（剩余 ${res.skippedResumes} 份超出免费云端额度，已继续保留在本地草稿中）` : ''
      const msg = `同步完成：已上传 ${parts.join('、') || '本地收藏'}${tail}`
      setSyncMsg(msg)
      toast(msg, 'success')
      setSyncTick(t => t + 1)
      await refreshMe()
    } catch (e: any) {
      setErr('同步失败：' + String(e?.message || e).slice(0, 120))
    }
    setSyncing(false)
  }

  const handleHeaderImport = async (f: File) => {
    const lower = f.name.toLowerCase()
    setImporting(true)
    try {
      if (lower.endsWith('.md') || lower.endsWith('.txt')) {
        const parsed = parseMarkdownToMasterItems(await f.text())
        if (!parsed.length) {
          toast('未从文件中识别到正文内容', 'error')
          setImporting(false)
          return
        }
        const m = await repo.createMaster(f.name.replace(/\.[^.]+$/, '') || 'Markdown 导入母库')
        for (const p of parsed) {
          const it = await repo.createItem(m.id, { section: p.section, title: p.title })
          await repo.createVariant(it.id, { label: '导入默认', contentMd: p.contentMd })
        }
        loadMasters(m.id)
        setPage('master')
        setErr('')
        toast(`已免登录导入 ${parsed.length} 条经历到「${m.name}」`, 'success')
      } else {
        if (!isAuthed) {
          setLoginPrompt({
            open: true,
            reason: '导入 PDF/DOCX 简历并由 AI 结构化建库需先登录 Zalize 账号；.md / .txt 文件可直接免登录导入。',
          })
          setImporting(false)
          return
        }
        const buf = new Uint8Array(await f.arrayBuffer())
        let bin = ''
        for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000))
        const m = await api.importMaster({ filename: f.name, data: btoa(bin) })
        loadMasters(m.id)
        setPage('master')
        setErr('')
        toast(`已导入并创建母库「${m.name}」`, 'success')
      }
    } catch (ex: any) {
      setErr('导入失败：' + String(ex?.message || ex).slice(0, 120))
    }
    setImporting(false)
  }

  return (
    <div className="min-h-screen" style={{ background: 'var(--cv-bg)' }}>
      <header className="border-b border-[var(--cv-line)] bg-white px-3 sm:px-6 py-2.5 flex items-center gap-1 sm:gap-2 flex-wrap sticky top-0 z-30">
        <button className="font-bold text-base mr-2 cursor-pointer" onClick={() => setPage('templates')}>cvkit</button>
        <button className={`cv-nav ${page === 'templates' ? 'cv-nav-on' : ''}`} onClick={() => setPage('templates')}>模板中心</button>
        <button className={`cv-nav ${page === 'resumes' ? 'cv-nav-on' : ''}`} onClick={() => setPage('resumes')}>我的简历</button>
        <button className={`cv-nav ${page === 'master' ? 'cv-nav-on' : ''}`} onClick={() => setPage('master')}>母库</button>
        <button className={`cv-nav ${page === 'progress' ? 'cv-nav-on' : ''}`} onClick={() => setPage('progress')}>投递</button>
        <button className={`cv-nav ${page === 'community' ? 'cv-nav-on' : ''}`} onClick={() => setPage('community')}>社区</button>
        <a href="/gallery" className="cv-nav">简历广场 ↗</a>
        <button className={`cv-nav ${page === 'account' ? 'cv-nav-on' : ''}`} onClick={() => setPage('account')}>账号与会员</button>
        {me?.canReadAdmin && (
          <button className={`cv-nav ${page === 'admin' ? 'cv-nav-on' : ''}`} onClick={() => setPage('admin')}>后台</button>
        )}
        {templateId && page !== 'editor' && (
          <button className="cv-nav cv-nav-on" onClick={() => setPage('editor')}>继续编辑</button>
        )}

        <select aria-label="选择大简历" className="cv-input" value={masterId} onChange={e => setMasterId(e.target.value)}>
          {masters.map(m => (
            <option key={m.id} value={m.id}>
              {m.name}{m.storage === 'local' && isAuthed ? ' (本地)' : ''}
            </option>
          ))}
        </select>
        <button
          className="cv-btn cv-btn-primary"
          onClick={() => {
            if (!isAuthed) {
              setLoginPrompt({ open: true, reason: 'AI 访谈建库需要调用云端大模型，登录 Zalize 账号即可免费使用。' })
              return
            }
            setPage('builder')
          }}
        >
          AI 建库
        </button>
        <label className="cv-btn cv-btn-ghost cursor-pointer" title="支持免登录导入 .md/.txt，或登录后 AI 解析 PDF/DOCX">
          {importing ? '导入中…' : '导入简历建库'}
          <input
            type="file"
            accept=".md,.txt,.pdf,.docx"
            className="hidden"
            onChange={async e => {
              const f = e.target.files?.[0]
              if (f) await handleHeaderImport(f)
              e.target.value = ''
            }}
          />
        </label>

        <div className="flex-1" />

        <button className="cv-btn cv-btn-ghost" title="切换深色模式" onClick={() => setDark(!dark)}>
          {dark ? '☀️' : '🌙'}
        </button>

        {isAuthed && me ? (
          <div className="flex items-center gap-2 text-xs">
            <button
              className="cv-chip cursor-pointer"
              title="查看账号与会员"
              onClick={() => setPage('account')}
            >
              {me.name || me.email} · {me.tier.toUpperCase()}
            </button>
            <button className="cv-btn cv-btn-ghost text-xs" onClick={() => logout()}>退出</button>
          </div>
        ) : (
          <div className="flex items-center gap-1.5">
            <span className="cv-chip hidden sm:inline">本地免登录</span>
            <button className="cv-btn cv-btn-primary text-xs" onClick={() => login()}>
              登录 / 同步云端
            </button>
          </div>
        )}
      </header>

      {hasLocalToSync && localSum && (
        <div className="bg-blue-50 border-b border-blue-200 px-4 py-2 text-xs flex items-center justify-center gap-3 flex-wrap text-blue-900">
          <span>
            检测到本地草稿：
            {[
              localSum.resumes ? `${localSum.resumes} 份简历` : '',
              localSum.items ? `${localSum.items} 条母库经历` : '',
              localSum.favorites ? `${localSum.favorites} 个模板收藏` : '',
              localSum.progress ? `${localSum.progress} 条投递记录` : '',
              localSum.extraMasters ? `${localSum.extraMasters} 个新建母库` : '',
            ].filter(Boolean).join('、') || '未同步内容'}
          </span>
          <button className="cv-btn cv-btn-primary text-xs py-1" disabled={syncing} onClick={runSyncAll}>
            {syncing ? '同步中…' : '一键同步到云端'}
          </button>
          <button
            className="text-neutral-500 hover:text-red-500 underline cursor-pointer"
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
            丢弃本地草稿
          </button>
        </div>
      )}

      {syncMsg && (
        <div className="bg-emerald-50 border-b border-emerald-200 px-4 py-2 text-xs text-emerald-800 flex items-center justify-center gap-3">
          <span>{syncMsg}</span>
          <button className="underline cursor-pointer" onClick={() => setSyncMsg('')}>关闭</button>
        </div>
      )}
      {err && (
        <div className="bg-red-50 border-b border-red-200 px-4 py-2 text-xs text-red-700 flex items-center justify-center gap-3" role="alert">
          <span>{err}</span>
          <button className="underline cursor-pointer" onClick={() => setErr('')}>关闭</button>
        </div>
      )}

      <main aria-label="主要内容">
        {page === 'templates' ? (
          <TemplateGallery onPick={id => { setResumeId(undefined); setTemplateId(id); setPage('editor') }} />
        ) : page === 'resumes' ? (
          <ResumeList
            key={syncTick}
            onEdit={id => { setTemplateId(''); setResumeId(id); setPage('editor') }}
            onRequireLogin={reason => setLoginPrompt({ open: true, reason })}
            onSynced={() => { setSyncTick(t => t + 1); refreshMe() }}
          />
        ) : page === 'master' ? (
          <Suspense fallback={L}>
            <MasterManagerPage
              masterId={masterId}
              masters={masters}
              onSelectMaster={setMasterId}
              onMastersChanged={pref => loadMasters(pref)}
              onRequireLogin={reason => setLoginPrompt({ open: true, reason })}
              onGoTemplates={() => setPage('templates')}
            />
          </Suspense>
        ) : page === 'account' ? (
          <Suspense fallback={L}>
            <AccountPage onLocalChanged={() => setSyncTick(t => t + 1)} />
          </Suspense>
        ) : page === 'admin' ? (
          <Suspense fallback={L}><AdminPage /></Suspense>
        ) : page === 'community' ? (
          <Suspense fallback={L}>
            <CommunityPage onRequireLogin={reason => setLoginPrompt({ open: true, reason })} />
          </Suspense>
        ) : page === 'progress' ? (
          <Suspense fallback={L}>
            <ProgressPage
              key={syncTick}
              onOpenResume={id => { setTemplateId(''); setResumeId(id); setPage('editor') }}
            />
          </Suspense>
        ) : (
          <Suspense fallback={L}>
            <BuilderChat
              masterId={masterId}
              onDone={() => { setSyncTick(t => t + 1); setPage('master') }}
              onRequireLogin={reason => setLoginPrompt({ open: true, reason })}
            />
          </Suspense>
        )}
      </main>

      <LoginPromptModal
        open={loginPrompt.open}
        reason={loginPrompt.reason}
        onClose={() => setLoginPrompt({ open: false })}
      />
    </div>
  )
}
