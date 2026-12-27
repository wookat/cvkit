import { rewriteHtmlForLocale } from '../_i18nLanding'

export function rewriteHtmlToEnglish(sourceHtml: string, origin: string): string {
  return rewriteHtmlForLocale(sourceHtml, origin, 'en')
}

// Canonical English landing is now root `/` — permanently 301 redirect `/en` to `/` to avoid duplicate content
export const onRequestGet: PagesFunction = context => {
  const url = new URL(context.request.url)
  const target = `${url.origin}/${url.search}`
  return Response.redirect(target, 301)
}
