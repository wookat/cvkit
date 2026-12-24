// 职业×简历 SEO 页公共渲染：布局/导航/面包屑/FAQ/JSON-LD/模板卡（统一 Concept A 标与 #0072E5 品牌主色）
import { BRAND, brandHostOf, ssrBrandMarkHtml } from '../../shared/brand'
import { coverHref } from '../../shared/compose'
import catalog from '../../web/src/features/templates/catalog.json'
import { OCCUPATIONS, type Faq } from './data'

export const esc = (s: string) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
export const ldScript = (obj: unknown) => `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, '\\u003c')}</script>`
export type Crumb = { name: string; url: string }
export const SITE = BRAND.name
// Pages 的 _headers 不作用于 Functions 响应，SSR 页的 CSP 必须在这里显式下发
export const CSP_HEADER = "default-src 'self'; style-src 'unsafe-inline' 'self'; img-src 'self' data:; font-src 'self' data:; script-src 'self' https://static.cloudflareinsights.com; connect-src 'self' https://cloudflareinsights.com; frame-ancestors 'self'"
// 公开分享简历 /r/:id 允许正文内嵌的外链 https: 图片（与 sanitizeImageSrc 保持一致）
export const PUBLIC_RESUME_CSP = "default-src 'self'; style-src 'unsafe-inline' 'self'; img-src 'self' data: https:; font-src 'self' data:; script-src 'self' https://static.cloudflareinsights.com; connect-src 'self' https://cloudflareinsights.com; frame-ancestors 'none'"

interface CatalogItem {
  name?: string
  slug?: string
  tags?: string[]
}
const CATALOG = catalog as Readonly<Record<string, CatalogItem>>

export const tplName = (id: string) => CATALOG[id]?.name || `简历模板 ${id}`
export const tplTags = (id: string): string[] => CATALOG[id]?.tags || []

export const breadcrumbLd = (origin: string, crumbs: Crumb[]) => ({
  '@context': 'https://schema.org', '@type': 'BreadcrumbList',
  itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: origin + c.url })),
})
export const faqLd = (faqs: Faq[]) => ({
  '@context': 'https://schema.org', '@type': 'FAQPage',
  mainEntity: faqs.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
})
export const orgLd = (origin: string) => ({ '@type': 'Organization', name: SITE, url: origin, logo: origin + '/favicon.svg' })
export const articleLd = (origin: string, o: { url: string; headline: string; desc: string; updated: string; image?: string }) => ({
  '@context': 'https://schema.org', '@type': 'Article', headline: o.headline, description: o.desc,
  mainEntityOfPage: origin + o.url, image: o.image ? [o.image] : undefined, inLanguage: 'zh-CN',
  datePublished: o.updated, dateModified: o.updated, author: orgLd(origin), publisher: orgLd(origin),
})
export const tplListLd = (origin: string, name: string, ids: string[]) => ({
  '@context': 'https://schema.org', '@type': 'ItemList', name,
  itemListElement: ids.map((id, i) => ({ '@type': 'ListItem', position: i + 1, url: `${origin}/t/${id}`, name: tplName(id), image: `${origin}${coverHref(id, CATALOG[id]?.slug)}` })),
})

