// 账号身份、实时会员权益、每日签到与个人长期 MCP Token 管理（100% Zod + 诚实 404）
import { Hono } from 'hono'
import { McpTokenCreateSchema } from '../../../shared/schemas'
import type { McpTokenMeta } from '../../../shared/types'
import {
  canReadAdmin,
  canWriteAdmin,
  ensureUserState,
  generateMcpToken,
  resolveEffectiveEntitlements,
} from '../../_auth'
import { getPublicLlmInfo } from '../../_llm'
import { QUOTA_BY_TIER, isPaidTier } from '../../_quota'
import { calcStreak, forbidden, notFound, now, uid, type ApiEnv } from '../_ctx'
import { problem } from '../_errors'

export function registerAccountRoutes(app: Hono<ApiEnv>) {
  app.get('/me', async c => {
    const p = c.get('principal')
    const bypass = c.req.query('refresh') === '1'
    const [st, ent, cnt, ck] = await Promise.all([
      ensureUserState(c.env.DB, p),
      resolveEffectiveEntitlements(c.env, p, { bypassCache: bypass }),
      c.env.DB.prepare('SELECT COUNT(*) c FROM resume WHERE user_id=?').bind(p.userId).first<{ c?: number }>(),
      calcStreak(c.env.DB, p.userId),
    ])
    return c.json({
      userId: p.userId,
      email: p.email,
      name: p.name,
      tier: ent.tier,
      isPro: ent.isPro,
      plan: ent.primaryPlan,
      expiresAt: ent.expiresAt,
      isLifetime: ent.isLifetime,
      resumeCount: Number(cnt?.c ?? 0),
      cvQuota: QUOTA_BY_TIER[ent.tier].cv,
      aiCredits: Number(st.ai_credits ?? 0),
      checkedToday: ck.checkedToday,
      streak: ck.streak,
      canReadAdmin: canReadAdmin(p),
      canWriteAdmin: canWriteAdmin(p),
      ai: getPublicLlmInfo(c.env),
    })
  })

  app.post('/checkin', async c => {
    const p = c.get('principal')
    const [st, ent] = await Promise.all([
      ensureUserState(c.env.DB, p),
      resolveEffectiveEntitlements(c.env, p),
    ])
    const day = new Date().toISOString().slice(0, 10)
    const r = await c.env.DB.prepare('INSERT OR IGNORE INTO user_checkins (user_id, day, created_at) VALUES (?,?,?)')
      .bind(p.userId, day, now())
      .run()
    const first = (r.meta?.changes ?? 0) > 0
    let aiCredits = Number(st.ai_credits ?? 0)
    if (first && !isPaidTier(ent.tier)) {
      await c.env.DB.prepare('UPDATE user_state SET ai_credits = ai_credits + 3, updated_at = ? WHERE user_id = ?')
        .bind(now(), p.userId)
        .run()
      aiCredits += 3
    }
    const { streak } = await calcStreak(c.env.DB, p.userId)
    return c.json({ ok: true, first, aiCredits, streak })
  })

  app.get('/mcp-tokens', async c => {
    if (c.get('principal').authKind !== 'jwt') {
      return forbidden(c, '管理个人 API 令牌需通过网页登录 Zalize 账号操作')
    }
    const r = await c.env.DB.prepare(
      'SELECT id, name, token_prefix AS prefix, last_used_at AS lastUsedAt, created_at AS createdAt FROM mcp_tokens WHERE user_id=? ORDER BY created_at DESC LIMIT 20',
    )
      .bind(c.get('userId'))
      .all<McpTokenMeta>()
    return c.json(r.results ?? [])
  })

  app.post('/mcp-tokens', async c => {
    const p = c.get('principal')
    if (p.authKind !== 'jwt') {
      return forbidden(c, '签发个人 API 令牌需通过网页登录 Zalize 账号操作')
    }
    await ensureUserState(c.env.DB, p)
    const body = McpTokenCreateSchema.parse(await c.req.json().catch(() => ({})))
    const cnt = await c.env.DB.prepare('SELECT COUNT(*) c FROM mcp_tokens WHERE user_id=?')
      .bind(p.userId)
      .first<{ c?: number }>()
    if (Number(cnt?.c ?? 0) >= 10) {
      return problem(c, 400, 'quota_exceeded', '最多同时创建 10 个 MCP 令牌，请先吊销不用的令牌')
    }
    const tok = await generateMcpToken()
    const id = uid()
    const ts = now()
    await c.env.DB.prepare(
      'INSERT INTO mcp_tokens (id, user_id, name, token_prefix, token_hash, created_at) VALUES (?,?,?,?,?,?)',
    )
      .bind(id, p.userId, body.name, tok.prefix, tok.hash, ts)
      .run()
    return c.json({ id, name: body.name, token: tok.raw, prefix: tok.prefix, createdAt: ts }, 201)
  })

  app.delete('/mcp-tokens/:id', async c => {
    if (c.get('principal').authKind !== 'jwt') {
      return forbidden(c, '吊销个人 API 令牌需通过网页登录 Zalize 账号操作')
    }
    const res = await c.env.DB.prepare('DELETE FROM mcp_tokens WHERE id=? AND user_id=?')
      .bind(c.req.param('id'), c.get('userId'))
      .run()
    if ((res.meta?.changes ?? 0) === 0) return notFound(c, 'MCP 令牌不存在')
    return c.json({ ok: true })
  })
}
