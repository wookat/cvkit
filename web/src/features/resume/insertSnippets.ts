// 三态统一一键插入模块库（CVMD 1.0）：在原始源码 / 标准 MD / 完整画布任意位置安全插入规范简历经历、单行多栏对齐、表格与分割线
import { isAnyContainerOpen, isCvmdClose, isCvmdHeaderOpen } from '../../../../shared/mth/utils/index'
import { inspectFlexContext, inspectTableContext } from './canvasLayoutEdit'

export type SnippetCategory = 'section' | 'layout'

export interface InsertSnippet {
  id: string
  category: SnippetCategory
  label: string
  desc: string
  /** 插入的规范 CVMD 1.0 Markdown 片段 */
  markdown: string
  /** 片段内首个可编辑内容行的相对偏移（0-based） */
  firstEditableOffset: number
}

export const INSERT_SNIPPETS: ReadonlyArray<InsertSnippet> = [
  {
    id: 'internship',
    category: 'section',
    label: '实习 / 工作经历',
    desc: '公司（左）· 职位（中）· 时间（右）+ 成果要点',
    markdown: [
      '{34L 33C 33R} **公司名称** || 岗位名称 || 2024.06 - 2024.09',
      '- **核心职责**：负责核心业务模块的设计与研发，推动关键指标提升 XX%',
      '- **项目成果**：沉淀可复用工程方案，将接口响应耗时降低 XX%',
    ].join('\n'),
    firstEditableOffset: 0,
  },
  {
    id: 'project',
    category: 'section',
    label: '项目经历',
    desc: '项目名（左）· 角色（中）· 时间（右）+ 技术栈',
    markdown: [
      '{34L 33C 33R} **项目名称** || 核心开发者 || 2024.03 - 至今',
      '- **技术栈**：`TypeScript` `React` `Node.js`',
      '- **项目亮点**：描述核心架构挑战、技术选型与量化收益',
    ].join('\n'),
    firstEditableOffset: 0,
  },
  {
    id: 'education',
    category: 'section',
    label: '教育背景',
    desc: '院校（左）· 专业学历（中）· 时间（右）',
    markdown: '{34L 33C 33R} **院校名称** `985` `211` || 计算机科学与技术 · 本科 || 2021.09 - 2025.06',
    firstEditableOffset: 0,
  },
  {
    id: 'skills',
    category: 'section',
    label: '专业技能章节',
    desc: '含 ## 章节标题与结构化技能要点',
    markdown: [
      '## 专业技能',
      '- **核心语言与框架**：熟练掌握主力技术栈，具备大型工程架构与性能调优经验',
      '- **工程化与数据库**：熟悉自动化测试、CI/CD 交付流程与常见中间件调优',
    ].join('\n'),
    firstEditableOffset: 1,
  },
  {
    id: 'awards',
    category: 'section',
    label: '竞赛荣誉章节',
    desc: '含 ## 章节标题与奖项列表',
    markdown: [
      '## 竞赛荣誉',
      '- **国家级奖项**：竞赛名称与获奖等级（2024）',
      '- **奖学金**：校级一等奖学金 / 优秀毕业生',
    ].join('\n'),
    firstEditableOffset: 1,
  },
  {
    id: 'row-2col',
    category: 'layout',
    label: '两栏对齐行（左 · 右）',
    desc: '左对齐主体 + 右对齐时间/地点',
    markdown: '{65L 35R} **左侧标题** || 2024.01 - 2024.12',
    firstEditableOffset: 0,
  },
  {
    id: 'row-3col',
    category: 'layout',
    label: '三栏对齐行（左 · 中 · 右）',
    desc: '公司 · 职位 · 时间，多段垂直严格对齐',
    markdown: '{34L 33C 33R} **公司 / 组织** || 职位 / 角色 || 2024.01 - 2024.12',
    firstEditableOffset: 0,
  },
  {
    id: 'row-4col',
    category: 'layout',
    label: '四栏信息行（四等分）',
    desc: '适合个人信息、核心指标或四列信息对齐',
    markdown: '{25L 25C 25C 25R} 条目一 || 条目二 || 条目三 || 条目四',
    firstEditableOffset: 0,
  },
  {
    id: 'table-3col',
    category: 'layout',
    label: '标准数据表格（3 列）',
    desc: '支持画布内直接加减行列与切换左/中/右对齐',
    markdown: [
      '| 维度 | 核心能力 | 熟练度 |',
      '| :--- | :---: | ---: |',
      '| 前端工程 | React / TypeScript / Vite | 精通 |',
      '| 后端服务 | Node.js / SQL / Serverless | 熟练 |',
    ].join('\n'),
    firstEditableOffset: 2,
  },
  {
    id: 'divider',
    category: 'layout',
    label: '主题分割线',
    desc: '规范 --- 横线，三态统一渲染',
    markdown: '---',
    firstEditableOffset: 0,
  },
]

