// cvkit 275 套 100% 旗舰原创简历总清单（覆盖 22 类专家 Playbook × 44 种视觉与结构版式家族 × 6 大纯语种 × 1/2/3 页完整形态）
import { ARCHETYPE_STYLE_MAP } from './skin-engine.mjs'
import { LOCALIZED_META } from './template-localized-meta.mjs'

const AVATAR = {
  cf: '/images/avatars/campus-f.webp',
  cm: '/images/avatars/campus-m.webp',
  tm: '/images/avatars/tech-m.webp',
  tf: '/images/avatars/tech-f.webp',
  pm: '/images/avatars/corporate-m.webp',
  pf: '/images/avatars/corporate-f.webp',
  em: '/images/avatars/executive-m.webp',
  ef: '/images/avatars/executive-f.webp',
  mf: '/images/avatars/medical-f.webp',
  ed: '/images/avatars/edu-f.webp',
  cr: '/images/avatars/creative-f.webp',
  wk: '/images/avatars/craft-m.webp',
  eum: '/images/avatars/eu-m.webp',
  euf: '/images/avatars/eu-f.webp',
}

const FONT_STACK = {
  zhSans: { font: 'Noto Sans SC', bodyFont: "'Noto Sans SC', 'Inter', sans-serif", headingFont: "'Noto Sans SC', 'Inter', sans-serif" },
  zhSerif: { font: 'Noto Serif SC', bodyFont: "'Noto Serif SC', Georgia, serif", headingFont: "'Noto Serif SC', Georgia, serif" },
  zhMixed: { font: 'Noto Sans SC', bodyFont: "'Noto Sans SC', 'Inter', sans-serif", headingFont: "'Noto Serif SC', Georgia, serif" },
  enSans: { font: 'Inter', bodyFont: "'Inter', -apple-system, sans-serif", headingFont: "'Inter', -apple-system, sans-serif" },
  enSerif: { font: 'Georgia', bodyFont: "Georgia, 'Times New Roman', serif", headingFont: "Georgia, 'Times New Roman', serif" },
  enEditorial: { font: 'Inter', bodyFont: "'Inter', -apple-system, sans-serif", headingFont: "Georgia, 'Times New Roman', serif" },
  jaSans: { font: 'Noto Sans JP', bodyFont: "'Noto Sans JP', 'Noto Sans SC', sans-serif", headingFont: "'Noto Sans JP', 'Noto Sans SC', sans-serif" },
  koSans: { font: 'Noto Sans KR', bodyFont: "'Noto Sans KR', 'Noto Sans SC', sans-serif", headingFont: "'Noto Sans KR', 'Noto Sans SC', sans-serif" },
  euSans: { font: 'Inter', bodyFont: "'Inter', -apple-system, sans-serif", headingFont: "'Inter', -apple-system, sans-serif" },
  euSerif: { font: 'Georgia', bodyFont: "Georgia, 'Times New Roman', serif", headingFont: "Georgia, 'Times New Roman', serif" },
}

const ATS_VISUAL_ARCHETYPES = new Set([
  'sidebar-dark-left',
  'sidebar-tint-left',
  'sidebar-right-rail',
  'banner-split-body',
  'editorial-magazine',
  'halftone-sand-split',
  'qiufeng-banner-split',
  'industrial-nameplate',
  'dark-right-elegant',
  'diagonal-accent-eu',
  'fr-cv-moderne',
  'cn-bento-card',
  'authority-framed',
])

const ATS_COMPATIBLE_ARCHETYPES = new Set([
  'jp-rirekisho-grid',
  'kr-profile-table',
  'cn-official-table',
  'swiss-marginalia',
  'de-lebenslauf-grid',
  'date-left-flow',
  'jp-shokumu',
  'timeline-rail',
])

const ATS_STRICT_ARCHETYPES = new Set([
  'ivy-classic',
  'swiss-minimal',
  'silicon-mono',
  'academic-latex',
  'scholar-clean',
  'corporate-double-rule',
  'readcv-editorial',
  'atelier-rail',
  'blueprint-spec',
  'metro-ribbon',
  'executive-banner',
  'editorial-serif',
  'obsidian-geek',
  'warm-gallery',
  'dense-pro',
  'campus-fresh',
  'creative-accent',
  'civic-formal',
  'split-header-card',
  'medical-clinical',
  'timeline-track',
  'sidebar-accent',
  'craft-practical',
])

const TIER_S_NUMS = new Set([
  1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15,
  25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35,
  40, 45, 67, 94, 117, 118, 130, 136, 137, 141,
  161, 162, 163, 164, 165, 166, 167,
  181, 189, 220, 222, 249, 256, 257, 259, 261,
  266, 267, 268, 269, 270, 271, 272, 273, 274, 275,
])

const MONO_ACCENT_ARCHETYPES = new Set(['silicon-mono', 'blueprint-spec', 'obsidian-geek'])

// Compact helper to declare all 275 flagship templates cleanly with zero field drift
function t(
  id,
  name,
  nameEn,
  archetype,
  accent,
  fontKey,
  lang,
  region,
  scenarioId,
  scenarioGroup,
  industry,
  avatarKey,
  pages,
  paper,
  density,
  weight,
  personaName,
  tags,
  desc,
) {
  const f = FONT_STACK[fontKey]
  if (!f) throw new Error(`Invalid fontKey ${fontKey} on ${id}`)
  const style = ARCHETYPE_STYLE_MAP[archetype]
  if (!style) throw new Error(`Invalid archetype ${archetype} on ${id}`)
  const avatarPath = avatarKey ? AVATAR[avatarKey] : null
  if (avatarKey && !avatarPath) throw new Error(`Invalid avatarKey ${avatarKey} on ${id}`)
  const hasPhoto = Boolean(avatarPath)

  let atsTier
  if (ATS_VISUAL_ARCHETYPES.has(archetype)) {
    atsTier = 'visual'
  } else if (ATS_COMPATIBLE_ARCHETYPES.has(archetype)) {
    atsTier = 'compatible'
  } else if (ATS_STRICT_ARCHETYPES.has(archetype)) {
    atsTier = lang === 'en' && hasPhoto ? 'visual' : 'strict'
  } else {
    throw new Error(`Unclassified atsTier for archetype ${archetype} on ${id}`)
  }
  const ats = atsTier !== 'visual'

  const numMatch = id.match(/^fg_(\d+)_/)
  const tplNum = numMatch ? Number(numMatch[1]) : 0
  const qualityTier = TIER_S_NUMS.has(tplNum) ? 'S' : 'A'

  const loc = LOCALIZED_META[id]
  if (lang !== 'zh' && (!loc || !loc.nameLocal || !Array.isArray(loc.tagsLocal) || !loc.descEn)) {
    throw new Error(`Missing LOCALIZED_META (nameLocal/tagsLocal/descEn) for non-ZH template ${id}`)
  }

  return {
    id,
    name,
    nameEn,
    ...(loc?.nameLocal ? { nameLocal: loc.nameLocal } : {}),
    slug: `cv-${id}`,
    archetype,
    tier: 'flagship',
    lang,
    region,
    scenarioId,
    scenarioGroup,
    industry,
    style,
    hasPhoto,
    avatarPath,
    pages,
    ats,
    atsTier,
    qualityTier,
    defaultPaper: paper,
    primaryColor: '#18181B',
    primaryBgColor: accent,
    mutedColor: '#52525B',
    font: f.font,
    bodyFont: f.bodyFont,
    headingFont: f.headingFont,
    ...(MONO_ACCENT_ARCHETYPES.has(archetype) ? { monoFont: "'JetBrains Mono', 'Fira Code', ui-monospace, SFMono-Regular, monospace" } : {}),
    density,
    lineHeight: density === 'compact' ? 21 : density === 'airy' ? 24 : 22,
    recommendWeight: weight,
    personaName,
    tags,
    ...(loc?.tagsLocal ? { tagsLocal: loc.tagsLocal } : {}),
    desc,
    ...(loc?.descEn ? { descEn: loc.descEn } : {}),
  }
}

