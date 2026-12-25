import { describe, expect, it } from 'vitest'
import { Hono } from 'hono'
import { sha256Hex, type AuthPrincipal } from '../_auth'
import type { ApiEnv } from './_ctx'
import { registerBridgeRoutes } from './_routes/bridge'

interface Row extends Record<string, unknown> {}

function createMockBridgeD1() {
  const tokens = new Map<string, { id: string; user_id: string; token_hash: string }>()
  const bridges = new Map<string, Row>()
  const tasks = new Map<string, Row>()
  const events: Row[] = []
  let eventSeq = 0

  const execSql = (sql: string, params: unknown[]) => {
    const s = sql.replace(/\s+/g, ' ').trim()
    if (s.startsWith('CREATE TABLE') || s.startsWith('CREATE INDEX')) return { results: [], first: null }

    if (s.startsWith('SELECT id FROM mcp_tokens WHERE token_hash = ?')) {
      const [hash, uid] = params as [string, string]
      for (const t of tokens.values()) {
        if (t.token_hash === hash && t.user_id === uid) return { results: [{ id: t.id }], first: { id: t.id } }
      }
      return { results: [], first: null }
    }

    if (s.startsWith('SELECT id FROM mcp_tokens WHERE id = ?')) {
      const [id, uid] = params as [string, string]
      const t = tokens.get(id)
      return { results: t && t.user_id === uid ? [{ id: t.id }] : [], first: t && t.user_id === uid ? { id: t.id } : null }
    }

    if (s.startsWith('SELECT user_id, token_id FROM agent_bridges WHERE id = ?')) {
      const b = bridges.get(String(params[0]))
      return { results: b ? [b] : [], first: b ? { user_id: b.user_id, token_id: b.token_id } : null }
    }

    if (s.startsWith('INSERT INTO agent_bridges')) {
      const [id, user_id, token_id, device_name, runner, mode, workspace_label, platform, last_seen_at, created_at] =
        params
      bridges.set(String(id), {
        id,
        user_id,
        token_id,
        device_name,
        runner,
        mode,
        workspace_label,
        platform,
        last_seen_at,
        created_at,
      })
      return { results: [], first: null }
    }

    if (s.startsWith('DELETE FROM agent_bridges WHERE id = ?')) {
      const [id, uid, tid] = params as [string, string, string | undefined]
      const b = bridges.get(id)
      if (b && b.user_id === uid && (!tid || b.token_id === tid)) bridges.delete(id)
      return { results: [], first: null }
    }

    if (
      s.startsWith('SELECT id, token_id FROM agent_bridges WHERE id = ?') ||
      s.startsWith('SELECT id FROM agent_bridges WHERE id = ?')
    ) {
      const [id, uid, tid] = params as [string, string, string | undefined]
      const b = bridges.get(id)
      const ok = Boolean(b && b.user_id === uid && (!tid || b.token_id === tid))
      return { results: ok && b ? [b] : [], first: ok && b ? b : null }
    }

    if (s.startsWith('UPDATE agent_bridges SET last_seen_at = ?')) {
      const [ts, id] = params as [number, string]
      const b = bridges.get(id)
      if (b) b.last_seen_at = ts
      return { results: [], first: null }
    }

    if (s.startsWith('SELECT b.id, b.device_name') || s.startsWith('SELECT b.id FROM agent_bridges b')) {
      const hasBridgeFilter = s.includes('WHERE b.id = ?')
      const targetId = hasBridgeFilter ? String(params[0]) : null
      const uid = String(hasBridgeFilter ? params[1] : params[0])
      const cutoff = Number(hasBridgeFilter ? params[2] : params[1])
      const rows = [...bridges.values()].filter(
        b =>
          b.user_id === uid &&
          Number(b.last_seen_at) >= cutoff &&
          (!targetId || b.id === targetId) &&
          [...tokens.values()].some(t => t.id === b.token_id && t.user_id === uid),
      )
      return { results: rows, first: rows[0] ?? null }
    }

    if (s.startsWith('INSERT INTO agent_tasks')) {
      const [id, user_id, bridge_id, resume_id, prompt, context_json, created_at, updated_at, expires_at] = params
      tasks.set(String(id), {
        id,
        user_id,
        bridge_id,
        claimed_by: null,
        resume_id,
        status: 'queued',
        prompt,
        context_json,
        result_md: '',
        error: '',
        created_at,
        updated_at,
        expires_at,
      })
      return { results: [], first: null }
    }

    if (s.startsWith("UPDATE agent_tasks SET status = 'expired'")) {
      const [ts, uid, nowTs] = params as [number, string, number]
      for (const t of tasks.values()) {
        if (t.user_id === uid && t.status === 'queued' && Number(t.expires_at) < nowTs) {
          t.status = 'expired'
          t.updated_at = ts
        }
      }
      return { results: [], first: null }
    }

    if (s.startsWith('SELECT id FROM agent_tasks WHERE user_id = ?')) {
      const [uid, nowTs, bridgeId] = params as [string, number, string]
      const hit = [...tasks.values()]
        .filter(
          t =>
            t.user_id === uid &&
            t.status === 'queued' &&
            Number(t.expires_at) >= nowTs &&
            (!t.bridge_id || t.bridge_id === bridgeId),
        )
        .sort((a, b) => Number(a.created_at) - Number(b.created_at))[0]
      return { results: hit ? [{ id: hit.id }] : [], first: hit ? { id: hit.id } : null }
    }

    if (s.startsWith("UPDATE agent_tasks SET status = 'running'")) {
      const [bridgeId, ts, taskId, uid] = params as [string, number, string, string]
      const t = tasks.get(taskId)
      if (!t || t.user_id !== uid || t.status !== 'queued') return { results: [], first: null }
      t.status = 'running'
      t.claimed_by = bridgeId
      t.updated_at = ts
      return { results: [t], first: t }
    }

    if (
      s.startsWith('SELECT id, status, claimed_by FROM agent_tasks') ||
      s.startsWith('SELECT status, claimed_by FROM agent_tasks') ||
      s.startsWith('SELECT * FROM agent_tasks')
    ) {
      const [taskId, uid] = params as [string, string]
      const t = tasks.get(taskId)
      return { results: t && t.user_id === uid ? [t] : [], first: t && t.user_id === uid ? t : null }
    }

    if (s.startsWith('SELECT COUNT(*) AS cnt FROM agent_task_events WHERE task_id = ?')) {
      const [taskId] = params as [string]
      const cnt = events.filter(e => e.task_id === taskId).length
      return { results: [{ cnt }], first: { cnt } }
    }

    if (s.startsWith('INSERT INTO agent_task_events')) {
      const [task_id, kind, payload_json, created_at] = params
      events.push({ id: ++eventSeq, task_id, kind, payload_json, created_at })
      return { results: [], first: null }
    }

    if (s.startsWith('SELECT id, kind, payload_json, created_at FROM agent_task_events')) {
      const [taskId, afterId] = params as [string, number]
      const rows = events.filter(e => e.task_id === taskId && Number(e.id) > afterId)
      return { results: rows, first: rows[0] ?? null }
    }

    if (s.startsWith("UPDATE agent_tasks SET status = 'done'")) {
      const [resultMd, ts, taskId] = params as [string, number, string]
      const t = tasks.get(taskId)
      if (t && t.status === 'running') {
        t.status = 'done'
        t.result_md = resultMd
        t.updated_at = ts
      }
      return { results: [], first: null }
    }

    if (s.startsWith("UPDATE agent_tasks SET status = 'cancelled'")) {
      const [ts, taskId, uid] = params as [number, string, string]
      const t = tasks.get(taskId)
      if (t && t.user_id === uid && (t.status === 'queued' || t.status === 'running')) {
        t.status = 'cancelled'
        t.error = '用户已取消任务'
        t.updated_at = ts
        return { results: [{ id: t.id }], first: { id: t.id } }
      }
      return { results: [], first: null }
    }

    return { results: [], first: null }
  }

  const db = {
    prepare(sql: string) {
      let bound: unknown[] = []
      const stmt = {
        bind(...args: unknown[]) {
          bound = args
          return stmt
        },
        async first<T = unknown>() {
          return execSql(sql, bound).first as T | null
        },
        async all<T = unknown>() {
          return { results: execSql(sql, bound).results as T[] }
        },
        async run() {
          execSql(sql, bound)
          return { success: true }
        },
      }
      return stmt
    },
    async batch(stmts: Array<{ run: () => Promise<unknown> }>) {
      const res = []
      for (const st of stmts) res.push(await st.run())
      return res
    },
  } as unknown as D1Database

  return {
    db,
    async addToken(id: string, userId: string, rawToken: string) {
      tokens.set(id, { id, user_id: userId, token_hash: await sha256Hex(rawToken) })
    },
    revokeToken(id: string) {
      tokens.delete(id)
    },
  }
}

