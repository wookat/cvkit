import { describe, expect, it } from 'vitest'
import app from './[[route]]'
import { toBase64Url } from '../../shared/zalize-auth/pkce'

async function makeKey(kid: string) {
  const pair = (await crypto.subtle.generateKey({ name: 'Ed25519' }, true, ['sign', 'verify'])) as CryptoKeyPair
  const pub = (await crypto.subtle.exportKey('jwk', pair.publicKey)) as JsonWebKey & { kid?: string; alg?: string }
  pub.kid = kid
  pub.alg = 'EdDSA'
  return { privateKey: pair.privateKey, pub }
}

async function signJwt(privateKey: CryptoKey, kid: string, payload: Record<string, unknown>) {
  const enc = new TextEncoder()
  const h = toBase64Url(enc.encode(JSON.stringify({ alg: 'EdDSA', typ: 'JWT', kid })))
  const p = toBase64Url(enc.encode(JSON.stringify(payload)))
  const sig = new Uint8Array(await crypto.subtle.sign({ name: 'Ed25519' }, privateKey, enc.encode(`${h}.${p}`)))
  return `${h}.${p}.${toBase64Url(sig)}`
}

function makeEnv(opts: {
  pub: JsonWebKey
  tierByUser?: Record<string, 'free' | 'pro' | 'max'>
  llmKey?: string
  capturedLlm?: string[]
  capturedRenderHtml?: string[]
}) {
  const kvMap = new Map<string, string>()
  const tables: Record<string, any[]> = {
    user_state: [],
    mcp_tokens: [],
    user_checkins: [],
    user_favorites: [],
    master_resume: [],
    resume_item: [],
    item_variant: [],
    master_activity: [],
    resume: [],
    resume_selection: [],
    resume_extra: [],
    resume_version: [],
    job_progress: [],
    job_progress_events: [],
    posts: [],
    post_comments: [],
    post_reactions: [],
    mianjing_entries: [],
    ops_events: [],
    template_stats: [],
    template_daily_stats: [],
    community_templates: [],
  }

  const db: any = {
    _tables: tables,
    async batch(stmts: any[]) {
      const results = []
      for (const st of stmts) results.push(await st.run())
      return results
    },
    prepare(sql: string) {
      let args: any[] = []
      const norm = sql.replace(/\s+/g, ' ').trim()

      const selectRows = (): { cols: string[]; rows: any[] } => {
        if (/SELECT COUNT\(\*\) c FROM (\w+)/i.test(norm)) {
          const tbl = norm.match(/FROM (\w+)/i)![1]
          let list = tables[tbl] ?? []
          if (/WHERE user_id\s*=\s*\?/i.test(norm)) list = list.filter(r => r.user_id === args[0])
          return { cols: ['c'], rows: [{ c: list.length }] }
        }
        if (/FROM mcp_tokens/i.test(norm)) {
          if (/WHERE token_hash\s*=\s*\?/i.test(norm)) {
            const hit = tables.mcp_tokens.filter(t => t.token_hash === args[0])
            return { cols: ['id', 'user_id'], rows: hit }
          }
          if (/WHERE user_id\s*=\s*\?/i.test(norm)) {
            const hit = tables.mcp_tokens.filter(t => t.user_id === args[0])
            return { cols: ['id', 'name', 'token_prefix', 'last_used_at', 'created_at'], rows: hit }
          }
        }
        if (/FROM user_state/i.test(norm)) {
          if (/WHERE user_id\s*=\s*\?/i.test(norm)) {
            const hit = tables.user_state.filter(u => u.user_id === args[0])
            if (/beta_gift_tier/i.test(norm)) {
              return { cols: ['beta_gift_tier', 'beta_gift_expires_at'], rows: hit }
            }
            return { cols: ['user_id', 'email', 'name', 'ai_credits', 'cached_tier', 'cached_tier_expires_at'], rows: hit }
          }
          return {
            cols: ['user_id', 'email', 'name', 'ai_credits', 'cached_tier', 'beta_gift_tier', 'created_at', 'updated_at'],
            rows: tables.user_state,
          }
        }
        if (/FROM user_checkins/i.test(norm)) {
          const hit = tables.user_checkins.filter(x => x.user_id === args[0])
          return { cols: ['day'], rows: hit }
        }
        if (/FROM "?master_resume"?/i.test(norm)) {
          let hit = tables.master_resume
          if (/where.*"id"\s*=\s*\?.*and.*"user_id"\s*=\s*\?/i.test(norm)) {
            hit = hit.filter(m => m.id === args[0] && m.user_id === args[1])
          } else if (/where.*"user_id"\s*=\s*\?/i.test(norm)) {
            hit = hit.filter(m => m.user_id === args[0])
          }
          if (/select "id"/i.test(norm)) return { cols: ['id'], rows: hit }
          return {
            cols: ['id', 'user_id', 'name', 'default_template_id', 'header_md', 'default_paper_opts_json', 'created_at', 'updated_at'],
            rows: hit.map(m => ({ default_template_id: 'plain', header_md: '', default_paper_opts_json: '{}', ...m })),
          }
        }
        if (/FROM "?resume_item"?/i.test(norm)) {
          let hit = tables.resume_item
          if (/where.*"master_id"\s*=\s*\?/i.test(norm)) hit = hit.filter(i => i.master_id === args[0])
          else if (/where.*"id"\s*=\s*\?/i.test(norm)) hit = hit.filter(i => i.id === args[0])
          else if (/where.*"id"\s+in/i.test(norm)) hit = hit.filter(i => args.includes(i.id))
          if (/select "master_id"/i.test(norm)) return { cols: ['master_id'], rows: hit }
          return {
            cols: ['id', 'master_id', 'section', 'title', 'period', 'unified', 'sort', 'meta_json', 'created_at', 'updated_at'],
            rows: hit.map(i => ({ period: '', unified: 0, ...i })),
          }
        }
        if (/FROM "?item_variant"?/i.test(norm)) {
          let hit = tables.item_variant
          if (/where.*"item_id"\s+in/i.test(norm)) hit = hit.filter(v => args.includes(v.item_id))
          else if (/where.*"id"\s+in/i.test(norm)) hit = hit.filter(v => args.includes(v.id))
          else if (/where.*"item_id"\s*=\s*\?/i.test(norm)) hit = hit.filter(v => v.item_id === args[0])
          else if (/where.*"id"\s*=\s*\?/i.test(norm)) hit = hit.filter(v => v.id === args[0])
          return {
            cols: ['id', 'item_id', 'label', 'kind', 'content_md', 'created_at', 'updated_at'],
            rows: hit.map(v => ({ kind: 'branch', updated_at: v.created_at ?? 0, ...v })),
          }
        }
        if (/FROM "?master_activity"?/i.test(norm)) {
          const hit = tables.master_activity.filter(a => a.master_id === args[0] && a.user_id === args[1])
          return {
            cols: ['id', 'master_id', 'actor', 'action', 'target_item_id', 'target_variant_id', 'target_resume_id', 'summary', 'detail_json', 'created_at'],
            rows: hit,
          }
        }
        if (/FROM "?resume_selection"?/i.test(norm)) {
          const hit = tables.resume_selection.filter(s => s.resume_id === args[0])
          return { cols: ['resume_id', 'item_id', 'variant_id', 'ord', 'overrides_json'], rows: hit }
        }
        if (/FROM resume r WHERE r\.user_id\s*=\s*\?/i.test(norm) && /AS shared/i.test(norm)) {
          const hit = tables.resume
            .filter(r => r.user_id === args[0])
            .map(r => ({
              origin_kind: 'standalone',
              ...r,
              shared: tables.resume_extra.some(e => e.resume_id === r.id && e.field_key === 'share_on' && e.value_md === '1') ? 1 : 0,
            }))
          return {
            cols: ['id', 'user_id', 'master_id', 'origin_kind', 'template_id', 'title', 'target_jd', 'content_md', 'target_pages', 'created_at', 'updated_at', 'shared'],
            rows: hit,
          }
        }
        if (/FROM "?resume_extra"?/i.test(norm)) {
          let hit = tables.resume_extra
          if (/where.*"?resume_id"?\s+in/i.test(norm)) hit = hit.filter(e => args.includes(e.resume_id))
          else if (/where.*"?resume_id"?\s*=\s*\?/i.test(norm)) hit = hit.filter(e => e.resume_id === args[0])
          if (/field_key\s*=\s*'share_on'/i.test(norm)) hit = hit.filter(e => e.field_key === 'share_on' && e.value_md === '1')
          return { cols: ['resume_id', 'field_key', 'value_md'], rows: hit }
        }
        if (/FROM (?:"resume"|resume)(?:\s|$)/i.test(norm)) {
          let hit = tables.resume
          if (/where.*user_id\s*=\s*\?.*and.*master_id\s*=\s*\?.*and.*origin_kind\s*=\s*'master_derived'/i.test(norm)) {
            hit = hit.filter(r => r.user_id === args[0] && r.master_id === args[1] && r.origin_kind === 'master_derived')
          } else if (/where.*"id"\s*=\s*\?.*and.*"user_id"\s*=\s*\?/i.test(norm)) {
            hit = hit.filter(r => r.id === args[0] && r.user_id === args[1])
          } else if (/where.*"user_id"\s*=\s*\?/i.test(norm) || /where user_id\s*=\s*\?/i.test(norm)) {
            hit = hit.filter(r => r.user_id === args[0])
          }
          return {
            cols: ['id', 'user_id', 'master_id', 'origin_kind', 'template_id', 'title', 'target_jd', 'content_md', 'target_pages', 'created_at', 'updated_at'],
            rows: hit.map(r => ({ origin_kind: 'standalone', ...r })),
          }
        }
        if (/FROM job_progress_events/i.test(norm)) {
          const hit = tables.job_progress_events.filter(e => e.progress_id === args[0])
          return { cols: ['id', 'status', 'time'], rows: hit }
        }
        if (/FROM job_progress/i.test(norm)) {
          let hit = tables.job_progress
          if (/WHERE id\s*=\s*\? AND user_id\s*=\s*\?/i.test(norm)) hit = hit.filter(p => p.id === args[0] && p.user_id === args[1])
          else if (/WHERE user_id\s*=\s*\?/i.test(norm)) hit = hit.filter(p => p.user_id === args[0])
          if (/AS updatedAt/i.test(norm)) {
            const mapped = hit.map(p => ({
              id: p.id,
              name: p.name,
              post: p.post,
              workLocation: p.work_location ?? p.workLocation ?? '',
              status: p.status,
              channel: p.channel ?? '',
              link: p.link ?? '',
              mark: p.mark ?? '',
              resumeId: p.resume_id ?? p.resumeId ?? null,
              updatedAt: p.updated_at ?? p.updatedAt ?? 0,
            }))
            return { cols: ['id', 'name', 'post', 'workLocation', 'status', 'channel', 'link', 'mark', 'resumeId', 'updatedAt'], rows: mapped }
          }
          return { cols: ['id', 'user_id', 'name', 'post', 'status'], rows: hit }
        }
        if (/FROM ops_events/i.test(norm)) {
          if (/AS createdAt/i.test(norm)) {
            const mapped = tables.ops_events.map(e => ({ kind: e.kind, detail: e.detail, username: e.username, createdAt: e.created_at }))
            return { cols: ['kind', 'detail', 'username', 'createdAt'], rows: mapped }
          }
          return { cols: ['kind', 'detail', 'username', 'created_at'], rows: tables.ops_events }
        }
        if (/FROM template_stats/i.test(norm)) {
          const rows = tables.template_stats.map(s => ({ id: s.template_id, uses: s.uses_count ?? 0, favs: s.fav_count ?? 0 }))
          return { cols: ['id', 'uses', 'favs'], rows }
        }
        if (/FROM template_daily_stats/i.test(norm)) {
          const sinceDay = args[0] ?? ''
          const sums = new Map<string, number>()
          for (const r of tables.template_daily_stats) {
            if (sinceDay && r.day < sinceDay) continue
            sums.set(r.template_id, (sums.get(r.template_id) ?? 0) + (r.uses ?? 0))
          }
          const rows = [...sums.entries()].map(([id, recent]) => ({ id, recent }))
          return { cols: ['id', 'recent'], rows }
        }
        if (/FROM community_templates/i.test(norm)) {
          return { cols: Object.keys(tables.community_templates[0] ?? {}), rows: tables.community_templates }
        }
        return { cols: [], rows: [] }
      }

      const stmt: any = {
        bind(...a: any[]) {
          if (a.length > 100) throw new Error('D1_MAX_BIND_PARAMS')
          args = a
          return stmt
        },
        async first() {
          const { rows } = selectRows()
          return rows[0] ?? null
        },
        async all() {
          const { rows } = selectRows()
          return { results: rows }
        },
        async raw() {
          const { cols, rows } = selectRows()
          return rows.map(r => cols.map(c => r[c] ?? null))
        },
        async run() {
          if (/^INSERT OR IGNORE INTO user_state/i.test(norm)) {
            const [user_id, email, name, ai_credits, cached_tier, cached_tier_expires_at, created_at, updated_at] = args
            if (!tables.user_state.some(u => u.user_id === user_id)) {
              tables.user_state.push({ user_id, email, name, ai_credits, cached_tier, cached_tier_expires_at, created_at, updated_at })
            }
            return { meta: { changes: 1 } }
          }
          if (/^UPDATE user_state SET ai_credits = ai_credits - 1/i.test(norm)) {
            const u = tables.user_state.find(x => x.user_id === args[1])
            if (u && u.ai_credits > 0) { u.ai_credits -= 1; return { meta: { changes: 1 } } }
            return { meta: { changes: 0 } }
          }
          if (/^UPDATE user_state SET ai_credits = ai_credits \+ 1/i.test(norm)) {
            const u = tables.user_state.find(x => x.user_id === args[1])
            if (u) { u.ai_credits += 1; return { meta: { changes: 1 } } }
            return { meta: { changes: 0 } }
          }
          if (/^UPDATE user_state SET /i.test(norm) && !/ai_credits = ai_credits [+-] 1/i.test(norm) && !/^UPDATE user_state SET cached_tier = \?/i.test(norm)) {
            const setPart = norm.match(/^UPDATE user_state SET (.+?) WHERE/i)?.[1] ?? ''
            const assignments = setPart.split(',').map(s => s.trim())
            let bindIdx = 0
            const updates: Record<string, unknown> = {}
            for (const item of assignments) {
              const [colRaw, rhsRaw] = item.split('=').map(s => s.trim())
              const col = colRaw.replace(/"/g, '')
              if (rhsRaw === '?') {
                updates[col] = args[bindIdx++]
              } else if (/^NULL$/i.test(rhsRaw)) {
                updates[col] = null
              }
            }
            const uidTarget = args[bindIdx]
            const u = tables.user_state.find(x => x.user_id === uidTarget)
            if (u) {
              Object.assign(u, updates)
              return { meta: { changes: 1 } }
            }
            return { meta: { changes: 0 } }
          }
          if (/^UPDATE user_state SET cached_tier = \?/i.test(norm)) {
            const u = tables.user_state.find(x => x.user_id === args[3])
            if (u) { u.cached_tier = args[0]; u.cached_tier_expires_at = args[1] }
            return { meta: { changes: 1 } }
          }
          if (/^INSERT INTO mcp_tokens/i.test(norm)) {
            const [id, user_id, name, token_prefix, token_hash, created_at] = args
            tables.mcp_tokens.push({ id, user_id, name, token_prefix, token_hash, last_used_at: null, created_at })
            return { meta: { changes: 1 } }
          }
          if (/^DELETE FROM mcp_tokens/i.test(norm)) {
            const before = tables.mcp_tokens.length
            tables.mcp_tokens = tables.mcp_tokens.filter(t => !(t.id === args[0] && t.user_id === args[1]))
            return { meta: { changes: before - tables.mcp_tokens.length } }
          }
          if (/^INSERT INTO "?master_resume"?/i.test(norm)) {
            const colsMatch = norm.match(/\(([^)]+)\)\s*values/i)
            const cols = colsMatch ? colsMatch[1].split(',').map(c => c.replace(/"/g, '').trim()) : []
            const obj: any = { default_template_id: 'plain', header_md: '', default_paper_opts_json: '{}' }
            cols.forEach((c, idx) => { obj[c] = args[idx] })
            tables.master_resume.push(obj)
            return { meta: { changes: 1 } }
          }
          if (/^INSERT INTO "?master_activity"?/i.test(norm)) {
            const colsMatch = norm.match(/\(([^)]+)\)\s*values/i)
            const cols = colsMatch ? colsMatch[1].split(',').map(c => c.replace(/"/g, '').trim()) : []
            const obj: any = { id: tables.master_activity.length + 1 }
            cols.forEach((c, idx) => { obj[c] = args[idx] })
            tables.master_activity.push(obj)
            return { meta: { changes: 1 } }
          }
          if (/^DELETE FROM "?master_activity"?/i.test(norm)) {
            tables.master_activity = tables.master_activity.filter(a => !(a.master_id === args[0] && a.user_id === args[1]))
            return { meta: { changes: 1 } }
          }
          if (/^DELETE FROM "?master_resume"?/i.test(norm)) {
            const before = tables.master_resume.length
            tables.master_resume = tables.master_resume.filter(m => !(m.id === args[0] && m.user_id === args[1]))
            return { meta: { changes: before - tables.master_resume.length } }
          }
          if (/^UPDATE resume SET master_id = NULL/i.test(norm)) {
            let changes = 0
            const mid = args[args.length - 2]
            const uidVal = args[args.length - 1]
            for (const r of tables.resume) {
              if (r.master_id === mid && r.user_id === uidVal) { r.master_id = null; changes++ }
            }
            return { meta: { changes } }
          }
          if (/^DELETE FROM (?:"resume"|resume)\s+WHERE/i.test(norm)) {
            const before = tables.resume.length
            tables.resume = tables.resume.filter(r => !(r.id === args[0] && r.user_id === args[1]))
            return { meta: { changes: before - tables.resume.length } }
          }
          if (/^INSERT INTO (?:"resume"|resume)\s*\(/i.test(norm)) {
            const colsMatch = norm.match(/\(([^)]+)\)\s*values/i)
            const cols = colsMatch ? colsMatch[1].split(',').map(c => c.replace(/"/g, '').trim()) : []
            const obj: any = { content_md: '', target_pages: null, target_jd: '', title: '' }
            cols.forEach((c, idx) => { obj[c] = args[idx] })
            tables.resume.push(obj)
            return { meta: { changes: 1 } }
          }
          if (/^UPDATE "?resume"? SET/i.test(norm)) {
            const rid = args[args.length - 1]
            const row = tables.resume.find(r => r.id === rid)
            if (row && norm.includes('"content_md" = ?')) row.content_md = args[0]
            return { meta: { changes: row ? 1 : 0 } }
          }
          if (/^DELETE FROM "?resume_selection"?/i.test(norm)) {
            const before = tables.resume_selection.length
            tables.resume_selection = tables.resume_selection.filter(s => s.resume_id !== args[0])
            return { meta: { changes: before - tables.resume_selection.length } }
          }
          if (/^INSERT INTO "?resume_selection"?/i.test(norm)) {
            const [resume_id, item_id, variant_id, ord, overrides_json] = args
            if (tables.resume_selection.some(s => s.resume_id === resume_id && s.item_id === item_id)) {
              throw new Error('UNIQUE constraint failed: resume_selection.resume_id, resume_selection.item_id')
            }
            tables.resume_selection.push({ resume_id, item_id, variant_id, ord, overrides_json })
            return { meta: { changes: 1 } }
          }
          if (/^DELETE FROM job_progress\b/i.test(norm)) {
            const before = tables.job_progress.length
            tables.job_progress = tables.job_progress.filter(p => !(p.id === args[0] && p.user_id === args[1]))
            return { meta: { changes: before - tables.job_progress.length } }
          }
          if (/^UPDATE job_progress SET/i.test(norm)) {
            const pid = args[args.length - 2]
            const uidVal = args[args.length - 1]
            const row = tables.job_progress.find(p => p.id === pid && p.user_id === uidVal)
            return { meta: { changes: row ? 1 : 0 } }
          }
          if (/^INSERT INTO job_progress_events/i.test(norm)) {
            tables.job_progress_events.push({ progress_id: args[0], status: args[1], time: args[2] })
            return { meta: { changes: 1 } }
          }
          if (/^INSERT INTO ops_events/i.test(norm)) {
            tables.ops_events.push({ kind: args[0], detail: args[1], username: args[2], created_at: args[3] })
            return { meta: { changes: 1 } }
          }
          if (/^INSERT INTO template_stats/i.test(norm)) {
            const tplId = args[0]
            const existing = tables.template_stats.find(s => s.template_id === tplId)
            const isFav = /fav_count\s*=\s*fav_count\s*\+\s*1/i.test(norm)
            if (existing) {
              if (isFav) existing.fav_count = (existing.fav_count ?? 0) + 1
              else existing.uses_count = (existing.uses_count ?? 0) + 1
            } else {
              tables.template_stats.push({
                template_id: tplId,
                uses_count: isFav ? 0 : 1,
                fav_count: isFav ? 1 : 0,
                updated_at: args[args.length - 1],
              })
            }
            return { meta: { changes: 1 } }
          }
          if (/^INSERT INTO template_daily_stats/i.test(norm)) {
            const [tplId, day] = args
            const existing = tables.template_daily_stats.find(s => s.template_id === tplId && s.day === day)
            if (existing) existing.uses = (existing.uses ?? 0) + 1
            else tables.template_daily_stats.push({ template_id: tplId, day, uses: 1 })
            return { meta: { changes: 1 } }
          }
          if (/^INSERT INTO community_templates/i.test(norm)) {
            const colsMatch = norm.match(/\(([^)]+)\)\s*values/i)
            const cols = colsMatch ? colsMatch[1].split(',').map(c => c.replace(/"/g, '').trim()) : []
            const obj: any = {}
            cols.forEach((c, idx) => { obj[c] = args[idx] })
            tables.community_templates.push(obj)
            return { meta: { changes: 1 } }
          }
          return { meta: { changes: 1 } }
        },
      }
      return stmt
    },
  }

  const env: any = {
    DB: db,
    UPSTASH_KV: {
      get: async (k: string) => kvMap.get(k) ?? null,
      put: async (k: string, v: string) => { kvMap.set(k, v) },
      delete: async (k: string) => { kvMap.delete(k) },
    },
    LLM_API_KEY: opts.llmKey ?? 'test-llm-key',
    LLM_BASE_URL: 'https://llm.test/v1',
    LLM_MODEL: 'test-model',
    ASSETS: {
      fetch: async () => new Response(JSON.stringify({ slug: 'cv-22', primaryColor: '#000', primaryBgColor: '#333', font: 'Noto Sans SC', lineHeight: 25 }), { status: 200 }),
    },
    ZACCOUNT: {
      fetch: async (input: RequestInfo | URL, init?: RequestInit) => {
        const u = new URL(typeof input === 'string' ? input : input.toString())
        if (u.pathname === '/api/auth/jwks') return new Response(JSON.stringify({ keys: [opts.pub] }))
        if (u.pathname === '/api/entitlements') {
          const auth = new Headers(init?.headers).get('Authorization') || ''
          const payloadPart = auth.split('.')[1]
          let sub = u.searchParams.get('userId') || 'u_free'
          if (payloadPart) {
            const pad = payloadPart.length % 4 === 0 ? '' : '='.repeat(4 - (payloadPart.length % 4))
            sub = JSON.parse(atob(payloadPart.replace(/-/g, '+').replace(/_/g, '/') + pad)).sub
          }
          const tier = opts.tierByUser?.[sub] ?? 'free'
          return new Response(JSON.stringify({
            userId: sub, appSlug: 'cvkit', tier, isPro: tier !== 'free',
            primaryPlan: tier === 'free' ? null : `cvkit_${tier}`, expiresAt: null, isLifetime: tier !== 'free', features: {}, activeEntitlements: [],
          }))
        }
        return new Response('not found', { status: 404 })
      },
    },
    RENDERER: {
      fetch: async (_url: string, init: RequestInit) => {
        const b = JSON.parse(String(init.body))
        opts.capturedRenderHtml?.push(b.html)
        return new Response(new Uint8Array([37, 80, 68, 70]), {
          status: 200,
          headers: { 'x-page-count': '1', 'x-content-height': '800', 'x-overflow-px': '0', 'x-fits': 'true' },
        })
      },
    },
  }
  return { env, tables }
}

describe('overhauled /api/* and /api/mcp', () => {
  it('removes legacy auth, order, and v1 migration endpoints (returns 404 even when authenticated)', async () => {
    const key = await makeKey('k-api')
    const nowSec = Math.floor(Date.now() / 1000)
    const jwt = await signJwt(key.privateKey, 'k-api', {
      sub: 'u_check', email: 'c@zalize.com', name: 'C', email_verified: true,
      role: 'user', permissions: [], tier: 'free',
      iss: 'https://account.zalize.com', aud: 'zalize', iat: nowSec - 5, exp: nowSec + 600,
    })
    const { env } = makeEnv({ pub: key.pub })
    for (const [method, path] of [
      ['POST', '/api/auth/login'],
      ['POST', '/api/auth/register'],
      ['GET', '/api/orders'],
      ['POST', '/api/migrate/v1'],
    ] as const) {
      const rAnon = await app.fetch(new Request(`https://codecv.zalize.com${path}`, { method }), env)
      expect(rAnon.status).toBe(401)
      const rAuthed = await app.fetch(new Request(`https://codecv.zalize.com${path}`, {
        method, headers: { Authorization: `Bearer ${jwt}` },
      }), env)
      expect(rAuthed.status).toBe(404)
    }

    // Invalid Zod payload returns 400 (not 500)
    const badResume = await app.fetch(new Request('https://codecv.zalize.com/api/resumes', {
      method: 'POST',
      headers: { 'content-type': 'application/json', Authorization: `Bearer ${jwt}` },
      body: JSON.stringify({ title: 'missing templateId' }),
    }), env)
    expect(badResume.status).toBe(400)
  })

  it('returns Z Account identity, quotas, and split Admin RBAC flags on /api/me and /api/admin/*', async () => {
    const key = await makeKey('k-rbac')
    const nowSec = Math.floor(Date.now() / 1000)
    const mkTok = (sub: string, role: string, permissions: string[], tier = 'free') =>
      signJwt(key.privateKey, 'k-rbac', {
        sub, email: `${sub}@zalize.com`, name: sub, email_verified: true, role, permissions, tier,
        iss: 'https://account.zalize.com', aud: 'zalize', iat: nowSec - 5, exp: nowSec + 600,
      })

    const { env, tables } = makeEnv({ pub: key.pub, tierByUser: { u_viewer: 'free', u_admin: 'pro', u_norm: 'free' } })
    tables.user_state.push({ user_id: 'u_norm', email: 'u_norm@zalize.com', name: 'u_norm', ai_credits: 10, cached_tier: 'free', cached_tier_expires_at: null, created_at: 1, updated_at: 1 })

    const viewerJwt = await mkTok('u_viewer', 'viewer', ['zaccount:console'])
    const operatorJwt = await mkTok('u_operator', 'operator', ['zaccount:console'])
    const adminJwt = await mkTok('u_admin', 'admin', ['zaccount:console', 'zaccount:users:write'], 'pro')
    const normJwt = await mkTok('u_norm', 'user', [])

    const meRes = await app.fetch(new Request('https://codecv.zalize.com/api/me', { headers: { Authorization: `Bearer ${adminJwt}` } }), env)
    expect(meRes.status).toBe(200)
    const me = await meRes.json() as any
    expect(me.userId).toBe('u_admin')
    expect(me.tier).toBe('pro')
    expect(me.cvQuota).toBe(-1)
    expect(me.betaMode).toBe(true)
    expect(me.canReadAdmin).toBe(true)
    expect(me.canWriteAdmin).toBe(true)

    // viewer and operator can read admin stats but get 403 on PATCH /api/admin/users/:id
    for (const staffTok of [viewerJwt, operatorJwt]) {
      const stRes = await app.fetch(new Request('https://codecv.zalize.com/api/admin/stats', { headers: { Authorization: `Bearer ${staffTok}` } }), env)
      expect(stRes.status).toBe(200)
      const pRes = await app.fetch(new Request('https://codecv.zalize.com/api/admin/users/u_norm', {
        method: 'PATCH', headers: { 'content-type': 'application/json', Authorization: `Bearer ${staffTok}` },
        body: JSON.stringify({ aiCredits: 99 }),
      }), env)
      expect(pRes.status).toBe(403)
    }

    // normal user blocked from admin stats
    const nStats = await app.fetch(new Request('https://codecv.zalize.com/api/admin/stats', { headers: { Authorization: `Bearer ${normJwt}` } }), env)
    expect(nStats.status).toBe(403)

    // admin can update aiCredits and gift beta Max membership
    const aPatch = await app.fetch(new Request('https://codecv.zalize.com/api/admin/users/u_norm', {
      method: 'PATCH', headers: { 'content-type': 'application/json', Authorization: `Bearer ${adminJwt}` },
      body: JSON.stringify({ aiCredits: 50, betaGiftTier: 'max' }),
    }), env)
    expect(aPatch.status).toBe(200)
    const normMe = await (
      await app.fetch(new Request('https://codecv.zalize.com/api/me', { headers: { Authorization: `Bearer ${normJwt}` } }), env)
    ).json() as any
    expect(normMe.tier).toBe('max')
    expect(normMe.isPro).toBe(true)
    expect(normMe.betaGiftTier).toBe('max')
    expect(normMe.entitlementSource).toBe('beta_gift')
  })

  it('supports cvk_* MCP token lifecycle, unlimited beta resume storage, free beta Max claim & watermark removal', async () => {
    const key = await makeKey('k-mcp')
    const nowSec = Math.floor(Date.now() / 1000)
    const jwt = await signJwt(key.privateKey, 'k-mcp', {
      sub: 'u_mcp', email: 'mcp@zalize.com', name: 'Mcp', email_verified: true,
      role: 'user', permissions: [], tier: 'free',
      iss: 'https://account.zalize.com', aud: 'zalize', iat: nowSec - 5, exp: nowSec + 600,
    })
    const capturedHtml: string[] = []
    const { env, tables } = makeEnv({ pub: key.pub, tierByUser: { u_mcp: 'free' }, capturedRenderHtml: capturedHtml })

    // Create MCP token via API
    const createRes = await app.fetch(new Request('https://codecv.zalize.com/api/mcp-tokens', {
      method: 'POST', headers: { 'content-type': 'application/json', Authorization: `Bearer ${jwt}` },
      body: JSON.stringify({ name: 'Cursor' }),
    }), env)
    expect(createRes.status).toBe(201)
    const { id: tokenId, token: cvk } = await createRes.json() as any
    expect(cvk.startsWith('cvk_')).toBe(true)

    // Seed a master + 1 item + 1 variant + 3 existing resumes
    tables.master_resume.push({ id: 'm1', user_id: 'u_mcp', name: 'Master', created_at: 1, updated_at: 1 })
    tables.resume_item.push({ id: 'i1', master_id: 'm1', section: 'project', title: 'P1', sort: 0, meta_json: '{}', created_at: 1, updated_at: 1 })
    tables.item_variant.push({ id: 'v1', item_id: 'i1', label: '默认', content_md: '- did X', created_at: 1 })
    for (let k = 0; k < 3; k++) {
      tables.resume.push({ id: `r${k}`, user_id: 'u_mcp', master_id: 'm1', template_id: 'fg_26_cn_tech_senior', title: `R${k}`, target_jd: '', content_md: '## R', target_pages: 1, created_at: 1, updated_at: 1 })
    }

    const mcpCall = (name: string, args: Record<string, unknown>, bearer = cvk) =>
      app.fetch(new Request('https://codecv.zalize.com/api/mcp', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          Accept: 'application/json, text/event-stream',
          Authorization: `Bearer ${bearer}`,
        },
        body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } }),
      }), env)

    // During public beta, resume_select succeeds beyond 3 resumes (unlimited cloud storage!)
    const selRes = await mcpCall('resume_select', { masterId: 'm1', templateId: 'fg_26_cn_tech_senior', targetJd: 'FE', selections: [{ itemId: 'i1', variantId: 'v1', ord: 0 }] })
    expect(selRes.status).toBe(200)
    const selBody = await selRes.text()
    expect(selBody).not.toContain('quota')
    expect(selBody).toContain('resumeId')

    // resume_inspect stays unwatermarked
    const inspRes = await mcpCall('resume_inspect', { resumeId: 'r0', templateId: 'fg_26_cn_tech_senior' })
    expect(inspRes.status).toBe(200)
    const inspBody = await inspRes.text()
    expect(inspBody).toContain('image/png')
    expect(capturedHtml.length).toBeGreaterThanOrEqual(1)
    expect(capturedHtml[capturedHtml.length - 1]).not.toContain('由 cvkit 制作')

    // resume_export applies watermark for free tier before claiming beta gift
    const expRes = await mcpCall('resume_export', { resumeId: 'r0' })
    expect(expRes.status).toBe(200)
    const expBody = await expRes.text()
    expect(expBody).toContain('application/pdf')
    expect(capturedHtml[capturedHtml.length - 1]).toContain('codecv.zalize.com')

    // Self-service free beta Max membership claim via POST /api/beta-gift immediately unlocks watermark-free export on MCP too!
    const giftRes = await app.fetch(new Request('https://codecv.zalize.com/api/beta-gift', {
      method: 'POST',
      headers: { 'content-type': 'application/json', Authorization: `Bearer ${jwt}` },
      body: JSON.stringify({ tier: 'max' }),
    }), env)
    expect(giftRes.status).toBe(200)
    const giftJson = await giftRes.json() as any
    expect(giftJson.tier).toBe('max')
    expect(giftJson.isPro).toBe(true)
    expect(giftJson.cvQuota).toBe(-1)

    const expProRes = await mcpCall('resume_export', { resumeId: 'r0' })
    expect(expProRes.status).toBe(200)
    const expProBody = await expProRes.text()
    expect(expProBody).toContain('application/pdf')
    expect(capturedHtml[capturedHtml.length - 1]).not.toContain('由 cvkit 制作')

    // Revoking token immediately blocks MCP
    const delRes = await app.fetch(new Request(`https://codecv.zalize.com/api/mcp-tokens/${tokenId}`, {
      method: 'DELETE', headers: { Authorization: `Bearer ${jwt}` },
    }), env)
    expect(delRes.status).toBe(200)
    const afterDel = await mcpCall('master_list', {})
    expect(afterDel.status).toBe(401)
  })

  it('passes targetPages constraint in /api/jd/generate LLM prompt and enforces AI credits', async () => {
    const key = await makeKey('k-llm')
    const nowSec = Math.floor(Date.now() / 1000)
    const jwt = await signJwt(key.privateKey, 'k-llm', {
      sub: 'u_ai', email: 'ai@zalize.com', name: 'AI', email_verified: true,
      role: 'user', permissions: [], tier: 'free',
      iss: 'https://account.zalize.com', aud: 'zalize', iat: nowSec - 5, exp: nowSec + 600,
    })
    const { env, tables } = makeEnv({ pub: key.pub, tierByUser: { u_ai: 'free' } })
    tables.user_state.push({ user_id: 'u_ai', email: 'ai@zalize.com', name: 'AI', ai_credits: 1, cached_tier: 'free', cached_tier_expires_at: null, created_at: 1, updated_at: 1 })
    tables.master_resume.push({ id: 'm1', user_id: 'u_ai', name: 'Master', created_at: 1, updated_at: 1 })
    tables.resume_item.push({ id: 'i1', master_id: 'm1', section: 'project', title: 'P1', sort: 0, meta_json: '{}', created_at: 1, updated_at: 1 })
    tables.item_variant.push({ id: 'v1', item_id: 'i1', label: '默认', content_md: '- did X', created_at: 1 })

    const origFetch = globalThis.fetch
    let seenPrompt = ''
    globalThis.fetch = (async (_url: any, init: any) => {
      const b = JSON.parse(String(init.body))
      seenPrompt = b.messages[0].content
      return new Response(JSON.stringify({
        choices: [{ message: { content: JSON.stringify({ title: '前端定制', selections: [{ itemId: 'i1', variantId: 'v1', section: 'project', contentMd: '- React 优化' }] }) } }],
      }), { status: 200 })
    }) as any

    try {
      const r1 = await app.fetch(new Request('https://codecv.zalize.com/api/jd/generate', {
        method: 'POST', headers: { 'content-type': 'application/json', Authorization: `Bearer ${jwt}` },
        body: JSON.stringify({ masterId: 'm1', jd: '高级前端 React', templateId: 'fg_26_cn_tech_senior', targetPages: 1 }),
      }), env)
      expect(r1.status).toBe(201)
      expect(seenPrompt).toContain('1 页')

      // 2nd call hits 0 AI credits -> 403 quota
      const r2 = await app.fetch(new Request('https://codecv.zalize.com/api/jd/generate', {
        method: 'POST', headers: { 'content-type': 'application/json', Authorization: `Bearer ${jwt}` },
        body: JSON.stringify({ masterId: 'm1', jd: '后端', templateId: 'fg_26_cn_tech_senior', targetPages: 2 }),
      }), env)
      expect(r2.status).toBe(403)
    } finally {
      globalThis.fetch = origFetch
    }
  })

  it('prevents cross-tenant IDOR in selections/composeFor, refunds AI credit on LLM failure, guards progress events, and hardens thumb/measure', async () => {
    const key = await makeKey('k-sec')
    const nowSec = Math.floor(Date.now() / 1000)
    const jwtB = await signJwt(key.privateKey, 'k-sec', {
      sub: 'user_B', email: 'b@zalize.com', name: 'B', email_verified: true,
      role: 'user', permissions: [], tier: 'free',
      iss: 'https://account.zalize.com', aud: 'zalize', iat: nowSec - 5, exp: nowSec + 600,
    })

    const { env, tables } = makeEnv({ pub: key.pub, tierByUser: { user_B: 'free' }, llmKey: '' })
    env.LLM_API_KEY = '' // Simulate unconfigured LLM
    tables.user_state.push({ user_id: 'user_B', email: 'b@zalize.com', name: 'B', ai_credits: 5, cached_tier: 'free', cached_tier_expires_at: null, created_at: 1, updated_at: 1 })
    // User A's private master/item/variant
    tables.master_resume.push({ id: 'mA', user_id: 'user_A', name: 'A Master', created_at: 1, updated_at: 1 })
    tables.resume_item.push({ id: 'iA', master_id: 'mA', section: 'project', title: 'Secret A', sort: 0, meta_json: '{}', created_at: 1, updated_at: 1 })
    tables.item_variant.push({ id: 'vA', item_id: 'iA', label: '默认', content_md: 'TOP_SECRET_A_DATA', created_at: 1 })
    // User B's master & resume
    tables.master_resume.push({ id: 'mB', user_id: 'user_B', name: 'B Master', created_at: 1, updated_at: 1 })
    tables.resume.push({ id: 'rB', user_id: 'user_B', master_id: 'mB', template_id: '22', title: 'B', target_jd: '', content_md: '', target_pages: null, created_at: 1, updated_at: 1 })

    // #4 IDOR: User B cannot attach User A's itemId via REST PUT /resumes/:id/selections
    const putSel = await app.fetch(new Request('https://codecv.zalize.com/api/resumes/rB/selections', {
      method: 'PUT', headers: { 'content-type': 'application/json', Authorization: `Bearer ${jwtB}` },
      body: JSON.stringify([{ itemId: 'iA', variantId: 'vA', ord: 0 }]),
    }), env)
    expect(putSel.status).toBe(403)

    // #4 IDOR: User B cannot read User A's item via MCP resume_select
    const mcpRes = await app.fetch(new Request('https://codecv.zalize.com/api/mcp', {
      method: 'POST',
      headers: { 'content-type': 'application/json', Accept: 'application/json, text/event-stream', Authorization: `Bearer ${jwtB}` },
      body: JSON.stringify({
        jsonrpc: '2.0', id: 1, method: 'tools/call',
        params: { name: 'resume_select', arguments: { masterId: 'mB', templateId: '22', targetJd: 'FE', selections: [{ itemId: 'iA', variantId: 'vA', ord: 0 }] } },
      }),
    }), env)
    const mcpText = await mcpRes.text()
    expect(mcpText).not.toContain('TOP_SECRET_A_DATA')

    // #5 Unconfigured LLM returns 503 and does NOT deduct ai_credits
    const aiNoKey = await app.fetch(new Request('https://codecv.zalize.com/api/ai', {
      method: 'POST', headers: { 'content-type': 'application/json', Authorization: `Bearer ${jwtB}` },
      body: JSON.stringify({ action: 'perf', text: '测试' }),
    }), env)
    expect(aiNoKey.status).toBe(503)
    expect(tables.user_state.find(u => u.user_id === 'user_B')!.ai_credits).toBe(5)

    // #5 Upstream LLM 502 refunds ai_credits back to 5
    env.LLM_API_KEY = 'configured-key'
    const origFetch2 = globalThis.fetch
    globalThis.fetch = (async () => new Response('upstream down', { status: 500 })) as any
    try {
      const aiFail = await app.fetch(new Request('https://codecv.zalize.com/api/ai', {
        method: 'POST', headers: { 'content-type': 'application/json', Authorization: `Bearer ${jwtB}` },
        body: JSON.stringify({ action: 'perf', text: '测试' }),
      }), env)
      expect(aiFail.status).toBe(502)
      expect(tables.user_state.find(u => u.user_id === 'user_B')!.ai_credits).toBe(5)
    } finally {
      globalThis.fetch = origFetch2
    }

    // #6 PATCH /api/progress/foreign does not write job_progress_events when 0 rows updated
    const patchForeign = await app.fetch(new Request('https://codecv.zalize.com/api/progress/nonexistent', {
      method: 'PATCH', headers: { 'content-type': 'application/json', Authorization: `Bearer ${jwtB}` },
      body: JSON.stringify({ status: 'Offer' }),
    }), env)
    expect(patchForeign.status).toBe(404)
    expect(tables.job_progress_events).toHaveLength(0)

    // #7 Unknown template thumb returns 404 without launching renderer
    const badThumb = await app.fetch(new Request('https://codecv.zalize.com/api/thumb/evil_nonexistent_tpl'), env)
    expect(badThumb.status).toBe(404)

    // #7 Guest /api/measure strictly rate-limited to 3/min per IP
    for (let i = 0; i < 3; i++) {
      await app.fetch(new Request('https://codecv.zalize.com/api/measure', {
        method: 'POST', headers: { 'content-type': 'application/json', 'cf-connecting-ip': '9.9.9.9' },
        body: JSON.stringify({ md: '## A', templateId: '22' }),
      }), env)
    }
    const m4 = await app.fetch(new Request('https://codecv.zalize.com/api/measure', {
      method: 'POST', headers: { 'content-type': 'application/json', 'cf-connecting-ip': '9.9.9.9' },
      body: JSON.stringify({ md: '## A', templateId: '22' }),
    }), env)
    expect(m4.status).toBe(429)
  })

  it('supports master bundle & delete, resume shared flag, progress events isolation, condense AI, and MCP paper_opts inheritance', async () => {
    const key = await makeKey('k-v2')
    const nowSec = Math.floor(Date.now() / 1000)
    const mkTok = (sub: string) =>
      signJwt(key.privateKey, 'k-v2', {
        sub, email: `${sub}@zalize.com`, name: sub, email_verified: true,
        role: 'user', permissions: [], tier: 'pro',
        iss: 'https://account.zalize.com', aud: 'zalize', iat: nowSec - 5, exp: nowSec + 600,
      })

    const capturedHtml: string[] = []
    const { env, tables } = makeEnv({ pub: key.pub, tierByUser: { u1: 'pro', u2: 'pro' }, capturedRenderHtml: capturedHtml })
    const jwt1 = await mkTok('u1')
    const jwt2 = await mkTok('u2')

    tables.master_resume.push({ id: 'm1', user_id: 'u1', name: 'M1', created_at: 1, updated_at: 1 })
    tables.resume_item.push({ id: 'i1', master_id: 'm1', section: 'project', title: 'P1', sort: 0, meta_json: '{}', created_at: 1, updated_at: 1 })
    tables.item_variant.push({ id: 'v1', item_id: 'i1', label: '默认', content_md: '- React', created_at: 1 })
    tables.resume.push({ id: 'r1', user_id: 'u1', master_id: 'm1', template_id: '22', title: 'R1', target_jd: '', content_md: '## R1', target_pages: 1, created_at: 1, updated_at: 1 })
    tables.resume.push({ id: 'r2', user_id: 'u1', master_id: null, template_id: '22', title: 'R2', target_jd: '', content_md: '## R2', target_pages: null, created_at: 1, updated_at: 1 })
    tables.resume_extra.push({ resume_id: 'r1', field_key: 'share_on', value_md: '1' })
    tables.resume_extra.push({
      resume_id: 'r1',
      field_key: 'paper_opts',
      value_md: JSON.stringify({ color: '#2f6bfe', fontSize: 12, fontFamily: 'Evil; background:url(https://x)' }),
    })
    tables.job_progress.push({ id: 'p1', user_id: 'u1', name: '字节', post: '前端', status: '一面' })
    tables.job_progress_events.push({ id: 1, progress_id: 'p1', status: '已投递', time: 100 })
    tables.job_progress_events.push({ id: 2, progress_id: 'p1', status: '一面', time: 200 })

    // 1. Master bundle eliminates N+1
    const bunRes = await app.fetch(new Request('https://codecv.zalize.com/api/master/m1/bundle', { headers: { Authorization: `Bearer ${jwt1}` } }), env)
    expect(bunRes.status).toBe(200)
    const bun = await bunRes.json() as any
    expect(bun.items).toHaveLength(1)
    expect(bun.variantsByItem.i1).toHaveLength(1)
    const bunForeign = await app.fetch(new Request('https://codecv.zalize.com/api/master/m1/bundle', { headers: { Authorization: `Bearer ${jwt2}` } }), env)
    expect(bunForeign.status).toBe(404)

    // 2. Resume list exposes shared boolean
    const listRes = await app.fetch(new Request('https://codecv.zalize.com/api/resumes', { headers: { Authorization: `Bearer ${jwt1}` } }), env)
    expect(listRes.status).toBe(200)
    const resumes = await listRes.json() as any[]
    expect(resumes.find(r => r.id === 'r1')?.shared).toBe(true)
    expect(resumes.find(r => r.id === 'r2')?.shared).toBe(false)

    // 3. Progress events timeline with strict user isolation
    const evOk = await app.fetch(new Request('https://codecv.zalize.com/api/progress/p1/events', { headers: { Authorization: `Bearer ${jwt1}` } }), env)
    expect(evOk.status).toBe(200)
    expect((await evOk.json() as any[])).toHaveLength(2)
    const evForeign = await app.fetch(new Request('https://codecv.zalize.com/api/progress/p1/events', { headers: { Authorization: `Bearer ${jwt2}` } }), env)
    expect(evForeign.status).toBe(404)

    // 4. MCP resume_export inherits sanitized paper_opts from resume_extra
    const mcpExp = await app.fetch(new Request('https://codecv.zalize.com/api/mcp', {
      method: 'POST',
      headers: { 'content-type': 'application/json', Accept: 'application/json, text/event-stream', Authorization: `Bearer ${jwt1}` },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'resume_export', arguments: { resumeId: 'r1' } } }),
    }), env)
    await mcpExp.text()
    expect(capturedHtml[capturedHtml.length - 1]).toContain('#2f6bfe')
    expect(capturedHtml[capturedHtml.length - 1]).toContain('12px')
    expect(capturedHtml[capturedHtml.length - 1]).not.toContain('background:url')

    // 5. AI condense action
    const origFetch = globalThis.fetch
    let seenCondense = ''
    globalThis.fetch = (async (_u: any, init: any) => {
      seenCondense = JSON.parse(String(init.body)).messages[0].content
      return new Response(JSON.stringify({ choices: [{ message: { content: '## 精简后' } }] }), { status: 200 })
    }) as any
    try {
      const condRes = await app.fetch(new Request('https://codecv.zalize.com/api/ai', {
        method: 'POST',
        headers: { 'content-type': 'application/json', Authorization: `Bearer ${jwt1}` },
        body: JSON.stringify({ action: 'condense', text: '## 很长简历', jd: '目标 1 页，超出 120px' }),
      }), env)
      expect(condRes.status).toBe(200)
      expect(seenCondense).toContain('1 页')
    } finally {
      globalThis.fetch = origFetch
    }

    // 6. Master delete unlinks resumes without deleting them, and rejects foreign user
    const delForeign = await app.fetch(new Request('https://codecv.zalize.com/api/master/m1', { method: 'DELETE', headers: { Authorization: `Bearer ${jwt2}` } }), env)
    expect(delForeign.status).toBe(404)
    const delOk = await app.fetch(new Request('https://codecv.zalize.com/api/master/m1', { method: 'DELETE', headers: { Authorization: `Bearer ${jwt1}` } }), env)
    expect(delOk.status).toBe(200)
    expect(tables.master_resume).toHaveLength(0)
    expect(tables.resume.find(r => r.id === 'r1')?.master_id).toBeNull()
  })

  it('hardens AI prototype actions, D1 >100 bind params, templateId allowlist, no-store header, and duplicate LLM picks', async () => {
    const key = await makeKey('k-hard')
    const nowSec = Math.floor(Date.now() / 1000)
    const jwt = await signJwt(key.privateKey, 'k-hard', {
      sub: 'u_hard', email: 'h@zalize.com', name: 'H', email_verified: true,
      role: 'user', permissions: [], tier: 'max',
      iss: 'https://account.zalize.com', aud: 'zalize', iat: nowSec - 5, exp: nowSec + 600,
    })
    const { env, tables } = makeEnv({ pub: key.pub, tierByUser: { u_hard: 'max' } })
    tables.user_state.push({ user_id: 'u_hard', email: 'h@zalize.com', name: 'H', ai_credits: 5, cached_tier: 'max', cached_tier_expires_at: null, created_at: 1, updated_at: 1 })

    // 1. Authenticated API responses must carry Cache-Control: no-store
    const meRes = await app.fetch(new Request('https://codecv.zalize.com/api/me', { headers: { Authorization: `Bearer ${jwt}` } }), env)
    expect(meRes.headers.get('cache-control')).toContain('no-store')

    // 2. Prototype property action on POST /api/ai returns 400 without touching LLM
    for (const badAct of ['toString', 'constructor', '__proto__']) {
      const r = await app.fetch(new Request('https://codecv.zalize.com/api/ai', {
        method: 'POST', headers: { 'content-type': 'application/json', Authorization: `Bearer ${jwt}` },
        body: JSON.stringify({ action: badAct, text: 'hi' }),
      }), env)
      expect(r.status).toBe(400)
    }

    // 3. Invalid templateId rejected with 400
    const badTpl = await app.fetch(new Request('https://codecv.zalize.com/api/resumes', {
      method: 'POST', headers: { 'content-type': 'application/json', Authorization: `Bearer ${jwt}` },
      body: JSON.stringify({ templateId: '../../api/health', title: 'Bad' }),
    }), env)
    expect(badTpl.status).toBe(400)

    // 4. >100 resumes & >100 master items must NOT exceed D1 100-bind-param cap
    tables.master_resume.push({ id: 'm_big', user_id: 'u_hard', name: 'Big', created_at: 1, updated_at: 1 })
    for (let i = 0; i < 115; i++) {
      tables.resume.push({ id: `rb_${i}`, user_id: 'u_hard', master_id: 'm_big', template_id: '22', title: `R${i}`, target_jd: '', content_md: '', target_pages: null, created_at: 1, updated_at: 1 })
      tables.resume_item.push({ id: `ib_${i}`, master_id: 'm_big', section: 'project', title: `P${i}`, sort: i, meta_json: '{}', created_at: 1, updated_at: 1 })
      tables.item_variant.push({ id: `vb_${i}`, item_id: `ib_${i}`, label: '默认', content_md: '- x', created_at: 1 })
    }
    tables.resume_extra.push({ resume_id: 'rb_0', field_key: 'share_on', value_md: '1' })
    const bigResumes = await app.fetch(new Request('https://codecv.zalize.com/api/resumes', { headers: { Authorization: `Bearer ${jwt}` } }), env)
    expect(bigResumes.status).toBe(200)
    const bigList = await bigResumes.json() as any[]
    expect(bigList).toHaveLength(115)
    expect(bigList.find(r => r.id === 'rb_0')?.shared).toBe(true)

    const bigBun = await app.fetch(new Request('https://codecv.zalize.com/api/master/m_big/bundle', { headers: { Authorization: `Bearer ${jwt}` } }), env)
    expect(bigBun.status).toBe(200)
    expect((await bigBun.json() as any).items).toHaveLength(115)

    // 5. Duplicate itemId from LLM in /api/jd/generate deduplicates cleanly (no UNIQUE crash / orphan row)
    const origFetch = globalThis.fetch
    globalThis.fetch = (async () => new Response(JSON.stringify({
      choices: [{
        message: {
          content: JSON.stringify({
            title: '去重简历',
            selections: [
              { itemId: 'ib_0', variantId: 'vb_0', section: 'project', contentMd: '- A' },
              { itemId: 'ib_0', variantId: 'vb_0', section: 'project', contentMd: '- A dup' },
            ],
          }),
        },
      }],
    }), { status: 200 })) as any
    try {
      const dupGen = await app.fetch(new Request('https://codecv.zalize.com/api/jd/generate', {
        method: 'POST', headers: { 'content-type': 'application/json', Authorization: `Bearer ${jwt}` },
        body: JSON.stringify({ masterId: 'm_big', jd: '前端', templateId: 'fg_26_cn_tech_senior' }),
      }), env)
      expect(dupGen.status).toBe(201)
      expect((await dupGen.json() as any).count).toBe(1)
    } finally {
      globalThis.fetch = origFetch
    }
  })

  it('enforces RFC 9457 Problem Details, X-Request-Id, extras allowlist/512KB cap, honest 404s, uniform camelCase, and MCP isError', async () => {
    const key = await makeKey('k-rfc')
    const nowSec = Math.floor(Date.now() / 1000)
    const jwt = await signJwt(key.privateKey, 'k-rfc', {
      sub: 'u_rfc', email: 'rfc@zalize.com', name: 'RFC', email_verified: true,
      role: 'user', permissions: [], tier: 'pro',
      iss: 'https://account.zalize.com', aud: 'zalize', iat: nowSec - 5, exp: nowSec + 600,
    })
    const { env, tables } = makeEnv({ pub: key.pub, tierByUser: { u_rfc: 'pro' } })
    tables.resume.push({ id: 'r_own', user_id: 'u_rfc', master_id: null, template_id: '22', title: 'Own', target_jd: '', content_md: '## A', target_pages: null, created_at: 1, updated_at: 1 })
    tables.job_progress.push({ id: 'p_own', user_id: 'u_rfc', name: '公司A', post: 'FE', work_location: '北京', status: '一面', channel: '内推', link: '', mark: '', resume_id: null, updated_at: 55555 })

    // 1. RFC 9457 Problem Details + X-Request-Id on Zod failure
    const badRes = await app.fetch(new Request('https://codecv.zalize.com/api/resumes', {
      method: 'POST',
      headers: { 'content-type': 'application/json', Authorization: `Bearer ${jwt}`, 'x-request-id': 'req_custom_123' },
      body: JSON.stringify({ templateId: 'invalid_tpl' }),
    }), env)
    expect(badRes.status).toBe(400)
    expect(badRes.headers.get('content-type')).toContain('application/problem+json')
    expect(badRes.headers.get('x-request-id')).toBe('req_custom_123')
    const prob = await badRes.json() as any
    expect(prob.status).toBe(400)
    expect(prob.code).toBe('validation_error')
    expect(prob.requestId).toBe('req_custom_123')
    expect(Array.isArray(prob.errors)).toBe(true)

    // 2. PUT /resumes/:id/extras rejects unknown keys and photo > 512_000 chars
    const badKey = await app.fetch(new Request('https://codecv.zalize.com/api/resumes/r_own/extras', {
      method: 'PUT',
      headers: { 'content-type': 'application/json', Authorization: `Bearer ${jwt}` },
      body: JSON.stringify({ evil_key: '1' }),
    }), env)
    expect(badKey.status).toBe(400)

    const hugePhoto = await app.fetch(new Request('https://codecv.zalize.com/api/resumes/r_own/extras', {
      method: 'PUT',
      headers: { 'content-type': 'application/json', Authorization: `Bearer ${jwt}` },
      body: JSON.stringify({ photo: 'data:image/png;base64,' + 'A'.repeat(520_000) }),
    }), env)
    expect(hugePhoto.status).toBe(400)

    // 3. Honest 404 on missing/foreign PATCH/DELETE
    const delMissRes = await app.fetch(new Request('https://codecv.zalize.com/api/resumes/no_such_id', {
      method: 'DELETE', headers: { Authorization: `Bearer ${jwt}` },
    }), env)
    expect(delMissRes.status).toBe(404)
    const delMissProg = await app.fetch(new Request('https://codecv.zalize.com/api/progress/no_such_id', {
      method: 'DELETE', headers: { Authorization: `Bearer ${jwt}` },
    }), env)
    expect(delMissProg.status).toBe(404)
    const delMissTok = await app.fetch(new Request('https://codecv.zalize.com/api/mcp-tokens/no_such_id', {
      method: 'DELETE', headers: { Authorization: `Bearer ${jwt}` },
    }), env)
    expect(delMissTok.status).toBe(404)

    // 4. Uniform camelCase on GET /api/progress (updatedAt instead of update_time)
    const progRes = await app.fetch(new Request('https://codecv.zalize.com/api/progress', {
      headers: { Authorization: `Bearer ${jwt}` },
    }), env)
    expect(progRes.status).toBe(200)
    const progList = await progRes.json() as any[]
    expect(progList[0].updatedAt).toBe(55555)
    expect(progList[0].update_time).toBeUndefined()

    // 5. MCP resume_inspect on foreign/missing resume returns isError: true
    const mcpMiss = await app.fetch(new Request('https://codecv.zalize.com/api/mcp', {
      method: 'POST',
      headers: { 'content-type': 'application/json', Accept: 'application/json, text/event-stream', Authorization: `Bearer ${jwt}` },
      body: JSON.stringify({ jsonrpc: '2.0', id: 9, method: 'tools/call', params: { name: 'resume_inspect', arguments: { resumeId: 'foreign_r' } } }),
    }), env)
    const mcpBody = await mcpMiss.text()
    expect(mcpBody).toContain('"isError":true')

    // 6. Malformed JSON body returns RFC 9457 400 validation_error and does NOT pollute ops_events with api_500
    const badJson = await app.fetch(new Request('https://codecv.zalize.com/api/resumes', {
      method: 'POST',
      headers: { 'content-type': 'application/json', Authorization: `Bearer ${jwt}` },
      body: '{invalid-json',
    }), env)
    expect(badJson.status).toBe(400)
    expect(badJson.headers.get('content-type')).toContain('application/problem+json')
    const badJsonProb = (await badJson.json()) as { code: string }
    expect(badJsonProb.code).toBe('validation_error')
    expect(tables.ops_events.filter(e => e.kind === 'api_500')).toHaveLength(0)

    // 7. Public zero-login POST /api/import-draft structures raw text & rejects corrupt/empty files with 422
    const sampleTxt = 'Alex Rivera\nalex@example.com | github.com/alex\n\nEXPERIENCE\nStripe — Staff Engineer   Jan 2022 - Present\n• Built distributed payment pipeline\n'
    const draftRes = await app.fetch(new Request('https://codecv.zalize.com/api/import-draft', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'cf-connecting-ip': '203.0.113.55' },
      body: JSON.stringify({ filename: 'Alex_Rivera.txt', data: btoa(unescape(encodeURIComponent(sampleTxt))) }),
    }), env)
    expect(draftRes.status).toBe(200)
    const draftJson = (await draftRes.json()) as {
      title: string
      md: string
      detectedLang: string
      suggestedTemplateId: string
      suggestedPaperSize: string
    }
    expect(draftJson.detectedLang).toBe('en')
    expect(draftJson.suggestedTemplateId).toBe('fg_02_silicon_mono')
    expect(draftJson.suggestedPaperSize).toBe('letter')
    expect(draftJson.md).toContain('# Alex Rivera')
    expect(draftJson.md).toContain('## Experience')

    const corruptPdf = await app.fetch(new Request('https://codecv.zalize.com/api/import-draft', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'cf-connecting-ip': '203.0.113.55' },
      body: JSON.stringify({ filename: 'broken.pdf', data: btoa('not-a-valid-pdf') }),
    }), env)
    expect(corruptPdf.status).toBe(422)

    const unsupportedExt = await app.fetch(new Request('https://codecv.zalize.com/api/import-draft', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'cf-connecting-ip': '203.0.113.55' },
      body: JSON.stringify({ filename: 'archive.zip', data: btoa('PK\x03\x04binary-payload-data-long-enough') }),
    }), env)
    expect(unsupportedExt.status).toBe(400)

    // 8. Dedicated card-level polish_block action injects section context and strips rogue ## / ::: directives
    env.LLM_API_KEY = 'configured-key'
    let capturedPolishPrompt = ''
    const origFetch = globalThis.fetch
    globalThis.fetch = (async (_url: unknown, init?: RequestInit) => {
      if (init?.body) capturedPolishPrompt = String(init.body)
      return new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content:
                  '```markdown\n## 实习经历\n::: start 68 left\n**某公司**\n::: end\n- 主导核心接口重构，P99 响应耗时降低 **42%**\n- 建立自动化压测门禁，线上故障率下降 **65%**\n```',
              },
            },
          ],
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      )
    }) as typeof fetch
    try {
      const polishRes = await app.fetch(
        new Request('https://codecv.zalize.com/api/ai', {
          method: 'POST',
          headers: { 'content-type': 'application/json', Authorization: `Bearer ${jwt}` },
          body: JSON.stringify({
            action: 'polish_block',
            text: '- 负责接口开发\n- 参与测试',
            jd: '实习经历｜字节跳动 后端开发实习生',
          }),
        }),
        env,
      )
      expect(polishRes.status).toBe(200)
      expect(capturedPolishPrompt).toContain('实习经历｜字节跳动 后端开发实习生')
      const polishJson = (await polishRes.json()) as { text: string }
      expect(polishJson.text).toContain('主导核心接口重构')
      expect(polishJson.text).toContain('建立自动化压测门禁')
      expect(polishJson.text).not.toContain('## ')
      expect(polishJson.text).not.toContain(':::')
      expect(polishJson.text).not.toContain('```')
    } finally {
      globalThis.fetch = origFetch
    }
  })

  it('tracks official flagship template usage telemetry, aggregates /api/template-stats, and enforces pure 6-language community submissions', async () => {
    const key = await makeKey('k-tpl-stats')
    const nowSec = Math.floor(Date.now() / 1000)
    const jwt = await signJwt(key.privateKey, 'k-tpl-stats', {
      sub: 'u_tpl', email: 'tpl@zalize.com', name: 'TplUser', email_verified: true,
      role: 'user', permissions: [], tier: 'free',
      iss: 'https://account.zalize.com', aud: 'zalize', iat: nowSec - 5, exp: nowSec + 600,
    })
    const { env } = makeEnv({ pub: key.pub, tierByUser: { u_tpl: 'free' } })

    // 1. Empty stats returns 200 {}
    const emptyRes = await app.fetch(new Request('https://codecv.zalize.com/api/template-stats'), env)
    expect(emptyRes.status).toBe(200)
    expect(await emptyRes.json()).toEqual({})

    // 2. Deleted legacy templateId ('22') returns 404 on /use; valid flagship returns 200 and updates stats
    const legacyUse = await app.fetch(
      new Request('https://codecv.zalize.com/api/templates/22/use', { method: 'POST', headers: { 'cf-connecting-ip': '198.51.100.11' } }),
      env,
    )
    expect(legacyUse.status).toBe(404)

    const validUse = await app.fetch(
      new Request('https://codecv.zalize.com/api/templates/fg_26_cn_tech_senior/use', { method: 'POST', headers: { 'cf-connecting-ip': '198.51.100.11' } }),
      env,
    )
    expect(validUse.status).toBe(200)

    const statsRes = await app.fetch(new Request('https://codecv.zalize.com/api/template-stats'), env)
    expect(statsRes.status).toBe(200)
    const statsBody = (await statsRes.json()) as Record<string, { uses: number; favs: number; hot: number }>
    expect(statsBody.fg_26_cn_tech_senior?.uses).toBe(1)
    expect(statsBody.fg_26_cn_tech_senior?.favs).toBe(0)
    expect(statsBody.fg_26_cn_tech_senior?.hot).toBeGreaterThan(4)

    // 3. Community submissions accept pure languages like 'ja' and reject removed 'bilingual' with 400
    const badBilingual = await app.fetch(
      new Request('https://codecv.zalize.com/api/template-submissions', {
        method: 'POST',
        headers: { 'content-type': 'application/json', Authorization: `Bearer ${jwt}` },
        body: JSON.stringify({
          name: '中英双语测试',
          baseTemplateId: 'fg_26_cn_tech_senior',
          lang: 'bilingual',
          sampleMd: '# Test\n## Education\n- Valid sample markdown content longer than twenty chars.',
        }),
      }),
      env,
    )
    expect(badBilingual.status).toBe(400)

    const goodJa = await app.fetch(
      new Request('https://codecv.zalize.com/api/template-submissions', {
        method: 'POST',
        headers: { 'content-type': 'application/json', Authorization: `Bearer ${jwt}` },
        body: JSON.stringify({
          name: '東京エンジニア職務経歴書',
          baseTemplateId: 'fg_181_ja_shokumu_swe',
          lang: 'ja',
          sampleMd: '# 佐藤 健太\n## 職務経歴\n- GoとKubernetesを用いたマイクロサービス設計と運用を担当しました。',
        }),
      }),
      env,
    )
    expect(goodJa.status).toBe(201)
    const jaBody = (await goodJa.json()) as { lang: string }
    expect(jaBody.lang).toBe('ja')
  })
})
