// sitemap.xml：核心产品枢纽 + 职业简历指南 + 200 套官方旗舰模板详情页 + 公开分享简历 + 社区帖子（XML 安全转义 + priority/changefreq）
import { TPL_IDS } from './_catalog'
import { OCCUPATIONS } from './_seo/data'
import { esc } from './_seo/render'

interface SitemapEntry {
  path: string
  changefreq: 'daily' | 'weekly' | 'monthly'
  priority: string
  lastmod?: string
}

function isoDate(ts?: number | null): string {
  const d = ts && Number.isFinite(ts) && ts > 0 ? new Date(ts) : new Date()
  return d.toISOString().slice(0, 10)
}

export const onRequestGet: PagesFunction = async context => {
  const env = context.env as { DB: D1Database }
  const origin = new URL(context.request.url).origin
  const today = isoDate()

  const posts = await env.DB.prepare(
    "SELECT _id, updated_at FROM posts WHERE deleted=0 AND status='published' ORDER BY updated_at DESC LIMIT 500",
  ).all<{ _id: string; updated_at: number | null }>()
  const shared = await env.DB.prepare(
    "SELECT r.id, r.updated_at FROM resume r JOIN resume_extra e ON e.resume_id=r.id WHERE e.field_key='share_on' AND e.value_md='1' ORDER BY r.updated_at DESC LIMIT 200",
  ).all<{ id: string; updated_at: number | null }>()

  const entries: SitemapEntry[] = [
    { path: '', changefreq: 'daily', priority: '1.0', lastmod: today },
    { path: '/zh', changefreq: 'daily', priority: '1.0', lastmod: today },
    { path: '/zh-tw', changefreq: 'daily', priority: '0.95', lastmod: today },
    { path: '/ja', changefreq: 'daily', priority: '0.95', lastmod: today },
    { path: '/ko', changefreq: 'daily', priority: '0.95', lastmod: today },
    { path: '/de', changefreq: 'daily', priority: '0.95', lastmod: today },
    { path: '/fr', changefreq: 'daily', priority: '0.95', lastmod: today },
    { path: '/en/ats-resume-templates', changefreq: 'weekly', priority: '0.95', lastmod: today },
    { path: '/en/master-cv', changefreq: 'weekly', priority: '0.95', lastmod: today },
    { path: '/en/alternatives/zety', changefreq: 'weekly', priority: '0.9', lastmod: today },
    { path: '/en/alternatives/resume-io', changefreq: 'weekly', priority: '0.9', lastmod: today },
    { path: '/templates', changefreq: 'daily', priority: '0.95', lastmod: today },
    { path: '/master', changefreq: 'weekly', priority: '0.95', lastmod: today },
    { path: '/jianli', changefreq: 'weekly', priority: '0.9', lastmod: today },
    { path: '/gallery', changefreq: 'daily', priority: '0.85', lastmod: today },
    { path: '/community', changefreq: 'daily', priority: '0.85', lastmod: today },
    { path: '/docs', changefreq: 'weekly', priority: '0.8', lastmod: today },
    { path: '/privacy', changefreq: 'monthly', priority: '0.5', lastmod: today },
    { path: '/terms', changefreq: 'monthly', priority: '0.5', lastmod: today },
    { path: '/en/privacy', changefreq: 'monthly', priority: '0.5', lastmod: today },
    { path: '/en/terms', changefreq: 'monthly', priority: '0.5', lastmod: today },
    { path: '/docs/quick-start', changefreq: 'monthly', priority: '0.75', lastmod: today },
    { path: '/docs/cvmd-syntax', changefreq: 'monthly', priority: '0.75', lastmod: today },
    { path: '/docs/layout-media', changefreq: 'monthly', priority: '0.75', lastmod: today },
    { path: '/docs/mcp-setup', changefreq: 'weekly', priority: '0.8', lastmod: today },
    { path: '/docs/agent-records', changefreq: 'monthly', priority: '0.7', lastmod: today },
    { path: '/docs/agent-control', changefreq: 'monthly', priority: '0.7', lastmod: today },
    ...OCCUPATIONS.flatMap<SitemapEntry>(o => [
      { path: `/jianli/${o.slug}`, changefreq: 'weekly', priority: '0.85', lastmod: o.updated || today },
      { path: `/jianli/${o.slug}/zenmexie`, changefreq: 'monthly', priority: '0.8', lastmod: o.updated || today },
      { path: `/jianli/${o.slug}/fanwen`, changefreq: 'monthly', priority: '0.8', lastmod: o.updated || today },
      { path: `/community/guides/${o.slug}`, changefreq: 'monthly', priority: '0.75', lastmod: o.updated || today },
    ]),
    ...TPL_IDS.map<SitemapEntry>(id => ({
      path: `/t/${encodeURIComponent(id)}`,
      changefreq: 'monthly',
      priority: '0.75',
    })),
    ...(shared.results ?? []).map<SitemapEntry>(r => ({
      path: `/r/${encodeURIComponent(r.id)}`,
      changefreq: 'weekly',
      priority: '0.65',
      lastmod: isoDate(r.updated_at),
    })),
    ...(posts.results ?? []).map<SitemapEntry>(p => ({
      path: `/p/${encodeURIComponent(p._id)}`,
      changefreq: 'weekly',
      priority: '0.65',
      lastmod: isoDate(p.updated_at),
    })),
  ]

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries
  .map(
    e =>
      `  <url><loc>${esc(`${origin}${e.path}`)}</loc>${e.lastmod ? `<lastmod>${esc(e.lastmod)}</lastmod>` : ''}<changefreq>${e.changefreq}</changefreq><priority>${e.priority}</priority></url>`,
  )
  .join('\n')}
</urlset>`

  return new Response(xml, {
    headers: {
      'content-type': 'application/xml; charset=utf-8',
      'cache-control': 'public, max-age=1800, s-maxage=3600',
      'x-content-type-options': 'nosniff',
    },
  })
}
