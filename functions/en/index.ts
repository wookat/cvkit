import { rewriteHtmlForLocale } from '../_i18nLanding'

export function rewriteHtmlToEnglish(sourceHtml: string, origin: string): string {
  return rewriteHtmlForLocale(sourceHtml, origin, 'en')
}

// Canonical English landing is now root `/` — permanently 301 redirect `/en` to `/` to avoid duplicate content
// Attach a short-lived SameSite hint cookie (with private no-store) so browsers redirected from `/en` lock English
// instead of auto-redirecting to `/zh` on Chinese/geo browsers, while search crawlers ignore cookies and keep `/` English.
export const onRequestGet: PagesFunction = context => {
  const url = new URL(context.request.url)
  const target = `${url.origin}/${url.search}`
  return new Response(null, {
    status: 301,
    headers: {
      location: target,
      'set-cookie': 'cvkit_lang_hint=en; Path=/; Max-Age=300; SameSite=Lax',
      'cache-control': 'private, no-store',
    },
  })
}
