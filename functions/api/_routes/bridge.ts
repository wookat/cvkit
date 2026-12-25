// 本地 Agent Bridge 云中继路由（/api/bridge/*）：三道安全闸（JWT-Only 派单 / cvk_* 令牌绑定吊销即断 / 原子认领 + 5 分钟 TTL）
import type { Hono } from 'hono'
import { z } from 'zod'
import { sha256Hex } from '../../_auth'
import { now, rateLimit, rl429, uid, type ApiContext, type ApiEnv } from '../_ctx'
import { problem } from '../_errors'

const BRIDGE_ONLINE_WINDOW_MS = 45_000
const TASK_TTL_MS = 5 * 60_000
const MAX_EVENTS_PER_TASK = 200

const HeartbeatSchema = z.object({
  bridgeId: z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9_-]{6,64}$/)
    .optional(),
  deviceName: z.string().trim().min(1).max(80).default('My Workstation'),
  runner: z.enum(['claude', 'codex', 'opencode', 'antigravity', 'custom']).default('claude'),
  mode: z.enum(['cvkit-only', 'workspace-ro']).default('cvkit-only'),
  workspaceLabel: z.string().trim().max(80).default(''),
  platform: z.string().trim().max(32).default(''),
})

const CreateTaskSchema = z.object({
  prompt: z.string().trim().min(1, '请输入指令').max(8_000),
  bridgeId: z.string().trim().max(64).optional(),
  resumeId: z.string().trim().max(128).optional(),
  context: z
    .object({
      targetKind: z.enum(['resume', 'master']).optional(),
      masterId: z.string().max(128).optional(),
      masterName: z.string().max(120).optional(),
      title: z.string().max(160).optional(),
      templateId: z.string().max(80).optional(),
      targetPages: z.number().int().min(1).max(10).nullable().optional(),
      jd: z.string().max(6_000).optional(),
      selectionText: z.string().max(2_000).optional(),
      selectionLine: z.number().int().min(1).optional(),
      sectionTitle: z.string().max(120).optional(),
    })
    .optional(),
})

const ClaimSchema = z.object({
  bridgeId: z.string().trim().min(6).max(64),
})

const EventSchema = z.object({
  bridgeId: z.string().trim().min(6).max(64),
  kind: z.enum(['status', 'thinking', 'tool_start', 'tool_end', 'delta', 'done', 'error']),
  text: z.string().max(16_000).optional(),
  label: z.string().max(120).optional(),
  ok: z.boolean().optional(),
  summary: z.string().max(240).optional(),
  resultMd: z.string().max(40_000).optional(),
  error: z.string().max(1_000).optional(),
})

const initializedDbs = new WeakSet<D1Database>()

async function ensureBridgeTables(d1: D1Database): Promise<void> {
  if (initializedDbs.has(d1)) return
  await d1.batch([
    d1.prepare(`CREATE TABLE IF NOT EXISTS agent_bridges (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      token_id TEXT NOT NULL,
      device_name TEXT NOT NULL,
      runner TEXT NOT NULL DEFAULT 'claude',
      mode TEXT NOT NULL DEFAULT 'cvkit-only',
      workspace_label TEXT NOT NULL DEFAULT '',
      platform TEXT NOT NULL DEFAULT '',
      last_seen_at INTEGER NOT NULL,
      created_at INTEGER NOT NULL
    )`),
    d1.prepare(`CREATE TABLE IF NOT EXISTS agent_tasks (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      bridge_id TEXT,
      claimed_by TEXT,
      resume_id TEXT,
      status TEXT NOT NULL DEFAULT 'queued',
      prompt TEXT NOT NULL,
      context_json TEXT NOT NULL DEFAULT '{}',
      result_md TEXT NOT NULL DEFAULT '',
      error TEXT NOT NULL DEFAULT '',
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      expires_at INTEGER NOT NULL
    )`),
    d1.prepare(`CREATE TABLE IF NOT EXISTS agent_task_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      task_id TEXT NOT NULL,
      kind TEXT NOT NULL,
      payload_json TEXT NOT NULL DEFAULT '{}',
      created_at INTEGER NOT NULL
    )`),
    d1.prepare('CREATE INDEX IF NOT EXISTS idx_agent_bridges_user ON agent_bridges(user_id, last_seen_at DESC)'),
    d1.prepare('CREATE INDEX IF NOT EXISTS idx_agent_tasks_user_status ON agent_tasks(user_id, status, created_at ASC)'),
    d1.prepare('CREATE INDEX IF NOT EXISTS idx_agent_task_events_task ON agent_task_events(task_id, id ASC)'),
  ])
  initializedDbs.add(d1)
}

