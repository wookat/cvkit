// 本地零消耗 ATS 纯文本提取器、合规检查引擎与中英双语 JD 关键词匹配雷达
import { ICON_NAME_SET } from '../../../../shared/mth/icons'
import {
  isCvmdClose,
  isCvmdColSep,
  isCvmdColsOpen,
  isCvmdHeaderOpen,
  isCvmdMainOpen,
  parseSingleLineCols,
} from '../../../../shared/mth/utils/index'
import type { PaperSize } from './renderContract'

export type AtsCheckStatus = 'pass' | 'warn' | 'fail'

export interface AtsCheckItem {
  id: string
  status: AtsCheckStatus
  labelZh: string
  labelEn: string
  detailZh: string
  detailEn: string
}

export interface JdKeywordMatch {
  percent: number
  matched: string[]
  missing: string[]
}

export interface AtsReport {
  score: number
  plainText: string
  checks: AtsCheckItem[]
  jdMatch?: JdKeywordMatch
  metricsCount: number
  wordCount: number
}

export interface AtsAnalyzeOptions {
  jd?: string
  pageCount?: number
  targetPages?: number | null
  contentHeightPx?: number
  overflowPx?: number
  paperSize?: PaperSize
  hasPhoto?: boolean
  atsBlind?: boolean
}

const EN_STOP_WORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'but', 'for', 'nor', 'with', 'without', 'from', 'into', 'onto', 'over', 'under',
  'in', 'on', 'at', 'to', 'of', 'by', 'as', 'is', 'are', 'was', 'were', 'be', 'been', 'being', 'will', 'would',
  'should', 'can', 'could', 'may', 'might', 'must', 'have', 'has', 'had', 'do', 'does', 'did', 'this', 'that',
  'these', 'those', 'we', 'you', 'your', 'our', 'they', 'their', 'who', 'what', 'which', 'where', 'when', 'how',
  'looking', 'seeking', 'hiring', 'join', 'team', 'role', 'position', 'job', 'work', 'working', 'experience',
  'experienced', 'years', 'year', 'plus', 'strong', 'solid', 'deep', 'good', 'great', 'excellent', 'ability',
  'skills', 'skill', 'familiar', 'proficient', 'knowledge', 'understanding', 'build', 'building', 'develop',
  'developing', 'design', 'designing', 'maintain', 'maintaining', 'collaborate', 'across', 'multiple', 'high',
  'scale', 'large', 'fast', 'new', 'using', 'based', 'including', 'such', 'well', 'best', 'practices', 'about',
  'requirements', 'responsibilities', 'qualifications', 'preferred', 'bonus', 'senior', 'junior', 'staff', 'lead',
  'principal', 'engineer', 'engineering', 'developer', 'manager', 'product', 'frontend', 'backend', 'fullstack',
  'software', 'systems', 'company', 'startup', 'global', 'remote', 'hybrid', 'onsite', 'full', 'time', 'degree',
  'bachelor', 'master', 'phd', 'computer', 'science', 'related', 'field', 'equivalent',
])

const KNOWN_EN_PHRASES = [
  'Cloudflare Workers',
  'Machine Learning',
  'Deep Learning',
  'System Design',
  'Distributed Systems',
  'Design System',
  'Micro Frontends',
  'Next.js',
  'Node.js',
  'Vue.js',
  'React Native',
  'REST API',
  'CI/CD',
  'Tailwind CSS',
  'GitHub Actions',
  'WebAssembly',
]

const KNOWN_ZH_TERMS = [
  '性能优化',
  '微前端',
  '分布式',
  '高并发',
  '微服务',
  '架构设计',
  '单元测试',
  '工程化',
  '数据分析',
  '数据仓库',
  '机器学习',
  '深度学习',
  '大模型',
  '多模态',
  '云原生',
  '容器化',
  '自动化测试',
  '低代码',
  '设计系统',
  '组件库',
  '状态管理',
  '跨端开发',
  '服务端渲染',
  '边缘计算',
  '数据库优化',
  '安全合规',
  '增长运营',
  '商业化',
  '产品规划',
  '用户研究',
  '供应链',
  '财务分析',
]

