// /docs 使用指南首页边缘同源 HTML 注入：直出 6 章完整目录与摘要（与 docsContent.ts 单一数据源同源）
import { SITE_METRICS } from '../../shared/siteMetrics'
import { getDocsChapters } from '../../web/src/features/docs/docsContent'
import { esc } from '../_seo/render'
import { serveSpaSeo, spaSnapshotShell } from '../_spaSeo'

export const onRequestGet: PagesFunction = async context => {
  const origin = new URL(context.request.url).origin
  const chapters = getDocsChapters(origin)

  const chaptersHtml = chapters
    .map(
      ch => `<article style="padding:14px 0;border-top:1px solid #E2EAF4">
      <h2 style="font-size:18px;margin:0 0 6px"><a href="/docs/${esc(ch.slug)}" style="color:#126CE0;text-decoration:none">${ch.order}. ${esc(ch.title)}</a></h2>
      <p style="font-size:12.5px;color:#5B6B84;margin:0 0 6px">${esc(ch.category)} · ${esc(ch.readTime)}</p>
      <p style="font-size:14px;color:#4B586E;margin:0">${esc(ch.summary)}</p>
    </article>`,
    )
    .join('\n')

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        name: 'NoteCV / 轻记简历官方使用指南与 CVMD 1.0 手册',
        description: `涵盖快速上手、4 种编辑模式、CVMD 1.0 多栏语法、头像插图与水印排版、本地 AI Agent MCP ${SITE_METRICS.mcpToolCount} 工具接入与投递追踪全流程。`,
        url: `${origin}/docs`,
        inLanguage: ['zh-CN', 'en'],
      },
      {
        '@type': 'ItemList',
        name: 'NoteCV Documentation Chapters',
        itemListElement: chapters.map((ch, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: ch.title,
          url: `${origin}/docs/${ch.slug}`,
        })),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'NoteCV', item: `${origin}/` },
          { '@type': 'ListItem', position: 2, name: '使用指南', item: `${origin}/docs` },
        ],
      },
    ],
  }

  const snapshotHtml = spaSnapshotShell(
    `
    <section style="padding:26px 0 14px">
      <h1 style="font-size:28px;line-height:1.28;margin:0 0 10px">轻记简历 · NoteCV 官方使用指南与开发文档</h1>
      <p style="font-size:15px;color:#4B586E;margin:0 0 12px">
        完整覆盖免登录上手、填表 / 画布直改 / Markdown 四模式切换、CVMD 1.0 多栏排版语法、图片与水印排版，以及 Claude Code / Codex / Antigravity / Cursor ${SITE_METRICS.mcpToolCount} 工具 MCP 一键接入与投递追踪指南。
      </p>
    </section>
    ${chaptersHtml}
  `,
    { brand: '轻记简历 · NoteCV', homeHref: '/zh' },
  )

  return serveSpaSeo(context, {
    canonicalPath: '/docs',
    lang: 'zh',
    htmlLang: 'zh-CN',
    ogLocale: 'zh_CN',
    title: '使用指南与 CVMD 1.0 语法 / MCP 接入文档 | 轻记简历 · NoteCV',
    desc: `轻记简历（NoteCV）官方 6 章完整手册：快速上手、CVMD 1.0 多栏语法、头像插图与水印控页、${SITE_METRICS.mcpToolCount} 工具 MCP 接入 Claude Code / Codex / Cursor 与投递追踪。`,
    keywords: 'NoteCV文档,轻记简历教程,CVMD 1.0语法,简历MCP接入,Claude Code简历,Cursor简历',
    jsonLd,
    snapshotHtml,
  })
}
