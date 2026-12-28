import { beforeEach, describe, expect, it } from 'vitest'
import {
  BYOK_PRESETS,
  BYOK_STORAGE_KEY,
  buildByokHeaders,
  clearByokConfig,
  defaultByokConfigForLocale,
  getByokPresetsForLocale,
  isAiRequestPath,
  isByokActive,
  loadByokConfig,
  saveByokConfig,
} from './byok'

function installMemoryLocalStorage() {
  const map = new Map<string, string>()
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (k: string) => map.get(k) ?? null,
      setItem: (k: string, v: string) => {
        map.set(k, v)
      },
      removeItem: (k: string) => {
        map.delete(k)
      },
      clear: () => {
        map.clear()
      },
    },
  })
}

describe('web/src/core/byok (browser-local BYOK store)', () => {
  beforeEach(() => {
    installMemoryLocalStorage()
  })

  it('round-trips save/load/clear exclusively in cvkit:byok:v1 and never mutates cvkit:guest:v1', () => {
    expect(loadByokConfig().enabled).toBe(false)
    expect(isByokActive()).toBe(false)
    expect(buildByokHeaders()).toEqual({})

    saveByokConfig({
      enabled: true,
      preset: 'deepseek',
      baseUrl: 'https://api.deepseek.com/v1',
      apiKey: 'sk-local-only-key',
      model: 'deepseek-chat',
    })

    const loaded = loadByokConfig()
    expect(loaded).toEqual({
      enabled: true,
      preset: 'deepseek',
      baseUrl: 'https://api.deepseek.com/v1',
      apiKey: 'sk-local-only-key',
      model: 'deepseek-chat',
    })
    expect(isByokActive(loaded)).toBe(true)
    expect(buildByokHeaders(loaded)).toEqual({
      'X-CVKit-LLM-Base-URL': 'https://api.deepseek.com/v1',
      'X-CVKit-LLM-API-Key': 'sk-local-only-key',
      'X-CVKit-LLM-Model': 'deepseek-chat',
    })
    expect(localStorage.getItem(BYOK_STORAGE_KEY)).toContain('deepseek-chat')
    expect(localStorage.getItem('cvkit:guest:v1')).toBeNull()

    clearByokConfig()
    expect(localStorage.getItem(BYOK_STORAGE_KEY)).toBeNull()
    expect(isByokActive()).toBe(false)
    expect(buildByokHeaders()).toEqual({})
  })

  it('returns empty headers when disabled, incomplete, or non-HTTPS', () => {
    expect(
      buildByokHeaders({
        enabled: false,
        preset: 'openai',
        baseUrl: 'https://api.openai.com/v1',
        apiKey: 'sk-123',
        model: 'gpt-4o-mini',
      }),
    ).toEqual({})

    expect(
      buildByokHeaders({
        enabled: true,
        preset: 'custom',
        baseUrl: 'http://insecure.example.com/v1',
        apiKey: 'sk-123',
        model: 'gpt-4o-mini',
      }),
    ).toEqual({})

    expect(
      buildByokHeaders({
        enabled: true,
        preset: 'openai',
        baseUrl: 'https://api.openai.com/v1',
        apiKey: '',
        model: 'gpt-4o-mini',
      }),
    ).toEqual({})

    for (const bad of ['https://localhost/v1', 'https://127.0.0.1/v1', 'https://internal.local/v1', 'https://api.openai.com/v1?x=1']) {
      expect(
        buildByokHeaders({
          enabled: true,
          preset: 'custom',
          baseUrl: bad,
          apiKey: 'sk-123',
          model: 'gpt-4o-mini',
        }),
        `client should reject ${bad}`,
      ).toEqual({})
    }
  })

  it('exposes presets and accurately classifies AI/Agent request paths', () => {
    expect(BYOK_PRESETS.map(p => p.id)).toEqual([
      'openai',
      'deepseek',
      'openrouter',
      'gemini',
      'siliconflow',
      'custom',
    ])

    const aiPaths = [
      '/ai',
      '/ai/master/ingest-notes',
      '/ai/master/derive-variant',
      '/ai/master/jd-tailor',
      '/agent/chat',
      '/agent/master-chat',
      '/jd/select',
      '/jd/generate',
      '/jd/batch',
      '/jd/gap',
      '/master/chat',
      '/master/import',
    ]
    for (const p of aiPaths) {
      expect(isAiRequestPath(p), `expected AI path: ${p}`).toBe(true)
    }

    const nonAiPaths = ['/resumes', '/master', '/master/m1', '/me', '/export', '/measure', '/ai/test-byok', '/bridge/devices']
    for (const p of nonAiPaths) {
      expect(isAiRequestPath(p), `expected non-AI path: ${p}`).toBe(false)
    }
  })

  it('orders and filters BYOK presets by region/locale (hiding SiliconFlow outside Mainland China)', () => {
    const enPresets = getByokPresetsForLocale('en').map(p => p.id)
    expect(enPresets[0]).toBe('openai')
    expect(enPresets).not.toContain('siliconflow')
    expect(defaultByokConfigForLocale('en').preset).toBe('openai')

    const zhPresets = getByokPresetsForLocale('zh').map(p => p.id)
    expect(zhPresets[0]).toBe('deepseek')
    expect(zhPresets).toContain('siliconflow')
    expect(defaultByokConfigForLocale('zh').preset).toBe('deepseek')
  })
})
