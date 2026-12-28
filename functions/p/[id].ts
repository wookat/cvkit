// /p/:id 帖子详情 SEO 页：安全转义 Markdown + nosniff + 零内部堆栈泄露 + Design System v2 Tokens
import { BRAND, brandOgImageUrl } from '../../shared/brand'
import { DESIGN_TOKENS } from '../../shared/designTokens'
import { breadcrumbLd, CSP_HEADER, esc, ldScript, orgLd, SSR_NAV_CSS, ssrHeaderHtml } from '../_seo/render'

interface PostSsrRow {
  _id: string
  title: string
  content: string
  author: string | null
  tag: string | null
  views: number | null
  created_at: number
}

function inlineMd(escaped: string): string {
  return escaped
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>')
}

function mdLite(md: string): string {
  const lines = esc(md).split(/\r?\n/)
  const out: string[] = []
  let inList = false
  let para: string[] = []

  const flushPara = () => {
    if (!para.length) return
    out.push(`<p>${inlineMd(para.join('<br>'))}</p>`)
    para = []
  }
  const closeList = () => {
    if (!inList) return
    out.push('</ul>')
    inList = false
  }

  for (const rawLine of lines) {
    const line = rawLine.trim()
    if (!line) {
      flushPara()
      closeList()
      continue
    }
    const h = line.match(/^(#{1,6})\s+(.+)$/)
    if (h) {
      flushPara()
      closeList()
      const lvl = Math.min(6, Math.max(2, h[1].length + 1))
      out.push(`<h${lvl}>${inlineMd(h[2])}</h${lvl}>`)
      continue
    }
    const bq = line.match(/^&gt;\s*(.+)$/)
    if (bq) {
      flushPara()
      closeList()
      out.push(`<blockquote>${inlineMd(bq[1])}</blockquote>`)
      continue
    }
    const li = line.match(/^(?:[-*]|\d+\.)\s+(.+)$/)
    if (li) {
      flushPara()
      if (!inList) {
        out.push('<ul>')
        inList = true
      }
      out.push(`<li>${inlineMd(li[1])}</li>`)
      continue
    }
    closeList()
    para.push(line)
  }
  flushPara()
  closeList()
  return out.join('\n')
}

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
    const interactiveHref = `/community/posts/${encodeURIComponent(id)}`
    const canonical = `${origin}/p/${encodeURIComponent(id)}`
    const ogImg = brandOgImageUrl(origin)
    const postDesc = (p.content || '').replace(/[#*`>\n]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 150)
    const postLd = [
      breadcrumbLd(origin, [
        { name: '首页', url: '/' },
        { name: '实战社区', url: '/community' },
        { name: p.title, url: `/p/${encodeURIComponent(id)}` },
      ]),
      {
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: p.title,
        description: postDesc,
        mainEntityOfPage: canonical,
        datePublished: new Date(p.created_at).toISOString(),
        author: { '@type': 'Person', name: p.author || `${BRAND.nameZh} 编辑部` },
        publisher: orgLd(origin),
        image: [ogImg],
      },
    ]
    const html = `<!doctype html><html lang="zh-CN"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="${BRAND.primaryHex}">
<title>${esc(p.title)} | ${esc(BRAND.nameZh)} 社区</title>
<meta name="description" content="${esc(postDesc)}">
<meta property="og:site_name" content="${esc(BRAND.name)}"><meta property="og:type" content="article"><meta property="og:url" content="${esc(canonical)}"><meta property="og:title" content="${esc(p.title)} | ${esc(BRAND.nameZh)} 社区"><meta property="og:description" content="${esc(postDesc)}"><meta property="og:image" content="${esc(ogImg)}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${esc(ogImg)}">
<link rel="canonical" href="${esc(canonical)}">
<link rel="icon" type="image/svg+xml" href="/favicon.svg?v=2"><link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png?v=2">
${postLd.map(ldScript).join('')}
<style>*{box-sizing:border-box}body{margin:0;background:${DESIGN_TOKENS.colors.surfaceCard};color:${DESIGN_TOKENS.colors.inkPrimary};font-family:${DESIGN_TOKENS.fonts.sans};line-height:1.8}
${SSR_NAV_CSS}
.wrap{max-width:820px;margin:0 auto;padding:28px 20px 56px}
.top-row{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
a.back{color:${DESIGN_TOKENS.colors.inkSecondary};font-size:13px;text-decoration:none}a.back:hover{color:${DESIGN_TOKENS.colors.inkPrimary}}
.open-cta{display:inline-flex;align-items:center;gap:6px;padding:7px 15px;border-radius:${DESIGN_TOKENS.radii.full};background:${BRAND.primaryHex};color:#fff;font-size:12.5px;font-weight:600;text-decoration:none}
.open-cta:hover{background:${BRAND.primaryHoverHex}}
.paper{background:${DESIGN_TOKENS.colors.surfaceCard};border:1px solid ${DESIGN_TOKENS.colors.borderDefault};border-radius:${DESIGN_TOKENS.radii.xl};padding:26px 30px;margin-top:16px}
h1{font-size:23px;margin:0 0 10px;letter-spacing:0}h2{font-size:17px;margin-top:22px;letter-spacing:0}h3{font-size:15px}
.meta{color:${DESIGN_TOKENS.colors.inkMuted};font-size:12.5px;margin-bottom:16px;display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.badge{background:${BRAND.accentSoftHex};color:${DESIGN_TOKENS.colors.accentFg};border-radius:${DESIGN_TOKENS.radii.full};padding:2px 9px;font-size:11.5px;font-weight:500}
article{border-top:1px solid ${DESIGN_TOKENS.colors.borderDefault};padding-top:18px;font-size:14.5px;color:${DESIGN_TOKENS.colors.inkPrimary}}
article ul{padding-left:20px;margin:8px 0}article li{margin:4px 0}
article blockquote{margin:10px 0;padding:10px 16px;border-left:3px solid ${BRAND.primaryHex};border-radius:0 ${DESIGN_TOKENS.radii.md} ${DESIGN_TOKENS.radii.md} 0;background:${DESIGN_TOKENS.colors.surfaceSky};color:${DESIGN_TOKENS.colors.inkSecondary}}
article code{background:${DESIGN_TOKENS.colors.surfaceSubtle};border:1px solid ${DESIGN_TOKENS.colors.borderDefault};border-radius:${DESIGN_TOKENS.radii.sm};padding:1px 5px;font-size:12.5px;font-family:${DESIGN_TOKENS.fonts.mono}}</style></head><body>
${ssrHeaderHtml('community')}
<main class="wrap">
  <div class="top-row">
    <a class="back" href="/community/posts">← 返回 ${esc(BRAND.nameZh)} 实战社区</a>
    <a class="open-cta" href="${esc(interactiveHref)}">在互动社区页打开（点赞与评论）→</a>
  </div>
  <div class="paper">
    <h1>${esc(p.title)}</h1>
    <div class="meta"><span>${esc(p.author || `${BRAND.nameZh} 编辑部`)}</span>${p.tag ? `<span class="badge">${esc(p.tag)}</span>` : ''}<span>${new Date(p.created_at).toLocaleDateString('zh-CN')}</span><span>${Number(p.views || 0)} 阅读</span></div>
    <article>${mdLite(p.content || '')}</article>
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
