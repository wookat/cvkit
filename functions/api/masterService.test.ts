import { describe, expect, it } from 'vitest'
import {
  cloneMaster,
  commitSpokenNotesToCloudMaster,
  createMaster,
  createMasterVariant,
  deleteMasterVariant,
  getMasterFullBundle,
  listMasterActivities,
  listMastersWithStats,
  synthesizeDerivedVariant,
  synthesizeJdTailoredResumeFromPool,
  synthesizeNotesIntoMasterDraft,
  updateMasterSettings,
  upsertMasterItem,
} from './_masterService'
import { getDb } from './_ctx'
import app from './[[route]]'

/** 轻量内存 D1 模拟，精确覆盖 master_resume / resume_item / item_variant / master_activity / resume / resume_selection / resume_extra / guest_ai_quota */
function makeMasterTestD1() {
  let actSeq = 0
  const tables: Record<string, Array<Record<string, unknown>>> = {
    master_resume: [],
    resume_item: [],
    item_variant: [],
    master_activity: [],
    resume: [],
    resume_selection: [],
    resume_extra: [],
    guest_ai_quota: [],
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
          } else if (/where.*"id"\s+in/i.test(norm)) {
            hit = hit.filter(r => args.includes(r.id))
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
        if (/FROM guest_ai_quota/i.test(norm)) {
          const hit = tables.guest_ai_quota.filter(r => r.day === args[0] && r.ip_hash === args[1])
          return { cols: ['used'], rows: hit }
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
          if (/^CREATE TABLE|^CREATE INDEX/i.test(norm)) return { success: true, meta: { changes: 0 } }
          if (/^INSERT INTO "?master_resume"?/i.test(norm)) {
            const colMatch = norm.match(/\(([^)]+)\)\s*VALUES/i)
            const cols = colMatch ? colMatch[1].split(',').map(s => s.replace(/["`]/g, '').trim()) : []
            const row: Record<string, unknown> = {
              default_template_id: 'plain',
              header_md: '',
              default_paper_opts_json: '{}',
            }
            cols.forEach((c, i) => { row[c] = args[i] })
            tables.master_resume.push(row)
            return { success: true, meta: { changes: 1 } }
          }
          if (/^INSERT INTO "?resume_item"?/i.test(norm)) {
            const colMatch = norm.match(/\(([^)]+)\)\s*VALUES/i)
            const cols = colMatch ? colMatch[1].split(',').map(s => s.replace(/["`]/g, '').trim()) : []
            const row: Record<string, unknown> = { period: '', unified: 0, sort: 0, meta_json: '{}' }
            cols.forEach((c, i) => { row[c] = args[i] })
            tables.resume_item.push(row)
            return { success: true, meta: { changes: 1 } }
          }
          if (/^INSERT INTO "?item_variant"?/i.test(norm)) {
            const colMatch = norm.match(/\(([^)]+)\)\s*VALUES/i)
            const cols = colMatch ? colMatch[1].split(',').map(s => s.replace(/["`]/g, '').trim()) : []
            const row: Record<string, unknown> = { kind: 'branch', updated_at: 0 }
            cols.forEach((c, i) => { row[c] = args[i] })
            tables.item_variant.push(row)
            return { success: true, meta: { changes: 1 } }
          }
          if (/^INSERT INTO "?master_activity"?/i.test(norm)) {
            const colMatch = norm.match(/\(([^)]+)\)\s*VALUES/i)
            const cols = colMatch ? colMatch[1].split(',').map(s => s.replace(/["`]/g, '').trim()) : []
            const row: Record<string, unknown> = { id: ++actSeq }
            cols.forEach((c, i) => { row[c] = args[i] })
            tables.master_activity.push(row)
            return { success: true, meta: { changes: 1, last_row_id: actSeq } }
          }
          if (/^INSERT INTO guest_ai_quota/i.test(norm)) {
            const hit = tables.guest_ai_quota.find(r => r.day === args[0] && r.ip_hash === args[1])
            if (hit) {
              hit.used = Number(hit.used) + 1
              hit.updated_at = args[2]
            } else {
              tables.guest_ai_quota.push({ day: args[0], ip_hash: args[1], used: 1, updated_at: args[2] })
            }
            return { success: true, meta: { changes: 1 } }
          }
          if (/^UPDATE "?master_resume"?/i.test(norm)) {
            const setMatch = norm.match(/SET (.+) WHERE/i)
            const setCols = setMatch ? setMatch[1].split(',').map(p => p.split('=')[0].replace(/["`]/g, '').trim()) : []
            const id = args[setCols.length]
            const uid = args[setCols.length + 1]
            let changes = 0
            for (const row of tables.master_resume) {
              if (row.id === id && (!uid || row.user_id === uid)) {
                setCols.forEach((c, i) => { row[c] = args[i] })
                changes++
              }
            }
            return { success: true, meta: { changes } }
          }
          if (/^DELETE FROM "?item_variant"?/i.test(norm)) {
            const before = tables.item_variant.length
            if (/SELECT COUNT\(\*\)/i.test(norm)) {
              const siblingCount = tables.item_variant.filter(v => v.item_id === args[1]).length
              if (siblingCount > 1) {
                tables.item_variant = tables.item_variant.filter(v => v.id !== args[0])
              }
            } else {
              tables.item_variant = tables.item_variant.filter(v => v.id !== args[0])
            }
            return { success: true, meta: { changes: before - tables.item_variant.length } }
          }
          return { success: true, meta: { changes: 0 } }
        },
      }
      return stmt
    },
  }
  return d1 as unknown as D1Database & { _tables: typeof tables }
}

describe('functions/api/_masterService & dual-mode master AI routes', () => {
  it('supports master CRUD, clone, settings validation, last-variant guard, lineage filter, and cross-tenant isolation', async () => {
    const d1 = makeMasterTestD1()
    const db = getDb(d1)

    const m = await createMaster(db, d1, 'user_a', { name: '林见微的大简历' }, 'user')
    expect(m.defaultTemplateId).toBe('plain')

    await expect(
      updateMasterSettings(db, d1, 'user_a', m.id, { defaultTemplateId: 'nonexistent_tpl' }, 'user'),
    ).rejects.toThrow(/模板/)

    await updateMasterSettings(
      db,
      d1,
      'user_a',
      m.id,
      {
        defaultTemplateId: 'fg_06_london_minimal',
        headerMd: '# 林见微\n:email: lin@example.com',
        defaultPaperOptsJson: JSON.stringify({ paperSize: 'letter', atsBlind: true, color: '#ff0000' }),
      },
      'web_agent',
    )

    const { itemId, variantId } = await upsertMasterItem(
      db,
      d1,
      'user_a',
      {
        masterId: m.id,
        section: 'work',
        title: '腾讯 · 后台开发',
        period: '2023.07 - 至今',
        unified: true,
        variantLabel: '原始母本',
        variantKind: 'origin',
        contentMd: '- 主导核心网关重构',
      },
      'mcp_agent',
    )

    // Sole variant deletion MUST be rejected (Review Focus #4)
    await expect(deleteMasterVariant(db, d1, 'user_a', variantId, 'user')).rejects.toThrow(/至少保留/)

    const v2 = await createMasterVariant(
      db,
      d1,
      'user_a',
      { itemId, label: '高并发分支', kind: 'branch', contentMd: '- QPS 提升 3 倍' },
      'web_agent',
      'derive_variant',
    )
    await deleteMasterVariant(db, d1, 'user_a', v2.id, 'user')

    // Standalone legacy resume with auto-stamped master_id must NOT appear in derivedResumes (Review Focus #2)
    d1._tables.resume.push(
      {
        id: 'r_standalone_legacy',
        user_id: 'user_a',
        master_id: m.id,
        origin_kind: 'standalone',
        template_id: '22',
        title: '旧独立模板简历',
        target_jd: '',
        content_md: '',
        target_pages: 1,
        created_at: 100,
        updated_at: 100,
      },
      {
        id: 'r_derived_real',
        user_id: 'user_a',
        master_id: m.id,
        origin_kind: 'master_derived',
        template_id: '22',
        title: '真正派生简历',
        target_jd: '高级后端',
        content_md: '',
        target_pages: 1,
        created_at: 200,
        updated_at: 200,
      },
    )

    const bundle = await getMasterFullBundle(db, d1, 'user_a', m.id)
    expect(bundle?.derivedResumes?.map(r => r.id)).toEqual(['r_derived_real'])
    const stats = await listMastersWithStats(db, d1, 'user_a')
    expect(stats[0].derivedResumeCount).toBe(1)

    // Clone master copies items & variants
    const cloned = await cloneMaster(db, d1, 'user_a', m.id, '科研方向副本', 'user')
    const clonedBundle = await getMasterFullBundle(db, d1, 'user_a', cloned.id)
    expect(clonedBundle?.items).toHaveLength(1)
    expect(clonedBundle?.items[0].period).toBe('2023.07 - 至今')

    // Activities capture exact actors and enforce cross-tenant isolation (Review Focus #4)
    const acts = await listMasterActivities(d1, 'user_a', m.id, { order: 'desc' })
    expect(acts.some(a => a.actor === 'web_agent')).toBe(true)
    expect(acts.some(a => a.actor === 'mcp_agent')).toBe(true)
    expect(await getMasterFullBundle(db, d1, 'user_b', m.id)).toBeNull()
    expect(await listMasterActivities(d1, 'user_b', m.id)).toEqual([])
  })

  it('pure LLM synthesis functions parse spoken notes, derive branches, and tailor JD without D1 (guest/local parity)', async () => {
    const fakeEnv = { LLM_API_KEY: 'test-key', LLM_BASE_URL: 'https://api.example.com/v1', LLM_MODEL: 'test-model' }

    const notesDraft = await synthesizeNotesIntoMasterDraft(
      fakeEnv,
      {
        notes: '去年暑假在字节做了推荐召回，把延迟从80ms降到了35ms',
        existingItems: [],
        keepOriginNotes: true,
      },
      {
        fetchFn: async () =>
          new Response(
            JSON.stringify({
              choices: [
                {
                  message: {
                    content: JSON.stringify({
                      action: 'new_item',
                      section: 'internship',
                      title: '字节跳动 · 推荐算法实习生',
                      period: '2025.06 - 2025.09',
                      unified: false,
                      proLabel: '专业表达版',
                      proContentMd: '- **召回延迟优化**：重构多路召回检索链路，P99 延迟由 **80ms** 降至 **35ms**（降幅 **56%**）',
                      summary: '已整理为实习经历并提炼延迟优化成果',
                    }),
                  },
                },
              ],
            }),
            { status: 200, headers: { 'content-type': 'application/json' } },
          ),
      },
    )
    expect(notesDraft.ok).toBe(true)
    if (notesDraft.ok) {
      expect(notesDraft.draft.section).toBe('internship')
      expect(notesDraft.draft.originContentMd).toContain('延迟从80ms降到了35ms')
      expect(notesDraft.draft.proContentMd).toContain('35ms')
    }

    const derived = await synthesizeDerivedVariant(
      fakeEnv,
      {
        section: 'project',
        title: '分布式缓存网关',
        sourceContentMd: '- 做了热点探测和本地缓存，抗住了双十一流量',
        targetRole: '架构师版',
      },
      {
        fetchFn: async () =>
          new Response(
            JSON.stringify({
              choices: [
                {
                  message: {
                    content: JSON.stringify({
                      label: '架构师版',
                      contentMd: '- **高可用缓存架构**：设计多级缓存与动态热点探测方案，稳定承接大促峰值流量（[约 X 万 QPS]）',
                    }),
                  },
                },
              ],
            }),
            { status: 200, headers: { 'content-type': 'application/json' } },
          ),
      },
    )
    expect(derived.ok).toBe(true)
    if (derived.ok) {
      expect(derived.label).toBe('架构师版')
      expect(derived.contentMd).toContain('高可用缓存架构')
    }

    const tailored = await synthesizeJdTailoredResumeFromPool(
      fakeEnv,
      {
        masterName: '林见微',
        headerMd: '# 林见微\n:email: lin@example.com',
        defaultPaperOptsJson: JSON.stringify({ paperSize: 'letter', atsBlind: true, color: '#999999' }),
        jd: '招聘高级 Go 后端架构师',
        templateId: 'fg_02_silicon_mono',
        targetPages: 1,
        items: [
          {
            id: 'local_i_1',
            section: 'work',
            title: '字节跳动 · 后端研发',
            period: '2023 - 至今',
            unified: true,
            variants: [{ id: 'local_v_1', label: '默认', kind: 'origin', contentMd: '- Go 高并发微服务开发' }],
          },
        ],
      },
      {
        fetchFn: async () =>
          new Response(
            JSON.stringify({
              choices: [
                {
                  message: {
                    content: JSON.stringify({
                      title: '高级 Go 后端架构师 - 林见微',
                      selections: [
                        {
                          itemId: 'local_i_1',
                          variantId: 'local_v_1',
                          section: 'work',
                          contentMd: '- **Go 微服务架构**：主导核心高并发服务研发',
                          reason: '高度匹配 Go 架构岗',
                        },
                      ],
                    }),
                  },
                },
              ],
            }),
            { status: 200, headers: { 'content-type': 'application/json' } },
          ),
      },
    )
    expect(tailored.ok).toBe(true)
    if (tailored.ok) {
      expect(tailored.draft.contentMd).toContain('::: header')
      expect(tailored.draft.neutralPaperOpts).toEqual({ paperSize: 'letter', atsBlind: true })
    }
  })

  it('guest request to POST /api/ai/master/jd-tailor rejects plain templateId with 400 (no auth wall)', async () => {
    const d1 = makeMasterTestD1()
    const kvMap = new Map<string, string>()
    const env = {
      DB: d1,
      UPSTASH_KV: {
        get: async (k: string) => kvMap.get(k) ?? null,
        put: async (k: string, v: string) => { kvMap.set(k, v) },
        delete: async (k: string) => { kvMap.delete(k) },
      },
      LLM_API_KEY: 'test-key',
      LLM_BASE_URL: 'https://api.example.com/v1',
    }
    const res = await app.fetch(
      new Request('https://cvkit.test/api/ai/master/jd-tailor', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'cf-connecting-ip': '203.0.113.10' },
        body: JSON.stringify({
          mode: 'generate',
          jd: '招聘前端工程师',
          templateId: 'plain',
          snapshot: {
            name: '访客大简历',
            items: [
              {
                id: 'local_i_1',
                section: 'project',
                title: '项目A',
                variants: [{ id: 'local_v_1', label: '默认', kind: 'origin', contentMd: '- React' }],
              },
            ],
          },
        }),
      }),
      env as never,
    )
    // Must reach validation (400), NOT 401 unauthorized! (Review Focus #1 & #3)
    expect(res.status).toBe(400)
  })

  it('uses atomic conditional SQL delete in deleteMasterVariant (I5) and commits cloud spoken notes as web_agent/notes_ingest with master-scope isolation (I3 & I7)', async () => {
    const d1 = makeMasterTestD1()
    const seenSqls: string[] = []
    const origPrepare = d1.prepare.bind(d1)
    ;(d1 as unknown as { prepare: (sql: string) => unknown }).prepare = (sql: string) => {
      seenSqls.push(sql)
      return origPrepare(sql)
    }

    const db = getDb(d1)
    const m1 = await createMaster(db, d1, 'u_fix', { name: '母库1' })
    const m2 = await createMaster(db, d1, 'u_fix', { name: '母库2' })
    const itemM2 = await upsertMasterItem(
      db,
      d1,
      'u_fix',
      { masterId: m2.id, section: 'project', title: 'M2条目', variantLabel: '母本', variantKind: 'origin', contentMd: '- M2' },
      'user',
    )

    // I7: commitSpokenNotesToCloudMaster writes web_agent + notes_ingest
    const committed = await commitSpokenNotesToCloudMaster(db, d1, 'u_fix', m1.id, {
      action: 'new_item',
      section: 'project',
      title: '语音整理项目',
      period: '2025.05 - 2025.09',
      unified: false,
      keepOriginNotes: true,
      originLabel: '原始口语母本',
      originContentMd: '- 我做了一个很厉害的语音项目',
      proLabel: '专业表达版',
      proContentMd: '- **语音项目**：主导核心实现，响应提速 **45%**',
      summary: '整理语音项目入库',
    })
    expect(committed.variantIds).toHaveLength(2)
    const actsM1 = await listMasterActivities(d1, 'u_fix', m1.id, { actor: 'web_agent' })
    expect(actsM1.some(a => a.action === 'notes_ingest')).toBe(true)

    // I3: commitSpokenNotesToCloudMaster rejects append_branch targeting an item in another master (m2 != m1)
    await expect(
      commitSpokenNotesToCloudMaster(db, d1, 'u_fix', m1.id, {
        action: 'append_branch',
        targetItemId: itemM2.itemId,
        section: 'project',
        title: 'M2条目',
        period: '',
        unified: false,
        keepOriginNotes: false,
        originLabel: '母本',
        originContentMd: '',
        proLabel: '跨库分支',
        proContentMd: '- 不应写入M2',
        summary: '跨库尝试',
      }),
    ).rejects.toThrow()

    // I5: deleteMasterVariant uses atomic conditional SQL (> 1 count guard)
    await deleteMasterVariant(db, d1, 'u_fix', committed.variantIds[1], 'user')
    expect(seenSqls.some(sql => /DELETE FROM item_variant WHERE id = \? AND \(SELECT COUNT\(\*\) FROM item_variant WHERE item_id = \?\) > 1/i.test(sql))).toBe(true)
  })
})
