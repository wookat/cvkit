// 账号与会员中心：Z Account 身份、实时会员权益、ZAL-* 官方兑换码、个人 MCP API Token、本地 JSON 备份与恢复
import { useEffect, useState } from 'react'
import { api } from '../../core/api/client'
import { useAuth } from '../../core/auth'
import { localStore } from '../../core/localStore'
import { useFeedback } from '../../components/Feedback'

const TIER_LABEL: Record<string, string> = { free: '免费版', pro: 'Pro 会员', max: 'Max 会员' }

function LocalBackupCard({ onLocalChanged }: { onLocalChanged?: () => void }) {
  const { toast, confirm } = useFeedback()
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
      toast(`恢复成功：${res.masters} 个母库 / ${res.items} 条经历 / ${res.resumes} 份简历 / ${res.progress} 条投递`, 'success')
    } catch (e: any) {
      toast('恢复失败：' + String(e?.message || e), 'error')
    }
  }

  return (
    <div className="cv-card p-5 space-y-2.5 text-sm">
      <div className="font-semibold">本地数据备份与迁移（免登录可用）</div>
      <p className="text-xs cv-sub">
        当前浏览器本地存有：{sum.resumes} 份简历草稿 · {sum.items} 条母库经历 · {sum.progress} 条投递记录 · {sum.favorites} 个收藏。
        支持随时导出为 JSON 文件或在其他浏览器中一键恢复。
      </p>
      <div className="flex gap-2 flex-wrap pt-1">
        <button className="cv-btn cv-btn-ghost text-xs" onClick={handleExport}>
          导出本地 JSON 备份
        </button>
        <label className="cv-btn cv-btn-ghost text-xs cursor-pointer">
          从 JSON 备份恢复
          <input
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={async e => {
              const f = e.target.files?.[0]
              if (f) await handleImport(f)
              e.target.value = ''
            }}
          />
        </label>
      </div>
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

  const [tokens, setTokens] = useState<Array<{ id: string; name: string; prefix: string; lastUsedAt: number | null; createdAt: number }>>([])
  const [tokName, setTokName] = useState('')
  const [createdToken, setCreatedToken] = useState('')
  const [copied, setCopied] = useState('')

  const loadTokens = () => {
    if (isAuthed) api.mcpTokens().then(setTokens).catch(() => {})
  }

  useEffect(() => {
    if (isAuthed) {
      refreshMe()
      loadTokens()
    }
  }, [isAuthed])

  if (!isAuthed || !me) {
    return (
      <div className="p-6 max-w-4xl mx-auto space-y-6">
        <div className="cv-card p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold">登录 Zalize 账号中心</h2>
            <p className="text-xs cv-sub mt-1">
              当前处于免登录本地模式。登录 Zalize 统一账号后，本地草稿可一键同步上云，并解锁 AI 润色/JD 成稿、公开分享与 MCP 接入。
            </p>
          </div>
          <button className="cv-btn cv-btn-primary shrink-0" onClick={() => login()}>
            登录 / 注册 Zalize 账号 →
          </button>
        </div>

        <LocalBackupCard onLocalChanged={onLocalChanged} />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
          <div className="cv-card p-5 space-y-2">
            <div className="font-semibold">免费版（Free）</div>
            <ul className="text-xs cv-sub space-y-1.5">
              <li>• 免登录本地无限草稿 + 114 套模板全免费</li>
              <li>• 登录后云端同步最多 3 份简历</li>
              <li>• 初始 10 次 AI + 每日签到领 +3 次</li>
              <li>• PDF / PNG / Markdown 导出（带轻水印）</li>
            </ul>
          </div>
          <div className="cv-card p-5 space-y-2 border-[var(--cv-brand)]">
            <div className="font-semibold text-[var(--cv-brand)]">Pro 会员</div>
            <ul className="text-xs cv-sub space-y-1.5">
              <li>• 云端同步最多 20 份简历</li>
              <li>• AI 润色 / 评分 / 按 JD 成稿无限次</li>
              <li>• 云端 PDF / PNG 与打印导出无水印</li>
              <li>• 与 Zalize 账户中心权益互通</li>
            </ul>
          </div>
          <div className="cv-card p-5 space-y-2">
            <div className="font-semibold">Max 会员</div>
            <ul className="text-xs cv-sub space-y-1.5">
              <li>• 云端简历份数不限</li>
              <li>• AI 能力与批量海投无限次</li>
              <li>• 全部导出无水印 + MCP 完整闭环</li>
              <li>• 支持官方兑换码 `ZAL-*` 激活</li>
            </ul>
          </div>
        </div>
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
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h2 className="text-lg font-semibold">账号与会员</h2>
        <div className="flex gap-2">
          <a
            href="https://account.zalize.com/"
            target="_blank"
            rel="noreferrer"
            className="cv-btn cv-btn-ghost text-xs"
          >
            前往 Z Account 管理中心 ↗
          </a>
          <button className="cv-btn cv-btn-ghost text-xs text-red-500" onClick={() => logout()}>
            退出登录
          </button>
        </div>
      </div>

      {/* 身份与实时权益卡片 */}
      <div className="cv-card p-5 space-y-3 text-sm">
        <div className="flex items-center gap-3 flex-wrap">
          <div className="w-10 h-10 rounded-full flex items-center justify-center font-bold text-white" style={{ background: 'var(--cv-brand)' }}>
            {(me.name || me.email || 'U').slice(0, 1).toUpperCase()}
          </div>
          <div className="min-w-0">
            <div className="font-semibold flex items-center gap-2 flex-wrap">
              <span>{me.name || me.email}</span>
              <span className={`cv-chip ${me.isPro ? 'bg-emerald-100 text-emerald-700' : ''}`}>
                {TIER_LABEL[me.tier] || me.tier}
              </span>
              {me.isLifetime && <span className="cv-chip bg-amber-100 text-amber-800">终身有效</span>}
              {!me.isLifetime && me.expiresAt && (
                <span className="text-xs cv-sub">至 {new Date(me.expiresAt).toLocaleDateString()}</span>
              )}
            </div>
            <div className="text-xs cv-sub">{me.email}</div>
          </div>
          <button
            className="cv-btn cv-btn-ghost text-xs ml-auto"
            onClick={async () => {
              await refreshMe({ forceToken: true })
              toast('已刷新最新权益', 'success')
            }}
          >
            刷新权益
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-[var(--cv-line)] text-xs">
          <div>
            <div className="cv-sub">云端简历</div>
            <div className="font-semibold text-base mt-0.5">
              {me.resumeCount} / {me.cvQuota === -1 ? '∞' : me.cvQuota}
            </div>
          </div>
          <div>
            <div className="cv-sub">AI 剩余次数</div>
            <div className="font-semibold text-base mt-0.5">{me.isPro ? '∞' : me.aiCredits}</div>
          </div>
          <div>
            <div className="cv-sub">导出水印</div>
            <div className="font-semibold text-base mt-0.5">{me.isPro ? '无水印' : '轻水印'}</div>
          </div>
          <div>
            <div className="cv-sub">连续签到</div>
            <div className="font-semibold text-base mt-0.5">{me.streak} 天</div>
          </div>
        </div>

        {!me.isPro && (
          <div className="pt-1">
            <button
              className={`text-xs rounded-lg px-3.5 py-1.5 ${me.checkedToday ? 'bg-neutral-200 text-neutral-500 cursor-default' : 'bg-orange-500 text-white hover:bg-orange-600 cursor-pointer'}`}
              disabled={me.checkedToday}
              onClick={async () => {
                try {
                  const r = await api.checkin()
                  const text = r.first ? `签到成功 +3 AI 次数（连签 ${r.streak} 天）` : '今日已签过'
                  setMsg(text)
                  setErr('')
                  toast(text, 'success')
                  await refreshMe()
                } catch (e: any) {
                  setErr(String(e?.message || e))
                }
              }}
            >
              {me.checkedToday ? '今日已签到' : '每日签到 +3 AI 次数'}
            </button>
          </div>
        )}
      </div>

      {/* Z Account 官方兑换码 */}
      <div className="cv-card p-5 space-y-2.5 text-sm">
        <div className="font-semibold">兑换会员码（Z Account）</div>
        <p className="text-xs cv-sub">输入 Z Account 颁发的会员兑换码（如 `ZAL-XXXX-XXXX-XXXX`），兑换后秒级生效。</p>
        <div className="flex gap-2 items-center flex-wrap">
          <input
            aria-label="会员兑换码"
            className="cv-input flex-1 min-w-[220px] font-mono uppercase"
            placeholder="ZAL-XXXX-XXXX-XXXX"
            value={code}
            onChange={e => setCode(e.target.value)}
          />
          <button
            className="cv-btn cv-btn-primary"
            disabled={busy || !code.trim()}
            onClick={async () => {
              setBusy(true)
              setMsg('')
              setErr('')
              try {
                const res = await redeemCode(code.trim())
                setCode('')
                const okMsg = `兑换成功：已激活 ${res.granted.planCode}（${TIER_LABEL[res.granted.tier] || res.granted.tier}）`
                setMsg(okMsg)
                toast(okMsg, 'success')
              } catch (e: any) {
                setErr('兑换失败：' + String(e?.message || e))
              }
              setBusy(false)
            }}
          >
            {busy ? '兑换中…' : '立即兑换'}
          </button>
        </div>
        {msg && <div className="text-xs text-emerald-600">{msg}</div>}
        {err && <div className="text-xs text-red-500">{err}</div>}
      </div>

      {/* 本地数据备份与恢复 */}
      <LocalBackupCard onLocalChanged={onLocalChanged} />

      {/* 个人 MCP API Token 管理 */}
      <div className="cv-card p-5 space-y-3 text-sm">
        <div>
          <div className="font-semibold">个人 MCP API 令牌（AI Agent 直连）</div>
          <p className="text-xs cv-sub mt-0.5">
            供 Cursor、Claude、Codex、Antigravity 等 MCP 客户端直连 `https://codecv.zalize.com/api/mcp`。令牌仅在创建时展示一次，请妥善保管。
          </p>
        </div>

        <div className="flex gap-2 items-center flex-wrap">
          <input
            aria-label="MCP 令牌名称"
            className="cv-input flex-1 min-w-[180px]"
            placeholder="令牌备注（如 Cursor / Antigravity）"
            value={tokName}
            onChange={e => setTokName(e.target.value)}
          />
          <button
            className="cv-btn cv-btn-primary"
            onClick={async () => {
              try {
                const res = await api.createMcpToken(tokName.trim() || '我的 MCP 令牌')
                setCreatedToken(res.token)
                setTokName('')
                toast('已生成新的 MCP 令牌', 'success')
                loadTokens()
              } catch (e: any) {
                setErr(String(e?.message || e))
              }
            }}
          >
            + 生成新令牌
          </button>
        </div>

        {createdToken && (
          <div className="border border-emerald-200 bg-emerald-50/70 rounded-lg p-3 space-y-2 text-xs">
            <div className="font-semibold text-emerald-800">新令牌已生成（关闭页面后无法再次查看完整密钥）：</div>
            <div className="flex gap-2 items-center">
              <code className="flex-1 bg-white border rounded px-2 py-1 font-mono break-all text-neutral-900">{createdToken}</code>
              <button
                className="cv-btn cv-btn-primary text-xs shrink-0"
                onClick={async () => {
                  await navigator.clipboard.writeText(createdToken).catch(() => {})
                  setCopied('tok')
                  toast('令牌已复制', 'success')
                  setTimeout(() => setCopied(''), 2000)
                }}
              >
                {copied === 'tok' ? '已复制' : '复制令牌'}
              </button>
            </div>
          </div>
        )}

        {tokens.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-xs border">
              <thead>
                <tr className="bg-neutral-50">
                  <th className="p-2 text-left">名称</th>
                  <th className="p-2 text-left">前缀</th>
                  <th className="p-2">最近使用</th>
                  <th className="p-2">创建时间</th>
                  <th className="p-2">操作</th>
                </tr>
              </thead>
              <tbody>
                {tokens.map(t => (
                  <tr key={t.id} className="border-t">
                    <td className="p-2 font-medium">{t.name}</td>
                    <td className="p-2 font-mono">{t.prefix}…</td>
                    <td className="p-2 text-center cv-sub">{t.lastUsedAt ? new Date(t.lastUsedAt).toLocaleString() : '未使用'}</td>
                    <td className="p-2 text-center cv-sub">{new Date(t.createdAt).toLocaleDateString()}</td>
                    <td className="p-2 text-center">
                      <button
                        className="text-red-500 hover:underline cursor-pointer"
                        onClick={async () => {
                          const ok = await confirm(`确认吊销 MCP 令牌「${t.name}」？使用该令牌的客户端将立即失去访问权限。`, {
                            title: '吊销令牌',
                            danger: true,
                          })
                          if (!ok) return
                          await api.deleteMcpToken(t.id)
                          toast('令牌已吊销')
                          loadTokens()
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
          <summary className="cursor-pointer font-medium cv-sub">查看 MCP 客户端配置 JSON</summary>
          <div className="mt-2 relative">
            <pre className="bg-neutral-50 border rounded-lg p-3 overflow-x-auto font-mono text-[11px]">{mcpSnippet}</pre>
            <button
              className="cv-btn cv-btn-ghost text-xs mt-1.5"
              onClick={async () => {
                await navigator.clipboard.writeText(mcpSnippet).catch(() => {})
                setCopied('json')
                toast('MCP JSON 配置已复制', 'success')
                setTimeout(() => setCopied(''), 2000)
              }}
            >
              {copied === 'json' ? '已复制配置' : '复制 JSON 配置'}
            </button>
          </div>
        </details>
      </div>
    </div>
  )
}
