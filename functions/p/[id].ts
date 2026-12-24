// /p/:id 帖子详情 SEO 页：安全转义 + nosniff + 不泄露内部堆栈 + 统一 Figma Studio UI3 顶栏
import { BRAND } from '../../shared/brand'
import { CSP_HEADER, esc, SSR_NAV_CSS, ssrHeaderHtml } from '../_seo/render'

interface PostSsrRow {
  _id: string
  title: string
  content: string
  author: string | null
  tag: string | null
  views: number | null
  created_at: number
}

const mdLite = (md: string) =>
  esc(md)
    .replace(/^###### (.*)$/gm, '<h6>$1</h6>')
    .replace(/^##### (.*)$/gm, '<h5>$1</h5>')
    .replace(/^#### (.*)$/gm, '<h4>$1</h4>')
    .replace(/^### (.*)$/gm, '<h3>$1</h3>')
    .replace(/^## (.*)$/gm, '<h2>$1</h2>')
    .replace(/^# (.*)$/gm, '<h1>$1</h1>')
    .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
    .replace(/\n{2,}/g, '</p><p>')
    .replace(/\n/g, '<br>')

export const onRequestGet: PagesFunction = async context => {
  const env = context.env as { DB: D1Database }
  const id = String(context.params.id || '')
  try {
    const p = await env.DB.prepare(
      "SELECT _id, title, content_md AS content, author, category AS tag, view_count AS views, created_at FROM posts WHERE _id=? AND deleted=0 AND status='published'",
    )
      .bind(id)
      .first<PostSsrRow>()
    if (!p) return new Response('帖子不存在', { status: 404, headers: { 'x-content-type-options': 'nosniff' } })
    const origin = new URL(context.request.url).origin
    const html = `<!doctype html><html lang="zh-CN"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(p.title)} | cvkit 社区</title>
<meta name="description" content="${esc((p.content || '').slice(0, 150))}">
<link rel="canonical" href="${esc(`${origin}/p/${encodeURIComponent(id)}`)}">
<link rel="icon" href="/favicon.svg">
<style>*{box-sizing:border-box}body{margin:0;background:#F8F9FA;color:#111827;font-family:-apple-system,BlinkMacSystemFont,"PingFang SC","Noto Sans SC","Microsoft YaHei",sans-serif;line-height:1.8}
${SSR_NAV_CSS}
.wrap{max-width:800px;margin:0 auto;padding:24px 16px 48px}
a.back{color:#6B7280;font-size:13px;text-decoration:none}a.back:hover{color:#111827}
.paper{background:#fff;border:1px solid #E5E7EB;border-radius:8px;padding:24px 28px;margin-top:14px}
h1{font-size:22px;margin:0 0 10px;letter-spacing:-.02em}h2{font-size:17px;margin-top:22px}h3{font-size:15px}
.meta{color:#6B7280;font-size:12.5px;margin-bottom:16px;display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.badge{background:${BRAND.accentSoftHex};color:${BRAND.primaryHoverHex};border-radius:4px;padding:1px 7px;font-size:11.5px;font-weight:500}
article{border-top:1px solid #E5E7EB;padding-top:16px;font-size:14.5px;color:#1F2937}</style></head><body>
${ssrHeaderHtml('community')}
<main class="wrap">
  <a class="back" href="/community">← 返回社区与面经</a>
  <div class="paper">
    <h1>${esc(p.title)}</h1>
    <div class="meta"><span>${esc(p.author || 'cvkit 编辑部')}</span>${p.tag ? `<span class="badge">${esc(p.tag)}</span>` : ''}<span>${new Date(p.created_at).toLocaleDateString('zh-CN')}</span><span>${Number(p.views || 0)} 阅读</span></div>
    <article><p>${mdLite(p.content || '')}</p></article>
  </div>
</main></body></html>`
    return new Response(html, {
      headers: {
        'content-type': 'text/html; charset=utf-8',
        'cache-control': 'public, max-age=600',
        'content-security-policy': CSP_HEADER,
        'x-content-type-options': 'nosniff',
      },
    })
  } catch {
    return new Response('服务暂时不可用，请稍后再试', {
      status: 500,
      headers: { 'content-type': 'text/plain; charset=utf-8', 'x-content-type-options': 'nosniff' },
    })
  }
}