const INSERT_SNIPPETS_EN: ReadonlyArray<InsertSnippet> = [
  {
    id: 'internship',
    category: 'section',
    label: 'Work / Internship',
    desc: 'Company · Role · Dates + impact bullets',
    markdown: [
      '{34L 33C 33R} **Company Name** || Role Title || Jun 2024 – Present',
      '- **Core Impact**: Designed and delivered core workflow improvements, lifting key metric by **24%**',
      '- **Reliability**: Built automated monitoring & CI pipeline, reducing p95 latency by **38%**',
    ].join('\n'),
    firstEditableOffset: 0,
  },
  {
    id: 'project',
    category: 'section',
    label: 'Project Experience',
    desc: 'Project · Role · Dates + tech stack',
    markdown: [
      '{34L 33C 33R} **Project Name** || Lead Builder || Mar 2024 – Dec 2024',
      '- **Stack**: `TypeScript` `React` `Node.js` `PostgreSQL`',
      '- **Outcome**: Architected end-to-end solution serving **50K+** active users with **99.9%** uptime',
    ].join('\n'),
    firstEditableOffset: 0,
  },
  {
    id: 'education',
    category: 'section',
    label: 'Education',
    desc: 'University · Degree & Major · Dates',
    markdown: '{34L 33C 33R} **University Name** || B.S. in Computer Science || Sep 2021 – Jun 2025',
    firstEditableOffset: 0,
  },
  {
    id: 'skills',
    category: 'section',
    label: 'Skills Section',
    desc: 'Structured ## Skills heading & categories',
    markdown: [
      '## Skills',
      '- **Languages & Frameworks**: TypeScript, Python, React, Node.js, SQL',
      '- **Cloud & Tools**: AWS, Docker, Kubernetes, CI/CD, Git',
    ].join('\n'),
    firstEditableOffset: 1,
  },
  {
    id: 'awards',
    category: 'section',
    label: 'Honors & Awards',
    desc: 'Structured ## Honors & Awards list',
    markdown: [
      '## Honors & Awards',
      '- **National Award**: Competition or Fellowship Name (2024)',
      '- **Dean’s List**: Merit Scholarship / Magna Cum Laude',
    ].join('\n'),
    firstEditableOffset: 1,
  },
  {
    id: 'row-2col',
    category: 'layout',
    label: '2-Column Row (Left · Right)',
    desc: 'Left title + right-aligned date/location',
    markdown: '{65L 35R} **Left Heading** || Jan 2024 – Dec 2024',
    firstEditableOffset: 0,
  },
  {
    id: 'row-3col',
    category: 'layout',
    label: '3-Column Row (L · C · R)',
    desc: 'Company · Role · Dates aligned vertically',
    markdown: '{34L 33C 33R} **Company / Org** || Role / Title || Jan 2024 – Dec 2024',
    firstEditableOffset: 0,
  },
  {
    id: 'row-4col',
    category: 'layout',
    label: '4-Column Info Row',
    desc: 'Four equal columns for metrics or metadata',
    markdown: '{25L 25C 25C 25R} Item 1 || Item 2 || Item 3 || Item 4',
    firstEditableOffset: 0,
  },
  {
    id: 'table-3col',
    category: 'layout',
    label: '3-Column Table',
    desc: 'Editable Markdown table with column alignment',
    markdown: [
      '| Category | Core Skills | Level |',
      '| :--- | :---: | ---: |',
      '| Frontend | React / TypeScript / Vite | Expert |',
      '| Backend | Node.js / SQL / Serverless | Proficient |',
    ].join('\n'),
    firstEditableOffset: 2,
  },
  {
    id: 'divider',
    category: 'layout',
    label: 'Accent Divider',
    desc: 'Clean horizontal --- rule',
    markdown: '---',
    firstEditableOffset: 0,
  },
]

