import { describe, expect, it } from 'vitest'
import { toBase64Url } from '../../shared/zalize-auth/pkce'
import app from './[[route]]'
import { reversePatchTextCherryPick } from './_live'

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

function makeDirectorEnv(pub: JsonWebKey) {
  const kvMap = new Map<string, string>()
  let actSeq = 1
  const tables: Record<string, any[]> = {
    user_state: [],
    mcp_tokens: [],
    resume: [],
    resume_extra: [],
    resume_version: [],
    resume_activity: [],
    resume_live_guidance: [],
    ops_events: [],
  }

  const db: any = {
    _tables: tables,
    async batch(stmts: any[]) {
      const out = []
      for (const s of stmts) out.push(await s.run())
      return out
    },
    prepare(sql: string) {
      let args: any[] = []
      const norm = sql.replace(/\s+/g, ' ').trim()

      const selectRows = (): { cols: string[]; rows: any[] } => {
        if (/SELECT COUNT\(\*\)(?: AS)? (\w+) FROM (\w+)/i.test(norm)) {
          const m = norm.match(/SELECT COUNT\(\*\)(?: AS)? (\w+) FROM (\w+)/i)!
          const alias = m[1]
          const tbl = m[2]
          let list = tables[tbl] ?? []
          if (/WHERE resume_id = \? AND id > \?/i.test(norm)) {
            list = list.filter(
              r =>
                r.resume_id === args[0] &&
                r.id > args[1] &&
                (!/before_state_json != ''/i.test(norm) || Boolean(r.before_state_json)) &&
                (!/reverted_at IS NULL/i.test(norm) || r.reverted_at === null),
            )
          } else if (/WHERE user_id\s*=\s*\?/i.test(norm)) {
            list = list.filter(r => r.user_id === args[0])
          }
          return { cols: [alias], rows: [{ [alias]: list.length }] }
        }
        if (/FROM user_state/i.test(norm)) {
          const hit = tables.user_state.filter(u => u.user_id === args[0])
          return { cols: ['user_id', 'email', 'name', 'ai_credits', 'cached_tier', 'cached_tier_expires_at'], rows: hit }
        }
        if (/FROM resume_live_guidance/i.test(norm)) {
          let hit = tables.resume_live_guidance.slice()
          if (/WHERE id = \? AND resume_id = \? AND user_id = \?/i.test(norm)) {
            hit = hit.filter(g => g.id === args[0] && g.resume_id === args[1] && g.user_id === args[2])
          } else if (/WHERE resume_id = \?/i.test(norm)) {
            hit = hit.filter(g => g.resume_id === args[0])
            if (/status = 'open'/i.test(norm)) hit = hit.filter(g => g.status === 'open')
          }
          hit.sort((a, b) => b.created_at - a.created_at)
          return {
            cols: [
              'id',
              'resume_id',
              'user_id',
              'kind',
              'rect_json',
              'line_start',
              'line_end',
              'section_title',
              'excerpt',
              'css_hint',
              'image_data_url',
              'comment',
              'status',
              'resolution_note',
              'created_at',
              'resolved_at',
            ],
            rows: hit,
          }
        }
        if (/FROM resume_activity/i.test(norm)) {
          let hit = tables.resume_activity.slice()
          if (/WHERE id = \? AND resume_id = \?/i.test(norm)) {
            hit = hit.filter(a => a.id === args[0] && a.resume_id === args[1])
          } else if (/WHERE resume_id = \?/i.test(norm)) {
            hit = hit.filter(a => a.resume_id === args[0])
          }
          hit.sort((a, b) => b.id - a.id)
          if (/LIMIT \?/i.test(norm) && typeof args[args.length - 1] === 'number') {
            hit = hit.slice(0, args[args.length - 1])
          } else if (/LIMIT 1/i.test(norm)) {
            hit = hit.slice(0, 1)
          }
          if (/SELECT id FROM/i.test(norm)) return { cols: ['id'], rows: hit.map(x => ({ id: x.id })) }
          return {
            cols: [
              'id',
              'resume_id',
              'actor',
              'action',
              'summary',
              'changed_lines_json',
              'before_state_json',
              'after_state_json',
              'reverted_at',
              'reverted_by_activity_id',
              'created_at',
            ],
            rows: hit,
          }
        }
        if (/FROM resume_version/i.test(norm)) {
          const hit = tables.resume_version.filter(v => v.resume_id === args[0]).sort((a, b) => b.created_at - a.created_at)
          return { cols: ['id', 'content_md', 'created_at'], rows: hit }
        }
        if (/FROM "?resume_extra"?/i.test(norm)) {
          const hit = tables.resume_extra.filter(e => e.resume_id === args[0])
          return { cols: ['resume_id', 'field_key', 'value_md'], rows: hit }
        }
        if (/FROM (?:"resume"|resume)(?:\s|$)/i.test(norm)) {
          let hit = tables.resume.slice()
          if (/WHERE id = \? AND user_id = \?/i.test(norm) || /where.*"id"\s*=\s*\?.*and.*"user_id"\s*=\s*\?/i.test(norm)) {
            hit = hit.filter(r => r.id === args[0] && r.user_id === args[1])
          } else if (/WHERE id = \?/i.test(norm)) {
            hit = hit.filter(r => r.id === args[0])
          } else if (/WHERE user_id = \?/i.test(norm) || /where.*"user_id"\s*=\s*\?/i.test(norm)) {
            hit = hit.filter(r => r.user_id === args[0])
          }
          return {
            cols: ['id', 'user_id', 'master_id', 'origin_kind', 'template_id', 'title', 'target_jd', 'content_md', 'target_pages', 'created_at', 'updated_at'],
            rows: hit.map(r => ({ origin_kind: 'standalone', ...r })),
          }
        }
        return { cols: [], rows: [] }
      }

      const stmt: any = {
        bind(...a: any[]) {
          args = a
          return stmt
        },
        async first() {
          return selectRows().rows[0] ?? null
        },
        async all() {
          return { results: selectRows().rows }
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
          if (/^INSERT INTO (?:"resume"|resume)\s*\(/i.test(norm)) {
            const colsMatch = norm.match(/\(([^)]+)\)\s*values/i)
            const cols = colsMatch ? colsMatch[1].split(',').map(c => c.replace(/"/g, '').trim()) : []
            const obj: any = { content_md: '', target_pages: null, target_jd: '', title: '' }
            cols.forEach((c, idx) => {
              obj[c] = args[idx]
            })
            tables.resume.push(obj)
            return { meta: { changes: 1 } }
          }
          if (/^UPDATE "?resume"? SET/i.test(norm)) {
            const setPart = norm.match(/^UPDATE "?resume"? SET (.+?) WHERE/i)?.[1] ?? ''
            const setCols = setPart.split(',').map(s => s.split('=')[0].replace(/"/g, '').trim())
            const rid = args[setCols.length]
            const uidVal = args[setCols.length + 1]
            const row = tables.resume.find(r => r.id === rid && (!uidVal || r.user_id === uidVal))
            if (row) {
              setCols.forEach((col, idx) => {
                row[col] = args[idx]
              })
            }
            return { meta: { changes: row ? 1 : 0 } }
          }
          if (/^INSERT INTO resume_version/i.test(norm)) {
            const [id, resume_id, content_md, created_at] = args
            tables.resume_version.push({ id, resume_id, content_md, created_at })
            return { meta: { changes: 1 } }
          }
          if (/^INSERT INTO resume_activity/i.test(norm)) {
            const [resume_id, actor, action, summary, changed_lines_json, before_state_json, after_state_json, created_at] = args
            const id = actSeq++
            tables.resume_activity.push({
              id,
              resume_id,
              actor,
              action,
              summary,
              changed_lines_json,
              before_state_json: before_state_json ?? '',
              after_state_json: after_state_json ?? '',
              reverted_at: null,
              reverted_by_activity_id: null,
              created_at,
            })
            return { meta: { changes: 1, last_row_id: id } }
          }
          if (/^UPDATE resume_activity SET reverted_at = \?, reverted_by_activity_id = \? WHERE id = \? AND resume_id = \?/i.test(norm)) {
            const [reverted_at, reverted_by_activity_id, id, resume_id] = args
            const row = tables.resume_activity.find(a => a.id === id && a.resume_id === resume_id)
            if (row) {
              row.reverted_at = reverted_at
              row.reverted_by_activity_id = reverted_by_activity_id
            }
            return { meta: { changes: row ? 1 : 0 } }
          }
          if (/^INSERT INTO resume_live_guidance/i.test(norm)) {
            const [id, resume_id, user_id, kind, rect_json, line_start, line_end, section_title, excerpt, css_hint, image_data_url, comment, created_at] = args
            tables.resume_live_guidance.push({
              id,
              resume_id,
              user_id,
              kind,
              rect_json,
              line_start,
              line_end,
              section_title,
              excerpt,
              css_hint,
              image_data_url,
              comment,
              status: 'open',
              resolution_note: '',
              created_at,
              resolved_at: null,
            })
            return { meta: { changes: 1 } }
          }
          if (/^UPDATE resume_live_guidance SET status = \?, resolution_note = \?, comment = \?, resolved_at = \? WHERE id = \? AND resume_id = \?/i.test(norm)) {
            const [status, resolution_note, comment, resolved_at, id, resume_id] = args
            const row = tables.resume_live_guidance.find(g => g.id === id && g.resume_id === resume_id)
            if (row) {
              row.status = status
              row.resolution_note = resolution_note
              row.comment = comment
              row.resolved_at = resolved_at
            }
            return { meta: { changes: row ? 1 : 0 } }
          }
          if (/^DELETE FROM resume_live_guidance WHERE id = \? AND resume_id = \? AND user_id = \?/i.test(norm)) {
            const before = tables.resume_live_guidance.length
            tables.resume_live_guidance = tables.resume_live_guidance.filter(
              g => !(g.id === args[0] && g.resume_id === args[1] && g.user_id === args[2]),
            )
            return { meta: { changes: before - tables.resume_live_guidance.length } }
          }
          if (/^DELETE FROM resume_extra WHERE resume_id = \? AND field_key = \?/i.test(norm)) {
            tables.resume_extra = tables.resume_extra.filter(e => !(e.resume_id === args[0] && e.field_key === args[1]))
            return { meta: { changes: 1 } }
          }
          if (/^INSERT INTO resume_extra/i.test(norm)) {
            const [resume_id, field_key, value_md] = args
            tables.resume_extra.push({ resume_id, field_key, value_md })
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
      put: async (k: string, v: string) => {
        kvMap.set(k, v)
      },
      delete: async (k: string) => {
        kvMap.delete(k)
      },
    },
    ASSETS: {
      fetch: async () =>
        new Response(
          JSON.stringify({
            slug: 'cv-22',
            content: '# 林星野\n\n## 工作经历\n- 优化前端渲染\n\n## 项目经历\n- 构建组件库\n\n## 专业技能\n- TypeScript / React',
          }),
          { status: 200 },
        ),
    },
    ZACCOUNT: {
      fetch: async (input: RequestInfo | URL) => {
        const u = new URL(typeof input === 'string' ? input : input.toString())
        if (u.pathname === '/api/auth/jwks') return new Response(JSON.stringify({ keys: [pub] }))
        if (u.pathname === '/api/entitlements') {
          return new Response(
            JSON.stringify({
              userId: 'u_director',
              appSlug: 'cvkit',
              tier: 'pro',
              isPro: true,
              primaryPlan: 'cvkit_pro',
              expiresAt: null,
              isLifetime: true,
              features: {},
              activeEntitlements: [],
            }),
          )
        }
        return new Response('not found', { status: 404 })
      },
    },
  }

  return { env, tables, kvMap }
}

function parseMcpResult(raw: string) {
  const line = raw.split('\n').find(l => l.startsWith('data:'))
  const payload = JSON.parse(line ? line.slice(5).trim() : raw)
  const content = (payload?.result?.content ?? []) as Array<{ type: string; text?: string; data?: string; mimeType?: string }>
  const textPart = content.find(c => c.type === 'text')?.text
  let data: any = null
  if (textPart) {
    try {
      data = JSON.parse(textPart)
    } catch {
      data = textPart
    }
  }
  return { isError: Boolean(payload?.result?.isError), content, data }
}

describe('Live Director Studio — cherry-pick reverse patch pure helper', () => {
  it('undoes an earlier non-conflicting edit while preserving subsequent edits', () => {
    const v0 = '# 林星野\n\n## 工作经历\n- 优化前端渲染\n\n## 项目经历\n- 构建组件库\n\n## 专业技能\n- TypeScript'
    const v1 = '# 林星野\n\n## 工作经历\n- 主导虚拟滚动重构，首屏 LCP 下降 58%\n\n## 项目经历\n- 构建组件库\n\n## 专业技能\n- TypeScript'
    const v2 = '# 林星野\n\n## 工作经历\n- 主导虚拟滚动重构，首屏 LCP 下降 58%\n\n## 项目经历\n- 构建 35+ 原子组件库，覆盖 12 条业务线\n\n## 专业技能\n- TypeScript'

    const res = reversePatchTextCherryPick(v0, v1, v2)
    expect(res.ok).toBe(true)
    if (res.ok) {
      expect(res.md).toContain('- 优化前端渲染')
      expect(res.md).toContain('- 构建 35+ 原子组件库，覆盖 12 条业务线')
      expect(res.md).not.toContain('主导虚拟滚动重构')
    }
  })

  it('restores a pure deletion using surrounding context anchors', () => {
    const v0 = 'A\nB\nC_DELETED\nD\nE'
    const v1 = 'A\nB\nD\nE'
    const v2 = 'A\nB\nD\nE_UPDATED'

    const res = reversePatchTextCherryPick(v0, v1, v2)
    expect(res.ok).toBe(true)
    if (res.ok) {
      expect(res.md).toBe('A\nB\nC_DELETED\nD\nE_UPDATED')
    }
  })

  it('detects conflict when a subsequent edit overwrote the same target lines', () => {
    const v0 = 'Header\n- Old bullet\nFooter'
    const v1 = 'Header\n- Step 1 bullet\nFooter'
    const v2 = 'Header\n- Step 2 completely rewrote Step 1\nFooter'

    const res = reversePatchTextCherryPick(v0, v1, v2)
    expect(res.ok).toBe(false)
  })
})

describe('Live Director Studio — snapshots, cherry-pick revert, live status & canvas guidance MCP loop', () => {
  it('supports before/after snapshots, owner vs guest canControl, cherry-pick + 409 conflict + rollback-to-before, and bidirectional MCP guidance', async () => {
    const key = await makeKey('k-director')
    const nowSec = Math.floor(Date.now() / 1000)
    const jwt = await signJwt(key.privateKey, 'k-director', {
      sub: 'u_director',
      email: 'director@zalize.com',
      name: 'DirectorUser',
      email_verified: true,
      role: 'user',
      permissions: [],
      tier: 'pro',
      iss: 'https://account.zalize.com',
      aud: 'zalize',
      iat: nowSec - 5,
      exp: nowSec + 600,
    })
    const { env } = makeDirectorEnv(key.pub)

    const callMcp = async (name: string, args: Record<string, unknown> = {}) => {
      const res = await app.fetch(
        new Request('https://codecv.zalize.com/api/mcp', {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            Accept: 'application/json, text/event-stream',
            Authorization: `Bearer ${jwt}`,
          },
          body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } }),
        }),
        env,
      )
      expect(res.status).toBe(200)
      return parseMcpResult(await res.text())
    }

    // 1. Create resume + perform 2 non-conflicting MCP patches
    const created = await callMcp('resume_create', { templateId: 'fg_26_cn_tech_senior', title: '导演台测试简历', targetPages: 1 })
    expect(created.isError).toBe(false)
    const rid = created.data.resumeId as string
    const watchToken = new URL(created.data.liveWatchUrl as string).searchParams.get('t')!

    const p1 = await callMcp('resume_patch', {
      resumeId: rid,
      edits: [{ mode: 'replace_text', target: '优化前端渲染', replacement: '首屏 LCP 压缩 58%' }],
      summary: '量化工作经历指标',
    })
    expect(p1.isError).toBe(false)

    const p2 = await callMcp('resume_patch', {
      resumeId: rid,
      edits: [{ mode: 'replace_text', target: '构建组件库', replacement: '主导 35+ 原子组件库建设' }],
      summary: '量化项目经历规模',
    })
    expect(p2.isError).toBe(false)

    // 2. Guest with watchToken gets canControl=false; owner with JWT + watchToken gets canControl=true
    const guestLive = (await (
      await app.fetch(new Request(`https://codecv.zalize.com/api/live/${rid}?t=${watchToken}`), env)
    ).json()) as any
    expect(guestLive.changed).toBe(true)
    expect(guestLive.canControl).toBe(false)
    expect(guestLive.activities.length).toBeGreaterThanOrEqual(3)
    expect(Array.isArray(guestLive.versionSnapshots)).toBe(true)
    expect(guestLive.versionSnapshots.length).toBeGreaterThanOrEqual(2)

    const step1Act = guestLive.activities.find((a: any) => a.summary === '量化工作经历指标')
    expect(step1Act).toBeTruthy()
    expect(step1Act.beforeState.contentMd).toContain('优化前端渲染')
    expect(step1Act.afterState.contentMd).toContain('首屏 LCP 压缩 58%')
    expect(step1Act.diffStats.addedLines).toBeGreaterThanOrEqual(1)

    const ownerLive = (await (
      await app.fetch(
        new Request(`https://codecv.zalize.com/api/live/${rid}?t=${watchToken}`, {
          headers: { Authorization: `Bearer ${jwt}` },
        }),
        env,
      )
    ).json()) as any
    expect(ownerLive.canControl).toBe(true)

    // 3. Broadcast live in-flight status via MCP resume_live_status -> visible even on unchanged short-circuit poll!
    const statusRes = await callMcp('resume_live_status', {
      resumeId: rid,
      phase: 'editing',
      label: '正在局部修改正文',
      detail: '正在量化核心项目指标…',
    })
    expect(statusRes.isError).toBe(false)

    const pollWithStatus = (await (
      await app.fetch(
        new Request(`https://codecv.zalize.com/api/live/${rid}?t=${watchToken}&since=${ownerLive.rev}&u=${ownerLive.updatedAt}`),
        env,
      )
    ).json()) as any
    expect(pollWithStatus.changed).toBe(false)
    expect(pollWithStatus.liveStatus?.phase).toBe('editing')
    expect(pollWithStatus.liveStatus?.label).toBe('正在局部修改正文')
    expect(pollWithStatus.liveStatus?.detail).toBe('正在量化核心项目指标…')

    // Clear live status via clear=true
    await callMcp('resume_live_status', { resumeId: rid, clear: true })
    const pollAfterDone = (await (
      await app.fetch(
        new Request(`https://codecv.zalize.com/api/live/${rid}?t=${watchToken}&since=${ownerLive.rev}&u=${ownerLive.updatedAt}`),
        env,
      )
    ).json()) as any
    expect(pollAfterDone.liveStatus).toBeNull()

    // 4. Cherry-pick undo step 1 -> reverts step 1 ONLY, preserves step 2!
    const revert1Res = await app.fetch(
      new Request(`https://codecv.zalize.com/api/resumes/${rid}/activities/${step1Act.id}/revert`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', Authorization: `Bearer ${jwt}` },
        body: JSON.stringify({ mode: 'cherry-pick' }),
      }),
      env,
    )
    expect(revert1Res.status).toBe(200)
    const revert1 = (await revert1Res.json()) as any
    expect(revert1.ok).toBe(true)
    expect(revert1.mode).toBe('cherry-pick')

    const afterCherryPick = (await (
      await app.fetch(new Request(`https://codecv.zalize.com/api/live/${rid}?t=${watchToken}`), env)
    ).json()) as any
    expect(afterCherryPick.resume.contentMd).toContain('优化前端渲染')
    expect(afterCherryPick.resume.contentMd).toContain('主导 35+ 原子组件库建设')
    const markedStep1 = afterCherryPick.activities.find((a: any) => a.id === step1Act.id)
    expect(markedStep1.revertedAt).toBeTruthy()

    // 5. Create conflicting edit on the project line, then attempt cherry-pick revert of step 2 -> 409 conflict -> rollback-to-before succeeds!
    const step2Act = afterCherryPick.activities.find((a: any) => a.summary === '量化项目经历规模')
    await callMcp('resume_patch', {
      resumeId: rid,
      edits: [{ mode: 'replace_text', target: '主导 35+ 原子组件库建设', replacement: '完全重写了项目经历这一行' }],
      summary: '重写项目经历',
    })

    const conflictRes = await app.fetch(
      new Request(`https://codecv.zalize.com/api/resumes/${rid}/activities/${step2Act.id}/revert`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', Authorization: `Bearer ${jwt}` },
        body: JSON.stringify({ mode: 'cherry-pick' }),
      }),
      env,
    )
    expect(conflictRes.status).toBe(409)
    const conflictBody = (await conflictRes.json()) as any
    expect(conflictBody.conflict).toBe(true)

    const rollbackRes = await app.fetch(
      new Request(`https://codecv.zalize.com/api/resumes/${rid}/activities/${step2Act.id}/revert`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', Authorization: `Bearer ${jwt}` },
        body: JSON.stringify({ mode: 'rollback-to-before' }),
      }),
      env,
    )
    expect(rollbackRes.status).toBe(200)
    const afterRollback = (await (
      await app.fetch(new Request(`https://codecv.zalize.com/api/live/${rid}?t=${watchToken}`), env)
    ).json()) as any
    expect(afterRollback.resume.contentMd).toContain('构建组件库')
    expect(afterRollback.resume.contentMd).not.toContain('完全重写了项目经历这一行')

    // 6. Canvas box-select guidance pin -> auto-surfaced in MCP resume_get + multimodal resume_guidance_list -> resolved by resume_guidance_resolve -> deleted cleanly
    const tinyJpeg =
      'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AVN//2Q=='
    const createGuideRes = await app.fetch(
      new Request(`https://codecv.zalize.com/api/resumes/${rid}/guidance`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', Authorization: `Bearer ${jwt}` },
        body: JSON.stringify({
          kind: 'region',
          rect: { leftPct: 12, topPct: 28, widthPct: 60, heightPct: 14 },
          lineStart: 4,
          lineEnd: 5,
          sectionTitle: '工作经历',
          excerpt: '- 优化前端渲染',
          cssHint: 'fontSize=14px lineHeight=22px',
          imageDataUrl: tinyJpeg,
          comment: '这段太虚了，改成具体性能优化指标',
        }),
      }),
      env,
    )
    expect(createGuideRes.status).toBe(201)
    const createdGuide = (await createGuideRes.json()) as any
    expect(createdGuide.id).toBeTruthy()

    // MCP resume_get auto-surfaces pendingUserGuidance!
    const getWithGuide = await callMcp('resume_get', { resumeId: rid })
    expect(getWithGuide.data.pendingUserGuidance).toHaveLength(1)
    expect(getWithGuide.data.pendingUserGuidance[0].comment).toContain('太虚了')

    // MCP resume_guidance_list returns both structured metadata and multimodal image part!
    const listedGuide = await callMcp('resume_guidance_list', { resumeId: rid, onlyOpen: true })
    expect(listedGuide.isError).toBe(false)
    expect(listedGuide.data.items).toHaveLength(1)
    expect(listedGuide.content.some(c => c.type === 'image' && c.mimeType === 'image/jpeg')).toBe(true)

    // MCP resume_guidance_resolve resolves it and clears pendingUserGuidance!
    const resolved = await callMcp('resume_guidance_resolve', {
      resumeId: rid,
      guidanceId: createdGuide.id,
      resolutionNote: '已补齐性能量化指标',
    })
    expect(resolved.isError).toBe(false)
    expect(resolved.data.guidance.status).toBe('resolved')

    const getAfterResolve = await callMcp('resume_get', { resumeId: rid })
    expect(getAfterResolve.data.pendingUserGuidance).toBeUndefined()

    // Owner DELETE cleans it up
    const delGuide = await app.fetch(
      new Request(`https://codecv.zalize.com/api/resumes/${rid}/guidance/${createdGuide.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${jwt}` },
      }),
      env,
    )
    expect(delGuide.status).toBe(200)

    // 7. Stale non-flagship templateId ('22') in historical activity snapshot normalizes cleanly to DEFAULT_TEMPLATE_ID on live read
    const staleAct = (env.DB as any)._tables.resume_activity.find((a: any) => a.id === step1Act.id)
    if (staleAct) {
      staleAct.before_state_json = JSON.stringify({
        contentMd: '# Legacy Snapshot',
        templateId: '22',
        title: 'Old',
        targetPages: 1,
        opts: {},
      })
      const liveAfterStale = (await (
        await app.fetch(new Request(`https://codecv.zalize.com/api/live/${rid}?t=${watchToken}`), env)
      ).json()) as any
      const normalized = liveAfterStale.activities.find((a: any) => a.id === step1Act.id)
      expect(normalized?.beforeState?.templateId).toBe('fg_26_cn_tech_senior')
    }
  })
})
