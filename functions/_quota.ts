// C 端会员配额矩阵与额度扣减（公测阶段全等级云端简历存储不限量，严格与 Staff RBAC 解耦）
import type { MembershipTier } from '../shared/zalize-auth'

export const BETA_UNLIMITED_CLOUD_STORAGE = true

export const QUOTA_BY_TIER: Record<MembershipTier, { cv: number; watermark: boolean; unlimitedAi: boolean }> = {
  free: { cv: -1, watermark: true, unlimitedAi: false },
  pro: { cv: -1, watermark: false, unlimitedAi: true },
  max: { cv: -1, watermark: false, unlimitedAi: true },
}

export function isPaidTier(tier: MembershipTier): boolean {
  return tier === 'pro' || tier === 'max'
}

export async function enforceResumeQuota(
  db: D1Database,
  userId: string,
  tier: MembershipTier,
): Promise<{ ok: true } | { ok: false; quota: number }> {
  const quota = QUOTA_BY_TIER[tier].cv
  if (quota === -1) return { ok: true }
  const cnt = await db.prepare('SELECT COUNT(*) c FROM resume WHERE user_id = ?').bind(userId).first<{ c?: number }>()
  if (Number(cnt?.c ?? 0) >= quota) return { ok: false, quota }
  return { ok: true }
}

export async function consumeAiCredit(
  db: D1Database,
  userId: string,
  tier: MembershipTier,
): Promise<{ ok: true; remaining: number | null } | { ok: false }> {
  if (QUOTA_BY_TIER[tier].unlimitedAi) return { ok: true, remaining: null }
  const res = await db
    .prepare('UPDATE user_state SET ai_credits = ai_credits - 1, updated_at = ? WHERE user_id = ? AND ai_credits > 0')
    .bind(Date.now(), userId)
    .run()
  if ((res.meta?.changes ?? 0) === 0) return { ok: false }
  const row = await db.prepare('SELECT ai_credits FROM user_state WHERE user_id = ?').bind(userId).first<{ ai_credits?: number }>()
  return { ok: true, remaining: Number(row?.ai_credits ?? 0) }
}

export async function refundAiCredit(
  db: D1Database,
  userId: string,
  tier: MembershipTier,
): Promise<void> {
  if (QUOTA_BY_TIER[tier].unlimitedAi) return
  await db
    .prepare('UPDATE user_state SET ai_credits = ai_credits + 1, updated_at = ? WHERE user_id = ?')
    .bind(Date.now(), userId)
    .run()
    .catch(() => {})
}
