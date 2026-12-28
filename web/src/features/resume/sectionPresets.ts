// 全行业 13 种标准简历模块预设、按行业语义感知的字段占位文案与单段 AI 润色回包安全清洗
import type { ExperienceEntry, HeaderColLayout, ResumeSectionBlock } from '../../../../shared/resumeBlocks'

export type PresetGroup = 'experience' | 'supplemental'

export interface SectionPreset {
  id: string
  group: PresetGroup
  labelZh: string
  labelEn: string
  descZh: string
  descEn: string
  kind: 'entries' | 'list' | 'text'
  defaultLayout?: HeaderColLayout
}

export const SECTION_PRESETS: ReadonlyArray<SectionPreset> = [
  // 多段经历类（8 项）
  {
    id: 'education',
    group: 'experience',
    labelZh: '教育背景',
    labelEn: 'Education',
    descZh: '支持本科/硕士/交换多段学历',
    descEn: 'Multi-degree school, major & dates',
    kind: 'entries',
    defaultLayout: '3col',
  },
  {
    id: 'work',
    group: 'experience',
    labelZh: '工作经历',
    labelEn: 'Work Experience',
    descZh: '公司 · 职位 · 时间 + 业绩要点',
    descEn: 'Company, title, dates & impact bullets',
    kind: 'entries',
    defaultLayout: '3col',
  },
  {
    id: 'internship',
    group: 'experience',
    labelZh: '实习经历',
    labelEn: 'Internships',
    descZh: '校招/在校生多段实习经历',
    descEn: 'Company, intern role & deliverables',
    kind: 'entries',
    defaultLayout: '3col',
  },
  {
    id: 'project',
    group: 'experience',
    labelZh: '项目经历',
    labelEn: 'Projects',
    descZh: '工程/研发/业务/毕业设计项目',
    descEn: 'Project name, role, dates & outcomes',
    kind: 'entries',
    defaultLayout: '2col',
  },
  {
    id: 'research',
    group: 'experience',
    labelZh: '科研经历',
    labelEn: 'Research Experience',
    descZh: '课题组/实验室/大创研究经历',
    descEn: 'Lab, research topic, methods & results',
    kind: 'entries',
    defaultLayout: '2col',
  },
  {
    id: 'publication',
    group: 'experience',
    labelZh: '论文与专利',
    labelEn: 'Publications & Patents',
    descZh: '学术论文、发明/实用新型专利',
    descEn: 'Papers, journals, authors & patents',
    kind: 'entries',
    defaultLayout: '2col',
  },
  {
    id: 'campus',
    group: 'experience',
    labelZh: '校园与社会实践',
    labelEn: 'Campus & Leadership',
    descZh: '学生会、社团、支教、志愿活动',
    descEn: 'Student orgs, volunteering & events',
    kind: 'entries',
    defaultLayout: '3col',
  },
  {
    id: 'portfolio',
    group: 'experience',
    labelZh: '作品与代表案例',
    labelEn: 'Portfolio & Cases',
    descZh: '设计作品、传播案例、法律/咨询案例',
    descEn: 'Design, marketing, legal or consulting cases',
    kind: 'entries',
    defaultLayout: '2col',
  },
  // 技能与补充类（5 项）
  {
    id: 'skills',
    group: 'supplemental',
    labelZh: '专业技能',
    labelEn: 'Skills',
    descZh: '支持单列或两列并排展示工具与技能',
    descEn: 'Technical, engineering, or domain skills',
    kind: 'list',
  },
  {
    id: 'certificates',
    group: 'supplemental',
    labelZh: '资格证书与语言',
    labelEn: 'Certifications & Languages',
    descZh: '四六级、雅思、CPA、法考、教资、执业证等',
    descEn: 'Licenses, CPA/Bar/Teaching certs & languages',
    kind: 'list',
  },
  {
    id: 'awards',
    group: 'supplemental',
    labelZh: '荣誉与奖学金',
    labelEn: 'Honors & Awards',
    descZh: '国奖、学科竞赛、公司表彰荣誉',
    descEn: 'Scholarships, competitions & honors',
    kind: 'list',
  },
  {
    id: 'summary',
    group: 'supplemental',
    labelZh: '个人总结',
    labelEn: 'Summary',
    descZh: '2–3 句凝练核心优势与求职定位',
    descEn: 'Concise professional overview',
    kind: 'text',
  },
  {
    id: 'custom',
    group: 'supplemental',
    labelZh: '自定义模块',
    labelEn: 'Custom Section',
    descZh: '任意标题，可自由添加多段内容',
    descEn: 'Custom heading with flexible entries',
    kind: 'entries',
    defaultLayout: '2col',
  },
]