const ZH_STOP_RE =
  /^(?:熟悉|熟练|精通|了解|掌握|负责|参与|具备|拥有|良好|优秀|以上|优先|相关|工作|经验|能力|技术|岗位|要求|职责|岗位职责|任职要求|岗位要求|本科|硕士|博士|学历|团队|沟通|协作|推动|项目|开发|设计|研发|使用|熟练使用|熟练掌握|以及|并且|或者|进行|实现|能够|至少|年以上|加分项|服务|系统)$/

const ZH_SPLIT_RE =
  /[^\u4e00-\u9fff]+|(?:岗位职责|任职要求|岗位要求|工作职责|熟练使用|熟练掌握|熟悉使用|具有良好的|良好的|优秀的|相关经验|工作经验|经验优先|本科及以上|硕士及以上|熟悉|精通|了解|掌握|负责|参与|具备|拥有|使用|研发|开发|设计|以及|并且|或者|进行|实现|能够|优先|以上)|[的与和及等或在为对把将被从由以]/g

export function extractAtsPlainText(md: string): string {
  const lines = String(md || '').replace(/\r\n?/g, '\n').split('\n')
  const out: string[] = []
  let inCols = false
  let colCells: string[] = []

  const cleanInline = (s: string): string =>
    s
      .replace(/!\[([^\]]*)\]\([^)]*\)/g, '')
      .replace(/!(?:bg|c)\[([^\]]+)\]\([^)]*\)/g, '$1')
      .replace(/==((?:(?!==)[^\n])+?)==(?:\(#[0-9a-fA-F]{3,8}\))?/g, '$1')
      .replace(/\[([^\[\]\n]+)\]\{#[0-9a-fA-F]{3,6}\}/g, '$1')
      .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
      .replace(/\bicon:[a-z0-9_-]+\b/gi, '')
      .replace(/(^|[^A-Za-z0-9_/:-]):([a-zA-Z0-9_]+):(?![A-Za-z0-9_/:-])/g, (m, lead: string, name: string) =>
        ICON_NAME_SET.has(name.toLowerCase()) ? lead : m,
      )
      .replace(/\\\|\|/g, '||')
      .replace(/<\/?(?:span|div|strong|em|b|i|a|br|p|h[1-6])(?:\s[^>]*)?\/?>/gi, ' ')
      .replace(/^\s*#{1,6}\s+/, '')
      .replace(/^\s*>\s?/, '')
      .replace(/[*`~]/g, '')
      .replace(/(^|\s)_([^_\s][^_]*?)_(?=\s|$|[.,;:!?])/g, '$1$2')
      .replace(/\s+/g, ' ')
      .trim()

  for (const raw of lines) {
    const trimmed = raw.trim()
    if (/^:::\s*start\b/i.test(trimmed) || isCvmdColsOpen(trimmed)) {
      inCols = true
      colCells = []
      continue
    }
    if (/^:::\s*end\b/i.test(trimmed) || isCvmdClose(trimmed)) {
      if (colCells.length) out.push(colCells.join('   '))
      inCols = false
      colCells = []
      continue
    }
    if (
      isCvmdHeaderOpen(trimmed) ||
      isCvmdMainOpen(trimmed) ||
      isCvmdColSep(trimmed) ||
      /^:::\s*(?:headStart|headEnd|mainStart|mainEnd|\d+|left|center|right|$)/i.test(trimmed)
    ) {
      continue
    }
    if (/^[-*_]{3,}$/.test(trimmed)) continue
    if (/^\|[\s:-]+(?:\|[\s:-]+)+\|?$/.test(trimmed)) continue

    // CVMD 1.0 single-line || columns
    const singleCols = parseSingleLineCols(trimmed)
    if (singleCols) {
      const cells = singleCols.cols.map(c => cleanInline(c)).filter(Boolean)
      if (cells.length) out.push(cells.join('   '))
      continue
    }

    // GFM table row
    if (trimmed.startsWith('|') && trimmed.endsWith('|') && trimmed.includes('|')) {
      const cells = trimmed
        .slice(1, -1)
        .split('|')
        .map(c => cleanInline(c))
        .filter(Boolean)
      if (cells.length) out.push(cells.join('   '))
      continue
    }

    const cleaned = cleanInline(trimmed)
    if (!cleaned) {
      if (!inCols && out.length && out[out.length - 1] !== '') out.push('')
      continue
    }

    if (inCols) {
      colCells.push(cleaned)
    } else {
      out.push(cleaned)
    }
  }

  if (inCols && colCells.length) out.push(colCells.join('   '))
  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim()
}

export interface PortalCopyBlock {
  id: string
  kind: 'contact' | 'section'
  label: string
  text: string
}

export function extractPortalCopyBlocks(md: string): PortalCopyBlock[] {
  const plain = extractAtsPlainText(md)
  const blocks: PortalCopyBlock[] = []

  const emailMatch = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.exec(plain)
  if (emailMatch) {
    blocks.push({ id: 'contact-email', kind: 'contact', label: 'Email', text: emailMatch[0] })
  }
  const phoneMatch = /(?:\+?\d[\d\s\-()]{7,}\d)/.exec(plain)
  if (phoneMatch) {
    blocks.push({ id: 'contact-phone', kind: 'contact', label: 'Phone', text: phoneMatch[0].trim() })
  }
  const linkMatch = /(?:https?:\/\/)?(?:github\.com|linkedin\.com|scholar\.google\.com|orcid\.org)\/[^\s),|]+/i.exec(md)
  if (linkMatch) {
    blocks.push({ id: 'contact-link', kind: 'contact', label: 'Link', text: linkMatch[0].replace(/[)\]]+$/, '') })
  }

  // Split by ## / ### sections for 1-click portal pasting (Workday / Greenhouse / 校招网申)
  const lines = String(md || '').replace(/\r\n?/g, '\n').split('\n')
  let curTitle = ''
  let curLines: string[] = []
  let secIdx = 0
  const flush = () => {
    if (!curTitle || !curLines.length) return
    const cleaned = extractAtsPlainText(curLines.join('\n')).trim()
    if (!cleaned) return
    blocks.push({
      id: `sec-${++secIdx}`,
      kind: 'section',
      label: curTitle,
      text: cleaned,
    })
  }

  for (const raw of lines) {
    const m = /^##\s+(.+)$/.exec(raw.trim())
    if (m) {
      flush()
      curTitle = extractAtsPlainText(m[1]).trim()
      curLines = []
    } else if (curTitle) {
      curLines.push(raw)
    }
  }
  flush()
  return blocks
}

function countMetrics(text: string): number {
  const matches = text.match(
    /(?:[+-]?\d+(?:[.,]\d+)?\s*%|[$€£¥]\s*[\d.,\s]+(?:[KMBkmb]|Mio\.?|Mrd\.?|T€|k€|万|亿|億|만|억)?|[+-]?\d+(?:[.,]\d+)?\s*(?:T€|k€|M€|Mio\.?|Mrd\.?|Ko|Mo|Go|x|X|k|K|M|B|TPS|QPS|ms|s|GB|TB|bps|pp)\b|[+-]?\d+(?:[.,]\d+)?\s*(?:倍|万|亿|億|余|人|次|명|건|만|억|件|名|社)|(?:\b\d{1,3}(?:[ ,.]\d{3})+\b(?:\s*(?:users?|clients?|reqs?|events?|orders?|downloads?|stars?|téléchargements?|entreprises?|Bestellungen|Verbindungen|用户|企业|人|次))?))/gi,
  )
  return matches ? matches.length : 0
}

function countWordsAndCjk(text: string): number {
  const cjk = (text.match(/[\u4e00-\u9fff]/g) ?? []).length
  const latinWords = (text.replace(/[\u4e00-\u9fff]/g, ' ').match(/[A-Za-z0-9][A-Za-z0-9._+-]*/g) ?? []).length
  return cjk + latinWords
}

function extractJdKeywords(jd: string): string[] {
  const raw = String(jd || '').trim().slice(0, 6_000)
  if (!raw) return []

  const seen = new Map<string, string>()
  const MAX_COLLECTED = 48
  const add = (kw: string) => {
    if (seen.size >= MAX_COLLECTED) return
    const clean = kw.trim().replace(/^[,.;:()[\]]+|[,.;:()[\]]+$/g, '')
    if (!clean || clean.length < 2) return
    const key = clean.toLowerCase()
    if (!seen.has(key)) seen.set(key, clean)
  }

  // 1. Known high-signal EN phrases
  const lowerRaw = raw.toLowerCase()
  for (const phrase of KNOWN_EN_PHRASES) {
    if (seen.size >= MAX_COLLECTED) break
    if (lowerRaw.includes(phrase.toLowerCase())) add(phrase)
  }

  // 2. Known high-signal ZH tech/domain terms
  for (const term of KNOWN_ZH_TERMS) {
    if (seen.size >= MAX_COLLECTED) break
    if (raw.includes(term)) add(term)
  }

  // 3. English/tech single tokens (split slash-joined skills like React/TypeScript while preserving CI/CD via KNOWN_EN_PHRASES)
  const enTokens = raw.match(/[A-Za-z][A-Za-z0-9.+#-]{1,24}/g) ?? []
  for (const tok of enTokens) {
    if (seen.size >= MAX_COLLECTED) break
    const lower = tok.toLowerCase().replace(/\.$/, '')
    if (lower.length < 2 || EN_STOP_WORDS.has(lower)) continue
    if (/^\d+$/.test(lower)) continue
    const coveredByPhrase = Array.from(seen.keys()).some(
      k => (k.includes(' ') || k.includes('/')) && k.split(/[\s/]+/).includes(lower),
    )
    if (coveredByPhrase) continue
    add(tok.replace(/\.$/, ''))
  }

  // 4. Additional Chinese 2-5 char chunks separated by phrase-level stopwords (never single-char split inside compound words)
  const zhChunks = raw.split(ZH_SPLIT_RE)
  for (const ch of zhChunks) {
    if (seen.size >= MAX_COLLECTED) break
    const t = ch.trim()
    if (t.length >= 2 && t.length <= 5 && !ZH_STOP_RE.test(t)) {
      const covered = Array.from(seen.values()).some(v => v.includes(t) || t.includes(v))
      if (!covered) add(t)
    }
  }

  return Array.from(seen.values()).slice(0, 24)
}

function textContainsKeyword(plainLower: string, keyword: string): boolean {
  const k = keyword.toLowerCase()
  if (/[\u4e00-\u9fff]/.test(k) || k.includes(' ') || /[.#+/]/.test(k)) {
    return plainLower.includes(k)
  }
  const escaped = k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return new RegExp(`(?<![a-z0-9])${escaped}(?![a-z0-9])`, 'i').test(plainLower)
}

export function analyzeResumeAts(md: string, opts: AtsAnalyzeOptions = {}): AtsReport {
  const plainText = extractAtsPlainText(md)
  const plainLower = plainText.toLowerCase()
  const metricsCount = countMetrics(plainText)
  const wordCount = countWordsAndCjk(plainText)

  const checks: AtsCheckItem[] = []

  // 1. Contact info check
  const hasEmail = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(plainText)
  const hasPhone = /(?:\+?\d[\d\s\-()]{7,}\d)/.test(plainText)
  checks.push(
    hasEmail
      ? {
          id: 'contact-info',
          status: 'pass',
          labelZh: '联系方式完整可机读',
          labelEn: 'Contact info machine-readable',
          detailZh: hasPhone ? '已识别邮箱与电话，ATS 可直接建档。' : '已识别联系邮箱，建议补充电话方便 HR 直联。',
          detailEn: hasPhone
            ? 'Email and phone parsed cleanly for ATS indexing.'
            : 'Email parsed cleanly; adding a phone number is recommended.',
        }
      : {
          id: 'contact-info',
          status: 'warn',
          labelZh: '缺少标准电子邮箱',
          labelEn: 'Missing standard email address',
          detailZh: '未检测到有效邮箱地址，可能导致 ATS 自动归档失败。',
          detailEn: 'No valid email detected — ATS parsers rely on email as candidate ID.',
        },
  )

  // 2. Section structure check
  const headingCount = (md.match(/^##\s+\S/gm) ?? []).length
  checks.push(
    headingCount >= 2
      ? {
          id: 'sections',
          status: 'pass',
          labelZh: `标准章节结构清晰 (${headingCount} 个二级标题)`,
          labelEn: `Clear section hierarchy (${headingCount} H2 sections)`,
          detailZh: '二级标题层级规范，利于简历解析器准确分段。',
          detailEn: 'Standard H2 headings help parsers segment experience and skills accurately.',
        }
      : {
          id: 'sections',
          status: headingCount === 1 ? 'warn' : 'fail',
          labelZh: '缺少标准二级章节标题',
          labelEn: 'Missing standard section headings',
          detailZh: '建议使用 ## 工作经历 / ## Experience、## 教育背景、## 专业技能划分章节。',
          detailEn: 'Use ## Experience, ## Education, and ## Skills for clean ATS segmentation.',
        },
  )

  // 3. Quantified metrics check
  checks.push(
    metricsCount >= 3
      ? {
          id: 'quantified-metrics',
          status: 'pass',
          labelZh: `包含 ${metricsCount} 处量化数据成果`,
          labelEn: `${metricsCount} quantified impact metrics found`,
          detailZh: '数据化成果显著提升简历通过率与面试邀约率。',
          detailEn: 'Strong numerical proof boosts recruiter screening conversion.',
        }
      : {
          id: 'quantified-metrics',
          status: metricsCount >= 1 ? 'warn' : 'fail',
          labelZh: metricsCount >= 1 ? `量化数据偏少 (${metricsCount} 处)` : '缺少量化业绩指标',
          labelEn: metricsCount >= 1 ? `Few metrics (${metricsCount} found)` : 'No quantified impact metrics',
          detailZh: '建议补充百分比、延迟/成本降幅、用户规模或吞吐等数字结果（目标 ≥ 3 处）。',
          detailEn: 'Add percentages, revenue/cost impact, latency drops, or scale metrics (aim for 3+).',
        },
  )

  // 4. Length & density check (scales cleanly for multi-page / 2-page academic CVs)
  const effectivePages = Math.max(1, opts.targetPages ?? opts.pageCount ?? 1)
  const maxWords = 1800 * effectivePages
  checks.push(
    wordCount >= 100 && wordCount <= maxWords
      ? {
          id: 'length-density',
          status: 'pass',
          labelZh: `内容篇幅适中 (${wordCount} 词/字)`,
          labelEn: `Balanced length (${wordCount} words/chars)`,
          detailZh:
            effectivePages > 1
              ? `符合 ${effectivePages} 页简历/学术 CV 信息密度区间。`
              : '信息密度处于最佳阅读区间。',
          detailEn:
            effectivePages > 1
              ? `Content length fits the optimal ${effectivePages}-page resume/CV scan density.`
              : 'Content length falls in the optimal 6-second recruiter scan zone.',
        }
      : {
          id: 'length-density',
          status: 'warn',
          labelZh: wordCount < 100 ? `内容偏短 (${wordCount} 词/字)` : `内容偏长 (${wordCount} 词/字)`,
          labelEn: wordCount < 100 ? `Resume too sparse (${wordCount})` : `Resume very dense (${wordCount})`,
          detailZh: wordCount < 100 ? '建议补充核心项目经历与具体技术栈细节。' : '建议精简冗余描述，聚焦近 3–5 年高价值经历。',
          detailEn:
            wordCount < 100
              ? 'Expand bullet points with concrete technical ownership and outcomes.'
              : 'Trim lower-impact details to keep bullets concise and scannable.',
        },
  )

  // 5. US/EU photo compliance check
  if (opts.paperSize === 'letter' && opts.hasPhoto && !opts.atsBlind) {
    checks.push({
      id: 'photo-compliance',
      status: 'warn',
      labelZh: 'US Letter 简历检测到头像照片',
      labelEn: 'Photo detected on US Letter resume',
      detailZh: '投递美/英/加/澳岗位建议开启「欧美 ATS 无照片模式」以符合反歧视合规。',
      detailEn: 'Enable ATS Blind (No-Photo) mode to meet US/UK/CA/AU anti-bias hiring norms.',
    })
  } else {
    checks.push({
      id: 'photo-compliance',
      status: 'pass',
      labelZh: opts.atsBlind ? '已开启欧美 ATS 无照片合规模式' : '视觉元素与当前规格兼容',
      labelEn: opts.atsBlind ? 'ATS Blind (No-Photo) mode active' : 'Visual elements comply with paper standard',
      detailZh: opts.atsBlind ? '导出与预览均已无损隐藏头像。' : '未检测到干扰机读的冗余图形。',
      detailEn: opts.atsBlind ? 'Avatar cleanly hidden from both preview and export.' : 'No photo compliance issues detected.',
    })
  }

  // 6. Page fit check (detects both explicit target-page overflow AND tiny trailing orphan-line overflow on last page)
  const pageH = opts.paperSize === 'letter' ? 1056 : 1123
  const trailingPx =
    opts.pageCount && opts.pageCount > 1 && typeof opts.contentHeightPx === 'number' && opts.contentHeightPx > pageH
      ? opts.contentHeightPx - (opts.pageCount - 1) * pageH
      : 0
  const hasOrphanTail =
    !opts.targetPages &&
    Boolean(opts.pageCount && opts.pageCount > 1) &&
    trailingPx > 0 &&
    trailingPx < Math.round(pageH * 0.18)

  if (opts.targetPages && opts.pageCount && opts.pageCount > opts.targetPages) {
    checks.push({
      id: 'page-fit',
      status: 'fail',
      labelZh: `超出目标页数 (${opts.pageCount}/${opts.targetPages} 页)`,
      labelEn: `Exceeds target length (${opts.pageCount}/${opts.targetPages} pages)`,
      detailZh: '可使用排版属性里的「智能压页」或精简次要条目收拢到目标页数。',
      detailEn: 'Use Auto-fit in Layout or trim low-impact lines to hit your target page count.',
    })
  } else if (hasOrphanTail) {
    const overMm = Math.max(1, Math.round(trailingPx / 3.78))
    checks.push({
      id: 'page-fit',
      status: 'warn',
      labelZh: `尾页少量孤行溢出 (${opts.pageCount} 页 · 尾页仅约 +${overMm}mm)`,
      labelEn: `Trailing orphan overflow (${opts.pageCount} pages · +${overMm}mm tail)`,
      detailZh: `第 ${opts.pageCount} 页仅多出极少内容，建议用「智能压页」或微调字号/行距收拢为 ${opts.pageCount! - 1} 整页，避免打印出现稀疏尾页。`,
      detailEn: `Page ${opts.pageCount} has only a few trailing lines (+${overMm}mm). Tighten spacing or trim 1–2 bullets to fit cleanly on ${opts.pageCount! - 1} page(s).`,
    })
  } else {
    const resolvedPages = opts.pageCount ?? 1
    checks.push({
      id: 'page-fit',
      status: 'pass',
      labelZh: `页数控制达标 (${resolvedPages} 页)`,
      labelEn: `Page fit verified (${resolvedPages} ${resolvedPages === 1 ? 'page' : 'pages'})`,
      detailZh: '无多余尾页溢出，PDF 矢量文字完整可选中。',
      detailEn: 'Clean page break with zero trailing overflow.',
    })
  }

  // Score calculation
  let score = 100
  for (const c of checks) {
    if (c.status === 'fail') score -= 18
    else if (c.status === 'warn') score -= 8
  }
  score = Math.max(0, Math.min(100, score))

  // Optional JD keyword match radar
  let jdMatch: JdKeywordMatch | undefined
  if (opts.jd && opts.jd.trim().length >= 8) {
    const keywords = extractJdKeywords(opts.jd)
    const matched: string[] = []
    const missing: string[] = []
    for (const kw of keywords) {
      if (textContainsKeyword(plainLower, kw)) matched.push(kw)
      else missing.push(kw)
    }
    const total = matched.length + missing.length
    jdMatch = {
      percent: total ? Math.round((matched.length / total) * 100) : 0,
      matched,
      missing,
    }
  }

  return {
    score,
    plainText,
    checks,
    jdMatch,
    metricsCount,
    wordCount,
  }
}
