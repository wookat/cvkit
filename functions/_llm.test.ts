import { describe, expect, it } from 'vitest'
import { callLlm, extractJsonObject, getPublicLlmInfo, resolveLlmConfig, resolveRequestedModel } from './_llm'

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
})
