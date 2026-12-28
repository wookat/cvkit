// /gallery 简历广场 SSR 页：公开分享简历列表，直连静态 WebP 封面 + Design System v2 Tokens
import { BRAND, brandOgImageUrl } from '../shared/brand'
import { coverHref } from '../shared/compose'
import { DESIGN_TOKENS, STAGE_HEX_LIST } from '../shared/designTokens'
import { DEFAULT_TEMPLATE_ID } from '../shared/templateCatalogMeta'
import { TPL_SET } from './_catalog'
import { breadcrumbLd, CSP_HEADER, esc, ldScript, SSR_NAV_CSS, ssrHeaderHtml, tplName } from './_seo/render'

const STAGE_COLORS = STAGE_HEX_LIST

export const onRequestGet: PagesFunction = async context => {
  try {
    const env = context.env as { DB: D1Database }
    const origin = new URL(context.request.url).origin
    const rows = await env.DB.prepare(`SELECT r.id, r.title, r.template_id AS tpl, r.updated_at FROM resume r
      JOIN resume_extra e ON e.resume_id=r.id WHERE e.field_key='share_on' AND e.value_md='1'
      ORDER BY r.updated_at DESC LIMIT 60`).all<{ id: string; title: string; tpl: string; updated_at: number }>()
    const list = rows.results ?? []
    const items = list
      .map((r, idx) => {
        const rawTpl = String(r.tpl || DEFAULT_TEMPLATE_ID).replace(/^cv-/, '')
        const safeTpl = TPL_SET.has(rawTpl) ? rawTpl : DEFAULT_TEMPLATE_ID
        const stage = STAGE_COLORS[idx % STAGE_COLORS.length]
        return `<a class="card" href="/r/${encodeURIComponent(String(r.id))}"><div class="stage" style="background:${stage}"><img src="${esc(coverHref(safeTpl))}" loading="lazy" alt="${esc(r.title || '简历预览')}"></div><div class="meta"><b>${esc(r.title || '未命名简历')}</b><div class="sub"><span class="tpl-tag">${esc(tplName(safeTpl))}</span><span>${new Date(r.updated_at).toLocaleDateString('zh-CN')}</span></div></div></a>`
      })
      .join('\n')
    const ogImg = brandOgImageUrl(origin)
    const canonical = `${origin}/gallery`
    const galleryLd = [
      breadcrumbLd(origin, [
        { name: '首页', url: '/' },
        { name: '简历广场', url: '/gallery' },
      ]),
      {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: `${BRAND.nameZh} 简历广场 — 用户公开简历案例库`,
        description: `${BRAND.nameZh} 用户公开分享的真实简历案例库，覆盖前后端、算法、产品、数据、考研等岗位，一键套用同款模板。`,
        url: canonical,
      },
    ]
    const html = `<!doctype html><html lang="zh-CN"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="${BRAND.primaryHex}">
<title>简历广场 | ${esc(BRAND.nameZh)}——用户真实简历案例库</title>
<meta name="description" content="${esc(BRAND.nameZh)} 用户公开分享的中文简历案例库，覆盖前端/后端/算法/产品等岗位，一键套用同款模板。">
<meta property="og:site_name" content="${esc(BRAND.name)}"><meta property="og:type" content="website"><meta property="og:url" content="${esc(canonical)}"><meta property="og:title" content="简历广场 | ${esc(BRAND.nameZh)}——用户真实简历案例库"><meta property="og:description" content="浏览真实公开简历排版案例，支持一键套用同款官方旗舰模板免费制作。"><meta property="og:image" content="${esc(ogImg)}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${esc(ogImg)}">
<link rel="canonical" href="${esc(canonical)}">
<link rel="icon" type="image/svg+xml" href="/favicon.svg?v=2"><link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png?v=2"><link rel="manifest" href="/manifest.webmanifest">
${galleryLd.map(ldScript).join('')}
<style>*{box-sizing:border-box}body{margin:0;background:${DESIGN_TOKENS.colors.surfaceCard};color:${DESIGN_TOKENS.colors.inkPrimary};font-family:${DESIGN_TOKENS.fonts.sans}}
${SSR_NAV_CSS}
.wrap{max-width:1200px;margin:0 auto;padding:28px 20px 56px}
.head{display:flex;align-items:flex-end;justify-content:space-between;gap:16px;flex-wrap:wrap;padding-bottom:18px;border-bottom:1px solid ${DESIGN_TOKENS.colors.borderDefault}}
h1{font-size:24px;margin:0;letter-spacing:0}.desc{color:${DESIGN_TOKENS.colors.inkSecondary};font-size:13.5px;margin:6px 0 0}
.count{font-size:12px;font-weight:500;color:${DESIGN_TOKENS.colors.accentFg};background:${DESIGN_TOKENS.colors.surfaceSky};border:1px solid ${DESIGN_TOKENS.colors.borderDefault};border-radius:${DESIGN_TOKENS.radii.full};padding:4px 12px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(215px,1fr));gap:22px;margin-top:22px}
.card{text-decoration:none;color:${DESIGN_TOKENS.colors.inkPrimary};display:block}
.stage{border:1.5px solid transparent;border-radius:${DESIGN_TOKENS.radii.xl};padding:14px 14px 10px;transition:border-color .15s}
.card:hover .stage{border-color:${BRAND.primaryHex}}
.stage img{width:100%;aspect-ratio:210/297;object-fit:contain;object-position:top;background:#fff;border:1px solid ${DESIGN_TOKENS.colors.borderDefault};display:block}
.meta{margin-top:9px}.meta b{display:block;font-size:13.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sub{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:5px;font-size:11.5px;color:${DESIGN_TOKENS.colors.inkMuted}}
.tpl-tag{background:${DESIGN_TOKENS.colors.surfaceSubtle};color:${DESIGN_TOKENS.colors.inkSecondary};border-radius:${DESIGN_TOKENS.radii.full};padding:2px 8px;max-width:130px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.empty{background:${DESIGN_TOKENS.colors.surfaceSky};border:1px solid ${DESIGN_TOKENS.colors.borderDefault};border-radius:${DESIGN_TOKENS.radii.xl};padding:52px 24px;text-align:center;margin-top:24px}
.empty p{margin:0 0 14px;color:${DESIGN_TOKENS.colors.inkSecondary};font-size:14px}
</style></head><body>
${ssrHeaderHtml('gallery')}
<main class="wrap">
  <div class="head">
    <div>
      <h1>简历广场</h1>
      <p class="desc">用户公开分享的真实简历案例，点开即可查看真实皮肤排版并一键套用同款模板。</p>
    </div>
    <span class="count">${list.length} 份公开案例</span>
  </div>
  ${
    items
      ? `<div class="grid">${items}</div>`
      : `<div class="empty"><p>暂无公开分享案例，来制作并公开你的第一份专业简历吧。</p><a class="cv-cta" href="/templates">挑选模板开始制作</a></div>`
  }
</main>
</body></html>`
    return new Response(html, {
      headers: {
        'content-type': 'text/html; charset=utf-8',
        'cache-control': 'public, max-age=300, s-maxage=300',
        'content-security-policy': CSP_HEADER,
        'x-content-type-options': 'nosniff',
      },
    })
  } catch {
    return new Response('服务暂不可用，请稍后重试', {
      status: 500,
      headers: { 'content-type': 'text/plain; charset=utf-8', 'x-content-type-options': 'nosniff' },
    })
  }
}
