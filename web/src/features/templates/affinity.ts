// 本地用户偏好画像（支持「猜你喜欢」排序：结合近期浏览/套用/收藏信号 + 用户已有简历模板特征，零服务端侵入）
import type { CatalogEntry, TemplateLang } from '../../../../shared/templateCatalogMeta'

const AFFINITY_STORAGE_KEY = 'cvkit:tpl_affinity:v1'
const MAX_SIGNALS = 60

export type TemplateSignalAction = 'preview' | 'use' | 'favorite'

export interface TemplateSignalEvent {
  templateId: string
  action: TemplateSignalAction
  ts: number
}

export interface AffinityProfile {
  scenarioGroup: Record<string, number>
  industry: Record<string, number>
  style: Record<string, number>
  lang: Record<string, number>
  totalWeight: number
}

const ACTION_WEIGHT: Readonly<Record<TemplateSignalAction, number>> = {
  preview: 1,
  favorite: 3,
  use: 5,
}

export function readTemplateSignals(): TemplateSignalEvent[] {
  try {
    if (typeof localStorage === 'undefined') return []
    const raw = localStorage.getItem(AFFINITY_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (x): x is TemplateSignalEvent =>
        Boolean(x) &&
        typeof x === 'object' &&
        typeof (x as TemplateSignalEvent).templateId === 'string' &&
        ((x as TemplateSignalEvent).action === 'preview' ||
          (x as TemplateSignalEvent).action === 'use' ||
          (x as TemplateSignalEvent).action === 'favorite') &&
        typeof (x as TemplateSignalEvent).ts === 'number',
    )
  } catch {
    return []
  }
}

export function recordTemplateSignal(templateId: string, action: TemplateSignalAction): void {
  if (!templateId) return
  try {
    if (typeof localStorage === 'undefined') return
    const next: TemplateSignalEvent[] = [
      ...readTemplateSignals().slice(-(MAX_SIGNALS - 1)),
      { templateId, action, ts: Date.now() },
    ]
    localStorage.setItem(AFFINITY_STORAGE_KEY, JSON.stringify(next))
  } catch {
    // ignore storage quota errors
  }
}

export function buildAffinityProfile(
  catalog: Readonly<Record<string, CatalogEntry>>,
  opts?: {
    signals?: ReadonlyArray<TemplateSignalEvent>
    favorites?: ReadonlyArray<string>
    usedTemplateIds?: ReadonlyArray<string>
    nowMs?: number
  },
): AffinityProfile {
  const nowMs = opts?.nowMs ?? Date.now()
  const profile: AffinityProfile = {
    scenarioGroup: {},
    industry: {},
    style: {},
    lang: {},
    totalWeight: 0,
  }

  const add = (tplId: string, weight: number) => {
    const meta = catalog[tplId]
    if (!meta || weight <= 0) return
    if (meta.scenarioGroup) profile.scenarioGroup[meta.scenarioGroup] = (profile.scenarioGroup[meta.scenarioGroup] ?? 0) + weight
    if (meta.industry) profile.industry[meta.industry] = (profile.industry[meta.industry] ?? 0) + weight
    if (meta.style) profile.style[meta.style] = (profile.style[meta.style] ?? 0) + weight
    profile.lang[meta.lang] = (profile.lang[meta.lang] ?? 0) + weight
    profile.totalWeight += weight
  }

  const signals = opts?.signals ?? readTemplateSignals()
  for (const ev of signals) {
    const ageDays = Math.max(0, (nowMs - ev.ts) / 86_400_000)
    // 14 天半衰期，近期偏好权重更高
    const decay = Math.pow(0.5, ageDays / 14)
    add(ev.templateId, (ACTION_WEIGHT[ev.action] ?? 1) * decay)
  }

  for (const favId of opts?.favorites ?? []) {
    add(favId, 2.5)
  }

  for (const usedId of opts?.usedTemplateIds ?? []) {
    add(usedId, 4)
  }

  return profile
}

export function scoreTemplateForYou(
  meta: Pick<CatalogEntry, 'scenarioGroup' | 'industry' | 'style' | 'lang' | 'recommendWeight'>,
  profile: AffinityProfile,
  browserLang?: TemplateLang,
): number {
  const baseWeight = (meta.recommendWeight ?? 80) / 100
  if (profile.totalWeight <= 0) {
    // 冷启动：按浏览器语言温和加权 + 官方推荐分
    const langBoost = browserLang && meta.lang === browserLang ? 0.15 : meta.lang === 'zh' ? 0.08 : 0
    return baseWeight + langBoost
  }
  const norm = profile.totalWeight
  const sgScore = meta.scenarioGroup ? (profile.scenarioGroup[meta.scenarioGroup] ?? 0) / norm : 0
  const indScore = meta.industry ? (profile.industry[meta.industry] ?? 0) / norm : 0
  const langScore = (profile.lang[meta.lang] ?? 0) / norm
  const styleScore = meta.style ? (profile.style[meta.style] ?? 0) / norm : 0
  return sgScore * 0.35 + indScore * 0.25 + langScore * 0.2 + styleScore * 0.15 + baseWeight * 0.12
}