export const CONTACT_ICON_OPTIONS: ReadonlyArray<{ value: string; labelZh: string; labelEn: string }> = [
  { value: '', labelZh: '无图标', labelEn: 'No icon' },
  { value: 'phone', labelZh: '电话', labelEn: 'Phone' },
  { value: 'email', labelZh: '邮箱', labelEn: 'Email' },
  { value: 'location', labelZh: '城市', labelEn: 'Location' },
  { value: 'wechat', labelZh: '微信', labelEn: 'WeChat' },
  { value: 'github', labelZh: 'GitHub', labelEn: 'GitHub' },
  { value: 'linkedin', labelZh: 'LinkedIn', labelEn: 'LinkedIn' },
  { value: 'globe', labelZh: '主页/作品', labelEn: 'Website' },
  { value: 'scholar', labelZh: '学术主页', labelEn: 'Scholar' },
  { value: 'user', labelZh: '个人', labelEn: 'Profile' },
]

let presetSeq = 0
const uid = (p: string) => `${p}_${Date.now().toString(36)}_${++presetSeq}`

export function getFieldPlaceholders(
  sectionTitle: string,
  locale: string = 'zh',
): { c0: string; c1: string; c2: string; c3: string } {
  const t = sectionTitle.toLowerCase()
  const isNonZh = locale !== 'zh' && locale !== 'zh-TW'
  if (isNonZh) {
    if (/edu|school|academic|学歴|학력|ausbildung|formation/.test(t)) {
      return { c0: 'University / Institution', c1: 'Degree & Major', c2: 'Sep 2021 – Jun 2025', c3: 'GPA / Location' }
    }
    if (/research|lab|研究|forschung|recherche/.test(t)) {
      return { c0: 'Research Topic / Lab', c1: 'Role (e.g. Research Assistant)', c2: 'Jan 2024 – Present', c3: 'Advisor' }
    }
    if (/pub|paper|patent|論文|논문|publikation/.test(t)) {
      return { c0: 'Paper Title / Patent Name', c1: 'Journal / Conference / No.', c2: '2025', c3: 'Author Role' }
    }
    if (/project|portfolio|case|プロジェクト|프로젝트|projekt|projet/.test(t)) {
      return { c0: 'Project / Case Name', c1: 'Role / Stack', c2: 'Jun 2024 – Dec 2024', c3: 'Scale / Link' }
    }
    return { c0: 'Company / Organization', c1: 'Job Title / Role', c2: 'Jul 2023 – Present', c3: 'City / Dept' }
  }

  if (/教育|学历|院校|毕业/.test(t)) {
    return { c0: '学校名称（如：浙江大学）', c1: '专业与学历（如：机械工程 · 本科）', c2: '在校时间（如：2021.09 – 2025.06）', c3: 'GPA / 学院' }
  }
  if (/科研|课题|实验/.test(t)) {
    return { c0: '课题名称 / 实验室名称', c1: '担任角色（如：科研助理 / 负责人）', c2: '研究时间（如：2024.03 – 至今）', c3: '导师 / 级别' }
  }
  if (/论文|专利|发表|学术/.test(t)) {
    return { c0: '论文标题 / 专利名称', c1: '期刊会议 / 专利号', c2: '发表/授权时间', c3: '作者顺位' }
  }
  if (/项目|工程/.test(t)) {
    return { c0: '项目名称', c1: '担任角色（如：核心负责人）', c2: '项目时间（如：2024.03 – 2024.11）', c3: '规模 / 成果' }
  }
  if (/校园|社团|实践|志愿/.test(t)) {
    return { c0: '组织 / 活动名称', c1: '担任职务', c2: '起止时间', c3: '地点' }
  }
  if (/作品|案例/.test(t)) {
    return { c0: '作品 / 案例名称', c1: '类型 / 角色', c2: '时间', c3: '链接 / 指标' }
  }
  if (/实习|工作|执业|教学|轮转|临床/.test(t)) {
    return { c0: '公司 / 单位名称', c1: '岗位 / 职务名称', c2: '起止时间（如：2024.06 – 2024.09）', c3: '城市 / 部门' }
  }
  return { c0: '主标题（公司 / 学校 / 项目）', c1: '副标题（岗位 / 专业 / 角色）', c2: '起止时间', c3: '补充信息' }
}

