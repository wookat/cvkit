// AI 对话式建库：访谈官多轮提问 → 结构化条目 + 多版本 → 一键入大简历（Figma Studio UI3 原语与零 any）
import { useRef, useState } from 'react'
import { useFeedback } from '../../components/Feedback'
import { api, ApiError, type ChatStructuredItem } from '../../core/api/client'
import { useAuth } from '../../core/auth'
import { navigate } from '../../core/router'
import { useRepo } from '../../core/useRepo'
import { Alert, Button, Card, Icon } from '../../design-system'

interface Msg {
  role: 'user' | 'assistant'
  content: string
}

export default function BuilderChat({
  masterId,
  onDone,
  onRequireLogin,
}: {
  masterId: string
  onDone: () => void
  onRequireLogin?: (reason: string) => void
}) {
  const { isAuthed } = useAuth()
  const repo = useRepo()
  const { toast } = useFeedback()

  const [msgs, setMsgs] = useState<Msg[]>([
    {
      role: 'assistant',
      content: '你好，我来帮你梳理大简历母库。先聊聊你的教育背景吧？（学校 / 专业 / 学历 / 时间）',
    },
  ])
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [items, setItems] = useState<ChatStructuredItem[] | null>(null)
  const [saved, setSaved] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)

  const send = async () => {
    if (!isAuthed) {
      onRequireLogin?.('AI 访谈建库需要调用云端大模型，请先登录 Zalize 账号。')
      return
    }
    const text = input.trim()
    if (!text || busy) return
    const next: Msg[] = [...msgs, { role: 'user', content: text }]
    setMsgs(next)
    setInput('')
    setBusy(true)
    try {
      const r = await api.masterChat(next)
      setMsgs([...next, { role: 'assistant', content: r.reply }])
      if (r.items?.length) setItems(r.items)
    } catch (e: unknown) {
      const hint =
        e instanceof ApiError && e.code === 'llm_not_configured'
          ? '服务端尚未配置 AI 密钥（LLM_API_KEY），请联系管理员。'
          : `出了点问题：${(e instanceof Error ? e.message : String(e)).slice(0, 80)}`
      setMsgs([...next, { role: 'assistant', content: hint }])
    } finally {
      setBusy(false)
      inputRef.current?.focus()
    }
  }

  const commit = async () => {
    if (!items || !masterId) return
    setSaved(0)
    try {
      for (const it of items) {
        const row = await repo.createItem(masterId, {
          section: it.section || 'other',
          title: it.title || '未命名',
        })
        const vars = it.variants?.length ? it.variants : [{ label: '默认', contentMd: '-' }]
        for (const v of vars) {
          await repo.createVariant(row.id, { label: v.label || '默认', contentMd: v.contentMd || '-' })
        }
        setSaved(n => n + 1)
      }
      toast(`已入库 ${items.length} 条经历`, 'success')
      setItems(null)
      onDone()
    } catch (e: unknown) {
      setSaved(0)
      toast(`写入母库失败：${e instanceof Error ? e.message : String(e)}`, 'error')
    }
  }

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-5 flex flex-col h-[calc(100vh-116px)] md:h-[calc(100vh-76px)] gap-3">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          <Icon name="sparkles" size={18} className="text-[var(--accent-fg)]" />
          <h1 className="font-bold text-xl text-[var(--ink-primary)]">AI 访谈建库</h1>
        </div>
        <Button
          variant="accent"
          size="sm"
          icon="sparkles"
          onClick={() => navigate({ page: 'editor', templateId: 'fg_26_cn_tech_senior', openAi: true })}
        >
          直接进入画布与 AI Agent 对话成稿 →
        </Button>
      </div>

      <Card padding="md" className="flex-1 min-h-0 overflow-auto space-y-3">
        {msgs.map((m, i) => (
          <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div
              className={`max-w-[82%] rounded-[var(--radius-lg)] px-3.5 py-2.5 text-[13px] leading-relaxed whitespace-pre-wrap ${
                m.role === 'user'
                  ? 'bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)]'
                  : 'bg-[var(--surface-subtle)] text-[var(--ink-primary)] border border-[var(--border-default)]'
              }`}
            >
              {m.content}
            </div>
          </div>
        ))}
        {busy && <div className="text-xs text-[var(--ink-muted)]">AI 正在整理问题…</div>}
      </Card>

      {items && (
        <Alert
          tone="success"
          title={`已整理出 ${items.length} 条经历（共 ${items.reduce((n, i) => n + (i.variants?.length || 1), 0)} 个版本）`}
          action={
            <Button variant="primary" size="sm" onClick={() => void commit()}>
              {saved ? `已入库 ${saved}…` : '一键写入母库'}
            </Button>
          }
        >
          {items.map(i => i.title).join('、')}
        </Alert>
      )}

      <div className="flex gap-2">
        <div className="flex-1">
          <input
            ref={inputRef}
            aria-label="回答 AI 访谈问题"
            placeholder="回答 AI 的问题，按 Enter 发送…"
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter') void send()
            }}
            className="w-full h-10 px-3 rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--surface-card)] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] text-[13px] focus:outline-none focus:border-[var(--accent-fg)] focus:ring-2 focus:ring-[var(--accent-soft)]"
          />
        </div>
        <Button variant="primary" size="md" loading={busy} disabled={!input.trim()} onClick={() => void send()}>
          发送
        </Button>
      </div>
    </div>
  )
}
