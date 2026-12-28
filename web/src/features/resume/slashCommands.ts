// 标准 Markdown 模式 `/` 双语拼音与英文快捷斜杠命令库（CVMD 1.0，零记语法）

export interface SlashCommandItem {
  id: string
  label: string
  desc: string
  category: 'ai' | 'layout' | 'section' | 'inline'
  keywords: readonly string[]
  /** 'inline' 直接在光标处插入文本；'block' 替换当前斜杠行并插入结构块；'ai' 清除斜杠行并唤起 AI Agent */
  insertKind: 'inline' | 'block' | 'ai'
  markdown: string
  aiPrompt?: string
  aiAutoSend?: boolean
}

export const SLASH_COMMANDS: readonly SlashCommandItem[] = [
  {
    id: 'slash-ai-ask',
    label: '✨ 唤起 AI Agent 编写或优化此处',
    desc: '打开右侧常驻 AI Agent，直接对整份简历或当前模块下指令',
    category: 'ai',
    keywords: ['ai', 'agent', 'copilot', 'zhushou', 'bangxie', 'runse', '助手', '润色', '帮写', '智能'],
    insertKind: 'ai',
    markdown: '',
    aiPrompt: '',
    aiAutoSend: false,
  },
  {
    id: 'slash-ai-work',
    label: '✨ AI 帮我写一段工作 / 实习经历',
    desc: '按 STAR 量化法则生成规范 CVMD 1.0 多栏经历并写入简历',
    category: 'ai',
    keywords: ['ai', 'aiwork', 'work', 'shixi', 'gongzuo', 'ai实习', 'ai工作', '帮写经历'],
    insertKind: 'ai',
    markdown: '',
    aiPrompt: '请帮我在简历中新增一段高质量的工作/实习经历。先简短问我公司、岗位、时间和做的 1-2 件核心事情，或者基于当前背景给出结构模板。',
    aiAutoSend: true,
  },
  {
    id: 'slash-ai-project',
    label: '✨ AI 帮我写一段项目经历',
    desc: '用架构难点 + 量化指标生成项目模块',
    category: 'ai',
    keywords: ['ai', 'aiproject', 'project', 'xiangmu', 'ai项目', '帮写项目'],
    insertKind: 'ai',
    markdown: '',
    aiPrompt: '请帮我在简历里补充一段亮点突出的项目经历，请先问我项目主题、技术栈与主要成果，收集完后直接写入简历。',
    aiAutoSend: true,
  },
  {
    id: 'slash-ai-summary',
    label: '✨ AI 提炼个人优势与核心总结',
    desc: '根据全文自动生成 2-3 行高密度个人简介并插入顶部',
    category: 'ai',
    keywords: ['ai', 'aisummary', 'summary', 'zongjie', 'liangdian', 'ai总结', '个人简介'],
    insertKind: 'ai',
    markdown: '',
    aiPrompt: '请根据我简历中已有的全部经历与技能，提炼一段 2~3 行精炼有力、突出核心量化成果的「个人总结」模块并直接插入到合适位置。',
    aiAutoSend: true,
  },
  {
    id: 'slash-3col',
    label: '三栏标题行（公司｜职位｜时间）',
    desc: '插入左/中/右三栏可视化分栏卡片，支持自由调列宽',
    category: 'layout',
    keywords: ['sanlan', '3col', 'column', 'flex', '三栏', '多栏', '分栏', '经历行'],
    insertKind: 'block',
    markdown: '{46L 30C 24R} **公司 / 机构名称** || 职位 / 角色 || 2024.06 - 至今',
  },
  {
    id: 'slash-2col',
    label: '两栏标题行（名称｜时间）',
    desc: '插入左/右两栏可视化分栏卡片，适合学校或项目头部',
    category: 'layout',
    keywords: ['lianglan', 'erlan', '2col', 'column', '两栏', '双栏', '多栏'],
    insertKind: 'block',
    markdown: '{68L 32R} **组织 / 项目名称** || 2024.01 - 2024.09',
  },
  {
    id: 'slash-h2',
    label: '二级模块标题（##）',
    desc: '新建一个简历大模块标题',
    category: 'section',
    keywords: ['biaoti', 'mokuai', 'h2', 'heading', 'section', '标题', '模块'],
    insertKind: 'block',
    markdown: '## 新模块标题',
  },
  {
    id: 'slash-work',
    label: '工作 / 实习经历模块',
    desc: '插入带三栏头部与要点列表的完整经历段',
    category: 'section',
    keywords: ['gongzuo', 'shixi', 'work', 'intern', 'experience', '工作', '实习', '经历'],
    insertKind: 'block',
    markdown:
      '## 实习经历\n{46L 30C 24R} **公司名称** || 职位名称 || 2024.06 - 2024.09\n- 负责核心模块研发与架构优化，关键性能指标提升 **35%**',
  },
  {
    id: 'slash-project',
    label: '项目经历模块',
    desc: '插入带两栏头部与量化成果的项目块',
    category: 'section',
    keywords: ['xiangmu', 'project', '项目'],
    insertKind: 'block',
    markdown:
      '## 项目经历\n{68L 32R} **项目名称 · 核心角色** || 2024.03 - 2024.08\n- 主导核心功能从 0 到 1 设计与落地，服务 **10W+** 用户',
  },
  {
    id: 'slash-edu',
    label: '教育背景模块',
    desc: '插入院校、专业与就读时间结构',
    category: 'section',
    keywords: ['jiaoyu', 'xueli', 'xuexiao', 'education', 'school', '教育', '学历', '学校'],
    insertKind: 'block',
    markdown:
      '## 教育背景\n{46L 30C 24R} **某某大学** `985` `211` || 计算机科学与技术 · 本科 || 2021.09 - 2025.06',
  },
  {
    id: 'slash-skills',
    label: '专业技能列表',
    desc: '插入分类加粗的技能清单',
    category: 'section',
    keywords: ['jineng', 'jishu', 'skills', 'tech', '技能', '技术栈'],
    insertKind: 'block',
    markdown: '## 专业技能\n- **核心技术：** TypeScript、React、Node.js、PostgreSQL\n- **工程实践：** 性能优化、自动化测试、CI/CD',
  },
  {
    id: 'slash-table',
    label: '技能 / 课程表格',
    desc: '插入标准三列表格',
    category: 'layout',
    keywords: ['biaoge', 'table', 'grid', '表格'],
    insertKind: 'block',
    markdown: '| 模块 | 掌握内容 | 熟练度 |\n| :--- | :--- | :---: |\n| 核心方向 | 填写具体技术或课程 | 熟练 |',
  },
  {
    id: 'slash-divider',
    label: '主题分割线',
    desc: '插入跟随模板主色的横向分隔线',
    category: 'layout',
    keywords: ['fengexian', 'divider', 'hr', 'line', '分割线', '分隔线'],
    insertKind: 'block',
    markdown: '---',
  },
  {
    id: 'slash-quote',
    label: '亮点引用块',
    desc: '插入带左侧强调色带的摘要引用',
    category: 'layout',
    keywords: ['yinyong', 'quote', 'callout', '引用', '高亮'],
    insertKind: 'block',
    markdown: '> 一句话核心优势总结或研究方向亮点。',
  },
  {
    id: 'slash-icon-phone',
    label: '图标 · 电话 (:phone:)',
    desc: '在当前位置插入矢量电话图标短码',
    category: 'inline',
    keywords: ['tubiao', 'dianhua', 'icon', 'phone', 'tel', '电话', '图标'],
    insertKind: 'inline',
    markdown: ':phone: ',
  },
  {
    id: 'slash-icon-email',
    label: '图标 · 邮箱 (:email:)',
    desc: '在当前位置插入矢量邮箱图标短码',
    category: 'inline',
    keywords: ['tubiao', 'youxiang', 'icon', 'email', 'mail', '邮箱', '图标'],
    insertKind: 'inline',
    markdown: ':email: ',
  },
  {
    id: 'slash-icon-github',
    label: '图标 · GitHub (:github:)',
    desc: '在当前位置插入 GitHub 矢量图标短码',
    category: 'inline',
    keywords: ['tubiao', 'icon', 'github', 'git', '图标'],
    insertKind: 'inline',
    markdown: ':github: ',
  },
]

