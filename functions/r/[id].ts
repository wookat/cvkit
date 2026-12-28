// /r/:id 公开分享简历真实皮肤 SSR 页：同构 renderPaper + 200 套旗舰皮肤 CSS + 持久化 paper_opts + 可收录 SEO
import { BRAND, brandOgImageUrl } from '../../shared/brand'
import { skinHref } from '../../shared/compose'
import { DESIGN_TOKENS } from '../../shared/designTokens'
import { migrateLegacyCodeCvMd } from '../../shared/cvmdMigrate'
import { DEFAULT_TEMPLATE_ID } from '../../shared/templateCatalogMeta'
import {
  buildPaperExtraCss,
  FONT_STYLESHEETS,
  PAPER_DIMENSIONS,
  PAPER_RESET,
  resolvePaperSize,
} from '../../web/src/features/resume/renderContract'
import { TPL_SET } from '../_catalog'
import { renderPaper, sanitizePaperOptions, sanitizePhotoDataUrl, templateSeed } from '../_paper'
import { PUBLIC_RESUME_CSP, esc, SSR_BRAND_MARK_HTML } from '../_seo/render'

const SAFE_SKIN_RE = /^\/css\/style_[A-Za-z0-9_-]+\.css$/

export const onRequestGet: PagesFunction = async (context) => {
  try {
    const env = context.env as { DB: D1Database; ASSETS?: { fetch: (r: Request) => Promise<Response> } }
    const id = String(context.params.id || '')
    if (!id || id.length > 128) return new Response('简历不存在', { status: 404, headers: { 'x-content-type-options': 'nosniff' } })

    const r = await env.DB.prepare('SELECT title, template_id, content_md, updated_at FROM resume WHERE id=?').bind(id).first<{
      title: string
      template_id: string
      content_md: string
      updated_at: number
    }>()
    if (!r) return new Response('简历不存在', { status: 404, headers: { 'x-content-type-options': 'nosniff' } })

    const exRes = await env.DB.prepare('SELECT field_key, value_md FROM resume_extra WHERE resume_id=?').bind(id).all<{
      field_key: string
      value_md: string
    }>()
    const exMap = new Map((exRes.results ?? []).map(x => [x.field_key, x.value_md]))
    if (exMap.get('share_on') !== '1') return new Response('该简历未公开分享', { status: 404, headers: { 'x-content-type-options': 'nosniff' } })

    let opts = {}
    const optsRaw = exMap.get('paper_opts')
    if (optsRaw) {
      try { opts = sanitizePaperOptions(JSON.parse(optsRaw)) } catch {}
    }
    const photo = sanitizePhotoDataUrl(exMap.get('photo'))
    const rawTpl = String(r.template_id || '').replace(/^cv-/, '')
    const safeTpl = TPL_SET.has(rawTpl) ? rawTpl : DEFAULT_TEMPLATE_ID
    const seed = await templateSeed(env, context.request.url, safeTpl).catch((): { slug?: string } => ({}))
    const contentMd = migrateLegacyCodeCvMd(r.content_md || '')
    const paperHtml = renderPaper(contentMd, seed, opts, photo)
    const paperExtraCss = buildPaperExtraCss(opts)
    const paperDim = PAPER_DIMENSIONS[resolvePaperSize(opts, seed)]
    const candidateSkin = skinHref(seed.slug || safeTpl)
    const skin = SAFE_SKIN_RE.test(candidateSkin) ? candidateSkin : `/css/style_${DEFAULT_TEMPLATE_ID}.css`

    const origin = new URL(context.request.url).origin
    const title = r.title || '公开简历'
    const desc = contentMd.replace(/[#*:`\n]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 150)

    const canonical = `${origin}/r/${encodeURIComponent(id)}`
    const ogImg = brandOgImageUrl(origin)

    const html = `<!doctype html><html lang="zh-CN"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="${BRAND.primaryHex}">
<title>${esc(title)} | ${esc(BRAND.nameZh)} 简历分享</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${esc(canonical)}">
<meta property="og:site_name" content="${esc(BRAND.name)}">
<meta property="og:url" content="${esc(canonical)}">
<meta property="og:title" content="${esc(title)} | ${esc(BRAND.nameZh)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:type" content="article">
<meta property="og:image" content="${esc(ogImg)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${esc(ogImg)}">
<link rel="icon" type="image/svg+xml" href="/favicon.svg?v=2">
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png?v=2">
<link rel="stylesheet" href="/common.css">
<link rel="stylesheet" href="${esc(skin)}">
${FONT_STYLESHEETS.map(href => `<link rel="stylesheet" href="${esc(href)}">`).join('\n')}
<style>
${PAPER_RESET}
body{margin:0;background:${DESIGN_TOKENS.colors.surfaceCanvas};background-image:radial-gradient(${DESIGN_TOKENS.colors.borderFloating} 1px,transparent 1px);background-size:20px 20px;font-family:${DESIGN_TOKENS.fonts.sans};color:${DESIGN_TOKENS.colors.inkPrimary}}
.bar{position:sticky;top:0;z-index:20;background:${DESIGN_TOKENS.colors.surfaceCard};border-bottom:1px solid ${DESIGN_TOKENS.colors.borderDefault};min-height:56px;padding:8px 20px;display:flex;align-items:center;gap:12px;flex-wrap:wrap;font-size:13px}
.bar a.brand{display:inline-flex;align-items:center;gap:8px;font-weight:700;font-size:15px;letter-spacing:0;color:${DESIGN_TOKENS.colors.inkPrimary};text-decoration:none}
.bar .title{font-weight:600;color:${DESIGN_TOKENS.colors.inkPrimary}}
.bar .meta{color:${DESIGN_TOKENS.colors.inkMuted};font-size:12px}
.bar .nav-lnk{color:${DESIGN_TOKENS.colors.inkSecondary};text-decoration:none;font-size:13px;padding:5px 12px;border-radius:${DESIGN_TOKENS.radii.full}}.bar .nav-lnk:hover{background:${DESIGN_TOKENS.colors.surfaceSubtle};color:${DESIGN_TOKENS.colors.inkPrimary}}
.bar .cta{margin-left:auto;background:${BRAND.primaryHex};color:#fff;padding:7px 15px;border-radius:${DESIGN_TOKENS.radii.full};text-decoration:none;font-weight:600;font-size:13px}.bar .cta:hover{background:${BRAND.primaryHoverHex}}
.stage{padding:24px 12px 48px;overflow:auto}
.paper-shell{width:${paperDim.widthPx}px;margin:0 auto;background:#fff;border:1px solid ${DESIGN_TOKENS.colors.borderControl};position:relative;contain:layout style}
@media(max-width:840px){.paper-shell{zoom:.46}}
@page{size:${paperDim.cssPage} portrait;margin:0}
@media print{body{background:#fff;background-image:none}.bar{display:none}.stage{padding:0}.paper-shell{border:0;zoom:1;contain:none}}
</style>${paperExtraCss ? `\n<style>${paperExtraCss}</style>` : ''}</head><body>
<header class="bar">
  <a class="brand" href="/">${SSR_BRAND_MARK_HTML}<span>${esc(BRAND.nameZh)}</span></a>
  <a class="nav-lnk" href="/gallery">简历广场</a>
  <span class="title">「${esc(title)}」</span>
  <span class="meta">更新于 ${new Date(r.updated_at).toLocaleDateString('zh-CN')} · 由 ${esc(BRAND.nameZh)} 制作</span>
  <a class="cta" href="/editor?tpl=${encodeURIComponent(safeTpl)}">用同款模板制作我的简历 →</a>
</header>
<main class="stage"><div class="paper-shell">${paperHtml}</div></main>
</body></html>`

    return new Response(html, {
      headers: {
        'content-type': 'text/html; charset=utf-8',
        'cache-control': 'public, max-age=300, s-maxage=300',
        'content-security-policy': PUBLIC_RESUME_CSP,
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
