// 模板中心三轴结构化标签分类与同义词归一化（阶段场景 × 岗位方向 × 版面风格）

export type TaxonomyGroupKey = 'stage' | 'role' | 'style'

export interface TaxonomyOption {
  value: string
  label: string
  match: ReadonlySet<string>
}

export interface TaxonomyGroup {
  key: TaxonomyGroupKey
  label: string
  options: ReadonlyArray<TaxonomyOption>
}

export interface TaxonomyFilter {
  stage?: string
  role?: string
  style?: string
}

export interface TemplateMetaFilter {
  tier?: 'all' | 'flagship' | 'classic'
  lang?: 'all' | 'zh' | 'en' | 'bilingual'
}

export function matchTemplateMeta(
  meta: { tier?: 'flagship' | 'classic'; lang?: 'zh' | 'en' | 'bilingual' },
  filter: TemplateMetaFilter,
): boolean {
  if (filter.tier && filter.tier !== 'all') {
    const t = meta.tier ?? 'classic'
    if (t !== filter.tier) return false
  }
  if (filter.lang && filter.lang !== 'all') {
    const l = meta.lang ?? 'zh'
    if (l !== filter.lang) return false
  }
  return true
}

const SYNONYM_MAP: Readonly<Record<string, string>> = {
  应届: '校招/应届',
  应届生: '校招/应届',
  '2026届校招': '校招/应届',
  校招: '校招/应届',
  大学生: '校招/应届',
  简洁: '极简',
  简约: '极简',
  简约风: '极简',
  简洁直观: '极简',
  Ai: 'AI',
  可拖拽证件照: '证件照',
  研究生复试: '考研复试',
  复试: '考研复试',
}

export function normalizeTemplateTag(raw: string): string {
  const trimmed = raw.trim()
  return SYNONYM_MAP[trimmed] ?? trimmed
}

