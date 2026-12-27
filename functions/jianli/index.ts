// /jianli 职业简历导航：按 6 大赛道聚合 13 篇旗舰指南的「模板 / 怎么写 / 范文」入口（CollectionPage + ItemList）
import { TPL_IDS } from '../_catalog'
import { OCCUPATIONS, CATEGORIES } from '../_seo/data'
import { page, esc, breadcrumbLd, faqLd, faqHtml, tplCard } from '../_seo/render'

const FAQS = [
  { q: '职业简历模板和普通简历模板有什么区别？', a: '职业模板的示例稿、技能栏目与版式都是按该岗位的招聘习惯准备的：前端突出项目与技术栈，护士突出执业资格与科室经历，申博强调论文与研究计划。直接替换内容即可，比从空白开始快得多。' },
  { q: '简记 NoteCV 的简历模板免费吗？', a: `${TPL_IDS.length} 套官方旗舰模板全部免登录免费在线编辑并导出 PDF / PNG / Word / Markdown；登录账号即可解锁大简历母库、云同步与 AI 改稿。` },
  { q: '找不到我的职业怎么办？', a: '你可以在「社区与经验宝典」中按相近赛道查看 6 秒初筛清单与改写公式，或先从 200 套旗舰模板挑选版式，再用大简历母库按目标 JD 一键派生定制版。' },
]

export const onRequestGet: PagesFunction = async (context) => {
  const origin = new URL(context.request.url).origin
  const crumbs = [{ name: '首页', url: '/' }, { name: '职业简历', url: '/jianli' }]
  const body = `<section class="hero"><h1>简历经验宝典：6 大赛道 · ${OCCUPATIONS.length} 篇职业模板、写法与范文</h1>
<p class="lead">覆盖校招实习、互联网研发与 AI、体制医疗、考研保研申博、运营转行与海外求职：每个方向提供精选旗舰模板、HR 6 秒初筛清单、必含与避坑项、改前改后公式与完整范文。全部免登录免费在线编辑。</p>
<div class="cta-bar"><a class="btn lg" href="/community">进入互动社区与经验宝典</a><a class="btn ghost" href="/templates">浏览全部 ${TPL_IDS.length} 套旗舰模板</a></div>
<div class="chips">${OCCUPATIONS.map(o => `<a href="/jianli/${o.slug}">${esc(o.name)}简历</a>`).join('')}</div></section>
${CATEGORIES.map(c => `<section class="card"><h2>${esc(c.name)}</h2>${c.items.map(o => `<div style="padding:10px 0;border-top:1px solid #eceef2">
<h3><a href="/jianli/${o.slug}">${esc(o.name)}简历模板</a></h3><p style="color:#4b5563;margin:4px 0 8px">${esc(o.intro)}</p>
<div class="row" style="margin-top:4px"><a class="btn ghost" href="/jianli/${o.slug}">${esc(o.name)}简历模板（${o.templates.length} 套）</a><a class="lnk" href="/jianli/${o.slug}/zenmexie">${esc(o.name)}简历怎么写</a><a class="lnk" href="/jianli/${o.slug}/fanwen">${esc(o.name)}简历范文</a><a class="lnk" href="/community/guides/${o.slug}">互动指南与讨论 →</a></div></div>`).join('')}</section>`).join('')}
<section><h2>各方向主推旗舰模板</h2><div class="grid">${OCCUPATIONS.map(o => tplCard(o.templates[0], o.name)).join('')}</div></section>
${faqHtml(FAQS)}`
  const ld = [
    { '@context': 'https://schema.org', '@type': 'CollectionPage', name: '按职业找简历模板与写作经验宝典', url: origin + '/jianli', inLanguage: 'zh-CN',
      mainEntity: { '@type': 'ItemList', itemListElement: OCCUPATIONS.map((o, i) => ({ '@type': 'ListItem', position: i + 1, name: `${o.name}简历模板`, url: `${origin}/jianli/${o.slug}` })) } },
    breadcrumbLd(origin, crumbs), faqLd(FAQS),
  ]
  return page({ origin, path: '/jianli', crumbs, body, ld, ogImage: `${origin}/api/thumb/${OCCUPATIONS[0].templates[0]}`,
    title: '简历经验宝典与职业模板：校招/前端/Java/AI/公考/保研/海外求职 | 简记 NoteCV',
    desc: `简记 NoteCV 简历经验宝典与职业模板导航：${OCCUPATIONS.map(o => o.name).join('、')}等 ${OCCUPATIONS.length} 个方向的免费旗舰模板、HR 6 秒初筛指南与完整范文，免登录在线编辑导出 PDF / PNG / Word / Markdown。` })
}
