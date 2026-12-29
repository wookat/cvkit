// /templates 边缘同源 HTML 注入：保留 SPA 交互画廊，同时向搜索引擎与 AI 爬虫直出多语种多版式模板目录 + CollectionPage/ItemList Schema
import catalog from '../web/src/features/templates/catalog.json'
import { coverHref } from '../shared/compose'
import { SITE_METRICS } from '../shared/siteMetrics'
import { esc } from './_seo/render'
import { serveSpaSeo, spaSnapshotShell } from './_spaSeo'

interface CatalogEntry {
  name?: string
  nameEn?: string
  slug?: string
  lang?: string
  defaultPaper?: string
  ats?: boolean
  hasPhoto?: boolean
  tags?: string[]
  desc?: string
  recommendWeight?: number
}

const CATALOG = catalog as Readonly<Record<string, CatalogEntry>>

const LANG_SECTIONS: ReadonlyArray<{ code: string; heading: string; guideHref?: string; guideLabel?: string }> = [
  { code: 'en', heading: 'English ATS Resume Templates (US Letter & A4)', guideHref: '/en/ats-resume-templates', guideLabel: 'English ATS Guide' },
  { code: 'zh', heading: '中文精选简历模板（校招 / 社招 / 考研 / 学术）', guideHref: '/jianli', guideLabel: '职业简历指南' },
  { code: 'ja', heading: '日本語 履歴書・職務経歴書テンプレート', guideHref: '/ja/rirekisho', guideLabel: '履歴書ガイド' },
  { code: 'ko', heading: '한국어 이력서·경력기술서 템플릿', guideHref: '/ko/resume-templates', guideLabel: '이력서 가이드' },
  { code: 'de', heading: 'Deutsch Lebenslauf-Vorlagen (DIN A4 · DSGVO)', guideHref: '/de/lebenslauf-vorlagen', guideLabel: 'Lebenslauf Guide' },
  { code: 'fr', heading: 'Modèles de CV Français (A4 · RGPD)', guideHref: '/fr/modele-cv-gratuit', guideLabel: 'Guide CV' },
]

export const onRequestGet: PagesFunction = async context => {
  const origin = new URL(context.request.url).origin
  const entries = Object.entries(CATALOG).sort(
    (a, b) => (b[1].recommendWeight ?? 0) - (a[1].recommendWeight ?? 0),
  )

  const byLang = new Map<string, Array<[string, CatalogEntry]>>()
  for (const pair of entries) {
    const code = pair[1].lang || 'zh'
    const arr = byLang.get(code) ?? []
    arr.push(pair)
    byLang.set(code, arr)
  }

  const sectionsHtml = LANG_SECTIONS.map(sec => {
    const items = byLang.get(sec.code) ?? []
    if (!items.length) return ''
    const listHtml = items
      .map(([id, item]) => {
        const displayName = sec.code === 'zh' ? item.name || id : item.nameEn || item.name || id
        const paper = item.defaultPaper === 'letter' ? 'US Letter' : 'A4'
        const atsLabel = item.ats !== false ? 'ATS-Safe' : 'Visual'
        return `<li><a href="/t/${esc(id)}" style="color:#126CE0;font-weight:600">${esc(displayName)}</a> (${esc(paper)} · ${esc(atsLabel)}) — <a href="/editor?tpl=${esc(id)}">Edit Free</a></li>`
      })
      .join('\n')
    const guideLink = sec.guideHref ? ` · <a href="${sec.guideHref}" style="color:#126CE0">${esc(sec.guideLabel || '')}</a>` : ''
    return `<section style="padding:18px 0;border-top:1px solid #E2EAF4">
      <h2 style="font-size:19px;margin:0 0 8px">${esc(sec.heading)} (${items.length})</h2>
      <p style="margin:0 0 10px;font-size:13.5px;color:#4B586E">Free to customize without sign-up; export selectable PDF, PNG, and editable Word (.docx).${guideLink}</p>
      <ul style="columns:2;column-gap:24px;padding-left:20px;margin:0;font-size:13.5px">${listHtml}</ul>
    </section>`
  }).join('\n')

  const totalCount = SITE_METRICS.templateCount
  const top30 = entries.slice(0, 30)
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': `${origin}/templates#page`,
        name: `${totalCount} Free ATS Resume Templates (6 Languages · US Letter & A4) | NoteCV`,
        description: `Browse ${totalCount} original ATS-safe resume templates across English, Chinese, Japanese, Korean, German, and French — including sidebars, banner-split grids, half-tone spreads, framed Swiss grids, left-date timelines, JIS/MHLW Rirekisho, and DIN Lebenslauf. Edit without sign-up and export selectable PDF & editable Word (.docx) free.`,
        url: `${origin}/templates`,
        inLanguage: ['en', 'zh-CN', 'ja', 'ko', 'de', 'fr'],
      },
      {
        '@type': 'ItemList',
        name: 'NoteCV Official Flagship Resume Templates',
        numberOfItems: entries.length,
        itemListElement: top30.map(([id, item], idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: item.nameEn || item.name || id,
          url: `${origin}/t/${encodeURIComponent(id)}`,
          image: `${origin}${coverHref(id, item.slug)}`,
        })),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'NoteCV', item: `${origin}/` },
          { '@type': 'ListItem', position: 2, name: 'Templates', item: `${origin}/templates` },
        ],
      },
    ],
  }

  const snapshotHtml = spaSnapshotShell(`
    <section style="padding:26px 0 16px">
      <h1 style="font-size:30px;line-height:1.25;margin:0 0 12px">${totalCount} Free ATS-Friendly Resume Templates (6 Languages · US Letter &amp; A4)</h1>
      <p style="font-size:15.5px;color:#4B586E;margin:0 0 14px">
        NoteCV provides ${entries.length} pixel-calibrated, ATS-clean resume templates across English, Chinese, Japanese, Korean, German, and French — supporting instant US Letter &amp; A4 switching, Master CV Archive branching, and free selectable PDF, PNG, editable Word (.docx), and Markdown export with zero login paywalls.
      </p>
      <p style="margin:0"><a href="/master" style="color:#126CE0;font-weight:600">Open Master CV Archive</a> · <a href="/en/ats-resume-templates" style="color:#126CE0">ATS Formatting Guide</a> · <a href="/jianli" style="color:#126CE0">中文职业简历模板</a></p>
    </section>
    ${sectionsHtml}
  `)

  return serveSpaSeo(context, {
    canonicalPath: '/templates',
    lang: 'en',
    title: `${totalCount} Free ATS Resume Templates (6 Languages · PDF & Word) | NoteCV`,
    desc: `Explore ${totalCount} original ATS-clean resume templates in English, Chinese, Japanese, Korean, German, and French — sidebars, half-tone spreads, framed Swiss grids, left-date timelines, MHLW Rirekisho, DIN Lebenslauf & more. Free PDF and editable Word (.docx) export.`,
    keywords: 'resume templates,free ATS resume templates,CV templates,US Letter resume,A4 CV,NoteCV,轻记简历,免费简历模板',
    jsonLd,
    snapshotHtml,
  })
}
