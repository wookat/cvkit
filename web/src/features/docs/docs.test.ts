import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { ICON_ALIAS_COUNT, ICON_GALLERY_ITEMS, ICON_GLYPH_COUNT } from '../../../../shared/mth/icons'
import { buildRouteUrl, parseRoute } from '../../core/router'
import { DOC_SLUGS, getDocChapter, getDocsChapters } from './docsContent'

describe('Built-in /docs Help Center & Dual Skill Sync', () => {
  it('defines all 6 official chapters with valid sections and dynamic origin', () => {
    expect(DOC_SLUGS).toEqual([
      'quick-start',
      'cvmd-syntax',
      'layout-media',
      'mcp-setup',
      'agent-records',
      'agent-control',
    ])

    const chapters = getDocsChapters('https://example.cvkit.test')
    expect(chapters).toHaveLength(6)
    for (const ch of chapters) {
      expect(ch.title.length).toBeGreaterThan(2)
      expect(ch.summary.length).toBeGreaterThan(10)
      expect(ch.sections.length).toBeGreaterThanOrEqual(2)
    }

    const mcpCh = getDocChapter('mcp-setup', 'https://example.cvkit.test')
    const mcpSerialized = JSON.stringify(mcpCh)
    expect(mcpSerialized).toContain('https://example.cvkit.test/api/mcp')
    expect(mcpSerialized).toContain('resume_image_style')
    expect(mcpSerialized).toContain('resume_ats_audit')
    expect(mcpSerialized).toContain('resume_live_status')
    expect(mcpSerialized).toContain('resume_guidance_list')
    expect(mcpSerialized).toContain('resume_guidance_resolve')
    expect(mcpSerialized).toContain('master_create')
    expect(mcpSerialized).toContain('master_history')
    expect(mcpSerialized).toContain('progress_list')
    expect(mcpSerialized).toContain('progress_log')
    expect(mcpSerialized).toContain('progress_update')
    expect(mcpSerialized).toContain('progress_delete')
    expect(mcpSerialized).toContain('44')
    expect(mcpSerialized).not.toContain('32 个')

    const ctrlCh = getDocChapter('agent-control', 'https://example.cvkit.test')
    const totalPrompts = ctrlCh.sections.reduce((acc, s) => acc + (s.prompts?.length ?? 0), 0)
    expect(totalPrompts).toBeGreaterThanOrEqual(8)

    const syntaxCh = getDocChapter('cvmd-syntax', 'https://example.cvkit.test')
    expect(syntaxCh.sections.some(s => s.showIconWall)).toBe(true)
    const interactiveCount = chapters
      .flatMap(ch => ch.sections)
      .flatMap(sec => sec.codeBlocks ?? [])
      .filter(cb => cb.interactive).length
    expect(interactiveCount).toBeGreaterThanOrEqual(5)
    const allDocsSerialized = JSON.stringify(chapters)
    expect(allDocsSerialized).not.toContain('兼容旧版')
    expect(allDocsSerialized).not.toContain('向下兼容')
    expect(allDocsSerialized).toContain('导入')
    expect(allDocsSerialized).toContain('映射')
    expect(ICON_GLYPH_COUNT).toBe(29)
    expect(ICON_ALIAS_COUNT).toBe(70)
    expect(ICON_GALLERY_ITEMS.length).toBeGreaterThanOrEqual(26)

    // Unknown slug safely falls back to quick-start
    expect(getDocChapter('non-existent-slug', 'https://example.cvkit.test').slug).toBe('quick-start')
  })

  it('routes /docs and /docs/:slug cleanly in SPA router', () => {
    expect(parseRoute('/docs', '')).toMatchObject({ page: 'docs', docSlug: 'quick-start' })
    expect(parseRoute('/docs/cvmd-syntax', '')).toMatchObject({ page: 'docs', docSlug: 'cvmd-syntax' })
    expect(parseRoute('/docs/agent-control', '')).toMatchObject({ page: 'docs', docSlug: 'agent-control' })
    expect(buildRouteUrl({ page: 'docs' })).toBe('/docs')
    expect(buildRouteUrl({ page: 'docs', docSlug: 'mcp-setup' })).toBe('/docs/mcp-setup')
  })

  it('keeps .agents/skills/cvkit, public/skills/cvkit, and cvkit-bridge byte-identical and updated to CVMD 1.0 + 48 tools + 275 flagship templates', () => {
    const root = process.cwd()
    const agentSkill = readFileSync(resolve(root, '.agents/skills/cvkit/SKILL.md'), 'utf8')
    const publicSkill = readFileSync(resolve(root, 'public/skills/cvkit/SKILL.md'), 'utf8')
    const agentSyntax = readFileSync(resolve(root, '.agents/skills/cvkit/references/syntax.md'), 'utf8')
    const publicSyntax = readFileSync(resolve(root, 'public/skills/cvkit/references/syntax.md'), 'utf8')
    const pkgBridge = readFileSync(resolve(root, 'packages/cvkit-bridge/bin/cvkit-bridge.mjs'), 'utf8')
    const publicBridge = readFileSync(resolve(root, 'public/skills/cvkit/cvkit-bridge.mjs'), 'utf8')

    expect(agentSkill).toBe(publicSkill)
    expect(agentSyntax).toBe(publicSyntax)
    expect(pkgBridge).toBe(publicBridge)

    expect(agentSkill).toContain('275')
    expect(agentSkill).not.toContain('160')
    expect(agentSkill).toContain('48')
    expect(agentSkill).toContain('/api/mcp/public')
    expect(agentSkill).toContain('master_import_bibtex')
    expect(agentSkill).toContain('career_rubric_get')
    expect(agentSkill).toContain('master_create')
    expect(agentSkill).toContain('master_preview')
    expect(agentSkill).toContain('master_history')
    expect(agentSkill).toContain('progress_list')
    expect(agentSkill).toContain('progress_log')
    expect(agentSkill).toContain('progress_update')
    expect(agentSkill).toContain('progress_delete')
    expect(agentSkill).toContain('resume_image_style')
    expect(agentSkill).toContain('resume_ats_audit')
    expect(agentSkill).toContain('resume_live_status')
    expect(agentSkill).toContain('resume_guidance_list')
    expect(agentSkill).toContain('resume_guidance_resolve')
    expect(agentSkill).toContain('CVMD 1.0')
    expect(agentSkill).not.toContain('114')

    expect(agentSyntax).toContain('CVMD 1.0')
    expect(agentSyntax).toContain('||')
    expect(agentSyntax).toContain('::: cols')
    expect(agentSyntax).toContain(':email:')
    expect(agentSyntax).toContain('/i/')
    expect(agentSyntax).not.toContain('向下兼容')
    expect(agentSyntax).not.toContain('兼容旧版')
    expect(agentSyntax).toContain('映射')
  })

  it('does not hardcode production hostname in docsContent.ts', () => {
    const src = readFileSync(resolve(process.cwd(), 'web/src/features/docs/docsContent.ts'), 'utf8')
    expect(src).not.toContain('codecv.zalize.com')
  })

  it('keeps public/setup.ps1 free of UTF-8 BOM and keeps web/index.html as canonical English NoteCV root', () => {
    const root = process.cwd()
    const ps1Buf = readFileSync(resolve(root, 'public/setup.ps1'))
    expect(ps1Buf[0] === 0xef && ps1Buf[1] === 0xbb && ps1Buf[2] === 0xbf).toBe(false)
    const indexHtml = readFileSync(resolve(root, 'web/index.html'), 'utf8')
    expect(indexHtml).toContain('<html lang="en">')
    expect(indexHtml).toContain('NoteCV')
    expect(indexHtml).not.toContain('160 套')
  })
})