export const faqHtml = (faqs: Faq[], h = '常见问题') => `<section class="card"><h2 id="faq">${esc(h)}</h2>${faqs.map(f =>
  `<details class="faq" open><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('')}</section>`

export const tplCard = (id: string, badge?: string) => `<article class="tpl">
<a href="/t/${esc(id)}" class="thumb"><img src="${esc(coverHref(id, CATALOG[id]?.slug))}" alt="${esc(tplName(id))}简历模板预览" loading="lazy" width="300" height="400"></a>
<div class="tpl-b"><h3><a href="/t/${esc(id)}">${esc(tplName(id))}</a>${badge ? `<span class="badge">${esc(badge)}</span>` : ''}</h3>
<div class="tags">${tplTags(id).slice(0, 4).map(t => `<span>${esc(t)}</span>`).join('')}</div>
<div class="row"><a class="btn" href="/editor?tpl=${esc(id)}">免费使用此模板</a><a class="lnk" href="/t/${esc(id)}">查看详情</a></div></div></article>`

export const crumbsHtml = (crumbs: Crumb[]) => `<nav class="crumbs" aria-label="面包屑"><ol>${crumbs.map((c, i) =>
  i === crumbs.length - 1 ? `<li aria-current="page">${esc(c.name)}</li>` : `<li><a href="${esc(c.url)}">${esc(c.name)}</a></li>`).join('')}</ol></nav>`

export type SsrNavKey = 'templates' | 'jianli' | 'gallery' | 'community'

export const SSR_BRAND_MARK_HTML = ssrBrandMarkHtml(18)

export const SSR_NAV_CSS = `.cv-top{position:sticky;top:0;z-index:20;background:#fff;border-bottom:1px solid #E5E6EB;height:48px}
.cv-top-in{max-width:1200px;margin:0 auto;padding:0 16px;height:100%;display:flex;align-items:center;gap:14px}
.cv-brand{display:inline-flex;align-items:center;gap:8px;text-decoration:none;color:${BRAND.inkHex};font-weight:700;font-size:14px;letter-spacing:-.02em;flex-shrink:0}
.cv-nav{display:flex;align-items:center;gap:2px;min-width:0;overflow-x:auto}
.cv-nav a{display:inline-flex;align-items:center;height:28px;padding:0 10px;border-radius:6px;font-size:12.5px;font-weight:500;color:#52525B;text-decoration:none;white-space:nowrap}
.cv-nav a:hover{background:#F4F4F6;color:${BRAND.inkHex}}
.cv-nav a.on{background:${BRAND.accentSoftHex};color:${BRAND.primaryHoverHex}}
.cv-sp{flex:1}
.cv-cta{display:inline-flex;align-items:center;justify-content:center;height:30px;padding:0 12px;border-radius:6px;background:${BRAND.primaryHex};color:#fff;font-size:12.5px;font-weight:600;text-decoration:none;white-space:nowrap;flex-shrink:0}
.cv-cta:hover{background:${BRAND.primaryHoverHex}}
@media(max-width:760px){.cv-nav{display:none}}`

export function ssrHeaderHtml(active?: SsrNavKey): string {
  const navItems: Array<{ key?: SsrNavKey; href: string; label: string }> = [
    { key: 'templates', href: '/templates', label: '模板社区' },
    { href: '/resumes', label: '我的简历' },
    { href: '/master', label: '大简历母库' },
    { href: '/progress', label: '投递进度' },
    { key: 'jianli', href: '/jianli', label: '职业简历' },
    { key: 'gallery', href: '/gallery', label: '简历广场' },
    { href: '/docs', label: '使用指南' },
    { key: 'community', href: '/community', label: '社区' },
  ]
  const links = navItems
    .map(n => `<a href="${n.href}"${active && n.key === active ? ' class="on" aria-current="page"' : ''}>${n.label}</a>`)
    .join('')
  return `<header class="cv-top"><div class="cv-top-in"><a class="cv-brand" href="/">${SSR_BRAND_MARK_HTML}<span>${esc(BRAND.name)}</span></a><nav class="cv-nav" aria-label="主导航">${links}</nav><span class="cv-sp"></span><a class="cv-cta" href="/templates">免费制作简历</a></div></header>`
}

const footer = (origin: string) => `<footer class="foot"><div class="wrap">
<div class="cols"><div><h3>按职业找简历</h3>${OCCUPATIONS.map(o => `<a href="/jianli/${o.slug}">${esc(o.name)}简历模板</a>`).join('')}</div>
<div><h3>简历怎么写</h3>${OCCUPATIONS.map(o => `<a href="/jianli/${o.slug}/zenmexie">${esc(o.name)}简历怎么写</a>`).join('')}</div>
<div><h3>简历范文</h3>${OCCUPATIONS.map(o => `<a href="/jianli/${o.slug}/fanwen">${esc(o.name)}简历范文</a>`).join('')}</div>
<div><h3>${esc(BRAND.name)}</h3><a href="/templates">免费在线简历编辑器</a><a href="/docs">使用指南与语法手册</a><a href="/jianli">职业简历导航</a><a href="/gallery">简历广场</a><a href="/community">社区与面经</a></div></div>
<p class="copy">${esc(BRAND.name)} · ${esc(brandHostOf(origin))} · 免登录在线简历编辑，支持 A4 &amp; US Letter，PDF / PNG / Word / Markdown 导出</p></div></footer>`

const CSS = `*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}body{margin:0;background:#FAFAFB;color:${BRAND.inkHex};font:14.5px/1.7 -apple-system,BlinkMacSystemFont,"PingFang SC","Noto Sans SC","Microsoft YaHei",sans-serif}
a{color:${BRAND.primaryHex}}.wrap{max-width:1200px;margin:0 auto;padding:0 16px}
${SSR_NAV_CSS}
.btn{display:inline-flex;align-items:center;justify-content:center;background:${BRAND.primaryHex};color:#fff;padding:7px 14px;border-radius:6px;text-decoration:none;font-weight:600;font-size:13px;white-space:nowrap;border:1px solid transparent}.btn:hover{background:${BRAND.primaryHoverHex}}
.btn.lg{padding:10px 20px;font-size:14.5px}.btn.ghost{background:#fff;color:${BRAND.primaryHex};border:1px solid #D3D6DD}.btn.ghost:hover{border-color:${BRAND.primaryHex};background:#F4F4F6}.lnk{font-size:13px;margin-left:10px;text-decoration:none}.lnk:hover{text-decoration:underline}
.crumbs{font-size:12.5px;color:#5E5E68;margin:16px 0}.crumbs ol{list-style:none;padding:0;margin:0;display:flex;flex-wrap:wrap;gap:6px}.crumbs li+li:before{content:"›";margin-right:6px;color:#8E929E}.crumbs a{color:#5E5E68;text-decoration:none}.crumbs a:hover{color:${BRAND.inkHex}}
h1{font-size:26px;line-height:1.3;margin:8px 0 10px;letter-spacing:-.02em}h2{font-size:18px;margin:0 0 12px;letter-spacing:-.01em}h3{font-size:15px;margin:0 0 6px}
.hero{padding:8px 0 20px}.hero p.lead{font-size:14.5px;color:#52525B;margin:0 0 16px;max-width:760px}.hero .meta{font-size:12.5px;color:#5E5E68}
.card{background:#fff;border:1px solid #E5E6EB;border-radius:8px;padding:20px 22px;margin:0 0 16px}
.card ul{padding-left:20px;margin:6px 0}.card li{margin:4px 0}.card p{margin:8px 0}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(215px,1fr));gap:16px}
.tpl{background:#fff;border:1px solid #E5E6EB;border-radius:8px;overflow:hidden;display:flex;flex-direction:column;transition:border-color .15s}.tpl:hover{border-color:${BRAND.primaryHex}}
.tpl .thumb{display:block;background:#EDF4FB;padding:12px 12px 0;aspect-ratio:3/4;overflow:hidden}.tpl img{width:100%;height:100%;object-fit:contain;object-position:top;display:block;border:1px solid #E5E6EB;border-bottom:0;background:#fff}
.tpl-b{padding:12px 14px 14px}.tpl h3 a{color:${BRAND.inkHex};text-decoration:none}.badge{display:inline-block;margin-left:6px;font-size:11px;background:${BRAND.accentSoftHex};color:${BRAND.primaryHoverHex};border-radius:4px;padding:1px 6px;vertical-align:middle;font-weight:500}
.tags span{display:inline-block;font-size:11.5px;background:#F4F4F6;color:#52525B;border-radius:4px;padding:1px 7px;margin:4px 5px 0 0}.row{margin-top:12px;display:flex;align-items:center;flex-wrap:wrap;gap:6px}
.faq{border-top:1px solid #E5E6EB;padding:10px 0}.faq summary{font-weight:600;cursor:pointer}.faq p{margin:6px 0 0;color:#52525B}
.cmp{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:10px 0}.cmp div{border-radius:6px;padding:12px 14px;font-size:13.5px;border:1px solid #E5E6EB}.cmp .bad{background:#FEECE8;border-color:#FAC4B8;color:#C93312}.cmp .good{background:#E6F7EE;border-color:#B5E6CA;color:#0D7A40}.cmp b{display:block;font-size:12px;margin-bottom:4px}
.toc a{display:inline-block;margin:2px 12px 2px 0;font-size:13.5px;text-decoration:none}.toc a:hover{text-decoration:underline}
.paper-wrap{background:#EEF0F3;border:1px solid #E5E6EB;border-radius:8px;padding:20px;overflow:auto;margin-bottom:18px}.paper{width:794px;min-height:1000px;margin:0 auto;background:#fff;border:1px solid #D3D6DD;padding:28px 36px;position:relative}
.cta-bar{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin:14px 0 22px}
.chips a{display:inline-block;background:#fff;border:1px solid #E5E6EB;border-radius:6px;padding:5px 12px;margin:0 6px 6px 0;text-decoration:none;color:${BRAND.inkHex};font-size:13px}.chips a:hover{border-color:${BRAND.primaryHex};color:${BRAND.primaryHex}}
.foot{margin-top:40px;border-top:1px solid #E5E6EB;background:#fff;padding:28px 0 20px;font-size:12.5px}.foot .cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:18px}.foot h3{margin:0 0 8px;font-size:12.5px;color:${BRAND.inkHex}}.foot a{display:block;color:#5E5E68;text-decoration:none;margin:4px 0}.foot a:hover{color:${BRAND.inkHex}}.foot .copy{color:#5E5E68;margin-top:20px;text-align:center}
@media(max-width:860px){h1{font-size:22px}.card{padding:16px}.cmp{grid-template-columns:1fr}.paper-wrap{padding:8px}.paper{zoom:.44;padding:20px}}`

export function page(o: { origin: string; path: string; title: string; desc: string; crumbs: Crumb[]; body: string; ld: unknown[]; ogImage?: string; extraHead?: string; status?: number }) {
  const canonical = o.origin + o.path
  const html = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(o.title)}</title><meta name="description" content="${esc(o.desc)}"><link rel="canonical" href="${esc(canonical)}">
<meta property="og:type" content="article"><meta property="og:site_name" content="${esc(BRAND.name)}"><meta property="og:title" content="${esc(o.title)}"><meta property="og:description" content="${esc(o.desc)}"><meta property="og:url" content="${esc(canonical)}">${o.ogImage ? `<meta property="og:image" content="${esc(o.ogImage)}">` : ''}
<meta name="twitter:card" content="summary_large_image"><link rel="icon" href="/favicon.svg">
${o.extraHead || ''}<style>${CSS}</style>${o.ld.map(ldScript).join('')}</head><body>
${ssrHeaderHtml('jianli')}
<main class="wrap">${crumbsHtml(o.crumbs)}${o.body}</main>${footer(o.origin)}</body></html>`
  return new Response(html, { status: o.status || 200, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=600, s-maxage=3600', 'content-security-policy': CSP_HEADER, 'x-content-type-options': 'nosniff', 'referrer-policy': 'strict-origin-when-cross-origin' } })
}

export const notFound = (origin: string) => page({ origin, path: '/jianli', title: '页面不存在 | cvkit', desc: '该职业简历页不存在', crumbs: [{ name: '首页', url: '/' }, { name: '职业简历', url: '/jianli' }], ld: [], status: 404,
  body: `<section class="card"><h1>页面不存在</h1><p>可以从<a href="/jianli">职业简历导航</a>重新选择。</p></section>` })
