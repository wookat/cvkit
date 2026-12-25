// 官方模板累计使用、收藏与近 7 天热度统计（D1 template_stats + template_daily_stats，异常静默降级）
import type { TemplateStatEntry } from '../../shared/types'
import { TPL_SET } from '../_catalog'

function utcDayString(ts = Date.now()): string {
  return new Date(ts).toISOString().slice(0, 10)
}

function cutoffDayString(daysAgo = 6, ts = Date.now()): string {
  return new Date(ts - daysAgo * 86_400_000).toISOString().slice(0, 10)
}

export async function recordOfficialTemplateUse(d1: D1Database, templateId: string): Promise<void> {
  const id = String(templateId || '').replace(/^cv-/, '')
  if (!TPL_SET.has(id)) return
  const ts = Date.now()
  const day = utcDayString(ts)
  try {
    await d1.batch([
      d1
        .prepare(
          `INSERT INTO template_stats (template_id, uses_count, fav_count, updated_at)
           VALUES (?, 1, 0, ?)
           ON CONFLICT(template_id) DO UPDATE SET uses_count = uses_count + 1, updated_at = excluded.updated_at`,
        )
        .bind(id, ts),
      d1
        .prepare(
          `INSERT INTO template_daily_stats (template_id, day, uses)
           VALUES (?, ?, 1)
           ON CONFLICT(template_id, day) DO UPDATE SET uses = uses + 1`,
        )
        .bind(id, day),
    ])
  } catch {
    // 兼容未跑 0028 迁移的测试/开发库，绝不阻塞主流程
  }
}

export async function recordOfficialTemplateFavorite(d1: D1Database, templateId: string, on: boolean): Promise<void> {
  const id = String(templateId || '').replace(/^cv-/, '')
  if (!TPL_SET.has(id)) return
  const ts = Date.now()
  try {
    if (on) {
      await d1
        .prepare(
          `INSERT INTO template_stats (template_id, uses_count, fav_count, updated_at)
           VALUES (?, 0, 1, ?)
           ON CONFLICT(template_id) DO UPDATE SET fav_count = fav_count + 1, updated_at = excluded.updated_at`,
        )
        .bind(id, ts)
        .run()
    } else {
      await d1
        .prepare(
          `UPDATE template_stats SET fav_count = MAX(0, fav_count - 1), updated_at = ? WHERE template_id = ?`,
        )
        .bind(ts, id)
        .run()
    }
  } catch {
    // ignore if table absent
  }
}

export async function readTemplateStatsMap(d1: D1Database): Promise<Record<string, TemplateStatEntry>> {
  try {
    const cutoff = cutoffDayString(6)
    const [totalsRes, recentRes] = await Promise.all([
      d1
        .prepare('SELECT template_id AS id, uses_count AS uses, fav_count AS favs FROM template_stats')
        .all<{ id: string; uses: number; favs: number }>(),
      d1
        .prepare('SELECT template_id AS id, SUM(uses) AS recent FROM template_daily_stats WHERE day >= ? GROUP BY template_id')
        .bind(cutoff)
        .all<{ id: string; recent: number }>(),
    ])
    const recentMap = new Map<string, number>()
    for (const r of recentRes.results ?? []) {
      recentMap.set(r.id, Number(r.recent || 0))
    }
    const out: Record<string, TemplateStatEntry> = {}
    for (const row of totalsRes.results ?? []) {
      if (!TPL_SET.has(row.id)) continue
      const uses = Number(row.uses || 0)
      const favs = Number(row.favs || 0)
      const recent = recentMap.get(row.id) ?? 0
      const hot = Number((recent * 4 + favs * 3 + Math.log1p(uses) * 5).toFixed(2))
      out[row.id] = { uses, favs, hot }
    }
    return out
  } catch {
    return {}
  }
}
