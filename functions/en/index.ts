import { rewriteHtmlForLocale } from '../_i18nLanding'

export function rewriteHtmlToEnglish(sourceHtml: string, origin: string): string {
  return rewriteHtmlForLocale(sourceHtml, origin, 'en')
}

const CRAWLER_UA_RE =
  /googlebot|bingbot|baiduspider|bytespider|sogou|yisouspider|360spider|yandex|duckduckbot|applebot|gptbot|oai-searchbot|chatgpt-user|perplexitybot|claudebot|claude-searchbot|anthropic-ai|facebookexternalhit|twitterbot|linkedinbot|slackbot/i

// Canonical English landing is root `/` — search/AI crawlers receive permanent 301 to `/` for clean SEO consolidation,
// while interactive human browsers receive uncached 302 to `/?lang=en` + hint cookie so the SPA locks English
// and strips `?lang=en` cleanly without bouncing zh/geo browsers back to `/zh`.
export const onRequestGet: PagesFunction = context => {
  const url = new URL(context.request.url)
  const ua = (context.request.headers.get('user-agent') || '').trim()
  const isHumanBrowser = /\bMozilla\/5\.0\b/i.test(ua) && !CRAWLER_UA_RE.test(ua)

  if (isHumanBrowser) {
    const nextUrl = new URL(`${url.origin}/${url.search}`)
    if (!nextUrl.searchParams.has('lang')) nextUrl.searchParams.set('lang', 'en')
    return new Response(null, {
      status: 302,
      headers: {
        location: nextUrl.toString(),
        'set-cookie': 'cvkit_lang_hint=en; Path=/; Max-Age=300; SameSite=Lax',
        'cache-control': 'private, no-store',
        vary: 'User-Agent',
      },
    })
  }

  const target = `${url.origin}/${url.search}`
  return new Response(null, {
    status: 301,
    headers: {
      location: target,
      'set-cookie': 'cvkit_lang_hint=en; Path=/; Max-Age=300; SameSite=Lax',
      'cache-control': 'private, no-store',
      vary: 'User-Agent',
    },
  })
}
