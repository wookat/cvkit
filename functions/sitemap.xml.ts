// sitemap.xml：7 语种首页（带 xhtml:link hreflang 互链）+ 全球多语种高意图专题页 + 德法合规页 + 官方旗舰模板详情页 + 中文职业指南 + 公开简历与帖子（零重复 URL）
import { HREFLANG_GROUPS, type HreflangEntry } from '../shared/hreflang'
import { TPL_IDS } from './_catalog'
import { OCCUPATIONS } from './_seo/data'
import { esc } from './_seo/render'

interface SitemapEntry {
  path: string
  changefreq: 'daily' | 'weekly' | 'monthly'
  priority: string
  lastmod?: string
  alternates?: ReadonlyArray<HreflangEntry>
}

const HOME_HREFLANGS = HREFLANG_GROUPS.landing
const GUIDE_HREFLANGS = HREFLANG_GROUPS['templates-hub']
const MASTER_HREFLANGS = HREFLANG_GROUPS.master
const PRIVACY_HREFLANGS = HREFLANG_GROUPS.privacy
const TERMS_HREFLANGS = HREFLANG_GROUPS.terms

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

    // 全球多语种高意图专题页（双向 hreflang 互链 + 日韩法垂直细分页）
    { path: '/en/ats-resume-templates', changefreq: 'weekly', priority: '0.95', lastmod: today, alternates: GUIDE_HREFLANGS },
    { path: '/en/ats-benchmark-2026', changefreq: 'weekly', priority: '0.94', lastmod: today },
    { path: '/ja/rirekisho', changefreq: 'weekly', priority: '0.92', lastmod: today, alternates: GUIDE_HREFLANGS },
    { path: '/ja/shokumu-keirekisho', changefreq: 'weekly', priority: '0.92', lastmod: today },
    { path: '/ko/resume-templates', changefreq: 'weekly', priority: '0.92', lastmod: today, alternates: GUIDE_HREFLANGS },
    { path: '/ko/career-description', changefreq: 'weekly', priority: '0.92', lastmod: today },
    { path: '/de/lebenslauf-vorlagen', changefreq: 'weekly', priority: '0.92', lastmod: today, alternates: GUIDE_HREFLANGS },
    { path: '/fr/modele-cv-gratuit', changefreq: 'weekly', priority: '0.92', lastmod: today, alternates: GUIDE_HREFLANGS },
    { path: '/fr/cv-alternance', changefreq: 'weekly', priority: '0.92', lastmod: today },
    { path: '/jianli', changefreq: 'weekly', priority: '0.92', lastmod: today, alternates: GUIDE_HREFLANGS },

    // 大简历母库与海外竞品对比页
    { path: '/en/master-cv', changefreq: 'weekly', priority: '0.95', lastmod: today, alternates: MASTER_HREFLANGS },
    { path: '/master', changefreq: 'weekly', priority: '0.95', lastmod: today, alternates: MASTER_HREFLANGS },
    { path: '/en/alternatives/overleaf-jakes-resume', changefreq: 'weekly', priority: '0.92', lastmod: today },
    { path: '/en/alternatives/teal', changefreq: 'weekly', priority: '0.92', lastmod: today },
    { path: '/en/alternatives/zety', changefreq: 'weekly', priority: '0.9', lastmod: today },
    { path: '/en/alternatives/resume-io', changefreq: 'weekly', priority: '0.9', lastmod: today },
    { path: '/en/alternatives/canva', changefreq: 'weekly', priority: '0.9', lastmod: today },
    { path: '/en/alternatives/flowcv', changefreq: 'weekly', priority: '0.9', lastmod: today },

    // 免费零 API 求职微工具矩阵
    { path: '/tools', changefreq: 'weekly', priority: '0.93', lastmod: today },
    { path: '/tools/ats-resume-checker', changefreq: 'weekly', priority: '0.93', lastmod: today },
    { path: '/tools/action-verbs', changefreq: 'weekly', priority: '0.9', lastmod: today },
    { path: '/tools/bullet-rewriter', changefreq: 'weekly', priority: '0.9', lastmod: today },
    { path: '/tools/global-resume-rules', changefreq: 'weekly', priority: '0.91', lastmod: today },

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

    // 多语法律与隐私合规页（中 / 英 / 德 / 法）
    { path: '/privacy', changefreq: 'monthly', priority: '0.5', lastmod: today, alternates: PRIVACY_HREFLANGS },
    { path: '/en/privacy', changefreq: 'monthly', priority: '0.5', lastmod: today, alternates: PRIVACY_HREFLANGS },
    { path: '/de/datenschutz', changefreq: 'monthly', priority: '0.5', lastmod: today, alternates: PRIVACY_HREFLANGS },
    { path: '/fr/confidentialite', changefreq: 'monthly', priority: '0.5', lastmod: today, alternates: PRIVACY_HREFLANGS },
    { path: '/terms', changefreq: 'monthly', priority: '0.5', lastmod: today, alternates: TERMS_HREFLANGS },
    { path: '/en/terms', changefreq: 'monthly', priority: '0.5', lastmod: today, alternates: TERMS_HREFLANGS },
    { path: '/de/impressum', changefreq: 'monthly', priority: '0.5', lastmod: today },
    { path: '/fr/mentions-legales', changefreq: 'monthly', priority: '0.5', lastmod: today },

    // 中文职业简历模板 / 怎么写 / 范文（仅收录规范 SSR 路径，去重 SPA 壳）
    ...OCCUPATIONS.flatMap<SitemapEntry>(o => [
      { path: `/jianli/${o.slug}`, changefreq: 'weekly', priority: '0.85', lastmod: o.updated || today },
      { path: `/jianli/${o.slug}/zenmexie`, changefreq: 'monthly', priority: '0.8', lastmod: o.updated || today },
      { path: `/jianli/${o.slug}/fanwen`, changefreq: 'monthly', priority: '0.8', lastmod: o.updated || today },
    ]),

    // 官方旗舰多语种模板详情页（动态同步 TPL_IDS）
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