function requireJwtOnly(c: ApiContext) {
  const principal = c.get('principal')
  if (principal?.authKind !== 'jwt') {
    return problem(c, 403, 'jwt_required', '出于安全隔离要求，仅网页登录态可查看本机设备与派发本地 Agent 任务')
  }
  return null
}

function requireMcpTokenOnly(c: ApiContext) {
  const principal = c.get('principal')
  if (principal?.authKind !== 'mcp_token') {
    return problem(c, 403, 'token_required', '本地桥接守护进程必须使用个人 cvk_* API 令牌鉴权')
  }
  return null
}

async function resolveMcpTokenId(c: ApiContext): Promise<string | null> {
  const principal = c.get('principal')
  if (!principal?.rawToken) return null
  const hash = await sha256Hex(principal.rawToken)
  const row = await c.env.DB.prepare('SELECT id FROM mcp_tokens WHERE token_hash = ? AND user_id = ? LIMIT 1')
    .bind(hash, principal.userId)
    .first<{ id: string }>()
  return row?.id ?? null
}

export function registerBridgeRoutes(app: Hono<ApiEnv>) {
  // ---- 本机桥接守护进程端点（严格限制 cvk_* 令牌） ----

  app.post('/bridge/heartbeat', async c => {
    const denied = requireMcpTokenOnly(c)
    if (denied) return denied
    await ensureBridgeTables(c.env.DB)

    const tokenId = await resolveMcpTokenId(c)
    if (!tokenId) return problem(c, 401, 'unauthorized', '令牌已失效或已吊销')

    const body = HeartbeatSchema.parse(await c.req.json().catch(() => ({})))
    const ts = now()
    const userId = c.get('userId')
    const bridgeId = body.bridgeId || `brg_${uid().slice(0, 16)}`

    // 防止跨账号或同账号其他有效令牌抢占同名 bridgeId
    const existing = await c.env.DB.prepare('SELECT user_id, token_id FROM agent_bridges WHERE id = ? LIMIT 1')
      .bind(bridgeId)
      .first<{ user_id: string; token_id: string }>()
    if (existing && existing.user_id !== userId) {
      return problem(c, 403, 'forbidden', 'bridgeId 已被其他账号占用')
    }
    if (existing && existing.token_id !== tokenId) {
      const oldTokenAlive = await c.env.DB.prepare('SELECT id FROM mcp_tokens WHERE id = ? AND user_id = ? LIMIT 1')
        .bind(existing.token_id, userId)
        .first<{ id: string }>()
      if (oldTokenAlive) {
        return problem(c, 403, 'forbidden', '该设备 ID 已绑定另一枚有效 API 令牌，请更换设备名称或先吊销旧令牌')
      }
    }

    await c.env.DB.prepare(
      `INSERT INTO agent_bridges (id, user_id, token_id, device_name, runner, mode, workspace_label, platform, last_seen_at, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         token_id = excluded.token_id,
         device_name = excluded.device_name,
         runner = excluded.runner,
         mode = excluded.mode,
         workspace_label = excluded.workspace_label,
         platform = excluded.platform,
         last_seen_at = excluded.last_seen_at`,
    )
      .bind(
        bridgeId,
        userId,
        tokenId,
        body.deviceName,
        body.runner,
        body.mode,
        body.workspaceLabel,
        body.platform,
        ts,
        ts,
      )
      .run()

    return c.json({ ok: true, bridgeId, serverTime: ts })
  })

  app.post('/bridge/offline', async c => {
    const denied = requireMcpTokenOnly(c)
    if (denied) return denied
    await ensureBridgeTables(c.env.DB)
    const tokenId = await resolveMcpTokenId(c)
    if (!tokenId) return problem(c, 401, 'unauthorized', '令牌已失效或已吊销')
    const { bridgeId } = ClaimSchema.parse(await c.req.json())
    await c.env.DB.prepare('DELETE FROM agent_bridges WHERE id = ? AND user_id = ? AND token_id = ?')
      .bind(bridgeId, c.get('userId'), tokenId)
      .run()
    return c.json({ ok: true })
  })

  app.post('/bridge/tasks/claim', async c => {
    const denied = requireMcpTokenOnly(c)
    if (denied) return denied
    await ensureBridgeTables(c.env.DB)

    const tokenId = await resolveMcpTokenId(c)
    if (!tokenId) return problem(c, 401, 'unauthorized', '令牌已失效或已吊销')

    const { bridgeId } = ClaimSchema.parse(await c.req.json())
    const userId = c.get('userId')
    const ts = now()

    const bridge = await c.env.DB.prepare(
      'SELECT id, token_id FROM agent_bridges WHERE id = ? AND user_id = ? AND token_id = ? LIMIT 1',
    )
      .bind(bridgeId, userId, tokenId)
      .first<{ id: string; token_id: string }>()
    if (!bridge) {
      return problem(c, 404, 'bridge_not_registered', '请先使用当前令牌调用 /api/bridge/heartbeat 注册本机桥接')
    }

    // 刷新活跃心跳并自动过期超时任务
    await c.env.DB.batch([
      c.env.DB.prepare('UPDATE agent_bridges SET last_seen_at = ? WHERE id = ?').bind(ts, bridgeId),
      c.env.DB.prepare(
        "UPDATE agent_tasks SET status = 'expired', error = '本地桥接 5 分钟内未认领，任务已自动过期', updated_at = ? WHERE user_id = ? AND status = 'queued' AND expires_at < ?",
      ).bind(ts, userId, ts),
    ])

    const candidate = await c.env.DB.prepare(
      `SELECT id FROM agent_tasks
       WHERE user_id = ? AND status = 'queued' AND expires_at >= ?
         AND (bridge_id IS NULL OR bridge_id = '' OR bridge_id = ?)
       ORDER BY created_at ASC LIMIT 1`,
    )
      .bind(userId, ts, bridgeId)
      .first<{ id: string }>()

    if (!candidate) return c.json({ task: null })

    // 原子抢占认领，杜绝多设备重复执行同一任务
    const claimed = await c.env.DB.prepare(
      `UPDATE agent_tasks
       SET status = 'running', claimed_by = ?, updated_at = ?
       WHERE id = ? AND user_id = ? AND status = 'queued'
       RETURNING id, resume_id, prompt, context_json, created_at, expires_at`,
    )
      .bind(bridgeId, ts, candidate.id, userId)
      .first<{
        id: string
        resume_id: string | null
        prompt: string
        context_json: string
        created_at: number
        expires_at: number
      }>()

    if (!claimed) return c.json({ task: null })

    await c.env.DB.prepare(
      'INSERT INTO agent_task_events (task_id, kind, payload_json, created_at) VALUES (?, ?, ?, ?)',
    )
      .bind(claimed.id, 'status', JSON.stringify({ text: '本地 Agent 已认领任务，正在启动执行…' }), ts)
      .run()

    let context: Record<string, unknown> = {}
    try {
      context = JSON.parse(claimed.context_json || '{}') as Record<string, unknown>
    } catch {
      context = {}
    }

    return c.json({
      task: {
        id: claimed.id,
        resumeId: claimed.resume_id,
        prompt: claimed.prompt,
        context,
        createdAt: claimed.created_at,
        expiresAt: claimed.expires_at,
      },
    })
  })

  app.get('/bridge/tasks/:id/state', async c => {
    const denied = requireMcpTokenOnly(c)
    if (denied) return denied
    await ensureBridgeTables(c.env.DB)

    const tokenId = await resolveMcpTokenId(c)
    if (!tokenId) return problem(c, 401, 'unauthorized', '令牌已失效或已吊销')

    const taskId = c.req.param('id')
    const bridgeId = String(c.req.query('bridgeId') || '').trim()
    const userId = c.get('userId')
    if (!bridgeId) return problem(c, 400, 'validation_error', '缺少 bridgeId 参数')

    const bridge = await c.env.DB.prepare(
      'SELECT id FROM agent_bridges WHERE id = ? AND user_id = ? AND token_id = ? LIMIT 1',
    )
      .bind(bridgeId, userId, tokenId)
      .first<{ id: string }>()
    if (!bridge) return problem(c, 403, 'forbidden', '令牌与本机桥接设备不匹配')

    const task = await c.env.DB.prepare(
      'SELECT status, claimed_by FROM agent_tasks WHERE id = ? AND user_id = ? LIMIT 1',
    )
      .bind(taskId, userId)
      .first<{ status: string; claimed_by: string | null }>()
    if (!task) return problem(c, 404, 'not_found', '任务不存在')
    if (task.claimed_by !== bridgeId) return problem(c, 403, 'forbidden', '仅认领该任务的设备可查询状态')
    return c.json({
      status: task.status,
      cancelled: task.status === 'cancelled' || task.status === 'expired',
    })
  })

  app.post('/bridge/tasks/:id/events', async c => {
    const denied = requireMcpTokenOnly(c)
    if (denied) return denied
    await ensureBridgeTables(c.env.DB)

    const tokenId = await resolveMcpTokenId(c)
    if (!tokenId) return problem(c, 401, 'unauthorized', '令牌已失效或已吊销')

    const taskId = c.req.param('id')
    const body = EventSchema.parse(await c.req.json())
    const userId = c.get('userId')
    const ts = now()

    const bridge = await c.env.DB.prepare(
      'SELECT id FROM agent_bridges WHERE id = ? AND user_id = ? AND token_id = ? LIMIT 1',
    )
      .bind(body.bridgeId, userId, tokenId)
      .first<{ id: string }>()
    if (!bridge) {
      return problem(c, 403, 'forbidden', '当前 API 令牌与认领该任务的设备绑定不一致')
    }

    const task = await c.env.DB.prepare(
      'SELECT id, status, claimed_by FROM agent_tasks WHERE id = ? AND user_id = ? LIMIT 1',
    )
      .bind(taskId, userId)
      .first<{ id: string; status: string; claimed_by: string | null }>()
    if (!task) return problem(c, 404, 'not_found', '任务不存在')
    if (task.claimed_by !== body.bridgeId) {
      return problem(c, 403, 'forbidden', '仅认领该任务的本机桥接可推送执行事件')
    }
    if (task.status === 'cancelled' || task.status === 'expired') {
      return c.json({ ok: true, cancelled: true, terminal: true })
    }
    if (task.status !== 'running') {
      return c.json({ ok: false, cancelled: false, terminal: true }, 409)
    }

    const evCount = await c.env.DB.prepare('SELECT COUNT(*) AS cnt FROM agent_task_events WHERE task_id = ?')
      .bind(taskId)
      .first<{ cnt: number }>()
    const reachedCap = Number(evCount?.cnt ?? 0) >= MAX_EVENTS_PER_TASK

    const payload = {
      ...(body.text !== undefined ? { text: body.text } : {}),
      ...(body.label !== undefined ? { label: body.label } : {}),
      ...(body.ok !== undefined ? { ok: body.ok } : {}),
      ...(body.summary !== undefined ? { summary: body.summary } : {}),
      ...(body.error !== undefined ? { error: body.error } : {}),
    }

    const stmts: D1PreparedStatement[] = [
      c.env.DB.prepare('UPDATE agent_bridges SET last_seen_at = ? WHERE id = ?').bind(ts, body.bridgeId),
    ]
    if (!reachedCap || body.kind === 'done' || body.kind === 'error') {
      stmts.push(
        c.env.DB.prepare(
          'INSERT INTO agent_task_events (task_id, kind, payload_json, created_at) VALUES (?, ?, ?, ?)',
        ).bind(taskId, body.kind, JSON.stringify(payload), ts),
      )
    }

    if (body.kind === 'done') {
      stmts.push(
        c.env.DB.prepare(
          "UPDATE agent_tasks SET status = 'done', result_md = ?, updated_at = ? WHERE id = ? AND status = 'running'",
        ).bind((body.resultMd ?? body.text ?? '').slice(0, 40_000), ts, taskId),
      )
    } else if (body.kind === 'error') {
      stmts.push(
        c.env.DB.prepare(
          "UPDATE agent_tasks SET status = 'error', error = ?, updated_at = ? WHERE id = ? AND status = 'running'",
        ).bind((body.error ?? body.text ?? '本地 Agent 执行失败').slice(0, 1_000), ts, taskId),
      )
    } else {
      stmts.push(c.env.DB.prepare('UPDATE agent_tasks SET updated_at = ? WHERE id = ?').bind(ts, taskId))
    }

    await c.env.DB.batch(stmts)
    return c.json({ ok: true, cancelled: false })
  })

  // ---- 网页用户端端点（严格限制 Z Account JWT，禁止 cvk_* 互相派单） ----

  app.get('/bridge/devices', async c => {
    const denied = requireJwtOnly(c)
    if (denied) return denied
    await ensureBridgeTables(c.env.DB)

    const ts = now()
    const cutoff = ts - BRIDGE_ONLINE_WINDOW_MS
    // 强制关联 mcp_tokens：令牌一旦在账号中心被吊销，绑定的本机桥接立即下线
    const { results } = await c.env.DB.prepare(
      `SELECT b.id, b.device_name, b.runner, b.mode, b.workspace_label, b.platform, b.last_seen_at, b.created_at
       FROM agent_bridges b
       INNER JOIN mcp_tokens mt ON mt.id = b.token_id AND mt.user_id = b.user_id
       WHERE b.user_id = ? AND b.last_seen_at >= ?
       ORDER BY b.last_seen_at DESC
       LIMIT 20`,
    )
      .bind(c.get('userId'), cutoff)
      .all<{
        id: string
        device_name: string
        runner: string
        mode: string
        workspace_label: string
        platform: string
        last_seen_at: number
        created_at: number
      }>()

    return c.json(
      (results ?? []).map(r => ({
        id: r.id,
        deviceName: r.device_name,
        runner: r.runner,
        mode: r.mode,
        workspaceLabel: r.workspace_label,
        platform: r.platform,
        lastSeenAt: r.last_seen_at,
        createdAt: r.created_at,
        online: true,
      })),
    )
  })

  app.delete('/bridge/devices/:id', async c => {
    const denied = requireJwtOnly(c)
    if (denied) return denied
    await ensureBridgeTables(c.env.DB)

    const id = c.req.param('id')
    const userId = c.get('userId')
    const ts = now()
    await c.env.DB.batch([
      c.env.DB.prepare('DELETE FROM agent_bridges WHERE id = ? AND user_id = ?').bind(id, userId),
      c.env.DB.prepare(
        "UPDATE agent_tasks SET status = 'cancelled', error = '设备已手动断开', updated_at = ? WHERE user_id = ? AND (bridge_id = ? OR claimed_by = ?) AND status IN ('queued','running')",
      ).bind(ts, userId, id, id),
    ])
    return c.json({ ok: true })
  })

  app.post('/bridge/tasks', async c => {
    const denied = requireJwtOnly(c)
    if (denied) return denied
    if (!(await rateLimit(c, 'bridge:tasks', 20))) {
      return rl429(c, '本地 Agent 任务派发过于频繁，请稍后再试')
    }
    await ensureBridgeTables(c.env.DB)

    const body = CreateTaskSchema.parse(await c.req.json())
    const userId = c.get('userId')
    const ts = now()
    const cutoff = ts - BRIDGE_ONLINE_WINDOW_MS

    // 确认至少有一台已授权且在线的本机桥接设备
    const onlineDevice = body.bridgeId
      ? await c.env.DB.prepare(
          `SELECT b.id FROM agent_bridges b
           INNER JOIN mcp_tokens mt ON mt.id = b.token_id AND mt.user_id = b.user_id
           WHERE b.id = ? AND b.user_id = ? AND b.last_seen_at >= ? LIMIT 1`,
        )
          .bind(body.bridgeId, userId, cutoff)
          .first<{ id: string }>()
      : await c.env.DB.prepare(
          `SELECT b.id FROM agent_bridges b
           INNER JOIN mcp_tokens mt ON mt.id = b.token_id AND mt.user_id = b.user_id
           WHERE b.user_id = ? AND b.last_seen_at >= ? ORDER BY b.last_seen_at DESC LIMIT 1`,
        )
          .bind(userId, cutoff)
          .first<{ id: string }>()

    if (!onlineDevice) {
      return problem(c, 409, 'bridge_offline', '当前没有在线的本地 Agent 桥接设备，请先在终端启动 cvkit-bridge')
    }

    const taskId = `tsk_${uid().slice(0, 18)}`
    const expiresAt = ts + TASK_TTL_MS
    await c.env.DB.prepare(
      `INSERT INTO agent_tasks (id, user_id, bridge_id, resume_id, status, prompt, context_json, created_at, updated_at, expires_at)
       VALUES (?, ?, ?, ?, 'queued', ?, ?, ?, ?, ?)`,
    )
      .bind(
        taskId,
        userId,
        onlineDevice.id,
        body.resumeId ?? null,
        body.prompt,
        JSON.stringify(body.context ?? {}),
        ts,
        ts,
        expiresAt,
      )
      .run()

    return c.json({ taskId, bridgeId: onlineDevice.id, status: 'queued', expiresAt }, 201)
  })

  app.get('/bridge/tasks/:id', async c => {
    const denied = requireJwtOnly(c)
    if (denied) return denied
    await ensureBridgeTables(c.env.DB)

    const taskId = c.req.param('id')
    const afterId = Math.max(0, Number(c.req.query('afterId') || '0') || 0)
    const userId = c.get('userId')
    const ts = now()

    const task = await c.env.DB.prepare('SELECT * FROM agent_tasks WHERE id = ? AND user_id = ? LIMIT 1')
      .bind(taskId, userId)
      .first<{
        id: string
        status: string
        bridge_id: string | null
        claimed_by: string | null
        resume_id: string | null
        result_md: string
        error: string
        created_at: number
        updated_at: number
        expires_at: number
      }>()

    if (!task) return problem(c, 404, 'not_found', '任务不存在')

    let status = task.status
    let errorMsg = task.error
    if (status === 'queued' && task.expires_at < ts) {
      status = 'expired'
      errorMsg = '本地桥接 5 分钟内未认领，任务已自动过期'
      await c.env.DB.prepare("UPDATE agent_tasks SET status = 'expired', error = ?, updated_at = ? WHERE id = ?")
        .bind(errorMsg, ts, taskId)
        .run()
    }

    const { results } = await c.env.DB.prepare(
      'SELECT id, kind, payload_json, created_at FROM agent_task_events WHERE task_id = ? AND id > ? ORDER BY id ASC LIMIT 100',
    )
      .bind(taskId, afterId)
      .all<{ id: number; kind: string; payload_json: string; created_at: number }>()

    const events = (results ?? []).map(r => {
      let payload: Record<string, unknown> = {}
      try {
        payload = JSON.parse(r.payload_json || '{}') as Record<string, unknown>
      } catch {
        payload = {}
      }
      return {
        id: r.id,
        kind: r.kind,
        payload,
        createdAt: r.created_at,
      }
    })

    return c.json({
      id: task.id,
      status,
      bridgeId: task.bridge_id,
      claimedBy: task.claimed_by,
      resumeId: task.resume_id,
      resultMd: task.result_md,
      error: errorMsg,
      createdAt: task.created_at,
      updatedAt: task.updated_at,
      expiresAt: task.expires_at,
      events,
    })
  })

  app.post('/bridge/tasks/:id/cancel', async c => {
    const denied = requireJwtOnly(c)
    if (denied) return denied
    await ensureBridgeTables(c.env.DB)

    const taskId = c.req.param('id')
    const userId = c.get('userId')
    const ts = now()

    const updated = await c.env.DB.prepare(
      "UPDATE agent_tasks SET status = 'cancelled', error = '用户已取消任务', updated_at = ? WHERE id = ? AND user_id = ? AND status IN ('queued','running') RETURNING id",
    )
      .bind(ts, taskId, userId)
      .first<{ id: string }>()

    if (updated) {
      await c.env.DB.prepare(
        'INSERT INTO agent_task_events (task_id, kind, payload_json, created_at) VALUES (?, ?, ?, ?)',
      )
        .bind(taskId, 'error', JSON.stringify({ error: '用户已手动取消本轮任务' }), ts)
        .run()
    }
    return c.json({ ok: true })
  })
}
