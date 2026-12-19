import { describe, expect, it } from 'vitest'
import { callLlm, extractJsonObject, resolveLlmConfig } from './_llm'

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
})