export function createEntryForSection(
  sectionTitle: string,
  layout: HeaderColLayout = '3col',
  locale: string = 'zh',
): ExperienceEntry {
  const t = sectionTitle.toLowerCase()
  const isEdu = /教育|学历|edu/.test(t)
  const isResearch = /科研|课题|research/.test(t)
  const isPub = /论文|专利|pub|patent/.test(t)
  const isProj = /项目|工程|作品|案例|project|portfolio/.test(t)

  const defaultCols =
    locale !== 'zh' && locale !== 'zh-TW'
      ? isEdu
        ? ['University Name', 'B.S. in Major', 'Sep 2021 – Jun 2025']
        : isProj
          ? ['Project Name · Role', 'Jun 2024 – Dec 2024']
          : ['Company / Organization', 'Role / Title', 'Jan 2024 – Present']
      : isEdu
        ? ['院校名称', '专业名称 · 本科', '2021.09 – 2025.06']
        : isResearch
          ? ['科研课题 / 实验室名称', '2024.03 – 至今']
          : isPub
            ? ['论文或专利标题（第一作者 / 发明人）', '2025']
            : isProj
              ? ['项目名称 · 核心负责人', '2024.06 – 2024.12']
              : ['公司 / 单位名称', '岗位名称', '2024.06 – 至今']

  const effLayout: HeaderColLayout =
    layout === '1col' || layout === '2col' || layout === '3col' || layout === '4col' ? layout : '3col'
  const colCount = effLayout === '1col' ? 1 : effLayout === '2col' ? 2 : effLayout === '3col' ? 3 : 4
  const cols =
    colCount === 2 && defaultCols.length === 3
      ? [defaultCols[0], defaultCols[2]]
      : Array.from({ length: colCount }, (_, i) => defaultCols[i] ?? '')

  // 使用空要点占位，交由输入框 placeholder 提示，避免引导文案直接印入简历画布
  const defaultBullets = ['']

  return {
    id: uid('ent'),
    rawMd: '',
    dirty: true,
    layout: effLayout,
    cols,
    badges: [],
    summary: '',
    bullets: defaultBullets,
  }
}

export function createSectionFromPreset(
  presetId: string,
  customTitle?: string,
  locale: string = 'zh',
): ResumeSectionBlock {
  const preset = SECTION_PRESETS.find(p => p.id === presetId) ?? SECTION_PRESETS[SECTION_PRESETS.length - 1]
  const title = (customTitle?.trim() || ((locale !== 'zh' && locale !== 'zh-TW') ? preset.labelEn : preset.labelZh)).trim()

  if (preset.kind === 'entries') {
    const layout = preset.defaultLayout ?? '2col'
    return {
      id: uid('sec'),
      rawMd: '',
      dirty: true,
      title,
      kind: 'entries',
      entries: [createEntryForSection(title, layout, locale)],
    }
  }

  if (preset.kind === 'list') {
    const items =
      preset.id === 'certificates'
        ? [
            {
              id: uid('kv'),
              label: (locale !== 'zh' && locale !== 'zh-TW') ? 'Certifications' : '专业证书',
              text: (locale !== 'zh' && locale !== 'zh-TW') ? 'List licenses or certifications' : '英语 CET-6、专业执业资格证等',
            },
            {
              id: uid('kv'),
              label: (locale !== 'zh' && locale !== 'zh-TW') ? 'Languages' : '语言能力',
              text: (locale !== 'zh' && locale !== 'zh-TW') ? 'English (Fluent), Mandarin (Native)' : '普通话二级甲等 / 英语读写流利',
            },
          ]
        : preset.id === 'awards'
          ? [
              {
                id: uid('kv'),
                label: '',
                text: (locale !== 'zh' && locale !== 'zh-TW') ? 'National Scholarship / Competition Award (2024)' : '国家奖学金 / 省级以上学科竞赛奖项（2024）',
              },
            ]
          : [
              {
                id: uid('kv'),
                label: (locale !== 'zh' && locale !== 'zh-TW') ? 'Core Skills' : '专业工具与技能',
                text: (locale !== 'zh' && locale !== 'zh-TW') ? 'List key tools, software, and methodologies' : '填写本专业核心软件、方法论或工具清单',
              },
            ]
    return {
      id: uid('sec'),
      rawMd: '',
      dirty: true,
      title,
      kind: 'list',
      listLayout: 'list',
      items,
    }
  }

  return {
    id: uid('sec'),
    rawMd: '',
    dirty: true,
    title,
    kind: 'text',
    paragraphs: [
      locale !== 'zh' && locale !== 'zh-TW'
        ? 'Results-driven professional with strong domain expertise and cross-functional collaboration skills.'
        : '用 2–3 句话概括你的专业背景、核心优势与目标岗位契合点。',
    ],
  }
}

export function parsePolishBlockReply(raw: string): { bullets: string[]; summary: string } {
  const cleaned = String(raw || '')
    .replace(/\r\n?/g, '\n')
    .replace(/^\s*```[^\n]*$/gm, '')
  const lines = cleaned.split('\n')

  const bullets: string[] = []
  const summaryLines: string[] = []
  let flexDepth = 0

  for (const line of lines) {
    const t = line.trim()
    if (!t) continue
    if (/^:::\s*(?:start|cols|header|main)\b/i.test(t)) {
      flexDepth += 1
      continue
    }
    if (/^:::\s*end\b/i.test(t) || /^:::+$/.test(t)) {
      flexDepth = Math.max(0, flexDepth - 1)
      continue
    }
    if (flexDepth > 0 || /^:::/.test(t) || /^\|\|\|(?:\s|$)/.test(t) || /^#{1,6}\s+/.test(t)) continue

    const bm = t.match(/^(?:[-*+•]|\d+[.)])\s+(.*)$/)
    if (bm && bm[1].trim()) {
      bullets.push(bm[1].trim())
    } else {
      summaryLines.push(t)
    }
  }

  return {
    bullets,
    summary: summaryLines.join(' ').trim(),
  }
}
