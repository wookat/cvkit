// 免登录 5 秒旧简历零消耗确定性结构化引擎（支持中/英文 PDF/DOCX/TXT/MD -> 规范 CVMD 1.0 + 自动推荐旗舰皮肤与纸张）
import { migrateLegacyCodeCvMd } from './cvmdMigrate'

export interface StructuredResumeDraft {
  title: string
  md: string
  detectedLang: 'zh' | 'en'
  suggestedTemplateId: string
  suggestedPaperSize: 'a4' | 'letter'
}

const EN_SECTION_MAP: Readonly<Record<string, string>> = {
  summary: 'Summary',
  profile: 'Profile',
  objective: 'Objective',
  'professional summary': 'Summary',
  'executive summary': 'Summary',
  experience: 'Experience',
  'work experience': 'Experience',
  'professional experience': 'Experience',
  employment: 'Experience',
  'employment history': 'Experience',
  internship: 'Internships',
  internships: 'Internships',
  education: 'Education',
  'academic background': 'Education',
  projects: 'Projects',
  'selected projects': 'Projects',
  'key projects': 'Projects',
  skills: 'Skills',
  'technical skills': 'Skills',
  'core skills': 'Skills',
  'core competencies': 'Skills',
  publications: 'Publications',
  research: 'Research',
  awards: 'Awards',
  honors: 'Honors & Awards',
  'honors & awards': 'Honors & Awards',
  'honors and awards': 'Honors & Awards',
  certifications: 'Certifications',
  certificates: 'Certifications',
  languages: 'Languages',
  leadership: 'Leadership',
  activities: 'Activities',
}

const ZH_SECTION_SET = new Set([
  '个人简介',
  '个人总结',
  '自我评价',
  '教育背景',
  '教育经历',
  '工作经历',
  '工作经验',
  '实习经历',
  '实习经验',
  '项目经历',
  '项目经验',
  '专业技能',
  '技能清单',
  '核心技能',
  '技术栈',
  '论文发表',
  '学术成果',
  '科研经历',
  '荣誉奖项',
  '获奖情况',
  '竞赛荣誉',
  '证书资质',
  '专业证书',
  '执业资格',
  '执业证书',
  '临床经历',
  '临床实践',
  '轮转经历',
  '教学经历',
  '科研项目',
  '发表论文',
  '干部经历',
  '学生干部',
  '开源贡献',
  '校园经历',
  '社会实践',
  '实习实践',
  '政治面貌',
])

const DATE_RANGE_TAIL_RE =
  /^(.*?)(?:\s{2,}|\s*[|｜]\s*|\s+)((?:(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z.]*\s+\d{4}|\d{4}[./年-]\d{1,2}月?|\d{4})\s*[-–—~至到]\s*(?:Present|Current|Now|至今|现在|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z.]*\s+\d{4}|\d{4}[./年-]\d{1,2}月?|\d{4}))\s*$/i

const BULLET_PREFIX_RE = /^(?:[•·▪▸●○◆◇➤➢\-–—*]|\d+[.)、])\s+(.*)$/

function cleanFilenameTitle(filename?: string): string {
  if (!filename) return ''
  return filename
    .replace(/\.[^.]+$/, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 60)
}

function detectLanguage(text: string): 'zh' | 'en' {
  const cjk = (text.match(/[\u4e00-\u9fff]/g) ?? []).length
  const latin = (text.match(/[A-Za-z]/g) ?? []).length
  if (cjk >= 8 || (cjk > 0 && cjk >= latin * 0.25)) return 'zh'
  return 'en'
}

