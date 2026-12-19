import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { coverHref } from '../shared/compose'
import { TPL_IDS } from './_catalog'
import { onRequestGet as getTplPage } from './t/[id]'
import { onRequestGet as getPostPage } from './p/[id]'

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
})
