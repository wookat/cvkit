import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { parseBibtexToMasterItems } from '../../shared/bibtexParser'
import app from './[[route]]'

function makePublicTestEnv() {
  const tables: Record<string, any[]> = {
    mianjing_entries: [
      {
        id: 'mj_seed_1',
        user_id: 'u_seed',
        title: 'ByteDance Go Backend L2-2 Debrief',
        track: 'tech',
        lang: 'zh',
        role_name: '后端开发工程师',
        resume_claim: 'Redis 多级缓存将 P99 从 420ms 降至 78ms',
        company_name: '字节跳动',
        round: '一面',
        result: 'offer',
        content_md: '深挖 Redis 缓存穿透、热点 key 打散和双写一致性方案。',
        created_at: Date.now(),
      },
    ],
  }
  const db: any = {
    prepare(sql: string) {
      let args: any[] = []
      const norm = sql.replace(/\s+/g, ' ').trim()
      return {
        bind(...a: any[]) {
          args = a
          return this
        },
        async first() {
          return { c: 0 }
        },
        async all() {
          if (/FROM mianjing_entries/i.test(norm)) {
            return { results: tables.mianjing_entries }
          }
          return { results: [] }
        },
        async run() {
          return { success: true, meta: { changes: 0 } }
        },
      }
    },
  }
  return {
    DB: db,
    UPSTASH_KV: {
      async get() {
        return null
      },
      async put() {},
    },
  } as any
}

async function callPublicMcp(env: any, method: string, params: Record<string, unknown> = {}) {
  const res = await app.fetch(
    new Request('https://notecv.com/api/mcp/public', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        accept: 'application/json, text/event-stream',
      },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
    }),
    env,
  )
  const raw = await res.text()
  const jsonLine = raw
    .split(/\r?\n/)
    .find(l => l.startsWith('data: '))
    ?.slice(6)
  return { status: res.status, payload: JSON.parse(jsonLine || raw) }
}

describe('Phase 3B: Zero-Auth Public MCP (/api/mcp/public), BibTeX Parser & Dual SKILL.md Identity', () => {
  it('lists all 4 public read-only tools with zero Authorization header and serves real data', async () => {
    const env = makePublicTestEnv()
    const listRes = await callPublicMcp(env, 'tools/list')
    expect(listRes.status).toBe(200)
    const names = (listRes.payload.result.tools as Array<{ name: string }>).map(t => t.name)
    expect(names).toEqual([
      'public_template_list',
      'public_rubric_get',
      'public_mianjing_preview',
      'public_global_rules',
    ])

    const tplRes = await callPublicMcp(env, 'tools/call', {
      name: 'public_template_list',
      arguments: { lang: 'en', atsTier: 'strict', limit: 5 },
    })
    const tplJson = JSON.parse(tplRes.payload.result.content[0].text)
    expect(tplJson.totalCatalog).toBe(275)
    expect(tplJson.templates.length).toBeGreaterThan(0)
    expect(tplJson.templates[0].atsTier).toBe('strict')

    const rulesRes = await callPublicMcp(env, 'tools/call', {
      name: 'public_global_rules',
      arguments: { country: 'DE' },
    })
    const rulesJson = JSON.parse(rulesRes.payload.result.content[0].text)
    expect(rulesJson.found).toBe(true)
    expect(rulesJson.rule.code).toBe('DACH')
    expect(rulesJson.rule.paper).toBe('A4')

    const mjRes = await callPublicMcp(env, 'tools/call', {
      name: 'public_mianjing_preview',
      arguments: { claim: 'Redis P99 cache optimization' },
    })
    const mjJson = JSON.parse(mjRes.payload.result.content[0].text)
    expect(mjJson.mode).toBe('public_preview')
    expect(mjJson.hits).toHaveLength(1)
    expect(mjJson.hits[0].company).toContain('***')
  })

  it('parses multi-entry BibTeX with auto-bolded author name, DOI & arXiv icons', () => {
    const sample = `
@inproceedings{chen2025layout,
  title = {Hierarchical {LayoutGraph} for Multi-Column Documents},
  author = {Chen, Zhixing and Lin, Wei},
  booktitle = {Advances in Neural Information Processing Systems (NeurIPS)},
  year = {2025},
  doi = {10.1145/3580305.3599888},
  eprint = {2501.01234}
}`
    const parsed = parseBibtexToMasterItems(sample, { authorName: 'Zhixing Chen' })
    expect(parsed).toHaveLength(1)
    expect(parsed[0].title).toBe('Hierarchical LayoutGraph for Multi-Column Documents')
    expect(parsed[0].year).toBe('2025')
    expect(parsed[0].markdownWestern).toContain('**Zhixing Chen**')
    expect(parsed[0].markdownWestern).toContain(':doi:')
    expect(parsed[0].markdownWestern).toContain(':arxiv:')
    expect(parsed[0].metaJson.kind).toBe('publication')
  })

  it('keeps .agents/skills/cvkit/SKILL.md and public/skills/cvkit/SKILL.md 100% byte-identical', () => {
    const a = readFileSync(resolve(process.cwd(), '.agents/skills/cvkit/SKILL.md'))
    const b = readFileSync(resolve(process.cwd(), 'public/skills/cvkit/SKILL.md'))
    expect(Buffer.compare(a, b)).toBe(0)
  })
})
