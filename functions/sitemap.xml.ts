// sitemap.xml：7 语种首页（带 xhtml:link hreflang 互链）+ 全球多语种高意图专题页 + 200 套官方旗舰模板详情页 + 职业指南 + 公开简历与帖子（零重复 URL）
import { TPL_IDS } from './_catalog'
import { OCCUPATIONS } from './_seo/data'
import { esc } from './_seo/render'

interface HreflangAlt {
  lang: string
  path: string
}

interface SitemapEntry {
  path: string
  changefreq: 'daily' | 'weekly' | 'monthly'
  priority: string
  lastmod?: string
  alternates?: ReadonlyArray<HreflangAlt>
}

const HOME_HREFLANGS: ReadonlyArray<HreflangAlt> = [
  { lang: 'en', path: '/' },
  { lang: 'zh-CN', path: '/zh' },
  { lang: 'zh-TW', path: '/zh-tw' },
  { lang: 'ja', path: '/ja' },
  { lang: 'ko', path: '/ko' },
  { lang: 'de', path: '/de' },
  { lang: 'fr', path: '/fr' },
  { lang: 'x-default', path: '/' },
]

const GUIDE_HREFLANGS: ReadonlyArray<HreflangAlt> = [
  { lang: 'en', path: '/en/ats-resume-templates' },
  { lang: 'zh-CN', path: '/jianli' },
  { lang: 'ja', path: '/ja/rirekisho' },
  { lang: 'ko', path: '/ko/resume-templates' },
  { lang: 'de', path: '/de/lebenslauf-vorlagen' },
  { lang: 'fr', path: '/fr/modele-cv-gratuit' },
  { lang: 'x-default', path: '/en/ats-resume-templates' },
]

const MASTER_HREFLANGS: ReadonlyArray<HreflangAlt> = [
  { lang: 'en', path: '/en/master-cv' },
  { lang: 'zh-CN', path: '/master' },
  { lang: 'x-default', path: '/master' },
]

const PRIVACY_HREFLANGS: ReadonlyArray<HreflangAlt> = [
  { lang: 'zh-CN', path: '/privacy' },
  { lang: 'en', path: '/en/privacy' },
  { lang: 'x-default', path: '/en/privacy' },
]

