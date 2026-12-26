// sitemap.xml：模板详情页 + 有效公开简历（JOIN resume 过滤孤儿行）+ 帖子页（XML 安全转义）
import { TPL_IDS } from './_catalog'
import { OCCUPATIONS } from './_seo/data'
import { esc } from './_seo/render'

export const onRequestGet: PagesFunction = async context => {
  const env = context.env as { DB: D1Database }
  const origin = new URL(context.request.url).origin
  const posts = await env.DB.prepare("SELECT _id FROM posts WHERE deleted=0 AND status='published' LIMIT 500").all<{
    _id: string
  }>()
  const shared = await env.DB.prepare(
    "SELECT r.id FROM resume r JOIN resume_extra e ON e.resume_id=r.id WHERE e.field_key='share_on' AND e.value_md='1' LIMIT 200",
  ).all<{ id: string }>()
  const urls = [
    '',
    '/docs',
    '/docs/quick-start',
    '/docs/cvmd-syntax',
    '/docs/layout-media',
    '/docs/mcp-setup',
    '/docs/agent-records',
    '/docs/agent-control',
    '/gallery',
    '/community',
    '/jianli',
    ...OCCUPATIONS.flatMap(o => [
      `/community/guides/${o.slug}`,
      `/jianli/${o.slug}`,
      `/jianli/${o.slug}/zenmexie`,
      `/jianli/${o.slug}/fanwen`,
    ]),
    ...(shared.results ?? []).map(r => `/r/${encodeURIComponent(r.id)}`),
    ...TPL_IDS.map(id => `/t/${encodeURIComponent(id)}`),
    ...(posts.results ?? []).map(p => `/p/${encodeURIComponent(p._id)}`),
  ]
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(u => `  <url><loc>${esc(`${origin}${u}`)}</loc></url>`).join('\n')}
</urlset>`
  return new Response(xml, {
    headers: { 'content-type': 'application/xml; charset=utf-8', 'x-content-type-options': 'nosniff' },
  })
}
