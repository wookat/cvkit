import { renderLegalPage } from '../_legal'

export const onRequestGet: PagesFunction = async context => {
  const origin = new URL(context.request.url).origin
  return renderLegalPage(origin, 'privacy', 'en')
}