const TERMS_HREFLANGS: ReadonlyArray<HreflangAlt> = [
  { lang: 'zh-CN', path: '/terms' },
  { lang: 'en', path: '/en/terms' },
  { lang: 'x-default', path: '/en/terms' },
]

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
    // 7 语种首页（双向 hreflang 互链）
    { path: '/', changefreq: 'daily', priority: '1.0', lastmod: today, alternates: HOME_HREFLANGS },
    { path: '/zh', changefreq: 'daily', priority: '1.0', lastmod: today, alternates: HOME_HREFLANGS },
    { path: '/zh-tw', changefreq: 'daily', priority: '0.95', lastmod: today, alternates: HOME_HREFLANGS },
    { path: '/ja', changefreq: 'daily', priority: '0.95', lastmod: today, alternates: HOME_HREFLANGS },
    { path: '/ko', changefreq: 'daily', priority: '0.95', lastmod: today, alternates: HOME_HREFLANGS },
    { path: '/de', changefreq: 'daily', priority: '0.95', lastmod: today, alternates: HOME_HREFLANGS },
    { path: '/fr', changefreq: 'daily', priority: '0.95', lastmod: today, alternates: HOME_HREFLANGS },

    // 全球多语种高意图专题页（双向 hreflang 互链）
    { path: '/en/ats-resume-templates', changefreq: 'weekly', priority: '0.95', lastmod: today, alternates: GUIDE_HREFLANGS },
    { path: '/ja/rirekisho', changefreq: 'weekly', priority: '0.92', lastmod: today, alternates: GUIDE_HREFLANGS },
    { path: '/ko/resume-templates', changefreq: 'weekly', priority: '0.92', lastmod: today, alternates: GUIDE_HREFLANGS },
    { path: '/de/lebenslauf-vorlagen', changefreq: 'weekly', priority: '0.92', lastmod: today, alternates: GUIDE_HREFLANGS },
    { path: '/fr/modele-cv-gratuit', changefreq: 'weekly', priority: '0.92', lastmod: today, alternates: GUIDE_HREFLANGS },
    { path: '/jianli', changefreq: 'weekly', priority: '0.92', lastmod: today, alternates: GUIDE_HREFLANGS },

    // 大简历母库与海外竞品对比页
    { path: '/en/master-cv', changefreq: 'weekly', priority: '0.95', lastmod: today, alternates: MASTER_HREFLANGS },
    { path: '/master', changefreq: 'weekly', priority: '0.95', lastmod: today, alternates: MASTER_HREFLANGS },
    { path: '/en/alternatives/zety', changefreq: 'weekly', priority: '0.9', lastmod: today },
    { path: '/en/alternatives/resume-io', changefreq: 'weekly', priority: '0.9', lastmod: today },
    { path: '/en/alternatives/canva', changefreq: 'weekly', priority: '0.9', lastmod: today },
    { path: '/en/alternatives/flowcv', changefreq: 'weekly', priority: '0.9', lastmod: today },

    // 核心产品枢纽与文档
    { path: '/templates', changefreq: 'daily', priority: '0.95', lastmod: today },
    { path: '/gallery', changefreq: 'daily', priority: '0.85', lastmod: today },
    { path: '/community', changefreq: 'daily', priority: '0.85', lastmod: today },
    { path: '/docs', changefreq: 'weekly', priority: '0.85', lastmod: today },
    { path: '/docs/quick-start', changefreq: 'monthly', priority: '0.8', lastmod: today },
    { path: '/docs/cvmd-syntax', changefreq: 'monthly', priority: '0.8', lastmod: today },
    { path: '/docs/layout-media', changefreq: 'monthly', priority: '0.75', lastmod: today },
    { path: '/docs/mcp-setup', changefreq: 'weekly', priority: '0.85', lastmod: today },
    { path: '/docs/agent-records', changefreq: 'monthly', priority: '0.75', lastmod: today },
    { path: '/docs/agent-control', changefreq: 'monthly', priority: '0.75', lastmod: today },

    // 双语法律条款
    { path: '/privacy', changefreq: 'monthly', priority: '0.5', lastmod: today, alternates: PRIVACY_HREFLANGS },
    { path: '/en/privacy', changefreq: 'monthly', priority: '0.5', lastmod: today, alternates: PRIVACY_HREFLANGS },
    { path: '/terms', changefreq: 'monthly', priority: '0.5', lastmod: today, alternates: TERMS_HREFLANGS },
    { path: '/en/terms', changefreq: 'monthly', priority: '0.5', lastmod: today, alternates: TERMS_HREFLANGS },

    // 13 大中文职业简历模板 / 怎么写 / 范文（仅收录规范 SSR 路径，去重 SPA 壳）
    ...OCCUPATIONS.flatMap<SitemapEntry>(o => [
      { path: `/jianli/${o.slug}`, changefreq: 'weekly', priority: '0.85', lastmod: o.updated || today },
      { path: `/jianli/${o.slug}/zenmexie`, changefreq: 'monthly', priority: '0.8', lastmod: o.updated || today },
      { path: `/jianli/${o.slug}/fanwen`, changefreq: 'monthly', priority: '0.8', lastmod: o.updated || today },
    ]),

    // 200 套官方旗舰多语种模板详情页
    ...TPL_IDS.map<SitemapEntry>(id => ({
      path: `/t/${encodeURIComponent(id)}`,
      changefreq: 'monthly',
      priority: '0.75',
      lastmod: today,
    })),

    // 用户公开分享简历与社区帖子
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
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${entries
  .map(e => {
    const loc = e.path === '/' ? `${origin}/` : `${origin}${e.path}`
    const alts = e.alternates
      ? e.alternates
          .map(a => `<xhtml:link rel="alternate" hreflang="${esc(a.lang)}" href="${esc(a.path === '/' ? `${origin}/` : `${origin}${a.path}`)}" />`)
          .join('')
      : ''
    return `  <url><loc>${esc(loc)}</loc>${e.lastmod ? `<lastmod>${esc(e.lastmod)}</lastmod>` : ''}<changefreq>${e.changefreq}</changefreq><priority>${e.priority}</priority>${alts}</url>`
  })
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
