// 浏览器本地自接模型（BYOK）配置卡片与弹窗：支持主流服务商预设、HTTPS 校验、一键连通性测试与免登录即时启用
import { useEffect, useState } from 'react'
import type { ByokConfig, ByokPresetId } from '../../../shared/types'
import { api } from '../core/api/client'
import { BYOK_PRESETS, buildByokHeaders, isByokActive, useByokConfig } from '../core/byok'
import { Alert, Badge, Button, Card, Dialog, Icon, Input, Switch } from '../design-system'
import { useFeedback } from './Feedback'

function ByokFormBody({ compact = false, onSaved }: { compact?: boolean; onSaved?: () => void }) {
  const { config, active, save, clear } = useByokConfig()
  const { toast } = useFeedback()
  const [draft, setDraft] = useState<ByokConfig>(config)
  const [showKey, setShowKey] = useState(false)
  const [testing, setTesting] = useState(false)
  const [testResult, setTestResult] = useState<{ ok: boolean; msg: string } | null>(null)

  useEffect(() => {
    setDraft(config)
  }, [config])

  const selectPreset = (presetId: ByokPresetId) => {
    const p = BYOK_PRESETS.find(x => x.id === presetId)
    if (!p) return
    setTestResult(null)
    setDraft(prev => ({
      ...prev,
      preset: p.id,
      baseUrl: p.id === 'custom' ? prev.baseUrl : p.baseUrl,
      model: p.id === 'custom' ? prev.model : p.defaultModel,
    }))
  }

  const handleTest = async () => {
    const headers = buildByokHeaders(draft, { ignoreEnabled: true })
    if (!Object.keys(headers).length) {
      setTestResult({ ok: false, msg: '请填写合法的公网 HTTPS Base URL、API Key 与模型名称' })
      return
    }
    setTesting(true)
    setTestResult(null)
    try {
      const res = await api.testByok(headers)
      setTestResult({ ok: true, msg: `连通成功：${res.model}（耗时 ${res.latencyMs}ms）` })
      toast(`自接模型 ${res.model} 测试通过`, 'success')
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e)
      setTestResult({ ok: false, msg })
      toast(`测试失败：${msg}`, 'error')
    } finally {
      setTesting(false)
    }
  }

  const handleSave = () => {
    if (draft.enabled && !isByokActive(draft)) {
      setTestResult({ ok: false, msg: '启用自接模型前，请填写完整的 HTTPS Base URL、API Key 与模型名称' })
      return
    }
    save(draft)
    toast(draft.enabled ? `已启用自接模型：${draft.model.trim()}` : '已保存配置（当前未启用）', 'success')
    onSaved?.()
  }

  const handleClear = () => {
    clear()
    setTestResult(null)
    toast('已清除本地保存的 API Key 与自接模型配置')
  }

  const currentPreset = BYOK_PRESETS.find(p => p.id === draft.preset)

  return (
    <div className="space-y-3.5">
      <div className="flex items-start justify-between gap-2 flex-wrap">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2 flex-wrap">
            <Icon name="key" size={14} className="text-[var(--comp-fg)]" />
            <span className="text-[13.5px] font-semibold text-[var(--ink-primary)]">接入自己的 AI 模型（BYOK）</span>
            <Badge tone={active ? 'success' : 'neutral'}>
              {active ? `已生效 · ${config.model}` : '未启用（使用平台默认）'}
            </Badge>
          </div>
          {!compact && (
            <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">
              无需登录即可配置 OpenAI / DeepSeek / OpenRouter / Gemini / 硅基流动等任意兼容 HTTPS 端点；启用后网页简历 Agent、大简历 Agent 与口语整理全部走你的自有额度，不扣平台次数。
            </p>
          )}
        </div>
        <Switch
          checked={draft.enabled}
          onCheckedChange={v => setDraft(prev => ({ ...prev, enabled: v }))}
          label="启用自接模型"
        />
      </div>

      {/* 服务商快速预设 */}
      <div className="space-y-1.5">
        <div className="text-[11.5px] font-medium text-[var(--ink-secondary)]">选择服务商预设</div>
        <div className="flex items-center gap-1.5 flex-wrap">
          {BYOK_PRESETS.map(p => (
            <button
              key={p.id}
              type="button"
              onClick={() => selectPreset(p.id)}
              className={`h-7 px-2.5 rounded-[var(--radius-md)] border text-[12px] font-medium cursor-pointer transition-colors ${
                draft.preset === p.id
                  ? 'border-[var(--brand-ring)] bg-[var(--accent-soft)] text-[var(--accent-fg)]'
                  : 'border-[var(--border-default)] bg-[var(--surface-subtle)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
        {currentPreset && <p className="text-[11px] text-[var(--ink-muted)]">{currentPreset.hint}</p>}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <Input
          label="API Base URL（仅公网 HTTPS）"
          placeholder="https://api.openai.com/v1"
          value={draft.baseUrl}
          onChange={e => setDraft(prev => ({ ...prev, baseUrl: e.target.value }))}
          className="font-studio-mono text-xs"
        />
        <Input
          label="模型名称（Model ID）"
          placeholder="gpt-4o-mini / deepseek-chat / gemini-2.5-flash"
          value={draft.model}
          onChange={e => setDraft(prev => ({ ...prev, model: e.target.value }))}
          className="font-studio-mono text-xs"
        />
      </div>

      <div className="flex items-end gap-2">
        <Input
          label="API Key（仅保存在当前浏览器本地）"
          type={showKey ? 'text' : 'password'}
          autoComplete="off"
          placeholder="sk-..."
          value={draft.apiKey}
          onChange={e => setDraft(prev => ({ ...prev, apiKey: e.target.value }))}
          wrapperClassName="flex-1"
          className="font-studio-mono text-xs"
        />
        <Button
          variant="secondary"
          size="md"
          icon={showKey ? 'eye-off' : 'eye'}
          aria-label={showKey ? '隐藏 API Key' : '显示 API Key'}
          onClick={() => setShowKey(v => !v)}
        >
          {showKey ? '隐藏' : '查看'}
        </Button>
      </div>

      {testResult && (
        <Alert tone={testResult.ok ? 'success' : 'danger'}>{testResult.msg}</Alert>
      )}

      <div className="rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-subtle)]/50 px-3 py-2 text-[11.5px] text-[var(--ink-secondary)] flex items-start gap-2">
        <Icon name="shield" size={13} className="text-[var(--ink-muted)] shrink-0 mt-0.5" />
        <span>
          安全声明：你的 API Key 仅存储在当前浏览器 <code className="font-studio-mono">localStorage</code>，绝不写入 cvkit 数据库或日志；请求时仅通过 HTTPS 加密头临时透传至目标模型服务商。
        </span>
      </div>

      <div className="flex items-center justify-between gap-2 flex-wrap pt-1">
        <Button variant="ghost" size="sm" icon="trash" onClick={handleClear}>
          清除本地密钥
        </Button>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" icon="refresh" loading={testing} onClick={() => void handleTest()}>
            测试连通性
          </Button>
          <Button variant="primary" size="sm" icon="check" onClick={handleSave}>
            保存本地配置
          </Button>
        </div>
      </div>
    </div>
  )
}

export default function ByokSettingsCard() {
  return (
    <Card padding="lg">
      <ByokFormBody />
    </Card>
  )
}

export function ByokSettingsDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="自接 AI 模型配置（BYOK）"
      description="配置你自己的 OpenAI 兼容模型密钥，仅保存在当前浏览器本地，免扣平台额度。"
      size="lg"
    >
      <ByokFormBody compact onSaved={onClose} />
    </Dialog>
  )
}
