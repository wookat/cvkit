// 编辑器 AI 助手面板：内嵌于右侧 Drawer（零投影扁平控件 + 评分后一键修复 + 访客引导登录）
import { useState } from 'react'
import { api, ApiError } from '../../core/api/client'
import { useAuth } from '../../core/auth'
import { Alert, Badge, Button, Input } from '../../design-system'

const ACTIONS = [
  ['gen', '生成'],
  ['perf', '润色'],
  ['proof', '校对'],
  ['score', '评分'],
  ['fix', '按评分修复'],
  ['fill', '补缺'],
  ['translate', '翻译'],
] as const

export default function AiPanel({
  md,
  onApply,
}: {
  md: string
  onApply: (md: string, mode: 'replace' | 'append') => void
  onClose?: () => void
}) {
  const { isAuthed, me, login, refreshMe } = useAuth()
  const [jd, setJd] = useState('')
  const [cmd, setCmd] = useState('')
  const [selectedModel, setSelectedModel] = useState('')
  const [busy, setBusy] = useState('')
  const [out, setOut] = useState('')
  const [err, setErr] = useState('')
  const [lastAction, setLastAction] = useState('')
  const [lastModel, setLastModel] = useState('')

  const aiInfo = me?.ai
  const models = aiInfo?.models ?? []
  const activeModel = selectedModel || aiInfo?.defaultModel || models[0]?.id || ''

  const run = async (action: string) => {
    setBusy(action)
    setErr('')
    if (action !== 'fix') setOut('')
    try {
      const arg =
        action === 'edit'
          ? cmd
          : action === 'fix'
            ? lastAction === 'score' && out
              ? out.slice(0, 2000)
              : jd
            : jd
      const res = await api.ai(action, md, arg, activeModel || undefined)
      setOut(res.text)
      setLastAction(action)
      setLastModel(res.model || activeModel)
      void refreshMe()
    } catch (e: unknown) {
      if (e instanceof ApiError && e.code === 'llm_not_configured') {
        setErr('站点暂未配置 AI 密钥（LLM_API_KEY），请联系管理员在 Cloudflare Pages Secrets 中配置。')
      } else {
        const msg = e instanceof Error ? e.message : String(e)
        setErr(`请求失败：${msg.slice(0, 120)}`)
      }
    } finally {
      setBusy('')
    }
  }

  return (
    <section aria-label="AI 助手" className="space-y-3">
      {isAuthed && me && (
        <div className="space-y-2">
          <div className="flex items-center justify-between px-3 py-2 rounded-[var(--radius-md)] bg-[var(--surface-subtle)] text-xs">
            <span className="text-[var(--ink-secondary)]">
              {aiInfo?.configured ? `${aiInfo.provider} 引擎` : '当前 AI 额度'}
            </span>
            <Badge tone={me.isPro ? 'accent' : 'neutral'}>
              {me.isPro ? 'Pro 无限次' : `剩余 ${me.aiCredits} 次`}
            </Badge>
          </div>
          {models.length > 1 && (
            <div className="grid grid-cols-2 gap-1 p-0.5 rounded-[var(--radius-md)] bg-[var(--surface-subtle)] border border-[var(--border-default)]">
              {models.map(m => {
                const active = activeModel === m.id
                return (
                  <button
                    key={m.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSelectedModel(m.id)}
                    className={`h-7 px-2 rounded-[5px] text-[11.5px] font-medium cursor-pointer transition-colors truncate ${
                      active
                        ? 'bg-[var(--surface-card)] text-[var(--accent-fg)] border border-[var(--brand-ring)]'
                        : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    {m.label}
                  </button>
                )
              })}
            </div>
          )}
        </div>
      )}

      {!isAuthed ? (
        <div className="space-y-3 py-1">
          <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">
            登录 Zalize 账号即可使用 AI 润色、简历评分、按评分一键修复、补缺与翻译（新用户立享 10 次免费额度，每日签到再领 +3 次）。
          </p>
          <Button variant="primary" size="md" iconRight="arrow-right" className="w-full" onClick={() => login()}>
            登录 Zalize 账号使用 AI
          </Button>
        </div>
      ) : (
        <>
          <Input
            aria-label="目标岗位 JD 或翻译目标语言"
            placeholder="目标岗位 JD（生成 / 翻译语言可选）"
            value={jd}
            onChange={e => setJd(e.target.value)}
          />
          <div className="flex gap-2">
            <Input
              aria-label="一句话改稿指令"
              wrapperClassName="flex-1"
              placeholder="说句话就改：如「项目突出高并发指标」"
              value={cmd}
              onChange={e => setCmd(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter' && cmd.trim() && !busy) void run('edit')
              }}
            />
            <Button
              variant="primary"
              size="md"
              loading={busy === 'edit'}
              disabled={Boolean(busy) || !cmd.trim()}
              onClick={() => void run('edit')}
            >
              改稿
            </Button>
          </div>
          <div className="flex gap-1.5 flex-wrap">
            {ACTIONS.map(([act, label]) => (
              <Button
                key={act}
                variant="secondary"
                size="sm"
                loading={busy === act}
                disabled={Boolean(busy)}
                onClick={() => void run(act)}
              >
                {label}
              </Button>
            ))}
          </div>

          {err && <Alert tone="danger">{err}</Alert>}

          {out && (
            <div className="space-y-2.5">
              {lastModel && (
                <div className="text-[10.5px] text-[var(--ink-muted)] font-studio-mono">
                  模型：{models.find(m => m.id === lastModel)?.label ?? lastModel}
                </div>
              )}
              <pre className="whitespace-pre-wrap rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-subtle)] p-3 text-xs leading-relaxed max-h-64 overflow-auto font-studio-mono text-[var(--ink-primary)]">
                {out}
              </pre>
              {lastAction === 'score' ? (
                <Button
                  variant="accent"
                  size="sm"
                  icon="wand"
                  loading={busy === 'fix'}
                  disabled={Boolean(busy)}
                  onClick={() => void run('fix')}
                >
                  按此评分一键修复
                </Button>
              ) : (
                <div className="flex items-center gap-2">
                  <Button variant="primary" size="sm" onClick={() => onApply(out, 'replace')}>
                    替换全文
                  </Button>
                  <Button variant="secondary" size="sm" onClick={() => onApply(out, 'append')}>
                    追加到末尾
                  </Button>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </section>
  )
}
