import { describe, expect, it } from 'vitest'
import { toBase64Url } from '../../shared/zalize-auth/pkce'
import app from './[[route]]'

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

async function sha256Hex(raw: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw))
  return Array.from(new Uint8Array(buf))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('')
}

function makeClinicEnv(pub: JsonWebKey, mcpTokenHash: string) {
  const kvMap = new Map<string, string>()
  const tables: Record<string, Record<string, unknown>[]> = {
    user_state: [
      { user_id: 'u_alice', email: 'alice@example.com', name: 'Alice', ai_credits: 10, cached_tier: 'free', created_at: 1, updated_at: 1 },
      { user_id: 'u_bob', email: 'bob@example.com', name: 'Bob', ai_credits: 10, cached_tier: 'free', created_at: 1, updated_at: 1 },
    ],
    mcp_tokens: [
      { id: 'tok_bob', user_id: 'u_bob', name: 'Bob Bot', token_prefix: 'cvk_bob', token_hash: mcpTokenHash, last_used_at: null, created_at: 1 },
    ],
    resume: [
      {
        id: 'res_alice_1',
        user_id: 'u_alice',
        title: 'Alice Real Backend Resume',
        template_id: 'fg_26_cn_tech_senior',
        content_md: '::: header\n# 张三真名\n:phone: 138-1234-5678 · :email: real.alice@gmail.com\n![个人头像](/i/real-face.jpg)\n:::\n\n## 工作经历\n{68L 32R} **字节跳动** · 后端研发 || 2023.07 – 至今\n- 负责交易接口开发。',
        updated_at: 1700000000000,
      },
    ],
    resume_extra: [],
    resume_public_snapshots: [],
    snapshot_review_pins: [],
    resume_live_guidance: [],
    user_notifications: [],
    job_progress: [],
    mianjing_entries: [],
    ops_events: [],
  }

  const db = {
    _tables: tables,
    prepare(sql: string) {
      let args: unknown[] = []
      const norm = sql.replace(/\s+/g, ' ').trim()
      const query = (): Record<string, unknown>[] => {
        if (/FROM mcp_tokens\b/i.test(norm)) {
          return tables.mcp_tokens.filter(t => t.token_hash === args[0]).map(t => ({
            ...t,
            user_id: t.user_id,
          }))
        }
        if (/FROM user_state\b/i.test(norm)) {
          return tables.user_state.filter(u => u.user_id === args[0])
        }
        if (/FROM resume WHERE id\s*=\s*\? AND user_id\s*=\s*\?/i.test(norm)) {
          return tables.resume.filter(r => r.id === args[0] && r.user_id === args[1])
        }
        if (/FROM resume_extra\b/i.test(norm)) {
          return tables.resume_extra.filter(e => e.resume_id === args[0] && e.field_key === 'paper_opts')
        }
        if (/FROM resume_public_snapshots\b/i.test(norm)) {
          if (/WHERE id\s*=\s*\?/i.test(norm)) {
            return tables.resume_public_snapshots.filter(s => s.id === args[0]).map(s => ({
              ...s,
              resumeId: s.resume_id,
              userId: s.user_id,
              templateId: s.template_id,
              contentMd: s.content_md,
              paperOptsJson: s.paper_opts_json,
              anonymizeMode: s.anonymize_mode,
              coverUrl: s.cover_url,
              atsSummaryJson: s.ats_summary_json,
              critiqueMetaJson: s.critique_meta_json,
              expiresAt: s.expires_at,
              createdAt: s.created_at,
            }))
          }
          return tables.resume_public_snapshots
            .filter(s => s.visibility === 'public')
            .map(s => ({
              ...s,
              resumeId: s.resume_id,
              templateId: s.template_id,
              coverUrl: s.cover_url,
              atsSummaryJson: s.ats_summary_json,
              critiqueMetaJson: s.critique_meta_json,
              createdAt: s.created_at,
              pinCount: tables.snapshot_review_pins.filter(p => p.snapshot_id === s.id).length,
              adoptedCount: tables.snapshot_review_pins.filter(p => p.snapshot_id === s.id && p.adopted === 1).length,
            }))
        }
        if (/SELECT COUNT\(\*\) AS c FROM snapshot_review_pins/i.test(norm)) {
          const authorId = args[0]
          const since = args.length > 1 ? Number(args[1]) : 0
          const c = tables.snapshot_review_pins.filter(
            p => p.author_id === authorId && p.adopted === 1 && Number(p.adopted_at ?? 0) >= since,
          ).length
          return [{ c }]
        }
        if (/FROM snapshot_review_pins\b/i.test(norm)) {
          let list = [...tables.snapshot_review_pins]
          if (/WHERE id\s*=\s*\? AND snapshot_id\s*=\s*\?/i.test(norm)) {
            list = list.filter(p => p.id === args[0] && p.snapshot_id === args[1])
          } else if (/WHERE snapshot_id\s*=\s*\?/i.test(norm)) {
            list = list.filter(p => p.snapshot_id === args[0])
          }
          return list.map(p => ({
            ...p,
            snapshotId: p.snapshot_id,
            postId: p.post_id,
            authorId: p.author_id,
            authorName: p.author_name,
            authorRole: p.author_role,
            lineStart: p.line_start,
            lineEnd: p.line_end,
            sectionTitle: p.section_title,
            rectJson: p.rect_json,
            suggestedMd: p.suggested_md,
            adoptedGuidanceId: p.adopted_guidance_id,
            adoptedAt: p.adopted_at,
            createdAt: p.created_at,
          }))
        }
        if (/FROM user_notifications\b/i.test(norm)) {
          return tables.user_notifications
            .filter(n => n.user_id === args[0])
            .map(n => ({ ...n, linkUrl: n.link_url, readAt: n.read_at, createdAt: n.created_at }))
        }
        if (/SELECT COUNT\(\*\) AS c FROM job_progress/i.test(norm)) {
          return [{ c: tables.job_progress.filter(j => j.user_id === args[0]).length }]
        }
        if (/SELECT COUNT\(\*\) AS c FROM mianjing_entries/i.test(norm)) {
          return [{ c: tables.mianjing_entries.filter(m => m.user_id === args[0] && m.deleted === 0).length }]
        }
        if (/SELECT status, COUNT\(\*\) AS c FROM job_progress/i.test(norm)) {
          return [{ status: '一面', c: 12 }, { status: '已投递', c: 20 }]
        }
        return []
      }
      const execute = () => {
        if (/^INSERT INTO resume_public_snapshots/i.test(norm)) {
          const [id, resume_id, user_id, template_id, title, lang, track, content_md, paper_opts_json, anonymize_mode, visibility, cover_url, ats_summary_json, critique_meta_json, expires_at, created_at] = args
          tables.resume_public_snapshots.push({
            id, resume_id, user_id, template_id, title, lang, track, content_md, paper_opts_json,
            anonymize_mode, visibility, cover_url, ats_summary_json, critique_meta_json, expires_at, created_at,
          })
          return { meta: { changes: 1 } }
        }
        if (/^INSERT INTO snapshot_review_pins/i.test(norm)) {
          const [id, snapshot_id, post_id, author_id, author_name, author_role, tag, line_start, line_end, section_title, excerpt, rect_json, comment, suggested_md, created_at] = args
          tables.snapshot_review_pins.push({
            id, snapshot_id, post_id, author_id, author_name, author_role, tag, line_start, line_end,
            section_title, excerpt, rect_json, comment, suggested_md, upvotes: 0, adopted: 0, adopted_guidance_id: null, adopted_at: null, created_at,
          })
          return { meta: { changes: 1 } }
        }
        if (/^INSERT INTO resume_live_guidance/i.test(norm)) {
          const [id, resume_id, user_id, kind, rect_json, line_start, line_end, section_title, excerpt, css_hint, image_data_url, comment, created_at] = args
          tables.resume_live_guidance.push({
            id, resume_id, user_id, kind, rect_json, line_start, line_end, section_title, excerpt, css_hint, image_data_url, comment, status: 'open', created_at,
          })
          return { meta: { changes: 1 } }
        }
        if (/^UPDATE snapshot_review_pins SET adopted=1/i.test(norm)) {
          const [gid, ts, pid] = args
          const row = tables.snapshot_review_pins.find(p => p.id === pid)
          if (row) {
            row.adopted = 1
            row.adopted_guidance_id = gid
            row.adopted_at = ts
          }
          return { meta: { changes: row ? 1 : 0 } }
        }
        if (/^UPDATE user_state SET ai_credits = ai_credits \+ \?/i.test(norm)) {
          const [delta, ts, uid] = args
          const u = tables.user_state.find(x => x.user_id === uid)
          if (u) {
            u.ai_credits = Number(u.ai_credits) + Number(delta)
            u.updated_at = ts
          }
          return { meta: { changes: u ? 1 : 0 } }
        }
        if (/^INSERT INTO user_notifications/i.test(norm)) {
          const [id, user_id, kind, title, body, link_url, created_at] = args
          tables.user_notifications.push({ id, user_id, kind, title, body, link_url, read_at: null, created_at })
          return { meta: { changes: 1 } }
        }
        if (/^UPDATE user_notifications SET read_at=/i.test(norm)) {
          const ts = args[0]
          const uid = args[1]
          for (const n of tables.user_notifications) {
            if (n.user_id === uid && n.read_at == null) n.read_at = ts
          }
          return { meta: { changes: 1 } }
        }
        return { meta: { changes: 1 } }
      }
      return {
        bind(...a: unknown[]) {
          args = a
          return this
        },
        async first<T>() {
          return (query()[0] ?? null) as T | null
        },
        async all<T>() {
          return { results: query() as T[] }
        },
        async run() {
          return execute()
        },
      }
    },
  }

  return {
    DB: db,
    UPSTASH_KV: {
      async get(k: string) {
        return kvMap.get(k) ?? null
      },
      async put(k: string, v: string) {
        kvMap.set(k, v)
      },
    },
    ZACCOUNT: {
      fetch: async (input: RequestInfo | URL) => {
        const u = new URL(typeof input === 'string' ? input : input.toString())
        if (u.pathname === '/api/auth/jwks') return new Response(JSON.stringify({ keys: [pub] }))
        return new Response('not found', { status: 404 })
      },
    },
  }
}

