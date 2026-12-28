import { describe, expect, it } from 'vitest'
import { EDITOR_COPY, fmtEditor, getEditorCopy } from './editorCopy'
import { SUPPORTED_LOCALES } from './i18n'
import { getInsertSnippets } from '../features/resume/insertSnippets'
import { filterSlashCommands, getSlashCommands } from '../features/resume/slashCommands'

function collectLeaves(obj: unknown, prefix = ''): Array<[string, string]> {
  if (typeof obj === 'string') return [[prefix, obj]]
  if (Array.isArray(obj)) return obj.flatMap((v, i) => collectLeaves(v, `${prefix}[${i}]`))
  if (obj && typeof obj === 'object') {
    return Object.keys(obj)
      .sort()
      .flatMap(k => collectLeaves((obj as Record<string, unknown>)[k], prefix ? `${prefix}.${k}` : k))
  }
  return []
}

describe('web/src/core/editorCopy (7-locale Editor, Inspector, ATS, AI & BYOK parity)', () => {
  it('maintains 100% key parity across all 7 languages and zero Simplified Chinese leaks in non-CJK locales', () => {
    const enLeaves = collectLeaves(EDITOR_COPY.en)
    const enKeys = enLeaves.map(([k]) => k)
    expect(enKeys.length).toBeGreaterThanOrEqual(180)

    const cjkRe = /[\u4e00-\u9fff]/
    for (const meta of SUPPORTED_LOCALES) {
      const leaves = collectLeaves(EDITOR_COPY[meta.code])
      expect(leaves.map(([k]) => k), `key parity for ${meta.code}`).toEqual(enKeys)
      for (const [k, v] of leaves) {
        expect(v.trim().length, `non-empty ${meta.code}.${k}`).toBeGreaterThan(0)
        if (meta.code === 'en' || meta.code === 'de' || meta.code === 'fr' || meta.code === 'ko') {
          expect(cjkRe.test(v), `no CJK leak in ${meta.code}.${k}: "${v}"`).toBe(false)
        }
      }
    }

    expect(fmtEditor(getEditorCopy('en').canvas.usedPct, { pct: 92 })).toBe('92% full')
    expect(fmtEditor(getEditorCopy('ja').canvas.usedPct, { pct: 92 })).toContain('92%')
  })

  it('provides clean non-Chinese insert snippets and slash commands for international locales', () => {
    const enSnippets = getInsertSnippets('en')
    expect(enSnippets.length).toBeGreaterThanOrEqual(8)
    for (const s of enSnippets) {
      expect(/[\u4e00-\u9fff]/.test(s.label + s.desc + s.markdown), `snippet ${s.id}`).toBe(false)
      expect(s.markdown).not.toContain('985')
    }

    const enSlash = getSlashCommands('en')
    expect(enSlash.length).toBeGreaterThanOrEqual(12)
    for (const cmd of enSlash) {
      expect(/[\u4e00-\u9fff]/.test(cmd.label + cmd.desc + cmd.markdown), `slash ${cmd.id}`).toBe(false)
    }
    expect(filterSlashCommands('work', 'en').some(c => c.id === 'slash-work')).toBe(true)
  })
})
