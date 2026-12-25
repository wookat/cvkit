// 可配置多 Provider OpenAI-Compatible LLM 客户端（支持标准调用、SSE 流式输出、Thinking 思考流与 Function Calling 工具调用）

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

export interface LlmToolCall {
  id: string
  type: 'function'
  function: {
    name: string
    arguments: string
  }
}

export interface LlmToolDef {
  type: 'function'
  function: {
    name: string
    description: string
    parameters: Record<string, unknown>
  }
}

export type LlmContentPart =
  | { type: 'text'; text: string }
  | { type: 'image_url'; image_url: { url: string; detail?: 'low' | 'high' | 'auto' } }

export interface LlmMessage {
  role: 'system' | 'user' | 'assistant' | 'tool'
  content: string | LlmContentPart[] | null
  reasoning_content?: string | null
  tool_calls?: LlmToolCall[]
  tool_call_id?: string
  name?: string
}

function hasMultimodalImages(messages: LlmMessage[]): boolean {
  return messages.some(
    m => Array.isArray(m.content) && m.content.some(p => p.type === 'image_url'),
  )
}

function stripImagesToTextFallback(messages: LlmMessage[]): LlmMessage[] {
  return messages.map(m => {
    if (!Array.isArray(m.content)) return m
    const joined = m.content
      .map(p => (p.type === 'text' ? p.text : '[已附带视觉截图；当前上游模型节点暂未启用图片输入，请改用随附的 DOM 行号、高度与样式信息继续完成任务]'))
      .join('\n')
    return { ...m, content: joined }
  })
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

export interface LlmUsage {
  promptTokens?: number
  completionTokens?: number
  cacheHitTokens?: number
}

export interface StreamTurnSuccess {
  ok: true
  text: string
  reasoning: string
  toolCalls: LlmToolCall[]
  finishReason: string
  model: string
  usage?: LlmUsage
}

export interface StreamTurnFailure {
  ok: false
  status: number
  code: string
  error: string
}

interface RawStreamChunk {
  usage?: {
    prompt_tokens?: number
    completion_tokens?: number
    prompt_cache_hit_tokens?: number
  }
  choices?: Array<{
    finish_reason?: string | null
    message?: {
      content?: string | null
      reasoning_content?: string | null
      tool_calls?: LlmToolCall[]
    }
    delta?: {
      content?: string | null
      reasoning_content?: string | null
      tool_calls?: Array<{
        index?: number
        id?: string
        type?: string
        function?: { name?: string; arguments?: string }
      }>
    }
  }>
}

/**
 * 原生 OpenAI-Compatible 流式 + Function Calling 客户端：
 * - 实时通过 onDelta / onReasoning 推送字流
 * - 自动拼接分片 tool_calls 增量，支持多工具并发调用
 * - 兼容上游偶尔返回完整 application/json 的降级形态
 */
export async function callLlmStream(
  env: LlmEnv,
  opts: {
    messages: LlmMessage[]
    tools?: LlmToolDef[]
    toolChoice?: 'auto' | 'none'
    model?: string
    temperature?: number
    maxTokens?: number
    timeoutMs?: number
    signal?: AbortSignal
    tag?: string
    userId?: string
    waitUntil?: (p: Promise<unknown>) => void
    fetchFn?: typeof fetch
    onDelta?: (chunk: string) => void | Promise<void>
    onReasoning?: (chunk: string) => void | Promise<void>
  },
): Promise<StreamTurnSuccess | StreamTurnFailure> {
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
  const payload: Record<string, unknown> = {
    model: activeModel,
    temperature: opts.temperature ?? 0.3,
    messages: opts.messages,
    stream: true,
    stream_options: { include_usage: true },
  }
  if (opts.tools?.length) {
    payload.tools = opts.tools
    payload.tool_choice = opts.toolChoice ?? 'auto'
  }
  if (opts.maxTokens) payload.max_tokens = opts.maxTokens

  const timeoutSig = AbortSignal.timeout(opts.timeoutMs ?? 90_000)
  const combinedSignal =
    opts.signal && typeof AbortSignal.any === 'function'
      ? AbortSignal.any([opts.signal, timeoutSig])
      : opts.signal ?? timeoutSig

  try {
    const doFetch = (msgs: LlmMessage[]) =>
      fetchFn(`${cfg.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          accept: 'text/event-stream, application/json',
          authorization: `Bearer ${cfg.apiKey}`,
        },
        signal: combinedSignal,
        body: JSON.stringify({ ...payload, messages: msgs }),
      })

    let r = await doFetch(opts.messages)
    // 若上游模型节点拒收 image_url（HTTP 400/422），自动降级为纯文本上下文无感重试一次，保障对话永不崩溃
    if (!r.ok && (r.status === 400 || r.status === 422) && hasMultimodalImages(opts.messages) && !combinedSignal.aborted) {
      await r.body?.cancel().catch(() => {})
      r = await doFetch(stripImagesToTextFallback(opts.messages))
    }
    if (!r.ok && (r.status === 429 || r.status === 502 || r.status === 503) && !combinedSignal.aborted) {
      await r.body?.cancel().catch(() => {})
      await new Promise(resolve => setTimeout(resolve, 650))
      if (!combinedSignal.aborted) r = await doFetch(opts.messages)
    }

    if (!r.ok) {
      const errSnippet = (await r.text().catch(() => '')).slice(0, 140)
      logAiFail(env, `${opts.tag || 'agent'} HTTP ${r.status} ${errSnippet}`, opts.userId, opts.waitUntil)
      return { ok: false, status: 502, code: 'llm_upstream', error: `AI 服务请求失败 (${r.status})` }
    }

    const ct = (r.headers.get('content-type') || '').toLowerCase()
    const stripDsmlTail = (s: string) => s.replace(/<[|｜]{1,2}\s*DSML\s*[|｜]{1,2}[\s\S]*$/i, '').trimEnd()
    if (ct.includes('application/json') || !r.body) {
      const data = (await r.json()) as RawStreamChunk
      const choice = data?.choices?.[0]
      const msg = choice?.message
      const text = stripDsmlTail(msg?.content || '')
      const reasoning = msg?.reasoning_content || ''
      if (reasoning && opts.onReasoning) await opts.onReasoning(reasoning)
      if (text && opts.onDelta) await opts.onDelta(text)
      const toolCalls = Array.isArray(msg?.tool_calls) ? msg.tool_calls : []
      return {
        ok: true,
        text,
        reasoning,
        toolCalls,
        finishReason: choice?.finish_reason || (toolCalls.length ? 'tool_calls' : 'stop'),
        model: activeModel,
      }
    }

    const reader = r.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''
    let text = ''
    let reasoning = ''
    let finishReason = ''
    let usage: LlmUsage | undefined
    let dsmlSuppressed = false
    let pendingContent = ''
    const toolMap = new Map<number, { id: string; name: string; args: string }>()

    const emitSafeContent = async (chunk: string) => {
      if (dsmlSuppressed || !chunk) return
      pendingContent += chunk
      const dsmlMatch = pendingContent.match(/<[|｜]{1,2}\s*DSML/i)
      if (dsmlMatch && dsmlMatch.index !== undefined) {
        const cleanBefore = pendingContent.slice(0, dsmlMatch.index).trimEnd()
        pendingContent = ''
        dsmlSuppressed = true
        if (cleanBefore) {
          text += cleanBefore
          if (opts.onDelta) await opts.onDelta(cleanBefore)
        }
        return
      }
      // 保留末尾可能截断的 `<｜DSML` 前缀（最多 10 字符），其余立即流式吐出
      const maybeStart = pendingContent.lastIndexOf('<')
      if (maybeStart >= 0 && pendingContent.length - maybeStart <= 12) {
        const safePart = pendingContent.slice(0, maybeStart)
        pendingContent = pendingContent.slice(maybeStart)
        if (safePart) {
          text += safePart
          if (opts.onDelta) await opts.onDelta(safePart)
        }
        return
      }
      const flush = pendingContent
      pendingContent = ''
      text += flush
      if (opts.onDelta) await opts.onDelta(flush)
    }

    const consumeLine = async (rawLine: string) => {
      const line = rawLine.trim()
      if (!line || line.startsWith(':')) return
      if (!line.startsWith('data:')) return
      const dataStr = line.slice(5).trim()
      if (!dataStr || dataStr === '[DONE]') return
      let parsed: RawStreamChunk | null = null
      try {
        parsed = JSON.parse(dataStr) as RawStreamChunk
      } catch {
        return
      }
      if (parsed?.usage) {
        usage = {
          promptTokens: parsed.usage.prompt_tokens,
          completionTokens: parsed.usage.completion_tokens,
          cacheHitTokens: parsed.usage.prompt_cache_hit_tokens,
        }
      }
      const choice = parsed?.choices?.[0]
      if (!choice) return
      if (choice.finish_reason) finishReason = choice.finish_reason
      const delta = choice.delta
      if (!delta) return
      if (typeof delta.reasoning_content === 'string' && delta.reasoning_content) {
        reasoning += delta.reasoning_content
        if (opts.onReasoning) await opts.onReasoning(delta.reasoning_content)
      }
      if (typeof delta.content === 'string' && delta.content) {
        await emitSafeContent(delta.content)
      }
      if (Array.isArray(delta.tool_calls)) {
        for (const tc of delta.tool_calls) {
          const idx = typeof tc.index === 'number' ? tc.index : toolMap.size
          const cur = toolMap.get(idx) ?? { id: '', name: '', args: '' }
          if (tc.id) cur.id = tc.id
          if (tc.function?.name) cur.name += tc.function.name
          if (tc.function?.arguments) cur.args += tc.function.arguments
          toolMap.set(idx, cur)
        }
      }
    }

    while (true) {
      if (opts.signal?.aborted) break
      const { value, done } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop() ?? ''
      for (const l of lines) await consumeLine(l)
    }
    buffer += decoder.decode()
    if (buffer.trim()) {
      for (const l of buffer.split('\n')) await consumeLine(l)
    }
    if (!dsmlSuppressed && pendingContent) {
      const tail = stripDsmlTail(pendingContent)
      pendingContent = ''
      if (tail) {
        text += tail
        if (opts.onDelta) await opts.onDelta(tail)
      }
    }

    const toolCalls: LlmToolCall[] = [...toolMap.entries()]
      .sort((a, b) => a[0] - b[0])
      .filter(([, tc]) => Boolean(tc.name))
      .map(([idx, tc]) => ({
        id: tc.id || `call_${idx + 1}`,
        type: 'function',
        function: {
          name: tc.name,
          arguments: tc.args || '{}',
        },
      }))

    return {
      ok: true,
      text,
      reasoning,
      toolCalls,
      finishReason: finishReason || (toolCalls.length ? 'tool_calls' : 'stop'),
      model: activeModel,
      ...(usage ? { usage } : {}),
    }
  } catch (e: unknown) {
    const err = e instanceof Error ? e : null
    const msg = err?.message || String(e)
    const timeout = err?.name === 'TimeoutError' || /abort|timeout/i.test(msg)
    if (!opts.signal?.aborted) {
      logAiFail(env, `${opts.tag || 'agent'} ${msg.slice(0, 120)}`, opts.userId, opts.waitUntil)
    }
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
