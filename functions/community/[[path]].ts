// /community/* 子路由边缘同源 HTML 注入：确保 /community/posts/:id 规范指向 /p/:id、/community/guides/:slug 规范指向 /jianli/:slug，消除重复收录
import { OCCUPATIONS } from '../_seo/data'
import { esc } from '../_seo/render'
import { serveSpaSeo, spaSnapshotShell } from '../_spaSeo'

export const onRequestGet: PagesFunction = async context => {
  const origin = new URL(context.request.url).origin
  const rawParam = context.params.path
  const segs = Array.isArray(rawParam) ? rawParam.map(String) : String(rawParam || '').split('/').filter(Boolean)

  if (segs[0] === 'guides' && segs[1]) {
    const occ = OCCUPATIONS.find(o => o.slug === segs[1])
    if (occ) {
      const canonicalPath = `/jianli/${occ.slug}`
      const snapshotHtml = spaSnapshotShell(
        `<section style="padding:26px 0">
          <h1>${esc(occ.name)}简历模板与写作指南</h1>
          <p>${esc(occ.intro)}</p>
          <p><a href="${canonicalPath}" style="color:#126CE0">查看完整${esc(occ.name)}简历模板专题</a> · <a href="/jianli/${esc(occ.slug)}/zenmexie">怎么写</a> · <a href="/jianli/${esc(occ.slug)}/fanwen">范文</a></p>
        </section>`,
        { brand: '轻记简历 · NoteCV', homeHref: '/zh' },
      )
      return serveSpaSeo(context, {
        canonicalPath,
        lang: 'zh',
        htmlLang: 'zh-CN',
        ogLocale: 'zh_CN',
        title: `${occ.name}简历写作指南与模板 | 轻记简历 · NoteCV`,
        desc: occ.intro.slice(0, 160),
        jsonLd: {
          '@context': 'https://schema.org',
          '@type': 'WebPage',
          name: `${occ.name}简历写作指南`,
          url: `${origin}${canonicalPath}`,
        },
        snapshotHtml,
      })
    }
  }

  if (segs[0] === 'posts' && segs[1]) {
    const id = segs[1]
    const env = context.env as { DB?: D1Database }
    try {
      const post = env.DB
        ? await env.DB.prepare(
            "SELECT _id, title, content_md AS content, author FROM posts WHERE _id=? AND deleted=0 AND status='published'",
          )
            .bind(id)
            .first<{ _id: string; title: string; content: string; author: string | null }>()
        : null
      if (post) {
        const canonicalPath = `/p/${encodeURIComponent(post._id)}`
        const desc = (post.content || '').replace(/[#*`>\n]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 155)
        const snapshotHtml = spaSnapshotShell(
          `<article style="padding:26px 0">
            <h1>${esc(post.title)}</h1>
            <p>${esc(desc)}</p>
            <p><a href="${canonicalPath}" style="color:#126CE0">阅读静态全文版本 →</a></p>
          </article>`,
          { brand: '轻记简历 · NoteCV', homeHref: '/zh' },
        )
        return serveSpaSeo(context, {
          canonicalPath,
          lang: 'zh',
          htmlLang: 'zh-CN',
          ogLocale: 'zh_CN',
          ogType: 'article',
          title: `${post.title} | 轻记简历 · NoteCV 社区`,
          desc,
          jsonLd: {
            '@context': 'https://schema.org',
            '@type': 'Article',
            headline: post.title,
            mainEntityOfPage: `${origin}${canonicalPath}`,
          },
          snapshotHtml,
        })
      }
    } catch {
      /* fall through to community index metadata */
    }
  }

  return serveSpaSeo(context, {
    canonicalPath: '/community',
    lang: 'zh',
    htmlLang: 'zh-CN',
    ogLocale: 'zh_CN',
    title: '求职实战社区与简历诊断 | 轻记简历 · NoteCV',
    desc: '浏览真实简历诊断、改稿案例、13 大职业简历写作指南与面试经验复盘。',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: '轻记简历求职实战社区',
      url: `${origin}/community`,
    },
    snapshotHtml: spaSnapshotShell(
      `<section style="padding:26px 0"><h1>轻记简历 · NoteCV 求职实战社区</h1><p>汇聚简历改稿案例、面经复盘与职业攻略。<a href="/community">查看全部内容</a></p></section>`,
      { brand: '轻记简历 · NoteCV', homeHref: '/zh' },
    ),
  })
}
