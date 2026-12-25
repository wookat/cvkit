// /gallery 简历广场 SSR 页：公开分享简历列表，直连静态 WebP 封面 + 统一 Figma Studio UI3 顶栏
import { BRAND } from '../shared/brand'
import { coverHref } from '../shared/compose'
import { DEFAULT_TEMPLATE_ID } from '../shared/templateCatalogMeta'
import { TPL_SET } from './_catalog'
import { CSP_HEADER, esc, SSR_NAV_CSS, ssrHeaderHtml, tplName } from './_seo/render'

const STAGE_COLORS = ['#EFF4FB', '#F4F0FA', '#EDF6F0', '#F3F4F6', '#FBF1EE', '#FAF6EB']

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
    const html = `<!doctype html><html lang="zh-CN"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>简历广场 | cvkit——用户真实简历案例库</title>
<meta name="description" content="cvkit 用户公开分享的中文简历案例库，覆盖前端/后端/算法/产品等岗位，一键套用同款模板。">
<link rel="canonical" href="${esc(origin + '/gallery')}">
<link rel="icon" href="/favicon.svg">
<style>*{box-sizing:border-box}body{margin:0;background:#F8F9FA;color:#111827;font-family:-apple-system,BlinkMacSystemFont,"PingFang SC","Noto Sans SC","Microsoft YaHei",sans-serif}
${SSR_NAV_CSS}
.wrap{max-width:1200px;margin:0 auto;padding:24px 16px 48px}
.head{display:flex;align-items:flex-end;justify-content:space-between;gap:16px;flex-wrap:wrap;padding-bottom:16px;border-bottom:1px solid #E5E6EB}
h1{font-size:22px;margin:0;letter-spacing:-.02em}.desc{color:#52525B;font-size:13px;margin:6px 0 0}
.count{font-size:12px;color:#5E5E68;background:#F4F4F6;border:1px solid #E5E6EB;border-radius:6px;padding:3px 9px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:20px;margin-top:20px}
.card{text-decoration:none;color:#18181B;display:block}
.stage{border:1.5px solid transparent;border-radius:10px;padding:14px 14px 10px;transition:border-color .15s}
.card:hover .stage{border-color:${BRAND.primaryHex}}
.stage img{width:100%;aspect-ratio:210/297;object-fit:contain;object-position:top;background:#fff;border:1px solid #E5E7EB;display:block}
.meta{margin-top:8px}.meta b{display:block;font-size:13px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sub{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:4px;font-size:11px;color:#6B7280}
.tpl-tag{background:#F3F4F6;color:#4B5563;border-radius:4px;padding:1px 6px;max-width:130px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.empty{background:#fff;border:1px solid #E5E7EB;border-radius:8px;padding:48px 24px;text-align:center;margin-top:20px}
.empty p{margin:0 0 14px;color:#4B5563;font-size:13.5px}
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
