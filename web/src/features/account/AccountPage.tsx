// 账号与会员中心：清晰 4 栏目分页导航（账号概览 | 会员与测试礼包 | AI Agent 一键接入 | 密钥与数据）+ 公测免费领 Pro/Max 会员 + 云端无限存储
import { useCallback, useEffect, useRef, useState } from 'react'
import { formatRegionalDate } from '../../../../shared/localeRegion'
import type { BridgeDevice, McpTokenMeta } from '../../../../shared/types'
import ByokSettingsCard from '../../components/ByokSettingsCard'
import { useFeedback } from '../../components/Feedback'
import { api } from '../../core/api/client'
import { useAuth } from '../../core/auth'
import { useI18n } from '../../core/i18n'
import { localStore } from '../../core/localStore'
import { WORKSPACE_COPY } from '../../core/workspaceCopy'
import { Alert, Badge, Button, Card, Dialog, Icon, Input, PageHeader, PageShell, Tabs } from '../../design-system'
import { AUTH_COPY } from '../auth/authCopy'
import { evaluatePasswordStrength } from '../auth/passwordStrength'
import PasswordStrengthMeter from '../auth/PasswordStrengthMeter'
import AgentIntegrationHub from './AgentIntegrationHub'
import { copyTextReliable, setCachedSessionToken } from './agentOneClick'

type AccountTab = 'overview' | 'membership' | 'agent' | 'security'

const TIER_LABEL: Readonly<Record<string, string>> = {
  free: '公测免费版',
  pro: 'Pro 会员',
  max: 'Max 会员',
}

const TIERS_ZH = [
  {
    key: 'free' as const,
    name: '公测免费版 Free',
    tagline: '公测阶段云端不限量 · 免登录也可立即体验',
    highlight: false,
    items: [
      '登录后所有简历自动同步上云，测试期云端存储不限份数',
      '265 套官方旗舰多语种模板 + 社区原创皮肤免费使用，可投稿自定义 CSS',
      '每日签到免费领 AI 额度，支持矢量 PDF / Word / MD 导出',
      '随时可免费一键升级领取测试期 Pro / Max 体验会员',
    ],
  },
  {
    key: 'pro' as const,
    name: 'Pro 会员',
    tagline: '测试阶段限时免费领取 · 或兑换码激活',
    highlight: false,
    items: [
      '云端简历不限份数，全自动实时同步与 30 版云端快照',
      '多模态 AI 视觉审阅 / 自定义 CSS / 按 JD 定制无限次',
      '云端高清 PDF / PNG 与浏览器打印全无水印',
      '实时观摩导演台：轨迹回放、并排/卷帘对比与单步精准撤回',
    ],
  },
  {
    key: 'max' as const,
    name: 'Max 会员',
    tagline: '测试阶段限时免费赠送 · 全套旗舰能力拉满',
    highlight: true,
    items: [
      '云端简历与大简历母库全不限量，多岗海投无上限',
      '多模态 AI 深度精修、视觉自检与批量 JD 定制全部无限次',
      '全部导出无水印 + 44 工具 MCP / 投递追踪 / 本机 Bridge / 交互指导完整闭环',
      '支持跨设备云端同步与官方兑换码秒级激活',
    ],
  },
] as const

const TIERS_EN = [
  {
    key: 'free' as const,
    name: 'Free Beta',
    tagline: 'Unlimited cloud storage during public beta · No login required',
    highlight: false,
    items: [
      'Start local-first immediately; sign in to auto-sync unlimited cloud resumes',
      '200 flagship templates across 6 languages (US Letter & A4) + community skins',
      'Free selectable vector PDF, PNG, editable Word (.docx) & Markdown export',
      'Claim complimentary Beta Pro / Max perks in 1 click anytime',
    ],
  },
  {
    key: 'pro' as const,
    name: 'Pro Plan',
    tagline: 'Complimentary during public beta · Or activate with a code',
    highlight: false,
    items: [
      'Unlimited cloud resumes with auto sync & 30 version history snapshots',
      'Unlimited multimodal AI visual review, custom CSS & JD ATS tailoring',
      'Watermark-free cloud HD PDF / PNG & clean browser print export',
      'Live Watch Studio: trajectory replay, visual compare & single-step undo',
    ],
  },
  {
    key: 'max' as const,
    name: 'Max Plan',
    tagline: 'Complimentary Beta Gift · Full flagship capabilities unlocked',
    highlight: true,
    items: [
      'Unlimited cloud resumes & Master CV archives for multi-role applications',
      'Unlimited multimodal AI deep polish, visual inspect & batch JD derive',
      'All watermark-free exports + 44-tool MCP / Application Tracking / Local Bridge / canvas guidance',
      'Cross-device cloud sync and instant code redemption',
    ],
  },
] as const

