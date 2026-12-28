// /community 实战社区首页边缘同源 HTML 注入：读取最新公开帖子 + 13 个职业攻略导航，避免爬虫抓到空白 SPA 壳
import { OCCUPATIONS } from '../_seo/data'
import { esc } from '../_seo/render'
import { serveSpaSeo, spaSnapshotShell } from '../_spaSeo'

interface PostRow {
  _id: string
  title: string
  category: string | null
  author: string | null
  created_at: number
}

export const onRequestGet: PagesFunction = async context => {
  const origin = new URL(context.request.url).origin
  const env = context.env as { DB?: D1Database }

  let posts: PostRow[] = []
  try {
    if (env.DB) {
      const res = await env.DB.prepare(
        "SELECT _id, title, category, author, created_at FROM posts WHERE deleted=0 AND status='published' ORDER BY created_at DESC LIMIT 30",
      ).all<PostRow>()
      posts = res.results ?? []
    }
  } catch {
    posts = []
  }

  const postsHtml = posts.length
    ? `<ul style="padding-left:20px;margin:0">${posts
        .map(
          p =>
            `<li style="margin:6px 0"><a href="/p/${esc(p._id)}" style="color:#126CE0;font-weight:600">${esc(p.title)}</a>${p.category ? ` [${esc(p.category)}]` : ''}${p.author ? ` — ${esc(p.author)}` : ''}</li>`,
        )
        .join('\n')}</ul>`
    : `<p style="color:#4B586E">浏览真实简历诊断、改稿案例与面试复盘。</p>`

  const guidesHtml = OCCUPATIONS.map(
    o => `<li style="margin:5px 0"><a href="/jianli/${esc(o.slug)}" style="color:#126CE0;font-weight:600">${esc(o.name)}简历模板</a> · <a href="/jianli/${esc(o.slug)}/zenmexie">怎么写</a> · <a href="/jianli/${esc(o.slug)}/fanwen">范文</a></li>`,
  ).join('\n')

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        name: '求职实战社区与简历诊断案例 | 轻记简历 · NoteCV',
        description: '汇聚真实简历诊断、改稿对比、职业简历攻略与高频面经，帮助求职者快速打磨高通过率简历。',
        url: `${origin}/community`,
        inLanguage: 'zh-CN',
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'NoteCV', item: `${origin}/` },
          { '@type': 'ListItem', position: 2, name: '实战社区', item: `${origin}/community` },
        ],
      },
    ],
  }

  const snapshotHtml = spaSnapshotShell(
    `
    <section style="padding:26px 0 14px">
      <h1 style="font-size:28px;line-height:1.28;margin:0 0 10px">轻记简历 · NoteCV 求职实战社区与简历经验库</h1>
      <p style="font-size:15px;color:#4B586E;margin:0">
        真实求职者的简历诊断、改稿前后对比、行业写作攻略与面经复盘。配合 200 套免费模板与大简历母库，一键复用高质量表达结构。
      </p>
    </section>
    <section style="padding:18px 0;border-top:1px solid #E2EAF4">
      <h2 style="font-size:19px;margin:0 0 10px">最新简历诊断与求职经验</h2>
      ${postsHtml}
    </section>
    <section style="padding:18px 0;border-top:1px solid #E2EAF4">
      <h2 style="font-size:19px;margin:0 0 10px">13 大热门职业简历指南与范文</h2>
      <ul style="padding-left:20px;margin:0">${guidesHtml}</ul>
    </section>
  `,
    { brand: '轻记简历 · NoteCV', homeHref: '/zh' },
  )

  return serveSpaSeo(context, {
    canonicalPath: '/community',
    lang: 'zh',
    htmlLang: 'zh-CN',
    ogLocale: 'zh_CN',
    title: '求职实战社区、简历诊断与面经复盘 | 轻记简历 · NoteCV',
    desc: '轻记简历实战社区汇聚真实简历改稿案例、职业简历写作攻略与大厂面经复盘，助力校招与社招求职者提升面试邀约率。',
    keywords: '简历诊断,求职社区,简历改稿案例,面试经验,轻记简历,NoteCV',
    jsonLd,
    snapshotHtml,
  })
}