export const TEMPLATE_MANIFEST = [
  // =========================================================================
  // WAVE A: Upgraded Core Flagships (fg_01 .. fg_46) — 46 Templates
  // =========================================================================
  t('fg_01_ivy_classic', '常春藤经典投行英文版', 'Ivy League Classic IB', 'ivy-classic', '#18181B', 'enSerif', 'en', 'us', 'global-us-uk', 'overseas', 'finance-biz', null, 1, 'letter', 'compact', 100, 'Ethan Caldwell', ['投行金融', 'US Letter', 'ATS 无照', '常春藤'], '经典华尔街与常春藤单栏英文 ATS 简历，内置 Deal Sheet 与并购建模指标，适用投行、私募与财务分析。'),
  t('fg_02_silicon_mono', '硅谷极简研发工程师', 'Silicon Mono SWE', 'silicon-mono', '#0072E5', 'enSans', 'en', 'us', 'global-us-uk', 'overseas', 'tech-ai', null, 1, 'letter', 'compact', 100, 'Daniel Park', ['硅谷 SWE', 'US Letter', 'ATS 无照', '代码标签'], '硅谷一线科技公司软件工程师英文 ATS 模板，采用 Google XYZ 量化叙事。'),
  t('fg_03_wallstreet_quant', '华尔街量化研究与交易', 'Wall Street Quant Researcher', 'ivy-classic', '#1E3A5F', 'enSerif', 'en', 'us', 'global-us-uk', 'overseas', 'finance-biz', null, 1, 'letter', 'compact', 92, 'Marcus Holloway', ['量化交易', '对冲基金', 'US Letter', 'ATS 无照'], '面向对冲基金与自营交易的英文量化研究简历，突出数学建模与实盘夏普。'),
  t('fg_04_mbb_consulting', 'MBB 战略咨询英文版', 'MBB Strategy Consulting', 'swiss-minimal', '#0F4C81', 'enSans', 'en', 'us', 'global-us-uk', 'overseas', 'finance-biz', null, 1, 'letter', 'compact', 99, 'Claire Bennett', ['战略咨询', 'MBB', 'US Letter', 'ATS 无照'], '麦肯锡/波士顿/贝恩风英文战略咨询简历，聚焦商业诊断、并购尽调与可量化 EBITDA 影响。'),
  t('fg_05_faang_product', '硅谷高级产品经理', 'Silicon Valley Senior PM', 'atelier-rail', '#0072E5', 'enSans', 'en', 'us', 'global-us-uk', 'overseas', 'product-data', null, 1, 'letter', 'compact', 99, 'Hannah Brooks', ['产品经理', '北美外企', 'US Letter', '增长指标'], '北美科技大厂高级产品经理英文版，北极星指标、AI 产品商业化与跨职能 GTM 清晰呈现。'),
  t('fg_06_london_minimal', '伦敦与英国标准双页商务 CV', 'UK 2-Page Corporate CV (A4)', 'swiss-minimal', '#334155', 'enSans', 'en', 'eu', 'global-eu-apac', 'overseas', 'finance-biz', null, 2, 'a4', 'standard', 98, 'Oliver Hastings', ['英国 2 页 CV', 'A4 国际', '纯英式拼写', '无照 ATS'], '地道英式英语 2 页标准 A4 企业 CV，无照合规，含 Personal Profile、商业策略量化实绩与 References。'),
  t('fg_07_nordic_crisp', '北欧清爽产品设计', 'Nordic Crisp Product Design', 'atelier-rail', '#0F766E', 'enSans', 'en', 'eu', 'global-eu-apac', 'overseas', 'design-media', null, 1, 'a4', 'standard', 88, 'Freja Lindqvist', ['北欧外企', '产品设计', 'A4 国际', '作品集'], '北欧极简审美英文产品设计模板，突出设计系统与欧洲多市场落地。'),
  t('fg_08_boardroom_vp', '跨国企业高管 VP 双页版', 'Boardroom Executive VP (2-Page)', 'executive-banner', '#1E293B', 'enSans', 'en', 'us', 'social-executive', 'executive', 'finance-biz', null, 2, 'letter', 'standard', 93, 'Jonathan Mercer', ['高管 VP', '2 页满页', 'P&L 经营', 'US Letter'], '北美跨国企业 VP/SVP 两页满页高管简历，完整呈现 P&L、组织变革与董事会履历。'),
  t('fg_09_staff_architect', '硅谷 Staff 架构师双页版', 'Staff Systems Architect (2-Page)', 'blueprint-spec', '#1D4ED8', 'enSans', 'en', 'us', 'social-senior', 'executive', 'tech-ai', null, 2, 'letter', 'compact', 94, 'Nathaniel Ortiz', ['Staff 架构师', '2 页满页', '分布式系统', 'US Letter'], '硅谷 Staff/Principal 工程师两页英文简历，展现跨团队 RFC、容灾与 FinOps 战绩。'),
  t('fg_10_singapore_global', '新加坡与亚太跨国英文版', 'Singapore & APAC Global', 'metro-ribbon', '#0072E5', 'enSans', 'en', 'global', 'global-eu-apac', 'overseas', 'product-data', null, 1, 'a4', 'standard', 91, 'Rachel Tan', ['新加坡外企', '亚太区', 'A4 国际', '跨区域增长'], '面向新加坡、港澳及亚太总部的纯英文 A4 简历，清晰交代签证资格与多语能力。'),
  t('fg_11_latex_academic', 'LaTeX 经典海外学术 CV', 'LaTeX Academic CV (3-Page)', 'academic-latex', '#18181B', 'enSerif', 'en', 'us', 'academic-cv', 'phd-academic', 'tech-ai', null, 3, 'letter', 'standard', 98, 'Dr. Samuel Thornton', ['学术 CV', '3 页满页', 'LaTeX 衬线', '高校教职'], '经典三页满页海外教职与博后英文学术 CV，含编号论著、基金、授课与审稿服务。'),
  t('fg_12_ai_researcher', '海外 AI 实验室研究员', 'AI / ML Research Scientist', 'silicon-mono', '#4F46E5', 'enSans', 'en', 'us', 'academic-phd-apply', 'phd-academic', 'tech-ai', null, 2, 'letter', 'compact', 95, 'Kevin Chen', ['AI 研究员', '2 页满页', '顶会论文', '申博'], '面向 NeurIPS/ICML 方向实验室与海外 PhD 的两页英文科研简历。'),
  t('fg_13_phd_fellowship', '海外博士与奖学金申请', 'PhD & Fellowship Application', 'academic-latex', '#1E3A5F', 'enSerif', 'en', 'eu', 'academic-phd-apply', 'phd-academic', 'engineering', null, 2, 'a4', 'airy', 90, 'Helena Vance', ['海外申博', '2 页满页', '奖学金', 'A4 学术'], '欧洲与英联邦博士及全奖申请两页英文学术 CV，清晰展示研究兴趣、独立实验、DOI 论著与推荐人。'),
  t('fg_14_clinical_medical', '国际临床与生物医学 CV', 'Clinical & Biomedical CV', 'medical-clinical', '#0F766E', 'enSerif', 'en', 'us', 'academic-cv', 'phd-academic', 'medical-edu-law', null, 3, 'letter', 'airy', 88, 'Dr. Maya Patel', ['生物医学', '3 页满页', '临床研究', '英文 CV'], '三页满页国际临床医学与生命科学科研 CV，覆盖基金、临床试验、DOI 论著与学术推荐人。'),
  t('fg_15_faculty_tenure', '高校长聘教职评定 CV', 'Faculty Tenure-Track Dossier', 'academic-latex', '#7C2D12', 'enSerif', 'en', 'us', 'academic-cv', 'phd-academic', 'medical-edu-law', null, 3, 'letter', 'airy', 89, 'Dr. Eleanor Grant', ['高校教职', '3 页满页', '基金与教学', '人文社科'], '面向海外高校助理/副教授评审的三页英文学术 CV，完整记录专著、DOI 论著、在审稿件、基金与推荐人。'),
  t('fg_16_arch_portfolio', '国际建筑与空间设计', 'Architecture & Spatial Design', 'swiss-minimal', '#27272A', 'enSans', 'en', 'eu', 'creative-portfolio', 'overseas', 'design-media', null, 1, 'a4', 'standard', 87, 'Lucas Meyer', ['建筑设计', '作品集', '欧洲 A4', '极简'], '国际建筑事务所与城市设计英文简历，突出竞赛方案、BIM 落地与作品集链接。'),
  t('fg_17_swiss_grid', '瑞士网格前端研发英文版', 'Swiss Grid Frontend Engineer', 'swiss-minimal', '#18181B', 'enSans', 'en', 'eu', 'global-eu-apac', 'overseas', 'tech-ai', null, 1, 'a4', 'compact', 91, 'Tobias Lindholm', ['前端开发', '瑞士极简', '欧洲外企', 'A4 国际'], '瑞士极简网格英文前端工程师简历，强调 Web 性能、可访问性与设计系统工程。'),
  t('fg_18_atelier_rail', '左轨现代全栈工程师', 'Atelier Rail Full-Stack', 'atelier-rail', '#0072E5', 'enSans', 'en', 'global', 'global-eu-apac', 'overseas', 'tech-ai', null, 1, 'a4', 'standard', 90, 'Sophie Laurent', ['全栈开发', '远程外企', '现代色带', 'A4 国际'], '左侧钴蓝竖轨英文全栈工程师模板，适合海外远程及跨国科技团队。'),
  t('fg_19_editorial_serif', '杂志编辑品牌策略英文版', 'Editorial Brand Strategy', 'editorial-serif', '#7B2CBF', 'enEditorial', 'en', 'eu', 'creative-portfolio', 'overseas', 'design-media', null, 1, 'a4', 'standard', 87, 'Camille Foster', ['品牌策略', '编辑衬线', '海外市场', '创意'], '杂志编辑风英文品牌与内容策略简历，大字号衬线标题配克制留白。'),
  t('fg_20_metro_clean', '现代色带云原生工程师', 'Metro Cloud Infrastructure', 'metro-ribbon', '#0D7A40', 'enSans', 'en', 'us', 'global-us-uk', 'overseas', 'tech-ai', null, 1, 'letter', 'compact', 89, 'Ryan Kowalski', ['云原生 SRE', 'US Letter', 'ATS 无照', '现代色带'], '欧美云基础设施与 SRE 英文简历，突出 Kubernetes 集群稳定性与自动化发布。'),
  t('fg_21_graphite_tech', '极客石墨安全与基础设施', 'Graphite Security Engineer', 'obsidian-geek', '#0284C7', 'enSans', 'en', 'us', 'global-us-uk', 'overseas', 'tech-ai', null, 1, 'letter', 'compact', 91, 'Derek Morales', ['网络安全', '极客石墨', 'US Letter', 'ATS 无照'], '深石墨页眉英文信息安全与底层架构模板，专注零信任、渗透测试与合规治理。'),
  t('fg_22_blueprint_spec', '蓝图规格开源核心维护者', 'Blueprint Open-Source Maintainer', 'blueprint-spec', '#0072E5', 'enSans', 'en', 'us', 'global-us-uk', 'overseas', 'tech-ai', null, 1, 'letter', 'compact', 90, 'Alex Rivera', ['开源极客', '蓝图编号', 'US Letter', '系统研发'], '等宽编号蓝图风英文开发者模板，专为开源维护者与基础软件工程师打造。'),
  t('fg_23_warm_sand', '暖灰画廊增长营销英文版', 'Warm Gallery Growth Marketing', 'warm-gallery', '#B45309', 'enEditorial', 'en', 'eu', 'global-eu-apac', 'overseas', 'design-media', null, 1, 'a4', 'standard', 86, 'Victoria Brooks', ['增长营销', '暖灰画廊', '欧美市场', 'DTC 品牌'], '暖色调编辑画廊风英文增长与品牌营销简历，突出国际社媒投放与 LTV/CAC。'),
  t('fg_24_cobalt_precision', '钴蓝精密数据分析英文版', 'Cobalt Precision Data Science', 'dense-pro', '#0072E5', 'enSans', 'en', 'us', 'global-us-uk', 'overseas', 'product-data', null, 1, 'letter', 'compact', 92, 'Andrew Kim', ['数据科学', 'US Letter', '高密度干货', 'ATS 无照'], '北美科技公司数据科学家英文高密度单页模板，突出因果推断与实验平台。'),

  // 22 Core Chinese Flagships (fg_25 .. fg_46)
  t('fg_25_cn_campus_pro', '清朗校招秋招通用 Pro', 'CN Campus New Grad Pro', 'campus-fresh', '#0072E5', 'zhSans', 'zh', 'cn', 'campus-grad', 'campus-intern', 'tech-ai', 'cf', 1, 'a4', 'standard', 99, '林知夏', ['秋招应届', '互联网研发', '证件照', '清朗学院'], '面向 2026/2027 届高校应届生的旗舰校招模板，教育、大厂实习与硬核项目满页平衡。'),
  t('fg_26_cn_tech_senior', '极净社招资深研发 Pro', 'CN Senior Tech Pro', 'swiss-minimal', '#0F4C81', 'zhSans', 'zh', 'cn', 'social-standard', 'social', 'tech-ai', 'tm', 1, 'a4', 'compact', 100, '陈景行', ['社招研发', '大厂标准', '极简经典', '高密度'], '面向 3–6 年互联网全栈与后端资深工程师的默认旗舰模板，战绩先行、单页饱满。'),
  t('fg_27_cn_architect', '大厂技术架构师双页 Pro', 'CN Principal Architect (2-Page)', 'obsidian-geek', '#1D4ED8', 'zhSans', 'zh', 'cn', 'social-senior', 'executive', 'tech-ai', 'em', 2, 'a4', 'compact', 96, '周砚深', ['架构师', '2 页满页', '高并发容灾', '极客石墨'], '面向 8 年以上资深架构师的两页满页中文旗舰版，深度呈现高可用、降本与专利影响力。'),
  t('fg_28_cn_ai_agent', 'AI 大模型与 Agent 工程师 Pro', 'CN AI & Agent Engineer Pro', 'blueprint-spec', '#4F46E5', 'zhSans', 'zh', 'cn', 'social-standard', 'social', 'tech-ai', 'tm', 1, 'a4', 'compact', 98, '陆明轩', ['大模型 Agent', 'AI 应用', '蓝图极客', '社招'], '面向大模型应用、RAG 与多智能体编排工程师，突出评测集、延迟与幻觉治理指标。'),
  t('fg_29_cn_product_metrics', '高级产品经理指标叙事 Pro', 'CN Senior Product Manager Pro', 'metro-ribbon', '#0072E5', 'zhSans', 'zh', 'cn', 'social-standard', 'social', 'product-data', 'tf', 1, 'a4', 'standard', 97, '沈书瑶', ['产品经理', '指标叙事', '现代色带', '社招'], '以业务增长与产品闭环为核心的社招高级 PM 旗舰模板，结构清晰、转化数据直观。'),
  t('fg_30_cn_data_growth', '商业与数据分析师 Pro', 'CN Data & Business Analyst Pro', 'atelier-rail', '#0F766E', 'zhSans', 'zh', 'cn', 'social-standard', 'social', 'product-data', 'pf', 1, 'a4', 'standard', 95, '许嘉宁', ['数据分析', '商业分析', '左轨现代', 'A/B 实验'], '聚焦业务归因、指标体系与实验决策的数据分析旗舰版，告别只写 SQL/Excel 流水账。'),
  t('fg_31_cn_finance_ib', '投行券商与金融咨询稳重版', 'CN Investment Banking & Finance', 'ivy-classic', '#1E3A5F', 'zhSerif', 'zh', 'cn', 'social-standard', 'social', 'finance-biz', 'pm', 1, 'a4', 'compact', 95, '顾承泽', ['投行券商', '金融咨询', '经典衬线', '交易案例'], '思源宋体常春藤风国内投行/资管/战略咨询模板，清晰罗列 IPO 与并购交易规模。'),
  t('fg_32_cn_design_studio', '视觉与 UI 交互设计师 Pro', 'CN UI/UX Design Studio Pro', 'creative-accent', '#7B2CBF', 'zhSans', 'zh', 'cn', 'creative-portfolio', 'social', 'design-media', 'cr', 1, 'a4', 'standard', 94, '苏晚晴', ['UI/UX 设计', '作品集置顶', '创意撞色', '设计系统'], '面向资深 UI/交互与品牌设计师，作品集入口醒目，兼具设计方法论与点击转化数据。'),
  t('fg_33_cn_ops_marketing', '用户增长与全域运营 Pro', 'CN Growth & Marketing Ops Pro', 'metro-ribbon', '#C93312', 'zhSans', 'zh', 'cn', 'social-standard', 'social', 'product-data', 'pf', 1, 'a4', 'standard', 94, '唐思语', ['用户增长', '全域运营', '现代色带', 'ROI 转化'], '面向互联网增长、活动策划与私域运营岗位，用拉新、留存与 GMV/ROAS 闭环说话。'),
  t('fg_34_cn_public_classic', '央国企与银行管培标准版', 'CN SOE & Bank Management Trainee', 'civic-formal', '#1E293B', 'zhSerif', 'zh', 'cn', 'public-soe-bank', 'public-sector', 'finance-biz', 'cm', 1, 'a4', 'standard', 94, '赵秉文', ['央国企', '银行管培', '政务庄重', '政治面貌'], '端庄双线政务风，突出政治面貌、统招名校、合规风控实习与银行/CPA 证书。'),
  t('fg_35_cn_global_mnc', '在华外企跨国团队中文 Pro', 'CN Multinational Enterprise Pro', 'split-header-card', '#0072E5', 'zhSans', 'zh', 'cn', 'social-standard', 'overseas', 'product-data', 'pf', 1, 'a4', 'standard', 93, '程安琪', ['在华外企', '跨国协同', '商务名片', '纯中文'], '面向国内求职者投递在华跨国企业总部的纯中文旗舰版，突出跨区协作与英语/合规实绩。'),
  t('fg_36_cn_executive_onepage', '企业高管与总监双页精华 Pro', 'CN Executive & VP (2-Page)', 'executive-banner', '#18181B', 'zhSans', 'zh', 'cn', 'social-executive', 'executive', 'finance-biz', 'em', 2, 'a4', 'standard', 95, '梁致远', ['总监 VP', '2 页满页', '经营 P&L', '高管通栏'], '面向业务总监、事业部总经理与 VP 的两页满页高管简历，聚焦营收体量与组织统筹。'),
  t('fg_37_cn_mechanical_eng', '机械与智能制造工程师', 'CN Mechanical & Smart Mfg', 'blueprint-spec', '#0F4C81', 'zhSans', 'zh', 'cn', 'social-standard', 'social', 'engineering', 'tm', 1, 'a4', 'standard', 92, '吴正阳', ['机械工程', '智能制造', '蓝图规格', '传统工科'], '覆盖非标自动化、结构设计与 DFMEA/BOM 降本的传统工科机械旗舰模板。'),
  t('fg_38_cn_electrical_ic', '电气自动化与硬件研发', 'CN Electrical & Hardware R&D', 'silicon-mono', '#1D4ED8', 'zhSans', 'zh', 'cn', 'social-standard', 'social', 'engineering', 'tm', 1, 'a4', 'compact', 92, '郑浩然', ['电气自动化', '硬件研发', '极客等宽', 'EMC 量产'], '面向电力电子、PCB 硬件与 PLC 自动化研发工程师，突出效率、温升与安规一次过测。'),
  t('fg_39_cn_civil_arch', '土木工程与建筑规划总控', 'CN Civil & BIM Architecture', 'split-header-card', '#334155', 'zhSans', 'zh', 'cn', 'social-standard', 'social', 'engineering', 'pm', 1, 'a4', 'standard', 91, '何建明', ['土木建筑', 'BIM 工程', '商务名片', 'EPC 总包'], '面向结构设计、BIM 与房建市政 EPC 工程师，明确标出建筑面积、造价与降本工期。'),
  t('fg_40_cn_grad_reexam', '考研复试导师面试学术版', 'CN Kaoyan Re-exam Academic', 'scholar-clean', '#1E3A5F', 'zhSerif', 'zh', 'cn', 'academic-kaoyan', 'grad-school', 'tech-ai', 'cf', 1, 'a4', 'compact', 96, '苏清源', ['考研复试', '初试分置顶', '学术清雅', '严格一页'], '初试总分与各科明细置顶，紧扣毕业设计、实验代码与读研规划，让导师 30 秒看懂潜力。'),
  t('fg_41_cn_law_legal', '法律合规与执业律师专精', 'CN Legal Counsel & Attorney', 'ivy-classic', '#18181B', 'zhSerif', 'zh', 'cn', 'public-licensed', 'licensed-pro', 'medical-edu-law', 'pm', 1, 'a4', 'standard', 93, '方知衡', ['执业律师', '企业法务', '法考 A 证', '经典衬线'], '法律职业资格 A 证置顶，按诉讼标的额、IPO/并购交易与合规风控拦截量化呈现。'),
  t('fg_42_cn_accounting_cpa', '财务审计与 CPA 专精版', 'CN Accounting & CPA Audit', 'atelier-rail', '#0F4C81', 'zhSans', 'zh', 'cn', 'public-licensed', 'licensed-pro', 'finance-biz', 'pf', 1, 'a4', 'standard', 93, '叶思齐', ['CPA 审计', '财务内控', '左轨现代', '上市公司'], 'CPA 资格与中高级职称置顶，突出 IPO 审计、合并报表提速与财税合规节税成果。'),
  t('fg_43_cn_teacher_edu', '中小学与高校教师应聘版', 'CN K-12 & University Teacher', 'warm-gallery', '#0D7A40', 'zhMixed', 'zh', 'cn', 'public-licensed', 'licensed-pro', 'medical-edu-law', 'ed', 1, 'a4', 'standard', 91, '林婉如', ['教师应聘', '教资普通话', '暖灰画廊', '提分教研'], '教师资格证与普通话等级置顶，用班级提分、优质课一等奖与教研课题证明教学力。'),
  t('fg_44_cn_media_pr', '新媒体内容与品牌公关', 'CN New Media & Brand PR', 'editorial-serif', '#C93312', 'zhMixed', 'zh', 'cn', 'creative-portfolio', 'social', 'design-media', 'cr', 1, 'a4', 'standard', 92, '夏微凉', ['新媒体', '品牌公关', '编辑衬线', '爆款传播'], '聚焦内容矩阵、爆款播放量与危机舆情响应，杂志编辑风突出传媒审美与传播 ROI。'),
  t('fg_45_cn_medical_nurse', '三甲医院临床责任护士专版', 'Clinical Nurse Specialist', 'medical-clinical', '#0F766E', 'zhSans', 'zh', 'cn', 'public-licensed', 'licensed-pro', 'medical-edu-law', 'mf', 1, 'a4', 'standard', 92, '陈晓婷', ['临床护理', '执业护士', '护师职称', '三甲医院'], '面向三甲及综合医院临床护理岗位，执业护士证、护师职称、穿刺成功率与 PDCA 质控实绩一目了然。'),
  t('fg_46_cn_hr_admin', '人力资源 HRBP 与行政职能', 'CN HRBP & Corporate Admin', 'swiss-minimal', '#0072E5', 'zhSans', 'zh', 'cn', 'social-standard', 'social', 'general-ops', 'pf', 1, 'a4', 'standard', 92, '江语嫣', ['HRBP', '招聘组织', '瑞士极简', '效能提升'], '用关键岗到岗周期、Offer 接受率、离职率优化与集采降本替代日常事务流水账。'),

  // =========================================================================
  // WAVE B: Upgraded Domestic Tech, AI, Product, Data & Engineering (fg_47 .. fg_94) — 48 Templates
  // =========================================================================
  t('fg_47_cn_frontend_senior', '资深 Web 前端工程化专家', 'CN Senior Frontend Engineer', 'dense-pro', '#0284C7', 'zhSans', 'zh', 'cn', 'social-standard', 'social', 'tech-ai', 'tm', 1, 'a4', 'compact', 94, '高明远', ['前端开发', 'React/Vue', '高密度干货', '性能优化'], '聚焦前端架构、首屏 LCP 优化、Monorepo 工程化与组件库复用，适合 3–7 年社招。'),
  t('fg_48_cn_frontend_campus', '应届校招 Web 前端开发', 'CN Campus Frontend Developer', 'campus-fresh', '#0072E5', 'zhSans', 'zh', 'cn', 'campus-grad', 'campus-intern', 'tech-ai', 'cm', 1, 'a4', 'standard', 92, '孙浩宇', ['前端校招', '应届生', '清朗学院', 'GitHub'], '校招前端专用模板，教育背景、大厂前端实习与开源组件项目层次分明。'),
  t('fg_49_cn_frontend_geek', '极客前端与可视化工程师', 'CN Geek Frontend & WebGL', 'obsidian-geek', '#06B6D4', 'zhSans', 'zh', 'cn', 'social-standard', 'social', 'tech-ai', null, 1, 'a4', 'compact', 90, '谢凌风', ['极客前端', 'WebGL 可视化', '暗黑页眉', 'Canvas'], '深色极客页眉风格，专为图形可视化、低代码编辑器与开源前端极客打造。'),
  t('fg_50_cn_java_senior', '资深 Java 后端高并发架构', 'CN Senior Java Backend', 'dense-pro', '#1E3A5F', 'zhSans', 'zh', 'cn', 'social-standard', 'social', 'tech-ai', 'tm', 1, 'a4', 'compact', 96, '罗子恒', ['Java 后端', '高并发微服务', '高密度干货', 'JVM 调优'], '大厂 Java 后端社招标杆模板，突出 JVM 调优、分库分表、Redis/MQ 与大促零资损。'),
  t('fg_51_cn_java_campus', '校招应届 Java 后端开发', 'CN Campus Java Developer', 'atelier-rail', '#1D4ED8', 'zhSans', 'zh', 'cn', 'campus-grad', 'campus-intern', 'tech-ai', 'cm', 1, 'a4', 'standard', 94, '徐梓轩', ['Java 校招', '应届生', '左轨现代', 'Spring Cloud'], '面向秋招/春招 Java 研发岗位，四大基础课、大厂实习与高并发秒杀/RPC 项目齐全。'),
  t('fg_52_cn_go_distributed', 'Go 云原生分布式后端研发', 'CN Go Distributed Backend', 'silicon-mono', '#0891B2', 'zhSans', 'zh', 'cn', 'social-standard', 'social', 'tech-ai', null, 1, 'a4', 'compact', 93, '潘景云', ['Go 语言', '分布式存储', '极客等宽', 'K8s 云原生'], '专注 Go 高并发网关、服务网格与云原生中间件研发，代码胶囊标签清晰利落。'),
  t('fg_53_en_ml_infra_swe', '欧美外企机器学习基础设施研发', 'EN ML Infrastructure & Systems SWE', 'swiss-minimal', '#2563EB', 'enSans', 'en', 'us', 'global-us-uk', 'overseas', 'tech-ai', null, 1, 'letter', 'compact', 91, 'Brandon Mitchell', ['ML Infra', 'US Letter', 'ATS 无照', 'PyTorch/CUDA'], 'US Letter ATS-blind English resume for ML systems, distributed training and GPU inference engineers.'),
  t('fg_54_cn_dotnet_enterprise', '.NET / C# 企业级后端研发', 'CN .NET / C# Enterprise Engineer', 'split-header-card', '#4338CA', 'zhSans', 'zh', 'cn', 'social-standard', 'social', 'tech-ai', 'pm', 1, 'a4', 'standard', 84, '彭启明', ['.NET / C#', '企业级架构', '商务名片', 'ERP/工业软件'], '面向企业级 SaaS、工业软件与金融系统的 .NET 8 / C# 后端开发工程师。'),
  t('fg_55_cn_fullstack_saas', '全栈开发工程师（TypeScript/Node）', 'CN Full-Stack SaaS Engineer', 'timeline-track', '#0072E5', 'zhSans', 'zh', 'cn', 'social-standard', 'social', 'tech-ai', 'tm', 1, 'a4', 'standard', 91, '曹宇航', ['全栈研发', 'TypeScript', '时间轴', '独立交付'], '时间轴导轨风，清晰展现从 0 到 1 独立端到端交付 SaaS 产品的能力。'),
  t('fg_56_en_mobile_ios_swe', '国际资深 iOS 移动研发英文版', 'EN Senior iOS Mobile Engineer', 'swiss-minimal', '#18181B', 'enSans', 'en', 'us', 'global-us-uk', 'overseas', 'tech-ai', null, 1, 'letter', 'compact', 88, 'Christopher Hayes', ['iOS Swift', 'US Letter', 'ATS 无照', '移动端性能'], 'US Letter English resume for senior iOS engineers focusing on SwiftUI, cold-start speed and crash-free rates.'),
  t('fg_57_cn_android_mobile', 'Android 与跨端移动研发', 'CN Android & Flutter Engineer', 'metro-ribbon', '#0D7A40', 'zhSans', 'zh', 'cn', 'social-standard', 'social', 'tech-ai', 'tm', 1, 'a4', 'compact', 86, '董泽宇', ['Android', 'Kotlin/Flutter', '现代色带', '卡顿治理'], '突出 ANR/OOM 治理、包体积瘦身与端侧混合栈架构的移动研发社招版。'),
  t('fg_58_cn_game_client', '游戏客户端开发（Unity / UE5）', 'CN Game Client Engineer', 'obsidian-geek', '#7C3AED', 'zhSans', 'zh', 'cn', 'social-standard', 'social', 'tech-ai', null, 1, 'a4', 'compact', 88, '袁昊天', ['游戏开发', 'Unity/UE5', '极客石墨', '渲染优化'], '面向 3A 与手游客户端开发，突出 DrawCall、帧率稳定性、热更新与战斗框架。'),
  t('fg_59_cn_cpp_systems', 'C++ 高性能底层与音视频研发', 'CN C++ Systems & RTC Engineer', 'blueprint-spec', '#1E3A5F', 'zhSans', 'zh', 'cn', 'social-standard', 'social', 'tech-ai', null, 1, 'a4', 'compact', 90, '严博闻', ['C++ 底层', '音视频 RTC', '蓝图规格', '低延迟'], '聚焦现代 C++20、Linux 内核网络、低延迟撮合引擎与音视频编解码调优。'),
  t('fg_60_cn_embedded_rtos', '嵌入式软件与 RTOS 驱动研发', 'CN Embedded RTOS Engineer', 'blueprint-spec', '#0F766E', 'zhSans', 'zh', 'cn', 'social-standard', 'social', 'engineering', 'tm', 1, 'a4', 'compact', 89, '韩东升', ['嵌入式', 'FreeRTOS/Linux', '蓝图规格', '车规量产'], '面向智能座舱、工业控制器与物联网终端，突出中断延迟、功耗裁剪与量产出货量。'),
  t('fg_61_cn_bigdata_flink', '大数据平台与实时数仓研发', 'CN Big Data & Flink Engineer', 'silicon-mono', '#0284C7', 'zhSans', 'zh', 'cn', 'social-standard', 'social', 'tech-ai', 'tm', 1, 'a4', 'compact', 90, '傅明哲', ['大数据开发', 'Flink/Spark', '极客等宽', '湖仓一体'], '围绕 PB 级数据湖、Flink 实时计算与 ClickHouse/Doris 降本增效撰写。'),
  t('fg_62_en_platform_sre', '欧亚外企云平台与 SRE 英文版', 'EN Cloud Platform & SRE Engineer', 'sidebar-accent', '#0F4C81', 'enSans', 'en', 'eu', 'global-eu-apac', 'overseas', 'tech-ai', null, 1, 'a4', 'compact', 89, 'Henrik Lindstrom', ['Platform SRE', 'Kubernetes', 'A4 国际', 'SLA 99.99%'], 'International A4 English resume for DevOps, Kubernetes platform and site reliability engineers.'),
  t('fg_63_cn_qa_automation', '高级测试开发与质量效能专家', 'CN Senior QA Automation SDET', 'atelier-rail', '#0D9488', 'zhSans', 'zh', 'cn', 'social-standard', 'social', 'tech-ai', 'tf', 1, 'a4', 'standard', 88, '胡欣怡', ['测试开发', '自动化压测', '左轨现代', '线上零漏测'], '跳出手工点点点，聚焦精准测试、流量回放、全链路压测与缺陷逃逸率压降。'),
  t('fg_64_cn_security_appsec', '信息安全与攻防渗透专家', 'CN Cybersecurity & AppSec', 'obsidian-geek', '#DC2626', 'zhSans', 'zh', 'cn', 'social-standard', 'social', 'tech-ai', null, 1, 'a4', 'compact', 88, '蔡鸿涛', ['网络安全', '红蓝攻防', '极客石墨', 'SDL 合规'], '面向安全研发、红蓝对抗与数据合规，量化高危漏洞挖掘、等保过审与攻击拦截。'),
  t('fg_65_cn_multimodal_algo', '多模态大模型算法工程师', 'CN Multimodal LLM Algorithm', 'silicon-mono', '#4F46E5', 'zhSans', 'zh', 'cn', 'social-standard', 'social', 'tech-ai', 'tm', 1, 'a4', 'compact', 94, '范思远', ['多模态大模型', 'VLM/Diffusion', '极客等宽', '算力优化'], '面向视觉语言模型与生成式 AI 算法岗，突出预训练/SFT/RLHF 与推理吞吐加速。'),
  t('fg_66_cn_nlp_rag_algo', 'NLP 与搜索推荐算法工程师', 'CN Search, RecSys & NLP Algo', 'dense-pro', '#4338CA', 'zhSans', 'zh', 'cn', 'social-standard', 'social', 'tech-ai', 'tf', 1, 'a4', 'compact', 92, '钟灵韵', ['搜广推算法', 'NLP/RAG', '高密度干货', 'CTR/GMV'], '聚焦召回精排重排、LLM 增强检索与线上 A/B 核心业务转化增量。'),
  t('fg_67_cn_digital_ic', '数字 IC 前端设计与验证专家', 'CN Digital IC RTL & UVM', 'blueprint-spec', '#1D4ED8', 'zhSans', 'zh', 'cn', 'social-standard', 'social', 'engineering', 'tm', 1, 'a4', 'compact', 91, '卢文韬', ['数字 IC', 'Verilog/UVM', '蓝图规格', '芯片流片'], '面向芯片研发企业，清晰标注工艺节点、等效门规模、PPA 权衡、覆盖率签核与流片量产经历。'),
  t('fg_68_cn_analog_fpga', 'FPGA 与模拟硬件芯片研发', 'CN FPGA & Analog IC Engineer', 'swiss-minimal', '#0F4C81', 'zhSans', 'zh', 'cn', 'social-standard', 'social', 'engineering', null, 1, 'a4', 'compact', 86, '任志刚', ['FPGA 研发', '模拟电路', '瑞士极简', '高速接口'], '面向通信基站、工业视觉与车载雷达的 FPGA/模拟硬件工程师简历。'),
  t('fg_69_en_web3_protocol', '全球 Web3 协议与智能合约英文版', 'EN Web3 & Rust Protocol Engineer', 'obsidian-geek', '#10B981', 'enSans', 'en', 'global', 'global-eu-apac', 'overseas', 'tech-ai', null, 1, 'a4', 'compact', 86, 'Julian Vance', ['Web3/Rust', 'Smart Contract', 'Remote Global', '极客石墨'], 'English resume for remote Web3 protocol, ZK cryptography and Solidity security engineers.'),
  t('fg_70_cn_ai_pm', 'AI 产品经理（大模型应用）', 'CN AI Product Manager', 'atelier-rail', '#6366F1', 'zhSans', 'zh', 'cn', 'social-standard', 'social', 'product-data', 'tf', 1, 'a4', 'standard', 96, '姜语晨', ['AI 产品经理', 'Prompt/Eval', '左轨现代', '商业化落地'], '面向大模型 SaaS 与智能体产品岗，涵盖评测基准、留存转化与算力成本控制。'),
  t('fg_71_cn_b2b_saas_pm', 'B 端 SaaS 与中台产品专家', 'CN B2B SaaS Product Manager', 'split-header-card', '#0F4C81', 'zhSans', 'zh', 'cn', 'social-standard', 'social', 'product-data', 'pm', 1, 'a4', 'standard', 92, '薛明远', ['B 端产品', 'SaaS 中台', '商务名片', 'ARR 留存'], '突出复杂行业需求抽象、大客户签约客单价 ACV、实施周期缩短与净留存率 NDR。'),
  t('fg_72_cn_data_bi', 'BI 数据开发与商业智能分析', 'CN BI & Analytics Engineer', 'metro-ribbon', '#0891B2', 'zhSans', 'zh', 'cn', 'social-standard', 'social', 'product-data', 'tf', 1, 'a4', 'standard', 90, '邹安妮', ['BI 看板', '指标体系', '现代色带', '自动化取数'], '主打自动化经营看板、指标口径统一、取数人效释放与经营异动归因分析。'),
  t('fg_73_cn_data_ops', '数据运营与精细化增长专家', 'CN Data Operations Specialist', 'timeline-track', '#0072E5', 'zhSans', 'zh', 'cn', 'social-standard', 'social', 'product-data', 'tf', 1, 'a4', 'standard', 90, '白雪凝', ['数据运营', '漏斗复购', '时间轴', 'RFM 分层'], '以同期群留存、用户分层触达与策略实验提升核心转化与复购率。'),
  t('fg_74_en_tpm_program', '跨国科技技术项目经理 TPM', 'EN Technical Program Manager (TPM)', 'split-header-card', '#1E3A5F', 'enSans', 'en', 'us', 'global-us-uk', 'overseas', 'product-data', null, 1, 'letter', 'standard', 89, 'Melissa Carter', ['TPM 项目经理', 'US Letter', 'ATS 无照', '跨团队交付'], 'US Letter English resume for Technical Program Managers leading multi-org infrastructure launches.'),
  t('fg_75_cn_ev_automotive', '新能源汽车三电与车辆工程', 'CN EV Powertrain & Auto Engineer', 'blueprint-spec', '#0F4C81', 'zhSans', 'zh', 'cn', 'social-standard', 'social', 'engineering', 'tm', 1, 'a4', 'compact', 90, '石磊', ['车辆工程', '新能源三电', '蓝图规格', 'ISO 26262'], '面向车企与 Tier1，突出 BMS/VCU 标定、续航优化、NVH 降噪与量产车型交付。'),
  t('fg_76_cn_robotics_control', '机器人运动控制与 SLAM 算法', 'CN Robotics Control & SLAM', 'silicon-mono', '#0284C7', 'zhSans', 'zh', 'cn', 'social-standard', 'social', 'engineering', 'tm', 1, 'a4', 'compact', 90, '乔宇辰', ['机器人控制', 'ROS2/SLAM', '极客等宽', '具身智能'], '面向具身智能、AMR 与工业机械臂研发，突出轨迹精度、实时控制频率与实机部署。'),
  t('fg_77_cn_chemical_materials', '化工新材料与锂电研发工程师', 'CN Chemical & Battery Materials', 'medical-clinical', '#0F766E', 'zhSans', 'zh', 'cn', 'social-standard', 'social', 'engineering', 'tm', 1, 'a4', 'standard', 87, '陶俊熙', ['化工材料', '新能源锂电', '洁净边框', '中试放大'], '聚焦正负极/高分子配方优化、循环寿命提升、中试放大量产与核心发明专利。'),
  t('fg_78_cn_energy_power', '电力系统与风光储新能源工程', 'CN Power Grid & Renewables', 'civic-formal', '#1E3A5F', 'zhSans', 'zh', 'cn', 'social-standard', 'social', 'engineering', 'pm', 1, 'a4', 'standard', 88, '廖振华', ['电力能源', '风光储并网', '政务庄重', '继电保护'], '覆盖变配电一次二次设计、光伏储能场站并网验收与零非停安全运行纪录。'),
  t('fg_79_cn_industrial_lean', '工业工程 IE 与精益生产专家', 'CN Industrial Lean Six Sigma', 'craft-practical', '#0F4C81', 'zhSans', 'zh', 'cn', 'social-standard', 'social', 'engineering', 'wk', 1, 'a4', 'standard', 88, '贺建军', ['工业工程 IE', '精益六西格玛', '实操高亮', 'OEE 提升'], '突出产线平衡率、SMED 快速换模、UPH 产能爬坡与百万级制造成本削减。'),
  t('fg_80_cn_quality_qe', '质量管理 QE / SQE 工程师', 'CN Quality & Supplier Engineer', 'swiss-minimal', '#334155', 'zhSans', 'zh', 'cn', 'social-standard', 'social', 'engineering', 'pm', 1, 'a4', 'standard', 87, '龚志强', ['质量 QE/SQE', 'IATF 16949', '瑞士极简', '8D 客诉'], '聚焦来料/过程/出货质量体系、PPM 不良率压降、供应商审核与 8D 根因闭环。'),
  t('fg_81_en_global_supply_chain', '全球供应链与战略采购英文版', 'EN Global Supply Chain & Sourcing', 'split-header-card', '#0F766E', 'enSans', 'en', 'global', 'global-eu-apac', 'overseas', 'engineering', null, 1, 'a4', 'standard', 88, 'Grace Reynolds', ['Global Supply Chain', 'S&OP / Sourcing', 'A4 国际', 'Cost Down'], 'International English A4 resume for global procurement, manufacturing supply chain and S&OP leaders.'),
  t('fg_82_cn_logistics_wms', '仓储物流与运输调度经理', 'CN Logistics & WMS Operations', 'sidebar-accent', '#1E3A5F', 'zhSans', 'zh', 'cn', 'social-standard', 'social', 'engineering', 'wk', 1, 'a4', 'standard', 86, '熊伟东', ['仓储物流', 'WMS/TMS', '左侧色带', '履约时效'], '量化日均履约单量、库内准确率 99.95%、单票物流降本与大促峰值零爆仓。'),
  t('fg_83_cn_hvac_mep', '暖通给排水与机电建造工程', 'CN HVAC & MEP Engineering', 'blueprint-spec', '#0369A1', 'zhSans', 'zh', 'cn', 'social-standard', 'social', 'engineering', 'pm', 1, 'a4', 'standard', 86, '田国栋', ['机电暖通', 'BIM 管综', '蓝图规格', '绿色建筑'], '面向公建、数据中心与工业厂房机电总包，量化制冷能耗比、管综零碰撞与验收。'),
  t('fg_84_cn_env_esg', '环保工艺与双碳 ESG 工程师', 'CN Environmental & ESG Engineer', 'campus-fresh', '#0D7A40', 'zhSans', 'zh', 'cn', 'social-standard', 'social', 'engineering', 'pf', 1, 'a4', 'standard', 85, '杜若溪', ['环保双碳', 'ESG 合规', '清朗学院', '水气治理'], '覆盖废水废气治理工艺、碳足迹盘查 ISO 14064 与环评一次获批成果。'),
  t('fg_85_cn_industrial_design', '工业产品 ID 与结构外观设计', 'CN Industrial Product Designer', 'warm-gallery', '#334155', 'zhSans', 'zh', 'cn', 'creative-portfolio', 'social', 'engineering', 'cr', 1, 'a4', 'standard', 87, '康诗涵', ['工业设计 ID', 'CMF/量产', '暖灰画廊', '红点/iF'], '兼顾美学创意与可制造性 DFM，串联草图、Rhino/KeyShot、手板试模至百万出货。'),
  t('fg_86_cn_realestate_epc', '商业地产投资与工程管理', 'CN Real Estate & EPC Manager', 'executive-banner', '#1E293B', 'zhSans', 'zh', 'cn', 'social-standard', 'social', 'engineering', 'em', 1, 'a4', 'standard', 87, '侯振邦', ['地产工程', '全周期操盘', '高管通栏', '成本工期'], '面向代建、产业园与商业综合体，突出总包招标、工期节点、质量验收与动态成本。'),
  t('fg_87_cn_campus_backend_intern', '后端开发暑期实习生（高密度）', 'CN Backend Summer Intern', 'dense-pro', '#0072E5', 'zhSans', 'zh', 'cn', 'campus-intern', 'campus-intern', 'tech-ai', 'cm', 1, 'a4', 'compact', 93, '尹泽楷', ['暑期实习', '后端研发', '高密度干货', '可实习时长'], '专为大三/研一冲刺大厂后端暑期实习打造，首屏亮明可实习时长与核心项目指标。'),
  t('fg_88_cn_campus_algo_intern', 'AI 算法实习生（顶会/竞赛向）', 'CN AI Algorithm Intern', 'silicon-mono', '#4F46E5', 'zhSans', 'zh', 'cn', 'campus-intern', 'campus-intern', 'tech-ai', 'cf', 1, 'a4', 'compact', 92, '顾星瑶', ['算法实习', 'PyTorch', '极客等宽', '竞赛论文'], '面向大厂 AI 实验室实习，突出在投论文、Kaggle/天池名次与工程复现效率。'),
  t('fg_89_cn_campus_pm_intern', '互联网产品实习生（实战拆解）', 'CN Product Manager Intern', 'metro-ribbon', '#0284C7', 'zhSans', 'zh', 'cn', 'campus-intern', 'campus-intern', 'product-data', 'cf', 1, 'a4', 'standard', 91, '史嘉琪', ['产品实习', 'PRD/Axure', '现代色带', '用户调研'], '无大厂背书也能出彩的产品实习模板，用完整竞品拆解与校园/独立产品验证能力。'),
  t('fg_90_cn_campus_data_intern', '数据分析暑期实习生', 'CN Data Analytics Intern', 'atelier-rail', '#0F766E', 'zhSans', 'zh', 'cn', 'campus-intern', 'campus-intern', 'product-data', 'cm', 1, 'a4', 'standard', 90, '雷鸣宇', ['数分实习', 'SQL/Python', '左轨现代', '看板案例'], '面向金融与互联网数据分析实习，突出数模国奖、公开数据集归因报告与 BI 作品。'),
  t('fg_91_cn_campus_qa_intern', '测试开发与质量保障实习生', 'CN QA Engineering Intern', 'campus-fresh', '#0D9488', 'zhSans', 'zh', 'cn', 'campus-intern', 'campus-intern', 'tech-ai', 'cf', 1, 'a4', 'standard', 86, '黎书凝', ['测开实习', 'Pytest/接口', '清朗学院', 'CI/CD'], '突出自动化脚本、接口压测与缺陷定位分析能力，快速匹配互联网测开实习岗。'),
  t('fg_92_cn_campus_ic_grad', '应届校招芯片与硬件工程', 'CN Campus IC & Hardware Grad', 'blueprint-spec', '#1D4ED8', 'zhSans', 'zh', 'cn', 'campus-grad', 'campus-intern', 'engineering', 'cm', 1, 'a4', 'compact', 89, '谭博宇', ['芯片校招', '硬件应届', '蓝图规格', '电赛国奖'], '面向半导体与通信头部厂校招，突出流片/FPGA 实验、全国电赛国奖与课程设计。'),
  t('fg_93_cn_campus_mech_grad', '应届校招机械与车辆工程', 'CN Campus Mechanical Grad', 'timeline-track', '#0F4C81', 'zhSans', 'zh', 'cn', 'campus-grad', 'campus-intern', 'engineering', 'cm', 1, 'a4', 'standard', 88, '曾宪明', ['机械校招', '车辆应届', '时间轴', '方程式赛车'], '突出大学生方程式赛车/机器人大赛结构落地、ANSYS 仿真与车企制造实习。'),
  t('fg_94_cn_campus_general_grad', '综合类高校应届生通用秋招', 'CN All-Major Campus New Grad', 'swiss-minimal', '#2563EB', 'zhSans', 'zh', 'cn', 'campus-grad', 'campus-intern', 'general-ops', 'cm', 1, 'a4', 'standard', 92, '林嘉明', ['应届通用', '普通一本', '瑞士极简', '校招实干'], '面向普通一本经管文法应届生的通用秋招模板，用两段扎实的中小公司实习与可复盘数据打破学历焦虑。'),

  // =========================================================================
  // WAVE C: Upgraded Domestic Finance, Law, Design, Media, Ops, Medical, Edu, HR, Trade (fg_95 .. fg_134) — 40 Templates
  // =========================================================================
  t('fg_95_en_pe_vc_associate', '国际私募股权 PE/VC 英文版', 'EN Private Equity & VC Associate', 'ivy-classic', '#1E293B', 'enSerif', 'en', 'us', 'global-us-uk', 'overseas', 'finance-biz', null, 1, 'letter', 'standard', 92, 'William Sterling', ['PE / VC', 'Deal Sheet', 'US Letter', 'ATS 无照'], 'US Letter Wall Street standard English resume for Private Equity and Venture Capital associates.'),
  t('fg_96_cn_quant_cn', '国内私募量化研究与策略', 'CN Quantitative Researcher', 'silicon-mono', '#1E3A5F', 'zhSans', 'zh', 'cn', 'social-standard', 'social', 'finance-biz', null, 1, 'a4', 'compact', 90, '秦牧之', ['量化策略', 'Alpha 因子', '极客等宽', 'Python/C++'], '面向头部量化私募与券商自营，聚焦多因子挖掘、高频订单簿与低回撤实盘表现。'),
  t('fg_97_cn_corp_finance', '企业财务经理与 FP&A 经营分析', 'CN Corporate Finance & FP&A', 'split-header-card', '#0F4C81', 'zhSans', 'zh', 'cn', 'social-standard', 'social', 'finance-biz', 'pf', 1, 'a4', 'standard', 91, '卢静怡', ['财务 FP&A', '全面预算', '商务名片', '业财融合'], '面向中大型企业财务 BP 与 FP&A，突出经营损益预警、现金流优化与毛利提升。'),
  t('fg_98_cn_tax_advisory', '财税筹划与国际税务顾问', 'CN Tax Advisory & Compliance', 'atelier-rail', '#1E3A5F', 'zhSans', 'zh', 'cn', 'social-standard', 'social', 'finance-biz', 'pf', 1, 'a4', 'standard', 86, '韦雅琪', ['税务师', '合规筹划', '左轨现代', '跨境税务'], '突出高新研发加计扣除、跨境转让定价与税务稽查零处罚合规成果。'),
  t('fg_99_cn_bank_risk', '商业银行信贷风控与审批', 'CN Banking Credit & Risk', 'civic-formal', '#1E3A5F', 'zhSerif', 'zh', 'cn', 'public-soe-bank', 'public-sector', 'finance-biz', 'pm', 1, 'a4', 'standard', 89, '倪振宇', ['银行风控', '授信审批', '政务庄重', '低不良率'], '聚焦对公授信尽调、贷后预警与风控评分卡优化，稳重规范。'),
  t('fg_100_en_risk_actuary', '国际风控与精算分析英文版', 'EN Quantitative Risk & Actuary', 'swiss-minimal', '#0F4C81', 'enSans', 'en', 'eu', 'global-eu-apac', 'overseas', 'finance-biz', null, 1, 'a4', 'standard', 86, 'Eleanor Whitmore', ['Risk & Actuary', 'Basel / IFRS', 'A4 国际', '金融风控'], 'A4 European/APAC English resume for credit risk, insurance actuarial and regulatory modeling specialists.'),
  t('fg_101_cn_ip_patent', '知识产权与专利代理律师', 'CN IP & Patent Attorney', 'ivy-classic', '#334155', 'zhSerif', 'zh', 'cn', 'public-licensed', 'licensed-pro', 'medical-edu-law', 'pm', 1, 'a4', 'standard', 85, '狄明朗', ['知识产权', '专利代理师', '经典衬线', 'FTO 排查'], '聚焦高价值专利布局、海外 PCT 申请、无效宣告与技术出海 FTO 风险防控。'),
  t('fg_102_cn_brand_visual', '品牌视觉与包装设计总监', 'CN Brand & Visual Designer', 'warm-gallery', '#9A3412', 'zhMixed', 'zh', 'cn', 'creative-portfolio', 'social', 'design-media', 'cr', 1, 'a4', 'standard', 90, '温可欣', ['品牌视觉', 'VI/包装', '暖灰画廊', '作品集'], '暖灰画廊质感，呈现完整品牌重塑、VI 规范与货架/电商动销转化提升。'),
  t('fg_103_cn_graphic_design', '平面与商业广告设计师', 'CN Graphic & Commercial Designer', 'creative-accent', '#0284C7', 'zhSans', 'zh', 'cn', 'creative-portfolio', 'social', 'design-media', 'cr', 1, 'a4', 'standard', 88, '纪洛溪', ['平面设计', '电商视觉', '创意撞色', '高点击率'], '面向大促主视觉、KV 海报与线下展陈设计，突出点击率 CTR 与高产高效交付。'),
  t('fg_104_cn_game_art_3d', '游戏 3D 场景与角色原画美术', 'CN Game 3D & Concept Artist', 'obsidian-geek', '#EC4899', 'zhSans', 'zh', 'cn', 'creative-portfolio', 'social', 'design-media', null, 1, 'a4', 'standard', 87, '穆星野', ['游戏美术', '3D/PBR', '极客石墨', 'ArtStation'], '突出 PBR 管线、ZBrush/UE5 引擎落地、面数规范与一次验收通过率。'),
  t('fg_105_cn_video_director', '商业短视频编导与后期剪辑', 'CN Video Director & Editor', 'editorial-serif', '#18181B', 'zhMixed', 'zh', 'cn', 'creative-portfolio', 'social', 'design-media', 'cr', 1, 'a4', 'standard', 89, '虞清扬', ['视频编导', '百万爆款', '编辑衬线', 'Showreel'], '作品集 Showreel 置顶，以完播率、互动率、爆款单支播放与带货 ROI 量化创作价值。'),
  t('fg_106_cn_copywriter_ad', '4A 广告创意与品牌文案策划', 'CN Copywriter & Creative Planner', 'editorial-serif', '#B45309', 'zhMixed', 'zh', 'cn', 'creative-portfolio', 'social', 'design-media', 'cr', 1, 'a4', 'standard', 87, '舒言希', ['广告文案', '4A 创意', '编辑衬线', '整合营销'], '聚焦品牌 TCV/Slogan、整合传播全案与刷屏 Campaign 曝光转化。'),
  t('fg_107_en_ux_researcher', '跨国用户研究与体验策略英文版', 'EN UX Researcher & Product Strategist', 'metro-ribbon', '#7C3AED', 'enSans', 'en', 'global', 'global-eu-apac', 'overseas', 'design-media', null, 1, 'a4', 'standard', 87, 'Chloe Gallagher', ['UX Research', 'Design Strategy', 'A4 国际', 'Global SaaS'], 'English A4 resume for UX researchers and service designers combining qualitative studies with product metrics.'),
  t('fg_108_cn_fmcg_marketing', '快消品牌市场营销经理', 'CN FMCG Brand Marketing', 'warm-gallery', '#DC2626', 'zhSans', 'zh', 'cn', 'social-standard', 'social', 'design-media', 'pf', 1, 'a4', 'standard', 89, '柏舒雅', ['快消市场', '新品上市', '暖灰画廊', '市占提升'], '覆盖新品 GTM、消费者洞察、全域种草投放与渠道动销份额增长。'),
  t('fg_109_cn_sem_seo_growth', 'SEM / SEO 与信息流投放专家', 'CN Performance Marketing & SEO', 'dense-pro', '#0072E5', 'zhSans', 'zh', 'cn', 'social-standard', 'social', 'product-data', 'tm', 1, 'a4', 'compact', 88, '柯俊杰', ['信息流投放', 'SEO/SEM', '高密度干货', 'ROAS 优化'], '以千万级消耗预算、获客成本 CPA 降幅、自然搜索流量翻倍与 ROI 为核心。'),
  t('fg_110_cn_social_media_ops', '小红书 / 抖音新媒体内容运营', 'CN Social Media Content Ops', 'creative-accent', '#E11D48', 'zhSans', 'zh', 'cn', 'social-standard', 'social', 'design-media', 'cr', 1, 'a4', 'standard', 91, '许佳宁', ['小红书运营', '抖音矩阵', '创意撞色', '涨粉变现'], '量化账号从 0 到 10 万+ 涨粉、达人 KOC 矩阵建联与种草进店成交额。'),
  t('fg_111_cn_ecommerce_ops', '天猫 / 抖音电商运营与货盘经理', 'CN E-Commerce & Livestream Ops', 'metro-ribbon', '#EA580C', 'zhSans', 'zh', 'cn', 'social-standard', 'social', 'product-data', 'pm', 1, 'a4', 'standard', 91, '邱明轩', ['电商运营', '直播货盘', '现代色带', '千万 GMV'], '聚焦货盘分层、大促爆发、直播间 UV 价值与退货率控制，业绩直观有力。'),
  t('fg_112_cn_private_domain_ops', '私域 SCRM 与会员用户运营', 'CN Private Domain & CRM Ops', 'timeline-track', '#0F766E', 'zhSans', 'zh', 'cn', 'social-standard', 'social', 'product-data', 'tf', 1, 'a4', 'standard', 88, '安若琳', ['私域运营', '企微 SCRM', '时间轴', '高复购'], '量化企微沉淀率、会员生命周期 LTV、沉睡召回与自动化触达复购产出。'),
  t('fg_113_cn_b2b_sales', 'B2B 大客户销售经理（SaaS/政企）', 'CN B2B Enterprise Sales', 'executive-banner', '#0F4C81', 'zhSans', 'zh', 'cn', 'social-standard', 'social', 'general-ops', 'pm', 1, 'a4', 'standard', 91, '段鹏飞', ['大客户销售', 'MEDDIC', '高管通栏', '超额达成'], '首屏亮明年度 Quota 达成率、单笔最高签约额、回款率与标杆客户复购。'),
  t('fg_114_en_apac_bd_lead', '亚太区大客户商务拓展英文版', 'EN APAC Enterprise Sales & BD', 'split-header-card', '#0284C7', 'enSans', 'en', 'global', 'global-eu-apac', 'overseas', 'general-ops', null, 1, 'a4', 'standard', 89, 'Benjamin Crawford', ['APAC Enterprise BD', 'Quota 140%', 'A4 国际', 'SaaS 出海'], 'International A4 English resume for APAC enterprise sales and strategic partnerships leads.'),
  t('fg_115_cn_crossborder_amazon', '跨境电商运营（Amazon / TikTok）', 'CN Cross-border E-Commerce Ops', 'atelier-rail', '#0072E5', 'zhSans', 'zh', 'cn', 'social-standard', 'overseas', 'product-data', 'pm', 1, 'a4', 'standard', 91, '丁思远', ['跨境电商', 'Amazon/TikTok', '左轨现代', 'ACoS 优化'], '突出百万美金爆品打造、BSR 排名、广告 ACoS 压降与海外仓周转控制。'),
  t('fg_116_cn_foreign_trade', '外贸业务经理与国际客户开发', 'CN International Trade Manager', 'swiss-minimal', '#1E3A5F', 'zhSans', 'zh', 'cn', 'social-standard', 'overseas', 'general-ops', 'pf', 1, 'a4', 'standard', 88, '梅清婉', ['外贸业务', '广交会/L/C', '瑞士极简', '欧美客群'], '涵盖欧美/东南亚大客户开发、FOB/DDP 履约、参展成单与百万美金年回款。'),
  t('fg_117_cn_clinical_physician', '三甲医院临床主治医师（双页）', 'CN Attending Physician (2-Page)', 'medical-clinical', '#0F766E', 'zhSans', 'zh', 'cn', 'public-licensed', 'licensed-pro', 'medical-edu-law', 'pm', 2, 'a4', 'standard', 90, '林致和', ['临床医师', '2 页满页', '手术/论文', '医疗洁净'], '两页满页临床医师专版，执业证/专硕四证合一/主治职称置顶，规范呈现手术台次与中英文论著。'),
  t('fg_118_cn_icu_nurse', '三甲医院重症与临床护理师', 'CN Clinical & ICU Nurse', 'medical-clinical', '#0284C7', 'zhSans', 'zh', 'cn', 'public-licensed', 'licensed-pro', 'medical-edu-law', 'mf', 1, 'a4', 'standard', 88, '苏念安', ['临床护理', '护师资格', '医疗洁净', '零差错'], '护士执业证与重症专科培训置顶，突出穿刺成功率、急救配合与科室质控。'),
  t('fg_119_cn_pharmacist_cra', '医院药师与临床监查 CRA', 'CN Clinical Pharmacist & CRA', 'atelier-rail', '#0D9488', 'zhSans', 'zh', 'cn', 'public-licensed', 'licensed-pro', 'medical-edu-law', 'mf', 1, 'a4', 'standard', 87, '蓝景舒', ['执业药师', '临床 CRA', '左轨现代', 'GCP 合规'], '适配药企临床监查 CRA 与三甲医院临床药师，量化中心入组、处方点评与稽查零重大发现。'),
  t('fg_120_en_biotech_clinical', '跨国药企临床研究与生信英文版', 'EN Biotech Clinical Trials & Pharma', 'medical-clinical', '#0F766E', 'enSans', 'en', 'us', 'global-us-uk', 'overseas', 'medical-edu-law', null, 1, 'letter', 'standard', 87, 'Natalie Alvarez', ['Biotech / Pharma', 'Phase I-III', 'US Letter', 'FDA/GCP'], 'US Letter English resume for pharmaceutical clinical operations, regulatory affairs and biostatistics roles.'),
  t('fg_121_cn_k12_teacher', '重点中学学科骨干教师', 'CN K-12 Master Teacher', 'scholar-clean', '#0D7A40', 'zhSerif', 'zh', 'cn', 'public-licensed', 'licensed-pro', 'medical-edu-law', 'ed', 1, 'a4', 'standard', 89, '俞静姝', ['中小学教师', '提分教研', '学术清雅', '教资持证'], '突出所带毕业班中高考提分幅度、市级优质课一等奖与班主任家校口碑。'),
  t('fg_122_cn_preschool_edu', '学前教育与国际双语幼师', 'CN Early Childhood Educator', 'warm-gallery', '#D97706', 'zhSans', 'zh', 'cn', 'public-licensed', 'licensed-pro', 'medical-edu-law', 'ed', 1, 'a4', 'standard', 85, '童乐妍', ['学前幼师', '蒙氏/STEAM', '暖灰画廊', '幼教资格'], '温馨雅致风格，突出幼师资格证、主题环创课程、特长才艺与家长续班满意度。'),
  t('fg_123_cn_edu_curriculum', '教研课程设计师与培训讲师', 'CN Curriculum & Learning Designer', 'metro-ribbon', '#2563EB', 'zhSans', 'zh', 'cn', 'social-standard', 'social', 'medical-edu-law', 'ed', 1, 'a4', 'standard', 86, '章明慧', ['课程教研', '企业内训', '现代色带', '完课转化'], '面向教育科技与企业大学，量化课程研发套数、完课率、学员 NPS 与续费贡献。'),
  t('fg_124_cn_hr_recruiter', '高级技术招聘与雇主品牌专家', 'CN Senior Tech Recruiter', 'timeline-track', '#0072E5', 'zhSans', 'zh', 'cn', 'social-standard', 'social', 'general-ops', 'pf', 1, 'a4', 'standard', 89, '孟可心', ['技术招聘', '高阶猎聘', '时间轴', '到岗周期'], '量化核心技术高阶岗交付数、招聘周期缩减、渠道降本与试用期留存率。'),
  t('fg_125_cn_hr_od_cb', '组织发展 OD 与薪酬绩效专家', 'CN OD & Total Rewards HR', 'split-header-card', '#1E3A5F', 'zhSans', 'zh', 'cn', 'social-standard', 'social', 'general-ops', 'ef', 1, 'a4', 'standard', 88, '殷佩琪', ['组织发展 OD', '薪酬绩效', '商务名片', '人才盘点'], '聚焦宽带薪酬体系、OKR/KPI 落地、高潜人才盘点与人效比提升。'),
  t('fg_126_cn_exec_assistant', '总裁助理与高管行政运营', 'CN Executive Assistant & Admin', 'swiss-minimal', '#334155', 'zhSans', 'zh', 'cn', 'social-standard', 'social', 'general-ops', 'pf', 1, 'a4', 'standard', 87, '容芷晴', ['总裁助理', '行政统筹', '瑞士极简', '高效推进'], '突出高管日程与董事会议案闭环、跨部门重点督办、办公迁址与行政集采降本。'),
  t('fg_127_cn_customer_success', 'B 端客户成功经理 CSM', 'CN Customer Success Manager', 'atelier-rail', '#0284C7', 'zhSans', 'zh', 'cn', 'social-standard', 'social', 'general-ops', 'pf', 1, 'a4', 'standard', 87, '祝安然', ['客户成功 CSM', '续费增购', '左轨现代', 'NDR 118%'], '聚焦大客户上线交付、健康度预警、年续约率与增购 Expansion 营收。'),
  t('fg_128_en_mba_applicant', '顶尖商学院 MBA 申请英文版', 'EN Top MBA & MiM Application', 'editorial-serif', '#1E3A5F', 'enEditorial', 'en', 'us', 'global-overseas-study', 'overseas', 'finance-biz', null, 1, 'letter', 'standard', 90, 'Haoran Sun', ['MBA 申请', 'GMAT 740', 'US Letter', '领导力'], 'US Letter English resume crafted for M7/INSEAD/LBS MBA admissions highlighting leadership and global impact.'),
  t('fg_129_cn_consulting_ba', '管理咨询与数字化转型顾问', 'CN Management & Digital Consultant', 'ivy-classic', '#0F4C81', 'zhSerif', 'zh', 'cn', 'social-standard', 'social', 'finance-biz', 'pm', 1, 'a4', 'compact', 90, '盛怀瑾', ['管理咨询', '数字化转型', '经典衬线', '顶层蓝图'], '聚焦国央企与制造龙头数字化诊断、ERP/MES 规划蓝图与数千万级降本兑现。'),
  t('fg_130_cn_lawyer_capital', '资本市场与并购执业律师（双页）', 'CN Capital Markets Attorney (2-Page)', 'ivy-classic', '#18181B', 'zhSerif', 'zh', 'cn', 'public-licensed', 'licensed-pro', 'medical-edu-law', 'pm', 2, 'a4', 'standard', 89, '霍崇明', ['资本市场律师', '2 页满页', 'IPO/并购', '经典衬线'], '两页满页红圈所/资深律师模板，含完整交易项目清单、尽调规模与法规研究成果。'),
  t('fg_131_cn_cpa_manager', '上市公司审计经理 CPA（双页）', 'CN CPA Audit Manager (2-Page)', 'split-header-card', '#1E3A5F', 'zhSans', 'zh', 'cn', 'public-licensed', 'licensed-pro', 'finance-biz', 'ef', 2, 'a4', 'standard', 88, '钱知微', ['CPA 审计经理', '2 页满页', 'IPO/内控', '商务名片'], '两页满页事务所审计经理与财务总监候选版，详述多行业上市公司主审实绩。'),
  t('fg_132_cn_constructor_chief', '一级建造师项目总工（双页）', 'CN Chief Construction Engineer (2-Page)', 'civic-formal', '#334155', 'zhSans', 'zh', 'cn', 'public-licensed', 'licensed-pro', 'engineering', 'em', 2, 'a4', 'standard', 88, '邢建华', ['一级建造师', '2 页满页', '大型总包', '政务庄重'], '两页满页工程总工专版，完整呈现高工/一建资质、大型地标项目履历与创优降本。'),
  t('fg_133_cn_campus_mgmt_bank', '国有大行与股份行管培校招', 'CN Banking Management Trainee', 'split-header-card', '#1E3A5F', 'zhSans', 'zh', 'cn', 'campus-mgmt-trainee', 'campus-intern', 'finance-biz', 'cf', 1, 'a4', 'standard', 92, '严若冰', ['银行管培', '校招应届', '商务名片', '领导力'], '突出政治面貌、金融实习、大型校级统筹领导力与 CFA/银行从业基础背书。'),
  t('fg_134_cn_campus_mgmt_fmcg', '头部快消与世界 500 强管培生', 'CN Fortune 500 FMCG MT', 'metro-ribbon', '#C93312', 'zhSans', 'zh', 'cn', 'campus-mgmt-trainee', 'campus-intern', 'design-media', 'cm', 1, 'a4', 'standard', 91, '段子昂', ['500 强管培', '快消商赛', '现代色带', '跨部门统筹'], '聚焦商赛全国奖项、跨部门校园商业项目从 0 到 1 带队落地与高增长成果。'),

  // =========================================================================
  // WAVE D: 22-Playbook Multi-Style Expansion & 6-Language Multinational Matrix (fg_135 .. fg_200) — 66 Templates
  // =========================================================================
  // 1. campus-mgmt-trainee (+1) & campus-intern (+1 zero-intern breakthrough)
  t('fg_135_cn_campus_mgmt_soe', '央企集团总部管培生校招', 'CN Central SOE Headquarters MT', 'civic-formal', '#8B1E24', 'zhSerif', 'zh', 'cn', 'campus-mgmt-trainee', 'campus-intern', 'general-ops', 'cm', 1, 'a4', 'standard', 90, '卫国安', ['央企管培', '中共党员', '政务庄重', '学生骨干'], '庄重深红/藏青双线风格，突出党团骨干、政研实习、国奖与公文组织统筹。'),
  t('fg_136_cn_intern_zero_exp', '零实习项目突围实习生', 'CN Project-First Intern', 'timeline-track', '#0072E5', 'zhSans', 'zh', 'cn', 'campus-intern', 'campus-intern', 'tech-ai', 'cm', 1, 'a4', 'standard', 93, '陈哲宇', ['零实习突围', '双非普通一本', '时间轴', '可实习时长'], '面向普通一本/双非零实习大三大四同学，用真实落地的校园项目、课程实战与开源 PR 证明工程动手能力。'),

  // 2. social-career-change (4 distinct archetypes)
  t('fg_137_cn_pivot_edu_to_pm', '跨行转岗：教培转互联网产品', 'CN Career Pivot: Edu to Product', 'metro-ribbon', '#0072E5', 'zhSans', 'zh', 'cn', 'social-career-change', 'social', 'product-data', 'pf', 1, 'a4', 'standard', 91, '周静怡', ['跨行转岗', '双非转产品', '现代色带', '迁移优势'], '面向非科班双非文科/教培从业者转行 B 端/教育产品经理，用真实教研痛点、自研原型与续费闭环拿面试。'),
  t('fg_138_cn_pivot_ops_to_data', '跨行转岗：业务运营转数据分析', 'CN Career Pivot: Ops to Data', 'sidebar-accent', '#0F766E', 'zhSans', 'zh', 'cn', 'social-career-change', 'social', 'product-data', 'pf', 1, 'a4', 'standard', 90, '向晚晴', ['跨行转岗', '转行数分', '左侧色带', '作品集验证'], '以可验证的 SQL/Python/BI 分析案例置顶，用深厚业务理解打败纯工具型竞争者。'),
  t('fg_139_cn_pivot_eng_to_swe', '跨行转岗：传统工科转软件开发', 'CN Career Pivot: Mech to SWE', 'silicon-mono', '#1D4ED8', 'zhSans', 'zh', 'cn', 'social-career-change', 'social', 'tech-ai', 'tm', 1, 'a4', 'compact', 90, '岑致远', ['工科转码', '跨行研发', '极客等宽', '上线项目'], '突出工业级独立全栈上线项目与复合工程背景，杜绝培训班同质化项目观感。'),
  t('fg_140_cn_pivot_sales_to_csm', '跨行转岗：销售转 B 端客户成功', 'CN Career Pivot: Sales to CSM', 'swiss-minimal', '#0284C7', 'zhSans', 'zh', 'cn', 'social-career-change', 'social', 'general-ops', 'pf', 1, 'a4', 'standard', 88, '谈舒怡', ['跨行转岗', '客户成功', '瑞士极简', '续约留存'], '把传统大客户开拓重构为需求洞察、上线推进与长期留存复购能力。'),

  // 3. social-senior (2-page templates across archetypes)
  t('fg_141_cn_senior_ai_2p', '资深大模型系统专家（双页）', 'CN Principal AI Systems (2-Page)', 'blueprint-spec', '#4F46E5', 'zhSans', 'zh', 'cn', 'social-senior', 'executive', 'tech-ai', 'em', 2, 'a4', 'standard', 95, '沈墨轩', ['AI 架构专家', '2 页满页', '千卡集群', '蓝图规格'], '两页满页资深大模型推理与训练架构师模板，覆盖千卡调度、PD 分离降本、架构权衡与专利开源。'),
  t('fg_142_cn_senior_product_2p', '资深产品专家与产研负责人（双页）', 'CN Principal Product Lead (2-Page)', 'atelier-rail', '#0F4C81', 'zhSans', 'zh', 'cn', 'social-senior', 'executive', 'product-data', 'ef', 2, 'a4', 'standard', 93, '裴知澜', ['资深产品专家', '2 页满页', '亿级业务', '左轨现代'], '面向 7–12 年产品专家与产研总监，完整串联战略规划、商业变现与多线协同。'),

  // 4. social-executive (2-page templates across archetypes)
  t('fg_143_cn_exec_cto_2p', '技术副总裁 VP / CTO（双页）', 'CN VP of Engineering / CTO (2-Page)', 'split-header-card', '#18181B', 'zhSans', 'zh', 'cn', 'social-executive', 'executive', 'tech-ai', 'em', 2, 'a4', 'standard', 94, '纪承志', ['CTO / 技术 VP', '2 页满页', '百人研发', '商务名片'], '两页满页 CTO/研发 VP 模板，聚焦技术战略、百人组织梯队、研发效能与商业支撑。'),
  t('fg_144_cn_exec_coo_2p', '事业部总经理 / COO（双页）', 'CN General Manager / COO (2-Page)', 'editorial-serif', '#1E3A5F', 'zhSerif', 'zh', 'cn', 'social-executive', 'executive', 'finance-biz', 'ef', 2, 'a4', 'standard', 93, '闻素清', ['总经理 / COO', '2 页满页', '十亿营收', '编辑衬线'], '两页满页商业操盘手模板，突出盈亏平衡、渠道重构、并购整合与 EMBA 背景。'),
  t('fg_145_en_exec_vp_prod_2p', '海外产品副总裁 VP 双页英文版', 'Global VP of Product (2-Page)', 'ivy-classic', '#1E293B', 'enSerif', 'en', 'us', 'social-executive', 'executive', 'product-data', null, 2, 'letter', 'airy', 92, 'Katherine Albright', ['VP Product', '2-Page US Letter', 'ARR Growth', 'ATS Blind'], 'Two-page US Letter executive resume for VP/CPO roles covering global SaaS P&L and M&A.'),

  // 5. social-freelance (4 distinct archetypes)
  t('fg_146_cn_freelance_dev', '独立全栈技术顾问与外包交付', 'CN Independent Full-Stack Consultant', 'sidebar-accent', '#0072E5', 'zhSans', 'zh', 'cn', 'social-freelance', 'trade-freelance', 'tech-ai', 'tm', 1, 'a4', 'standard', 90, '关星河', ['独立顾问', '软件交付', '左侧色带', '客户 ROI'], '服务能力矩阵 + 精选脱敏企业案例与复购率，避免把零散项目排成跳槽流水账。'),
  t('fg_147_cn_freelance_design', '独立品牌与 UI/UX 设计顾问', 'CN Freelance Brand & UI Studio', 'warm-gallery', '#B45309', 'zhMixed', 'zh', 'cn', 'social-freelance', 'trade-freelance', 'design-media', 'cr', 1, 'a4', 'standard', 89, '苏瑾瑜', ['自由设计师', '品牌全案', '暖灰画廊', '作品集'], '专为独立设计工作室主理人与自由设计师打造，展示报价周期、交付标准与客户增长。'),
  t('fg_148_cn_freelance_growth', '独立增长与数字化转型顾问', 'CN Fractional Growth Advisor', 'metro-ribbon', '#0F766E', 'zhSans', 'zh', 'cn', 'social-freelance', 'trade-freelance', 'product-data', 'ef', 1, 'a4', 'standard', 88, '齐思睿', ['增长顾问', '驻场陪跑', '现代色带', '商业 ROI'], '面向消费品牌与 SaaS 企业的独立增长顾问，清晰呈现诊断周期与真实复购数据。'),
  t('fg_149_en_freelance_cto_2p', '海外远程 Fractional CTO 顾问（双页）', 'Global Fractional CTO Advisor (2-Page)', 'swiss-minimal', '#0F4C81', 'enSans', 'en', 'global', 'social-freelance', 'trade-freelance', 'tech-ai', null, 2, 'a4', 'standard', 88, 'Martin Lindberg', ['Fractional CTO', '2-Page A4', 'Global Remote', 'Advisory'], 'Two-page English advisory resume for remote fractional engineering leaders and consultants.'),

  // 6. social-founder (4 distinct archetypes)
  t('fg_150_cn_founder_saas_bp', 'SaaS 联合创始人与 BP 融资简历', 'CN SaaS Co-Founder BP Resume', 'executive-banner', '#0072E5', 'zhSans', 'zh', 'cn', 'social-founder', 'executive', 'tech-ai', 'em', 1, 'a4', 'standard', 92, '钟岳霖', ['联合创始人', 'BP 融资', '高管通栏', 'PMF/ARR'], '专供融资路演与合伙人背书，聚焦 0→1 PMF 验证、已交割融资、ARR 与大厂背书。'),
  t('fg_151_cn_founder_ai', 'AI 创业创始人技术商业化版', 'CN AI Startup Founder', 'obsidian-geek', '#4F46E5', 'zhSans', 'zh', 'cn', 'social-founder', 'executive', 'tech-ai', 'tm', 1, 'a4', 'compact', 91, '厉行云', ['AI 创业者', '商业闭环', '极客石墨', '产品营收'], '突出技术产品从原型到规模化付费用户的商业闭环，拒绝空谈愿景。'),
  t('fg_152_cn_founder_consumer', '新消费品牌创始人与操盘手', 'CN Consumer Brand Founder', 'editorial-serif', '#9A3412', 'zhMixed', 'zh', 'cn', 'social-founder', 'executive', 'design-media', 'ef', 1, 'a4', 'standard', 89, '宁致雅', ['消费创业', '品牌操盘', '编辑衬线', '千万营收'], '聚焦供应链搭建、爆品毛利、全渠道复购与现金流打正实绩。'),
  t('fg_153_cn_founder_return_job', '创业回归职场：垂直岗位实战版', 'CN Founder Returning to Industry', 'atelier-rail', '#1E3A5F', 'zhSans', 'zh', 'cn', 'social-founder', 'executive', 'product-data', 'pm', 1, 'a4', 'standard', 90, '贺知章', ['创业回归', '垂直落地', '左轨现代', '协作融入'], '淡化虚衔、强化亲手下场做的产品/增长/研发核心贡献，打消大厂用人顾虑。'),

  // 7. academic-kaoyan (3 more distinct archetypes -> 4 total)
  t('fg_154_cn_kaoyan_ee_comm', '考研复试：电子通信与自动化', 'CN Kaoyan Re-exam EE & Comm', 'academic-latex', '#1D4ED8', 'zhSerif', 'zh', 'cn', 'academic-kaoyan', 'grad-school', 'engineering', 'cm', 1, 'a4', 'compact', 92, '储明泽', ['考研复试', '电子通信', 'LaTeX 学术', '初试高分'], '初试总分与单科置顶，突出毕设硬件仿真、电赛国奖与进组即上手的实验功底。'),
  t('fg_155_cn_kaoyan_econ_fin', '考研复试：经管金融与专硕', 'CN Kaoyan Re-exam Finance & Econ', 'ivy-classic', '#1E3A5F', 'zhSerif', 'zh', 'cn', 'academic-kaoyan', 'grad-school', 'finance-biz', 'cf', 1, 'a4', 'standard', 91, '晏清辞', ['考研复试', '金融经管', '经典衬线', '计量实证'], '突出初试 396/数学三与英语高分、计量实证毕设、Stata/Python 工具与行研实习。'),
  t('fg_156_cn_kaoyan_med_hum', '考研复试：医学与人文社科', 'CN Kaoyan Re-exam Med & Humanities', 'campus-fresh', '#0F766E', 'zhMixed', 'zh', 'cn', 'academic-kaoyan', 'grad-school', 'medical-edu-law', 'mf', 1, 'a4', 'standard', 89, '白芷若', ['考研复试', '医学人文', '清朗学院', '文献综述'], '突出英语一/专业课高分、临床见习或田野调研课题与清晰务实的读研规划。'),

  // 8. academic-baoyan (4 distinct archetypes)
  t('fg_157_cn_baoyan_cs_ai', '保研夏令营：计算机与人工智能', 'CN Baoyan Summer Camp CS & AI', 'scholar-clean', '#0F4C81', 'zhSerif', 'zh', 'cn', 'academic-baoyan', 'grad-school', 'tech-ai', 'cm', 1, 'a4', 'compact', 96, '季星辰', ['保研夏令营', '排名 Top 1%', '学术清雅', '一作论文'], 'GPA 与专业排名分子分母置顶，单列 CCF/SCI 论文、ACM/数模国奖与开源复现代码。'),
  t('fg_158_cn_baoyan_math_stat', '保研预推免：数学统计与量化', 'CN Baoyan Math & Statistics', 'academic-latex', '#18181B', 'zhSerif', 'zh', 'cn', 'academic-baoyan', 'grad-school', 'finance-biz', 'cf', 1, 'a4', 'compact', 93, '凌雪薇', ['保研预推免', '数学统计', 'LaTeX 学术', '美赛国奖'], 'LaTeX 学术风格，突出数分高代满绩、美赛 F/M 奖、统计建模科研与英语高分。'),
  t('fg_159_cn_baoyan_engineering', '保研夏令营：机械材料与新能源', 'CN Baoyan Engineering & Materials', 'atelier-rail', '#1D4ED8', 'zhSans', 'zh', 'cn', 'academic-baoyan', 'grad-school', 'engineering', 'cm', 1, 'a4', 'standard', 91, '曲承宇', ['保研推免', '传统工科', '左轨现代', '大创专利'], '聚焦国家级大创优秀结题、SCI 一区共一论文、发明专利与实验表征技能。'),
  t('fg_160_cn_baoyan_law_econ', '保研夏令营：经管法学与社科', 'CN Baoyan Economics & Law', 'ivy-classic', '#7C2D12', 'zhSerif', 'zh', 'cn', 'academic-baoyan', 'grad-school', 'medical-edu-law', 'cf', 1, 'a4', 'standard', 91, '萧明珠', ['保研夏令营', '经管法学', '经典衬线', 'CSSCI/调研'], '突出核心专业排名、CSSCI/工作论文、挑战杯国奖与中英文文献精读写作功底。'),

  // 9. academic-phd-apply (2-page templates -> 5 total with fg_12 & fg_13)
  t('fg_161_cn_phd_cs_2p', '国内申博申请-考核：CS/AI（双页）', 'CN PhD Application CS/AI (2-Page)', 'academic-latex', '#1E3A5F', 'zhSerif', 'zh', 'cn', 'academic-phd-apply', 'phd-academic', 'tech-ai', 'cm', 2, 'a4', 'standard', 94, '祝怀远', ['国内申博', '2 页满页', '申请-考核', 'LaTeX 学术'], '面向国内 985/中科院申请-考核制申博，规范呈现英文原题论著、在审分层、研究设想与推荐人。'),
  t('fg_162_cn_phd_biomed_2p', '国内申博申请-考核：生物医学（双页）', 'CN PhD Application Biomed (2-Page)', 'medical-clinical', '#0F766E', 'zhSerif', 'zh', 'cn', 'academic-phd-apply', 'phd-academic', 'medical-edu-law', 'mf', 2, 'a4', 'standard', 90, '唐清韵', ['医学申博', '2 页满页', 'SCI 一区', '医疗洁净'], '两页满页生物医学申博 CV，规范呈现英文原题 SCI 论著、在审分层、湿实验/生信技能树与推荐人。'),
  t('fg_163_cn_phd_social_2p', '国内申博申请-考核：经管社科（双页）', 'CN PhD Application Social Science (2-Page)', 'scholar-clean', '#7C2D12', 'zhSerif', 'zh', 'cn', 'academic-phd-apply', 'phd-academic', 'finance-biz', 'ed', 2, 'a4', 'standard', 89, '闻人静', ['社科申博', '2 页满页', 'CSSCI 论著', '学术清雅'], '清晰列示研究计划方向、CSSCI/SSCI 论著、田野与实证方法及导师课题支撑。'),

  // 10. academic-cv (3-page templates -> 6 total with fg_11, fg_14, fg_15)
  t('fg_164_cn_academic_faculty_3p', '国内高校教职与青年基金 CV（三页）', 'CN University Faculty Academic CV (3-Page)', 'academic-latex', '#18181B', 'zhSerif', 'zh', 'cn', 'academic-cv', 'phd-academic', 'tech-ai', null, 3, 'a4', 'airy', 94, '陈怀瑾', ['高校教职 CV', '3 页满页', '国自然基金', 'LaTeX 学术'], '面向国内高校百人计划、青年研究员与青基申报的三页满页中文学术 CV，含英文原题论著、基金与推荐人。'),
  t('fg_165_cn_academic_postdoc_3p', '博士后出站与科研院所 CV（三页）', 'CN Postdoc & Research Institute CV (3-Page)', 'scholar-clean', '#1E3A5F', 'zhSerif', 'zh', 'cn', 'academic-cv', 'phd-academic', 'engineering', null, 3, 'a4', 'airy', 91, '范景澄', ['博士后 CV', '3 页满页', '专利论著', '学术清雅'], '完整记录博后科研项目、纵横向经费、英文原题 SCI 论著、专利转化与学术推荐人。'),
  t('fg_166_cn_academic_med_prof_3p', '临床科研教授与主任医师 CV（三页）', 'CN Clinical Professor Academic CV (3-Page)', 'ivy-classic', '#0F766E', 'zhSerif', 'zh', 'cn', 'academic-cv', 'phd-academic', 'medical-edu-law', null, 3, 'a4', 'airy', 89, '陆振声', ['临床科研 CV', '3 页满页', '医学教授', '经典衬线'], '面向附属医院科研型主任医师与硕博导评审，涵盖临床队列、国自然基金、英文原题 SCI 与中华论著。'),

  // 11. public-civil (4 distinct archetypes)
  t('fg_167_cn_civil_xuandiao', '名校选调生定向报考专版', 'CN Selected Graduates Civil Service', 'civic-formal', '#1E3A5F', 'zhSerif', 'zh', 'cn', 'public-civil', 'public-sector', 'general-ops', 'cm', 1, 'a4', 'standard', 94, '高正清', ['选调生', '中共党员', '政务庄重', '基层挂职'], '突出党员身份、校级学生骨干、基层政务挂职与多篇调研报告采纳批示。'),
  t('fg_168_cn_civil_gov', '国家/省级公务员综合管理岗', 'CN National/Provincial Civil Servant', 'swiss-minimal', '#1E293B', 'zhSans', 'zh', 'cn', 'public-civil', 'public-sector', 'general-ops', 'pf', 1, 'a4', 'standard', 91, '段敏行', ['公务员', '综合管理', '瑞士极简', '公文写作'], '平实严谨、无花哨装饰，清晰呈现学历学位、政治面貌、公文起草与政务实习。'),
  t('fg_169_cn_civil_institution', '事业单位综合与科研文职岗', 'CN Public Institution Specialist', 'split-header-card', '#0F4C81', 'zhSans', 'zh', 'cn', 'public-civil', 'public-sector', 'general-ops', 'cf', 1, 'a4', 'standard', 90, '常思安', ['事业单位', '文字综合', '商务名片', '规范严谨'], '面向高校行政、科研院所与文化场馆事业编，强调规范执行与材料编纂实绩。'),
  t('fg_170_cn_civil_party_office', '国企党务与办公室文秘专版', 'CN SOE Party & Executive Office', 'scholar-clean', '#8B1E24', 'zhSerif', 'zh', 'cn', 'public-civil', 'public-sector', 'general-ops', 'pm', 1, 'a4', 'standard', 88, '周立诚', ['党务文秘', '政务庄重', '学术清雅', '讲话稿编纂'], '深红雅致线条，突出党建统筹、会务保障、年度工作报告与宣传内刊供稿成果。'),

  // 12. public-soe-bank (+2 distinct archetypes -> 4 total)
  t('fg_171_cn_soe_grid_energy', '国家电网与五大发电央企专版', 'CN State Grid & Energy SOE', 'executive-banner', '#0F4C81', 'zhSans', 'zh', 'cn', 'public-soe-bank', 'public-sector', 'engineering', 'cm', 1, 'a4', 'standard', 91, '赵明轩', ['国家电网', '能源央企', '高管通栏', '注册电气'], '突出电力系统专业背景、变电调度实习、安全零事故与党员/国奖背书。'),
  t('fg_172_cn_soe_aerospace', '军工航天与重点研究院所专版', 'CN Aerospace & Defense Institute', 'dense-pro', '#1E3A5F', 'zhSans', 'zh', 'cn', 'public-soe-bank', 'public-sector', 'engineering', 'tm', 1, 'a4', 'compact', 89, '岳志成', ['军工航天', '科研院所', '高密度干货', '保密规范'], '脱敏合规表达大型型号研发/测试/仿真贡献，突出高可靠性与长期稳定交付。'),

  // 13. public-craft (5 distinct archetypes — authentic blue-collar & industrial technicians)
  t('fg_173_cn_craft_cnc', 'CNC 五轴数控编程与加工技师', 'CN 5-Axis CNC Machinist', 'craft-practical', '#1E3A5F', 'zhSans', 'zh', 'cn', 'public-craft', 'trade-freelance', 'engineering', 'wk', 1, 'a4', 'standard', 91, '刘建国', ['CNC 数控', '发那科/西门子', '实操高亮', '精度保障'], '朴实直观无黑话，直接亮出 FANUC/西门子 840D、UG 编程、首件合格率与换模提速。'),
  t('fg_174_cn_craft_plc', 'PLC 自动化与设备运维技师', 'CN PLC & Factory Maintenance Tech', 'blueprint-spec', '#0F4C81', 'zhSans', 'zh', 'cn', 'public-craft', 'trade-freelance', 'engineering', 'wk', 1, 'a4', 'standard', 90, '王铁柱', ['PLC 运维', '西门子 S7', '蓝图规格', 'MTTR 降幅'], '突出西门子/三菱 PLC 排故、伺服变频调试、OEE 提升与 MTTR 故障修复提速。'),
  t('fg_175_cn_craft_electrician', '高压电工与工厂配电技师', 'CN High-Voltage Electrician', 'sidebar-accent', '#B45309', 'zhSans', 'zh', 'cn', 'public-craft', 'trade-freelance', 'engineering', 'wk', 1, 'a4', 'standard', 89, '张德海', ['高压电工证', '10kV 配电', '左侧色带', '零事故'], '应急部高压/低压电工证置顶，用接地气的一线老师傅口吻呈现变配电倒闸、停电挂牌检修与节电改造成果。'),
  t('fg_176_cn_craft_ev_repair', '新能源汽车三电维修高级技师', 'CN EV Battery & Drive Technician', 'dense-pro', '#0F766E', 'zhSans', 'zh', 'cn', 'public-craft', 'trade-freelance', 'engineering', 'wk', 1, 'a4', 'standard', 89, '李志勇', ['新能源汽修', '三电排故', '高密度干货', '一次修复率'], '低压电工证 + 三电高压安全资质置顶，突出示波器诊断、一次修复率 97%+ 与低返修。'),
  t('fg_177_cn_craft_welder_lead', '特种焊接与智能产线班组长', 'CN Certified Welder & Line Leader', 'craft-practical', '#334155', 'zhSans', 'zh', 'cn', 'public-craft', 'trade-freelance', 'engineering', 'wk', 1, 'a4', 'standard', 87, '孙大勇', ['焊接操作证', '产线班组长', '实操高亮', '5S/TPM'], '熔化焊接证 + 叉车证置顶，用良品率 FPY、带教徒弟人数与 1,400+ 天零工伤说话。'),

  // 14. global-overseas-study (4 distinct archetypes — US/UK/HK/SG/EU Master)
  t('fg_178_en_master_cs_us', '美国计算机硕士留学申请', 'US MSCS Graduate Application', 'silicon-mono', '#1E3A5F', 'enSans', 'en', 'us', 'global-overseas-study', 'overseas', 'tech-ai', null, 1, 'letter', 'compact', 93, 'Yichen Wang', ['美国留学', 'MSCS 申请', 'US Letter', 'ATS 无照'], 'US Letter one-page graduate admissions resume for top MSCS programs with GPA/GRE & research.'),
  t('fg_179_en_master_fin_uk', '英港新金融商科硕士申请', 'UK/HK/SG Master in Finance', 'ivy-classic', '#18181B', 'enSerif', 'en', 'eu', 'global-overseas-study', 'overseas', 'finance-biz', null, 1, 'a4', 'airy', 92, 'Zihan Li', ['英港新留学', '金融硕士', 'A4 学术', 'GMAT/IELTS'], 'A4 classical serif admissions resume for UK, Hong Kong, and Singapore MFin/MiM programs.'),
  t('fg_180_en_master_ds_eu', '欧美数据科学硕士留学申请', 'Global MS Data Science Application', 'scholar-clean', '#0072E5', 'enSans', 'en', 'us', 'global-overseas-study', 'overseas', 'product-data', null, 1, 'letter', 'standard', 90, 'Siyuan Zhou', ['数据科学留学', '海外硕士', 'US Letter', '定量科研'], 'Clean academic graduate application resume showcasing quantitative coursework, modeling and internships.'),

  // 15. Japanese Pure Language (ja, 8 templates — all global-japan, 6× 2-page Shokumu + 2× 1-page Rirekisho)
  t('fg_181_ja_shokumu_swe', '日企 IT 后端职务经历书（2 页纯日语）', 'JP Shokumu Backend Engineer (2-Page)', 'jp-shokumu', '#1E3A5F', 'jaSans', 'ja', 'jp', 'global-japan', 'overseas', 'tech-ai', null, 2, 'a4', 'standard', 95, '佐藤 健太', ['日企职务经历书', '2 页满页', 'IT バックエンド', '純日本語'], '日本 IT 企業向け逆編年体職務経歴書（2 ページ）。職務要約・スキルマトリクス・自己PRを完備。'),
  t('fg_182_ja_shokumu_pm', '日企产品经理职务经历书（2 页纯日语）', 'JP Shokumu Product Manager (2-Page)', 'swiss-minimal', '#0072E5', 'jaSans', 'ja', 'jp', 'global-japan', 'overseas', 'product-data', null, 2, 'a4', 'standard', 92, '高橋 美咲', ['日企 PM', '2 页满页', '職務経歴書', 'SaaS'], 'BtoB SaaS・WebサービスのPdM向け2ページ職務経歴書。改善指標と部門横断推進を明記。'),
  t('fg_183_ja_shokumu_shosha', '日本综合商社营业职务经历书（2 页）', 'JP Shokumu Trading & Sales (2-Page)', 'civic-formal', '#1E293B', 'jaSans', 'ja', 'jp', 'global-japan', 'overseas', 'general-ops', null, 2, 'a4', 'compact', 91, '田中 翔太', ['日企商社', '法人営業', '2 页满页', '職務経歴書'], '日系商社・メーカー法人営業向け職務経歴書。担当顧客規模・売上達成率・改善提案を詳述。'),
  t('fg_184_ja_shokumu_mfg', '日企汽车与机械设计职务经历书（2 页）', 'JP Shokumu Automotive Engineer (2-Page)', 'blueprint-spec', '#0F4C81', 'jaSans', 'ja', 'jp', 'global-japan', 'overseas', 'engineering', null, 2, 'a4', 'standard', 90, '中村 大輔', ['日企制造', '機械設計', '2 页满页', 'KAIZEN'], '日系自動車・精密機器メーカー向け技術職職務経歴書。CAD/CAE・量産立上げ・品質改善を網羅。'),
  t('fg_185_ja_shokumu_finance', '日企金融财会与咨询职务经历书（2 页）', 'JP Shokumu Finance & Consulting (2-Page)', 'ivy-classic', '#1E3A5F', 'jaSans', 'ja', 'jp', 'global-japan', 'overseas', 'finance-biz', null, 2, 'a4', 'standard', 89, '小林 彩花', ['日企金融', '経理財務', '2 页满页', '簿記/TOEIC'], '日系金融機関・事業会社経理財務向けの端正な2ページ職務経歴書。IFRS・予算管理実績を記載。'),
  t('fg_186_ja_shokumu_bridge', '对日桥梁工程师 BrSE 职务经历书（2 页）', 'JP Shokumu Bridge SE (2-Page)', 'atelier-rail', '#0F766E', 'jaSans', 'ja', 'jp', 'global-japan', 'overseas', 'tech-ai', null, 2, 'a4', 'standard', 91, '渡辺 隆之', ['对日 BrSE', 'JLPT N1', '2 页满页', '要件定義'], '日本顧客向けオフショア・ブリッジSE専用2ページ職務経歴書。要件定義から受入品質管理まで詳述。'),
  t('fg_187_ja_rirekisho_shinsotsu', '日企新卒校招标准履历书（1 页纯日语）', 'JP Rirekisho New Grad (1-Page)', 'jp-shokumu', '#18181B', 'jaSans', 'ja', 'jp', 'global-japan', 'campus-intern', 'general-ops', 'cf', 1, 'a4', 'standard', 92, '山本 結衣', ['日企履历书', '新卒採用', '厚生労働省様式例準拠', '純日本語'], '日本企業の新卒・第二新卒採用向け厚生労働省履歴書様式例準拠A4履歴書。学歴昇順・資格・志望動機・本人希望欄を網羅。'),
  t('fg_188_ja_rirekisho_tenshoku', '日企中途社招标准履历书（1 页纯日语）', 'JP Rirekisho Mid-Career (1-Page)', 'jp-shokumu', '#334155', 'jaSans', 'ja', 'jp', 'global-japan', 'overseas', 'general-ops', 'pm', 1, 'a4', 'compact', 90, '伊藤 悠真', ['日企履历书', '中途転職', 'A4 標準', '純日本語'], '中途採用向け厚生労働省様式準拠A4履歴書。職務経歴書と対になる基本情報・職歴一覧を綺麗に整理。'),

  // 16. Korean Pure Language (ko, 6 templates — Korean tech, game, semi, PM, beauty/brand, global BD)
  t('fg_189_ko_backend_swe', '韩企后端研发工程师简历（纯韩语）', 'KR Backend Software Engineer', 'silicon-mono', '#0072E5', 'koSans', 'ko', 'kr', 'global-eu-apac', 'overseas', 'tech-ai', null, 1, 'a4', 'compact', 92, '김민준', ['韩企研发', '백엔드', '블라인드 무사진', 'Spring/Kafka'], '판교·원티드 블라인드 채용 기준에 맞춘 무사진 한국어 백엔드 개발자 이력서. 문제-의사결정-수치 중심 구성.'),
  t('fg_190_ko_game_client', '韩企游戏客户端研发简历（纯韩语）', 'KR Game Client Engineer', 'obsidian-geek', '#7C3AED', 'koSans', 'ko', 'kr', 'global-eu-apac', 'overseas', 'tech-ai', null, 1, 'a4', 'compact', 90, '박서준', ['韩企游戏', 'Unity/UE5', '순수 한국어', '최적화'], '한국 대형 게임사(넥슨·크래프톤 등) 지원용 게임 클라이언트 개발자 이력서.'),
  t('fg_191_ko_semiconductor', '韩企半导体工艺与芯片工程（纯韩语）', 'KR Semiconductor Process Engineer', 'blueprint-spec', '#1D4ED8', 'koSans', 'ko', 'kr', 'global-eu-apac', 'overseas', 'engineering', 'tm', 1, 'a4', 'standard', 91, '이도현', ['韩企半导体', '공정/설계', '순수 한국어', '수율 개선'], '삼성·SK하이닉스 등 한국 반도체·디스플레이 기업 지원용 공정·소자 엔지니어 이력서.'),
  t('fg_192_ko_product_growth', '韩企产品经理与增长运营（纯韩语）', 'KR Product Manager & Growth', 'metro-ribbon', '#0F766E', 'koSans', 'ko', 'kr', 'global-eu-apac', 'overseas', 'product-data', 'tf', 1, 'a4', 'standard', 90, '최지우', ['韩企 PM', '프로덕트', '순수 한국어', '그로스 지표'], '플랫폼·커머스 서비스 기획자(PM/PO)를 위한 데이터 기반 한국어 이력서.'),
  t('fg_193_ko_brand_marketing', '韩企美妆快消品牌市场（纯韩语）', 'KR Brand & Beauty Marketing', 'editorial-serif', '#C93312', 'koSans', 'ko', 'kr', 'global-eu-apac', 'overseas', 'design-media', 'cr', 1, 'a4', 'standard', 89, '정서연', ['韩企快消', '브랜드 마케팅', '순수 한국어', 'K-Beauty'], '화장품·소비재 글로벌 브랜드 마케터를 위한 세련된 한국어 이력서.'),
  t('fg_194_ko_global_biz', '中韩跨境商务拓展经历书（2 页纯韩语）', 'KR Global Business Dev (2-Page)', 'executive-banner', '#1E3A5F', 'koSans', 'ko', 'kr', 'global-eu-apac', 'overseas', 'general-ops', 'pf', 2, 'a4', 'standard', 90, '한수빈', ['韩企商务', '경력기술서', '2 页满页', '순수 한국어'], '재중 한국 대기업 및 글로벌 사업개발 시니어 직군용 2페이지 상세 경력기술서.'),

  // 17. German Pure Language (de, 3 templates — Automotive, Software, Master Study)
  t('fg_195_de_automotive_eng', '德企汽车与机械工程简历（纯德语）', 'DE Automotive & Mechanical Lebenslauf', 'swiss-minimal', '#1E3A5F', 'euSans', 'de', 'de', 'global-eu-apac', 'overseas', 'engineering', 'eum', 1, 'a4', 'compact', 91, 'Lukas Weber', ['德企汽车', 'Lebenslauf', '纯德语', 'Maschinenbau'], 'Antichronologischer deutscher Lebenslauf für Automobil- und Maschinenbauingenieure.'),
  t('fg_196_de_software_eng', '德企软件与云平台研发简历（纯德语）', 'DE Software Engineer Lebenslauf', 'silicon-mono', '#0072E5', 'euSans', 'de', 'de', 'global-eu-apac', 'overseas', 'tech-ai', null, 1, 'a4', 'compact', 90, 'Anna Hoffmann', ['德企研发', 'Softwareentwickler', '纯德语', 'A4 德标'], 'Strukturierter deutscher IT-Lebenslauf für Backend-, Cloud- und KI-Entwicklung.'),
  t('fg_197_de_master_study', '德国高校硕士留学申请简历（纯德语）', 'DE Master Admissions Lebenslauf', 'academic-latex', '#18181B', 'euSerif', 'de', 'de', 'global-overseas-study', 'overseas', 'engineering', null, 1, 'a4', 'airy', 89, 'Maximilian Schneider', ['德国留学', 'Masterstudium', '纯德语', 'TU9 申请'], 'Akademischer Lebenslauf für die Bewerbung an deutschen Universitäten (TU9 / RWTH / TUM).'),

  // 18. French Pure Language (fr, 3 templates — Luxury Brand, Finance/Audit, Data/AI Engineer)
  t('fg_198_fr_luxury_brand', '法企奢侈品与品牌战略简历（纯法语）', 'FR Luxury & Brand Strategy CV', 'editorial-serif', '#18181B', 'euSerif', 'fr', 'fr', 'global-eu-apac', 'overseas', 'design-media', 'euf', 1, 'a4', 'airy', 91, 'Camille Moreau', ['法企奢侈品', 'Marketing Luxe', '纯法语', 'A4 法标'], 'CV français élégant dédié aux maisons de luxe, marketing stratégique et retail international.'),
  t('fg_199_fr_finance_audit', '法企金融审计与咨询简历（纯法语）', 'FR Finance & Audit CV', 'ivy-classic', '#1E3A5F', 'euSerif', 'fr', 'fr', 'global-eu-apac', 'overseas', 'finance-biz', null, 1, 'a4', 'standard', 90, 'Antoine Lefèvre', ['法企金融', 'Audit & M&A', '纯法语', 'Grande École'], 'CV français structuré pour la banque d’investissement, l’audit et le conseil en stratégie.'),
  t('fg_200_fr_ingenieur_data', '法企数据与人工智能工程师（纯法语）', 'FR Data & AI Engineer CV', 'atelier-rail', '#0072E5', 'euSans', 'fr', 'fr', 'global-eu-apac', 'overseas', 'tech-ai', null, 1, 'a4', 'compact', 90, 'Chloé Bernard', ['法企数据 AI', 'Ingénieur IA', '纯法语', 'A4 法标'], 'CV français moderne pour ingénieurs Data, Machine Learning et Cloud en entreprise internationale.'),

  // =========================================================================
  // WAVE E: Multi-Layout Structural & Regional Native Expansion (fg_201 .. fg_240) — 40 Templates
  // True Dark/Tint Left Sidebars · Right Rail · Full-Bleed Banner + Split Grid · Swiss Marginalia
  // Editorial Magazine · Visual Timeline Rail · Bento Card Grid · JIS Rirekisho · KR Table · DE DIN · FR Moderne
  // =========================================================================

  // E1. Chinese Multi-Layout Diversity (12 templates: fg_201 .. fg_212)
  t('fg_201_cn_sidebar_dark_tech', '深色左栏全栈研发专家', 'CN Dark Sidebar Full-Stack SWE', 'sidebar-dark-left', '#1E3A5F', 'zhSans', 'zh', 'cn', 'social-standard', 'social', 'tech-ai', 'tm', 1, 'a4', 'compact', 100, '沈砚池', ['双栏侧边栏', '深色左栏', '全栈研发', '社招'], '真双栏深海蓝左侧栏版式，左侧聚合头像、联系方式、技术栈与教育，右侧聚焦高密度项目与战绩。'),
  t('fg_202_cn_sidebar_dark_ai', '深色左栏大模型算法工程师', 'CN Dark Sidebar LLM Algorithm', 'sidebar-dark-left', '#312E81', 'zhSans', 'zh', 'cn', 'social-standard', 'social', 'tech-ai', 'tf', 1, 'a4', 'compact', 98, '江清洛', ['双栏侧边栏', '大模型算法', '深靛左栏', 'AI 研发'], '深靛蓝满高左侧栏配纯净白底右侧经历，适合大模型、多模态与推荐算法岗快速突出核心技术栈。'),
  t('fg_203_cn_sidebar_tint_pm', '浅色左栏资深产品经理', 'CN Tinted Sidebar Senior PM', 'sidebar-tint-left', '#0F4C81', 'zhSans', 'zh', 'cn', 'social-standard', 'social', 'product-data', 'tf', 1, 'a4', 'compact', 99, '顾明舒', ['双栏侧边栏', '浅色左栏', '资深产品', '指标闭环'], '柔和浅蓝左栏配极细竖线分隔，清晰区分个人能力雷达与右侧业务增长复盘，清爽耐看。'),
  t('fg_204_cn_sidebar_tint_design', '浅色左栏体验设计师', 'CN Tinted Sidebar UX Designer', 'sidebar-tint-left', '#0F766E', 'zhSans', 'zh', 'cn', 'creative-portfolio', 'social', 'design-media', 'cr', 1, 'a4', 'standard', 96, '洛书音', ['双栏侧边栏', 'UX 体验设计', '松石左栏', '作品集'], '清透松石浅左栏配作品集与设计工具清单，右侧完整呈现体验改版指标与设计系统沉淀。'),
  t('fg_205_cn_sidebar_right_consult', '右栏双拼战略与商业分析', 'CN Right Rail Strategy & BA', 'sidebar-right-rail', '#1E293B', 'zhSans', 'zh', 'cn', 'social-standard', 'social', 'finance-biz', 'pm', 1, 'a4', 'compact', 97, '程致谦', ['右侧边栏', '战略咨询', '商业分析', '双栏版式'], '左主右辅双栏格局：左侧黄金视觉区直陈战略项目与经营影响，右侧整齐汇总资质、教育与工具。'),
  t('fg_206_cn_sidebar_right_ops', '右栏双拼增长与商业运营', 'CN Right Rail Growth & Ops', 'sidebar-right-rail', '#C2410C', 'zhSans', 'zh', 'cn', 'social-standard', 'social', 'product-data', 'pf', 1, 'a4', 'compact', 95, '夏知微', ['右侧边栏', '用户增长', '全域运营', '双栏版式'], '暖琥珀右栏双拼版式，左侧放大增长战役与 GMV 转化实绩，右侧收纳渠道技能与核心荣誉。'),
  t('fg_207_cn_banner_split_exec', '通栏分栏技术总监与负责人', 'CN Banner Split Tech Director', 'banner-split-body', '#0F4C81', 'zhSans', 'zh', 'cn', 'social-senior', 'executive', 'tech-ai', 'em', 1, 'a4', 'compact', 98, '谢怀安', ['通栏分栏', '技术总监', '双列网格', '高管一页'], '满幅深色顶部通栏配下方 65/35 不对称双栏主体，一页高效呈现团队规模、架构成果与核心背书。'),
  t('fg_208_cn_swiss_marginalia_arch', '瑞士左栏格建筑与空间设计', 'CN Swiss Marginalia Architect', 'swiss-marginalia', '#18181B', 'zhSans', 'zh', 'cn', 'creative-portfolio', 'social', 'design-media', 'pm', 1, 'a4', 'standard', 95, '季临川', ['瑞士分栏格', '建筑空间', '左栏标题', '极简建筑'], '经典瑞士网格左栏标题版式：左侧固定窄列标注模块名，右侧统一左对齐展开项目与竞赛履历。'),
  t('fg_209_cn_editorial_brand', '杂志编辑分栏品牌内容总监', 'CN Editorial Magazine Brand Lead', 'editorial-magazine', '#7C2D12', 'zhMixed', 'zh', 'cn', 'creative-portfolio', 'social', 'design-media', 'cr', 1, 'a4', 'standard', 95, '苏沐瑶', ['杂志分栏', '品牌总监', '编辑衬线', '创意画刊'], '米白暖调左侧栏配衬线大字报头，呈现独立出版物般的品牌审美，适配品牌、公关与创意岗。'),
  t('fg_210_cn_timeline_rail_swe', '时间轴纵贯资深后端研发', 'CN Timeline Rail Senior Backend', 'timeline-rail', '#0072E5', 'zhSans', 'zh', 'cn', 'social-standard', 'social', 'tech-ai', 'tm', 1, 'a4', 'compact', 96, '魏景辰', ['纵贯时间轴', '后端研发', '胶囊时间标', '社招'], '左侧清晰时间轴节点线配合右侧胶囊时间标签，让每一段职级跃迁与架构攻坚一目了然。'),
  t('fg_211_cn_bento_card_campus', '模块卡片校招应届算法研发', 'CN Bento Card Campus AI Grad', 'cn-bento-card', '#126CE0', 'zhSans', 'zh', 'cn', 'campus-grad', 'campus-intern', 'tech-ai', 'cm', 1, 'a4', 'compact', 99, '温景珩', ['卡片模块化', '校招应届', '底部双栏', 'AI 算法'], '现代互联网风轻卡片模块布局，教育与实习分层清晰，底部「专业技能 / 竞赛荣誉」并排双卡饱满收口。'),
  t('fg_212_cn_bento_card_pm', '模块卡片校招产品与商业分析', 'CN Bento Card Campus Product', 'cn-bento-card', '#0F766E', 'zhSans', 'zh', 'cn', 'campus-grad', 'campus-intern', 'product-data', 'cf', 1, 'a4', 'compact', 97, '林舒禾', ['卡片模块化', '产品校招', '底部双栏', '清透留白'], '清新松石色模块化卡片版式，用清晰的卡片边界与底部双栏网格快速呈现产品实习与校园闭环项目。'),

  // E2. Global English Multi-Layout Diversity (10 templates: fg_213 .. fg_222)
  t('fg_213_en_sidebar_dark_swe', '深色左栏英文全栈研发（北美）', 'EN Dark Sidebar Full-Stack SWE', 'sidebar-dark-left', '#1E3A5F', 'enSans', 'en', 'us', 'global-us-uk', 'overseas', 'tech-ai', null, 1, 'letter', 'compact', 96, 'Owen Gallagher', ['Left Sidebar', 'US Letter', 'Full-Stack SWE', 'Photo-Free'], 'Full-height deep navy left sidebar English US Letter resume with crisp skills rail and impact-first main column.'),
  t('fg_214_en_sidebar_tint_pm', '浅色左栏英文产品负责人（欧美）', 'EN Tinted Sidebar Product Lead', 'sidebar-tint-left', '#0F766E', 'enSans', 'en', 'eu', 'global-eu-apac', 'overseas', 'product-data', null, 1, 'a4', 'compact', 95, 'Clara Lindholm', ['Left Sidebar', 'Product Lead', 'EU/UK A4', 'Clean Split'], 'Scandinavian-inspired soft-tinted left sidebar A4 resume balancing product strategy metrics with crisp competency summary.'),
  t('fg_215_en_sidebar_right_data', '右栏双拼英文数据科学专家', 'EN Right Rail Data Science Lead', 'sidebar-right-rail', '#1D4ED8', 'enSans', 'en', 'us', 'global-us-uk', 'overseas', 'product-data', null, 1, 'letter', 'compact', 95, 'Trevor Nguyen', ['Right Sidebar', 'Data Science', 'US Letter', 'Photo-Free'], 'Two-column right-rail US Letter resume putting experimentation & ML impact on the prime left and stack/education on the right.'),
  t('fg_216_en_banner_split_exec', '通栏分栏英文业务总监（北美）', 'EN Banner Split VP & Director', 'banner-split-body', '#1E293B', 'enSans', 'en', 'us', 'global-us-uk', 'executive', 'finance-biz', null, 1, 'letter', 'compact', 95, 'Rebecca Vance', ['Banner + Split', 'VP / Director', 'US Letter', 'Executive'], 'Full-bleed dark executive header banner paired with a 65/35 asymmetric two-column body for senior P&L and strategy leaders.'),
  t('fg_217_en_banner_split_eng', '通栏分栏英文云平台技术负责人', 'EN Banner Split Staff Eng Lead', 'banner-split-body', '#0F4C81', 'enSans', 'en', 'global', 'global-eu-apac', 'overseas', 'tech-ai', null, 1, 'a4', 'compact', 94, 'Simon Lindstrom', ['Banner + Split', 'Staff Engineer', 'A4 Global', 'Cloud Arch'], 'Commanding slate-blue top banner with asymmetric two-column split body for global engineering leads and principal architects.'),
  t('fg_218_en_swiss_marginalia_uk', '瑞士左栏格英文伦敦架构与设计', 'EN Swiss Marginalia Grid (UK/EU)', 'swiss-marginalia', '#18181B', 'enSans', 'en', 'eu', 'global-eu-apac', 'overseas', 'design-media', null, 1, 'a4', 'standard', 95, 'Arthur Pendelton', ['Swiss Grid', 'Marginalia', 'UK/EU A4', 'Minimalist'], 'Authentic Swiss International Style two-column marginalia layout with uppercase left section labels and razor-sharp alignment.'),
  t('fg_219_en_editorial_creative', '杂志编辑分栏英文创意总监', 'EN Editorial Magazine Creative Lead', 'editorial-magazine', '#9A3412', 'enEditorial', 'en', 'eu', 'creative-portfolio', 'overseas', 'design-media', null, 1, 'a4', 'standard', 94, 'Margot Bellamy', ['Editorial Split', 'Creative Dir', 'Serif Masthead', 'A4 Global'], 'Warm ivory asymmetric editorial spread crafted for brand directors, creative strategists and editorial designers.'),
  t('fg_220_en_timeline_consulting', '时间轴纵贯英文气候科技与能源战略顾问', 'EN Timeline Rail Climate Tech Strategy Consultant', 'timeline-rail', '#0F4C81', 'enSans', 'en', 'us', 'global-us-uk', 'overseas', 'finance-biz', null, 1, 'letter', 'compact', 95, 'Malcolm Donovan', ['Timeline Rail', 'Climate Strategy', 'Energy Transition', 'US Letter'], 'Structured chronological timeline spine crafted for climate-tech, grid decarbonization, and energy-transition strategy consultants.'),
  t('fg_221_en_bento_startup', '模块卡片英文初创全栈产品研发', 'EN Bento Card Startup Engineer', 'cn-bento-card', '#2563EB', 'enSans', 'en', 'us', 'global-us-uk', 'overseas', 'tech-ai', null, 1, 'letter', 'compact', 94, 'Jordan Patel', ['Bento Cards', 'Startup SWE', 'US Letter', 'Modern Grid'], 'Clean modular card resume with subtle bordered panels and side-by-side bottom bento cards for fast-moving startup roles.'),
  t('fg_222_en_sidebar_dark_uk_ux', '深色左栏英文英欧无照 UX 设计主管', 'EN Dark Sidebar UK/EU UX Design Lead', 'sidebar-dark-left', '#0F766E', 'enSans', 'en', 'eu', 'global-eu-apac', 'overseas', 'design-media', null, 1, 'a4', 'compact', 95, 'Eleanor Pritchard', ['Dark Sidebar', 'UX Design Lead', 'UK A4', 'Photo-Free'], 'Deep emerald-slate left sidebar UK/EU A4 resume (photo-free for UK compliance), with research toolkit rail and clean WCAG AA design-system metrics.'),

  // E3. Japanese & Korean Regional Native Layouts (10 templates: fg_223 .. fg_232)
  t('fg_223_ja_rirekisho_jis_grad', '日企标准框线厚劳省新卒履历书', 'JP MHLW Standard Rirekisho (New Grad)', 'jp-rirekisho-grid', '#18181B', 'jaSans', 'ja', 'jp', 'global-japan', 'campus-intern', 'general-ops', 'cm', 1, 'a4', 'standard', 98, '鈴木 陽向', ['厚生労働省履歴書様式例準拠', '框线表格', '新卒採用', '純日本語'], '日本の新卒採用で標準的に用いられる厚生労働省履歴書様式例準拠の罫線グリッド履歴書。証明写真枠・学歴職歴表・志望動機を端正に配置。'),
  t('fg_224_ja_rirekisho_jis_mid', '日企标准框线厚劳省中途履历书', 'JP MHLW Standard Rirekisho (Mid-Career)', 'jp-rirekisho-grid', '#1E3A5F', 'jaSans', 'ja', 'jp', 'global-japan', 'overseas', 'general-ops', 'pf', 1, 'a4', 'standard', 97, '松本 紗季', ['厚生労働省履歴書様式例準拠', '中途転職', '框线表格', '純日本語'], '中途採用の書類選考にそのまま提出できる厚生労働省履歴書様式例準拠の罫線テーブル履歴書。職歴・免許資格・本人希望欄を完備。'),
  t('fg_225_ja_rirekisho_jis_it', '日企标准框线厚劳省 IT 履历书', 'JP MHLW Standard Rirekisho (IT Eng)', 'jp-rirekisho-grid', '#0F4C81', 'jaSans', 'ja', 'jp', 'global-japan', 'overseas', 'tech-ai', 'tm', 1, 'a4', 'standard', 96, '森田 悠斗', ['厚生労働省履歴書様式例準拠', 'IT 技術職', '框线表格', '純日本語'], 'SIer・自社開発企業向けIT技術職の厚生労働省履歴書様式例準拠罫線履歴書。保有資格テーブルと技術特技欄を明快に整理。'),
  t('fg_226_ja_sidebar_modern_ux', '日本现代浅左栏 UI/UX 设计师', 'JP Modern Sidebar UI/UX Designer', 'sidebar-tint-left', '#0F766E', 'jaSans', 'ja', 'jp', 'global-japan', 'overseas', 'design-media', 'cr', 1, 'a4', 'compact', 95, '清水 凛花', ['日本左栏', 'UI/UX', 'Web 系企業', '純日本語'], '日本のWeb・スタートアップ企業に好まれる2カラム左サイドバー形式のクリエイティブ職務経歴サマリー。'),
  t('fg_227_ja_banner_split_gaishi', '日本外资系通栏分栏技术经理', 'JP Gaishi Banner Split Eng Manager', 'banner-split-body', '#1E3A5F', 'jaSans', 'ja', 'jp', 'global-japan', 'overseas', 'tech-ai', 'em', 1, 'a4', 'compact', 95, '藤本 誠一', ['外資系日本', '通栏分栏', 'EM / テック', '純日本語'], '外資系IT・日系グローバル企業向けのモダンなトップバナー＋2カラム構成。英語力と組織マネジメント実績を1枚で訴求。'),
  t('fg_228_ja_timeline_consultant', '日本时间轴战略咨询职务履历', 'JP Timeline Rail Strategy Consultant', 'timeline-rail', '#0F4C81', 'jaSans', 'ja', 'jp', 'global-japan', 'overseas', 'finance-biz', 'pm', 1, 'a4', 'compact', 94, '井上 拓海', ['日本时间轴', '戦略コンサル', '職務サマリー', '純日本語'], '時系列ラインで昇進・担当案件の進化を視覚化したコンサルティング・経営企画向け日本語レジュメ。'),
  t('fg_229_ko_profile_table_swe', '韩企表格式左照全栈开发简历', 'KR Structured Table Full-Stack SWE', 'kr-profile-table', '#0F4C81', 'koSans', 'ko', 'kr', 'global-eu-apac', 'overseas', 'tech-ai', 'tm', 1, 'a4', 'compact', 97, '강현우', ['韩企表格', '左照版式', '풀스택', '순수 한국어'], '한국 대기업·IT 기업에 익숙한 좌측 증명사진＋핵심 역량 요약 테이블 구조의 한국어 개발자 이력서.'),
  t('fg_230_ko_profile_table_corp', '韩企表格式经营企划与财务简历', 'KR Structured Table Corp Strategy', 'kr-profile-table', '#1E293B', 'koSans', 'ko', 'kr', 'global-eu-apac', 'overseas', 'finance-biz', 'pf', 1, 'a4', 'compact', 96, '윤지혜', ['韩企表格', '경영기획', '재무전략', '순수 한국어'], '국내 대기업·금융권 서류 전형에 최적화된 인적사항 카드＋경력 요약표 기반 한국어 표준 이력서.'),
  t('fg_231_ko_profile_table_grad', '韩企表格式校招新入职员简历', 'KR Structured Table New Grad', 'kr-profile-table', '#0072E5', 'koSans', 'ko', 'kr', 'global-eu-apac', 'campus-intern', 'general-ops', 'cf', 1, 'a4', 'compact', 95, '송유진', ['应届公招', '신입 공채', '表格式', '순수 한국어'], '한국 신입 공채·인턴 지원용 정통 테이블형 이력서. 학력·어학·자격증·대외활동을 한눈에 정리.'),
  t('fg_232_ko_sidebar_right_design', '韩企现代右栏 UX 产品设计师', 'KR Right Rail UX Product Designer', 'sidebar-right-rail', '#4F46E5', 'koSans', 'ko', 'kr', 'global-eu-apac', 'overseas', 'design-media', null, 1, 'a4', 'compact', 94, '임소연', ['韩企右栏', '프로덕트 디자인', 'UX/UI', '블라인드 무사진'], '블라인드 채용 기준에 맞춘 무사진 2단 한국 스타트업·판교 플랫폼 프로덕트 디자이너 이력서.'),

  // E4. German & French Regional Native Layouts (8 templates: fg_233 .. fg_240)
  t('fg_233_de_lebenslauf_it', '德国 DIN 左栏格云平台架构师', 'DE DIN Grid Cloud & Backend Architect', 'de-lebenslauf-grid', '#1E3A5F', 'euSans', 'de', 'de', 'global-eu-apac', 'overseas', 'tech-ai', 'eum', 1, 'a4', 'compact', 98, 'Jonas Becker', ['DIN Lebenslauf', '德式左栏格', 'Cloud / IT', '纯德语'], 'Klassisch-moderner tabellarischer Lebenslauf nach deutschem DIN-A4-Standard mit linksbündiger Rubrikspalte für IT-Architekten.'),
  t('fg_234_de_lebenslauf_fin', '德国 DIN 左栏格财务审计与控制', 'DE DIN Grid Finance & Controlling', 'de-lebenslauf-grid', '#18181B', 'euSans', 'de', 'de', 'global-eu-apac', 'overseas', 'finance-biz', 'euf', 1, 'a4', 'compact', 97, 'Hannah Krüger', ['DIN Lebenslauf', 'Finance/Audit', '德式左栏格', '纯德语'], 'Klar gegliederter deutscher Lebenslauf für Controlling, Wirtschaftsprüfung und M&A mit prägnanter Zweispaltigkeit.'),
  t('fg_235_de_lebenslauf_eng', '德国 DIN 左栏格工业自动化工程', 'DE DIN Grid Industrial Automation', 'de-lebenslauf-grid', '#0F4C81', 'euSans', 'de', 'de', 'global-eu-apac', 'overseas', 'engineering', 'eum', 1, 'a4', 'compact', 96, 'Felix Zimmermann', ['DIN Lebenslauf', 'Maschinenbau', '德式左栏格', '纯德语'], 'Strukturierter DIN-A4-Lebenslauf für Automatisierungs-, Energie- und Produktionsingenieure im DACH-Raum.'),
  t('fg_236_de_swiss_grid_pm', '德语区瑞士双栏产品经理简历', 'DACH Swiss Grid Product Manager', 'swiss-marginalia', '#0F766E', 'euSans', 'de', 'de', 'global-eu-apac', 'overseas', 'product-data', 'euf', 1, 'a4', 'standard', 95, 'Lea Baumann', ['Swiss Grid', 'DACH Produkt', '瑞士左栏', '纯德语'], 'Schweizer Typografie-Raster für Produktmanager im DACH-Raum mit klarer Marginalspalte und prägnanten KPIs.'),
  t('fg_237_fr_cv_moderne_tech', '法国现代圆照左栏全栈工程师', 'FR Modern Sidebar Full-Stack Dev', 'fr-cv-moderne', '#1E3A5F', 'euSans', 'fr', 'fr', 'global-eu-apac', 'overseas', 'tech-ai', 'eum', 1, 'a4', 'compact', 98, 'Lucas Fontaine', ['CV Moderne', '法式圆照左栏', 'Full-Stack', '纯法语'], 'CV français contemporain à colonne latérale bleu nuit avec photo circulaire, niveaux CECRL et expériences chiffrées.'),
  t('fg_238_fr_cv_moderne_mkt', '法国现代圆照左栏市场营销总监', 'FR Modern Sidebar Brand Marketing', 'fr-cv-moderne', '#7C2D12', 'euSans', 'fr', 'fr', 'global-eu-apac', 'overseas', 'design-media', 'euf', 1, 'a4', 'compact', 97, 'Manon Chevalier', ['CV Moderne', '法式左栏', 'Marketing', '纯法语'], 'CV français moderne bordeaux/terracotta à barre latérale complète pour profils marketing digital, marque et retail.'),
  t('fg_239_fr_cv_moderne_fin', '法国现代圆照左栏投行与金融顾问', 'FR Modern Sidebar Finance Advisor', 'fr-cv-moderne', '#0F5132', 'euSans', 'fr', 'fr', 'global-eu-apac', 'overseas', 'finance-biz', 'eum', 1, 'a4', 'compact', 96, 'Théo Marchand', ['CV Moderne', '法式左栏', 'Finance/M&A', '纯法语'], 'CV français élégant à colonne latérale vert sapin, idéal pour conseil financier, corporate finance et cabinets parisiens.'),
  t('fg_240_fr_editorial_design', '法国杂志分栏创意与艺术指导', 'FR Editorial Magazine Art Director', 'editorial-magazine', '#18181B', 'euSerif', 'fr', 'fr', 'creative-portfolio', 'overseas', 'design-media', 'euf', 1, 'a4', 'standard', 95, 'Léa Delacroix', ['CV Éditorial', '法式杂志分栏', 'Direction Art.', '纯法语'], "Mise en page éditoriale parisienne avec Accroche, Savoir-être, Centres d'intérêt et résultats chiffrés pour directeurs artistiques."),

  // =========================================================================
  // WAVE F: Real-World Commercial Benchmark Wave (fg_241 .. fg_265) — 25 Templates
  // Benchmarked visually against FlowCV · Resume.io · Enhancv · MujiCV (秋风款) · Lebenslauf.de
  // =========================================================================

  // F1. Chinese Commercial Benchmark Templates (9 templates: fg_241 .. fg_249)
  t('fg_241_cn_qiufeng_dark_swe', '深色顶栏纯白双栏后端研发（秋风款）', 'CN Dark Banner Clean Split SWE', 'qiufeng-banner-split', '#18181B', 'zhSans', 'zh', 'cn', 'social-standard', 'social', 'tech-ai', 'tm', 1, 'a4', 'standard', 100, '陆远航', ['深色顶栏双栏', '极细竖线', '后端研发', '透气留白'], '对标国内高人气深色顶栏＋纯白无框 62/38 双栏格局，零厚重卡片，右侧清爽陈列技能与学历。'),
  t('fg_242_cn_qiufeng_emerald_pm', '墨绿顶栏纯白双栏高级产品经理', 'CN Emerald Banner Clean Split PM', 'qiufeng-banner-split', '#0F5132', 'zhSans', 'zh', 'cn', 'social-standard', 'social', 'product-data', 'tf', 1, 'a4', 'standard', 99, '顾思齐', ['墨绿顶栏', '纯白双栏', '产品经理', '细线技能'], '深森墨绿通栏配纯白极细竖线双栏，细下划线技能词与结构化专长标签让一页履历通透高级。'),
  t('fg_243_cn_halftone_brand', '半页暖沙色块品牌与增长总监', 'CN Half-Tone Warm Sand Brand Lead', 'halftone-sand-split', '#9A3412', 'zhMixed', 'zh', 'cn', 'creative-portfolio', 'social', 'design-media', 'cr', 1, 'a4', 'standard', 98, '林栖月', ['半页暖色块', '品牌增长', '高辨识度', '暖沙配色'], '上半页暖沙色块包裹头像、导语与核心技能，下半页切回纯净白底展开高光履历，极富视觉记忆点。'),
  t('fg_244_cn_authority_frame_exec', '建筑细框线战略与投融资经理', 'CN Architectural Frame Strategy Lead', 'authority-framed', '#18181B', 'zhSans', 'zh', 'cn', 'social-standard', 'social', 'finance-biz', 'pm', 1, 'a4', 'standard', 98, '秦知越', ['建筑外框线', '瑞士左栏', '战略投融资', '极简权威'], '整页 1.5px 精致内缩画框配超大字号报头与瑞士左栏格，专为战略、投行与咨询精英打造。'),
  t('fg_245_cn_industrial_nameplate', '黑框铭牌暖米左栏商业运营', 'CN Boxed Nameplate Cream-Rail Ops', 'industrial-nameplate', '#1E293B', 'zhSans', 'zh', 'cn', 'social-standard', 'social', 'general-ops', 'pf', 1, 'a4', 'standard', 97, '沈清言', ['居中黑框铭牌', '暖米左栏', '结构化技能', '商业运营'], '顶部居中粗框铭牌配左侧暖米色资料与结构化技能栏，兼顾设计感与清晰业务指标阅读体验。'),
  t('fg_246_cn_dark_right_architect', '深海蓝右侧栏资深架构师', 'CN Deep Navy Right Sidebar Architect', 'dark-right-elegant', '#1E3A5F', 'zhSans', 'zh', 'cn', 'social-senior', 'executive', 'tech-ai', 'em', 1, 'a4', 'standard', 99, '贺长风', ['深色右侧栏', '架构师', '强对比双栏', '高阶研发'], '左侧纯净白底放大核心架构与业务影响，右侧满高深海蓝栏聚合头像、技术栈矩阵与资质认证。'),
  t('fg_247_cn_diagonal_modern_ux', '斜切角标圆照体验设计师', 'CN Diagonal Wedge UX Designer', 'diagonal-accent-eu', '#0F4C81', 'zhSans', 'zh', 'cn', 'creative-portfolio', 'social', 'design-media', 'cr', 1, 'a4', 'standard', 97, '许知夏', ['斜切角标', '圆照白环', '体验设计', '现代双栏'], '左上斜切几何深色角标衬托白环圆形头像，配清爽灰蓝左侧栏与现代留白右侧作品履历。'),
  t('fg_248_cn_date_left_campus', '左日期栏居中灰带校招研发', 'CN Left-Date Shaded Band Campus SWE', 'date-left-flow', '#0072E5', 'zhSans', 'zh', 'cn', 'campus-grad', 'campus-intern', 'tech-ai', 'cm', 1, 'a4', 'standard', 99, '周明宇', ['左侧日期栏', '居中灰带', '应届校招', '研发工程'], '20/80 左侧日期轴配全宽浅灰居中标题条，时间脉络清晰直观，彻底摆脱密集流水账压迫感。'),
  t('fg_249_cn_double_rule_finance', '投行并购与资本市场双线典范', 'M&A & Capital Markets VP', 'corporate-double-rule', '#1E3A5F', 'zhSerif', 'zh', 'cn', 'social-standard', 'social', 'finance-biz', null, 1, 'a4', 'compact', 97, '方知远', ['上下双细线', '暖象牙纸', '投行并购', '经典无照'], '暖象牙底面配居中衬线报头与上下双细线章节条，端庄克制，专为投行并购、资本市场与私募股权打造。'),

  // F2. Global English Commercial Benchmark Templates (8 templates: fg_250 .. fg_257)
  t('fg_250_en_qiufeng_creative_pm', '深色顶栏纯白双栏英文 PM（北美）', 'EN Dark Banner Clean Split PM', 'qiufeng-banner-split', '#1E3A5F', 'enSans', 'en', 'us', 'global-us-uk', 'overseas', 'product-data', null, 1, 'letter', 'standard', 96, 'Nathan Brooks', ['Dark Banner', 'Clean 62/38 Split', 'US Letter', 'Photo-Free'], 'Full-bleed deep navy top banner over a crisp borderless 62/38 white split with hairline divider and underline skill tags.'),
  t('fg_251_en_halftone_marketing', '半页暖沙色块英文市场负责人', 'EN Half-Tone Warm Sand Marketing', 'halftone-sand-split', '#9A3412', 'enEditorial', 'en', 'eu', 'global-eu-apac', 'overseas', 'design-media', 'euf', 1, 'a4', 'standard', 95, 'Sophie Callahan', ['Half-Tone Top', 'Warm Sand', 'Brand & Growth', 'EU A4'], 'Signature warm-sand upper block framing portrait, lead summary and core skills above a stark white career section.'),
  t('fg_252_en_authority_framed_fin', '建筑细框线英文金融总监（伦敦）', 'EN Framed Architectural Finance Dir', 'authority-framed', '#18181B', 'enSans', 'en', 'eu', 'global-eu-apac', 'executive', 'finance-biz', null, 1, 'a4', 'airy', 95, 'Edward Sterling', ['Framed Page', 'Swiss Grid', 'London Finance', 'A4 Minimal'], 'Crisp 1.5px architectural outer page frame paired with bold uppercase masthead and disciplined Swiss marginalia.'),
  t('fg_253_en_industrial_nameplate', '黑框铭牌暖米左栏英文运营专家', 'EN Boxed Nameplate Cream-Rail Ops', 'industrial-nameplate', '#18181B', 'enSans', 'en', 'us', 'global-us-uk', 'overseas', 'general-ops', null, 1, 'letter', 'standard', 95, 'Bethany Dawson', ['Nameplate Box', 'Cream Sidebar', 'Core Skills', 'US Letter'], 'Centered thick-bordered nameplate above a warm cream left info & structured skills rail paired with clean white experience.'),
  t('fg_254_en_dark_right_elegant', '深海蓝右侧栏英文高级工程师', 'EN Deep Navy Right Sidebar SWE', 'dark-right-elegant', '#1E3A5F', 'enSans', 'en', 'us', 'global-us-uk', 'overseas', 'tech-ai', null, 1, 'letter', 'standard', 95, 'Paul Henderson', ['Dark Right Rail', 'Senior SWE', 'US Letter', 'Photo-Free'], 'High-contrast crisp white left impact column balanced by a full-height deep navy right rail with structured skills and credentials.'),
  t('fg_255_en_diagonal_coral_pm', '斜切几何角标英文产品经理（欧洲）', 'EN Diagonal Wedge Product Manager', 'diagonal-accent-eu', '#0F4C81', 'enSans', 'en', 'eu', 'global-eu-apac', 'overseas', 'product-data', 'eum', 1, 'a4', 'standard', 94, 'Julian Richter', ['Diagonal Wedge', 'Circular Photo', 'EU A4', 'Product Lead'], 'Modern European layout with a sharp diagonal navy corner wedge framing a white-ringed circular portrait and soft slate rail.'),
  t('fg_256_en_date_left_flow', '左日期栏灰带英文技术负责人', 'EN Left-Date Shaded Band Eng Lead', 'date-left-flow', '#334155', 'enSans', 'en', 'us', 'global-us-uk', 'overseas', 'tech-ai', null, 1, 'letter', 'compact', 96, 'Siddharth Menon', ['Left-Date Column', 'Shaded Headers', 'US Letter', 'ATS-Clean'], 'Clean 20/80 left-date timeline layout with soft mist top banner, centered shaded section bars and evidence-backed skill groupings.'),
  t('fg_257_en_double_rule_exec', '双细线暖象牙英文企业高管', 'EN Double-Rule Ivory Executive', 'corporate-double-rule', '#18181B', 'enSerif', 'en', 'us', 'global-us-uk', 'executive', 'finance-biz', null, 1, 'letter', 'compact', 97, 'Aiden Whitmore', ['Double Rules', 'Warm Ivory', 'Executive Serif', 'US Letter'], 'Timeless warm-ivory editorial stationery with centered serif masthead, double-ruled section bands and refined executive density.'),

  // F3. Regional Native Commercial Benchmark Templates — DE / FR / JA / KO (8 templates: fg_258 .. fg_265)
  t('fg_258_de_diagonal_lebenslauf', '德国斜切角标圆照现代 Lebenslauf', 'DE Diagonal Wedge Lebenslauf', 'diagonal-accent-eu', '#1E3A5F', 'euSans', 'de', 'de', 'global-eu-apac', 'overseas', 'engineering', 'eum', 1, 'a4', 'standard', 98, 'Philipp Hartmann', ['Diagonale Streifen', 'Lebenslauf', '德式圆照', '纯德语'], 'Moderner deutscher Lebenslauf mit markantem diagonalem Eckstreifen, rundem Bewerbungsfoto und strukturiertem CEFR-Sprachprofil.'),
  t('fg_259_de_date_left_modern', '德国左日期栏现代灰带 Lebenslauf', 'DE Left-Date Modern Lebenslauf', 'date-left-flow', '#0F4C81', 'euSans', 'de', 'de', 'global-eu-apac', 'overseas', 'product-data', 'euf', 1, 'a4', 'airy', 98, 'Clara Vogel', ['Linke Datumsspalte', 'DIN A4', 'Lebenslauf', '纯德语'], 'Klarer deutscher Lebenslauf mit 20/80-Datumsspalte links, hellgrauen Balkenüberschriften, CEFR-Sprachangaben und Unterschriftszeile.'),
  t('fg_260_fr_halftone_creative', '法国半页暖沙色块创意市场 CV', 'FR Half-Tone Warm Sand Marketing CV', 'halftone-sand-split', '#7C2D12', 'euSerif', 'fr', 'fr', 'global-eu-apac', 'overseas', 'design-media', 'euf', 1, 'a4', 'airy', 98, 'Chloé Vasseur', ['CV Bicolore', 'Sable & Blanc', 'Marketing', '纯法语'], 'CV français bicolore au haut de page sable chaleureux mettant en valeur profil, compétences clés et parcours chiffré.'),
  t('fg_261_fr_dark_right_conseil', '法国深海蓝右侧栏战略咨询 CV', 'FR Deep Navy Right Rail Consulting CV', 'dark-right-elegant', '#1E3A5F', 'euSans', 'fr', 'fr', 'global-eu-apac', 'overseas', 'finance-biz', 'eum', 1, 'a4', 'standard', 98, 'Hugo Deschamps', ['Colonne Droite', 'Conseil', 'CECRL', '纯法语'], "CV français élégant à colonne latérale bleu nuit avec Accroche, Savoir-être, niveaux CECRL, Centres d'intérêt et résultats chiffrés."),
  t('fg_262_ja_date_left_modern', '日本左日期栏现代灰带 IT 职务履历', 'JP Left-Date Shaded Band IT Resume', 'date-left-flow', '#1E3A5F', 'jaSans', 'ja', 'jp', 'global-japan', 'overseas', 'tech-ai', 'tm', 1, 'a4', 'standard', 97, '佐々木 陸', ['左日付レイアウト', 'モダン履歴', 'IT 転職', '純日本語'], '左側に在籍期間を揃えた20/80構成と中央グレー帯見出しで、外資系・モダンWeb企業に映える1枚日本語レジュメ。'),
  t('fg_263_ja_double_rule_exec', '日本双细线暖象牙高管职务履历', 'JP Double-Rule Ivory Executive Resume', 'corporate-double-rule', '#18181B', 'jaSans', 'ja', 'jp', 'global-japan', 'executive', 'finance-biz', null, 1, 'a4', 'standard', 96, '岡本 真由美', ['二重罫線', 'エグゼクティブ', '経営管理', '純日本語'], '上品なアイボリー紙面に上下二重罫線見出しを配した、金融・経営企画・管理職向けの端正な日本語職務要約。'),
  t('fg_264_ko_industrial_nameplate', '韩国居中铭牌暖米双栏策划简历', 'KR Boxed Nameplate Cream-Rail PM', 'industrial-nameplate', '#1E293B', 'koSans', 'ko', 'kr', 'global-eu-apac', 'overseas', 'product-data', null, 1, 'a4', 'airy', 97, '장서현', ['네임플레이트', '크림 사이드바', '서비스 기획', '순수 한국어'], '중앙 프레임 명판과 따뜻한 크림색 좌측 역량 바를 결합한 세련된 한국어 커머스 프로덕트 매니저 이력서.'),
  t('fg_265_ko_authority_framed_swe', '韩国建筑外框瑞士分栏架构师简历', 'KR Architectural Frame Senior SWE', 'authority-framed', '#18181B', 'koSans', 'ko', 'kr', 'global-eu-apac', 'overseas', 'tech-ai', null, 1, 'a4', 'airy', 97, '배준호', ['프레임 레이아웃', '스위스 그리드', '백엔드', '순수 한국어'], '페이지 외곽 1.5px 프레임과 좌측 섹션 레이블 축으로 완성한 모던 미니멀 한국어 시니어 개발자 이력서.'),

  // =========================================================================
  // WAVE G: Tier-S Global & Regional Archetype Flagships (fg_266 .. fg_275) — 10 Templates
  // Jake's LaTeX SWE · US/CA New Grad · Australia 2-Page CV · Read.cv Linear · JP GitHub Shokumu
  // KR Pangyo 2-Page STAR · DE 2-Page Lebenslauf · Swiss German CV · FR Alternance · CN Official Table
  // =========================================================================
  t('fg_266_en_jakes_latex_swe', "Jake's LaTeX 经典美式 SWE 单栏", "Jake's Resume LaTeX SWE (US Letter)", 'academic-latex', '#18181B', 'enSerif', 'en', 'us', 'global-us-uk', 'overseas', 'tech-ai', null, 1, 'letter', 'compact', 100, 'Connor McAllister', ["Jake's Resume", 'LaTeX SWE', 'US Letter', 'Strict ATS'], "Authentic Jake's Resume LaTeX single-column US Letter SWE template: zero icons, zero photo, strict ATS parsing, Education + Experience + Projects + Technical Skills."),
  t('fg_267_en_newgrad_swe_us', '北美/加拿大 CS 应届与实习生 SWE', 'US/CA New Grad & SWE Intern (US Letter)', 'silicon-mono', '#0072E5', 'enSans', 'en', 'us', 'campus-grad', 'campus-intern', 'tech-ai', null, 1, 'letter', 'compact', 99, 'Priya Subramanian', ['New Grad SWE', 'US/CA Intern', 'US Letter', 'Strict ATS'], 'Authentic US/Canada New Grad and SWE Intern US Letter resume tailored for 0–1 YoE CS students with 1 mid-size internship and verifiable projects.'),
  t('fg_268_en_au_corporate_2p', '澳大利亚企业标准双页商务 CV', 'Australia 2-Page Corporate CV (A4)', 'swiss-minimal', '#0F4C81', 'enSans', 'en', 'global', 'global-eu-apac', 'overseas', 'finance-biz', null, 2, 'a4', 'standard', 98, 'Lachlan Murray', ['Australia CV', '2-Page A4', 'Business Analyst', 'Photo-Free'], 'Authentic Australian 2-page A4 corporate CV in Australian English for Senior Business Analysts and Project Managers with full work rights and referees section.'),
  t('fg_269_en_readcv_product', 'Read.cv 极简单栏产品设计师', 'Read.cv Linear Product Designer (US Letter)', 'readcv-editorial', '#18181B', 'enSans', 'en', 'us', 'creative-portfolio', 'overseas', 'design-media', null, 1, 'letter', 'compact', 99, 'Naomi Sato', ['Read.cv Style', 'Product Designer', 'US Letter', 'Quiet Craft'], 'Read.cv-inspired ultra-clean linear ATS resume for Staff Product Designers and Design Engineers — quiet typography, zero photo, sharp shipping craft.'),
  t('fg_270_ja_github_shokumu', '日本 GitHub 风高级后端/SRE 职务经历书', 'JP GitHub-Style Backend/SRE Shokumu (2-Page)', 'jp-shokumu', '#18181B', 'jaSans', 'ja', 'jp', 'global-japan', 'overseas', 'tech-ai', null, 2, 'a4', 'standard', 99, '吉田 拓真', ['職務経歴書', '無写真準拠', 'GitHub/Zenn', 'SRE / Backend'], '日本のメガベンチャー・自社開発IT企業向けGitHub/Markdownスタイルの無写真2ページ職務経歴書。Zenn/Qiita発信・技術年数・以上表記を完備。'),
  t('fg_271_ko_pangyo_career_2p', '韩国板桥/Wanted 两页 STAR 经历技术书', 'KR Pangyo 2-Page STAR Career Description', 'silicon-mono', '#1D4ED8', 'koSans', 'ko', 'kr', 'global-eu-apac', 'overseas', 'tech-ai', null, 2, 'a4', 'airy', 99, '서지훈', ['경력기술서', '판교 IT 2p', '블라인드 무사진', 'STAR 구조'], '판교·원티드·리멤버 채용 전형에 최적화된 무사진 2페이지 STAR 경력기술서. 문제-의사결정-성과 개조식과 Velog/GitHub 링크 완비.'),
  t('fg_272_de_lebenslauf_2p', '德国标准两页资深表格式履历 Lebenslauf', 'DE Senior 2-Page Tabellarischer Lebenslauf', 'date-left-flow', '#1E3A5F', 'euSans', 'de', 'de', 'global-eu-apac', 'overseas', 'tech-ai', 'eum', 2, 'a4', 'standard', 99, 'Stefan Neumann', ['Tabellarischer Lebenslauf', '2-Seiter DIN A4', 'XING / CEFR', '纯德语'], 'Klassischer deutscher 2-Seiten-Lebenslauf mit linker Datumsspalte, CEFR-Sprachstufen, XING/LinkedIn-Profilen sowie Orts-, Datums- und Unterschriftszeile.'),
  t('fg_273_de_swiss_cv', '瑞士德语两页标准简历（瑞士高地德语 / 居留与推荐人）', 'Swiss German 2-Page CV (Zürich, Schweizer Hochdeutsch)', 'swiss-marginalia', '#0F4C81', 'euSans', 'de', 'de', 'global-eu-apac', 'overseas', 'finance-biz', 'eum', 2, 'a4', 'standard', 99, 'Fabian Meier', ['Schweizer Lebenslauf', 'Zürich / Schweizer Hochdeutsch', 'Bewilligung B', 'Referenzen'], 'Authentischer Schweizer 2-Seiten-Lebenslauf in Schweizer Hochdeutsch (konsequent ss statt Eszett) mit Kurzprofil, Bewilligung B, Referenzen und ohne Schlussunterschrift.'),
  t('fg_274_fr_alternance_stage', '法国高商/工程师学徒制与实习 CV（Alternance）', 'FR CV Alternance & Stage (A4)', 'fr-cv-moderne', '#0F4C81', 'euSans', 'fr', 'fr', 'campus-intern', 'campus-intern', 'product-data', 'euf', 1, 'a4', 'compact', 99, 'Inès Garnier', ['CV Alternance', "Contrat d'apprentissage", 'Permis B', '纯法语'], 'CV français dédié aux candidatures en Alternance et Stage (Bac+4/5) avec rythme école/entreprise explicite, Permis B, Savoir-être et niveaux CECRL.'),
  t('fg_275_cn_official_table', '公务员/选调生/国企标准表格式简历', 'CN Civil Service & SOE Official Table Resume', 'cn-official-table', '#1E3A5F', 'zhSerif', 'zh', 'cn', 'public-licensed', 'licensed-pro', 'general-ops', 'cm', 1, 'a4', 'compact', 99, '杨志远', ['选调生/国企', '标准表格式', '中共党员', '公文组织'], '面向中央/省市选调生、公务员遴选与央国企党建综合岗的标准框线表格简历，规范呈现政治面貌、基层实践与公文实绩。'),
]