function makeTestApp(mock: ReturnType<typeof createMockBridgeD1>, principalRef: { current: AuthPrincipal }) {
  const kvStore = new Map<string, string>()
  const kv = {
    async get(k: string) {
      return kvStore.get(k) ?? null
    },
    async put(k: string, v: string) {
      kvStore.set(k, v)
    },
  }
  const app = new Hono<ApiEnv>().basePath('/api')
  app.use('*', async (c, next) => {
    c.set('principal', principalRef.current)
    c.set('userId', principalRef.current.userId)
    c.set('requestId', 'req_test')
    await next()
  })
  registerBridgeRoutes(app)
  return (path: string, init?: RequestInit) =>
    app.fetch(new Request(`https://codecv.zalize.com${path}`, init), {
      DB: mock.db,
      UPSTASH_KV: kv,
    } as unknown as ApiEnv['Bindings'])
}

describe('Local Agent Bridge Relay (/api/bridge/*)', () => {
  it('enforces JWT-only task dispatch, cvk_* heartbeat/claim, instant token revocation, and atomic task streaming', async () => {
    const mock = createMockBridgeD1()
    const rawToken = 'cvk_bridge_secret_token_123456'
    await mock.addToken('tok_1', 'user_1', rawToken)

    const jwtPrincipal: AuthPrincipal = {
      userId: 'user_1',
      email: 'dev@zalize.com',
      name: 'Dev',
      role: 'user',
      permissions: [],
      tier: 'pro',
      plan: 'pro',
      authKind: 'jwt',
      rawToken: 'eyJ.jwt',
    }
    const tokenPrincipal: AuthPrincipal = {
      ...jwtPrincipal,
      authKind: 'mcp_token',
      rawToken,
    }
    const principalRef = { current: tokenPrincipal }
    const call = makeTestApp(mock, principalRef)

    // Gate 1: cvk_* token CANNOT dispatch tasks or list devices (403 jwt_required)
    const blockedDispatch = await call('/api/bridge/tasks', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ prompt: 'read repo' }),
    })
    expect(blockedDispatch.status).toBe(403)

    // Gate 2: JWT CANNOT heartbeat as a local bridge daemon (403 token_required)
    principalRef.current = jwtPrincipal
    const blockedHb = await call('/api/bridge/heartbeat', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ deviceName: 'MacBook', runner: 'claude' }),
    })
    expect(blockedHb.status).toBe(403)

    // Valid bridge heartbeat with cvk_*
    principalRef.current = tokenPrincipal
    const hbRes = await call('/api/bridge/heartbeat', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        bridgeId: 'brg_macbook_01',
        deviceName: 'MacBook Pro',
        runner: 'claude',
        mode: 'cvkit-only',
        platform: 'darwin',
      }),
    })
    expect(hbRes.status).toBe(200)

    // Web UI (JWT) sees online device
    principalRef.current = jwtPrincipal
    const devRes = await call('/api/bridge/devices')
    expect(devRes.status).toBe(200)
    const devices = (await devRes.json()) as Array<{ id: string; runner: string; mode: string }>
    expect(devices).toHaveLength(1)
    expect(devices[0]).toMatchObject({ id: 'brg_macbook_01', runner: 'claude', mode: 'cvkit-only' })

    // Web UI dispatches a task
    const createRes = await call('/api/bridge/tasks', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ prompt: '读取本地项目并量化写入简历', resumeId: 'res_123' }),
    })
    expect(createRes.status).toBe(201)
    const created = (await createRes.json()) as { taskId: string }

    // Bridge atomically claims the task (second claim returns null!)
    principalRef.current = tokenPrincipal
    const claim1 = (await (
      await call('/api/bridge/tasks/claim', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ bridgeId: 'brg_macbook_01' }),
      })
    ).json()) as { task: { id: string; resumeId: string } | null }
    expect(claim1.task?.id).toBe(created.taskId)
    expect(claim1.task?.resumeId).toBe('res_123')

    const claim2 = (await (
      await call('/api/bridge/tasks/claim', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ bridgeId: 'brg_macbook_01' }),
      })
    ).json()) as { task: unknown }
    expect(claim2.task).toBeNull()

    // Second cvk_* token of same user CANNOT hijack bridgeId or inject events
    const secondToken = 'cvk_secondary_mcp_client_999999'
    await mock.addToken('tok_2', 'user_1', secondToken)
    const token2Principal: AuthPrincipal = {
      ...jwtPrincipal,
      authKind: 'mcp_token',
      rawToken: secondToken,
    }
    principalRef.current = token2Principal
    const hijackHb = await call('/api/bridge/heartbeat', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ bridgeId: 'brg_macbook_01', deviceName: 'Spoof', runner: 'claude' }),
    })
    expect(hijackHb.status).toBe(403)
    const spoofEvent = await call(`/api/bridge/tasks/${created.taskId}/events`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ bridgeId: 'brg_macbook_01', kind: 'delta', text: 'spoofed' }),
    })
    expect(spoofEvent.status).toBe(403)

    // Bound bridge checks state & streams delta + done
    principalRef.current = tokenPrincipal
    const stateRes = (await (await call(`/api/bridge/tasks/${created.taskId}/state?bridgeId=brg_macbook_01`)).json()) as {
      status: string
      cancelled: boolean
    }
    expect(stateRes).toEqual({ status: 'running', cancelled: false })

    await call(`/api/bridge/tasks/${created.taskId}/events`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ bridgeId: 'brg_macbook_01', kind: 'delta', text: '已分析本地仓库并更新简历！' }),
    })
    await call(`/api/bridge/tasks/${created.taskId}/events`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ bridgeId: 'brg_macbook_01', kind: 'done', resultMd: '已完成全部修改。' }),
    })

    // Post-terminal event injection is rejected with 409
    const postDoneRes = await call(`/api/bridge/tasks/${created.taskId}/events`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ bridgeId: 'brg_macbook_01', kind: 'delta', text: 'late event' }),
    })
    expect(postDoneRes.status).toBe(409)

    // Web UI polls task and receives incremental events + done status
    principalRef.current = jwtPrincipal
    const pollRes = (await (await call(`/api/bridge/tasks/${created.taskId}?afterId=0`)).json()) as {
      status: string
      resultMd: string
      events: Array<{ kind: string }>
    }
    expect(pollRes.status).toBe('done')
    expect(pollRes.resultMd).toBe('已完成全部修改。')
    expect(pollRes.events.map(e => e.kind)).toEqual(['status', 'delta', 'done'])

    // Gate 3: Revoking token immediately hides device from Web UI
    mock.revokeToken('tok_1')
    const afterRevoke = (await (await call('/api/bridge/devices')).json()) as unknown[]
    expect(afterRevoke).toHaveLength(0)
  })

  it('round-trips master workbench context (targetKind=master, masterId, masterName) on create & claim', async () => {
    const mock = createMockBridgeD1()
    const rawToken = 'cvk_master_bridge_token_123456'
    await mock.addToken('tok_m', 'user_m', rawToken)

    const jwtPrincipal: AuthPrincipal = {
      userId: 'user_m',
      email: 'master@example.com',
      name: 'Master User',
      role: 'user',
      permissions: [],
      tier: 'pro',
      plan: 'pro',
      authKind: 'jwt',
      rawToken: 'eyJ.jwt',
    }
    const tokenPrincipal: AuthPrincipal = {
      ...jwtPrincipal,
      authKind: 'mcp_token',
      rawToken,
    }
    const principalRef = { current: tokenPrincipal }
    const call = makeTestApp(mock, principalRef)

    await call('/api/bridge/heartbeat', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ bridgeId: 'brg_master_01', deviceName: 'Desktop', runner: 'claude' }),
    })

    principalRef.current = jwtPrincipal
    const createRes = await call('/api/bridge/tasks', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        prompt: '把我的本地项目同步进大简历母库并派生后端架构师分支',
        bridgeId: 'brg_master_01',
        context: {
          targetKind: 'master',
          masterId: 'm_cloud_001',
          masterName: '林深个人大简历',
          jd: '后端架构师 高并发',
        },
      }),
    })
    expect(createRes.status).toBe(201)

    principalRef.current = tokenPrincipal
    const claimed = (await (
      await call('/api/bridge/tasks/claim', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ bridgeId: 'brg_master_01' }),
      })
    ).json()) as {
      task: {
        id: string
        context: { targetKind?: string; masterId?: string; masterName?: string; jd?: string }
      } | null
    }
    expect(claimed.task?.context).toMatchObject({
      targetKind: 'master',
      masterId: 'm_cloud_001',
      masterName: '林深个人大简历',
      jd: '后端架构师 高并发',
    })
  })
})
