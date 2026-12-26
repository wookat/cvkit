// 浏览器本地自接模型（BYOK）存储与请求头构造：仅存 localStorage['cvkit:byok:v1']，绝不写入 cvkit:guest:v1 或云端 D1
import { useEffect, useState } from 'react'
import type { ByokConfig, ByokPresetId } from '../../../shared/types'

export const BYOK_STORAGE_KEY = 'cvkit:byok:v1'
export const BYOK_EVENT = 'cvkit:byok-changed'

export interface ByokPreset {
  id: ByokPresetId
  label: string
  baseUrl: string
  defaultModel: string
  suggestedModels: readonly string[]
  hint: string
}

export const BYOK_PRESETS: readonly ByokPreset[] = [
  {
    id: 'openai',
    label: 'OpenAI',
    baseUrl: 'https://api.openai.com/v1',
    defaultModel: 'gpt-4o-mini',
    suggestedModels: ['gpt-4o-mini', 'gpt-4o', 'o3-mini'],
    hint: '官方 API 或兼容代理（gpt-4o / gpt-4o-mini / o3-mini）',
  },
  {
    id: 'deepseek',
    label: 'DeepSeek',
    baseUrl: 'https://api.deepseek.com/v1',
    defaultModel: 'deepseek-chat',
    suggestedModels: ['deepseek-chat', 'deepseek-reasoner'],
    hint: 'deepseek-chat / deepseek-reasoner',
  },
  {
    id: 'openrouter',
    label: 'OpenRouter',
    baseUrl: 'https://openrouter.ai/api/v1',
    defaultModel: 'anthropic/claude-3.5-sonnet',
    suggestedModels: ['anthropic/claude-3.5-sonnet', 'openai/gpt-4o-mini', 'google/gemini-2.5-flash'],
    hint: '一站式聚合 Claude / GPT / Gemini / DeepSeek',
  },
  {
    id: 'gemini',
    label: 'Google Gemini',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
    defaultModel: 'gemini-2.5-flash',
    suggestedModels: ['gemini-2.5-flash', 'gemini-2.5-pro'],
    hint: 'Gemini OpenAI 兼容端点（gemini-2.5-pro / gemini-2.5-flash）',
  },
  {
    id: 'siliconflow',
    label: '硅基流动',
    baseUrl: 'https://api.siliconflow.cn/v1',
    defaultModel: 'deepseek-ai/DeepSeek-V3',
    suggestedModels: ['deepseek-ai/DeepSeek-V3', 'Qwen/Qwen2.5-72B-Instruct'],
    hint: '国内低延迟托管 DeepSeek / Qwen 开源大模型',
  },
  {
    id: 'custom',
    label: '自定义 HTTPS',
    baseUrl: '',
    defaultModel: '',
    suggestedModels: [],
    hint: '任意公网 HTTPS OpenAI-Compatible 端点（需标准 443 端口）',
  },
] as const

const DEFAULT_CONFIG: ByokConfig = {
  enabled: false,
  preset: 'deepseek',
  baseUrl: 'https://api.deepseek.com/v1',
  apiKey: '',
  model: 'deepseek-chat',
}

const FORBIDDEN_HOST_SUFFIXES = ['.localhost', '.local', '.internal', '.arpa', '.home', '.lan', '.corp', '.intranet']

function isValidHttpsBaseUrl(raw: string): boolean {
  const s = (raw || '').trim()
  if (!s || s.length > 256) return false
  try {
    const u = new URL(s)
    if (u.protocol !== 'https:' || u.username || u.password || u.search || u.hash) return false
    if (u.port && u.port !== '443') return false
    const host = u.hostname.toLowerCase().replace(/\.+$/, '')
    if (!host?.includes('.')) return false
    if (host === 'localhost' || FORBIDDEN_HOST_SUFFIXES.some(sfx => host.endsWith(sfx))) return false
    if (host.includes(':') || host.startsWith('[') || /^[\d.]+$/.test(host)) return false
    return true
  } catch {
    return false
  }
}

