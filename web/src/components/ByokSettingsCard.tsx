// 浏览器本地自接模型（BYOK）配置卡片与弹窗：按语言区域优先排序服务商预设、HTTPS 校验、一键连通性测试与免登录即时启用
import { useEffect, useMemo, useState } from 'react'
import type { ByokConfig, ByokPresetId } from '../../../shared/types'
import { api } from '../core/api/client'
import {
  buildByokHeaders,
  defaultByokConfigForLocale,
  getByokPresetsForLocale,
  isByokActive,
  useByokConfig,
} from '../core/byok'
import { fmtEditor, getEditorCopy } from '../core/editorCopy'
import { useI18n } from '../core/i18n'
import { Alert, Badge, Button, Card, Combobox, Dialog, Icon, Input, Switch } from '../design-system'
import { useFeedback } from './Feedback'

function ByokFormBody({ compact = false, onSaved }: { compact?: boolean; onSaved?: () => void }) {
  const { locale } = useI18n()
  const ec = getEditorCopy(locale).byok
  const isZh = locale === 'zh' || locale === 'zh-TW'
  const presets = useMemo(() => getByokPresetsForLocale(locale), [locale])
  const { config, active, save, clear } = useByokConfig()
  const { toast } = useFeedback()
  const [draft, setDraft] = useState<ByokConfig>(() =>
    config.apiKey ? config : { ...defaultByokConfigForLocale(locale), enabled: config.enabled },
  )
  const [showKey, setShowKey] = useState(false)
  const [testing, setTesting] = useState(false)
  const [testResult, setTestResult] = useState<{ ok: boolean; msg: string } | null>(null)

  useEffect(() => {
    setDraft(config.apiKey ? config : { ...defaultByokConfigForLocale(locale), enabled: config.enabled })
  }, [config, locale])

  const selectPreset = (presetId: ByokPresetId) => {
    const p = presets.find(x => x.id === presetId)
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
      setTestResult({ ok: false, msg: ec.errInvalidConfig })
      return
    }
    setTesting(true)
    setTestResult(null)
    try {
      const res = await api.testByok(headers)
      setTestResult({ ok: true, msg: fmtEditor(ec.testOk, { model: res.model, ms: res.latencyMs }) })
      toast(fmtEditor(ec.testPassToast, { model: res.model }), 'success')
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e)
      setTestResult({ ok: false, msg })
      toast(fmtEditor(ec.testFailToast, { msg }), 'error')
    } finally {
      setTesting(false)
    }
  }

  const handleSave = () => {
    if (draft.enabled && !isByokActive(draft)) {
      setTestResult({ ok: false, msg: ec.errEnableIncomplete })
      return
    }
    save(draft)
    toast(
      draft.enabled ? fmtEditor(ec.savedEnabledToast, { model: draft.model.trim() }) : ec.savedDisabledToast,
      'success',
    )
    onSaved?.()
  }

  const handleClear = () => {
    clear()
    setTestResult(null)
    toast(ec.clearedToast)
  }

  const currentPreset = presets.find(p => p.id === draft.preset)

  return (
    <div className="space-y-3.5">
      <div className="flex items-start justify-between gap-2 flex-wrap">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2 flex-wrap">
            <Icon name="key" size={14} className="text-[var(--accent-fg)]" />
            <span className="text-[13.5px] font-semibold text-[var(--ink-primary)]">{ec.title}</span>
            <Badge tone={active ? 'success' : 'neutral'}>
              {active ? `${ec.activePrefix}${config.model}` : ec.offLabel}
            </Badge>
          </div>
          {!compact && <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">{ec.desc}</p>}
        </div>
        <Switch
          checked={draft.enabled}
          onCheckedChange={v => setDraft(prev => ({ ...prev, enabled: v }))}
          label={ec.enableSwitch}
        />
      </div>

      {/* 服务商快速预设（按地区自动排序与过滤） */}
      <div className="space-y-1.5">
        <div className="text-[11.5px] font-medium text-[var(--ink-secondary)]">{ec.providerPreset}</div>
        <div className="flex items-center gap-1.5 flex-wrap">
          {presets.map(p => (
            <button
              key={p.id}
              type="button"
              onClick={() => selectPreset(p.id)}
              className={`h-8 px-3 rounded-full text-[12px] font-medium cursor-pointer transition-colors ${
                draft.preset === p.id
                  ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)]'
                  : 'bg-[var(--surface-subtle)] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
              }`}
            >
              {isZh ? p.label : p.labelEn}
            </button>
          ))}
        </div>
        {currentPreset && (
          <p className="text-[11px] text-[var(--ink-muted)]">{isZh ? currentPreset.hint : currentPreset.hintEn}</p>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <Input
          label={ec.baseUrlLabel}
          placeholder="https://api.openai.com/v1"
          value={draft.baseUrl}
          onChange={e => setDraft(prev => ({ ...prev, baseUrl: e.target.value }))}
          className="font-studio-mono text-xs"
        />
        <div className="space-y-1.5">
          <Combobox
            label={ec.modelLabel}
            allowCustomValue
            placeholder="gpt-4o-mini / claude-3.5-sonnet / gemini-2.5-flash"
            value={draft.model}
            onValueChange={val => setDraft(prev => ({ ...prev, model: val }))}
            options={presets.flatMap(p =>
              p.suggestedModels.map(mid => ({ value: mid, label: mid, group: isZh ? p.label : p.labelEn })),
            )}
            className="font-studio-mono text-xs"
          />
          {currentPreset && currentPreset.suggestedModels.length > 0 && (
            <div className="flex items-center gap-1 flex-wrap">
              {currentPreset.suggestedModels.map(mid => (
                <button
                  key={mid}
                  type="button"
                  onClick={() => setDraft(prev => ({ ...prev, model: mid }))}
                  className={`px-2.5 py-0.5 rounded-full font-studio-mono text-[10.5px] cursor-pointer transition-colors ${
                    draft.model === mid
                      ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)] font-semibold'
                      : 'bg-[var(--surface-subtle)] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  {mid}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="flex items-end gap-2">
        <Input
          label={ec.apiKeyLabel}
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
          aria-label={showKey ? ec.hide : ec.show}
          onClick={() => setShowKey(v => !v)}
        >
          {showKey ? ec.hide : ec.show}
        </Button>
      </div>

      {testResult && <Alert tone={testResult.ok ? 'success' : 'danger'}>{testResult.msg}</Alert>}

      <div className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-sky)] px-3.5 py-2.5 text-[11.5px] text-[var(--ink-secondary)] flex items-start gap-2">
        <Icon name="shield" size={13} className="text-[var(--ink-muted)] shrink-0 mt-0.5" />
        <span>{ec.privacyNote}</span>
      </div>

      <div className="flex items-center justify-between gap-2 flex-wrap pt-1">
        <Button variant="ghost" size="sm" icon="trash" onClick={handleClear}>
          {ec.clearBtn}
        </Button>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" icon="refresh" loading={testing} onClick={() => void handleTest()}>
            {ec.testBtn}
          </Button>
          <Button variant="primary" size="sm" icon="check" onClick={handleSave}>
            {ec.saveBtn}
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
  const { locale } = useI18n()
  const ec = getEditorCopy(locale).byok
  return (
    <Dialog open={open} onClose={onClose} title={ec.dialogTitle} description={ec.dialogDesc} size="lg">
      <ByokFormBody compact onSaved={onClose} />
    </Dialog>
  )
}
