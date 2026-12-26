// 社区内容统一风控校验（应用于发帖、编辑、面经投稿与评论 4 个写入端点）：放行正常作品集/GitHub/arXiv 外链，拦截旧站外链与作弊代写引流广告
export interface PolicyResult {
  ok: boolean
  reason?: string
}

const LEGACY_HOSTS = ['codecv' + 'cv.com', 'tcb.qc' + 'loud.la']

const SPAM_PATTERNS: ReadonlyArray<{ re: RegExp; reason: string }> = [
  { re: /offer\s*star/i, reason: '禁止发布面试/笔试作弊辅助工具广告' },
  { re: /(?:面试|笔试)\s*(?:作弊|代考|代面|枪手|包过|保过)/i, reason: '禁止发布面试/笔试代考或作弊相关内容' },
  { re: /(?:付费|专业|低价)?代写简历|保过包过|买题库|卖题库/i, reason: '禁止发布代写简历或有偿卖题引流广告' },
  { re: /(?:加微|加v|vx|微信)[:：\s]*[a-z0-9_-]{5,}.{0,24}(?:代写|内推付费|包过|保过|辅导收费)/i, reason: '禁止发布引流加微广告' },
]

export function checkCommunityContentPolicy(text: string): PolicyResult {
  const clean = String(text || '')
  const lower = clean.toLowerCase()

  for (const host of LEGACY_HOSTS) {
    if (lower.includes(host)) {
      return { ok: false, reason: '内容包含无效历史外链，请移除后重试' }
    }
  }

  for (const rule of SPAM_PATTERNS) {
    if (rule.re.test(clean)) {
      return { ok: false, reason: rule.reason }
    }
  }

  return { ok: true }
}
