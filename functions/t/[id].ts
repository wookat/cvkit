// /t/:id 模板详情 SEO 页：白名单校验 + 静态 WebP 封面 + 严格转义 + 统一 Figma Studio UI3 顶栏
import { BRAND } from '../../shared/brand'
import { coverHref } from '../../shared/compose'
import { DESIGN_TOKENS } from '../../shared/designTokens'
import { TPL_IDS } from '../_catalog'
import { occupationsForTemplate } from '../_seo/data'
import { CSP_HEADER, esc, SSR_NAV_CSS, ssrHeaderHtml } from '../_seo/render'

const TPL_SET = new Set<string>(TPL_IDS)

export const onRequestGet: PagesFunction = async context => {
  const rawId = String(context.params.id || '')
  const id = rawId.replace(/^cv-/, '')
  if (!TPL_SET.has(id)) return new Response('模板不存在', { status: 404 })

  const env = context.env as { ASSETS: Fetcher }
  const origin = new URL(context.request.url).origin
  const r = await env.ASSETS.fetch(new URL(`/seeds/tpl/${encodeURIComponent(id)}.json`, context.request.url))
  if (!r.ok) return new Response('模板不存在', { status: 404 })
  const d = (await r.json()) as { name?: string; description?: string; tags?: unknown; slug?: string }
  const name = d.name || `简历模板 ${id}`
  const desc = (d.description || '').slice(0, 160)
  const tags: string[] = Array.isArray(d.tags) ? d.tags : []
  const title = `${name} - 免费在线简历模板 | cvkit`
  const cover = coverHref(id, d.slug)
  const rel = occupationsForTemplate(id)
  const html = `<!doctype html><html lang="zh-CN"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc || name + '免费在线简历模板，免登录 Markdown 编辑，AI 辅助生成，支持 PDF / PNG / Markdown 导出。')}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:image" content="${esc(origin + cover)}">
<link rel="canonical" href="${esc(origin + '/t/' + id)}">
<link rel="icon" href="/favicon.svg">
<style>*{box-sizing:border-box}body{font-family:${DESIGN_TOKENS.fonts.sans};margin:0;background:${DESIGN_TOKENS.colors.surfaceCard};color:${DESIGN_TOKENS.colors.inkPrimary}}
${SSR_NAV_CSS}
.wrap{max-width:${DESIGN_TOKENS.containers.workspace};margin:0 auto;padding:24px 16px 48px}
.card{background:${DESIGN_TOKENS.colors.surfaceCard};border:1px solid ${DESIGN_TOKENS.colors.borderDefault};border-radius:${DESIGN_TOKENS.radii.lg};padding:24px;display:flex;gap:24px;flex-wrap:wrap;margin-top:14px}
.frame{width:320px;max-width:100%;aspect-ratio:210/297;overflow:hidden;border:1px solid ${DESIGN_TOKENS.colors.borderDefault};border-radius:${DESIGN_TOKENS.radii.xl};background:${DESIGN_TOKENS.stages.blue};padding:14px}
.frame img{width:100%;height:100%;object-fit:contain;object-position:top;display:block;border:1px solid ${DESIGN_TOKENS.colors.borderDefault};background:#fff}
h1{font-size:22px;margin:0 0 12px;letter-spacing:-.02em}
.tag{display:inline-block;background:${DESIGN_TOKENS.colors.accentSoft};border-radius:${DESIGN_TOKENS.radii.sm};padding:2px 8px;font-size:12px;margin:0 6px 6px 0;color:${DESIGN_TOKENS.colors.primaryHover};font-weight:500}
.cta{display:inline-flex;align-items:center;background:${BRAND.primaryHex};color:#fff;padding:9px 18px;border-radius:${DESIGN_TOKENS.radii.md};text-decoration:none;margin-top:16px;font-size:13px;font-weight:600}.cta:hover{background:${BRAND.primaryHoverHex}}
p{color:${DESIGN_TOKENS.colors.inkSecondary};line-height:1.7;font-size:13.5px}a.back{color:${DESIGN_TOKENS.colors.inkMuted};font-size:13px;text-decoration:none}a.back:hover{color:${DESIGN_TOKENS.colors.inkPrimary}}
.rel a{color:${BRAND.primaryHex};text-decoration:none}.rel a:hover{text-decoration:underline}</style></head><body>
${ssrHeaderHtml('templates')}
<main><div class="wrap">
<a class="back" href="/templates">← 返回 200 套旗舰模板中心</a>
<div class="card">
<div class="frame"><img src="${esc(cover)}" alt="${esc(name)}简历模板预览图" fetchpriority="high" width="794"></div>
<div style="flex:1;min-width:240px">
<h1>${esc(name)}</h1>
<div>${tags.map(t => `<span class="tag">${esc(String(t))}</span>`).join('')}</div>
<p>${esc(desc)}</p>
<p>使用 cvkit 免登录在线编辑此模板：支持原始源码 / 标准 MD / 画布直改 / AI Agent MCP 四种模式，一键导出高清 PDF / PNG / Markdown。</p>
<a class="cta" href="/editor?tpl=${esc(id)}">免费使用此模板 →</a>${rel.length ? `<p class="rel" style="margin-top:18px;font-size:13.5px">相关职业：${rel.map(o => `<a href="/jianli/${esc(o.slug)}">${esc(o.name)}简历模板</a> · <a href="/jianli/${esc(o.slug)}/zenmexie">${esc(o.name)}简历怎么写</a>`).join('　')}</p>` : ''}
</div></div></div></main></body></html>`
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=3600', 'content-security-policy': CSP_HEADER, 'x-content-type-options': 'nosniff' } })
}