function matchSectionHeading(line: string): string | null {
  const cleaned = line
    .replace(/^#+\s*/, '')
    .replace(/[:：]+$/, '')
    .replace(/^[【[]|[】\]]$/g, '')
    .trim()
  if (!cleaned || cleaned.length > 36) return null
  if (ZH_SECTION_SET.has(cleaned)) return cleaned
  const en = EN_SECTION_MAP[cleaned.toLowerCase()]
  if (en) return en
  return null
}

function isContactLike(line: string): boolean {
  return /@|https?:\/\/|github\.com|linkedin\.com|\+?\d[\d\s\-()]{7,}|[|｜]/.test(line)
}

const MAX_STRUCTURED_MD_CHARS = 100_000

export function structureRawResumeText(rawInput: string, filename?: string): StructuredResumeDraft {
  const normalized = String(rawInput || '')
    .replace(/\r\n?/g, '\n')
    .split('\0')
    .join('')
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .slice(0, MAX_STRUCTURED_MD_CHARS)
  const trimmed = normalized.trim()
  const fallbackTitle = cleanFilenameTitle(filename) || '导入简历'

  if (!trimmed) {
    return {
      title: fallbackTitle,
      md: `# ${fallbackTitle}\n\n## 个人简介\n- 请在此处补充你的核心经历与量化成果\n`,
      detectedLang: detectLanguage(fallbackTitle),
      suggestedTemplateId: detectLanguage(fallbackTitle) === 'en' ? 'fg_02_silicon_mono' : 'fg_26_cn_tech_senior',
      suggestedPaperSize: detectLanguage(fallbackTitle) === 'en' ? 'letter' : 'a4',
    }
  }

  const detectedLang = detectLanguage(trimmed)
  const suggestedTemplateId = detectedLang === 'en' ? 'fg_02_silicon_mono' : 'fg_26_cn_tech_senior'
  const suggestedPaperSize: 'a4' | 'letter' = detectedLang === 'en' ? 'letter' : 'a4'

  // Pass-through already structured CVMD 1.0 or legacy cvkit Markdown (auto-migrated cleanly)
  const hasDirective = /^:::\s*(?:header|main|cols|headStart|start)\b/m.test(trimmed)
  const hasMarkdownHeadings = /^##\s+\S/m.test(trimmed) && (/^#\s+\S/m.test(trimmed) || /^\s*[-*]\s+\S/m.test(trimmed))
  if (hasDirective || hasMarkdownHeadings) {
    const upgraded = migrateLegacyCodeCvMd(normalized)
    const h1 = upgraded.match(/^#\s+(.+)$/m)?.[1]?.replace(/[*_`]/g, '').trim()
    return {
      title: (h1 || fallbackTitle).slice(0, 60),
      md: upgraded,
      detectedLang,
      suggestedTemplateId,
      suggestedPaperSize,
    }
  }

  const rawLines = normalized.split('\n').map(l => l.trim())
  const lines: string[] = []
  let prevBlank = false
  for (const l of rawLines) {
    if (!l) {
      if (!prevBlank && lines.length) lines.push('')
      prevBlank = true
    } else {
      lines.push(l)
      prevBlank = false
    }
  }

  const out: string[] = []
  let title = fallbackTitle
  let seenFirstHeading = false
  let inHeader = true

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    if (!line) {
      if (out.length && out[out.length - 1] !== '') out.push('')
      continue
    }

    const secHeading = matchSectionHeading(line)
    if (secHeading) {
      inHeader = false
      if (out.length && out[out.length - 1] !== '') out.push('')
      out.push(`## ${secHeading}`)
      continue
    }

    if (inHeader) {
      if (!seenFirstHeading && line.length <= 60 && !isContactLike(line)) {
        seenFirstHeading = true
        const cleanName = line.replace(/^#+\s*/, '').trim()
        title = cleanName.slice(0, 60) || fallbackTitle
        out.push(`# ${cleanName}`)
      } else {
        out.push(line)
      }
      continue
    }

    // Bullet item
    const bulletMatch = line.match(BULLET_PREFIX_RE)
    if (bulletMatch) {
      out.push(`- ${bulletMatch[1].trim()}`)
      continue
    }

    // Entry header with date range -> structured 2-column CVMD 1.0 row
    const dateMatch = line.match(DATE_RANGE_TAIL_RE)
    if (dateMatch && dateMatch[1].trim().length >= 2 && dateMatch[1].trim().length <= 120) {
      const left = dateMatch[1].trim().replace(/[|｜\-–—]+$/, '').trim()
      const right = dateMatch[2].trim()
      out.push(`{70L 30R} **${left}** || ${right}`)
      continue
    }

    out.push(line)
  }

  // Ensure a top-level heading exists
  if (!seenFirstHeading && !out.some(l => l.startsWith('# '))) {
    out.unshift(`# ${title}`, '')
  }

  return {
    title,
    md: `${out.join('\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, MAX_STRUCTURED_MD_CHARS)}\n`,
    detectedLang,
    suggestedTemplateId,
    suggestedPaperSize,
  }
}
