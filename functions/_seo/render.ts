// 职业×简历 SEO 页公共渲染：布局/导航/面包屑/FAQ/JSON-LD/模板卡（Sunlit Pure-Flat Blue #126CE0）
import { BRAND, brandHostOf, brandOgImageUrl, ssrBrandMarkHtml } from '../../shared/brand'
import { coverHref } from '../../shared/compose'
import { DESIGN_TOKENS } from '../../shared/designTokens'
import { renderHreflangLinks } from '../../shared/hreflang'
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
export const orgLd = (origin: string) => ({
  '@type': 'Organization',
  name: SITE,
  url: origin,
  logo: `${origin}/apple-touch-icon.png`,
})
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

export const SSR_BRAND_MARK_HTML = ssrBrandMarkHtml(20)

const C = DESIGN_TOKENS.colors
const R = DESIGN_TOKENS.radii

export const SSR_NAV_CSS = `.cv-top{position:sticky;top:0;z-index:20;background:${C.surfaceCard};border-bottom:1px solid ${C.borderDefault};height:60px}
.cv-top-in{max-width:${DESIGN_TOKENS.containers.workspace};margin:0 auto;padding:0 20px;height:100%;display:flex;align-items:center;gap:16px}
.cv-brand{display:inline-flex;align-items:center;gap:8px;text-decoration:none;color:${C.inkPrimary};font-weight:700;font-size:15px;letter-spacing:0;flex-shrink:0}
.cv-nav{display:flex;align-items:center;gap:4px;min-width:0;overflow-x:auto}
.cv-nav a{display:inline-flex;align-items:center;height:32px;padding:0 13px;border-radius:${R.full};font-size:13px;font-weight:500;color:${C.inkSecondary};text-decoration:none;white-space:nowrap}
.cv-nav a:hover{background:${C.surfaceSubtle};color:${C.inkPrimary}}
.cv-nav a.on{background:${C.accentSoft};color:${C.accentFg};font-weight:600}
.cv-sp{flex:1}
.cv-cta{display:inline-flex;align-items:center;justify-content:center;height:34px;padding:0 15px;border-radius:${R.full};background:${C.primary};color:#FFFFFF;font-size:13px;font-weight:600;text-decoration:none;white-space:nowrap;flex-shrink:0}
.cv-cta:hover{background:${C.primaryHover}}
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
  return `<header class="cv-top"><div class="cv-top-in"><a class="cv-brand" href="/">${SSR_BRAND_MARK_HTML}<span>${esc(BRAND.nameZh)}</span></a><nav class="cv-nav" aria-label="主导航">${links}</nav><span class="cv-sp"></span><a class="cv-cta" href="/templates">免费制作简历</a></div></header>`
}

const footer = (origin: string) => `<footer class="foot"><div class="wrap">
<div class="cols"><div><h3>按职业找简历</h3>${OCCUPATIONS.map(o => `<a href="/jianli/${o.slug}">${esc(o.name)}简历模板</a>`).join('')}</div>
<div><h3>简历怎么写</h3>${OCCUPATIONS.map(o => `<a href="/jianli/${o.slug}/zenmexie">${esc(o.name)}简历怎么写</a>`).join('')}</div>
<div><h3>简历范文</h3>${OCCUPATIONS.map(o => `<a href="/jianli/${o.slug}/fanwen">${esc(o.name)}简历范文</a>`).join('')}</div>
<div><h3>${esc(BRAND.nameZh)}</h3><a href="/templates">免费在线简历编辑器</a><a href="/master">大简历母库</a><a href="/docs">使用指南与语法手册</a><a href="/">English Version</a><a href="/gallery">简历广场</a><a href="/community">社区与面经</a><a href="/privacy">隐私政策</a><a href="/terms">服务条款</a></div></div>
<p class="copy">${esc(BRAND.nameZh)} · ${esc(brandHostOf(origin))} · 免登录在线简历编辑，支持 A4 &amp; US Letter，PDF / PNG / Word / Markdown 导出</p></div></footer>`

const CSS = `*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}body{margin:0;background:${C.surfaceCard};color:${C.inkPrimary};font:13.5px/1.7 ${DESIGN_TOKENS.fonts.sans}}
a{color:${C.primary}}.wrap{max-width:${DESIGN_TOKENS.containers.workspace};margin:0 auto;padding:0 16px}
${SSR_NAV_CSS}
.btn{display:inline-flex;align-items:center;justify-content:center;background:${C.primary};color:#FFFFFF;padding:7px 14px;border-radius:${R.md};text-decoration:none;font-weight:600;font-size:13px;white-space:nowrap;border:1px solid transparent}.btn:hover{background:${C.primaryHover}}
.btn.lg{padding:10px 20px;font-size:14px;border-radius:${R.lg}}.btn.ghost{background:${C.surfaceSubtle};color:${C.inkPrimary};border:1px solid ${C.borderDefault}}.btn.ghost:hover{border-color:${C.borderStrong};background:${C.surfaceHover}}.lnk{font-size:13px;margin-left:10px;text-decoration:none}.lnk:hover{text-decoration:underline}
.crumbs{font-size:12px;color:${C.inkMuted};margin:16px 0}.crumbs ol{list-style:none;padding:0;margin:0;display:flex;flex-wrap:wrap;gap:6px}.crumbs li+li:before{content:"›";margin-right:6px;color:${C.borderStrong}}.crumbs a{color:${C.inkMuted};text-decoration:none}.crumbs a:hover{color:${C.inkPrimary}}
h1{font-size:24px;line-height:1.3;margin:8px 0 10px;letter-spacing:0}h2{font-size:17px;margin:0 0 12px;letter-spacing:0}h3{font-size:14.5px;margin:0 0 6px}
.hero{padding:12px 0 22px}.hero p.lead{font-size:14px;color:${C.inkSecondary};margin:0 0 16px;max-width:760px}.hero .meta{font-size:12px;color:${C.inkMuted}}
.card{background:${C.surfaceCard};border:1px solid ${C.borderDefault};border-radius:${R.xl};padding:20px 22px;margin:0 0 16px}
.card ul{padding-left:20px;margin:6px 0}.card li{margin:4px 0}.card p{margin:8px 0}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(215px,1fr));gap:18px}
.tpl{background:${C.surfaceCard};border:1px solid ${C.borderDefault};border-radius:${R.xl};overflow:hidden;display:flex;flex-direction:column;transition:border-color .15s}.tpl:hover{border-color:${C.brandRing}}
.tpl .thumb{display:block;background:${DESIGN_TOKENS.stages.blue};padding:14px 14px 10px;aspect-ratio:210/297;overflow:hidden}.tpl img{width:100%;height:100%;object-fit:contain;object-position:top;display:block;border:1px solid ${C.borderDefault};background:#FFFFFF}
.tpl-b{padding:13px 14px 15px}.tpl h3 a{color:${C.inkPrimary};text-decoration:none}.badge{display:inline-block;margin-left:6px;font-size:11px;background:${C.accentSoft};color:${C.accentFg};border-radius:${R.full};padding:2px 8px;vertical-align:middle;font-weight:500}
.tags span{display:inline-block;font-size:11px;background:${C.surfaceSubtle};color:${C.inkSecondary};border-radius:${R.full};padding:2px 8px;margin:4px 5px 0 0}.row{margin-top:12px;display:flex;align-items:center;flex-wrap:wrap;gap:6px}
.faq{border-top:1px solid ${C.borderDefault};padding:10px 0}.faq summary{font-weight:600;cursor:pointer}.faq p{margin:6px 0 0;color:${C.inkSecondary}}
.cmp{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:10px 0}.cmp div{border-radius:${R.lg};padding:12px 14px;font-size:13px;border:1px solid ${C.borderDefault}}.cmp .bad{background:${C.dangerBg};border-color:${C.dangerBorder};color:${C.dangerFg}}.cmp .good{background:${C.successBg};border-color:${C.successBorder};color:${C.successFg}}.cmp b{display:block;font-size:12px;margin-bottom:4px}
.toc a{display:inline-block;margin:2px 12px 2px 0;font-size:13px;text-decoration:none}.toc a:hover{text-decoration:underline}
.paper-wrap{background:${C.surfaceCanvas};border:1px solid ${C.borderDefault};border-radius:${R.xl};padding:20px;overflow:auto;margin-bottom:18px}.paper{width:794px;min-height:1000px;margin:0 auto;background:#FFFFFF;border:1px solid ${C.borderControl};padding:28px 36px;position:relative}
.cta-bar{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin:14px 0 22px}
.chips a{display:inline-block;background:${C.surfaceSubtle};border:1px solid ${C.borderDefault};border-radius:${R.full};padding:6px 14px;margin:0 6px 6px 0;text-decoration:none;color:${C.inkPrimary};font-size:12.5px}.chips a:hover{border-color:${C.brandRing};background:${C.accentSoft};color:${C.accentFg}}
.foot{margin-top:40px;border-top:1px solid ${C.borderDefault};background:${C.surfaceCard};padding:28px 0 20px;font-size:12px}.foot .cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:18px}.foot h3{margin:0 0 8px;font-size:12.5px;color:${C.inkPrimary}}.foot a{display:block;color:${C.inkMuted};text-decoration:none;margin:4px 0}.foot a:hover{color:${C.inkPrimary}}.foot .copy{color:${C.inkMuted};margin-top:20px;text-align:center}
@media(max-width:860px){h1{font-size:20px}.card{padding:16px}.cmp{grid-template-columns:1fr}.paper-wrap{padding:8px}.paper{zoom:.44;padding:20px}}`

export function page(o: { origin: string; path: string; title: string; desc: string; crumbs: Crumb[]; body: string; ld: unknown[]; ogImage?: string; extraHead?: string; status?: number; hreflangGroup?: 'landing' | 'templates-hub' }) {
  const canonical = `${o.origin}${o.path}`
  const ogImg = o.ogImage || brandOgImageUrl(o.origin)
  const hreflangGroup = o.hreflangGroup ?? (o.path === '/jianli' ? 'templates-hub' : undefined)
  const hreflangHtml = hreflangGroup ? `\n${renderHreflangLinks(o.origin, hreflangGroup)}` : ''
  const html = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="${BRAND.primaryHex}">
<title>${esc(o.title)}</title><meta name="description" content="${esc(o.desc)}"><link rel="canonical" href="${esc(canonical)}">${hreflangHtml}
<meta property="og:type" content="article"><meta property="og:site_name" content="${esc(BRAND.name)}"><meta property="og:title" content="${esc(o.title)}"><meta property="og:description" content="${esc(o.desc)}"><meta property="og:url" content="${esc(canonical)}"><meta property="og:image" content="${esc(ogImg)}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(o.title)}"><meta name="twitter:description" content="${esc(o.desc)}"><meta name="twitter:image" content="${esc(ogImg)}">
<link rel="icon" type="image/svg+xml" href="/favicon.svg?v=2"><link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png?v=2"><link rel="manifest" href="/manifest.webmanifest">
${o.extraHead || ''}<style>${CSS}</style>${o.ld.map(ldScript).join('')}</head><body>
${ssrHeaderHtml('jianli')}
<main class="wrap">${crumbsHtml(o.crumbs)}${o.body}</main>${footer(o.origin)}</body></html>`
  return new Response(html, { status: o.status || 200, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=600, s-maxage=3600', 'content-security-policy': CSP_HEADER, 'x-content-type-options': 'nosniff', 'referrer-policy': 'strict-origin-when-cross-origin' } })
}

export const notFound = (origin: string) => page({ origin, path: '/jianli', title: `页面不存在 | ${BRAND.nameZh}`, desc: '该职业简历页不存在', crumbs: [{ name: '首页', url: '/' }, { name: '职业简历', url: '/jianli' }], ld: [], status: 404,
  body: `<section class="card"><h1>页面不存在</h1><p>可以从<a href="/jianli">职业简历导航</a>重新选择。</p></section>` })
