import { describe, expect, it } from 'vitest'
import {
  callLlm,
  callLlmStream,
  extractByokOverride,
  extractJsonObject,
  getPublicLlmInfo,
  resolveLlmConfig,
  resolveRequestedModel,
  validateByokBaseUrl,
  type ByokOverride,
} from './_llm'
import { guardAi, guardAiOptional, refundAiOptional, type ApiContext } from './api/_ctx'

describe('functions/_llm', () => {
  it('resolves configurable provider env vars with GP_LLM_API_KEY fallback', () => {
    expect(resolveLlmConfig({})).toBeNull()
    expect(resolveLlmConfig({ GP_LLM_API_KEY: 'legacy-key' })).toEqual({
      baseUrl: 'https://api.openai.com/v1',
      model: 'gpt-4o-mini',
      apiKey: 'legacy-key',
    })
    expect(resolveLlmConfig({
      LLM_BASE_URL: 'https://custom.llm.example/v1/',
      LLM_MODEL: 'claude-sonnet',
      LLM_API_KEY: 'new-key',
      GP_LLM_API_KEY: 'legacy-key',
    })).toEqual({
      baseUrl: 'https://custom.llm.example/v1',
      model: 'claude-sonnet',
      apiKey: 'new-key',
    })
  })

  it('returns 503 llm_not_configured when no API key is configured', async () => {
    const res = await callLlm({}, { messages: [{ role: 'user', content: 'hi' }] })
    expect(res).toMatchObject({ ok: false, status: 503, code: 'llm_not_configured' })
  })

  it('extracts JSON objects from fenced or prose LLM responses', () => {
    expect(extractJsonObject('Here you go:\n```json\n{"items":[{"title":"A"}]}\n```')).toEqual({ items: [{ title: 'A' }] })
    expect(extractJsonObject('prefix {"ok":true} suffix')).toEqual({ ok: true })
    expect(extractJsonObject('not json at all')).toBeNull()
  })

  it('exposes DeepSeek models safely without leaking API key and strictly whitelists requested models', async () => {
    const dsEnv = {
      LLM_BASE_URL: 'https://api.deepseek.com/v1',
      LLM_MODEL: 'deepseek-flash',
      LLM_API_KEY: 'sk-secret-never-exposed',
    }
    const info = getPublicLlmInfo(dsEnv)
    expect(info.configured).toBe(true)
    expect(info.provider).toBe('DeepSeek')
    expect(info.defaultModel).toBe('deepseek-flash')
    expect(info.models.map(m => m.id)).toEqual(['deepseek-flash', 'deepseek-v4-pro'])
    expect(JSON.stringify(info)).not.toContain('sk-secret')

    expect(resolveRequestedModel(dsEnv, 'deepseek-v4-pro')).toBe('deepseek-v4-pro')
    expect(resolveRequestedModel(dsEnv, 'evil-model')).toBe('deepseek-flash')

    let capturedModel = ''
    const res = await callLlm(dsEnv, {
      messages: [{ role: 'user', content: 'hi' }],
      model: 'deepseek-v4-pro',
      fetchFn: async (_url, init) => {
        const parsed = JSON.parse(String(init?.body || '{}')) as { model?: string }
        capturedModel = parsed.model ?? ''
        return new Response(JSON.stringify({ choices: [{ message: { content: 'ok' } }] }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        })
      },
    })
    expect(capturedModel).toBe('deepseek-v4-pro')
    expect(res).toEqual({ ok: true, text: 'ok', model: 'deepseek-v4-pro' })
  })

  it('streams SSE content deltas, reasoning deltas, and chunked tool_calls cleanly', async () => {
    const dsEnv = {
      LLM_BASE_URL: 'https://api.deepseek.com/v1',
      LLM_MODEL: 'deepseek-flash',
      LLM_API_KEY: 'sk-test',
    }
    const ssePayload = [
      'data: {"choices":[{"delta":{"reasoning_content":"先分析结构"}}]}\n\n',
      'data: {"choices":[{"delta":{"content":"我来帮你"}}]}\n\n',
      'data: {"choices":[{"delta":{"content":"优化排版。"}}]}\n\n',
      'data: {"choices":[{"delta":{"tool_calls":[{"index":0,"id":"call_1","type":"function","function":{"name":"patch_","arguments":"{\\"summary\\":\\""}}]}}]}\n\n',
      'data: {"choices":[{"delta":{"tool_calls":[{"index":0,"function":{"name":"resume","arguments":"润色\\"}"}}]},"finish_reason":"tool_calls"}]}\n\n',
      'data: [DONE]\n\n',
    ].join('')
    const stream = new ReadableStream({
      start(controller) {
        const enc = new TextEncoder()
        controller.enqueue(enc.encode(ssePayload.slice(0, 120)))
        controller.enqueue(enc.encode(ssePayload.slice(120)))
        controller.close()
      },
    })
    const deltas: string[] = []
    const thoughts: string[] = []
    const res = await callLlmStream(dsEnv, {
      messages: [{ role: 'user', content: '润色一下' }],
      tools: [
        {
          type: 'function',
          function: {
            name: 'patch_resume',
            description: 'patch',
            parameters: { type: 'object', properties: {} },
          },
        },
      ],
      onDelta: c => {
        deltas.push(c)
      },
      onReasoning: c => {
        thoughts.push(c)
      },
      fetchFn: async () =>
        new Response(stream, { status: 200, headers: { 'content-type': 'text/event-stream' } }),
    })
    expect(res.ok).toBe(true)
    if (res.ok) {
      expect(res.text).toBe('我来帮你优化排版。')
      expect(res.reasoning).toBe('先分析结构')
      expect(deltas).toEqual(['我来帮你', '优化排版。'])
      expect(thoughts).toEqual(['先分析结构'])
      expect(res.toolCalls).toEqual([
        {
          id: 'call_1',
          type: 'function',
          function: { name: 'patch_resume', arguments: '{"summary":"润色"}' },
        },
      ])
    }
  })

  it('gracefully falls back when upstream responds with non-streaming JSON', async () => {
    const res = await callLlmStream(
      { LLM_API_KEY: 'sk-test', LLM_MODEL: 'deepseek-flash' },
      {
        messages: [{ role: 'user', content: 'hi' }],
        fetchFn: async () =>
          new Response(
            JSON.stringify({
              choices: [
                {
                  finish_reason: 'stop',
                  message: { content: '直接返回 JSON 内容' },
                },
              ],
            }),
            { status: 200, headers: { 'content-type': 'application/json' } },
          ),
      },
    )
    expect(res.ok).toBe(true)
    if (res.ok) {
      expect(res.text).toBe('直接返回 JSON 内容')
      expect(res.toolCalls).toEqual([])
    }
  })

  it('strips leaked DeepSeek DSML markup from streamed content deltas cleanly', async () => {
    const ssePayload = [
      'data: {"choices":[{"delta":{"content":"已完成优化。"}}]}\n\n',
      'data: {"choices":[{"delta":{"content":"  <｜｜DSML"}}]}\n\n',
      'data: {"choices":[{"delta":{"content":"｜｜ calls><｜｜DSML｜｜ invoke name=\\"update_design\\">"}}]}\n\n',
      'data: [DONE]\n\n',
    ].join('')
    const stream = new ReadableStream({
      start(c) {
        c.enqueue(new TextEncoder().encode(ssePayload))
        c.close()
      },
    })
    const deltas: string[] = []
    const res = await callLlmStream(
      { LLM_API_KEY: 'sk-test', LLM_MODEL: 'deepseek-flash' },
      {
        messages: [{ role: 'user', content: 'hi' }],
        toolChoice: 'none',
        onDelta: d => {
          deltas.push(d)
        },
        fetchFn: async () => new Response(stream, { status: 200, headers: { 'content-type': 'text/event-stream' } }),
      },
    )
    expect(res.ok).toBe(true)
    if (res.ok) {
      expect(res.text).toBe('已完成优化。')
      expect(deltas.join('')).toBe('已完成优化。')
      expect(res.text).not.toContain('DSML')
    }
  })

  it('forwards multimodal image_url content arrays and falls back cleanly to text if upstream returns HTTP 400', async () => {
    const sentBodies: Array<{ messages: Array<{ content: unknown }> }> = []
    let callCount = 0
    const res = await callLlmStream(
      { LLM_API_KEY: 'sk-test', LLM_MODEL: 'deepseek-v4-pro' },
      {
        messages: [
          {
            role: 'user',
            content: [
              { type: 'text', text: '帮我检查这张简历局部排版' },
              { type: 'image_url', image_url: { url: 'data:image/jpeg;base64,AAAA' } },
            ],
          },
        ],
        fetchFn: async (_url, init) => {
          callCount++
          sentBodies.push(JSON.parse(String(init?.body || '{}')) as { messages: Array<{ content: unknown }> })
          if (callCount === 1) {
            return new Response('image_url unsupported on this node', { status: 400 })
          }
          return new Response(
            JSON.stringify({ choices: [{ finish_reason: 'stop', message: { content: '已降级为文本模式完成审阅' } }] }),
            { status: 200, headers: { 'content-type': 'application/json' } },
          )
        },
      },
    )
    expect(callCount).toBe(2)
    expect(Array.isArray(sentBodies[0].messages[0].content)).toBe(true)
    expect(typeof sentBodies[1].messages[0].content).toBe('string')
    expect(res.ok).toBe(true)
    if (res.ok) expect(res.text).toBe('已降级为文本模式完成审阅')
  })

  it('strictly validates BYOK base URLs against SSRF, non-HTTPS, custom ports, userinfo, and private/local hosts (Review Focus #5)', () => {
    expect(validateByokBaseUrl('https://api.openai.com/v1')).toEqual({ ok: true, baseUrl: 'https://api.openai.com/v1' })
    expect(validateByokBaseUrl('https://api.deepseek.com/v1/chat/completions')).toEqual({
      ok: true,
      baseUrl: 'https://api.deepseek.com/v1',
    })
    expect(validateByokBaseUrl('https://generativelanguage.googleapis.com/v1beta/openai/')).toEqual({
      ok: true,
      baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
    })

    const forbidden = [
      'http://api.openai.com/v1',
      'https://localhost/v1',
      'https://sub.localhost/v1',
      'https://127.0.0.1/v1',
      'https://169.254.169.254/latest',
      'https://10.0.0.1/v1',
      'https://192.168.1.5/v1',
      'https://[::1]/v1',
      'https://internal.local/v1',
      'https://service.internal/v1',
      'https://1.0.0.127.in-addr.arpa/v1',
      'https://user:pass@api.openai.com/v1',
      'https://api.openai.com:8443/v1',
      'https://metadata/v1',
      'https://api.openai.com/v1?foo=bar',
      'https://api.openai.com/v1#hash',
      `https://api.openai.com/${'a'.repeat(260)}`,
    ]
    for (const u of forbidden) {
      expect(validateByokBaseUrl(u).ok, `expected reject: ${u}`).toBe(false)
    }

    // Header extraction
    const emptyReq = new Request('https://cvkit.test/api/ai', { method: 'POST' })
    expect(extractByokOverride(emptyReq)).toEqual({ ok: true, override: null })

    const partialReq = new Request('https://cvkit.test/api/ai', {
      method: 'POST',
      headers: { 'X-CVKit-LLM-Base-URL': 'https://api.openai.com/v1' },
    })
    expect(extractByokOverride(partialReq).ok).toBe(false)

    const validReq = new Request('https://cvkit.test/api/ai', {
      method: 'POST',
      headers: {
        'X-CVKit-LLM-Base-URL': 'https://api.openai.com/v1/chat/completions',
        'X-CVKit-LLM-API-Key': 'sk-byok-super-secret-999',
        'X-CVKit-LLM-Model': 'gpt-4o-mini',
      },
    })
    expect(extractByokOverride(validReq)).toEqual({
      ok: true,
      override: {
        baseUrl: 'https://api.openai.com/v1',
        apiKey: 'sk-byok-super-secret-999',
        model: 'gpt-4o-mini',
      },
    })
  })

  it('enforces redirect:manual, rejects 3xx redirects, and never leaks BYOK apiKey in errors or ops_events (Review Focus #5)', async () => {
    const logged: string[] = []
    const fakeDb = {
      prepare() {
        return {
          bind(...args: unknown[]) {
            logged.push(args.map(a => String(a)).join(' '))
            return { run: async () => ({ success: true }) }
          },
        }
      },
    } as unknown as D1Database

    const override: ByokOverride = {
      baseUrl: 'https://api.openai.com/v1',
      apiKey: 'sk-byok-NEVER-LEAK-TOKEN-42',
      model: 'gpt-4o-mini',
    }

    // 1. Verify redirect:'manual' & 302 rejection in both callLlm and callLlmStream
    let capturedRedirect: RequestRedirect | undefined
    const r302 = await callLlm(
      { DB: fakeDb }, // No platform LLM_API_KEY configured!
      {
        messages: [{ role: 'user', content: 'ping' }],
        override,
        fetchFn: async (_url, init) => {
          capturedRedirect = init?.redirect
          return new Response(null, { status: 302, headers: { location: 'http://169.254.169.254/latest' } })
        },
      },
    )
    expect(capturedRedirect).toBe('manual')
    expect(r302.ok).toBe(false)
    if (!r302.ok) expect(r302.error).toContain('重定向')

    const s302 = await callLlmStream(
      { DB: fakeDb },
      {
        messages: [{ role: 'user', content: 'ping' }],
        override,
        fetchFn: async (_url, init) => {
          expect(init?.redirect).toBe('manual')
          return new Response(null, { status: 307, headers: { location: 'http://127.0.0.1/secret' } })
        },
      },
    )
    expect(s302.ok).toBe(false)
    if (!s302.ok) expect(s302.error).toContain('重定向')

    // 2. Verify apiKey never leaks even when upstream echoes key in HTTP 401 body or throws Error containing key
    const rLeakBody = await callLlmStream(
      { DB: fakeDb },
      {
        messages: [{ role: 'user', content: 'ping' }],
        override,
        fetchFn: async () => new Response(`Invalid API key: ${override.apiKey}`, { status: 401 }),
      },
    )
    expect(rLeakBody.ok).toBe(false)
    if (!rLeakBody.ok) expect(rLeakBody.error).not.toContain(override.apiKey)

    const rLeakThrow = await callLlm(
      { DB: fakeDb },
      {
        messages: [{ role: 'user', content: 'ping' }],
        override,
        fetchFn: async () => {
          throw new Error(`network failure with ${override.apiKey}`)
        },
      },
    )
    expect(rLeakThrow.ok).toBe(false)
    if (!rLeakThrow.ok) expect(rLeakThrow.error).not.toContain(override.apiKey)

    // C1 regression: upstream HTTP error echoing BYOK key straddling the 140-char slice boundary MUST NOT leak prefix
    const pad = 'x'.repeat(120)
    const rStraddle = await callLlmStream(
      { DB: fakeDb },
      {
        messages: [{ role: 'user', content: 'ping' }],
        override,
        fetchFn: async () => new Response(`${pad}Bearer ${override.apiKey}`, { status: 401 }),
      },
    )
    expect(rStraddle.ok).toBe(false)
    const keyPrefix = override.apiKey.slice(0, 10)
    expect(logged.join('\n')).not.toContain(override.apiKey)
    expect(logged.join('\n')).not.toContain(keyPrefix)
  })

  it('exempts BYOK requests from platform LLM_API_KEY, AI credits, and guest daily quota in guardAiOptional & guardAi', async () => {
    const kv = new Map<string, string>()
    let dbWriteCount = 0
    const fakeDb = {
      prepare() {
        return {
          bind() {
            return {
              run: async () => {
                dbWriteCount += 1
                return { meta: { changes: 1 } }
              },
              first: async () => null,
            }
          },
        }
      },
    } as unknown as D1Database

    const makeCtx = (headers: Record<string, string>, principal?: Record<string, unknown>) =>
      ({
        req: {
          raw: new Request('https://cvkit.test/api/ai', { method: 'POST', headers }),
          header: (name: string) => headers[name] ?? headers[name.toLowerCase()],
        },
        env: {
          DB: fakeDb,
          UPSTASH_KV: {
            get: async (k: string) => kv.get(k) ?? null,
            put: async (k: string, v: string) => {
              kv.set(k, v)
            },
          },
          // Intentionally NO LLM_API_KEY configured!
        },
        get: (k: string) => (k === 'principal' ? principal : k === 'userId' ? principal?.userId : undefined),
        set: () => {},
      }) as unknown as ApiContext

    const byokHeaders = {
      'X-CVKit-LLM-Base-URL': 'https://api.deepseek.com/v1',
      'X-CVKit-LLM-API-Key': 'sk-user-byok-key',
      'X-CVKit-LLM-Model': 'deepseek-chat',
      'cf-connecting-ip': '198.51.100.10',
    }

    // Guest BYOK succeeds with 0 D1 guest quota writes
    const gOpt = await guardAiOptional(makeCtx(byokHeaders), 'ai', 20)
    expect(gOpt.ok).toBe(true)
    if (gOpt.ok) {
      expect(gOpt.usingByok).toBe(true)
      expect(gOpt.byok?.model).toBe('deepseek-chat')
      await refundAiOptional(makeCtx(byokHeaders), gOpt)
    }
    expect(dbWriteCount).toBe(0)

    // Authed BYOK in guardAi succeeds with 0 credit deduction
    const gAuth = await guardAi(
      makeCtx(byokHeaders, { userId: 'u_free', email: 'f@b.com', name: 'Free', tier: 'free', authKind: 'jwt' }),
      'gen',
      5,
    )
    expect(gAuth.ok).toBe(true)
    if (gAuth.ok) {
      expect(gAuth.usingByok).toBe(true)
      expect(gAuth.byok?.baseUrl).toBe('https://api.deepseek.com/v1')
    }
    expect(dbWriteCount).toBe(0)

    // Invalid BYOK URL returns 400
    const badRes = await guardAiOptional(
      makeCtx({
        'X-CVKit-LLM-Base-URL': 'http://127.0.0.1:8080/v1',
        'X-CVKit-LLM-API-Key': 'sk-bad',
        'X-CVKit-LLM-Model': 'evil',
      }),
      'ai',
      20,
    )
    expect(badRes.ok).toBe(false)
    if (!badRes.ok) expect(badRes.res.status).toBe(400)
  })
})