export function loadByokConfig(): ByokConfig {
  if (typeof localStorage === 'undefined') return { ...DEFAULT_CONFIG }
  try {
    const raw = localStorage.getItem(BYOK_STORAGE_KEY)
    if (!raw) return { ...DEFAULT_CONFIG }
    const parsed = JSON.parse(raw) as Partial<ByokConfig>
    const presetOk = BYOK_PRESETS.some(p => p.id === parsed.preset)
    return {
      enabled: Boolean(parsed.enabled),
      preset: presetOk ? (parsed.preset as ByokPresetId) : 'custom',
      baseUrl: typeof parsed.baseUrl === 'string' ? parsed.baseUrl : '',
      apiKey: typeof parsed.apiKey === 'string' ? parsed.apiKey : '',
      model: typeof parsed.model === 'string' ? parsed.model : '',
    }
  } catch {
    return { ...DEFAULT_CONFIG }
  }
}

function notifyChanged(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(BYOK_EVENT))
  }
}

export function saveByokConfig(cfg: ByokConfig): ByokConfig {
  const clean: ByokConfig = {
    enabled: Boolean(cfg.enabled),
    preset: BYOK_PRESETS.some(p => p.id === cfg.preset) ? cfg.preset : 'custom',
    baseUrl: cfg.baseUrl.trim(),
    apiKey: cfg.apiKey.trim(),
    model: cfg.model.trim(),
  }
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(BYOK_STORAGE_KEY, JSON.stringify(clean))
  }
  notifyChanged()
  return clean
}

export function clearByokConfig(): void {
  if (typeof localStorage !== 'undefined') {
    localStorage.removeItem(BYOK_STORAGE_KEY)
  }
  notifyChanged()
}

export function isByokActive(cfg?: ByokConfig): boolean {
  const c = cfg ?? loadByokConfig()
  return Boolean(c.enabled && c.apiKey.trim() && c.model.trim() && isValidHttpsBaseUrl(c.baseUrl))
}

export function buildByokHeaders(
  cfg?: ByokConfig,
  opts?: { ignoreEnabled?: boolean },
): Record<string, string> {
  const c = cfg ?? loadByokConfig()
  const active = opts?.ignoreEnabled
    ? Boolean(c.apiKey.trim() && c.model.trim() && isValidHttpsBaseUrl(c.baseUrl))
    : isByokActive(c)
  if (!active) return {}
  return {
    'X-CVKit-LLM-Base-URL': c.baseUrl.trim(),
    'X-CVKit-LLM-API-Key': c.apiKey.trim(),
    'X-CVKit-LLM-Model': c.model.trim(),
  }
}

export function isAiRequestPath(path: string): boolean {
  const clean = path.split('?')[0]
  if (clean === '/ai/test-byok') return false
  return (
    clean === '/ai' ||
    clean.startsWith('/ai/') ||
    clean.startsWith('/agent/') ||
    clean.startsWith('/jd/') ||
    clean === '/master/chat' ||
    clean === '/master/import'
  )
}

export function useByokConfig(): {
  config: ByokConfig
  active: boolean
  save: (next: ByokConfig) => ByokConfig
  clear: () => void
} {
  const [config, setConfig] = useState<ByokConfig>(() => loadByokConfig())

  useEffect(() => {
    const sync = () => setConfig(loadByokConfig())
    const onStorage = (e: StorageEvent) => {
      if (e.key === BYOK_STORAGE_KEY || e.key === null) sync()
    }
    window.addEventListener(BYOK_EVENT, sync)
    window.addEventListener('storage', onStorage)
    return () => {
      window.removeEventListener(BYOK_EVENT, sync)
      window.removeEventListener('storage', onStorage)
    }
  }, [])

  return {
    config,
    active: isByokActive(config),
    save: saveByokConfig,
    clear: clearByokConfig,
  }
}
