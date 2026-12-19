// 账号与会员中心：Warm Paper Atelier 权益矩阵、当前方案徽章、无裸反引号 ZAL-* 兑换、本地 JSON 备份与 MCP 令牌管理
import { useCallback, useEffect, useRef, useState } from 'react'
import type { McpTokenMeta } from '../../../../shared/types'
import { useFeedback } from '../../components/Feedback'
import { api } from '../../core/api/client'
import { useAuth } from '../../core/auth'
import { localStore } from '../../core/localStore'
import { Alert, Badge, Button, Card, Icon, Input } from '../../design-system'

const TIER_LABEL: Readonly<Record<string, string>> = {
  free: '免费版',
  pro: 'Pro 会员',
  max: 'Max 会员',
}

const TIERS = [
  {
    key: 'free',
    name: '免费版 Free',
    tagline: '免登录即写 · 长期可用',
    highlight: false,
    items: [
      '免登录本地无限草稿 + 114 套皮肤全免费',
      '登录后云端同步最多 3 份简历',
      '初始 10 次 AI + 每日签到再领 +3 次',
      'PDF / PNG / Markdown 导出（带轻水印）',
    ],
  },
  {
    key: 'pro',
    name: 'Pro 会员',
    tagline: '经 Z Account 权益 / 官方兑换码激活',
    highlight: true,
    items: [
      '云端同步最多 20 份简历，多端漫游',
      'AI 润色 / 评分 / 按 JD 成稿无限次',
      '云端高清 PDF / PNG 与浏览器打印全无水印',
      'Zalize 账户中心跨产品权益互通',
    ],
  },
  {
    key: 'max',
    name: 'Max 会员',
    tagline: '经 Z Account 权益 / 官方兑换码激活',
    highlight: false,
    items: [
      '云端简历份数不限，海投无上限',
      'AI 定制与批量海投全部无限次',
      '全部导出无水印 + MCP Agent 完整闭环',
      '支持官方 ZAL-* 兑换码秒级激活',
    ],
  },
] as const

async function copySafe(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}

function LocalBackupCard({ onLocalChanged }: { onLocalChanged?: () => void }) {
  const { toast, confirm } = useFeedback()
  const fileRef = useRef<HTMLInputElement>(null)
  const sum = localStore.summary()

  const handleExport = () => {
    const json = localStore.exportBackup()
    const blob = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `cvkit-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    toast('本地 JSON 备份已下载', 'success')
  }

  const handleImport = async (f: File) => {
    const ok = await confirm(
      '从 JSON 备份恢复将覆盖当前浏览器中的本地草稿（不会删除已同步到云端的数据）。确认继续？',
      { title: '恢复本地备份' },
    )
    if (!ok) return
    try {
      const text = await f.text()
      const res = localStore.importBackup(text)
      onLocalChanged?.()
      toast(
        `恢复成功：${res.masters} 个母库 / ${res.items} 条经历 / ${res.resumes} 份简历 / ${res.progress} 条投递`,
        'success',
      )
    } catch (e: unknown) {
      toast(`恢复失败：${e instanceof Error ? e.message : String(e)}`, 'error')
    }
  }

  return (
    <Card padding="lg" className="space-y-3 border-[var(--border-strong)]">
      <input
        ref={fileRef}
        type="file"
        accept=".json,application/json"
        className="hidden"
        onChange={async e => {
          const f = e.target.files?.[0]
          if (f) await handleImport(f)
          e.target.value = ''
        }}
      />
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Icon name="shield" size={16} className="text-[var(--accent-fg)]" />
            <h2 className="text-sm font-semibold text-[var(--ink-primary)]">本地数据备份与迁移</h2>
            <Badge tone="success">免登录可用</Badge>
          </div>
          <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">
            当前浏览器本地存有 {sum.resumes} 份简历草稿 · {sum.items} 条母库经历 · {sum.progress} 条投递记录 ·{' '}
            {sum.favorites} 个收藏。随时可导出完整 JSON 备份或跨浏览器一键恢复。
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <Button variant="primary" size="sm" icon="download" onClick={handleExport}>
            导出 JSON 备份
          </Button>
          <Button variant="secondary" size="sm" icon="upload" onClick={() => fileRef.current?.click()}>
            从 JSON 恢复
          </Button>
        </div>
      </div>
    </Card>
  )
}

function TierMatrix({ currentTier }: { currentTier?: string }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {TIERS.map(t => {
        const isCurrent = currentTier === t.key
        return (
          <Card
            key={t.key}
            padding="lg"
            className={`space-y-3 flex flex-col ${
              t.highlight ? 'border-[var(--accent-fg)] ring-1 ring-[var(--accent-soft)]' : ''
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-[var(--ink-primary)]">{t.name}</h3>
              {isCurrent ? (
                <Badge tone="success">当前方案</Badge>
              ) : t.highlight ? (
                <Badge tone="accent">推荐</Badge>
              ) : null}
            </div>
            <p className="text-[11px] text-[var(--ink-muted)]">{t.tagline}</p>
            <ul className="space-y-2 text-xs text-[var(--ink-secondary)] pt-1">
              {t.items.map(line => (
                <li key={line} className="flex items-start gap-2">
                  <Icon name="check" size={14} className="text-[var(--accent-fg)] mt-0.5" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </Card>
        )
      })}
    </div>
  )
}

