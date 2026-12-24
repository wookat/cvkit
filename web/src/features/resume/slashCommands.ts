// 标准 Markdown 模式 `/` 双语拼音与英文快捷斜杠命令库（对标现代文档体验，零记语法）

export interface SlashCommandItem {
  id: string
  label: string
  desc: string
  category: 'layout' | 'section' | 'inline'
  keywords: readonly string[]
  /** 'inline' 直接在光标处插入文本；'block' 替换当前斜杠行并插入结构块 */
  insertKind: 'inline' | 'block'
  markdown: string
}

export const SLASH_COMMANDS: readonly SlashCommandItem[] = [
  {
    id: 'slash-3col',
    label: '三栏标题行（公司｜职位｜时间）',
    desc: '插入左/中/右三栏可视化分栏卡片，支持自由调列宽',
    category: 'layout',
    keywords: ['sanlan', '3col', 'column', 'flex', '三栏', '多栏', '分栏', '经历行'],
    insertKind: 'block',
    markdown: '::: start 46 left\n**公司 / 机构名称**\n::: 30 center\n职位 / 角色\n::: 24 right\n2024.06 - 至今\n::: end',
  },
  {
    id: 'slash-2col',
    label: '两栏标题行（名称｜时间）',
    desc: '插入左/右两栏可视化分栏卡片，适合学校或项目头部',
    category: 'layout',
    keywords: ['lianglan', 'erlan', '2col', 'column', '两栏', '双栏', '多栏'],
    insertKind: 'block',
    markdown: '::: start 68 left\n**组织 / 项目名称**\n::: 32 right\n2024.01 - 2024.09\n::: end',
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
      '## 实习经历\n::: start 46 left\n**公司名称**\n::: 30 center\n职位名称\n::: 24 right\n2024.06 - 2024.09\n::: end\n- 负责核心模块研发与架构优化，关键性能指标提升 **35%**',
  },
  {
    id: 'slash-project',
    label: '项目经历模块',
    desc: '插入带两栏头部与量化成果的项目块',
    category: 'section',
    keywords: ['xiangmu', 'project', '项目'],
    insertKind: 'block',
    markdown:
      '## 项目经历\n::: start 68 left\n**项目名称 · 核心角色**\n::: 32 right\n2024.03 - 2024.08\n::: end\n- 主导核心功能从 0 到 1 设计与落地，服务 **10W+** 用户',
  },
  {
    id: 'slash-edu',
    label: '教育背景模块',
    desc: '插入院校、专业与就读时间结构',
    category: 'section',
    keywords: ['jiaoyu', 'xueli', 'xuexiao', 'education', 'school', '教育', '学历', '学校'],
    insertKind: 'block',
    markdown:
      '## 教育背景\n::: start 46 left\n**某某大学** `985` `211`\n::: 30 center\n计算机科学与技术 · 本科\n::: 24 right\n2021.09 - 2025.06\n::: end',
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
    label: '图标 · 电话 (icon:phone)',
    desc: '在当前位置插入矢量电话图标标记',
    category: 'inline',
    keywords: ['tubiao', 'dianhua', 'icon', 'phone', 'tel', '电话', '图标'],
    insertKind: 'inline',
    markdown: 'icon:phone ',
  },
  {
    id: 'slash-icon-email',
    label: '图标 · 邮箱 (icon:email)',
    desc: '在当前位置插入矢量邮箱图标标记',
    category: 'inline',
    keywords: ['tubiao', 'youxiang', 'icon', 'email', 'mail', '邮箱', '图标'],
    insertKind: 'inline',
    markdown: 'icon:email ',
  },
  {
    id: 'slash-icon-github',
    label: '图标 · GitHub (icon:github)',
    desc: '在当前位置插入 GitHub 矢量图标标记',
    category: 'inline',
    keywords: ['tubiao', 'icon', 'github', 'git', '图标'],
    insertKind: 'inline',
    markdown: 'icon:github ',
  },
]

export function filterSlashCommands(query: string): readonly SlashCommandItem[] {
  const q = query.trim().toLowerCase()
  if (!q) return SLASH_COMMANDS
  return SLASH_COMMANDS.filter(
    item =>
      item.label.toLowerCase().includes(q) ||
      item.desc.toLowerCase().includes(q) ||
      item.id.toLowerCase().includes(q) ||
      item.keywords.some(k => k.toLowerCase().includes(q)),
  )
}
