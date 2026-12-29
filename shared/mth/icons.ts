// 100% 原创内联矢量 SVG 简历图标引擎（零第三方字体依赖、无 FOUC、PDF 矢量永不缺字、支持 CVMD 1.0 :name: 白名单与历史 icon:* 语法）
const SVG_OPEN =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">'

const GLYPHS = {
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
  phone:
    '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.79 19.79 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.58 2.81.7A2 2 0 0 1 22 16.92z"/>',
  github:
    '<path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.4 5.4 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4"/><path d="M9 18c-4.51 2-5-2-7-2"/>',
  linkedin:
    '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 11v5"/><path d="M8 8v.01"/><path d="M12 16v-5"/><path d="M16 16v-3a2 2 0 0 0-4 0"/>',
  globe:
    '<circle cx="12" cy="12" r="9"/><path d="M3.6 9h16.8"/><path d="M3.6 15h16.8"/><path d="M12 3a13.5 13.5 0 0 0 0 18"/><path d="M12 3a13.5 13.5 0 0 1 0 18"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
  location:
    '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/>',
  user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  briefcase:
    '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/>',
  building:
    '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M9 8h1"/><path d="M14 8h1"/><path d="M9 12h1"/><path d="M14 12h1"/><path d="M10 21v-4h4v4"/>',
  school: '<path d="M22 10L12 5 2 10l10 5 10-5z"/><path d="M6 12v5c3 2 9 2 12 0v-5"/>',
  project:
    '<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>',
  trophy:
    '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M6 4h12v6a6 6 0 0 1-12 0V4z"/><path d="M12 16v4"/><path d="M8 20h8"/>',
  code: '<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>',
  book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
  star: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
  chat: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  home: '<path d="M3 10.5L12 3l9 7.5"/><path d="M5 9.5V20h14V9.5"/>',
  calendar:
    '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/>',
  spark: '<path d="M12 3l2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2L12 3z"/>',
  orcid:
    '<circle cx="12" cy="12" r="9.5"/><path d="M8.5 9.5v6"/><path d="M8.5 7v.01"/><path d="M12 9.5h2.2a3 3 0 0 1 0 6H12v-6z"/>',
  scholar:
    '<path d="M2 5.5A2.5 2.5 0 0 1 4.5 3H10a3 3 0 0 1 2 1 3 3 0 0 1 2-1h5.5A2.5 2.5 0 0 1 22 5.5v13a1.5 1.5 0 0 1-1.5 1.5H14a2 2 0 0 0-2 2 2 2 0 0 0-2-2H3.5A1.5 1.5 0 0 1 2 18.5v-13z"/><path d="M12 4v18"/><path d="M6 8h3"/><path d="M6 12h3"/><path d="M15 8h3"/><path d="M15 12h3"/>',
  arxiv: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 7l8 10"/><path d="M16 7L8 17"/>',
  doi: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M10.5 8v8"/><circle cx="8.2" cy="13.8" r="2.2"/><circle cx="14.2" cy="13.8" r="2.2"/><path d="M18 11.6v4.4"/><path d="M18 9v.01"/>',
  xing: '<path d="M4.5 9.5h3.2l2 3.5-3 5H3.5l3-5-2-3.5z"/><path d="M14.5 3.5h3.5l-5.5 9.5 3.8 7.5h-3.5l-3.8-7.5 5.5-9.5z"/>',
  qiita: '<rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="11.5" cy="11.5" r="4.5"/><path d="M14.8 14.8L18 18"/>',
  zenn: '<path d="M4.5 6h10l-9 12h10"/><circle cx="18.5" cy="16.5" r="2.5"/>',
  velog: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M7.5 8l4.5 9 4.5-9"/>',
  dot: '<circle cx="12" cy="12" r="4" fill="currentColor" stroke="none"/>',
} as const

export type GlyphKey = keyof typeof GLYPHS

const ICON_ALIASES: Readonly<Record<string, GlyphKey>> = {
  email: 'mail',
  mail: 'mail',
  phone: 'phone',
  mobile: 'phone',
  github: 'github',
  gitee: 'code',
  linkedin: 'linkedin',
  globe: 'globe',
  web: 'globe',
  blog: 'globe',
  link: 'link',
  home: 'home',
  location: 'location',
  city: 'location',
  user: 'user',
  profile: 'user',
  man: 'user',
  woman: 'user',
  wechat: 'chat',
  comment: 'chat',
  business: 'briefcase',
  work: 'briefcase',
  practice: 'briefcase',
  job: 'briefcase',
  project: 'project',
  layers: 'project',
  application: 'project',
  trophy: 'trophy',
  award: 'trophy',
  star: 'star',
  fillstar: 'star',
  like_fill: 'star',
  technology: 'code',
  code: 'code',
  vuejs: 'code',
  book: 'book',
  book1: 'book',
  yuque: 'book',
  juejin: 'book',
  scholar: 'scholar',
  orcid: 'orcid',
  arxiv: 'arxiv',
  doi: 'doi',
  xing: 'xing',
  qiita: 'qiita',
  zenn: 'zenn',
  velog: 'velog',
  school: 'school',
  calendar: 'calendar',
  spark: 'spark',
  // 历史模板中公司/高校图标统一映射为克制的通用建筑与学士帽几何图标（零第三方商标素材依赖）
  alibaba: 'building',
  bytedance: 'building',
  tencent: 'building',
  meituan: 'building',
  taobao: 'building',
  huawei: 'building',
  shunfeng: 'building',
  jingdong: 'building',
  xiaohongshu: 'building',
  douyin: 'building',
  baidu: 'building',
  google: 'building',
  tsinghua: 'school',
  qinghuadaxue: 'school',
  beijingdaxue: 'school',
  zhejiangdaxue: 'school',
  fudan: 'school',
  shanghaijiaotongdaxue: 'school',
  huadongshifan: 'school',
  beijingliguangdaxue: 'school',
}

