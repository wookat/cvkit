// Edge 同源 HTML 注入器：保留 Vite SPA JS/CSS Bundle 零损耗水合，同时为搜索引擎与 AI 爬虫注入路由专属 Meta/Canonical/Schema/语义正文
import { BRAND, brandDisplayName, brandOgImageUrl } from '../shared/brand'
import { esc } from './_seo/render'

export interface SpaSeoOptions {
  origin: string
  /** 当前页面规范路径（以 / 开头，例如 /templates 或 /docs/mcp-setup） */
  canonicalPath: string
  lang?: 'en' | 'zh' | 'zh-TW' | 'ja' | 'ko' | 'de' | 'fr'
  htmlLang?: string
  ogLocale?: string
  title: string
  desc: string
  keywords?: string
  ogType?: 'website' | 'article'
  ogImage?: string
  /** 可选自定义 hreflang 列表（若省略则移除首页多语种 hreflang，避免子页误指回首页） */
  hreflangs?: ReadonlyArray<{ lang: string; path: string }>
  jsonLd: unknown
  snapshotHtml: string
  status?: number
}

export function rewriteSpaHtml(sourceHtml: string, opts: SpaSeoOptions): string {
  const origin = opts.origin.replace(/\/+$/, '')
  const canonical = `${origin}${opts.canonicalPath}`
  const lang = opts.lang ?? 'en'
  const htmlLang = opts.htmlLang ?? (lang === 'zh' ? 'zh-CN' : lang)
  const ogLocale = opts.ogLocale ?? (lang === 'zh' ? 'zh_CN' : 'en_US')
  const siteName = brandDisplayName(lang)
  const ogImg = opts.ogImage || brandOgImageUrl(origin, lang)
  const ogType = opts.ogType ?? 'website'
  const ldJson = JSON.stringify(opts.jsonLd).replace(/</g, '\\u003c')

  let out = sourceHtml
    .replace(/<html lang="[^"]*">/, `<html lang="${esc(htmlLang)}">`)
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(opts.title)}</title>`)
    .replace(
      /<meta\s+name="description"[\s\S]*?\/>/,
      `<meta name="description" content="${esc(opts.desc)}" />`,
    )
    .replace(
      /<link\s+rel="canonical"\s+href="[^"]*"\s*\/>/,
      `<link rel="canonical" href="${esc(canonical)}" />`,
    )
    .replace(
      /<meta\s+property="og:site_name"\s+content="[^"]*"\s*\/>/,
      `<meta property="og:site_name" content="${esc(siteName)}" />`,
    )
    .replace(
      /<meta\s+property="og:type"\s+content="[^"]*"\s*\/>/,
      `<meta property="og:type" content="${esc(ogType)}" />`,
    )
    .replace(
      /<meta\s+property="og:url"\s+content="[^"]*"\s*\/>/,
      `<meta property="og:url" content="${esc(canonical)}" />`,
    )
    .replace(
      /<meta\s+property="og:locale"\s+content="[^"]*"\s*\/>/,
      `<meta property="og:locale" content="${esc(ogLocale)}" />`,
    )
    .replace(
      /<meta\s+property="og:title"\s+content="[^"]*"\s*\/>/,
      `<meta property="og:title" content="${esc(opts.title)}" />`,
    )
    .replace(
      /<meta\s+property="og:description"[\s\S]*?\/>/,
      `<meta property="og:description" content="${esc(opts.desc)}" />`,
    )
    .replace(
      /<meta\s+property="og:image"\s+content="[^"]*"\s*\/>/,
      `<meta property="og:image" content="${esc(ogImg)}" />`,
    )
    .replace(
      /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/>/,
      `<meta name="twitter:title" content="${esc(opts.title)}" />`,
    )
    .replace(
      /<meta\s+name="twitter:description"[\s\S]*?\/>/,
      `<meta name="twitter:description" content="${esc(opts.desc)}" />`,
    )
    .replace(
      /<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/>/,
      `<meta name="twitter:image" content="${esc(ogImg)}" />`,
    )
    .replace(
      /<script type="application\/ld\+json">[\s\S]*?<\/script>/,
      `<script type="application/ld+json">${ldJson}</script>`,
    )
    .replace(
      /<div id="root">[\s\S]*?<\/div>(?=\s*(?:<\/body>|<script))/,
      `<div id="root">${opts.snapshotHtml}\n    </div>`,
    )

  if (opts.keywords) {
    out = out.replace(
      /<meta\s+name="keywords"[\s\S]*?\/>/,
      `<meta name="keywords" content="${esc(opts.keywords)}" />`,
    )
  }

  // 替换或清除根首页的 hreflang 块，避免子页（如 /docs/mcp-setup）错误声明 hreflang 指向首页
  const hreflangBlock = opts.hreflangs?.length
    ? opts.hreflangs
        .map(h => `<link rel="alternate" hreflang="${esc(h.lang)}" href="${esc(`${origin}${h.path}`)}" />`)
        .join('\n    ')
    : ''
  out = out.replace(/(?:\s*<link\s+rel="alternate"\s+hreflang="[^"]*"\s+href="[^"]*"\s*\/>)+/g, hreflangBlock ? `\n    ${hreflangBlock}` : '')

  return out
}

export function spaSnapshotShell(inner: string, opts: { brand?: string; homeHref?: string } = {}): string {
  const brand = opts.brand || BRAND.name
  const homeHref = opts.homeHref || '/'
  return `
      <main style="max-width:980px;margin:0 auto;padding:36px 20px;font-family:'Inter',-apple-system,BlinkMacSystemFont,'Noto Sans SC','Noto Sans JP','Noto Sans KR',sans-serif;color:#141B29;line-height:1.7">
        <header style="display:flex;align-items:center;justify-content:space-between;gap:16px;padding-bottom:16px;border-bottom:1px solid #E2EAF4">
          <a href="${esc(homeHref)}" style="font-size:18px;font-weight:700;color:#141B29;text-decoration:none">${esc(brand)}</a>
          <nav aria-label="Primary Navigation" style="display:flex;gap:16px;flex-wrap:wrap;font-size:14px">
            <a href="/templates" style="color:#126CE0">Templates</a>
            <a href="/master" style="color:#126CE0">Master CV</a>
            <a href="/docs" style="color:#126CE0">Guide</a>
            <a href="/community" style="color:#126CE0">Community</a>
            <a href="/jianli" style="color:#126CE0">职业简历</a>
          </nav>
        </header>
        ${inner}
        <footer style="margin-top:32px;padding-top:18px;border-top:1px solid #E2EAF4;font-size:13px;color:#5B6B84">
          <p><a href="/">English</a> · <a href="/zh">简体中文</a> · <a href="/zh-tw">繁體中文</a> · <a href="/ja">日本語</a> · <a href="/ko">한국어</a> · <a href="/de">Deutsch</a> · <a href="/fr">Français</a> · <a href="/en/privacy">Privacy</a> · <a href="/en/terms">Terms</a> · <a href="/llms.txt">llms.txt</a></p>
        </footer>
      </main>`
}

export async function serveSpaSeo(
  context: EventContext<unknown, string, Record<string, unknown>>,
  opts: Omit<SpaSeoOptions, 'origin'>,
): Promise<Response> {
  const env = context.env as { ASSETS: Fetcher }
  const origin = new URL(context.request.url).origin
  const res = await env.ASSETS.fetch(new Request(new URL('/index.html', context.request.url)))
  const html = rewriteSpaHtml(await res.text(), { ...opts, origin })
  return new Response(html, {
    status: opts.status ?? 200,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'no-cache, must-revalidate',
      'x-content-type-options': 'nosniff',
    },
  })
}