function parseTabFromHash(): AccountTab {
  if (typeof location === 'undefined') return 'overview'
  const h = location.hash.replace(/^#/, '').toLowerCase()
  if (h === 'membership' || h === 'plan' || h === 'pro' || h === 'max') return 'membership'
  if (h === 'agent' || h === 'mcp' || h === 'bridge') return 'agent'
  if (h === 'security' || h === 'tokens' || h === 'keys' || h === 'data' || h === 'byok' || h === 'model') {
    return 'security'
  }
  return 'overview'
}

export default function AccountPage({ onLocalChanged }: { onLocalChanged?: () => void }) {
  const { isAuthed, me, login, logout, refreshMe, redeemCode } = useAuth()
  const { locale, isZh } = useI18n()
  const wc = WORKSPACE_COPY[locale] ?? WORKSPACE_COPY.en
  const ac = wc.account
  const authCopy = AUTH_COPY[locale] ?? AUTH_COPY.en
  const isEn = !isZh
  const { toast, confirm } = useFeedback()
  const tierLabel = (tier: string) =>
    isEn
      ? ({ free: 'Free Beta', pro: 'Pro Plan', max: 'Max Plan' }[tier] ?? tier)
      : (TIER_LABEL[tier] ?? tier)

  const [tab, setTab] = useState<AccountTab>(parseTabFromHash)
  const [code, setCode] = useState('')
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')
  const [redeemBusy, setRedeemBusy] = useState(false)
  const [claimingTier, setClaimingTier] = useState<'pro' | 'max' | null>(null)

  const [tokens, setTokens] = useState<McpTokenMeta[]>([])
  const [devices, setDevices] = useState<BridgeDevice[]>([])
  const [tokName, setTokName] = useState('')
  const [newToken, setNewToken] = useState('')
  const [copiedTok, setCopiedTok] = useState(false)
  const [pwdOpen, setPwdOpen] = useState(false)
  const [curPwd, setCurPwd] = useState('')
  const [nextPwd, setNextPwd] = useState('')
  const [confirmPwd, setConfirmPwd] = useState('')
  const [showCurPwd, setShowCurPwd] = useState(false)
  const [showNewPwd, setShowNewPwd] = useState(false)
  const [showConfirmPwd, setShowConfirmPwd] = useState(false)
  const [pwdBusy, setPwdBusy] = useState(false)
  const [pwdErr, setPwdErr] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  const handleChangePassword = async () => {
    setPwdErr('')
    if (nextPwd.length < 8) {
      setPwdErr(authCopy.errPasswordMin)
      return
    }
    const strength = evaluatePasswordStrength(nextPwd, { email: me?.email, name: me?.name })
    if (!strength.isAcceptable) {
      setPwdErr(authCopy.errPasswordTooWeak)
      return
    }
    if (curPwd && curPwd === nextPwd) {
      setPwdErr(authCopy.errSameAsCurrent)
      return
    }
    if (!confirmPwd) {
      setPwdErr(authCopy.errConfirmRequired)
      return
    }
    if (confirmPwd !== nextPwd) {
      setPwdErr(authCopy.errPasswordMismatch)
      return
    }
    setPwdBusy(true)
    try {
      const res = await fetch('/api/auth/password/change', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...(curPwd ? { currentPassword: curPwd } : {}),
          newPassword: nextPwd,
          locale,
        }),
      })
      const data = (await res.json().catch(() => ({}))) as { detail?: string; message?: string; error?: string }
      if (!res.ok) {
        setPwdErr(data.detail || data.message || data.error || authCopy.errGeneric)
        return
      }
      setCurPwd('')
      setNextPwd('')
      setConfirmPwd('')
      setPwdOpen(false)
      toast(authCopy.changePwdSuccess, 'success')
    } catch {
      setPwdErr(authCopy.errGeneric)
    } finally {
      setPwdBusy(false)
    }
  }

  const switchTab = useCallback((next: AccountTab) => {
    setTab(next)
    try {
      const nextHash = next === 'overview' ? '' : `#${next}`
      history.replaceState({}, '', `${location.pathname}${location.search}${nextHash}`)
    } catch {
      // ignore
    }
  }, [])

  useEffect(() => {
    const onHash = () => setTab(parseTabFromHash())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const loadAccountExtras = useCallback(() => {
    if (!isAuthed) {
      setTokens([])
      setDevices([])
      return
    }
    api.mcpTokens().then(setTokens).catch(() => {})
    api.bridgeDevices().then(setDevices).catch(() => {})
  }, [isAuthed])

  useEffect(() => {
    if (isAuthed) {
      void refreshMe()
      loadAccountExtras()
    }
  }, [isAuthed, refreshMe, loadAccountExtras])

  const handleClaimBetaGift = async (tier: 'pro' | 'max') => {
    if (!isAuthed) {
      toast(
        isEn
          ? 'Please sign in first to claim your complimentary beta membership.'
          : '请先登录账号，即可免费一键领取公测期体验会员',
        'info',
      )
      login()
      return
    }
    setClaimingTier(tier)
    setErr('')
    setMsg('')
    try {
      await api.claimBetaGift(tier)
      await refreshMe({ forceToken: false })
      const okText = `已免费领取测试期 ${tier.toUpperCase()} 会员，全套权益即刻生效！`
      setMsg(okText)
      toast(okText, 'success')
    } catch (e: unknown) {
      const text = `领取失败：${e instanceof Error ? e.message : String(e)}`
      setErr(text)
      toast(text, 'error')
    } finally {
      setClaimingTier(null)
    }
  }

  const handleExportJsonBackup = () => {
    const json = localStore.exportBackup()
    const blob = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `cvkit-local-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    toast('本地 JSON 备份已下载', 'success')
  }

  const handleImportJsonBackup = async (f: File) => {
    const ok = await confirm(
      '将导入 JSON 备份中的简历与经历（已登录状态下会自动同步至云端）。确认继续？',
      { title: '导入 JSON 备份' },
    )
    if (!ok) return
    try {
      const text = await f.text()
      const res = localStore.importBackup(text)
      onLocalChanged?.()
      toast(
        `导入成功：${res.masters} 个母库 / ${res.items} 条经历 / ${res.resumes} 份简历 / ${res.progress} 条投递`,
        'success',
      )
    } catch (e: unknown) {
      toast(`导入失败：${e instanceof Error ? e.message : String(e)}`, 'error')
    }
  }

  const localSum = localStore.summary()

  return (
    <PageShell tier="workspace" className="space-y-5">
      <PageHeader
        title={ac.title}
        subtitle={ac.subtitle}
        actions={
          isAuthed && me ? (
            <>
              <Button
                variant="secondary"
                size="sm"
                icon="lock"
                onClick={() => {
                  setPwdErr('')
                  setCurPwd('')
                  setNextPwd('')
                  setConfirmPwd('')
                  setShowCurPwd(false)
                  setShowNewPwd(false)
                  setShowConfirmPwd(false)
                  setPwdOpen(true)
                }}
              >
                {ac.changePassword}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                icon="log-out"
                className="text-[var(--status-danger-fg)] hover:bg-[var(--status-danger-bg)]"
                onClick={() => logout()}
              >
                {ac.signOut}
              </Button>
            </>
          ) : (
            <Button variant="primary" size="sm" iconRight="arrow-right" onClick={() => login()}>
              {ac.signIn}
            </Button>
          )
        }
      />

      {/* 清晰 4 栏目下划线导航条（移动端可顺滑横滚，零溢出） */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="max-w-full overflow-x-auto no-scrollbar flex-1 min-w-0">
          <Tabs
            variant="underline"
            ariaLabel={ac.title}
            value={tab}
            onChange={switchTab}
            options={[
              { value: 'overview', label: ac.tabOverview, icon: 'user' },
              { value: 'membership', label: ac.tabMembership, icon: 'sparkles' },
              { value: 'agent', label: ac.tabAgent, icon: 'wand' },
              { value: 'security', label: ac.tabSecurity, icon: 'key' },
            ]}
          />
        </div>
        {isAuthed && me && (
          <div className="flex items-center gap-2 text-xs text-[var(--ink-secondary)]">
            <Badge tone={me.tier === 'max' ? 'accent' : me.isPro ? 'success' : 'neutral'}>
              {tierLabel(me.tier)}
            </Badge>
            {me.entitlementSource === 'beta_gift' && (
              <Badge tone="success">{isEn ? 'Beta Gift' : '公测免费赠送'}</Badge>
            )}
          </div>
        )}
      </div>

      {msg && <Alert tone="success">{msg}</Alert>}
      {err && <Alert tone="danger">{err}</Alert>}

      {/* 栏目 1：账号概览 */}
      {tab === 'overview' && (
        <div className="space-y-5">
          {!isAuthed || !me ? (
            <Card variant="sky" padding="lg" className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-[16px] font-semibold text-[var(--ink-primary)]">{ac.signInCardTitle}</h2>
                  <Badge tone="accent">{ac.betaBadge}</Badge>
                </div>
                <p className="text-[13px] text-[var(--ink-secondary)] leading-relaxed max-w-xl">{ac.signInCardSub}</p>
              </div>
              <Button variant="primary" size="md" iconRight="arrow-right" className="shrink-0 w-full sm:w-auto" onClick={() => login()}>
                {ac.signInNow}
              </Button>
            </Card>
          ) : (
            <Card padding="lg" className="space-y-4">
              <div className="flex items-center gap-3 flex-wrap">
                <div className="w-11 h-11 rounded-full flex items-center justify-center font-semibold text-base bg-[var(--accent-soft)] text-[var(--accent-fg)] shrink-0">
                  {(me.name || me.email || 'Z').slice(0, 1).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <div className="font-semibold text-[14.5px] flex items-center gap-2 flex-wrap">
                    <span>{me.name || me.email}</span>
                    <Badge tone={me.isPro ? 'success' : 'neutral'}>{tierLabel(me.tier)}</Badge>
                    {me.entitlementSource === 'beta_gift' && <Badge tone="accent">{ac.betaBadge}</Badge>}
                    {me.isLifetime && <Badge tone="warning">{isEn ? 'Lifetime' : '终身有效'}</Badge>}
                    {!me.isLifetime && me.expiresAt && (
                      <span className="text-xs text-[var(--ink-muted)]">
                        {formatRegionalDate(me.expiresAt, locale)}
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-[var(--ink-secondary)] mt-0.5">{me.email}</div>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  icon="refresh"
                  className="ml-auto"
                  onClick={async () => {
                    await refreshMe({ forceToken: true })
                    loadAccountExtras()
                    toast('已刷新最新权益与设备状态', 'success')
                  }}
                >
                  刷新权益
                </Button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-[var(--border-default)]">
                <div className="rounded-[var(--radius-lg)] bg-[var(--surface-sky)] p-3.5">
                  <div className="text-xs text-[var(--ink-secondary)]">{isEn ? 'Cloud Resumes' : '云端简历存储'}</div>
                  <div className="font-studio-mono font-semibold text-lg mt-0.5 text-[var(--ink-primary)]">
                    {me.resumeCount}{' '}
                    <span className="text-xs font-normal text-[var(--status-success-fg)]">
                      / {isEn ? 'Unlimited' : '不限量'}
                    </span>
                  </div>
                </div>
                <div className="rounded-[var(--radius-lg)] bg-[var(--surface-subtle)] p-3.5">
                  <div className="text-xs text-[var(--ink-secondary)]">{isEn ? 'AI Credits' : 'AI 剩余额度'}</div>
                  <div className="font-studio-mono font-semibold text-lg mt-0.5 text-[var(--ink-primary)]">
                    {me.isPro ? (isEn ? 'Unlimited' : '无限次') : isEn ? `${me.aiCredits} left` : `${me.aiCredits} 次`}
                  </div>
                </div>
                <div className="rounded-[var(--radius-lg)] bg-[var(--surface-subtle)] p-3.5">
                  <div className="text-xs text-[var(--ink-secondary)]">{isEn ? 'Exports' : '导出权益'}</div>
                  <div className="font-semibold text-lg mt-0.5 text-[var(--ink-primary)]">
                    {me.isPro ? (isEn ? 'No Watermark' : '全无水印') : isEn ? 'Free Export' : '免费导出'}
                  </div>
                </div>
                <div className="rounded-[var(--radius-lg)] bg-[var(--surface-subtle)] p-3.5">
                  <div className="text-xs text-[var(--ink-secondary)]">{isEn ? 'Connected Agents' : '已接入 Agent'}</div>
                  <div className="font-studio-mono font-semibold text-lg mt-0.5 text-[var(--ink-primary)]">
                    {isEn ? `${tokens.length} keys · ${devices.length} dev` : `${tokens.length} 密钥 · ${devices.length} 设备`}
                  </div>
                </div>
              </div>

              {!me.isPro && (
                <div className="flex items-center gap-2 flex-wrap pt-1">
                  <Button
                    variant="primary"
                    size="sm"
                    icon="sparkles"
                    loading={claimingTier === 'max'}
                    onClick={() => void handleClaimBetaGift('max')}
                  >
                    公测福利：一键免费领取 Max 会员
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={me.checkedToday ? 'check' : 'sparkles'}
                    disabled={me.checkedToday}
                    onClick={async () => {
                      try {
                        const r = await api.checkin()
                        const text = r.first ? `签到成功 +3 AI 次数（连签 ${r.streak} 天）` : '今日已签过'
                        setMsg(text)
                        setErr('')
                        toast(text, 'success')
                        await refreshMe()
                      } catch (e: unknown) {
                        setErr(e instanceof Error ? e.message : String(e))
                      }
                    }}
                  >
                    {me.checkedToday ? `今日已签到（连签 ${me.streak} 天）` : '每日签到 +3 AI'}
                  </Button>
                </div>
              )}
            </Card>
          )}

          {/* 快捷直达入口卡片 */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            <Card padding="md" className="flex flex-col justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-primary)]">
                  <Icon name="sparkles" size={14} className="text-[var(--accent-fg)]" />
                  <span>{ac.betaGiftTitle}</span>
                </div>
                <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">{ac.betaGiftDesc}</p>
              </div>
              <Button variant="secondary" size="sm" iconRight="arrow-right" onClick={() => switchTab('membership')}>
                {ac.betaGiftAction}
              </Button>
            </Card>

            <Card padding="md" className="flex flex-col justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-primary)]">
                  <Icon name="wand" size={14} className="text-[var(--accent-fg)]" />
                  <span>{ac.agentTitle}</span>
                </div>
                <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">{ac.agentDesc}</p>
              </div>
              <Button variant="secondary" size="sm" iconRight="arrow-right" onClick={() => switchTab('agent')}>
                {ac.agentAction}
              </Button>
            </Card>

            <Card padding="md" className="flex flex-col justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-primary)]">
                  <Icon name="key" size={14} className="text-[var(--accent-fg)]" />
                  <span>{ac.keysTitle}</span>
                </div>
                <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">{ac.keysDesc}</p>
              </div>
              <Button variant="secondary" size="sm" iconRight="arrow-right" onClick={() => switchTab('security')}>
                {ac.keysAction}
              </Button>
            </Card>
          </div>
        </div>
      )}

      {/* 栏目 2：会员与测试礼包 */}
      {tab === 'membership' && (
        <div className="space-y-4">
          {/* 公测福利横幅 */}
          <Card variant="sky" padding="lg">
            <div className="flex items-start sm:items-center justify-between gap-4 flex-wrap">
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <Icon name="sparkles" size={16} className="text-[var(--accent-fg)]" />
                  <h2 className="text-sm font-semibold text-[var(--ink-primary)]">
                    公测阶段福利：云端存储不限量 · 免费赠送 Pro / Max 会员
                  </h2>
                  <Badge tone="success">测试期免费开放</Badge>
                </div>
                <p className="text-xs text-[var(--ink-secondary)] leading-relaxed max-w-2xl">
                  所有登录用户的简历都会直接实时同步至云端且不限制数量；点击下方按钮即可免费激活测试期 Pro 或 Max 会员，零门槛体验无限多模态 AI 精修、全格式无水印云端导出与 44 工具 MCP 实时导演台。
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0 flex-wrap">
                {me?.tier === 'max' ? (
                  <Badge tone="success">{isEn ? 'Max Active' : '已激活 Max 全套权益'}</Badge>
                ) : (
                  <Button
                    variant="primary"
                    size="md"
                    icon="sparkles"
                    loading={claimingTier === 'max'}
                    onClick={() => void handleClaimBetaGift('max')}
                  >
                    {isEn
                      ? isAuthed
                        ? 'Claim Free Beta Max'
                        : 'Sign In to Claim Free Max'
                      : isAuthed
                        ? '一键免费领取 Max 会员'
                        : '登录后免费领 Max 会员'}
                  </Button>
                )}
              </div>
            </div>
          </Card>

          {/* 3 档权益对比卡（带直达免费领取按钮） */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {(isEn ? TIERS_EN : TIERS_ZH).map(t => {
              const currentTier = me?.tier || 'free'
              const isCurrent = isAuthed && currentTier === t.key
              const isHigherActive = isAuthed && t.key === 'pro' && currentTier === 'max'
              return (
                <Card
                  key={t.key}
                  variant={t.highlight ? 'sky' : 'default'}
                  padding="lg"
                  className={`flex flex-col justify-between gap-4 ${
                    t.highlight ? 'border-[var(--brand-ring)]' : ''
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold text-[var(--ink-primary)]">{t.name}</h3>
                      {isCurrent ? (
                        <Badge tone="success">{isEn ? 'Current' : '当前方案'}</Badge>
                      ) : t.highlight ? (
                        <Badge tone="accent">{isEn ? 'Recommended' : '公测推荐'}</Badge>
                      ) : null}
                    </div>
                    <p className="text-[11px] text-[var(--ink-muted)]">{t.tagline}</p>
                    <ul className="space-y-2 text-xs text-[var(--ink-secondary)] pt-1">
                      {t.items.map(line => (
                        <li key={line} className="flex items-start gap-2">
                          <Icon name="check" size={14} className="text-[var(--accent-fg)] mt-0.5 shrink-0" />
                          <span>{line}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {t.key !== 'free' && (
                    <div className="pt-2 border-t border-[var(--border-default)]">
                      {isCurrent ? (
                        <Button variant="secondary" size="sm" className="w-full" disabled icon="check">
                          {isEn ? 'Active Plan' : '已激活此方案'}
                        </Button>
                      ) : isHigherActive ? (
                        <Button variant="ghost" size="sm" className="w-full" disabled>
                          {isEn ? 'Higher Max Plan Active' : '当前已享更高 Max 权益'}
                        </Button>
                      ) : (
                        <Button
                          variant={t.key === 'max' ? 'primary' : 'secondary'}
                          size="sm"
                          icon="sparkles"
                          className="w-full"
                          loading={claimingTier === t.key}
                          onClick={() => void handleClaimBetaGift(t.key)}
                        >
                          {isEn
                            ? isAuthed
                              ? `Claim Free Beta ${t.key.toUpperCase()}`
                              : `Sign In to Claim ${t.key.toUpperCase()}`
                            : isAuthed
                              ? `免费领取测试期 ${t.key.toUpperCase()} 会员`
                              : `登录后免费领 ${t.key.toUpperCase()}`}
                        </Button>
                      )}
                    </div>
                  )}
                </Card>
              )
            })}
          </div>

          {/* 官方兑换码（紧凑单行） */}
          {isAuthed && (
            <Card padding="lg" className="space-y-3">
              <div className="flex items-center gap-2">
                <Icon name="key" size={15} className="text-[var(--accent-fg)]" />
                <h3 className="text-xs font-semibold text-[var(--ink-primary)]">
                  {isEn ? 'Redeem Membership Code' : '官方会员兑换码'}
                </h3>
                <span className="text-[11px] text-[var(--ink-muted)]">
                  {isEn
                    ? 'Enter a redemption code to activate membership instantly'
                    : '已有官方兑换码可在此秒级激活'}
                </span>
              </div>
              <div className="flex gap-2 items-end flex-wrap">
                <Input
                  aria-label="会员兑换码"
                  wrapperClassName="flex-1 min-w-[220px]"
                  className="font-studio-mono uppercase"
                  placeholder="ZAL-XXXX-XXXX-XXXX"
                  value={code}
                  onChange={e => setCode(e.target.value)}
                />
                <Button
                  variant="secondary"
                  size="md"
                  loading={redeemBusy}
                  disabled={!code.trim()}
                  onClick={async () => {
                    setRedeemBusy(true)
                    setMsg('')
                    setErr('')
                    try {
                      const res = await redeemCode(code.trim())
                      setCode('')
                      const okMsg = `兑换成功：已激活 ${res.granted.planCode}（${
                        TIER_LABEL[res.granted.tier] || res.granted.tier
                      }）`
                      setMsg(okMsg)
                      toast(okMsg, 'success')
                    } catch (e: unknown) {
                      setErr(`兑换失败：${e instanceof Error ? e.message : String(e)}`)
                    } finally {
                      setRedeemBusy(false)
                    }
                  }}
                >
                  立即兑换
                </Button>
              </div>
            </Card>
          )}
        </div>
      )}

      {/* 栏目 3：AI Agent 一键接入 */}
      {tab === 'agent' && (
        <AgentIntegrationHub
          isAuthed={isAuthed}
          tokenCount={tokens.length}
          onTokensChanged={loadAccountExtras}
          onGoSecurityTab={() => switchTab('security')}
          onLogin={() => login()}
          onError={setErr}
        />
      )}

      {/* 栏目 4：密钥、自接模型（BYOK）与数据管理 */}
      {tab === 'security' && (
        <div className="space-y-4">
          <ByokSettingsCard />

          <Card padding="lg" className="space-y-3.5">
            <div className="flex items-start justify-between gap-3 flex-wrap">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <Icon name="key" size={15} className="text-[var(--accent-fg)]" />
                  <h2 className="text-sm font-semibold text-[var(--ink-primary)]">
                    {isEn ? 'Personal API / MCP Tokens (cvk_*)' : '个人 API / MCP 密钥管理（cvk_*）'}
                  </h2>
                  <Badge tone={tokens.length >= 10 ? 'warning' : 'neutral'}>{tokens.length} / 10</Badge>
                </div>
                <p className="text-xs text-[var(--ink-muted)]">
                  {isEn
                    ? 'Keys are auto-provisioned when you click any client in AI Agent Setup. You can label or revoke keys below anytime.'
                    : '在「AI Agent 一键接入」点击任意按钮时系统会自动签发密钥；你也可以在此自定义备注或一键吊销旧设备的密钥。'}
                </p>
              </div>
            </div>

            {isAuthed && tokens.length >= 10 && (
              <Alert tone="warning" title={isEn ? 'Token limit reached (10 / 10)' : '个人密钥已达上限（10 / 10）'}>
                {isEn
                  ? 'Revoke an old or unused token in the table below before issuing a new one, or reuse your existing token in Agent configs.'
                  : '请先在下方列表中吊销不再使用的旧设备密钥以释放额度，或直接复用已有密钥。'}
              </Alert>
            )}

            {!isAuthed ? (
              <div className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-sky)] p-3.5 flex items-center justify-between gap-3 flex-wrap">
                <span className="text-xs text-[var(--ink-secondary)]">
                  {isEn
                    ? 'Sign in to view and manage your personal API / MCP tokens.'
                    : '登录账号即可查看与管理个人密钥。'}
                </span>
                <Button variant="primary" size="sm" onClick={() => login()}>
                  {isEn ? 'Sign In' : '立即登录'}
                </Button>
              </div>
            ) : (
              <>
                <div className="flex gap-2 items-end flex-wrap">
                  <Input
                    aria-label="MCP 令牌名称"
                    wrapperClassName="flex-1 min-w-[200px]"
                    placeholder="新建密钥备注（如 公司电脑 Cursor / MacBook Codex）"
                    value={tokName}
                    onChange={e => setTokName(e.target.value)}
                  />
                  <Button
                    variant="primary"
                    size="md"
                    icon="plus"
                    onClick={async () => {
                      try {
                        const res = await api.createMcpToken(tokName.trim() || '自定义 Agent 密钥')
                        setNewToken(res.token)
                        setCachedSessionToken(res.token)
                        setTokName('')
                        toast('已签发新密钥，一键接入栏将自动复用此密钥', 'success')
                        loadAccountExtras()
                      } catch (e: unknown) {
                        const text = e instanceof Error ? e.message : String(e)
                        setErr(text)
                        toast(text, 'error')
                      }
                    }}
                  >
                    手动签发新密钥
                  </Button>
                </div>

                {newToken && (
                  <Alert tone="success" title="新密钥已生成（关闭页面后不再展示明文）">
                    <div className="flex gap-2 items-center mt-2 flex-wrap">
                      <code className="flex-1 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-card)] px-2.5 py-1.5 font-studio-mono text-xs break-all text-[var(--ink-primary)]">
                        {newToken}
                      </code>
                      <Button
                        variant="primary"
                        size="sm"
                        icon={copiedTok ? 'check' : 'copy'}
                        onClick={async () => {
                          const ok = await copyTextReliable(newToken)
                          if (ok) {
                            setCopiedTok(true)
                            toast('密钥已复制', 'success')
                            setTimeout(() => setCopiedTok(false), 2000)
                          }
                        }}
                      >
                        {copiedTok ? '已复制' : '复制密钥'}
                      </Button>
                    </div>
                  </Alert>
                )}

                {tokens.length === 0 ? (
                  <p className="text-xs text-[var(--ink-muted)] py-2">
                    还没有已签发的密钥，前往「AI Agent 一键接入」点击任意客户端按钮即可自动创建。
                  </p>
                ) : (
                  <div className="overflow-x-auto rounded-[var(--radius-xl)] border border-[var(--border-default)]">
                    <table className="w-full text-[12.5px] text-left border-collapse">
                      <thead>
                        <tr className="border-b border-[var(--border-default)] bg-[var(--surface-subtle)]/80 text-[var(--ink-secondary)]">
                          <th className="p-3 font-medium">名称</th>
                          <th className="p-3 font-medium">前缀</th>
                          <th className="p-3 font-medium">最近使用</th>
                          <th className="p-3 font-medium">创建时间</th>
                          <th className="p-3 font-medium text-right">操作</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border-default)]">
                        {tokens.map(t => (
                          <tr key={t.id} className="hover:bg-[var(--surface-subtle)]/60 transition-colors">
                            <td className="p-3 font-medium text-[var(--ink-primary)]">{t.name}</td>
                            <td className="p-3 font-studio-mono text-[var(--ink-secondary)]">{t.prefix}…</td>
                            <td className="p-3 text-[var(--ink-secondary)]">
                              {t.lastUsedAt ? new Date(t.lastUsedAt).toLocaleString() : '未使用'}
                            </td>
                            <td className="p-3 text-[var(--ink-muted)]">
                              {new Date(t.createdAt).toLocaleDateString()}
                            </td>
                            <td className="p-3 text-right">
                              <button
                                type="button"
                                className="text-[var(--status-danger-fg)] hover:underline cursor-pointer"
                                onClick={async () => {
                                  const ok = await confirm(
                                    `确认吊销密钥「${t.name}」？使用该密钥的 Agent 与本地 Bridge 将立即失去访问权限。`,
                                    { title: '吊销密钥', danger: true },
                                  )
                                  if (!ok) return
                                  try {
                                    await api.deleteMcpToken(t.id)
                                    toast('密钥已吊销')
                                    loadAccountExtras()
                                  } catch (e: unknown) {
                                    toast(`吊销失败：${e instanceof Error ? e.message : String(e)}`, 'error')
                                  }
                                }}
                              >
                                吊销
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </>
            )}
          </Card>

          <Card padding="lg" className="space-y-3">
            <input
              ref={fileRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={async e => {
                const f = e.target.files?.[0]
                if (f) await handleImportJsonBackup(f)
                e.target.value = ''
              }}
            />
            <div className="flex items-start justify-between gap-3 flex-wrap">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Icon name="cloud" size={15} className="text-[var(--accent-fg)]" />
                  <h2 className="text-sm font-semibold text-[var(--ink-primary)]">
                    {isEn ? 'Cloud Auto-Sync & JSON Backup' : '云端自动同步与 JSON 灾备'}
                  </h2>
                  <Badge tone="success">{isEn ? 'Unlimited Beta Cloud' : '公测云端不限量'}</Badge>
                </div>
                <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">
                  {isAuthed
                    ? isEn
                      ? `Synced ${me?.resumeCount ?? 0} cloud resumes (unlimited during beta); local browser cache: ${localSum.resumes}. Export or import a full JSON backup anytime.`
                      : `当前账号已实时同步 ${me?.resumeCount ?? 0} 份云端简历（不限数量）；浏览器暂存残留：${localSum.resumes} 份。你也可按需导出或导入本地 JSON 备份。`
                    : isEn
                      ? `Local-first browser drafts: ${localSum.resumes} resumes · ${localSum.items} Master CV blocks. Sign in anytime to sync everything to the cloud automatically.`
                      : `免登录访客暂存：${localSum.resumes} 份简历 · ${localSum.items} 条母库经历。登录账号后将自动全量迁移至云端。`}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0 flex-wrap">
                <Button variant="secondary" size="sm" icon="download" onClick={handleExportJsonBackup}>
                  {isEn ? 'Export JSON' : '导出 JSON'}
                </Button>
                <Button variant="secondary" size="sm" icon="upload" onClick={() => fileRef.current?.click()}>
                  {isEn ? 'Import JSON' : '导入 JSON'}
                </Button>
              </div>
            </div>
          </Card>
        </div>
      )}

      <Dialog
        open={pwdOpen}
        onClose={() => setPwdOpen(false)}
        title={authCopy.changePwdTitle}
        description={authCopy.changePwdDesc}
        size="sm"
        footer={
          <>
            <Button variant="secondary" size="sm" onClick={() => setPwdOpen(false)}>
              {wc.common.cancel}
            </Button>
            <Button variant="primary" size="sm" loading={pwdBusy} onClick={() => void handleChangePassword()}>
              {authCopy.savePasswordBtn}
            </Button>
          </>
        }
      >
        <div className="space-y-3.5">
          {pwdErr && <Alert tone="danger">{pwdErr}</Alert>}
          <div className="space-y-1.5">
            <label htmlFor="acct-cur-pwd" className="block text-xs font-medium text-[var(--ink-primary)]">
              {authCopy.currentPasswordLabel}
            </label>
            <div className="relative">
              <Input
                id="acct-cur-pwd"
                type={showCurPwd ? 'text' : 'password'}
                autoComplete="current-password"
                value={curPwd}
                onChange={e => setCurPwd(e.target.value)}
                placeholder={authCopy.currentPasswordPlaceholder}
                className="pr-10"
              />
              <button
                type="button"
                aria-label={showCurPwd ? authCopy.hidePasswordAria : authCopy.showPasswordAria}
                onClick={() => setShowCurPwd(v => !v)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full inline-flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)] cursor-pointer transition-colors"
              >
                <Icon name={showCurPwd ? 'eye-off' : 'eye'} size={15} />
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="acct-new-pwd" className="block text-xs font-medium text-[var(--ink-primary)]">
              {authCopy.newPasswordLabel}
            </label>
            <div className="relative">
              <Input
                id="acct-new-pwd"
                type={showNewPwd ? 'text' : 'password'}
                autoComplete="new-password"
                value={nextPwd}
                onChange={e => setNextPwd(e.target.value)}
                placeholder={authCopy.newPasswordPlaceholder}
                className="pr-10"
              />
              <button
                type="button"
                aria-label={showNewPwd ? authCopy.hidePasswordAria : authCopy.showPasswordAria}
                onClick={() => setShowNewPwd(v => !v)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full inline-flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)] cursor-pointer transition-colors"
              >
                <Icon name={showNewPwd ? 'eye-off' : 'eye'} size={15} />
              </button>
            </div>
            <PasswordStrengthMeter password={nextPwd} email={me?.email} name={me?.name} />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="acct-confirm-pwd" className="block text-xs font-medium text-[var(--ink-primary)]">
              {authCopy.confirmPasswordLabel}
            </label>
            <div className="relative">
              <Input
                id="acct-confirm-pwd"
                type={showConfirmPwd ? 'text' : 'password'}
                autoComplete="new-password"
                aria-invalid={confirmPwd.length > 0 && confirmPwd !== nextPwd ? 'true' : undefined}
                value={confirmPwd}
                onChange={e => setConfirmPwd(e.target.value)}
                placeholder={authCopy.confirmPasswordPlaceholder}
                className={`pr-10 ${
                  confirmPwd.length > 0 && confirmPwd !== nextPwd ? 'border-[var(--status-danger-fg)]' : ''
                }`}
              />
              <button
                type="button"
                aria-label={showConfirmPwd ? authCopy.hidePasswordAria : authCopy.showPasswordAria}
                onClick={() => setShowConfirmPwd(v => !v)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full inline-flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)] cursor-pointer transition-colors"
              >
                <Icon name={showConfirmPwd ? 'eye-off' : 'eye'} size={15} />
              </button>
            </div>
            {confirmPwd.length > 0 && (
              <div
                role="status"
                aria-live="polite"
                className={`flex items-center gap-1 text-[12px] ${
                  confirmPwd === nextPwd ? 'text-[var(--status-success-fg)]' : 'text-[var(--status-danger-fg)]'
                }`}
              >
                <Icon name={confirmPwd === nextPwd ? 'check' : 'x'} size={12.5} className="shrink-0" />
                <span>{confirmPwd === nextPwd ? authCopy.pwdMatchOk : authCopy.errPasswordMismatch}</span>
              </div>
            )}
          </div>
        </div>
      </Dialog>
    </PageShell>
  )
}
