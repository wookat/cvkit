// /docs/:slug 文档章节边缘同源 HTML 注入：直出完整章节正文、表格、代码块与 TechArticle Schema（与 docsContent.ts 100% 同源）
import { DOC_SLUGS, getDocsChapters, type DocSection, type DocSlug } from '../../web/src/features/docs/docsContent'
import { esc, orgLd } from '../_seo/render'
import { serveSpaSeo, spaSnapshotShell } from '../_spaSeo'

const SLUG_SET = new Set<string>(DOC_SLUGS)

function renderSectionHtml(sec: DocSection): string {
  const parts: string[] = [`<section id="${esc(sec.id)}" style="padding:16px 0;border-top:1px solid #E2EAF4">`, `<h2 style="font-size:19px;margin:0 0 10px">${esc(sec.heading)}</h2>`]
  for (const p of sec.paragraphs ?? []) {
    parts.push(`<p style="font-size:14.5px;color:#334155;margin:8px 0">${esc(p)}</p>`)
  }
  if (sec.bullets?.length) {
    parts.push('<ul style="padding-left:20px;margin:8px 0">')
    for (const b of sec.bullets) parts.push(`<li style="margin:5px 0">${esc(b)}</li>`)
    parts.push('</ul>')
  }
  if (sec.table) {
    parts.push('<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:13.5px;margin:10px 0"><thead><tr>')
    for (const h of sec.table.headers) parts.push(`<th style="padding:8px 10px;border:1px solid #E2EAF4;background:#F4F8FF;text-align:left">${esc(h)}</th>`)
    parts.push('</tr></thead><tbody>')
    for (const row of sec.table.rows) {
      parts.push('<tr>')
      for (const cell of row) parts.push(`<td style="padding:8px 10px;border:1px solid #E2EAF4">${esc(cell)}</td>`)
      parts.push('</tr>')
    }
    parts.push('</tbody></table></div>')
  }
  for (const cb of sec.codeBlocks ?? []) {
    parts.push(`<p style="font-size:13px;font-weight:600;color:#4B586E;margin:12px 0 4px">${esc(cb.label)}</p>`)
    parts.push(`<pre style="background:#F8FAFC;border:1px solid #E2EAF4;border-radius:10px;padding:12px;overflow:auto;font-size:12.5px"><code>${esc(cb.code)}</code></pre>`)
  }
  for (const co of sec.callouts ?? []) {
    parts.push(`<blockquote style="margin:10px 0;padding:10px 14px;border-left:3px solid #126CE0;background:#F4F8FF"><strong>${esc(co.title)}</strong>: ${esc(co.body)}</blockquote>`)
  }
  for (const pr of sec.prompts ?? []) {
    parts.push(`<div style="margin:10px 0;padding:12px 14px;border:1px solid #E2EAF4;border-radius:10px"><strong>[${esc(pr.tag)}] ${esc(pr.title)}</strong><p style="margin:6px 0 0;font-size:13.5px;color:#4B586E">${esc(pr.prompt)}</p></div>`)
  }
  parts.push('</section>')
  return parts.join('\n')
}

export const onRequestGet: PagesFunction = async context => {
  const origin = new URL(context.request.url).origin
  const rawSlug = String(context.params.slug || '').trim()
  const chapters = getDocsChapters(origin)
  const isKnown = SLUG_SET.has(rawSlug)
  const chapter = chapters.find(c => c.slug === (rawSlug as DocSlug)) ?? chapters[0]

  const canonicalPath = isKnown ? `/docs/${chapter.slug}` : '/docs'
  const idx = chapters.findIndex(c => c.slug === chapter.slug)
  const prev = idx > 0 ? chapters[idx - 1] : null
  const next = idx >= 0 && idx < chapters.length - 1 ? chapters[idx + 1] : null

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'TechArticle',
        headline: chapter.title,
        description: chapter.summary,
        url: `${origin}${canonicalPath}`,
        mainEntityOfPage: `${origin}${canonicalPath}`,
        inLanguage: 'zh-CN',
        author: orgLd(origin),
        publisher: orgLd(origin),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'NoteCV', item: `${origin}/` },
          { '@type': 'ListItem', position: 2, name: '使用指南', item: `${origin}/docs` },
          { '@type': 'ListItem', position: 3, name: chapter.shortTitle, item: `${origin}${canonicalPath}` },
        ],
      },
    ],
  }

  const navLinks = [
    prev ? `<a href="/docs/${esc(prev.slug)}" style="color:#126CE0">← 上一章：${esc(prev.shortTitle)}</a>` : '',
    `<a href="/docs" style="color:#126CE0">返回文档目录</a>`,
    next ? `<a href="/docs/${esc(next.slug)}" style="color:#126CE0">下一章：${esc(next.shortTitle)} →</a>` : '',
  ]
    .filter(Boolean)
    .join(' · ')

  const snapshotHtml = spaSnapshotShell(
    `
    <section style="padding:24px 0 12px">
      <p style="font-size:13px;color:#5B6B84;margin:0 0 6px"><a href="/docs" style="color:#126CE0">使用指南</a> › ${esc(chapter.category)} · ${esc(chapter.readTime)}</p>
      <h1 style="font-size:28px;line-height:1.28;margin:0 0 10px">${esc(chapter.title)}</h1>
      <p style="font-size:15px;color:#4B586E;margin:0">${esc(chapter.summary)}</p>
    </section>
    ${chapter.sections.map(renderSectionHtml).join('\n')}
    <nav aria-label="Chapter Navigation" style="padding:18px 0;border-top:1px solid #E2EAF4;font-size:14px">${navLinks}</nav>
  `,
    { brand: '轻记简历 · NoteCV', homeHref: '/zh' },
  )

  return serveSpaSeo(context, {
    canonicalPath,
    lang: 'zh',
    htmlLang: 'zh-CN',
    ogLocale: 'zh_CN',
    ogType: 'article',
    title: `${chapter.title} | 轻记简历 · NoteCV 使用指南`,
    desc: chapter.summary.slice(0, 180),
    keywords: `${chapter.shortTitle},NoteCV,${chapter.category},CVMD 1.0,MCP,轻记简历`,
    jsonLd,
    snapshotHtml,
    status: isKnown ? 200 : 404,
  })
}
