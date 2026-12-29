import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { toBase64Url } from '../../shared/zalize-auth/pkce'
import app from './[[route]]'
import { applyLayoutEdit, applyResumePatches, formatNumberedLines, sanitizeInlineImageSrc } from './_mcpPatch'

async function makeKey(kid: string) {
  const pair = (await crypto.subtle.generateKey({ name: 'Ed25519' }, true, ['sign', 'verify'])) as CryptoKeyPair
  const pub = (await crypto.subtle.exportKey('jwk', pair.publicKey)) as JsonWebKey & { kid?: string; alg?: string }
  pub.kid = kid
  pub.alg = 'EdDSA'
  return { privateKey: pair.privateKey, pub }
}

async function signJwt(privateKey: CryptoKey, kid: string, payload: Record<string, unknown>) {
  const enc = new TextEncoder()
  const h = toBase64Url(enc.encode(JSON.stringify({ alg: 'EdDSA', typ: 'JWT', kid })))
  const p = toBase64Url(enc.encode(JSON.stringify(payload)))
  const sig = new Uint8Array(await crypto.subtle.sign({ name: 'Ed25519' }, privateKey, enc.encode(`${h}.${p}`)))
  return `${h}.${p}.${toBase64Url(sig)}`
}

function makeRichEnv(pub: JsonWebKey, tier: 'free' | 'pro' | 'max' = 'pro') {
  const kvMap = new Map<string, string>()
  let actSeq = 1
  const tables: Record<string, any[]> = {
    user_state: [],
    mcp_tokens: [],
    user_checkins: [],
    master_resume: [],
    resume_item: [],
    item_variant: [],
    master_activity: [],
    resume: [],
    resume_selection: [],
    resume_extra: [],
    resume_version: [],
    resume_activity: [],
    resume_live_guidance: [],
    job_progress: [],
    job_progress_events: [],
    ops_events: [],
  }

  const db: any = {
    _tables: tables,
    _batchCalls: 0,
    async batch(stmts: any[]) {
      db._batchCalls++
      const results = []
      for (const st of stmts) results.push(await st.run())
      return results
    },
    prepare(sql: string) {
      let args: any[] = []
      const norm = sql.replace(/\s+/g, ' ').trim()

      const selectRows = (): { cols: string[]; rows: any[] } => {
        if (/SELECT COUNT\(\*\) c FROM (\w+)/i.test(norm)) {
          const tbl = norm.match(/FROM (\w+)/i)![1]
          let list = tables[tbl] ?? []
          if (/WHERE user_id\s*=\s*\?/i.test(norm)) list = list.filter(r => r.user_id === args[0])
          return { cols: ['c'], rows: [{ c: list.length }] }
        }
        if (/FROM mcp_tokens/i.test(norm)) {
          if (/WHERE token_hash\s*=\s*\?/i.test(norm)) {
            return { cols: ['id', 'user_id'], rows: tables.mcp_tokens.filter(t => t.token_hash === args[0]) }
          }
          if (/WHERE user_id\s*=\s*\?/i.test(norm)) {
            return {
              cols: ['id', 'name', 'prefix', 'lastUsedAt', 'createdAt'],
              rows: tables.mcp_tokens
                .filter(t => t.user_id === args[0])
                .map(t => ({ id: t.id, name: t.name, prefix: t.token_prefix, lastUsedAt: t.last_used_at, createdAt: t.created_at })),
            }
          }
        }
        if (/FROM user_state/i.test(norm)) {
          const hit = tables.user_state.filter(u => u.user_id === args[0])
          return { cols: ['user_id', 'email', 'name', 'ai_credits', 'cached_tier', 'cached_tier_expires_at'], rows: hit }
        }
        if (/FROM resume_live_guidance/i.test(norm)) {
          let hit = tables.resume_live_guidance.filter(g => g.resume_id === args[0])
          if (/status = 'open'/i.test(norm)) hit = hit.filter(g => g.status === 'open')
          return {
            cols: ['id', 'resume_id', 'user_id', 'kind', 'rect_json', 'line_start', 'line_end', 'section_title', 'excerpt', 'css_hint', 'image_data_url', 'comment', 'status', 'resolution_note', 'created_at', 'resolved_at'],
            rows: hit,
          }
        }
        if (/FROM resume_activity/i.test(norm)) {
          const hit = tables.resume_activity
            .filter(a => a.resume_id === args[0])
            .sort((a, b) => b.id - a.id)
            .slice(0, typeof args[1] === 'number' ? args[1] : 30)
          if (/SELECT id FROM/i.test(norm)) return { cols: ['id'], rows: hit.map(x => ({ id: x.id })) }
          return {
            cols: ['id', 'resume_id', 'actor', 'action', 'summary', 'changed_lines_json', 'before_state_json', 'after_state_json', 'reverted_at', 'reverted_by_activity_id', 'created_at'],
            rows: hit,
          }
        }
        if (/FROM resume_version/i.test(norm)) {
          if (/WHERE id\s*=\s*\? AND resume_id\s*=\s*\?/i.test(norm)) {
            const hit = tables.resume_version.filter(v => v.id === args[0] && v.resume_id === args[1])
            return { cols: ['content_md'], rows: hit }
          }
          const hit = tables.resume_version
            .filter(v => v.resume_id === args[0])
            .sort((a, b) => b.created_at - a.created_at)
            .map(v => ({ id: v.id, preview: String(v.content_md).slice(0, 80), createdAt: v.created_at }))
          return { cols: ['id', 'preview', 'createdAt'], rows: hit }
        }
        if (/FROM "?resume_extra"?/i.test(norm)) {
          const hit = tables.resume_extra.filter(e => e.resume_id === args[0])
          return { cols: ['resume_id', 'field_key', 'value_md'], rows: hit }
        }
        if (/FROM (?:"master_resume"|master_resume)/i.test(norm)) {
          let hit = [...tables.master_resume]
          if (/where.*"id"\s*=\s*\?.*and.*"user_id"\s*=\s*\?/i.test(norm) || /where id\s*=\s*\? and user_id\s*=\s*\?/i.test(norm)) {
            hit = hit.filter(r => r.id === args[0] && r.user_id === args[1])
          } else if (/where.*"user_id"\s*=\s*\?/i.test(norm) || /where user_id\s*=\s*\?/i.test(norm)) {
            hit = hit.filter(r => r.user_id === args[0])
          } else if (/where.*"id"\s*=\s*\?/i.test(norm) || /where id\s*=\s*\?/i.test(norm)) {
            hit = hit.filter(r => r.id === args[0])
          }
          if (/^select "?id"? from/i.test(norm)) return { cols: ['id'], rows: hit }
          return {
            cols: ['id', 'user_id', 'name', 'default_template_id', 'header_md', 'default_paper_opts_json', 'created_at', 'updated_at'],
            rows: hit.map(r => ({ default_template_id: 'plain', header_md: '', default_paper_opts_json: '{}', ...r })),
          }
        }
        if (/FROM (?:"resume_item"|resume_item)/i.test(norm)) {
          let hit = [...tables.resume_item]
          if (/where.*"master_id"\s*=\s*\?/i.test(norm) || /where master_id\s*=\s*\?/i.test(norm)) {
            hit = hit.filter(r => r.master_id === args[0])
          } else if (/where.*"master_id"\s+in/i.test(norm) || /where master_id\s+in/i.test(norm)) {
            hit = hit.filter(r => args.includes(r.master_id))
          } else if (/where.*"id"\s*=\s*\?/i.test(norm) || /where id\s*=\s*\?/i.test(norm)) {
            hit = hit.filter(r => r.id === args[0])
          } else if (/where.*"id"\s+in/i.test(norm)) {
            hit = hit.filter(r => args.includes(r.id))
          }
          hit.sort((a, b) => Number(a.sort ?? 0) - Number(b.sort ?? 0))
          return {
            cols: ['id', 'master_id', 'section', 'title', 'period', 'unified', 'sort', 'meta_json', 'created_at', 'updated_at'],
            rows: hit.map(r => ({ period: '', unified: 0, sort: 0, meta_json: '{}', ...r })),
          }
        }
        if (/FROM (?:"item_variant"|item_variant)/i.test(norm)) {
          let hit = [...tables.item_variant]
          if (/where.*"item_id"\s*=\s*\?/i.test(norm) || /where item_id\s*=\s*\?/i.test(norm)) {
            hit = hit.filter(r => r.item_id === args[0])
          } else if (/where.*"item_id"\s+in/i.test(norm) || /where item_id\s+in/i.test(norm)) {
            hit = hit.filter(r => args.includes(r.item_id))
          } else if (/where.*"id"\s*=\s*\?/i.test(norm) || /where id\s*=\s*\?/i.test(norm)) {
            hit = hit.filter(r => r.id === args[0])
          } else if (/where.*"id"\s+in/i.test(norm)) {
            hit = hit.filter(r => args.includes(r.id))
          }
          return {
            cols: ['id', 'item_id', 'label', 'kind', 'content_md', 'created_at', 'updated_at'],
            rows: hit.map(r => ({ kind: 'branch', updated_at: 0, ...r })),
          }
        }
        if (/FROM (?:"master_activity"|master_activity)/i.test(norm)) {
          let hit = tables.master_activity.filter(r => r.master_id === args[0] && r.user_id === args[1])
          let idx = 2
          if (/and actor\s*=\s*\?/i.test(norm)) {
            const act = args[idx++]
            hit = hit.filter(r => r.actor === act)
          }
          if (/and id\s*<\s*\?/i.test(norm)) {
            const bid = Number(args[idx++])
            hit = hit.filter(r => Number(r.id) < bid)
          }
          const ascOrder = /order by created_at asc/i.test(norm)
          hit.sort((a, b) => (ascOrder ? Number(a.created_at) - Number(b.created_at) : Number(b.created_at) - Number(a.created_at)))
          const lim = Number(args[idx] ?? 50)
          return {
            cols: ['id', 'master_id', 'user_id', 'actor', 'action', 'target_item_id', 'target_variant_id', 'target_resume_id', 'summary', 'detail_json', 'created_at'],
            rows: hit.slice(0, lim),
          }
        }
        if (/FROM (?:"resume_selection"|resume_selection)/i.test(norm)) {
          const hit = tables.resume_selection.filter(x => x.resume_id === args[0]).sort((a, b) => Number(a.ord) - Number(b.ord))
          return { cols: ['resume_id', 'item_id', 'variant_id', 'ord', 'overrides_json'], rows: hit }
        }
        if (/FROM resume r WHERE r\.user_id\s*=\s*\?/i.test(norm)) {
          const hit = tables.resume
            .filter(r => r.user_id === args[0])
            .map(r => ({
              origin_kind: 'standalone',
              ...r,
              shared: tables.resume_extra.some(e => e.resume_id === r.id && e.field_key === 'share_on' && e.value_md === '1') ? 1 : 0,
            }))
          return {
            cols: ['id', 'user_id', 'master_id', 'origin_kind', 'template_id', 'title', 'target_jd', 'content_md', 'target_pages', 'created_at', 'updated_at', 'shared'],
            rows: hit,
          }
        }
        if (/FROM job_progress_events/i.test(norm)) {
          const hit = tables.job_progress_events
            .filter(e => e.progress_id === args[0])
            .sort((a, b) => Number(b.time) - Number(a.time))
          return { cols: ['id', 'status', 'time'], rows: hit }
        }
        if (/FROM job_progress/i.test(norm)) {
          let hit = [...tables.job_progress]
          if (/WHERE id\s*=\s*\? AND user_id\s*=\s*\?/i.test(norm)) {
            hit = hit.filter(r => r.id === args[0] && r.user_id === args[1])
          } else if (/WHERE user_id\s*=\s*\?/i.test(norm)) {
            hit = hit.filter(r => r.user_id === args[0])
          }
          hit.sort((a, b) => Number(b.updated_at) - Number(a.updated_at))
          return {
            cols: ['id', 'name', 'post', 'workLocation', 'status', 'channel', 'link', 'mark', 'resumeId', 'updatedAt'],
            rows: hit.map(r => ({
              id: r.id,
              name: r.name,
              post: r.post,
              workLocation: r.work_location,
              status: r.status,
              channel: r.channel,
              link: r.link,
              mark: r.mark,
              resumeId: r.resume_id,
              updatedAt: r.updated_at,
            })),
          }
        }
        if (/FROM (?:"resume"|resume)(?:\s|$)/i.test(norm)) {
          let hit = tables.resume
          if (/where.*user_id\s*=\s*\?.*and.*master_id\s*=\s*\?.*and.*origin_kind\s*=\s*'master_derived'/i.test(norm)) {
            hit = hit.filter(r => r.user_id === args[0] && r.master_id === args[1] && r.origin_kind === 'master_derived')
          } else if (/where.*user_id\s*=\s*\?.*and.*origin_kind\s*=\s*'master_derived'/i.test(norm)) {
            hit = hit.filter(r => r.user_id === args[0] && r.origin_kind === 'master_derived')
          } else if (/where.*"id"\s*=\s*\?.*and.*"user_id"\s*=\s*\?/i.test(norm) || /where id\s*=\s*\? and user_id\s*=\s*\?/i.test(norm)) {
            hit = hit.filter(r => r.id === args[0] && r.user_id === args[1])
          } else if (/WHERE id = \?/i.test(norm)) {
            hit = hit.filter(r => r.id === args[0])
          } else if (/where.*"user_id"\s*=\s*\?/i.test(norm) || /where user_id\s*=\s*\?/i.test(norm)) {
            hit = hit.filter(r => r.user_id === args[0])
          }
          if (/^select "?id"? from/i.test(norm)) return { cols: ['id'], rows: hit }
          if (/template_id AS templateId/i.test(norm)) {
            return {
              cols: ['id', 'title', 'templateId'],
              rows: hit.map(r => ({ id: r.id, title: r.title, templateId: r.template_id })),
            }
          }
          return {
            cols: ['id', 'user_id', 'master_id', 'origin_kind', 'template_id', 'title', 'target_jd', 'content_md', 'target_pages', 'created_at', 'updated_at'],
            rows: hit.map(r => ({ origin_kind: 'standalone', ...r })),
          }
        }
        return { cols: [], rows: [] }
      }

      const stmt: any = {
        bind(...a: any[]) {
          args = a
          return stmt
        },
        async first() {
          return selectRows().rows[0] ?? null
        },
        async all() {
          return { results: selectRows().rows }
        },
        async raw() {
          const { cols, rows } = selectRows()
          return rows.map(r => cols.map(c => r[c] ?? null))
        },
        async run() {
          if (/^INSERT OR IGNORE INTO user_state/i.test(norm)) {
            const [user_id, email, name, ai_credits, cached_tier, cached_tier_expires_at, created_at, updated_at] = args
            if (!tables.user_state.some(u => u.user_id === user_id)) {
              tables.user_state.push({ user_id, email, name, ai_credits, cached_tier, cached_tier_expires_at, created_at, updated_at })
            }
            return { meta: { changes: 1 } }
          }
          if (/^INSERT INTO mcp_tokens/i.test(norm)) {
            const [id, user_id, name, token_prefix, token_hash, created_at] = args
            tables.mcp_tokens.push({ id, user_id, name, token_prefix, token_hash, last_used_at: null, created_at })
            return { meta: { changes: 1 } }
          }
          if (/^INSERT INTO (?:"resume"|resume)\s*\(/i.test(norm)) {
            const colsMatch = norm.match(/\(([^)]+)\)\s*values/i)
            const cols = colsMatch ? colsMatch[1].split(',').map(c => c.replace(/"/g, '').trim()) : []
            const obj: any = { content_md: '', target_pages: null, target_jd: '', title: '' }
            cols.forEach((c, idx) => { obj[c] = args[idx] })
            tables.resume.push(obj)
            return { meta: { changes: 1 } }
          }
          if (/^UPDATE "?resume"? SET/i.test(norm)) {
            const setPart = norm.match(/^UPDATE "?resume"? SET (.+?) WHERE/i)?.[1] ?? ''
            const setCols = setPart.split(',').map(s => s.split('=')[0].replace(/"/g, '').trim())
            const rid = args[setCols.length]
            const uidVal = args[setCols.length + 1]
            const row = tables.resume.find(r => r.id === rid && (!uidVal || r.user_id === uidVal))
            if (row) {
              setCols.forEach((col, idx) => { row[col] = args[idx] })
            }
            return { meta: { changes: row ? 1 : 0 } }
          }
          if (/^DELETE FROM (?:"resume"|resume)\s+WHERE/i.test(norm)) {
            const before = tables.resume.length
            tables.resume = tables.resume.filter(r => !(r.id === args[0] && r.user_id === args[1]))
            return { meta: { changes: before - tables.resume.length } }
          }
          if (/^INSERT INTO resume_version/i.test(norm)) {
            const [id, resume_id, content_md, created_at] = args
            tables.resume_version.push({ id, resume_id, content_md, created_at })
            return { meta: { changes: 1 } }
          }
          if (/^INSERT INTO resume_activity/i.test(norm)) {
            const hasSnap = /before_state_json/i.test(norm)
            if (hasSnap) {
              const [resume_id, actor, action, summary, changed_lines_json, before_state_json, after_state_json, created_at] = args
              const id = actSeq++
              tables.resume_activity.push({
                id,
                resume_id,
                actor,
                action,
                summary,
                changed_lines_json,
                before_state_json,
                after_state_json,
                reverted_at: null,
                reverted_by_activity_id: null,
                created_at,
              })
              return { meta: { changes: 1, last_row_id: id } }
            }
            const [resume_id, actor, action, summary, changed_lines_json, created_at] = args
            const id = actSeq++
            tables.resume_activity.push({
              id,
              resume_id,
              actor,
              action,
              summary,
              changed_lines_json,
              before_state_json: '',
              after_state_json: '',
              reverted_at: null,
              reverted_by_activity_id: null,
              created_at,
            })
            return { meta: { changes: 1, last_row_id: id } }
          }
          if (/^DELETE FROM resume_extra WHERE resume_id = \? AND field_key = \?/i.test(norm)) {
            tables.resume_extra = tables.resume_extra.filter(e => !(e.resume_id === args[0] && e.field_key === args[1]))
            return { meta: { changes: 1 } }
          }
          if (/^DELETE FROM resume_extra WHERE resume_id = \?/i.test(norm)) {
            tables.resume_extra = tables.resume_extra.filter(e => e.resume_id !== args[0])
            return { meta: { changes: 1 } }
          }
          if (/^INSERT INTO resume_extra/i.test(norm)) {
            const [resume_id, field_key, value_md] = args
            tables.resume_extra.push({ resume_id, field_key, value_md })
            return { meta: { changes: 1 } }
          }
          if (/^INSERT INTO (?:"master_resume"|master_resume)/i.test(norm)) {
            const colsMatch = norm.match(/\(([^)]+)\)\s*values/i)
            const cols = colsMatch ? colsMatch[1].split(',').map(c => c.replace(/"/g, '').trim()) : []
            const obj: any = { default_template_id: 'plain', header_md: '', default_paper_opts_json: '{}' }
            cols.forEach((c, idx) => { obj[c] = args[idx] })
            tables.master_resume.push(obj)
            return { meta: { changes: 1 } }
          }
          if (/^UPDATE "?master_resume"? SET/i.test(norm)) {
            const setPart = norm.match(/^UPDATE "?master_resume"? SET (.+?) WHERE/i)?.[1] ?? ''
            const setCols = setPart.split(',').map(s => s.split('=')[0].replace(/"/g, '').trim())
            const mid = args[setCols.length]
            const row = tables.master_resume.find(r => r.id === mid)
            if (row) setCols.forEach((col, idx) => { row[col] = args[idx] })
            return { meta: { changes: row ? 1 : 0 } }
          }
          if (/^INSERT INTO (?:"resume_item"|resume_item)/i.test(norm)) {
            const colsMatch = norm.match(/\(([^)]+)\)\s*values/i)
            const cols = colsMatch ? colsMatch[1].split(',').map(c => c.replace(/"/g, '').trim()) : []
            const obj: any = { period: '', unified: 0, sort: 0, meta_json: '{}' }
            cols.forEach((c, idx) => { obj[c] = args[idx] })
            tables.resume_item.push(obj)
            return { meta: { changes: 1 } }
          }
          if (/^UPDATE "?resume_item"? SET/i.test(norm)) {
            const setPart = norm.match(/^UPDATE "?resume_item"? SET (.+?) WHERE/i)?.[1] ?? ''
            const setCols = setPart.split(',').map(s => s.split('=')[0].replace(/"/g, '').trim())
            const iid = args[setCols.length]
            const row = tables.resume_item.find(r => r.id === iid)
            if (row) setCols.forEach((col, idx) => { row[col] = args[idx] })
            return { meta: { changes: row ? 1 : 0 } }
          }
          if (/^DELETE FROM "?resume_item"?/i.test(norm)) {
            const before = tables.resume_item.length
            tables.resume_item = tables.resume_item.filter(r => r.id !== args[0])
            return { meta: { changes: before - tables.resume_item.length } }
          }
          if (/^INSERT INTO (?:"item_variant"|item_variant)/i.test(norm)) {
            const colsMatch = norm.match(/\(([^)]+)\)\s*values/i)
            const cols = colsMatch ? colsMatch[1].split(',').map(c => c.replace(/"/g, '').trim()) : []
            const obj: any = { kind: 'branch', updated_at: 0 }
            cols.forEach((c, idx) => { obj[c] = args[idx] })
            tables.item_variant.push(obj)
            return { meta: { changes: 1 } }
          }
          if (/^UPDATE "?item_variant"? SET/i.test(norm)) {
            const setPart = norm.match(/^UPDATE "?item_variant"? SET (.+?) WHERE/i)?.[1] ?? ''
            const setCols = setPart.split(',').map(s => s.split('=')[0].replace(/"/g, '').trim())
            const vid = args[setCols.length]
            const row = tables.item_variant.find(r => r.id === vid)
            if (row) setCols.forEach((col, idx) => { row[col] = args[idx] })
            return { meta: { changes: row ? 1 : 0 } }
          }
          if (/^DELETE FROM "?item_variant"?/i.test(norm)) {
            const before = tables.item_variant.length
            if (/SELECT COUNT\(\*\)/i.test(norm)) {
              const siblingCount = tables.item_variant.filter(v => v.item_id === args[1]).length
              if (siblingCount > 1) {
                tables.item_variant = tables.item_variant.filter(v => v.id !== args[0])
              }
            } else if (/item_id\s*=\s*\?/i.test(norm)) {
              tables.item_variant = tables.item_variant.filter(v => v.item_id !== args[0])
            } else {
              tables.item_variant = tables.item_variant.filter(v => v.id !== args[0])
            }
            return { meta: { changes: before - tables.item_variant.length } }
          }
          if (/^INSERT INTO (?:"master_activity"|master_activity)/i.test(norm)) {
            const colsMatch = norm.match(/\(([^)]+)\)\s*values/i)
            const cols = colsMatch ? colsMatch[1].split(',').map(c => c.replace(/"/g, '').trim()) : []
            const obj: any = { id: actSeq++ }
            cols.forEach((c, idx) => { obj[c] = args[idx] })
            tables.master_activity.push(obj)
            return { meta: { changes: 1, last_row_id: obj.id } }
          }
          if (/^INSERT INTO job_progress_events/i.test(norm)) {
            const [progress_id, status, time] = args
            const id = actSeq++
            tables.job_progress_events.push({ id, progress_id, status, time })
            return { meta: { changes: 1, last_row_id: id } }
          }
          if (/^DELETE FROM job_progress_events/i.test(norm)) {
            const before = tables.job_progress_events.length
            tables.job_progress_events = tables.job_progress_events.filter(e => e.progress_id !== args[0])
            return { meta: { changes: before - tables.job_progress_events.length } }
          }
          if (/^INSERT INTO job_progress\s*\(/i.test(norm)) {
            const [id, user_id, name, post, work_location, status, channel, link, mark, resume_id, created_at, updated_at] = args
            tables.job_progress.push({ id, user_id, name, post, work_location, status, channel, link, mark, resume_id, created_at, updated_at })
            return { meta: { changes: 1 } }
          }
          if (/^UPDATE job_progress SET/i.test(norm)) {
            const setPart = norm.match(/^UPDATE job_progress SET (.+?) WHERE/i)?.[1] ?? ''
            const setCols = setPart.split(',').map(s => s.split('=')[0].trim())
            const pid = args[setCols.length]
            const uidVal = args[setCols.length + 1]
            const row = tables.job_progress.find(r => r.id === pid && r.user_id === uidVal)
            if (row) {
              setCols.forEach((col, idx) => { row[col] = args[idx] })
            }
            return { meta: { changes: row ? 1 : 0 } }
          }
          if (/^DELETE FROM job_progress/i.test(norm)) {
            const before = tables.job_progress.length
            tables.job_progress = tables.job_progress.filter(r => !(r.id === args[0] && r.user_id === args[1]))
            return { meta: { changes: before - tables.job_progress.length } }
          }
          if (/^INSERT INTO (?:"resume_selection"|resume_selection)/i.test(norm)) {
            const colsMatch = norm.match(/\(([^)]+)\)\s*values/i)
            const cols = colsMatch ? colsMatch[1].split(',').map(c => c.replace(/"/g, '').trim()) : []
            const obj: any = { overrides_json: '{}' }
            cols.forEach((c, idx) => { obj[c] = args[idx] })
            tables.resume_selection.push(obj)
            return { meta: { changes: 1 } }
          }
          return { meta: { changes: 1 } }
        },
      }
      return stmt
    },
  }

  const env: any = {
    DB: db,
    UPSTASH_KV: {
      get: async (k: string) => kvMap.get(k) ?? null,
      put: async (k: string, v: string) => { kvMap.set(k, v) },
      delete: async (k: string) => { kvMap.delete(k) },
    },
    ASSETS: {
      fetch: async () =>
        new Response(
          JSON.stringify({
            slug: 'cv-22',
            primaryColor: '#333',
            primaryBgColor: '#0072E5',
            font: 'Noto Sans SC',
            lineHeight: 24,
            content: '## 个人简介\n林见微 · 前端工程师\n\n## 实习经历\n::: start 34 left\n**字节跳动**\n::: 33 center\n前端实习生\n::: 33 right\n2024.06 - 2024.09\n::: end\n- 优化首屏加载 40%',
          }),
          { status: 200 },
        ),
    },
    ZACCOUNT: {
      fetch: async (input: RequestInfo | URL) => {
        const u = new URL(typeof input === 'string' ? input : input.toString())
        if (u.pathname === '/api/auth/jwks') return new Response(JSON.stringify({ keys: [pub] }))
        if (u.pathname === '/api/entitlements') {
          return new Response(
            JSON.stringify({
              userId: 'u_agent',
              appSlug: 'cvkit',
              tier,
              isPro: tier !== 'free',
              primaryPlan: tier === 'free' ? null : `cvkit_${tier}`,
              expiresAt: null,
              isLifetime: tier !== 'free',
              features: {},
              activeEntitlements: [],
            }),
          )
        }
        return new Response('not found', { status: 404 })
      },
    },
    RENDERER: {
      fetch: async () =>
        new Response(new Uint8Array([137, 80, 78, 71]), {
          status: 200,
          headers: { 'x-page-count': '1', 'x-content-height': '840', 'x-overflow-px': '0', 'x-fits': 'true' },
        }),
    },
  }
  return { env, tables, kvMap }
}

function parseMcpText(rawSseOrJson: string): any {
  const dataLine = rawSseOrJson
    .split('\n')
    .find(l => l.startsWith('data:'))
  const payload = JSON.parse(dataLine ? dataLine.slice(5).trim() : rawSseOrJson)
  const textPart = payload?.result?.content?.find((x: any) => x.type === 'text')?.text
  let data: any = null
  if (textPart) {
    try {
      data = JSON.parse(textPart)
    } catch {
      data = textPart
    }
  }
  return { isError: Boolean(payload?.result?.isError), payload, data }
}

describe('_mcpPatch pure helpers', () => {
  it('applies replace_text, replace_lines, insert_after_line, delete_lines and formats line numbers', () => {
    const md = '# 张三\n## 技能\n- React\n- Vue'
    expect(formatNumberedLines(md)).toBe('L1: # 张三\nL2: ## 技能\nL3: - React\nL4: - Vue')

    const res = applyResumePatches(md, [
      { mode: 'replace_text', target: 'React', replacement: 'React 19' },
      { mode: 'insert_after_line', line: 4, content: '- TypeScript' },
      { mode: 'replace_lines', startLine: 1, endLine: 1, content: '# 林见微' },
    ])
    expect(res.ok).toBe(true)
    if (res.ok) {
      expect(res.md).toBe('# 林见微\n## 技能\n- React 19\n- Vue\n- TypeScript')
      expect(res.changedLines).toEqual([0, 2, 4])
    }

    const ambig = applyResumePatches('foo\nfoo', [{ mode: 'replace_text', target: 'foo', replacement: 'bar' }])
    expect(ambig.ok).toBe(false)
  })

  it('edits multi-column alignment & table columns safely and sanitizes inline images', () => {
    const flexMd = '::: start 50 left\n**字节**\n::: 50 right\n2024\n::: end'
    const addCol = applyLayoutEdit(flexMd, { line: 2, action: 'add_col', placeholder: '前端实习生' })
    expect(addCol.ok).toBe(true)
    if (addCol.ok) {
      expect(addCol.md).toContain('::: start 46 left')
      expect(addCol.md).toContain('::: 30 center')
      expect(addCol.md).toContain('::: 24 right')
      expect(addCol.md).toContain('前端实习生')
    }

    const tblMd = '| 技能 | 程度 |\n| :--- | :--- |\n| TS | 精通 |'
    const alignTbl = applyLayoutEdit(tblMd, { line: 3, col: 1, action: 'set_table_align', align: 'right' })
    expect(alignTbl.ok).toBe(true)
    if (alignTbl.ok) expect(alignTbl.md).toContain('| :--- | ---: |')

    expect(sanitizeInlineImageSrc('https://example.com/demo.png')).toBe('https://example.com/demo.png')
    expect(sanitizeInlineImageSrc('javascript:alert(1)')).toBe('')
    expect(sanitizeInlineImageSrc('data:image/svg+xml;base64,PHN2Zz4=')).toBe('')
  })
})

describe('Agent-Native v3: unified cvk_* REST auth + /api/live/:id + MCP v3 full workflow', () => {
  it('allows cvk_* on REST resume APIs while strictly blocking /api/mcp-tokens and /api/admin/*', async () => {
    const key = await makeKey('k-v3-auth')
    const nowSec = Math.floor(Date.now() / 1000)
    const jwt = await signJwt(key.privateKey, 'k-v3-auth', {
      sub: 'u_agent', email: 'agent@zalize.com', name: 'AgentUser', email_verified: true,
      role: 'admin', permissions: ['zaccount:console', 'zaccount:users:write'], tier: 'pro',
      iss: 'https://account.zalize.com', aud: 'zalize', iat: nowSec - 5, exp: nowSec + 600,
    })
    const { env, tables } = makeRichEnv(key.pub, 'pro')
    tables.user_state.push({
      user_id: 'u_agent', email: 'agent@zalize.com', name: 'AgentUser',
      ai_credits: 10, cached_tier: 'pro', cached_tier_expires_at: null, created_at: 1, updated_at: 1,
    })

    // Create cvk_* with JWT
    const tokRes = await app.fetch(new Request('https://codecv.zalize.com/api/mcp-tokens', {
      method: 'POST', headers: { 'content-type': 'application/json', Authorization: `Bearer ${jwt}` },
      body: JSON.stringify({ name: 'Codex' }),
    }), env)
    expect(tokRes.status).toBe(201)
    const { token: cvk } = (await tokRes.json()) as { token: string }

    // cvk_* works on REST /api/resumes (create + list)
    const createRes = await app.fetch(new Request('https://codecv.zalize.com/api/resumes', {
      method: 'POST', headers: { 'content-type': 'application/json', Authorization: `Bearer ${cvk}` },
      body: JSON.stringify({ templateId: 'fg_26_cn_tech_senior', title: 'REST 创建', contentMd: '## Hello' }),
    }), env)
    expect(createRes.status).toBe(201)
    const created = (await createRes.json()) as { id: string }

    // cvk_* works on POST /api/resumes/:id/live-token
    const liveTokRes = await app.fetch(new Request(`https://codecv.zalize.com/api/resumes/${created.id}/live-token`, {
      method: 'POST', headers: { Authorization: `Bearer ${cvk}` },
    }), env)
    expect(liveTokRes.status).toBe(200)
    const liveTok = (await liveTokRes.json()) as { token: string; liveWatchUrl: string }
    expect(liveTok.token.startsWith('lwt_')).toBe(true)
    expect(liveTok.liveWatchUrl).toContain(`/live/${created.id}?t=${liveTok.token}`)

    // cvk_* strictly blocked (403) on /api/mcp-tokens and /api/admin/stats
    for (const [m, p] of [
      ['GET', '/api/mcp-tokens'],
      ['POST', '/api/mcp-tokens'],
      ['DELETE', '/api/mcp-tokens/any'],
      ['GET', '/api/admin/stats'],
    ] as const) {
      const r = await app.fetch(new Request(`https://codecv.zalize.com${p}`, {
        method: m, headers: { 'content-type': 'application/json', Authorization: `Bearer ${cvk}` },
        ...(m === 'POST' ? { body: JSON.stringify({ name: 'Evil' }) } : {}),
      }), env)
      expect(r.status).toBe(403)
    }
  })

  it('executes full MCP v3 resume workflow and streams updates to zero-login /api/live/:id with rev short-circuit', async () => {
    const key = await makeKey('k-v3-mcp')
    const nowSec = Math.floor(Date.now() / 1000)
    const jwt = await signJwt(key.privateKey, 'k-v3-mcp', {
      sub: 'u_agent', email: 'agent@zalize.com', name: 'AgentUser', email_verified: true,
      role: 'user', permissions: [], tier: 'pro',
      iss: 'https://account.zalize.com', aud: 'zalize', iat: nowSec - 5, exp: nowSec + 600,
    })
    const { env } = makeRichEnv(key.pub, 'pro')

    const callTool = async (name: string, args: Record<string, unknown> = {}) => {
      const res = await app.fetch(new Request('https://codecv.zalize.com/api/mcp', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          Accept: 'application/json, text/event-stream',
          Authorization: `Bearer ${jwt}`,
        },
        body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } }),
      }), env)
      expect(res.status).toBe(200)
      return parseMcpText(await res.text())
    }

    // 1. Discovery: template_list (275 flagships + 6 pure languages + scenarioId filter) + snippet_list
    const tpls = await callTool('template_list', { query: '前端', limit: 5 })
    expect(tpls.isError).toBe(false)
    expect(tpls.data.templates.length).toBeGreaterThan(0)

    const allFlagships = await callTool('template_list', { limit: 5 })
    expect(allFlagships.isError).toBe(false)
    expect(allFlagships.data.total).toBe(275)

    const jaTpls = await callTool('template_list', { lang: 'ja', limit: 20 })
    expect(jaTpls.isError).toBe(false)
    expect(jaTpls.data.total).toBe(17)

    const snips = await callTool('snippet_list', {})
    expect(snips.data.snippets.length).toBe(10)

    // 2. Create standalone resume with template seed -> returns stable liveWatchUrl
    const created = await callTool('resume_create', { templateId: 'fg_26_cn_tech_senior', title: '林见微-前端简历', targetPages: 1 })
    expect(created.isError).toBe(false)
    const rid = created.data.resumeId as string
    const watchUrl = new URL(created.data.liveWatchUrl as string)
    const watchToken = watchUrl.searchParams.get('t')!
    expect(watchToken.startsWith('lwt_')).toBe(true)

    // 3. Zero-login /api/live/:id reads state with watchToken; rejects invalid token or wrong resumeId
    const badLive = await app.fetch(new Request(`https://codecv.zalize.com/api/live/${rid}?t=lwt_invalid`), env)
    expect(badLive.status).toBe(401)

    const live1Res = await app.fetch(new Request(`https://codecv.zalize.com/api/live/${rid}?t=${watchToken}`), env)
    expect(live1Res.status).toBe(200)
    const live1 = (await live1Res.json()) as any
    expect(live1.changed).toBe(true)
    expect(live1.rev).toBeGreaterThanOrEqual(1)
    expect(live1.resume.title).toBe('林见微-前端简历')
    expect(live1.activities[0].action).toBe('create')

    // Fast poll with since=<rev>&u=<updatedAt> short-circuits with changed=false (and liveStatus / canControl)
    const liveSame = (await (
      await app.fetch(new Request(`https://codecv.zalize.com/api/live/${rid}?t=${watchToken}&since=${live1.rev}&u=${live1.updatedAt}`), env)
    ).json()) as any
    expect(liveSame).toEqual({
      changed: false,
      rev: live1.rev,
      updatedAt: live1.updatedAt,
      liveStatus: null,
      canControl: false,
    })

    // 4. Surgical patch + insert_block + layout_edit + style_set + avatar_set + image_insert
    const patched = await callTool('resume_patch', {
      resumeId: rid,
      edits: [{ mode: 'replace_text', target: '优化首屏加载 40%', replacement: '将核心页面 LCP 从 2.8s 降至 1.1s（-61%）' }],
      summary: '量化实习业绩指标',
    })
    expect(patched.isError).toBe(false)
    // Watch token remains stable across consecutive calls!
    expect(patched.data.liveWatchUrl).toBe(created.data.liveWatchUrl)

    const inserted = await callTool('resume_insert_block', { resumeId: rid, snippetId: 'project', afterLine: 6 })
    expect(inserted.isError).toBe(false)

    const styled = await callTool('resume_style_set', { resumeId: rid, color: '#0072E5', fontSize: 13.5, lineHeight: 1.45 })
    expect(styled.isError).toBe(false)
    expect(styled.data.opts.color).toBe('#0072E5')

    const av = await callTool('resume_avatar_set', {
      resumeId: rid,
      photoDataUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
      left: 650,
      top: 40,
      width: 84,
      shape: 'round-square',
    })
    expect(av.isError).toBe(false)
    expect(av.data.opts.avatar.floating).toBe(true)

    const img = await callTool('resume_image_insert', {
      resumeId: rid,
      imageSrc: 'https://codecv.zalize.com/covers/cv-22.webp',
      alt: '作品截图',
    })
    expect(img.isError).toBe(false)

    // 5. Live watch now returns changed=true with all latest updates + activity log
    const live2 = (await (
      await app.fetch(new Request(`https://codecv.zalize.com/api/live/${rid}?t=${watchToken}&since=${live1.rev}&u=${live1.updatedAt}`), env)
    ).json()) as any
    expect(live2.changed).toBe(true)
    expect(live2.rev).toBeGreaterThan(live1.rev)
    expect(live2.resume.contentMd).toContain('LCP 从 2.8s 降至 1.1s')
    expect(live2.resume.contentMd).toContain('![作品截图](https://codecv.zalize.com/covers/cv-22.webp)')
    expect(live2.resume.opts.color).toBe('#0072E5')
    expect(live2.resume.photo.startsWith('data:image/png;base64,')).toBe(true)
    expect(live2.activities.length).toBeGreaterThanOrEqual(5)

    // 6. Versions + restore + share + export(md) + inspect + REST GET convenience opts/photo + batched master_import_structured + delete
    const restDetail = (await (
      await app.fetch(new Request(`https://codecv.zalize.com/api/resumes/${rid}`, {
        headers: { Authorization: `Bearer ${jwt}` },
      }), env)
    ).json()) as any
    expect(restDetail.opts.color).toBe('#0072E5')
    expect(restDetail.photo.startsWith('data:image/png;base64,')).toBe(true)

    const batchBefore = env.DB._batchCalls
    const imported = await callTool('master_import_structured', {
      name: '批量导入母库',
      items: [
        {
          section: 'internship',
          title: '字节跳动 · 前端实习',
          variants: [
            { label: '核心业务版', contentMd: '- 首屏优化 61%' },
            { label: '架构方向版', contentMd: '- 微前端内核重构' },
          ],
        },
        {
          section: 'project',
          title: 'cvkit 编辑器',
          variants: [{ label: '通用版', contentMd: '- 三模式协同编辑' }],
        },
      ],
    })
    expect(imported.isError).toBe(false)
    expect(imported.data.items).toBe(2)
    expect(imported.data.variants).toBe(3)
    expect(env.DB._batchCalls).toBe(batchBefore + 1)
    expect(env.DB._tables.master_resume).toHaveLength(1)
    expect(env.DB._tables.resume_item).toHaveLength(2)
    expect(env.DB._tables.item_variant).toHaveLength(3)

    const vers = await callTool('resume_versions', { resumeId: rid })
    expect(vers.data.versions.length).toBeGreaterThanOrEqual(2)

    const share = await callTool('resume_share_set', { resumeId: rid, enabled: true })
    expect(share.data.shared).toBe(true)
    expect(share.data.shareUrl).toContain(`/r/${rid}`)

    const expMd = await callTool('resume_export', { resumeId: rid, format: 'md', filename: 'chen_mobai.md' })
    expect(expMd.isError).toBe(false)
    expect(expMd.data.format).toBe('md')
    const mdResItem = expMd.payload.result.content.find((x: any) => x.type === 'resource')
    expect(mdResItem.resource.uri).toBe('file:///chen_mobai.md')
    expect(patched.data.changedLines.every((n: number) => n >= 1)).toBe(true)

    const insp = await callTool('resume_inspect', { resumeId: rid })
    expect(insp.isError).toBe(false)
    expect(insp.data.pageCount).toBe(1)
    expect(insp.data.liveWatchUrl).toBe(created.data.liveWatchUrl)

    const restored = await callTool('resume_restore_version', { resumeId: rid, versionId: vers.data.versions[0].id })
    expect(restored.isError).toBe(false)

    const del = await callTool('resume_delete', { resumeId: rid })
    expect(del.data.ok).toBe(true)
  })

  it('supports R2 auto-upload on avatar/image, avatar border/shadow, 28th tool resume_image_style, and .md absolute /i/ export', async () => {
    const key = await makeKey('k-v3-media')
    const nowSec = Math.floor(Date.now() / 1000)
    const jwt = await signJwt(key.privateKey, 'k-v3-media', {
      sub: 'u_agent', email: 'agent@zalize.com', name: 'AgentUser', email_verified: true,
      role: 'user', permissions: [], tier: 'pro',
      iss: 'https://account.zalize.com', aud: 'zalize', iat: nowSec - 5, exp: nowSec + 600,
    })
    const { env } = makeRichEnv(key.pub, 'pro')
    const r2Store = new Map<string, { body: Uint8Array; contentType?: string }>()
    env.MEDIA = {
      async head(k: string) {
        return r2Store.has(k) ? { key: k } : null
      },
      async put(k: string, val: ArrayBuffer | Uint8Array, opts?: { httpMetadata?: { contentType?: string } }) {
        r2Store.set(k, {
          body: val instanceof Uint8Array ? val : new Uint8Array(val),
          contentType: opts?.httpMetadata?.contentType,
        })
      },
      async get(k: string) {
        const hit = r2Store.get(k)
        if (!hit) return null
        return {
          body: hit.body,
          size: hit.body.byteLength,
          httpMetadata: { contentType: hit.contentType },
          async arrayBuffer() {
            return hit.body.buffer.slice(hit.body.byteOffset, hit.body.byteOffset + hit.body.byteLength)
          },
        }
      },
    }

    const callTool = async (name: string, args: Record<string, unknown> = {}) => {
      const res = await app.fetch(new Request('https://codecv.zalize.com/api/mcp', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          Accept: 'application/json, text/event-stream',
          Authorization: `Bearer ${jwt}`,
        },
        body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } }),
      }), env)
      expect(res.status).toBe(200)
      return parseMcpText(await res.text())
    }

    const tinyPngDataUrl =
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII='

    const created = await callTool('resume_create', { templateId: 'fg_26_cn_tech_senior', title: 'Media MCP Test' })
    expect(created.isError).toBe(false)
    const rid = created.data.resumeId as string

    // 1. resume_avatar_set auto-uploads data:image/png to R2 /i/<hex12>.png and saves borderWidth/borderColor/shadow
    const av = await callTool('resume_avatar_set', {
      resumeId: rid,
      photoDataUrl: tinyPngDataUrl,
      width: 90,
      shape: 'circle',
      borderWidth: 2,
      borderColor: 'accent',
      shadow: 'strong',
    })
    expect(av.isError).toBe(false)
    expect(av.data.photo).toMatch(/^\/i\/[0-9a-f]{12}\.png$/)
    expect(av.data.opts.avatar.borderWidth).toBe(2)
    expect(av.data.opts.avatar.borderColor).toBe('accent')
    expect(av.data.opts.avatar.shadow).toBe('strong')

    // 2. resume_image_insert auto-uploads data:image/png to R2 and records initial style
    const ins = await callTool('resume_image_insert', {
      resumeId: rid,
      imageSrc: tinyPngDataUrl,
      alt: '校徽水印',
      width: 180,
      align: 'center',
      placement: 'inline',
    })
    expect(ins.isError).toBe(false)
    expect(ins.data.imageSrc).toMatch(/^\/i\/[0-9a-f]{12}\.png$/)
    expect(ins.data.imageKey).toMatch(/^\/i\/[0-9a-f]{12}\.png#0$/)

    // 3. 28th MCP tool resume_image_style switches it to watermark with left/top/opacity
    const styledImg = await callTool('resume_image_style', {
      resumeId: rid,
      imageSrc: ins.data.imageSrc,
      occurrence: 0,
      placement: 'watermark',
      width: 240,
      left: 260,
      top: 320,
      opacity: 0.14,
      shadow: 'none',
    })
    expect(styledImg.isError).toBe(false)
    const imgCfg = styledImg.data.opts.images[ins.data.imageKey]
    expect(imgCfg.placement).toBe('watermark')
    expect(imgCfg.width).toBe(240)
    expect(imgCfg.opacity).toBe(0.14)

    // 4. resume_export(format='md') expands /i/<key> to https://codecv.zalize.com/i/<key>
    const expMd = await callTool('resume_export', { resumeId: rid, format: 'md' })
    expect(expMd.isError).toBe(false)
    const mdRes = expMd.payload.result.content.find((x: any) => x.type === 'resource')
    expect(mdRes.resource.text).toContain(`![校徽水印](https://codecv.zalize.com${ins.data.imageSrc})`)

    // 5. resume_image_style with remove=true deletes both md token and config cleanly
    const removed = await callTool('resume_image_style', {
      resumeId: rid,
      imageSrc: ins.data.imageSrc,
      occurrence: 0,
      remove: true,
    })
    expect(removed.isError).toBe(false)
    expect(removed.data.removedKey).toBe(ins.data.imageKey)
    expect(removed.data.opts.images).toBeUndefined()
    const mdAfter = await callTool('resume_md_get', { resumeId: rid })
    expect(mdAfter.isError).toBe(false)
    expect(mdAfter.payload.result.content[0].text).not.toContain(ins.data.imageSrc)

    // 6. Adversarial checks: spoofed PNG magic bytes rejected on resume_avatar_set; invalid imageSrc & missing remove rejected on resume_image_style
    const spoofedAvatar = await callTool('resume_avatar_set', {
      resumeId: rid,
      photoDataUrl: 'data:image/png;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciPjxzY3JpcHQ+YWxlcnQoMSk8L3NjcmlwdD48L3N2Zz4=',
    })
    expect(spoofedAvatar.isError).toBe(true)

    const badStyle = await callTool('resume_image_style', {
      resumeId: rid,
      imageSrc: 'javascript:alert(1)',
      width: 200,
    })
    expect(badStyle.isError).toBe(true)

    const missingRemove = await callTool('resume_image_style', {
      resumeId: rid,
      imageSrc: ins.data.imageSrc,
      occurrence: 0,
      remove: true,
    })
    expect(missingRemove.isError).toBe(true)
  })

  it('supports 39-tool Master Workbench parity (7 new master tools, last-variant guard, cross-tenant 404, resume_select origin_kind & neutral opts) and byte-identical dual SKILL.md', async () => {
    const key = await makeKey('k-master-39')
    const nowSec = Math.floor(Date.now() / 1000)
    const jwtA = await signJwt(key.privateKey, 'k-master-39', {
      sub: 'u_owner',
      email: 'owner@cvkit.dev',
      name: 'Owner',
      email_verified: true,
      role: 'user',
      permissions: [],
      tier: 'pro',
      iss: 'https://account.zalize.com',
      aud: 'zalize',
      iat: nowSec - 5,
      exp: nowSec + 3600,
    })
    const jwtB = await signJwt(key.privateKey, 'k-master-39', {
      sub: 'u_other',
      email: 'other@cvkit.dev',
      name: 'Other',
      email_verified: true,
      role: 'user',
      permissions: [],
      tier: 'pro',
      iss: 'https://account.zalize.com',
      aud: 'zalize',
      iat: nowSec - 5,
      exp: nowSec + 3600,
    })
    const { env, tables } = makeRichEnv(key.pub, 'pro')

    const callToolAs = async (jwt: string, name: string, args: Record<string, unknown> = {}) => {
      const res = await app.fetch(
        new Request('https://codecv.zalize.com/api/mcp', {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            Accept: 'application/json, text/event-stream',
            Authorization: `Bearer ${jwt}`,
          },
          body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } }),
        }),
        env,
      )
      expect(res.status).toBe(200)
      return parseMcpText(await res.text())
    }

    // 1. master_create + master_update_settings
    const created = await callToolAs(jwtA, 'master_create', {
      name: '林深人生大简历',
      defaultTemplateId: 'plain',
      headerMd: '# 林深\n:email: lin@cvkit.dev',
    })
    expect(created.isError).toBe(false)
    const mid = created.data.id as string

    const patched = await callToolAs(jwtA, 'master_update_settings', {
      masterId: mid,
      defaultTemplateId: 'fg_06_london_minimal',
      defaultPaperOptsJson: JSON.stringify({ paperSize: 'letter', atsBlind: true, fontSize: 16, color: '#999999' }),
    })
    expect(patched.isError).toBe(false)
    expect(patched.data.defaultTemplateId).toBe('fg_06_london_minimal')

    // 2. item_upsert with period/unified/variantKind
    const up1 = await callToolAs(jwtA, 'item_upsert', {
      masterId: mid,
      section: 'project',
      title: '分布式搜索引擎',
      period: '2025.01 - 2025.08',
      unified: true,
      variantLabel: '原始母本',
      variantKind: 'origin',
      contentMd: '- 主导构建千万级倒排索引集群',
    })
    expect(up1.isError).toBe(false)
    const itemId = up1.data.itemId as string
    const var1Id = up1.data.variantId as string

    // 3. variant_delete rejects deleting sole remaining variant (Review Focus #4)
    const delSole = await callToolAs(jwtA, 'variant_delete', { variantId: var1Id })
    expect(delSole.isError).toBe(true)

    // Add second branch, then preview both modes & delete second branch
    const up2 = await callToolAs(jwtA, 'item_upsert', {
      masterId: mid,
      itemId,
      section: 'project',
      title: '分布式搜索引擎',
      period: '2025.01 - 2025.08',
      unified: true,
      variantLabel: '高并发后端版',
      variantKind: 'branch',
      contentMd: '- **倒排索引集群**：QPS 提升 **3.2x**，P99 压降至 **12ms**',
    })
    expect(up2.isError).toBe(false)
    const var2Id = up2.data.variantId as string

    const prevPrimary = await callToolAs(jwtA, 'master_preview', { masterId: mid, mode: 'primary' })
    expect(prevPrimary.isError).toBe(false)
    expect(prevPrimary.data.md).toContain('林深')
    expect(prevPrimary.data.md).toContain('2025.01 - 2025.08')
    expect(prevPrimary.data.markdown).toBeUndefined()

    const prevAll = await callToolAs(jwtA, 'master_preview', { masterId: mid, mode: 'all_branches' })
    expect(prevAll.isError).toBe(false)
    expect(prevAll.data.md).toContain('高并发后端版')

    // 4. master_clone
    const cloned = await callToolAs(jwtA, 'master_clone', { masterId: mid, name: '林深大简历-英文备份' })
    expect(cloned.isError).toBe(false)
    expect(cloned.data.id).not.toBe(mid)

    // 5. resume_select sets origin_kind='master_derived', wraps raw headerMd in ::: header, & inherits layout-neutral paper_opts only (Review Focus #2 & #3, I9)
    const selected = await callToolAs(jwtA, 'resume_select', {
      masterId: mid,
      templateId: 'fg_02_silicon_mono',
      title: '后端架构师',
      targetJd: '分布式搜索 高并发',
      selections: [{ itemId, variantId: var2Id, ord: 0 }],
    })
    expect(selected.isError).toBe(false)
    expect(selected.data.md).toContain('::: header\n# 林深')
    const resRow = tables.resume.find(r => r.id === selected.data.resumeId)
    expect(resRow?.origin_kind).toBe('master_derived')
    const paperExtra = tables.resume_extra.find(e => e.resume_id === selected.data.resumeId && e.field_key === 'paper_opts')
    const parsedPaper = JSON.parse(String(paperExtra?.value_md || '{}'))
    expect(parsedPaper).toEqual({ paperSize: 'letter', atsBlind: true })

    // 6. master_history verifies actor === 'mcp_agent'
    const hist = await callToolAs(jwtA, 'master_history', { masterId: mid, order: 'desc', limit: 20 })
    expect(hist.isError).toBe(false)
    expect(hist.data.activities.length).toBeGreaterThanOrEqual(3)
    expect(hist.data.activities.every((a: { actor: string }) => a.actor === 'mcp_agent')).toBe(true)

    // 7. variant_delete succeeds when >= 2, then item_delete succeeds
    const delVar2 = await callToolAs(jwtA, 'variant_delete', { variantId: var2Id })
    expect(delVar2.isError).toBe(false)

    // 8. Cross-tenant isolation: user B gets error on user A's master/item/variant/history (Review Focus #4)
    expect((await callToolAs(jwtB, 'master_get', { masterId: mid })).isError).toBe(true)
    expect((await callToolAs(jwtB, 'master_update_settings', { masterId: mid, name: 'Hacked' })).isError).toBe(true)
    expect((await callToolAs(jwtB, 'master_history', { masterId: mid })).isError).toBe(true)
    expect((await callToolAs(jwtB, 'master_preview', { masterId: mid })).isError).toBe(true)
    expect((await callToolAs(jwtB, 'item_delete', { itemId })).isError).toBe(true)
    expect((await callToolAs(jwtB, 'variant_delete', { variantId: var1Id })).isError).toBe(true)

    const delItem = await callToolAs(jwtA, 'item_delete', { itemId })
    expect(delItem.isError).toBe(false)

    // 9. Application Tracker MCP tools (progress_list/get/log/update/delete) + smart upsert + cross-tenant isolation
    const logged = await callToolAs(jwtA, 'progress_log', {
      company: 'Stripe',
      post: 'Staff Backend Engineer',
      status: 'Applied',
      workLocation: 'Remote',
      channel: 'Referral',
      link: 'https://stripe.com/jobs/listing/staff-backend',
      mark: 'Submitted tailored v2 resume',
      resumeId: selected.data.resumeId,
    })
    expect(logged.isError).toBe(false)
    expect(logged.data.action).toBe('created')
    expect(logged.data.record.status).toBe('已投递')
    const progressId = logged.data.progressId as string

    // Smart upsert on same company + role advances stage & appends notes without creating a duplicate row
    const advanced = await callToolAs(jwtA, 'progress_log', {
      name: 'stripe',
      post: 'Staff Backend Engineer',
      status: 'Round 1',
      mark: 'Tech screen scheduled Friday 10:00',
    })
    expect(advanced.isError).toBe(false)
    expect(advanced.data.action).toBe('updated')
    expect(advanced.data.progressId).toBe(progressId)
    expect(advanced.data.record.status).toBe('一面')
    expect(advanced.data.record.mark).toContain('Submitted tailored v2 resume')
    expect(advanced.data.record.mark).toContain('Tech screen scheduled Friday 10:00')

    // progress_update appends note & transitions stage -> records timeline event
    const patchedProg = await callToolAs(jwtA, 'progress_update', {
      progressId,
      status: 'Offer',
      mark: 'TC approved',
      appendMark: true,
    })
    expect(patchedProg.isError).toBe(false)
    expect(patchedProg.data.statusChanged).toBe(true)
    expect(patchedProg.data.record.status).toBe('Offer')

    // progress_get returns full timeline (已投递 -> 一面 -> Offer) + linked resumeTitle
    const progDetail = await callToolAs(jwtA, 'progress_get', { progressId })
    expect(progDetail.isError).toBe(false)
    expect(progDetail.data.events.length).toBe(3)
    expect(progDetail.data.record.resumeTitle).toBe('后端架构师')

    // progress_list returns funnel summary & filters cleanly
    const progList = await callToolAs(jwtA, 'progress_list', { query: 'Stripe', status: 'Offer' })
    expect(progList.isError).toBe(false)
    expect(progList.data.count).toBe(1)
    expect(progList.data.summary.offer).toBe(1)

    // Cross-tenant isolation on progress tools: user B cannot view, update, or delete user A's record
    expect((await callToolAs(jwtB, 'progress_get', { progressId })).isError).toBe(true)
    expect((await callToolAs(jwtB, 'progress_update', { progressId, status: '流程终止' })).isError).toBe(true)
    expect((await callToolAs(jwtB, 'progress_delete', { progressId })).isError).toBe(true)
    expect((await callToolAs(jwtB, 'progress_log', { company: 'Hack', post: 'Role', resumeId: selected.data.resumeId })).isError).toBe(true)

    const delProg = await callToolAs(jwtA, 'progress_delete', { progressId })
    expect(delProg.isError).toBe(false)

    // 9b. MCP v3.4 Career Intelligence & Academic BibTeX Import (48 tools total)
    const rubric = await callToolAs(jwtA, 'career_rubric_get', { slug: 'qianduan' })
    expect(rubric.isError).toBe(false)
    expect(rubric.data.count).toBe(1)
    expect(rubric.data.rubrics[0].sixSecondChecks.length).toBeGreaterThan(0)

    const rev = await callToolAs(jwtA, 'resume_reverse_engineer', { templateId: 'fg_266_en_jakes_latex_swe' })
    expect(rev.isError).toBe(false)
    expect(rev.data.recipe.atsTier).toBe('strict')
    expect(rev.data.recipe.sectionOrder.length).toBeGreaterThan(0)

    const bib = await callToolAs(jwtA, 'master_import_bibtex', {
      masterId: mid,
      authorName: 'Alex Morgan',
      bibtex: `@inproceedings{morgan2025ats,\n  title={Linear PDF Streams for Fair Hiring},\n  author={Morgan, Alex and Lin, Wei},\n  booktitle={CHI},\n  year={2025},\n  doi={10.1145/3613904.3642001}\n}`,
    })
    expect(bib.isError).toBe(false)
    expect(bib.data.importedCount).toBe(1)
    expect(bib.data.items[0].variantIds.length).toBe(2)

    const grill = await callToolAs(jwtA, 'mianjing_grill_check', {
      claim: 'Redis cache optimization P99 78ms',
      track: 'tech',
    })
    expect(grill.isError).toBe(false)
    expect(Array.isArray(grill.data.hits)).toBe(true)

    // Verify private MCP v3.4 exposes exactly 48 tools
    const listHttp = await app.fetch(
      new Request('https://notecv.com/api/mcp', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          Accept: 'application/json, text/event-stream',
          Authorization: `Bearer ${jwtA}`,
        },
        body: JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} }),
      }),
      env,
    )
    expect(listHttp.status).toBe(200)
    const listRaw = await listHttp.text()
    const listJsonLine = listRaw.split(/\r?\n/).find(l => l.startsWith('data: '))?.slice(6)
    const listPayload = JSON.parse(listJsonLine || listRaw)
    expect(listPayload.result.tools).toHaveLength(48)

    // 10. Dual SKILL.md byte-for-byte identity & 48-tool v3.4 documentation
    const skillLocal = readFileSync(resolve(process.cwd(), '.agents/skills/cvkit/SKILL.md'), 'utf8')
    const skillPublic = readFileSync(resolve(process.cwd(), 'public/skills/cvkit/SKILL.md'), 'utf8')
    expect(skillLocal).toBe(skillPublic)
    expect(skillLocal).toContain('48')
    expect(skillLocal).toContain('/api/mcp/public')
    expect(skillLocal).toContain('master_create')
    expect(skillLocal).toContain('master_preview')
    expect(skillLocal).toContain('master_history')
    expect(skillLocal).toContain('master_import_bibtex')
    expect(skillLocal).toContain('career_rubric_get')
    expect(skillLocal).toContain('mianjing_grill_check')
    expect(skillLocal).toContain('resume_reverse_engineer')
    expect(skillLocal).toContain('progress_list')
    expect(skillLocal).toContain('progress_log')
    expect(skillLocal).toContain('progress_update')
    expect(skillLocal).toContain('progress_delete')
  })
})