export function getInsertSnippets(locale: string): ReadonlyArray<InsertSnippet> {
  return locale === 'zh' || locale === 'zh-TW' ? INSERT_SNIPPETS : INSERT_SNIPPETS_EN
}

/**
 * 在指定行之后安全插入模块：
 * - 若 afterLineIdx 位于页眉（::: header / ::: headStart）、多栏块或表格内部，自动跳转到块尾后插入；
 * - 若未指定 afterLineIdx，则追加到文末。
 */
export function insertSnippetIntoMd(
  md: string,
  snippet: InsertSnippet,
  afterLineIdx?: number,
): { md: string; focusLineIdx: number } {
  const lines = md ? md.split('\n') : []
  const snippetLines = snippet.markdown.split('\n')

  let insertAfter = lines.length - 1
  if (typeof afterLineIdx === 'number' && afterLineIdx >= 0 && afterLineIdx < lines.length) {
    insertAfter = afterLineIdx
    // 若目标行落在 ::: header ... ::: 或 ::: headStart ... ::: headEnd 页眉区域内，自动跳到页眉块尾之后
    let headStart = -1
    let headKind: 'cvmd' | 'legacy' | null = null
    let depth = 0
    for (let i = 0; i < lines.length; i++) {
      const t = lines[i].trim()
      if (headStart === -1) {
        if (isCvmdHeaderOpen(t)) {
          headStart = i
          headKind = 'cvmd'
          depth = 1
        } else if (/^:::+\s*headStart$/i.test(t)) {
          headStart = i
          headKind = 'legacy'
          depth = 1
        }
      } else if (headKind === 'cvmd') {
        if (isAnyContainerOpen(t)) depth++
        else if (isCvmdClose(t)) {
          depth--
          if (depth === 0) {
            if (insertAfter >= headStart && insertAfter <= i) insertAfter = i
            headStart = -1
            headKind = null
          }
        }
      } else if (headKind === 'legacy') {
        if (/^:::+\s*headEnd$/i.test(t)) {
          if (insertAfter >= headStart && insertAfter <= i) insertAfter = i
          headStart = -1
          headKind = null
        }
      }
    }
    const flexCtx = inspectFlexContext(md, insertAfter)
    if (flexCtx) insertAfter = flexCtx.blockEndLine
    const tblCtx = inspectTableContext(md, insertAfter, 0)
    if (tblCtx) insertAfter = tblCtx.endLine
  }

  const insertPos = insertAfter + 1
  const needLeadingBlank = insertPos > 0 && lines[insertPos - 1].trim() !== ''
  const needTrailingBlank = insertPos < lines.length && lines[insertPos].trim() !== ''

  const toInsert: string[] = [
    ...(needLeadingBlank ? [''] : []),
    ...snippetLines,
    ...(needTrailingBlank ? [''] : []),
  ]

  lines.splice(insertPos, 0, ...toInsert)
  const blockStart = insertPos + (needLeadingBlank ? 1 : 0)
  return {
    md: lines.join('\n'),
    focusLineIdx: blockStart + snippet.firstEditableOffset,
  }
}
