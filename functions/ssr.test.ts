import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { coverHref } from '../shared/compose'
import { TPL_IDS } from './_catalog'
import { onRequestGet as getTplPage } from './t/[id]'
import { onRequestGet as getPostPage } from './p/[id]'
import { onRequestGet as getPublicResumePage } from './r/[id]'
import { onRequestGet as getGalleryPage } from './gallery'
import { onRequestGet as getJianliIndex } from './jianli/index'

describe('SSR routes security & 114 static WebP covers', () => {
  it('maps every template ID in TPL_IDS to an existing static WebP cover in public/covers/', () => {
    expect(coverHref('10front_end', 'cv-10front_end')).toBe('/covers/cv-10front-end.webp')
    expect(coverHref('22')).toBe('/covers/cv-22.webp')
    for (const id of TPL_IDS) {
      const href = coverHref(id)
      const filePath = join(process.cwd(), 'public', href.replace(/^\//, ''))
      expect(existsSync(filePath), `missing cover for ${id}: ${href}`).toBe(true)
    }
  })

  it('rejects unknown or path-traversal template IDs on /t/:id without querying ASSETS', async () => {
    let assetsHit = false
    const ctx: any = {
      params: { id: '../evil" onload="alert(1)' },
      request: new Request('https://codecv.zalize.com/t/..%2Fevil'),
      env: {
        ASSETS: {
          fetch: async () => {
            assetsHit = true
            return new Response('{}', { status: 200 })
          },
        },
      },
    }
    const res = await getTplPage(ctx)
    expect(res.status).toBe(404)
    expect(assetsHit).toBe(false)
  })

  it('never leaks error stacks on /p/:id when DB throws', async () => {
    const ctx: any = {
      params: { id: 'p1" onclick="x()' },
      request: new Request('https://codecv.zalize.com/p/p1'),
      env: {
        DB: {
          prepare: () => {
            throw new Error('SECRET_INTERNAL_SQLITE_DETAIL')
          },
        },
      },
    }
    const res = await getPostPage(ctx)
    expect(res.status).toBe(500)
    const body = await res.text()
    expect(body).not.toContain('ERR:')
    expect(body).not.toContain('SECRET_INTERNAL_SQLITE_DETAIL')
    expect(body).not.toMatch(/\bat\s+\w+/)
  })

  it('renders /r/:id with true template skin CSS and sanitized paper_opts', async () => {
    const ctx: any = {
      params: { id: 'r_pub_1' },
      request: new Request('https://codecv.zalize.com/r/r_pub_1'),
      env: {
        DB: {
          prepare: (sql: string) => ({
            bind: () => ({
              first: async () => {
                if (/FROM resume WHERE/i.test(sql)) {
                  return { title: '公开简历', template_id: '22', content_md: '## 教育背景\n- 清华大学', updated_at: 1700000000000 }
                }
                return null
              },
              all: async () => {
                if (/FROM resume_extra/i.test(sql)) {
                  return {
                    results: [
                      { field_key: 'share_on', value_md: '1' },
                      { field_key: 'paper_opts', value_md: JSON.stringify({ color: '#2f6bfe', fontSize: 12.5, fontFamily: 'Evil; background:url(https://x)' }) },
                    ],
                  }
                }
                return { results: [] }
              },
            }),
          }),
        },
        ASSETS: {
          fetch: async () => new Response(JSON.stringify({ slug: 'cv-22', primaryColor: '#000', primaryBgColor: '#333', font: 'Noto Sans SC', lineHeight: 24 }), { status: 200 }),
        },
      },
    }
    const res = await getPublicResumePage(ctx)
    expect(res.status).toBe(200)
    const html = await res.text()
    expect(html).toContain('/css/style_22.css')
    expect(html).toContain('class="markdown-transform-html jufe"')
    expect(html).toContain('#2f6bfe')
    expect(html).toContain('12.5px')
    expect(html).not.toContain('background:url')
    // Public resume CSP must allow external https: images embedded in Markdown
    expect(res.headers.get('content-security-policy')).toContain("img-src 'self' data: https:")
  })

  it('guards /r/:id against traversal template_id and never leaks DB errors on /r/:id or /gallery', async () => {
    const evilCtx: any = {
      params: { id: 'r_evil' },
      request: new Request('https://codecv.zalize.com/r/r_evil'),
      env: {
        DB: {
          prepare: (sql: string) => ({
            bind: () => ({
              first: async () => /FROM resume WHERE/i.test(sql)
                ? { title: 'Evil', template_id: '../../api/health', content_md: '## A', updated_at: 1700000000000 }
                : null,
              all: async () => ({ results: [{ field_key: 'share_on', value_md: '1' }] }),
            }),
          }),
        },
        ASSETS: { fetch: async () => new Response('not found', { status: 404 }) },
      },
    }
    const evilRes = await getPublicResumePage(evilCtx)
    expect(evilRes.status).toBe(200)
    const evilHtml = await evilRes.text()
    expect(evilHtml).not.toContain('/css/style_..')
    expect(evilHtml).not.toContain('href="/?tpl=../../')

    const boomEnv = { DB: { prepare: () => { throw new Error('SECRET_DB_STACK') } } }
    const r500 = await getPublicResumePage({ params: { id: 'x' }, request: new Request('https://codecv.zalize.com/r/x'), env: boomEnv } as any)
    expect(r500.status).toBe(500)
    expect(await r500.text()).not.toContain('SECRET_DB_STACK')

    const g500 = await getGalleryPage({ request: new Request('https://codecv.zalize.com/gallery'), env: boomEnv } as any)
    expect(g500.status).toBe(500)
    expect(await g500.text()).not.toContain('SECRET_DB_STACK')
  })

  it('renders unified zero-shadow Figma Studio UI3 48px navigation across /gallery and /jianli', async () => {
    const gRes = await getGalleryPage({
      request: new Request('https://codecv.zalize.com/gallery'),
      env: {
        DB: {
          prepare: () => ({
            all: async () => ({
              results: [{ id: 'r_pub_9', title: '前端架构师简历', tpl: '22', updated_at: 1700000000000 }],
            }),
          }),
        },
      },
    } as any)
    expect(gRes.status).toBe(200)
    const gHtml = await gRes.text()
    expect(gHtml).toContain('class="cv-top"')
    expect(gHtml).toContain('viewBox="0 0 24 24"')
    expect(gHtml).toContain('#0072E5')
    expect(gHtml).toContain('href="/templates"')
    expect(gHtml).toContain('href="/resumes"')
    expect(gHtml).toContain('href="/master"')
    expect(gHtml).not.toContain('box-shadow:')

    const jRes = await getJianliIndex({
      request: new Request('https://codecv.zalize.com/jianli'),
      env: {},
    } as any)
    expect(jRes.status).toBe(200)
    const jHtml = await jRes.text()
    expect(jHtml).toContain('class="cv-top"')
    expect(jHtml).toContain('viewBox="0 0 24 24"')
    expect(jHtml).toContain('#0072E5')
    expect(jHtml).toContain('href="/editor?tpl=')
    expect(jHtml).not.toContain('box-shadow:')
  })
})
