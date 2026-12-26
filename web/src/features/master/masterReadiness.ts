// 大简历母库就绪度计算纯函数（方案 C 明朗轻盈概览带的数据源：按真实档案、经历、分支与派生简历计算 0–100 完成度）
import type { MasterItem } from '../../../../shared/types'

export interface MasterReadinessInput {
  hasProfileHeader: boolean
  items: ReadonlyArray<Pick<MasterItem, 'id' | 'section'>>
  totalVariants: number
  derivedCount: number
}

export interface MasterReadinessSummary {
  score: number
  level: 'empty' | 'building' | 'ready'
  itemCount: number
  sectionCount: number
  branchCount: number
  derivedCount: number
  hasProfileHeader: boolean
}

export function computeMasterReadiness(input: MasterReadinessInput): MasterReadinessSummary {
  const itemCount = input.items.length
  const sectionCount = new Set(input.items.map(it => it.section)).size
  const branchCount = Math.max(0, input.totalVariants)
  const derivedCount = Math.max(0, input.derivedCount)

  if (!input.hasProfileHeader && itemCount === 0) {
    return {
      score: 0,
      level: 'empty',
      itemCount: 0,
      sectionCount: 0,
      branchCount,
      derivedCount,
      hasProfileHeader: false,
    }
  }

  let score = 0
  // 个人名片头：25 分
  if (input.hasProfileHeader) score += 25
  // 经历条数（最多 3 条计满 35 分）
  score += Math.min(35, Math.round((Math.min(itemCount, 3) / 3) * 35))
  // 模块覆盖度（覆盖 2 个以上分区计满 15 分）
  score += Math.min(15, Math.round((Math.min(sectionCount, 2) / 2) * 15))
  // 表达分支丰富度（达到经历数 + 2 或 >= 4 条分支计满 15 分）
  const branchTarget = Math.max(3, itemCount + 1)
  score += itemCount > 0 ? Math.min(15, Math.round((Math.min(branchCount, branchTarget) / branchTarget) * 15)) : 0
  // 已派生简历闭环：10 分
  if (derivedCount > 0) score += 10

  const clamped = Math.max(0, Math.min(100, score))
  const level: MasterReadinessSummary['level'] = clamped >= 75 ? 'ready' : 'building'

  return {
    score: clamped,
    level,
    itemCount,
    sectionCount,
    branchCount,
    derivedCount,
    hasProfileHeader: input.hasProfileHeader,
  }
}
