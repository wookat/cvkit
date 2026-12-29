// /r/:id/profile.json — A2A 结构化候选人职业名片（仅对 share_on=1 公开简历生效，自动脱敏高敏隐私字段，供企业/招聘 Agent 精准读取）
import { BRAND } from '../../../shared/brand'
import { migrateLegacyCodeCvMd } from '../../../shared/cvmdMigrate'
import { parseMarkdownToBlocks } from '../../../shared/resumeBlocks'
import { anonymizeResumeMarkdown } from '../../../shared/masterProfile'

export const onRequestGet: PagesFunction = async context => {
  try {
    const env = context.env as { DB: D1Database }
    const id = String(context.params.id || '')
    if (!id || id.length > 128) {
      return new Response(JSON.stringify({ error: 'not_found' }), {
        status: 404,
        headers: { 'content-type': 'application/json; charset=utf-8' },
      })
    }

    const r = await env.DB.prepare('SELECT id, title, template_id, content_md, updated_at FROM resume WHERE id=?')
      .bind(id)
      .first<{ id: string; title: string; template_id: string; content_md: string; updated_at: number }>()
    if (!r) {
      return new Response(JSON.stringify({ error: 'not_found' }), {
        status: 404,
        headers: { 'content-type': 'application/json; charset=utf-8' },
      })
    }

    const shareRow = await env.DB.prepare(
      "SELECT value_md FROM resume_extra WHERE resume_id=? AND field_key='share_on'",
    )
      .bind(id)
      .first<{ value_md: string }>()
    if (shareRow?.value_md !== '1') {
      return new Response(JSON.stringify({ error: 'not_shared' }), {
        status: 404,
        headers: { 'content-type': 'application/json; charset=utf-8' },
      })
    }

    const origin = new URL(context.request.url).origin
    const rawMd = migrateLegacyCodeCvMd(r.content_md || '')
    const { contentMd: safeMd } = anonymizeResumeMarkdown(rawMd, {
      locale: /[\u4E00-\u9FFF]/.test(rawMd) ? 'zh' : 'en',
      generalizeCompanies: false,
      hideAvatar: true,
    })
    const doc = parseMarkdownToBlocks(safeMd)

    const payload = {
      schema: 'notecv.candidate.v1',
      provider: BRAND.name,
      canonicalUrl: `${origin}/r/${encodeURIComponent(id)}`,
      id: r.id,
      title: r.title || doc.header.headline || 'Public Candidate Profile',
      templateId: String(r.template_id || '').replace(/^cv-/, ''),
      updatedAt: new Date(Number(r.updated_at || Date.now())).toISOString(),
      privacy: {
        piiStripped: true,
        note: 'Direct phone, email, ID number, home address, and avatar photo are stripped from machine-readable A2A export.',
      },
      candidate: {
        displayName: doc.header.name,
        headline: doc.header.headline,
      },
      sections: doc.sections.map(sec => ({
        title: sec.title,
        kind: sec.kind,
        items:
          sec.entries?.map(e => ({
            heading: e.cols.join(' · '),
            summary: e.summary || undefined,
            bullets: e.bullets,
          })) ??
          sec.items?.map(i => i.text) ??
          sec.paragraphs ??
          [],
      })),
    }

    return new Response(JSON.stringify(payload, null, 2), {
      headers: {
        'content-type': 'application/json; charset=utf-8',
        'cache-control': 'public, max-age=300, s-maxage=300',
        'x-content-type-options': 'nosniff',
      },
    })
  } catch {
    return new Response(JSON.stringify({ error: 'internal_error' }), {
      status: 500,
      headers: { 'content-type': 'application/json; charset=utf-8' },
    })
  }
}
