// 可配置多 Provider OpenAI-Compatible LLM 客户端（彻底移除硬编码 aicdks / swe-2-medium）

export interface LlmEnv {
  LLM_BASE_URL?: string
  LLM_MODEL?: string
  LLM_API_KEY?: string
  GP_LLM_API_KEY?: string
  DB?: D1Database
}

export interface LlmConfig {
  baseUrl: string
  model: string
  apiKey: string
}

export interface LlmMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

export interface PublicAiModelOption {
  id: string
  label: string
}

export interface PublicAiInfo {
  configured: boolean
  provider: string
  defaultModel: string
  models: PublicAiModelOption[]
}

const DEEPSEEK_MODELS: readonly PublicAiModelOption[] = [
  { id: 'deepseek-flash', label: 'DeepSeek 极速版' },
  { id: 'deepseek-v4-pro', label: 'DeepSeek V4 Pro' },
]

export function resolveLlmConfig(env: LlmEnv): LlmConfig | null {
  const apiKey = (env.LLM_API_KEY || env.GP_LLM_API_KEY || '').trim()
  if (!apiKey) return null
  const baseUrl = (env.LLM_BASE_URL || 'https://api.openai.com/v1').trim().replace(/\/+$/, '')
  const model = (env.LLM_MODEL || 'gpt-4o-mini').trim()
  return { baseUrl, model, apiKey }
}

export function getPublicLlmInfo(env: LlmEnv): PublicAiInfo {
  const cfg = resolveLlmConfig(env)
  if (!cfg) {
    return { configured: false, provider: '', defaultModel: '', models: [] }
  }
  const isDeepSeek = /deepseek\.com/i.test(cfg.baseUrl) || /^deepseek-/i.test(cfg.model)
  if (isDeepSeek) {
    const known = DEEPSEEK_MODELS.some(m => m.id === cfg.model)
    const models: PublicAiModelOption[] = known
      ? [...DEEPSEEK_MODELS]
      : [{ id: cfg.model, label: cfg.model }, ...DEEPSEEK_MODELS]
    return {
      configured: true,
      provider: 'DeepSeek',
      defaultModel: cfg.model,
      models,
    }
  }
  return {
    configured: true,
    provider: 'AI',
    defaultModel: cfg.model,
    models: [{ id: cfg.model, label: cfg.model }],
  }
}

export function resolveRequestedModel(env: LlmEnv, requested?: string): string | null {
  const cfg = resolveLlmConfig(env)
  if (!cfg) return null
  const clean = (requested || '').trim()
  if (!clean) return cfg.model
  const info = getPublicLlmInfo(env)
  return info.models.some(m => m.id === clean) ? clean : cfg.model
}

function logAiFail(env: LlmEnv, detail: string, userId?: string, waitUntil?: (p: Promise<unknown>) => void) {
  if (!env.DB) return
  const task = env.DB
    .prepare('INSERT INTO ops_events (kind, detail, username, created_at) VALUES (?, ?, ?, ?)')
    .bind('ai_fail', detail.slice(0, 500), userId || '', Date.now())
    .run()
    .catch(() => {})
  if (waitUntil) waitUntil(task)
  else void task
}

export async function callLlm(
  env: LlmEnv,
  opts: {
    messages: LlmMessage[]
    model?: string
    temperature?: number
    timeoutMs?: number
    tag?: string
    userId?: string
    waitUntil?: (p: Promise<unknown>) => void
    fetchFn?: typeof fetch
  },
): Promise<{ ok: true; text: string; model: string } | { ok: false; status: number; code: string; error: string }> {
  const cfg = resolveLlmConfig(env)
  if (!cfg) {
    return {
      ok: false,
      status: 503,
      code: 'llm_not_configured',
      error: 'AI 服务尚未配置密钥，请联系管理员设置 LLM_API_KEY',
    }
  }
  const activeModel = resolveRequestedModel(env, opts.model) ?? cfg.model
  const fetchFn = opts.fetchFn ?? fetch
  try {
    const r = await fetchFn(`${cfg.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${cfg.apiKey}`,
      },
      signal: AbortSignal.timeout(opts.timeoutMs ?? 60_000),
      body: JSON.stringify({
        model: activeModel,
        temperature: opts.temperature ?? 0.3,
        messages: opts.messages,
      }),
    })
    if (!r.ok) {
      logAiFail(env, `${opts.tag || 'llm'} HTTP ${r.status}`, opts.userId, opts.waitUntil)
      return { ok: false, status: 502, code: 'llm_upstream', error: `AI 服务请求失败 (${r.status})` }
    }
    const data = (await r.json()) as { choices?: Array<{ message?: { content?: string } }> }
    const text = data?.choices?.[0]?.message?.content || ''
    return { ok: true, text, model: activeModel }
  } catch (e: unknown) {
    const err = e instanceof Error ? e : null
    const msg = err?.message || String(e)
    const timeout = err?.name === 'TimeoutError' || /abort|timeout/i.test(msg)
    logAiFail(env, `${opts.tag || 'llm'} ${msg.slice(0, 120)}`, opts.userId, opts.waitUntil)
    return {
      ok: false,
      status: timeout ? 504 : 502,
      code: timeout ? 'timeout' : 'llm_error',
      error: timeout ? 'AI 服务响应超时，请稍后重试' : 'AI 服务暂不可用',
    }
  }
}

export function extractJsonObject<T = Record<string, unknown>>(raw: string): T | null {
  if (!raw) return null
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i)
  const candidate = fenced ? fenced[1].trim() : raw
  const match = candidate.match(/\{[\s\S]*\}/)
  if (!match) return null
  try {
    return JSON.parse(match[0]) as T
  } catch {
    return null
  }
}
