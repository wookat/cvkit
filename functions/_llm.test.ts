import { describe, expect, it } from 'vitest'
import {
  callLlm,
  callLlmStream,
  extractJsonObject,
  getPublicLlmInfo,
  resolveLlmConfig,
  resolveRequestedModel,
} from './_llm'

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
})
