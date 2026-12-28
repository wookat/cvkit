// AI 对话式建库：访谈官多轮提问 → 结构化条目 + 多版本预览 → 一键入大简历（RichMarkdown 渲染 + IME 防误触 + 平板高度对齐）
import { useEffect, useRef, useState } from 'react'
import { detectRegionProfile, readEdgeGeoCountry } from '../../../../shared/localeRegion'
import { useFeedback } from '../../components/Feedback'
import RichMarkdown from '../../components/RichMarkdown'
import { api, ApiError, type ChatStructuredItem } from '../../core/api/client'
import { useAuth } from '../../core/auth'
import { useByokConfig } from '../../core/byok'
import { useI18n } from '../../core/i18n'
import { navigate } from '../../core/router'
import { useRepo } from '../../core/useRepo'
import { Alert, Badge, Button, Card, Icon } from '../../design-system'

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
  const { active: byokActive } = useByokConfig()
  const { locale } = useI18n()
  const isZh = locale === 'zh' || locale === 'zh-TW'
  const regionProfile = detectRegionProfile(
    typeof navigator !== 'undefined' ? navigator.language : '',
    locale,
    readEdgeGeoCountry(),
  )
  const repo = useRepo()
  const { toast } = useFeedback()

  const [msgs, setMsgs] = useState<Msg[]>([
    {
      role: 'assistant',
      content: isZh
        ? '你好，我来帮你梳理大简历母库。先聊聊你的**教育背景**吧？（学校 / 专业 / 学历 / 时间）'
        : "Hi! I'll help you build your Master CV through a quick interview. Let's start with your **Education** (University, Degree, Major & Graduation Year).",
    },
  ])
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [items, setItems] = useState<ChatStructuredItem[] | null>(null)
  const [previewOpen, setPreviewOpen] = useState(false)
  const [saved, setSaved] = useState(0)
  const [committing, setCommitting] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = listRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [msgs, busy])

  const send = async () => {
    if (!isAuthed && !byokActive) {
      onRequireLogin?.(
        isZh
          ? 'AI 访谈建库需要调用大模型，请登录领免费额度，或前往「账号与设置」自接模型（BYOK）。'
          : 'AI Interview Builder requires an AI model. Sign in for free credits, or connect your own API key (BYOK) in Account Settings.',
      )
      return
    }
    const text = input.trim()
    if (!text || busy) return
    const next: Msg[] = [...msgs, { role: 'user', content: text }]
    setMsgs(next)
    setInput('')
    setBusy(true)
    try {
      const r = await api.masterChat(next, { locale, regionCode: regionProfile.code })
      setMsgs([...next, { role: 'assistant', content: r.reply }])
      if (r.items?.length) setItems(r.items)
    } catch (e: unknown) {
      const hint =
        e instanceof ApiError && e.code === 'llm_not_configured'
          ? isZh
            ? '服务端暂未配置默认模型，可在「账号与设置 → 自接模型（BYOK）」接入自己的密钥继续使用。'
            : 'No default model configured on server. Add your own API key (BYOK) under Account Settings to continue.'
          : `${isZh ? '出了点问题：' : 'Something went wrong: '}${(e instanceof Error ? e.message : String(e)).slice(0, 80)}`
      setMsgs([...next, { role: 'assistant', content: hint }])
    } finally {
      setBusy(false)
      inputRef.current?.focus()
    }
  }

  const commit = async () => {
    if (!items || committing) return
    if (!masterId) {
      toast('请先创建或选择一份大简历母库后再写入', 'error')
      return
    }
    setCommitting(true)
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
      setPreviewOpen(false)
      onDone()
    } catch (e: unknown) {
      setSaved(0)
      toast(`写入母库失败：${e instanceof Error ? e.message : String(e)}`, 'error')
    } finally {
      setCommitting(false)
    }
  }

  return (
    <div className="max-w-[820px] mx-auto px-4 sm:px-6 py-5 flex flex-col h-[calc(100vh-116px)] lg:h-[calc(100vh-60px)] gap-3.5">
      <div className="flex items-center justify-between gap-2 flex-wrap pb-3 border-b border-[var(--border-default)]">
        <div className="flex items-center gap-2">
          <Icon name="sparkles" size={16} className="text-[var(--accent-fg)]" />
          <h1 className="font-semibold text-[20px] sm:text-[22px] tracking-normal text-[var(--ink-primary)]">
            {isZh ? 'AI 访谈建库' : 'AI Interview Builder'}
          </h1>
          <Button variant="ghost" size="sm" icon="key" onClick={() => navigate({ page: 'account' }, { hash: 'security' })}>
            {isZh ? '自接模型' : 'Own Key'}
          </Button>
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

      <Card padding="none" className="flex-1 min-h-0 flex flex-col overflow-hidden">
        <div ref={listRef} className="flex-1 min-h-0 overflow-y-auto p-5 space-y-3.5">
          {msgs.map((m, i) => (
            <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[84%] rounded-[var(--radius-lg)] px-4 py-2.5 text-[13px] leading-relaxed ${
                  m.role === 'user'
                    ? 'bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)] whitespace-pre-wrap'
                    : 'bg-[var(--surface-sky)] text-[var(--ink-primary)] border border-[var(--border-default)]'
                }`}
              >
                {m.role === 'user' ? m.content : <RichMarkdown text={m.content} />}
              </div>
            </div>
          ))}
          {busy && (
            <div className="flex items-center gap-1.5 text-[12px] text-[var(--ink-muted)]">
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-fg)] animate-pulse" />
              <span>AI 正在整理访谈内容…</span>
            </div>
          )}
        </div>
      </Card>

      {items && (
        <Alert
          tone="success"
          title={`已整理出 ${items.length} 条经历（共 ${items.reduce((n, i) => n + (i.variants?.length || 1), 0)} 个版本）`}
          action={
            <div className="flex items-center gap-1.5">
              <Button variant="secondary" size="sm" onClick={() => setPreviewOpen(v => !v)}>
                {previewOpen ? '收起预览' : '预览明细'}
              </Button>
              <Button
                variant="primary"
                size="sm"
                loading={committing}
                disabled={!masterId || committing}
                onClick={() => void commit()}
              >
                {committing ? `已入库 ${saved}/${items.length}…` : '一键写入母库'}
              </Button>
            </div>
          }
        >
          <div className="space-y-2">
            <div>{items.map(i => i.title).join('、')}</div>
            {previewOpen && (
              <div className="max-h-44 overflow-auto space-y-1.5 pt-1 border-t border-[var(--status-success-border)]/60">
                {items.map((it, idx) => (
                  <div
                    key={`${it.title}_${idx}`}
                    className="rounded-[var(--radius-sm)] bg-[var(--surface-card)] border border-[var(--border-default)] p-2 space-y-1"
                  >
                    <div className="flex items-center gap-1.5">
                      <Badge tone="neutral">{it.section || 'other'}</Badge>
                      <span className="text-[12px] font-semibold text-[var(--ink-primary)]">{it.title}</span>
                    </div>
                    {(it.variants ?? []).map((v, vi) => (
                      <div key={vi} className="text-[11px] text-[var(--ink-secondary)]">
                        <span className="font-medium text-[var(--accent-fg)]">[{v.label || '默认'}]</span>{' '}
                        {(v.contentMd ?? '').slice(0, 120)}
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            )}
          </div>
        </Alert>
      )}

      <div className="flex items-center gap-2">
        <div className="flex-1">
          <input
            ref={inputRef}
            aria-label="回答 AI 访谈问题"
            placeholder="回答 AI 的问题，按 Enter 发送…"
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault()
                void send()
              }
            }}
            className="w-full h-10 px-4 rounded-full border border-[var(--border-strong)] bg-[var(--surface-card)] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] text-[13px] focus:outline-none focus:border-[var(--accent-fg)] focus:ring-2 focus:ring-[var(--accent-soft)]"
          />
        </div>
        <Button
          variant="primary"
          size="lg"
          className="px-5 rounded-full shrink-0"
          loading={busy}
          disabled={!input.trim()}
          onClick={() => void send()}
        >
          发送
        </Button>
      </div>
    </div>
  )
}