export default function AccountPage({ onLocalChanged }: { onLocalChanged?: () => void }) {
  const { isAuthed, me, login, logout, refreshMe, redeemCode } = useAuth()
  const { toast, confirm } = useFeedback()
  const [code, setCode] = useState('')
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  const [tokens, setTokens] = useState<McpTokenMeta[]>([])
  const [tokName, setTokName] = useState('')
  const [createdToken, setCreatedToken] = useState('')
  const [copied, setCopied] = useState('')

  const loadTokens = useCallback(() => {
    if (isAuthed) api.mcpTokens().then(setTokens).catch(() => {})
  }, [isAuthed])

  useEffect(() => {
    if (isAuthed) {
      void refreshMe()
      loadTokens()
    }
  }, [isAuthed, refreshMe, loadTokens])

  if (!isAuthed || !me) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-5 sm:py-6 space-y-6">
        <h1 className="font-atelier-serif font-bold text-xl sm:text-2xl text-[var(--ink-primary)] tracking-tight">
          账号与会员方案
        </h1>

        <Card padding="lg" className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-semibold text-[var(--ink-primary)]">登录 Zalize 统一账号中心</h2>
              <Badge tone="neutral">当前：本地免登录</Badge>
            </div>
            <p className="text-xs text-[var(--ink-secondary)] leading-relaxed max-w-xl">
              登录后你的本地简历草稿会自动保留，并支持一键云端同步、AI 润色与 JD 成稿、公开分享链接、MCP 接入以及{' '}
              <code className="font-atelier-mono px-1.5 py-0.5 rounded bg-[var(--surface-subtle)] text-[var(--ink-primary)]">
                ZAL-*
              </code>{' '}
              官方兑换码激活。
            </p>
          </div>
          <Button variant="primary" size="md" iconRight="arrow-right" className="shrink-0" onClick={() => login()}>
            登录 / 兑换会员码
          </Button>
        </Card>

        <LocalBackupCard onLocalChanged={onLocalChanged} />
        <TierMatrix currentTier="free" />
      </div>
    )
  }

  const mcpSnippet = JSON.stringify(
    {
      mcpServers: {
        cvkit: {
          url: `${location.origin}/api/mcp`,
          headers: { Authorization: `Bearer ${createdToken || 'cvk_REPLACE_WITH_YOUR_TOKEN'}` },
        },
      },
    },
    null,
    2,
  )

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-5 sm:py-6 space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="font-atelier-serif font-bold text-xl sm:text-2xl text-[var(--ink-primary)] tracking-tight">
          账号与会员
        </h1>
        <div className="flex items-center gap-2">
          <a
            href="https://account.zalize.com/"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--surface-card)] text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)] transition-colors"
          >
            <span>Z Account 中心</span>
            <Icon name="external-link" size={12} />
          </a>
          <Button
            variant="ghost"
            size="sm"
            icon="log-out"
            className="text-[var(--status-danger-fg)] hover:bg-[var(--status-danger-bg)]"
            onClick={() => logout()}
          >
            退出登录
          </Button>
        </div>
      </div>

      {/* 身份与实时权益卡片 */}
      <Card padding="lg" className="space-y-4">
        <div className="flex items-center gap-3 flex-wrap">
          <div className="w-11 h-11 rounded-full flex items-center justify-center font-bold text-base bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)] shrink-0">
            {(me.name || me.email || 'Z').slice(0, 1).toUpperCase()}
          </div>
          <div className="min-w-0">
            <div className="font-semibold text-sm flex items-center gap-2 flex-wrap">
              <span>{me.name || me.email}</span>
              <Badge tone={me.isPro ? 'success' : 'neutral'}>{TIER_LABEL[me.tier] || me.tier}</Badge>
              {me.isLifetime && <Badge tone="warning">终身有效</Badge>}
              {!me.isLifetime && me.expiresAt && (
                <span className="text-xs text-[var(--ink-muted)]">
                  有效期至 {new Date(me.expiresAt).toLocaleDateString()}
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
              toast('已刷新最新权益', 'success')
            }}
          >
            刷新权益
          </Button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-[var(--border-default)]">
          <div className="rounded-[var(--radius-md)] bg-[var(--surface-canvas)] p-3">
            <div className="text-xs text-[var(--ink-muted)]">云端简历</div>
            <div className="font-semibold text-lg mt-0.5">
              {me.resumeCount} / {me.cvQuota === -1 ? '不限' : me.cvQuota}
            </div>
          </div>
          <div className="rounded-[var(--radius-md)] bg-[var(--surface-canvas)] p-3">
            <div className="text-xs text-[var(--ink-muted)]">AI 剩余次数</div>
            <div className="font-semibold text-lg mt-0.5">{me.isPro ? '无限' : me.aiCredits}</div>
          </div>
          <div className="rounded-[var(--radius-md)] bg-[var(--surface-canvas)] p-3">
            <div className="text-xs text-[var(--ink-muted)]">导出水印</div>
            <div className="font-semibold text-lg mt-0.5">{me.isPro ? '无水印' : '轻水印'}</div>
          </div>
          <div className="rounded-[var(--radius-md)] bg-[var(--surface-canvas)] p-3">
            <div className="text-xs text-[var(--ink-muted)]">连续签到</div>
            <div className="font-semibold text-lg mt-0.5">{me.streak} 天</div>
          </div>
        </div>

        {!me.isPro && (
          <div className="pt-1">
            <Button
              variant={me.checkedToday ? 'secondary' : 'accent'}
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
              {me.checkedToday ? '今日已签到' : '每日签到领取 +3 AI 次数'}
            </Button>
          </div>
        )}
      </Card>

      {/* Z Account 官方兑换码（无原始反引号） */}
      <Card padding="lg" className="space-y-3">
        <div className="flex items-center gap-2">
          <Icon name="key" size={16} className="text-[var(--accent-fg)]" />
          <h2 className="text-sm font-semibold">兑换会员码（Z Account）</h2>
        </div>
        <p className="text-xs text-[var(--ink-secondary)]">
          输入 Z Account 颁发的官方会员兑换码（格式如{' '}
          <code className="font-atelier-mono px-1.5 py-0.5 rounded bg-[var(--surface-subtle)] text-[var(--ink-primary)]">
            ZAL-XXXX-XXXX-XXXX
          </code>
          ），验证后秒级生效。
        </p>
        <div className="flex gap-2 items-end flex-wrap">
          <Input
            aria-label="会员兑换码"
            wrapperClassName="flex-1 min-w-[220px]"
            className="font-atelier-mono uppercase"
            placeholder="ZAL-XXXX-XXXX-XXXX"
            value={code}
            onChange={e => setCode(e.target.value)}
          />
          <Button
            variant="primary"
            size="md"
            loading={busy}
            disabled={!code.trim()}
            onClick={async () => {
              setBusy(true)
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
                setBusy(false)
              }
            }}
          >
            立即兑换
          </Button>
        </div>
        {msg && <Alert tone="success">{msg}</Alert>}
        {err && <Alert tone="danger">{err}</Alert>}
      </Card>

      <TierMatrix currentTier={me.tier} />
      <LocalBackupCard onLocalChanged={onLocalChanged} />

      {/* 个人 MCP API Token 管理 */}
      <Card padding="lg" className="space-y-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Icon name="wand" size={16} className="text-[var(--accent-fg)]" />
            <h2 className="text-sm font-semibold">个人 MCP API 令牌（AI Agent 直连）</h2>
          </div>
          <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">
            供 Cursor、Antigravity、Claude、Codex 等客户端直连{' '}
            <code className="font-atelier-mono px-1.5 py-0.5 rounded bg-[var(--surface-subtle)] text-[var(--ink-primary)]">
              {location.origin}/api/mcp
            </code>
            。完整密钥仅在创建时展示一次。
          </p>
        </div>

        <div className="flex gap-2 items-end flex-wrap">
          <Input
            aria-label="MCP 令牌名称"
            wrapperClassName="flex-1 min-w-[180px]"
            placeholder="令牌备注（如 Cursor / Antigravity）"
            value={tokName}
            onChange={e => setTokName(e.target.value)}
          />
          <Button
            variant="primary"
            size="md"
            icon="plus"
            onClick={async () => {
              try {
                const res = await api.createMcpToken(tokName.trim() || '我的 MCP 令牌')
                setCreatedToken(res.token)
                setTokName('')
                toast('已生成新的 MCP 令牌', 'success')
                loadTokens()
              } catch (e: unknown) {
                setErr(e instanceof Error ? e.message : String(e))
              }
            }}
          >
            生成新令牌
          </Button>
        </div>

        {createdToken && (
          <Alert tone="success" title="新令牌已生成（关闭页面后无法再次查看完整密钥）">
            <div className="flex gap-2 items-center mt-2 flex-wrap">
              <code className="flex-1 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-card)] px-2.5 py-1.5 font-atelier-mono text-xs break-all text-[var(--ink-primary)]">
                {createdToken}
              </code>
              <Button
                variant="primary"
                size="sm"
                icon={copied === 'tok' ? 'check' : 'copy'}
                onClick={async () => {
                  const ok = await copySafe(createdToken)
                  if (ok) {
                    setCopied('tok')
                    toast('令牌已复制', 'success')
                    setTimeout(() => setCopied(''), 2000)
                  } else {
                    toast('无法访问剪贴板，请手动选中复制', 'error')
                  }
                }}
              >
                {copied === 'tok' ? '已复制' : '复制令牌'}
              </Button>
            </div>
          </Alert>
        )}

        {tokens.length > 0 && (
          <div className="overflow-x-auto rounded-[var(--radius-md)] border border-[var(--border-default)]">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--border-default)] bg-[var(--surface-subtle)] text-[var(--ink-secondary)]">
                  <th className="p-2.5 font-semibold">名称</th>
                  <th className="p-2.5 font-semibold">前缀</th>
                  <th className="p-2.5 font-semibold">最近使用</th>
                  <th className="p-2.5 font-semibold">创建时间</th>
                  <th className="p-2.5 font-semibold text-right">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-default)]">
                {tokens.map(t => (
                  <tr key={t.id}>
                    <td className="p-2.5 font-medium">{t.name}</td>
                    <td className="p-2.5 font-atelier-mono text-[var(--ink-secondary)]">{t.prefix}…</td>
                    <td className="p-2.5 text-[var(--ink-secondary)]">
                      {t.lastUsedAt ? new Date(t.lastUsedAt).toLocaleString() : '未使用'}
                    </td>
                    <td className="p-2.5 text-[var(--ink-muted)]">
                      {new Date(t.createdAt).toLocaleDateString()}
                    </td>
                    <td className="p-2.5 text-right">
                      <button
                        type="button"
                        className="text-[var(--status-danger-fg)] hover:underline cursor-pointer"
                        onClick={async () => {
                          const ok = await confirm(
                            `确认吊销 MCP 令牌「${t.name}」？使用该令牌的客户端将立即失去访问权限。`,
                            { title: '吊销令牌', danger: true },
                          )
                          if (!ok) return
                          try {
                            await api.deleteMcpToken(t.id)
                            toast('令牌已吊销')
                            loadTokens()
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

        <details className="text-xs">
          <summary className="cursor-pointer font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]">
            查看 MCP 客户端配置 JSON
          </summary>
          <div className="mt-2 space-y-2">
            <pre className="rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-canvas)] p-3 overflow-x-auto font-atelier-mono text-[11px] leading-relaxed">
              {mcpSnippet}
            </pre>
            <Button
              variant="secondary"
              size="sm"
              icon={copied === 'json' ? 'check' : 'copy'}
              onClick={async () => {
                const ok = await copySafe(mcpSnippet)
                if (ok) {
                  setCopied('json')
                  toast('MCP JSON 配置已复制', 'success')
                  setTimeout(() => setCopied(''), 2000)
                } else {
                  toast('无法访问剪贴板，请手动复制 JSON 配置', 'error')
                }
              }}
            >
              {copied === 'json' ? '已复制配置' : '复制 JSON 配置'}
            </Button>
          </div>
        </details>
      </Card>
    </div>
  )
}