describe('Community v2 Clinic: Anonymized Snapshots, Anti-Slop PR Pins, Adopt Rewards & Notifications', () => {
  it('creates anonymized snapshot without mutating original resume, blocks MCP pin spam, and settles reward + guidance mirror only on owner Accept', async () => {
    const { privateKey, pub } = await makeKey('kid_clinic')
    const rawMcpToken = 'cvk_bob_test_secret_token_1234567890'
    const mcpHash = await sha256Hex(rawMcpToken)
    const env = makeClinicEnv(pub, mcpHash)
    const nowSec = Math.floor(Date.now() / 1000)
    const exp = nowSec + 3600

    const aliceJwt = await signJwt(privateKey, 'kid_clinic', {
      iss: 'https://account.zalize.com',
      aud: 'zalize',
      sub: 'u_alice',
      email: 'alice@example.com',
      name: 'Alice',
      email_verified: true,
      role: 'user',
      permissions: [],
      iat: nowSec - 5,
      exp,
    })
    const bobJwt = await signJwt(privateKey, 'kid_clinic', {
      iss: 'https://account.zalize.com',
      aud: 'zalize',
      sub: 'u_bob',
      email: 'bob@example.com',
      name: 'Bob Reviewer',
      email_verified: true,
      role: 'user',
      permissions: [],
      iat: nowSec - 5,
      exp,
    })

    // 1. Alice creates an anonymized public snapshot from her real resume
    const snapRes = await app.request(
      'https://notecv.com/api/resumes/res_alice_1/snapshot',
      {
        method: 'POST',
        headers: { authorization: `Bearer ${aliceJwt}`, 'content-type': 'application/json' },
        body: JSON.stringify({
          lang: 'zh',
          track: 'tech',
          anonymize: true,
          generalizeCompanies: true,
          hideAvatar: true,
          visibility: 'public',
          critiqueMeta: { targetRole: '高级后端', yoe: '3年', funnel: '20投2面' },
        }),
      },
      env as never,
    )
    expect(snapRes.status).toBe(201)
    const snapData = (await snapRes.json()) as { id: string; contentMd: string; reviewUrl: string }
    expect(snapData.reviewUrl).toBe(`/review/${snapData.id}`)
    // Anonymized snapshot strips PII & generalizes company
    expect(snapData.contentMd).not.toContain('张三真名')
    expect(snapData.contentMd).not.toContain('138-1234-5678')
    expect(snapData.contentMd).not.toContain('real.alice@gmail.com')
    expect(snapData.contentMd).toContain('/images/avatar-placeholder.svg')
    expect(snapData.contentMd).toContain('头部互联网大厂')
    // Original resume is 100% untouched!
    expect(String(env.DB._tables.resume[0].content_md)).toContain('张三真名')
    expect(String(env.DB._tables.resume[0].content_md)).toContain('138-1234-5678')

    // 2. Bob tries to spam a pin using cvk_* MCP token -> STRICTLY BLOCKED (403)
    const mcpPinRes = await app.request(
      `https://notecv.com/api/snapshots/${snapData.id}/pins`,
      {
        method: 'POST',
        headers: { authorization: `Bearer ${rawMcpToken}`, 'content-type': 'application/json' },
        body: JSON.stringify({
          tag: 'quantify',
          lineStart: 8,
          comment: 'MCP automated slop comment attempt',
        }),
      },
      env as never,
    )
    expect(mcpPinRes.status).toBe(403)

    // 3. Bob drops a real Canvas PR Pin via Web session -> succeeds & notifies Alice (0 credits granted yet!)
    const pinRes = await app.request(
      `https://notecv.com/api/snapshots/${snapData.id}/pins`,
      {
        method: 'POST',
        headers: { authorization: `Bearer ${bobJwt}`, 'content-type': 'application/json' },
        body: JSON.stringify({
          tag: 'quantify',
          lineStart: 8,
          lineEnd: 8,
          sectionTitle: '工作经历',
          excerpt: '负责交易接口开发。',
          comment: '补充峰值 QPS 和延迟改善数据，否则一面很难过初筛。',
          suggestedMd: '- 重构交易核心链路，大促峰值支撑 4,500 QPS，P99 耗时由 420ms 降至 68ms。',
        }),
      },
      env as never,
    )
    expect(pinRes.status).toBe(201)
    const pinData = (await pinRes.json()) as { id: string; adopted: boolean }
    expect(pinData.adopted).toBe(false)
    expect(env.DB._tables.user_state.find(u => u.user_id === 'u_bob')?.ai_credits).toBe(10) // Zero credit before Accept!
    expect(env.DB._tables.user_notifications.some(n => n.user_id === 'u_alice' && n.kind === 'clinic_pin')).toBe(true)

    // 4. Bob cannot adopt his own pin on Alice's snapshot -> 403
    const badAdopt = await app.request(
      `https://notecv.com/api/snapshots/${snapData.id}/pins/${pinData.id}/adopt`,
      { method: 'POST', headers: { authorization: `Bearer ${bobJwt}` } },
      env as never,
    )
    expect(badAdopt.status).toBe(403)

    // 5. Alice accepts Bob's pin -> mirrors to resume_live_guidance + grants +3 credits to Bob + notifies Bob
    const adoptRes = await app.request(
      `https://notecv.com/api/snapshots/${snapData.id}/pins/${pinData.id}/adopt`,
      { method: 'POST', headers: { authorization: `Bearer ${aliceJwt}` } },
      env as never,
    )
    expect(adoptRes.status).toBe(200)
    const adoptData = (await adoptRes.json()) as { ok: boolean; adoptedGuidanceId: string | null; rewardGranted: boolean; rewardCredits: number }
    expect(adoptData.ok).toBe(true)
    expect(adoptData.adoptedGuidanceId).toBeTruthy()
    expect(adoptData.rewardGranted).toBe(true)
    expect(adoptData.rewardCredits).toBe(3)
    expect(env.DB._tables.resume_live_guidance).toHaveLength(1)
    expect(env.DB._tables.user_state.find(u => u.user_id === 'u_bob')?.ai_credits).toBe(13)
    expect(env.DB._tables.user_notifications.some(n => n.user_id === 'u_bob' && n.kind === 'pin_adopted')).toBe(true)

    // 6. Give-to-Get Outcomes check: Bob has 1 adopted pin -> UNLOCKED! Alice has 0 -> LOCKED!
    const bobOutcomes = await app.request(
      'https://notecv.com/api/community/outcomes',
      { headers: { authorization: `Bearer ${bobJwt}` } },
      env as never,
    )
    const bobOutJson = (await bobOutcomes.json()) as { unlocked: boolean; unlockReason: string }
    expect(bobOutJson.unlocked).toBe(true)
    expect(bobOutJson.unlockReason).toBe('clinic_contributor')

    const aliceOutcomes = await app.request(
      'https://notecv.com/api/community/outcomes',
      { headers: { authorization: `Bearer ${aliceJwt}` } },
      env as never,
    )
    const aliceOutJson = (await aliceOutcomes.json()) as { unlocked: boolean; unlockReason: string }
    expect(aliceOutJson.unlocked).toBe(false)
    expect(aliceOutJson.unlockReason).toBe('locked')

    // 7. Alice reads and marks notifications read
    const ntfRes = await app.request(
      'https://notecv.com/api/notifications',
      { headers: { authorization: `Bearer ${aliceJwt}` } },
      env as never,
    )
    const ntfJson = (await ntfRes.json()) as { unreadCount: number }
    expect(ntfJson.unreadCount).toBe(1)

    await app.request(
      'https://notecv.com/api/notifications/read',
      { method: 'POST', headers: { authorization: `Bearer ${aliceJwt}`, 'content-type': 'application/json' }, body: '{}' },
      env as never,
    )
    const ntfAfter = await app.request(
      'https://notecv.com/api/notifications',
      { headers: { authorization: `Bearer ${aliceJwt}` } },
      env as never,
    )
    expect(((await ntfAfter.json()) as { unreadCount: number }).unreadCount).toBe(0)
  })
})
