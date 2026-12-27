import { rewriteHtmlForLocale, serveLocalizedLanding } from '../_i18nLanding'

export function rewriteHtmlToEnglish(sourceHtml: string, origin: string): string {
  return rewriteHtmlForLocale(sourceHtml, origin, 'en')
}

export const onRequestGet: PagesFunction = context => serveLocalizedLanding(context, 'en')