export const SLASH_COMMANDS_EN: readonly SlashCommandItem[] = [
  {
    id: 'slash-ai-ask',
    label: '✨ Ask AI Agent to write or polish here',
    desc: 'Open the AI Agent dock to edit this section or the full resume',
    category: 'ai',
    keywords: ['ai', 'agent', 'copilot', 'polish', 'rewrite', 'assistant'],
    insertKind: 'ai',
    markdown: '',
    aiPrompt: '',
    aiAutoSend: false,
  },
  {
    id: 'slash-ai-work',
    label: '✨ AI Draft Work / Internship Entry',
    desc: 'Generate quantified XYZ bullets in clean CVMD 1.0 format',
    category: 'ai',
    keywords: ['ai', 'aiwork', 'work', 'intern', 'experience', 'job'],
    insertKind: 'ai',
    markdown: '',
    aiPrompt:
      'Help me add a high-impact Work/Internship entry to my resume. Ask briefly for company, title, dates, and 1–2 key accomplishments, or draft a structured template based on my background.',
    aiAutoSend: true,
  },
  {
    id: 'slash-ai-project',
    label: '✨ AI Draft Project Entry',
    desc: 'Highlight technical challenges, stack, and measurable outcomes',
    category: 'ai',
    keywords: ['ai', 'aiproject', 'project', 'portfolio'],
    insertKind: 'ai',
    markdown: '',
    aiPrompt:
      'Help me add a standout Project section. Ask briefly for project scope, stack, and measurable impact, then insert it directly into the resume.',
    aiAutoSend: true,
  },
  {
    id: 'slash-ai-summary',
    label: '✨ AI Write Professional Summary',
    desc: 'Distill a crisp 2–3 line summary from your existing experience',
    category: 'ai',
    keywords: ['ai', 'aisummary', 'summary', 'profile', 'highlights'],
    insertKind: 'ai',
    markdown: '',
    aiPrompt:
      'Based on all experiences and skills in my resume, write a concise 2–3 line Professional Summary highlighting quantified impact and insert it near the top.',
    aiAutoSend: true,
  },
  {
    id: 'slash-3col',
    label: '3-Column Row (Company | Role | Dates)',
    desc: 'Insert aligned left/center/right header row',
    category: 'layout',
    keywords: ['3col', 'column', 'flex', 'row', 'three'],
    insertKind: 'block',
    markdown: '{46L 30C 24R} **Company / Organization** || Role / Title || Jun 2024 – Present',
  },
  {
    id: 'slash-2col',
    label: '2-Column Row (Title | Dates)',
    desc: 'Insert aligned left/right header row',
    category: 'layout',
    keywords: ['2col', 'column', 'row', 'two'],
    insertKind: 'block',
    markdown: '{68L 32R} **Organization / Project** || Jan 2024 – Sep 2024',
  },
  {
    id: 'slash-h2',
    label: 'Section Heading (##)',
    desc: 'Create a new top-level resume section',
    category: 'section',
    keywords: ['h2', 'heading', 'section', 'title'],
    insertKind: 'block',
    markdown: '## New Section',
  },
  {
    id: 'slash-work',
    label: 'Experience Section',
    desc: 'Insert a 3-column header with quantified bullet',
    category: 'section',
    keywords: ['work', 'intern', 'experience', 'job'],
    insertKind: 'block',
    markdown:
      '## Experience\n{46L 30C 24R} **Company Name** || Role Title || Jun 2024 – Present\n- Led core system architecture improvements, boosting throughput by **35%**',
  },
  {
    id: 'slash-project',
    label: 'Projects Section',
    desc: 'Insert a 2-column project header and outcome bullet',
    category: 'section',
    keywords: ['project', 'portfolio'],
    insertKind: 'block',
    markdown:
      '## Projects\n{68L 32R} **Project Name · Lead Builder** || Mar 2024 – Aug 2024\n- Designed and launched end-to-end feature serving **100K+** active users',
  },
  {
    id: 'slash-edu',
    label: 'Education Section',
    desc: 'Insert university, degree, and graduation dates',
    category: 'section',
    keywords: ['education', 'school', 'university', 'degree'],
    insertKind: 'block',
    markdown:
      '## Education\n{46L 30C 24R} **University Name** || B.S. in Computer Science || Sep 2021 – Jun 2025',
  },
  {
    id: 'slash-skills',
    label: 'Skills List',
    desc: 'Insert categorized technical & domain skills',
    category: 'section',
    keywords: ['skills', 'tech', 'stack'],
    insertKind: 'block',
    markdown:
      '## Skills\n- **Core Stack:** TypeScript, React, Node.js, PostgreSQL\n- **Engineering:** Performance Tuning, Automated Testing, CI/CD',
  },
  {
    id: 'slash-table',
    label: '3-Column Table',
    desc: 'Insert a standard Markdown table',
    category: 'layout',
    keywords: ['table', 'grid'],
    insertKind: 'block',
    markdown: '| Category | Focus | Level |\n| :--- | :--- | :---: |\n| Core Area | Specific tools or skills | Expert |',
  },
  {
    id: 'slash-divider',
    label: 'Divider Line',
    desc: 'Insert a clean horizontal rule',
    category: 'layout',
    keywords: ['divider', 'hr', 'line'],
    insertKind: 'block',
    markdown: '---',
  },
  {
    id: 'slash-quote',
    label: 'Highlight Callout',
    desc: 'Insert an accented summary quote block',
    category: 'layout',
    keywords: ['quote', 'callout', 'highlight'],
    insertKind: 'block',
    markdown: '> Concise one-line value proposition or research focus.',
  },
  {
    id: 'slash-icon-phone',
    label: 'Icon · Phone (:phone:)',
    desc: 'Insert inline vector phone icon shortcode',
    category: 'inline',
    keywords: ['icon', 'phone', 'tel'],
    insertKind: 'inline',
    markdown: ':phone: ',
  },
  {
    id: 'slash-icon-email',
    label: 'Icon · Email (:email:)',
    desc: 'Insert inline vector email icon shortcode',
    category: 'inline',
    keywords: ['icon', 'email', 'mail'],
    insertKind: 'inline',
    markdown: ':email: ',
  },
  {
    id: 'slash-icon-github',
    label: 'Icon · GitHub (:github:)',
    desc: 'Insert inline GitHub icon shortcode',
    category: 'inline',
    keywords: ['icon', 'github', 'git'],
    insertKind: 'inline',
    markdown: ':github: ',
  },
]

export function getSlashCommands(locale: string): readonly SlashCommandItem[] {
  return locale === 'zh' || locale === 'zh-TW' ? SLASH_COMMANDS : SLASH_COMMANDS_EN
}

export function filterSlashCommands(query: string, locale: string = 'zh'): readonly SlashCommandItem[] {
  const list = getSlashCommands(locale)
  const q = query.trim().toLowerCase()
  if (!q) return list
  return list.filter(
    item =>
      item.label.toLowerCase().includes(q) ||
      item.desc.toLowerCase().includes(q) ||
      item.id.toLowerCase().includes(q) ||
      item.keywords.some(k => k.toLowerCase().includes(q)),
  )
}