export const TAXONOMY_GROUPS: ReadonlyArray<TaxonomyGroup> = [
  {
    key: 'stage',
    label: '求职阶段',
    options: [
      {
        value: 'campus',
        label: '校招/应届',
        match: new Set(['校招', '应届生', '应届', '2026届校招', '大学生', '校招社招']),
      },
      {
        value: 'social',
        label: '社招',
        match: new Set(['社招', '校招社招', '经验丰富']),
      },
      {
        value: 'intern',
        label: '实习',
        match: new Set(['实习', '大厂实习', '暑期实习', '实习生']),
      },
      {
        value: 'grad',
        label: '考研复试',
        match: new Set(['研究生复试', '复试', '科研', '科研经历', '科研论文', '清华博士']),
      },
      {
        value: 'public',
        label: '公考/体制',
        match: new Set(['事业单位', '公务员']),
      },
    ],
  },
  {
    key: 'role',
    label: '岗位方向',
    options: [
      {
        value: 'frontend',
        label: '前端/移动',
        match: new Set(['前端', 'React', 'Vue', 'TypeScript', '移动开发', '移动端', 'iOS', '安卓', '可视化']),
      },
      {
        value: 'backend',
        label: '后端/研发',
        match: new Set([
          '后端',
          '后端开发',
          '后端研发',
          'Java',
          'Java后端',
          'Go',
          '.NET',
          '研发',
          '研发模板',
          '微服务',
          '高并发',
          '分布式',
          '云原生',
          '云架构师',
          'DevOps工程师',
          '程序员',
          '工程师',
          '嵌入式',
          '游戏开发',
          '游戏客户端开发',
          '数字IC设计工程师',
          '信息安全',
          '网络安全',
          '测试',
          'IT',
          '软件工程',
          '计算机科学与技术',
          '计算机',
        ]),
      },
      {
        value: 'ai-data',
        label: 'AI/算法/数据',
        match: new Set([
          'AI',
          'Ai',
          'LLM',
          '大模型',
          '大模型应用',
          'AI算法',
          'AI开发',
          'AI应用',
          'Agent开发',
          'Agent开发工程师',
          'AI大模型应用',
          'RAG应用开发',
          '多模态',
          '多模态大模型算法工程师',
          '算法',
          '算法工程师',
          '机器学习',
          '机器学习工程师',
          '深度学习',
          '深度学习工程师',
          'NLP',
          '自然语言处理',
          '计算机视觉',
          '人工智能',
          '数分',
          '数据分析',
          '数据挖掘',
          '数据科学家',
          '商业分析',
          '商业分析师',
          '数据工程师',
          '统计分析师',
          'BI分析师',
        ]),
      },
      {
        value: 'pm-ops',
        label: '产品/运营',
        match: new Set([
          '产品',
          '产品经理',
          '互联网产品',
          '产品设计',
          '运营',
          '新媒体',
          '新媒体运营',
          '用户运营',
          '内容运营',
          '活动运营',
          '数据运营',
          '电商运营',
          '活动策划',
          '用户增长',
          '增长',
          '自媒体',
          '项目管理',
          '电子商务',
        ]),
      },
      {
        value: 'design-media',
        label: '设计/传媒',
        match: new Set([
          '设计',
          '品牌设计',
          '视觉设计',
          'UI设计',
          '视觉传达',
          '平面设计师',
          '艺术与设计',
          '美工',
          '广告',
          '广告创意',
          '广告学',
          '品牌公关',
          '品牌策划',
          '市场营销',
          '文案策划',
          '内容营销',
          '文化传媒',
          '新闻传播',
          '传播学',
          '公关传播',
        ]),
      },
      {
        value: 'finance-biz',
        label: '金融/职能',
        match: new Set([
          '金融',
          '金融学',
          '金融分析',
          '财务',
          '财务分析',
          '审计',
          '会计学',
          '风险管理',
          '投研',
          '资管',
          '量化投资',
          '量化交易',
          '银行管培生',
          '保险',
          '经济学',
          '商务',
          '销售',
          '市场',
          'BD',
          '行政',
          'HR招聘',
          '人力资源管理',
          '供应链',
          '国际贸易',
          '外贸',
          '采购',
          '教育学',
          '教师',
          '幼师',
          '医院药师',
          '翻译',
        ]),
      },
      {
        value: 'general',
        label: '通用',
        match: new Set(['通用', '互联网', '商务']),
      },
    ],
  },
  {
    key: 'style',
    label: '版面风格',
    options: [
      {
        value: 'minimal',
        label: '极简清爽',
        match: new Set(['极简', '简约', '简洁', '简约风', '简洁直观', '黑白', '突出内容', '一页', '左对齐']),
      },
      {
        value: 'avatar',
        label: '带证件照',
        match: new Set(['证件照', '可拖拽证件照', '校徽']),
      },
      {
        value: 'english',
        label: '英文/外企',
        match: new Set(['英文', '外企', '翻译口译', '小语种', '日语']),
      },
      {
        value: 'dark-geek',
        label: '极客/暗黑',
        match: new Set(['暗黑', 'Geek', '极客', '开源项目', '渐变配色']),
      },
    ],
  },
]

const OPTION_LOOKUP: ReadonlyMap<string, TaxonomyOption> = new Map(
  TAXONOMY_GROUPS.flatMap(g => g.options.map(o => [`${g.key}:${o.value}`, o] as const)),
)

export function matchTaxonomy(tags: ReadonlyArray<string>, filter: TaxonomyFilter): boolean {
  for (const key of ['stage', 'role', 'style'] as const) {
    const val = filter[key]
    if (!val) continue
    const opt = OPTION_LOOKUP.get(`${key}:${val}`)
    if (!opt) continue
    const hit = tags.some(t => opt.match.has(t.trim()))
    if (!hit) return false
  }
  return true
}

export function cleanCardTags(tags: ReadonlyArray<string>, max = 3): string[] {
  const out: string[] = []
  const seen = new Set<string>()
  for (const raw of tags) {
    const norm = normalizeTemplateTag(raw)
    if (!norm || seen.has(norm)) continue
    seen.add(norm)
    out.push(norm)
    if (out.length >= max) break
  }
  return out
}
