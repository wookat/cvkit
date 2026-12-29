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

function makeCommunityEnv(pub: JsonWebKey) {
  const kvMap = new Map<string, string>()
  const tables: Record<string, Record<string, unknown>[]> = {
    user_state: [],
    mcp_tokens: [],
    resume: [
      { id: 'res_shared', user_id: 'u_alice', title: 'Alice 前端简历', template_id: 'fg_47_cn_frontend_senior', updated_at: 1700000000000 },
      { id: 'res_private', user_id: 'u_alice', title: 'Alice 私密简历', template_id: 'fg_47_cn_frontend_senior', updated_at: 1700000000000 },
      { id: 'res_bob', user_id: 'u_bob', title: 'Bob 公开简历', template_id: 'fg_50_cn_java_senior', updated_at: 1700000000000 },
    ],
    resume_extra: [
      { resume_id: 'res_shared', field_key: 'share_on', value_md: '1' },
      { resume_id: 'res_private', field_key: 'share_on', value_md: '0' },
      { resume_id: 'res_bob', field_key: 'share_on', value_md: '1' },
    ],
    posts: [],
    post_comments: [],
    post_reactions: [],
    mianjing_entries: [],
    content_reports: [],
    ops_events: [],
    master_resume: [],
    job_progress: [],
  }

  const db = {
    _tables: tables,
    async batch(stmts: Array<{ run: () => Promise<unknown> }>) {
      const out = []
      for (const st of stmts) out.push(await st.run())
      return out
    },
    prepare(sql: string) {
      let args: unknown[] = []
      const norm = sql.replace(/\s+/g, ' ').trim()

      const query = (): Record<string, unknown>[] => {
        if (/^SELECT 1$/i.test(norm)) return [{ 1: 1 }]

        if (/^SELECT COUNT\(\*\) c FROM (\w+)/i.test(norm)) {
          const tbl = norm.match(/FROM (\w+)/i)![1]
          let list = tables[tbl] ?? []
          if (/WHERE post_id\s*=\s*\? AND kind\s*=\s*'like'/i.test(norm)) {
            list = list.filter(r => r.post_id === args[0] && r.kind === 'like')
          } else if (/WHERE deleted\s*=\s*0/i.test(norm)) {
            list = list.filter(r => Number(r.deleted ?? 0) === 0)
          } else if (/WHERE status\s*=\s*'open'/i.test(norm)) {
            list = list.filter(r => r.status === 'open')
          }
          return [{ c: list.length }]
        }

        if (/FROM mianjing_entries\b/i.test(norm)) {
          let list = [...tables.mianjing_entries]
          let idx = 0
          if (/WHERE (?:m\.)?id\s*=\s*\?/i.test(norm)) {
            const id = args[idx++]
            list = list.filter(r => r.id === id)
          }
          if (/deleted\s*=\s*0/i.test(norm)) list = list.filter(r => Number(r.deleted ?? 0) === 0)
          if (/status\s*=\s*'published'/i.test(norm)) list = list.filter(r => (r.status ?? 'published') === 'published')
          if (/track\s*=\s*\?/i.test(norm)) {
            const tr = args[idx++]
            list = list.filter(r => r.track === tr)
          }
          if (/lang\s*=\s*\?/i.test(norm)) {
            const lg = args[idx++]
            list = list.filter(r => (r.lang ?? 'zh') === lg)
          }
          if (/LIKE \?/i.test(norm)) {
            const pat = String(args[idx++] || '').replace(/%/g, '').toLowerCase()
            while (idx < args.length && typeof args[idx] === 'string' && String(args[idx]).startsWith('%')) idx++
            list = list.filter(
              r =>
                String(r.title || '').toLowerCase().includes(pat) ||
                String(r.company_name || '').toLowerCase().includes(pat) ||
                String(r.role_name || '').toLowerCase().includes(pat),
            )
          }
          list.sort((a, b) => Number(b.created_at ?? 0) - Number(a.created_at ?? 0))
          return list.map(r => {
            const mjKey = `mj:${String(r.id)}`
            const likes = tables.post_reactions.filter(x => x.post_id === mjKey && x.kind === 'like').length
            const commentCount = tables.post_comments.filter(x => x.post_id === mjKey).length
            const maskAnon = /CASE WHEN m\.anonymous=1 THEN NULL/i.test(norm)
            return {
              ...r,
              userId: maskAnon && Number(r.anonymous ?? 1) === 1 ? null : (r.user_id ?? ''),
              companyName: r.company_name ?? '',
              roleName: r.role_name ?? '',
              resumeClaim: r.resume_claim ?? '',
              contentMd: r.content_md ?? '',
              excerptSrc: String(r.content_md ?? '').slice(0, 420),
              anonymous: Number(r.anonymous ?? 1),
              deleted: Number(r.deleted ?? 0),
              status: r.status ?? 'published',
              createdAt: Number(r.created_at ?? 0),
              likes,
              commentCount,
            }
          })
        }

        if (/FROM posts\b/i.test(norm)) {
          let list = [...tables.posts]
          let idx = 0
          if (/WHERE (?:p\.)?_id\s*=\s*\?/i.test(norm)) {
            const id = args[idx++]
            list = list.filter(r => r._id === id)
          }
          if (/deleted\s*=\s*0/i.test(norm)) list = list.filter(r => Number(r.deleted ?? 0) === 0)
          if (/status\s*=\s*'published'/i.test(norm)) list = list.filter(r => r.status === 'published')
          if (/post_type\s*=\s*\?/i.test(norm)) {
            const pt = args[idx++]
            list = list.filter(r => r.post_type === pt)
          }
          if (/track\s*=\s*\?/i.test(norm)) {
            const tr = args[idx++]
            list = list.filter(r => r.track === tr)
          }
          if (/lang\s*=\s*\?/i.test(norm)) {
            const lg = args[idx++]
            list = list.filter(r => (r.lang ?? 'zh') === lg)
          }
          if (/LIKE \?/i.test(norm)) {
            const pat = String(args[idx++] || '').replace(/%/g, '').toLowerCase()
            while (idx < args.length && typeof args[idx] === 'string' && String(args[idx]).startsWith('%')) idx++
            list = list.filter(
              r =>
                String(r.title || '').toLowerCase().includes(pat) ||
                String(r.summary || '').toLowerCase().includes(pat) ||
                String(r.tags || '').toLowerCase().includes(pat),
            )
          }
          list.sort((a, b) => Number(b.pinned ?? 0) - Number(a.pinned ?? 0) || Number(b.created_at ?? 0) - Number(a.created_at ?? 0))
          return list.map(r => {
            const pid = String(r._id)
            const likes = tables.post_reactions.filter(x => x.post_id === pid && x.kind === 'like').length
            const commentCount = tables.post_comments.filter(x => x.post_id === pid).length
            const guardShared = /EXISTS\s*\(\s*SELECT 1 FROM resume_extra/i.test(norm)
            const rawResumeId = r.resume_id ? String(r.resume_id) : null
            const isShared =
              rawResumeId !== null &&
              tables.resume_extra.some(
                e => e.resume_id === rawResumeId && e.field_key === 'share_on' && e.value_md === '1',
              )
            return {
              ...r,
              id: r._id,
              userId: r.user_id ?? '',
              postType: r.post_type ?? 'experience',
              track: r.track ?? '',
              resumeId: guardShared ? (isShared ? rawResumeId : null) : rawResumeId,
              templateId: r.template_id ?? null,
              pinned: Number(r.pinned ?? 0),
              viewCount: Number(r.view_count ?? 0),
              contentMd: r.content_md ?? '',
              excerptSrc: String(r.content_md ?? '').slice(0, 420),
              createdAt: Number(r.created_at ?? 0),
              updatedAt: Number(r.updated_at ?? 0),
              likes,
              commentCount,
            }
          })
        }

        if (/FROM post_comments\b/i.test(norm)) {
          let list = [...tables.post_comments]
          if (/WHERE post_id\s*=\s*\?/i.test(norm)) list = list.filter(r => r.post_id === args[0])
          else if (/WHERE id\s*=\s*\?/i.test(norm)) list = list.filter(r => r.id === args[0])
          return list.map(r => ({
            ...r,
            userId: r.user_id,
            authorName: r.author_name,
            createdAt: r.created_at,
          }))
        }

        if (/FROM post_reactions\b/i.test(norm)) {
          let list = [...tables.post_reactions]
          if (/WHERE user_id\s*=\s*\? AND post_id\s*=\s*\?/i.test(norm)) {
            list = list.filter(r => r.user_id === args[0] && r.post_id === args[1] && r.kind === 'like')
          }
          return list
        }

        if (/FROM content_reports\b/i.test(norm)) {
          let list = [...tables.content_reports]
          if (/WHERE target_type\s*=\s*\? AND target_id\s*=\s*\? AND reporter_id\s*=\s*\?/i.test(norm)) {
            list = list.filter(
              r => r.target_type === args[0] && r.target_id === args[1] && r.reporter_id === args[2] && r.status === 'open',
            )
          }
          return list.map(r => ({
            ...r,
            targetType: r.target_type,
            targetId: r.target_id,
            reporterId: r.reporter_id,
            createdAt: r.created_at,
          }))
        }

        if (/FROM resume r JOIN resume_extra e/i.test(norm)) {
          const rid = args[0]
          const r = tables.resume.find(x => x.id === rid)
          const shared = tables.resume_extra.some(e => e.resume_id === rid && e.field_key === 'share_on' && e.value_md === '1')
          if (!r || !shared) return []
          return [{ id: r.id, title: r.title, templateId: r.template_id, updatedAt: r.updated_at }]
        }

        if (/FROM resume\b/i.test(norm)) {
          if (/WHERE id\s*=\s*\? AND user_id\s*=\s*\?/i.test(norm)) {
            return tables.resume.filter(r => r.id === args[0] && r.user_id === args[1])
          }
          if (/WHERE id\s*=\s*\?/i.test(norm)) {
            return tables.resume.filter(r => r.id === args[0])
          }
        }

        if (/FROM resume_extra\b/i.test(norm)) {
          return tables.resume_extra.filter(
            e => e.resume_id === args[0] && e.field_key === 'share_on' && e.value_md === '1',
          )
        }

        return []
      }

      const execute = (): { meta: { changes: number } } => {
        if (/^INSERT INTO posts\b/i.test(norm)) {
          const [id, user_id, title, post_type, track, category, tags, summary, content_md, author, resume_id, template_id, status, deleted, pinned, view_count, publish_time, created_at, updated_at, lang, snapshot_id, critique_meta_json] = args
          tables.posts.push({
            _id: id,
            user_id,
            title,
            post_type,
            track,
            lang: lang ?? 'zh',
            category,
            tags,
            summary,
            content_md,
            author,
            resume_id: resume_id ?? null,
            snapshot_id: snapshot_id ?? null,
            critique_meta_json: critique_meta_json ?? '{}',
            template_id: template_id ?? null,
            status,
            deleted,
            pinned,
            view_count,
            publish_time,
            created_at,
            updated_at,
          })
          return { meta: { changes: 1 } }
        }

        if (/^UPDATE posts SET view_count\s*=\s*view_count \+ 1 WHERE _id\s*=\s*\?/i.test(norm)) {
          const hit = tables.posts.find(p => p._id === args[0])
          if (hit) hit.view_count = Number(hit.view_count ?? 0) + 1
          return { meta: { changes: hit ? 1 : 0 } }
        }

        if (/^UPDATE posts SET /i.test(norm)) {
          const id = args[args.length - 1]
          const hit = tables.posts.find(p => p._id === id)
          if (!hit) return { meta: { changes: 0 } }
          const setPart = norm.match(/SET (.+?) WHERE/i)![1]
          const cols = setPart.split(',').map(s => s.trim().split('=')[0].trim())
          cols.forEach((col, i) => {
            hit[col] = args[i]
          })
          return { meta: { changes: 1 } }
        }

        if (/^INSERT INTO post_comments\b/i.test(norm)) {
          const [id, post_id, user_id, author_name, content, created_at] = args
          tables.post_comments.push({ id, post_id, user_id, author_name, content, created_at })
          return { meta: { changes: 1 } }
        }

        if (/^DELETE FROM post_comments WHERE id\s*=\s*\?/i.test(norm)) {
          const before = tables.post_comments.length
          tables.post_comments = tables.post_comments.filter(c => c.id !== args[0])
          return { meta: { changes: before - tables.post_comments.length } }
        }

        if (/^INSERT OR IGNORE INTO post_reactions\b/i.test(norm)) {
          const [user_id, post_id, created_at] = args
          const exists = tables.post_reactions.some(r => r.user_id === user_id && r.post_id === post_id && r.kind === 'like')
          if (!exists) tables.post_reactions.push({ user_id, post_id, kind: 'like', created_at })
          return { meta: { changes: exists ? 0 : 1 } }
        }

        if (/^DELETE FROM post_reactions WHERE user_id\s*=\s*\? AND post_id\s*=\s*\?/i.test(norm)) {
          const before = tables.post_reactions.length
          tables.post_reactions = tables.post_reactions.filter(
            r => !(r.user_id === args[0] && r.post_id === args[1] && r.kind === 'like'),
          )
          return { meta: { changes: before - tables.post_reactions.length } }
        }

        if (/^INSERT INTO mianjing_entries\b/i.test(norm)) {
          const [id, user_id, title, track, role_name, resume_claim, company_name, grade, batch, round, result, school, major, anonymous, content_md, status, deleted, created_at] = args
          tables.mianjing_entries.push({
            id,
            user_id,
            title,
            track,
            role_name,
            resume_claim,
            company_name,
            grade,
            batch,
            round,
            result,
            school,
            major,
            anonymous,
            content_md,
            status,
            deleted,
            created_at,
          })
          return { meta: { changes: 1 } }
        }

        if (/^UPDATE mianjing_entries SET /i.test(norm)) {
          const id = args[args.length - 1]
          const hit = tables.mianjing_entries.find(m => m.id === id)
          if (!hit) return { meta: { changes: 0 } }
          const setPart = norm.match(/SET (.+?) WHERE/i)![1]
          const cols = setPart.split(',').map(s => s.trim().split('=')[0].trim())
          cols.forEach((col, i) => {
            hit[col] = args[i]
          })
          return { meta: { changes: 1 } }
        }

        if (/^INSERT INTO content_reports\b/i.test(norm)) {
          const [id, target_type, target_id, reporter_id, reason, status, created_at] = args
          tables.content_reports.push({ id, target_type, target_id, reporter_id, reason, status, created_at })
          return { meta: { changes: 1 } }
        }

        if (/^UPDATE content_reports SET status\s*=\s*\? WHERE id\s*=\s*\?/i.test(norm)) {
          const hit = tables.content_reports.find(r => r.id === args[1])
          if (!hit) return { meta: { changes: 0 } }
          hit.status = args[0]
          return { meta: { changes: 1 } }
        }

        return { meta: { changes: 0 } }
      }

      const stmt = {
        bind(...a: unknown[]) {
          args = a
          return stmt
        },
        async first() {
          return query()[0] ?? null
        },
        async all() {
          return { results: query() }
        },
        async run() {
          return execute()
        },
      }
      return stmt
    },
  }

  const kv = {
    async get(k: string) {
      return kvMap.get(k) ?? null
    },
    async put(k: string, v: string) {
      kvMap.set(k, v)
    },
    async delete(k: string) {
      kvMap.delete(k)
    },
  }

  const env = {
    DB: db,
    UPSTASH_KV: kv,
    ZACCOUNT: {
      fetch: async (input: RequestInfo | URL) => {
        const u = new URL(typeof input === 'string' ? input : input.toString())
        if (u.pathname === '/api/auth/jwks') return new Response(JSON.stringify({ keys: [pub] }))
        return new Response('not found', { status: 404 })
      },
    },
  }

  return { env, tables }
}

describe('Community UGC, Experience Guide Engagement, Mianjing Detail & Admin Moderation APIs', () => {
  it('enforces content policy on POST & PATCH /api/posts, permits GitHub links, and protects unshared resumes', async () => {
    const { privateKey, pub } = await makeKey('k-comm-1')
    const { env, tables } = makeCommunityEnv(pub)
    const nowSec = Math.floor(Date.now() / 1000)
    const exp = nowSec + 3600
    const aliceToken = await signJwt(privateKey, 'k-comm-1', {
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
    const bobToken = await signJwt(privateKey, 'k-comm-1', {
      iss: 'https://account.zalize.com',
      aud: 'zalize',
      sub: 'u_bob',
      email: 'bob@example.com',
      name: 'Bob',
      email_verified: true,
      role: 'user',
      permissions: [],
      iat: nowSec - 5,
      exp,
    })

    // 1. Rejects legacy domain spam on POST
    const spamRes = await app.fetch(
      new Request('https://codecv.zalize.com/api/posts', {
        method: 'POST',
        headers: { authorization: `Bearer ${aliceToken}`, 'content-type': 'application/json' },
        body: JSON.stringify({
          title: '分享工具',
          postType: 'experience',
          track: 'tech',
          contentMd: `可以访问 https://www.codecv${'cv.com'}/abc 查看更多内容`,
        }),
      }),
      env as any,
    )
    expect(spamRes.status).toBe(400)

    // 2. Rejects attaching a private (unshared) resume or someone else's resume
    const privRes = await app.fetch(
      new Request('https://codecv.zalize.com/api/posts', {
        method: 'POST',
        headers: { authorization: `Bearer ${aliceToken}`, 'content-type': 'application/json' },
        body: JSON.stringify({
          title: '求诊我的前端简历',
          postType: 'critique',
          track: 'tech',
          resumeId: 'res_private',
          contentMd: '希望大佬帮忙看看这份简历项目量化部分怎么改更清晰。',
        }),
      }),
      env as any,
    )
    expect(privRes.status).toBe(400)

    const otherResumeRes = await app.fetch(
      new Request('https://codecv.zalize.com/api/posts', {
        method: 'POST',
        headers: { authorization: `Bearer ${aliceToken}`, 'content-type': 'application/json' },
        body: JSON.stringify({
          title: '求诊别人的简历',
          postType: 'critique',
          track: 'tech',
          resumeId: 'res_bob',
          contentMd: '试图挂载别人的公开简历应当被拦截。',
        }),
      }),
      env as any,
    )
    expect(otherResumeRes.status).toBe(400)

    // 3. Accepts valid post with GitHub link + own shared resume + valid flagship template
    const createRes = await app.fetch(
      new Request('https://codecv.zalize.com/api/posts', {
        method: 'POST',
        headers: { authorization: `Bearer ${aliceToken}`, 'content-type': 'application/json' },
        body: JSON.stringify({
          title: '秋招前端简历改写复盘（附 GitHub 项目）',
          postType: 'rewrite',
          track: 'tech',
          tags: '前端,性能优化',
          resumeId: 'res_shared',
          templateId: 'fg_47_cn_frontend_senior',
          contentMd: '项目源码开源在 https://github.com/alice/perf-demo ，首屏从 3.8s 优化到 0.9s，约面率翻倍。',
        }),
      }),
      env as any,
    )
    expect(createRes.status).toBe(201)
    const { id: postId } = (await createRes.json()) as { id: string }
    expect(postId).toBeTruthy()

    // 4. GET /api/posts/:id returns attachedResume while share_on='1'
    const detail1 = await app.fetch(new Request(`https://codecv.zalize.com/api/posts/${postId}`), env as any)
    expect(detail1.status).toBe(200)
    const d1 = (await detail1.json()) as any
    expect(d1.attachedResume?.id).toBe('res_shared')
    expect(d1.templateId).toBe('fg_47_cn_frontend_senior')

    // 5. After Alice disables sharing on res_shared, BOTH GET /api/posts/:id AND GET /api/posts omit resumeId/attachedResume
    const extra = tables.resume_extra.find(e => e.resume_id === 'res_shared' && e.field_key === 'share_on')!
    extra.value_md = '0'
    const detail2 = await app.fetch(new Request(`https://codecv.zalize.com/api/posts/${postId}`), env as any)
    const d2 = (await detail2.json()) as any
    expect(d2.attachedResume).toBeNull()
    expect(d2.resumeId).toBeNull()
    const listAfterRevoke = await app.fetch(new Request('https://codecv.zalize.com/api/posts'), env as any)
    const listData2 = (await listAfterRevoke.json()) as any[]
    expect(listData2.find(x => x.id === postId)?.resumeId).toBeNull()

    // 6. Non-author Bob cannot PATCH or DELETE Alice's post
    const bobPatch = await app.fetch(
      new Request(`https://codecv.zalize.com/api/posts/${postId}`, {
        method: 'PATCH',
        headers: { authorization: `Bearer ${bobToken}`, 'content-type': 'application/json' },
        body: JSON.stringify({ title: '篡改标题' }),
      }),
      env as any,
    )
    expect(bobPatch.status).toBe(403)

    // 7. Author Alice cannot edit spam into existing post (PATCH policy gate)
    const spamPatch = await app.fetch(
      new Request(`https://codecv.zalize.com/api/posts/${postId}`, {
        method: 'PATCH',
        headers: { authorization: `Bearer ${aliceToken}`, 'content-type': 'application/json' },
        body: JSON.stringify({ contentMd: '笔试代考加微信 vx12345 OfferStar 保过' }),
      }),
      env as any,
    )
    expect(spamPatch.status).toBe(400)

    // 8. Author Alice can legitimately edit and then delete her post
    const okPatch = await app.fetch(
      new Request(`https://codecv.zalize.com/api/posts/${postId}`, {
        method: 'PATCH',
        headers: { authorization: `Bearer ${aliceToken}`, 'content-type': 'application/json' },
        body: JSON.stringify({ title: '秋招前端简历改写复盘（最终版）' }),
      }),
      env as any,
    )
    expect(okPatch.status).toBe(200)

    const okDel = await app.fetch(
      new Request(`https://codecv.zalize.com/api/posts/${postId}`, {
        method: 'DELETE',
        headers: { authorization: `Bearer ${aliceToken}` },
      }),
      env as any,
    )
    expect(okDel.status).toBe(200)
    const afterDel = await app.fetch(new Request(`https://codecv.zalize.com/api/posts/${postId}`), env as any)
    expect(afterDel.status).toBe(404)
  })

  it('supports polymorphic engagement on experience guides and mianjing detail + comments/likes/delete', async () => {
    const { privateKey, pub } = await makeKey('k-comm-2')
    const { env } = makeCommunityEnv(pub)
    const nowSec = Math.floor(Date.now() / 1000)
    const exp = nowSec + 3600
    const aliceToken = await signJwt(privateKey, 'k-comm-2', {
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

    // 1. Unknown guide returns 404
    const badGuide = await app.fetch(new Request('https://codecv.zalize.com/api/guides/not-a-real-guide/engagement'), env as any)
    expect(badGuide.status).toBe(404)

    // 2. Like & comment on guide:qianduan
    const likeRes = await app.fetch(
      new Request('https://codecv.zalize.com/api/posts/guide:qianduan/like', {
        method: 'POST',
        headers: { authorization: `Bearer ${aliceToken}` },
      }),
      env as any,
    )
    expect(likeRes.status).toBe(200)
    expect(await likeRes.json()).toMatchObject({ liked: true, likes: 1 })

    const cmtRes = await app.fetch(
      new Request('https://codecv.zalize.com/api/posts/guide:qianduan/comments', {
        method: 'POST',
        headers: { authorization: `Bearer ${aliceToken}`, 'content-type': 'application/json' },
        body: JSON.stringify({ content: '6 秒自查清单太实用了，照着改了首屏指标！' }),
      }),
      env as any,
    )
    expect(cmtRes.status).toBe(201)
    const { id: cmtId } = (await cmtRes.json()) as { id: string }

    const guideEng = await app.fetch(
      new Request('https://codecv.zalize.com/api/guides/qianduan/engagement', {
        headers: { authorization: `Bearer ${aliceToken}` },
      }),
      env as any,
    )
    expect(guideEng.status).toBe(200)
    const engData = (await guideEng.json()) as any
    expect(engData.likes).toBe(1)
    expect(engData.likedByMe).toBe(true)
    expect(engData.comments).toHaveLength(1)

    // Delete own comment
    const delCmt = await app.fetch(
      new Request(`https://codecv.zalize.com/api/comments/${cmtId}`, {
        method: 'DELETE',
        headers: { authorization: `Bearer ${aliceToken}` },
      }),
      env as any,
    )
    expect(delCmt.status).toBe(200)

    // 3a. Rejects spam hidden in secondary mianjing fields (school/batch/result)
    const badMj = await app.fetch(
      new Request('https://codecv.zalize.com/api/mianjing', {
        method: 'POST',
        headers: { authorization: `Bearer ${aliceToken}`, 'content-type': 'application/json' },
        body: JSON.stringify({
          title: '正常标题',
          school: `codecv${'cv.com'} 笔试代考`,
          contentMd: '正常复盘内容',
        }),
      }),
      env as any,
    )
    expect(badMj.status).toBe(400)

    // 3b. Submit anonymous mianjing with track, roleName, resumeClaim, then verify userId is masked on list & detail while isMine=true for author
    const mjCreate = await app.fetch(
      new Request('https://codecv.zalize.com/api/mianjing', {
        method: 'POST',
        headers: { authorization: `Bearer ${aliceToken}`, 'content-type': 'application/json' },
        body: JSON.stringify({
          title: '字节前端一面深挖虚拟滚动与构建优化',
          track: 'tech',
          roleName: '前端开发工程师',
          companyName: '字节跳动',
          round: '一面',
          result: '通过',
          anonymous: true,
          resumeClaim: '10 万行表格首屏渲染从 4.2s 降至 0.6s',
          contentMd: '### 面试问题\n1. 动态高度虚拟滚动怎么计算偏移？\n2. Web Worker 通信序列化瓶颈怎么处理？',
        }),
      }),
      env as any,
    )
    expect(mjCreate.status).toBe(201)
    const { id: mjId } = (await mjCreate.json()) as { id: string }

    const mjList = await app.fetch(new Request('https://codecv.zalize.com/api/mianjing?track=tech'), env as any)
    expect(mjList.status).toBe(200)
    const listData = (await mjList.json()) as any[]
    expect(listData).toHaveLength(1)
    expect(listData[0].userId).toBeUndefined()
    expect(listData[0].resumeClaim).toContain('4.2s')
    expect(listData[0].summary).toContain('动态高度虚拟滚动')

    await app.fetch(
      new Request(`https://codecv.zalize.com/api/posts/mj:${mjId}/like`, {
        method: 'POST',
        headers: { authorization: `Bearer ${aliceToken}` },
      }),
      env as any,
    )
    const mjDetailPublic = await app.fetch(new Request(`https://codecv.zalize.com/api/mianjing/${mjId}`), env as any)
    const mjPub = (await mjDetailPublic.json()) as any
    expect(mjPub.userId).toBeUndefined()
    expect(mjPub.isMine).toBe(false)

    const mjDetail = await app.fetch(
      new Request(`https://codecv.zalize.com/api/mianjing/${mjId}`, {
        headers: { authorization: `Bearer ${aliceToken}` },
      }),
      env as any,
    )
    expect(mjDetail.status).toBe(200)
    const mj = (await mjDetail.json()) as any
    expect(mj.contentMd).toContain('Web Worker')
    expect(mj.likes).toBe(1)
    expect(mj.likedByMe).toBe(true)
    expect(mj.isMine).toBe(true)
    expect(mj.userId).toBeUndefined()
  })

  it('supports deduplicated community reports and enforces Admin RBAC for moderation endpoints', async () => {
    const { privateKey, pub } = await makeKey('k-comm-3')
    const { env } = makeCommunityEnv(pub)
    const nowSec = Math.floor(Date.now() / 1000)
    const exp = nowSec + 3600
    const userToken = await signJwt(privateKey, 'k-comm-3', {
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
    const adminToken = await signJwt(privateKey, 'k-comm-3', {
      iss: 'https://account.zalize.com',
      aud: 'zalize',
      sub: 'u_admin',
      email: 'admin@zalize.com',
      name: 'Admin',
      email_verified: true,
      role: 'admin',
      permissions: [],
      iat: nowSec - 5,
      exp,
    })

    // Seed a post with attached shared resume; verify admin can PATCH it without ownership error
    const postRes = await app.fetch(
      new Request('https://codecv.zalize.com/api/posts', {
        method: 'POST',
        headers: { authorization: `Bearer ${userToken}`, 'content-type': 'application/json' },
        body: JSON.stringify({
          title: '普通讨论帖',
          postType: 'discussion',
          track: 'campus',
          resumeId: 'res_shared',
          contentMd: '大家暑期实习一般投递多少家能拿到心仪面试？',
        }),
      }),
      env as any,
    )
    const { id: postId } = (await postRes.json()) as { id: string }

    const adminEditPost = await app.fetch(
      new Request(`https://codecv.zalize.com/api/posts/${postId}`, {
        method: 'PATCH',
        headers: { authorization: `Bearer ${adminToken}`, 'content-type': 'application/json' },
        body: JSON.stringify({ title: '普通讨论帖（已规范标题）', resumeId: 'res_shared' }),
      }),
      env as any,
    )
    expect(adminEditPost.status).toBe(200)

    // Report twice by same user → second is deduplicated
    const r1 = await app.fetch(
      new Request('https://codecv.zalize.com/api/community/report', {
        method: 'POST',
        headers: { authorization: `Bearer ${userToken}`, 'content-type': 'application/json' },
        body: JSON.stringify({ targetType: 'post', targetId: postId, reason: '重复刷屏内容' }),
      }),
      env as any,
    )
    expect(r1.status).toBe(201)
    const { id: reportId } = (await r1.json()) as { id: string }

    const r2 = await app.fetch(
      new Request('https://codecv.zalize.com/api/community/report', {
        method: 'POST',
        headers: { authorization: `Bearer ${userToken}`, 'content-type': 'application/json' },
        body: JSON.stringify({ targetType: 'post', targetId: postId, reason: '重复刷屏内容' }),
      }),
      env as any,
    )
    expect(r2.status).toBe(200)
    expect(await r2.json()).toMatchObject({ ok: true, duplicate: true })

    // Non-admin rejected from admin community routes
    const denied = await app.fetch(
      new Request('https://codecv.zalize.com/api/admin/community', {
        headers: { authorization: `Bearer ${userToken}` },
      }),
      env as any,
    )
    expect(denied.status).toBe(403)

    // Admin reads moderation queue, pins & hides post, resolves report
    const modList = await app.fetch(
      new Request('https://codecv.zalize.com/api/admin/community', {
        headers: { authorization: `Bearer ${adminToken}` },
      }),
      env as any,
    )
    expect(modList.status).toBe(200)
    const modData = (await modList.json()) as any
    expect(modData.posts).toHaveLength(1)
    expect(modData.reports).toHaveLength(1)

    const pinRes = await app.fetch(
      new Request(`https://codecv.zalize.com/api/admin/posts/${postId}`, {
        method: 'PATCH',
        headers: { authorization: `Bearer ${adminToken}`, 'content-type': 'application/json' },
        body: JSON.stringify({ pinned: true, status: 'hidden' }),
      }),
      env as any,
    )
    expect(pinRes.status).toBe(200)

    const resolveRes = await app.fetch(
      new Request(`https://codecv.zalize.com/api/admin/reports/${reportId}`, {
        method: 'PATCH',
        headers: { authorization: `Bearer ${adminToken}`, 'content-type': 'application/json' },
        body: JSON.stringify({ status: 'resolved' }),
      }),
      env as any,
    )
    expect(resolveRes.status).toBe(200)

    const statsRes = await app.fetch(
      new Request('https://codecv.zalize.com/api/admin/stats', {
        headers: { authorization: `Bearer ${adminToken}` },
      }),
      env as any,
    )
    expect(statsRes.status).toBe(200)
    expect(await statsRes.json()).toMatchObject({ openReports: 0 })
  })
})
