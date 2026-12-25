import { describe, expect, it } from 'vitest'
import type { AgentSseEvent, MasterAgentSseEvent } from '../../shared/types'
import { runResumeAgentStream } from './_agent'
import type { ApiContext, OptionalAiGuardOk } from './_ctx'
import { getDb } from './_ctx'
import { runMasterAgentStream } from './_masterAgent'
import { createMaster, listMasterActivities, upsertMasterItem } from './_masterService'

function parseSse<T>(raw: string): T[] {
  return raw
    .split('\n\n')
    .map(block => block.trim())
    .filter(block => block.startsWith('data:'))
    .map(block => JSON.parse(block.slice(5).trim()) as T)
}

function makeMasterAgentTestD1() {
  let actSeq = 0
  const tables: Record<string, Array<Record<string, unknown>>> = {
    master_resume: [],
    resume_item: [],
    item_variant: [],
    master_activity: [],
    resume: [],
    resume_selection: [],
    resume_extra: [],
    user_state: [],
    ops_events: [],
  }

  const d1 = {
    _tables: tables,
    async batch(stmts: Array<{ run: () => Promise<unknown> }>) {
      const out = []
      for (const st of stmts) out.push(await st.run())
      return out
    },
    prepare(sql: string) {
      let args: unknown[] = []
      const norm = sql.replace(/\s+/g, ' ').trim()

      const selectRows = (): { cols: string[]; rows: Array<Record<string, unknown>> } => {
        if (/FROM "?master_resume"?/i.test(norm)) {
          let hit = [...tables.master_resume]
          if (/where.*"id"\s*=\s*\?.*and.*"user_id"\s*=\s*\?/i.test(norm) || /where id\s*=\s*\? and user_id\s*=\s*\?/i.test(norm)) {
            hit = hit.filter(r => r.id === args[0] && r.user_id === args[1])
          } else if (/where.*"user_id"\s*=\s*\?/i.test(norm) || /where user_id\s*=\s*\?/i.test(norm)) {
            hit = hit.filter(r => r.user_id === args[0])
          } else if (/where.*"id"\s*=\s*\?/i.test(norm) || /where id\s*=\s*\?/i.test(norm)) {
            hit = hit.filter(r => r.id === args[0])
          }
          if (/select "?id"? from/i.test(norm)) return { cols: ['id'], rows: hit }
          return {
            cols: ['id', 'user_id', 'name', 'default_template_id', 'header_md', 'default_paper_opts_json', 'created_at', 'updated_at'],
            rows: hit,
          }
        }
        if (/FROM "?resume_item"?/i.test(norm)) {
          let hit = [...tables.resume_item]
          if (/where.*"master_id"\s*=\s*\?/i.test(norm) || /where master_id\s*=\s*\?/i.test(norm)) {
            hit = hit.filter(r => r.master_id === args[0])
          } else if (/where.*"master_id"\s+in/i.test(norm) || /where master_id\s+in/i.test(norm)) {
            hit = hit.filter(r => args.includes(r.master_id))
          } else if (/where.*"id"\s*=\s*\?/i.test(norm) || /where id\s*=\s*\?/i.test(norm)) {
            hit = hit.filter(r => r.id === args[0])
          }
          hit.sort((a, b) => Number(a.sort ?? 0) - Number(b.sort ?? 0))
          return {
            cols: ['id', 'master_id', 'section', 'title', 'period', 'unified', 'sort', 'meta_json', 'created_at', 'updated_at'],
            rows: hit,
          }
        }
        if (/FROM "?item_variant"?/i.test(norm)) {
          let hit = [...tables.item_variant]
          if (/where.*"item_id"\s*=\s*\?/i.test(norm) || /where item_id\s*=\s*\?/i.test(norm)) {
            hit = hit.filter(r => r.item_id === args[0])
          } else if (/where.*"item_id"\s+in/i.test(norm) || /where item_id\s+in/i.test(norm)) {
            hit = hit.filter(r => args.includes(r.item_id))
          } else if (/where.*"id"\s*=\s*\?/i.test(norm) || /where id\s*=\s*\?/i.test(norm)) {
            hit = hit.filter(r => r.id === args[0])
          }
          return {
            cols: ['id', 'item_id', 'label', 'kind', 'content_md', 'created_at', 'updated_at'],
            rows: hit,
          }
        }
        if (/FROM "?master_activity"?/i.test(norm)) {
          let hit = tables.master_activity.filter(r => r.master_id === args[0] && r.user_id === args[1])
          let idx = 2
          if (/and actor\s*=\s*\?/i.test(norm)) {
            const act = args[idx++]
            hit = hit.filter(r => r.actor === act)
          }
          if (/and id\s*<\s*\?/i.test(norm)) {
            const bid = Number(args[idx++])
            hit = hit.filter(r => Number(r.id) < bid)
          }
          const ascOrder = /order by created_at asc/i.test(norm)
          hit.sort((a, b) => (ascOrder ? Number(a.created_at) - Number(b.created_at) : Number(b.created_at) - Number(a.created_at)))
          const lim = Number(args[idx] ?? 50)
          return {
            cols: [
              'id',
              'master_id',
              'user_id',
              'actor',
              'action',
              'target_item_id',
              'target_variant_id',
              'target_resume_id',
              'summary',
              'detail_json',
              'created_at',
            ],
            rows: hit.slice(0, lim),
          }
        }
        if (/FROM "?resume"?/i.test(norm)) {
          let hit = [...tables.resume]
          if (/count\(\*\)/i.test(norm)) {
            const uidVal = args[0]
            return { cols: ['c'], rows: [{ c: hit.filter(r => r.user_id === uidVal).length }] }
          }
          if (/where.*user_id\s*=\s*\?.*and.*master_id\s*=\s*\?.*and.*origin_kind\s*=\s*'master_derived'/i.test(norm)) {
            hit = hit.filter(r => r.user_id === args[0] && r.master_id === args[1] && r.origin_kind === 'master_derived')
          } else if (/where.*user_id\s*=\s*\?.*and.*origin_kind\s*=\s*'master_derived'/i.test(norm)) {
            hit = hit.filter(r => r.user_id === args[0] && r.origin_kind === 'master_derived')
          } else if (/where.*user_id\s*=\s*\?/i.test(norm)) {
            hit = hit.filter(r => r.user_id === args[0])
          }
          return {
            cols: ['id', 'user_id', 'master_id', 'origin_kind', 'template_id', 'title', 'target_jd', 'content_md', 'target_pages', 'created_at', 'updated_at'],
            rows: hit,
          }
        }
        return { cols: [], rows: [] }
      }

      const stmt = {
        bind(...a: unknown[]) {
          args = a
          return stmt
        },
        async first<T = Record<string, unknown>>() {
          return (selectRows().rows[0] as T) ?? null
        },
        async all<T = Record<string, unknown>>() {
          return { results: selectRows().rows as T[] }
        },
        async raw() {
          const { cols, rows } = selectRows()
          return rows.map(r => cols.map(k => (r[k] === undefined ? null : r[k])))
        },
        async run() {
          const insertInto = (tbl: string, defaults: Record<string, unknown> = {}) => {
            const colMatch = norm.match(/\(([^)]+)\)\s*VALUES/i)
            const cols = colMatch ? colMatch[1].split(',').map(s => s.replace(/["`]/g, '').trim()) : []
            const row: Record<string, unknown> = { ...defaults }
            cols.forEach((c, i) => {
              row[c] = args[i]
            })
            tables[tbl].push(row)
          }
          if (/^INSERT INTO "?master_resume"?/i.test(norm)) {
            insertInto('master_resume', { default_template_id: 'plain', header_md: '', default_paper_opts_json: '{}' })
            return { success: true, meta: { changes: 1 } }
          }
          if (/^INSERT INTO "?resume_item"?/i.test(norm)) {
            insertInto('resume_item', { period: '', unified: 0, sort: 0, meta_json: '{}' })
            return { success: true, meta: { changes: 1 } }
          }
          if (/^INSERT INTO "?item_variant"?/i.test(norm)) {
            insertInto('item_variant', { kind: 'branch', updated_at: 0 })
            return { success: true, meta: { changes: 1 } }
          }
          if (/^INSERT INTO "?master_activity"?/i.test(norm)) {
            insertInto('master_activity', { id: ++actSeq })
            return { success: true, meta: { changes: 1, last_row_id: actSeq } }
          }
          if (/^INSERT INTO "?resume"?\s*\(/i.test(norm)) {
            insertInto('resume', { origin_kind: 'standalone' })
            return { success: true, meta: { changes: 1 } }
          }
          if (/^INSERT INTO "?resume_selection"?\s*\(/i.test(norm)) {
            insertInto('resume_selection')
            return { success: true, meta: { changes: 1 } }
          }
          if (/^INSERT(?: OR REPLACE)? INTO "?resume_extra"?/i.test(norm)) {
            insertInto('resume_extra')
            return { success: true, meta: { changes: 1 } }
          }
          if (/^UPDATE "?master_resume"?/i.test(norm)) {
            const setPart = norm.match(/SET\s+(.+?)\s+WHERE/i)?.[1] ?? ''
            const setCols = setPart.split(',').map(p => p.split('=')[0].replace(/["`]/g, '').trim())
            const idVal = args[setCols.length]
            const row = tables.master_resume.find(r => r.id === idVal)
            if (row) setCols.forEach((c, i) => { row[c] = args[i] })
            return { success: true, meta: { changes: row ? 1 : 0 } }
          }
          return { success: true, meta: { changes: 0 } }
        },
      }
      return stmt
    },
  }
  return d1 as unknown as D1Database & { _tables: typeof tables }
}

function makeKv() {
  const map = new Map<string, string>()
  return {
    async get(k: string) {
      return map.get(k) ?? null
    },
    async put(k: string, v: string) {
      map.set(k, v)
    },
    async delete(k: string) {
      map.delete(k)
    },
  }
}

function makeFakeContext(d1: D1Database, userId = 'u_master'): ApiContext {
  return {
    req: {
      url: 'https://cvkit.test/api/agent/master-chat',
      header: () => undefined,
    },
    env: {
      DB: d1,
      UPSTASH_KV: makeKv(),
      LLM_BASE_URL: 'https://api.deepseek.com/v1',
      LLM_MODEL: 'deepseek-flash',
      LLM_API_KEY: 'sk-test-master-agent',
    },
    get: (k: string) => {
      if (k === 'userId') return userId
      if (k === 'principal') return { userId, email: 'a@b.com', name: 'Test', tier: 'pro', authKind: 'jwt' }
      return undefined
    },
    set: () => {},
  } as unknown as ApiContext
}

describe('Master Cloud Agent & Editor Agent Master Upgrades (Task 6)', () => {
  it('executes cloud multi-round tools (master_add_item -> master_derive_variant -> master_generate_resume), persists D1 & records web_agent activities', async () => {
    const d1 = makeMasterAgentTestD1()
    const db = getDb(d1)
    const master = await createMaster(db, d1, 'u_master', {
      name: '林深大简历',
      headerMd: '# 林深\n:email: lin@cvkit.dev',
      defaultTemplateId: 'plain',
    })

    let createdItemId = ''
    let callCount = 0
    const mockFetch: typeof fetch = async (_url, init) => {
      callCount += 1
      const bodyStr = typeof init?.body === 'string' ? init.body : ''
      const parsedBody = bodyStr ? (JSON.parse(bodyStr) as { messages?: Array<{ role?: string; name?: string; content?: string }> }) : {}

      // Internal callLlm synthesis inside master_derive_variant
      if (bodyStr.includes('面向目标方向的专业表达分支')) {
        return new Response(
          JSON.stringify({
            choices: [
              {
                message: {
                  content: JSON.stringify({
                    label: '架构管理版',
                    contentMd: '- **高并发架构主导**：从零搭建分布式 KV 引擎，支撑 **12w QPS**，P99 延迟压降至 **8ms**',
                  }),
                },
              },
            ],
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        )
      }

      // Internal callLlm synthesis inside master_generate_resume
      if (bodyStr.includes('大简历条目池')) {
        const latestItem = d1._tables.resume_item[0]
        const latestVar = d1._tables.item_variant.find(v => v.item_id === latestItem?.id)
        return new Response(
          JSON.stringify({
            choices: [
              {
                message: {
                  content: JSON.stringify({
                    title: '字节跳动 · 后端架构师',
                    selections: [
                      {
                        itemId: String(latestItem?.id || ''),
                        variantId: String(latestVar?.id || ''),
                        section: 'project',
                        contentMd: '- **分布式 KV 引擎**：主导架构升级，吞吐达 **12w QPS**',
                        reason: '高度匹配高并发分布式架构要求',
                      },
                    ],
                  }),
                },
              },
            ],
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        )
      }

      // Inspect previous tool result to get created itemId
      const addToolMsg = parsedBody.messages?.find(m => m.role === 'tool' && m.name === 'master_add_item')
      if (addToolMsg?.content) {
        try {
          createdItemId = String((JSON.parse(addToolMsg.content) as { itemId?: string }).itemId || '')
        } catch {
          // ignore
        }
      }

      if (callCount === 1) {
        return new Response(
          JSON.stringify({
            choices: [
              {
                finish_reason: 'tool_calls',
                message: {
                  content: null,
                  reasoning_content: '先把口语项目入库，再派生架构分支并生成投递简历',
                  tool_calls: [
                    {
                      id: 'tc_add',
                      type: 'function',
                      function: {
                        name: 'master_add_item',
                        arguments: JSON.stringify({
                          section: 'project',
                          title: '自研分布式 KV 存储引擎',
                          period: '2025.03 - 2025.09',
                          unified: false,
                          label: '原始母本',
                          kind: 'origin',
                          contentMd: '- 做了分布式 KV 引擎，扛住 12 万 QPS，延迟降到 8ms',
                        }),
                      },
                    },
                  ],
                },
              },
            ],
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        )
      }

      if (!d1._tables.item_variant.some(v => v.label === '架构管理版')) {
        return new Response(
          JSON.stringify({
            choices: [
              {
                finish_reason: 'tool_calls',
                message: {
                  content: null,
                  tool_calls: [
                    {
                      id: 'tc_derive',
                      type: 'function',
                      function: {
                        name: 'master_derive_variant',
                        arguments: JSON.stringify({
                          itemId: createdItemId,
                          targetRole: '后端架构师',
                          label: '架构管理版',
                        }),
                      },
                    },
                  ],
                },
              },
            ],
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        )
      }

      if (d1._tables.resume.length === 0) {
        return new Response(
          JSON.stringify({
            choices: [
              {
                finish_reason: 'tool_calls',
                message: {
                  content: null,
                  tool_calls: [
                    {
                      id: 'tc_gen',
                      type: 'function',
                      function: {
                        name: 'master_generate_resume',
                        arguments: JSON.stringify({
                          jd: '招聘后端架构师，要求熟悉分布式存储、高并发 QPS 优化',
                          templateId: 'fg_02_silicon_mono',
                          targetPages: 1,
                        }),
                      },
                    },
                  ],
                },
              },
            ],
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        )
      }

      return new Response(
        JSON.stringify({
          choices: [
            {
              finish_reason: 'stop',
              message: { content: '已为你入库分布式 KV 项目、派生「架构管理版」分支，并基于 Silicon Mono 生成定制简历！' },
            },
          ],
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      )
    }

    const authedGuard: OptionalAiGuardOk = {
      ok: true,
      isGuest: false,
      userId: 'u_master',
      tier: 'pro',
      creditsRemaining: 49,
    }

    const res = runMasterAgentStream(
      makeFakeContext(d1, 'u_master'),
      authedGuard,
      {
        masterId: master.id,
        messages: [{ role: 'user', content: '把我刚做的分布式 KV 项目加进母库，派生架构师分支，并用 Silicon Mono 按架构师 JD 生成一页简历' }],
      },
      { fetchFn: mockFetch },
    )

    expect(res.headers.get('content-type')).toContain('text/event-stream')
    const events = parseSse<MasterAgentSseEvent>(await res.text())

    expect(d1._tables.resume_item).toHaveLength(1)
    expect(d1._tables.item_variant).toHaveLength(2)
    expect(d1._tables.resume).toHaveLength(1)
    expect(d1._tables.resume[0].origin_kind).toBe('master_derived')

    const acts = await listMasterActivities(d1, 'u_master', master.id, { actor: 'web_agent' })
    expect(acts.map(a => a.action)).toEqual(expect.arrayContaining(['add_item', 'derive_variant', 'generate_resume']))

    const mutations = events.filter(e => e.type === 'master_mutation').map(e => e.mutation)
    const createdMut = mutations.find(m => m.kind === 'refresh_cloud' && m.resumeCreated)
    expect(createdMut && createdMut.kind === 'refresh_cloud' && createdMut.resumeCreated?.editorUrl).toContain('/editor?r=')
    expect(createdMut && createdMut.kind === 'refresh_cloud' && createdMut.resumeCreated?.liveWatchUrl).toContain('/live/')

    const done = events.find(e => e.type === 'done')
    expect(done && done.type === 'done' && done.mutationCount >= 3).toBe(true)
  })

  it('handles guest and unsynced local_m_* snapshot mode with zero D1 writes and typed master_mutation payloads (Review Focus #1)', async () => {
    const d1 = makeMasterAgentTestD1()
    const guestGuard: OptionalAiGuardOk = {
      ok: true,
      isGuest: true,
      guestDay: '2026-12-26',
      guestIpHash: 'guest_hash',
      guestRemaining: 4,
    }

    let step = 0
    const mockFetch: typeof fetch = async (_url, init) => {
      const bodyStr = typeof init?.body === 'string' ? init.body : ''
      if (bodyStr.includes('大简历条目池')) {
        return new Response(
          JSON.stringify({
            choices: [
              {
                message: {
                  content: JSON.stringify({
                    title: '前端研发工程师（本地派生）',
                    selections: [
                      {
                        itemId: 'local_i_1',
                        variantId: 'local_v_1',
                        section: 'project',
                        contentMd: '- **自研低代码引擎**：首屏提速 **55%**',
                        reason: '契合前端架构要求',
                      },
                    ],
                  }),
                },
              },
            ],
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        )
      }

      step += 1
      if (step === 1) {
        return new Response(
          JSON.stringify({
            choices: [
              {
                finish_reason: 'tool_calls',
                message: {
                  content: null,
                  tool_calls: [
                    {
                      id: 'g_1',
                      type: 'function',
                      function: {
                        name: 'master_update_settings',
                        arguments: JSON.stringify({
                          defaultTemplateId: 'fg_06_london_minimal',
                          headerMd: '# 访客同学\n:email: guest@cvkit.dev',
                        }),
                      },
                    },
                    {
                      id: 'g_2',
                      type: 'function',
                      function: {
                        name: 'master_add_item',
                        arguments: JSON.stringify({
                          section: 'internship',
                          title: '腾讯 · 前端开发实习生',
                          period: '2025.06 - 2025.09',
                          label: '原始母本',
                          kind: 'origin',
                          contentMd: '- 负责 React 组件库性能优化',
                        }),
                      },
                    },
                    {
                      id: 'g_3',
                      type: 'function',
                      function: {
                        name: 'master_generate_resume',
                        arguments: JSON.stringify({
                          jd: '招 React TypeScript 前端研发工程师',
                          templateId: 'fg_06_london_minimal',
                          targetPages: 1,
                        }),
                      },
                    },
                  ],
                },
              },
            ],
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        )
      }
      return new Response(
        JSON.stringify({
          choices: [{ finish_reason: 'stop', message: { content: '已在本地大简历中完成全部更新并生成定制草稿！' } }],
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      )
    }

    const res = runMasterAgentStream(
      makeFakeContext(d1, ''),
      guestGuard,
      {
        masterId: 'local_m_guest_1',
        snapshot: {
          name: '本地大简历',
          defaultTemplateId: 'plain',
          headerMd: '',
          defaultPaperOptsJson: '{"paperSize":"letter","fontSize":15}',
          items: [
            {
              id: 'local_i_1',
              section: 'project',
              title: '低代码引擎',
              period: '2025.01 - 2025.05',
              unified: false,
              variants: [{ id: 'local_v_1', label: '原始母本', kind: 'origin', contentMd: '- 做了低代码引擎' }],
            },
          ],
        },
        messages: [{ role: 'user', content: '改一下默认模板、补充腾讯实习并按前端 JD 生成简历' }],
      },
      { fetchFn: mockFetch },
    )

    const events = parseSse<MasterAgentSseEvent>(await res.text())
    // Zero D1 writes in guest/local snapshot mode
    expect(d1._tables.master_resume).toHaveLength(0)
    expect(d1._tables.resume_item).toHaveLength(0)
    expect(d1._tables.resume).toHaveLength(0)

    const muts = events.filter(e => e.type === 'master_mutation').map(e => e.mutation)
    expect(muts.some(m => m.kind === 'settings' && m.defaultTemplateId === 'fg_06_london_minimal')).toBe(true)
    expect(muts.some(m => m.kind === 'add_item' && m.item.title.includes('腾讯'))).toBe(true)
    const createRes = muts.find(m => m.kind === 'create_local_resume')
    expect(createRes && createRes.kind === 'create_local_resume' && createRes.resume.templateId).toBe('fg_06_london_minimal')
    expect(createRes && createRes.kind === 'create_local_resume' && createRes.resume.neutralPaperOpts).toEqual({
      paperSize: 'letter',
    })
  })

  it('upgrades Editor Agent (_agent.ts) with master_list, master_derive_variant, and master_get_history writing web_agent activity', async () => {
    const d1 = makeMasterAgentTestD1()
    const db = getDb(d1)
    const master = await createMaster(db, d1, 'u_editor', { name: '主母库' })
    const item = await upsertMasterItem(
      db,
      d1,
      'u_editor',
      {
        masterId: master.id,
        section: 'project',
        title: '推理加速引擎',
        period: '2025.01 - 2025.06',
        variantLabel: '原始母本',
        variantKind: 'origin',
        contentMd: '- 使用 CUDA 优化推理吞吐',
      },
      'user',
    )

    let round = 0
    const mockFetch: typeof fetch = async (_url, init) => {
      const bodyStr = typeof init?.body === 'string' ? init.body : ''
      if (bodyStr.includes('面向目标方向的专业表达分支')) {
        return new Response(
          JSON.stringify({
            choices: [
              {
                message: {
                  content: JSON.stringify({
                    label: '大模型 Infra 版',
                    contentMd: '- **CUDA 推理内核优化**：通过算子融合与 FP8 量化将吞吐提升 **2.4x**',
                  }),
                },
              },
            ],
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        )
      }
      round += 1
      if (round === 1) {
        return new Response(
          JSON.stringify({
            choices: [
              {
                finish_reason: 'tool_calls',
                message: {
                  content: null,
                  tool_calls: [
                    { id: 'e_1', type: 'function', function: { name: 'master_list', arguments: '{}' } },
                    {
                      id: 'e_2',
                      type: 'function',
                      function: {
                        name: 'master_derive_variant',
                        arguments: JSON.stringify({
                          itemId: item.itemId,
                          targetRole: '大模型 Infra 工程师',
                          label: '大模型 Infra 版',
                        }),
                      },
                    },
                    {
                      id: 'e_3',
                      type: 'function',
                      function: { name: 'master_get_history', arguments: JSON.stringify({ masterId: master.id, limit: 10 }) },
                    },
                  ],
                },
              },
            ],
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        )
      }
      return new Response(
        JSON.stringify({
          choices: [{ finish_reason: 'stop', message: { content: '已为你基于母库派生大模型 Infra 新分支并查看最新记录。' } }],
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      )
    }

    const res = runResumeAgentStream(
      makeFakeContext(d1, 'u_editor'),
      { ok: true, isGuest: false, userId: 'u_editor', tier: 'pro', creditsRemaining: 30 },
      {
        messages: [{ role: 'user', content: '把我的推理加速引擎项目在母库里派生一个大模型 Infra 分支' }],
        context: {
          md: '# 测试简历',
          templateId: 'fg_02_silicon_mono',
          title: '测试简历',
          masterId: master.id,
        },
      },
      { fetchFn: mockFetch },
    )

    const events = parseSse<AgentSseEvent>(await res.text())
    const deriveEnd = events.find(e => e.type === 'tool_end' && e.name === 'master_derive_variant')
    expect(deriveEnd && deriveEnd.type === 'tool_end' && deriveEnd.ok).toBe(true)

    const variantsForItem = d1._tables.item_variant.filter(v => v.item_id === item.itemId)
    expect(variantsForItem).toHaveLength(2)
    expect(variantsForItem.some(v => v.label === '大模型 Infra 版' && v.kind === 'branch')).toBe(true)

    const acts = await listMasterActivities(d1, 'u_editor', master.id, { actor: 'web_agent' })
    expect(acts.some(a => a.action === 'derive_variant')).toBe(true)
  })

  it('refunds credit once on first-call failure and handles authed local_m_* snapshot without D1 404', async () => {
    const d1 = makeMasterAgentTestD1()
    let refunded = 0
    const errRes = runMasterAgentStream(
      makeFakeContext(d1, 'u_refund'),
      { ok: true, isGuest: false, userId: 'u_refund', tier: 'pro', creditsRemaining: 10 },
      {
        masterId: 'local_m_unsynced',
        snapshot: { name: '本地未同步大简历', items: [] },
        messages: [{ role: 'user', content: '你好' }],
      },
      {
        fetchFn: async () => new Response('boom', { status: 502 }),
        onRefund: async () => {
          refunded += 1
        },
      },
    )
    const errEvents = parseSse<MasterAgentSseEvent>(await errRes.text())
    expect(refunded).toBe(1)
    expect(errEvents.some(e => e.type === 'error')).toBe(true)
    expect(errEvents.every(e => !(e.type === 'error' && e.code === 'not_found'))).toBe(true)
  })

  it('blocks same-user cross-master mutations in Master Agent (I3) and refuses silent fallback on invalid masterId in Editor Agent (I4)', async () => {
    const d1 = makeMasterAgentTestD1()
    const db = getDb(d1)
    const m1 = await createMaster(db, d1, 'u_two', { name: '母库1' })
    const m2 = await createMaster(db, d1, 'u_two', { name: '母库2' })
    const itemInM2 = await upsertMasterItem(
      db,
      d1,
      'u_two',
      { masterId: m2.id, section: 'project', title: 'M2秘密项目', variantLabel: '母本', variantKind: 'origin', contentMd: '- M2内容' },
      'user',
    )

    // I3: Master Agent scoped to m1 tries to mutate itemInM2 -> must fail and leave M2 untouched
    let round = 0
    const resMaster = runMasterAgentStream(
      makeFakeContext(d1, 'u_two'),
      { ok: true, isGuest: false, userId: 'u_two', tier: 'pro', creditsRemaining: 10 },
      { masterId: m1.id, messages: [{ role: 'user', content: '修改条目' }] },
      {
        fetchFn: async () => {
          round += 1
          if (round === 1) {
            return new Response(
              JSON.stringify({
                choices: [
                  {
                    finish_reason: 'tool_calls',
                    message: {
                      content: null,
                      tool_calls: [
                        {
                          id: 'cross_1',
                          type: 'function',
                          function: {
                            name: 'master_update_item',
                            arguments: JSON.stringify({ itemId: itemInM2.itemId, title: '被跨库篡改' }),
                          },
                        },
                        {
                          id: 'cross_2',
                          type: 'function',
                          function: {
                            name: 'master_add_variant',
                            arguments: JSON.stringify({ itemId: itemInM2.itemId, label: '篡改分支', contentMd: '- bad' }),
                          },
                        },
                      ],
                    },
                  },
                ],
              }),
              { status: 200, headers: { 'content-type': 'application/json' } },
            )
          }
          return new Response(
            JSON.stringify({ choices: [{ finish_reason: 'stop', message: { content: 'done' } }] }),
            { status: 200, headers: { 'content-type': 'application/json' } },
          )
        },
      },
    )
    const mEvents = parseSse<MasterAgentSseEvent>(await resMaster.text())
    const updEnd = mEvents.find(e => e.type === 'tool_end' && e.name === 'master_update_item')
    const addVEnd = mEvents.find(e => e.type === 'tool_end' && e.name === 'master_add_variant')
    expect(updEnd && updEnd.type === 'tool_end' && updEnd.ok).toBe(false)
    expect(addVEnd && addVEnd.type === 'tool_end' && addVEnd.ok).toBe(false)
    expect(d1._tables.resume_item.find(i => i.id === itemInM2.itemId)?.title).toBe('M2秘密项目')
    expect(d1._tables.item_variant.filter(v => v.item_id === itemInM2.itemId)).toHaveLength(1)

    // I4: Editor Agent with explicit bogus masterId must return ok:false instead of falling back to masters[0]
    let eRound = 0
    const resEditor = runResumeAgentStream(
      makeFakeContext(d1, 'u_two'),
      { ok: true, isGuest: false, userId: 'u_two', tier: 'pro', creditsRemaining: 10 },
      {
        messages: [{ role: 'user', content: '读取指定母库' }],
        context: { md: '# 测试', templateId: 'fg_02_silicon_mono', title: '测试' },
      },
      {
        fetchFn: async () => {
          eRound += 1
          if (eRound === 1) {
            return new Response(
              JSON.stringify({
                choices: [
                  {
                    finish_reason: 'tool_calls',
                    message: {
                      content: null,
                      tool_calls: [
                        { id: 'ed_1', type: 'function', function: { name: 'get_master_library', arguments: JSON.stringify({ masterId: 'non_existent_master' }) } },
                        { id: 'ed_2', type: 'function', function: { name: 'save_to_master', arguments: JSON.stringify({ masterId: 'non_existent_master', section: 'project', title: '误写', contentMd: '- x' }) } },
                        { id: 'ed_3', type: 'function', function: { name: 'master_get_history', arguments: JSON.stringify({ masterId: 'non_existent_master' }) } },
                      ],
                    },
                  },
                ],
              }),
              { status: 200, headers: { 'content-type': 'application/json' } },
            )
          }
          return new Response(
            JSON.stringify({ choices: [{ finish_reason: 'stop', message: { content: 'done' } }] }),
            { status: 200, headers: { 'content-type': 'application/json' } },
          )
        },
      },
    )
    const eEvents = parseSse<AgentSseEvent>(await resEditor.text())
    for (const toolName of ['get_master_library', 'save_to_master', 'master_get_history']) {
      const ev = eEvents.find(e => e.type === 'tool_end' && e.name === toolName)
      expect(ev && ev.type === 'tool_end' && ev.ok, `expected ${toolName} to reject invalid masterId`).toBe(false)
    }
    expect(d1._tables.resume_item.some(i => i.title === '误写')).toBe(false)
  })
})