/** 严格白名单集合（用于 CVMD 1.0 :name: 匹配，避免技术坐标或时间误触发） */
export const ICON_NAME_SET: ReadonlySet<string> = new Set(Object.keys(ICON_ALIASES))

export const ICON_GLYPH_COUNT = Object.keys(GLYPHS).length
export const ICON_ALIAS_COUNT = ICON_NAME_SET.size

export interface IconGalleryItem {
  name: string
  label: string
  category: 'contact' | 'career' | 'highlight'
  aliases: string[]
}

/** 供 /docs 交互式图标速查墙展示的核心矢量图标目录 */
export const ICON_GALLERY_ITEMS: readonly IconGalleryItem[] = [
  { name: 'email', label: '邮箱', category: 'contact', aliases: ['mail'] },
  { name: 'phone', label: '电话', category: 'contact', aliases: ['mobile'] },
  { name: 'location', label: '城市/地点', category: 'contact', aliases: ['city'] },
  { name: 'github', label: 'GitHub', category: 'contact', aliases: [] },
  { name: 'linkedin', label: 'LinkedIn', category: 'contact', aliases: [] },
  { name: 'globe', label: '个人主页', category: 'contact', aliases: ['web', 'blog'] },
  { name: 'link', label: '链接', category: 'contact', aliases: [] },
  { name: 'wechat', label: '微信/沟通', category: 'contact', aliases: ['comment'] },
  { name: 'home', label: '主页/地址', category: 'contact', aliases: [] },
  { name: 'user', label: '个人信息', category: 'contact', aliases: ['profile', 'man', 'woman'] },
  { name: 'school', label: '教育/学历', category: 'career', aliases: [] },
  { name: 'scholar', label: 'Google Scholar', category: 'career', aliases: [] },
  { name: 'orcid', label: 'ORCID', category: 'career', aliases: [] },
  { name: 'arxiv', label: 'arXiv', category: 'career', aliases: [] },
  { name: 'doi', label: 'DOI', category: 'career', aliases: [] },
  { name: 'xing', label: 'XING', category: 'contact', aliases: [] },
  { name: 'qiita', label: 'Qiita', category: 'contact', aliases: [] },
  { name: 'zenn', label: 'Zenn', category: 'contact', aliases: [] },
  { name: 'velog', label: 'Velog', category: 'contact', aliases: [] },
  { name: 'work', label: '工作/实习', category: 'career', aliases: ['business', 'practice', 'job'] },
  { name: 'project', label: '项目经历', category: 'career', aliases: ['layers', 'application'] },
  { name: 'calendar', label: '时间/日期', category: 'career', aliases: [] },
  { name: 'code', label: '技术栈/开发', category: 'career', aliases: ['technology', 'gitee', 'vuejs'] },
  { name: 'book', label: '论文/博客', category: 'career', aliases: ['book1', 'yuque', 'juejin'] },
  { name: 'google', label: '机构/企业', category: 'career', aliases: ['bytedance', 'tencent', 'alibaba', 'huawei'] },
  { name: 'trophy', label: '奖项/竞赛', category: 'highlight', aliases: ['award'] },
  { name: 'star', label: '亮点/星标', category: 'highlight', aliases: ['fillstar', 'like_fill'] },
  { name: 'spark', label: 'AI/特色', category: 'highlight', aliases: [] },
]

export function resolveIconGlyphKey(rawName: string): GlyphKey {
  const key = String(rawName || '')
    .trim()
    .toLowerCase()
  return (
    ICON_ALIASES[key] ||
    (key.includes('daxue') || key.includes('school') || key.includes('edu')
      ? 'school'
      : key.includes('mail')
        ? 'mail'
        : key.includes('phone') || key.includes('tel')
          ? 'phone'
          : 'dot')
  )
}

export function renderInlineSvgIcon(rawName: string): string {
  return `${SVG_OPEN}${GLYPHS[resolveIconGlyphKey(rawName)]}</svg>`
}
