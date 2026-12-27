import { serveLocalizedLanding } from './_i18nLanding'

export const onRequestGet: PagesFunction = context => serveLocalizedLanding(context, 'zh-TW')
