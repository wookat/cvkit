// 简历与大简历母库血缘判定工具（严格区分母库派生与独立模板新建，避免历史自动写入的 master_id 造成误判）
import type { MasterSummary, ResumeSummary } from '../../../../shared/types'

export type ResumeOriginFilter = 'all' | 'derived' | 'standalone'

export function isMasterDerivedResume(r: Pick<ResumeSummary, 'masterId' | 'originKind'>): boolean {
  return Boolean(r.masterId) && r.originKind === 'master_derived'
}

export function filterResumesByOrigin<T extends Pick<ResumeSummary, 'masterId' | 'originKind'>>(
  list: T[],
  filter: ResumeOriginFilter,
): T[] {
  if (filter === 'all') return list
  if (filter === 'derived') return list.filter(isMasterDerivedResume)
  return list.filter(r => !isMasterDerivedResume(r))
}

export function resolveMasterLabel(
  r: Pick<ResumeSummary, 'masterId' | 'originKind'>,
  masters: ReadonlyArray<Pick<MasterSummary, 'id' | 'name'>>,
): string | null {
  if (!isMasterDerivedResume(r) || !r.masterId) return null
  return masters.find(m => m.id === r.masterId)?.name ?? '大简历母库'
}
