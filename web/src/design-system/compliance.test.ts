import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = process.cwd()

function walkFiles(dir: string, exts: string[]): string[] {
  const out: string[] = []
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name === 'dist' || name === '.git' || name === '.cache') continue
    const full = join(dir, name)
    const st = statSync(full)
    if (st.isDirectory()) out.push(...walkFiles(full, exts))
    else if (exts.some(ext => full.endsWith(ext))) out.push(full)
  }
  return out
}

function rel(p: string): string {
  return relative(ROOT, p).replace(/\\/g, '/')
}

describe('Design System v2 Automated Compliance Gate', () => {
  const tsxFiles = walkFiles(join(ROOT, 'web/src'), ['.tsx'])

  it('forbids OS-native <select> elements anywhere in web/src/**/*.tsx', () => {
    const hits: string[] = []
    for (const f of tsxFiles) {
      const content = readFileSync(f, 'utf8')
      const lines = content.split(/\r?\n/)
      lines.forEach((line, idx) => {
        const trimmed = line.trim()
        if (trimmed.startsWith('//') || trimmed.startsWith('*')) return
        if (/<select\b/.test(line)) hits.push(`${rel(f)}:${idx + 1}: ${trimmed}`)
      })
    }
    expect(hits, `Found OS-native <select>:\n${hits.join('\n')}`).toEqual([])
  })

  it('forbids OS-native checkbox, radio, range, and color inputs outside design-system primitives', () => {
    const hits: string[] = []
    for (const f of tsxFiles) {
      const r = rel(f)
      if (r.startsWith('web/src/design-system/primitives/')) continue
      const lines = readFileSync(f, 'utf8').split(/\r?\n/)
      lines.forEach((line, idx) => {
        if (/\btype=["'](checkbox|radio|range|color)["']/.test(line)) {
          hits.push(`${r}:${idx + 1}: ${line.trim()}`)
        }
      })
    }
    expect(hits, `Found raw native form controls:\n${hits.join('\n')}`).toEqual([])
  })

  it('forbids Tailwind drop-shadow utilities on application chrome', () => {
    const hits: string[] = []
    for (const f of tsxFiles) {
      const lines = readFileSync(f, 'utf8').split(/\r?\n/)
      lines.forEach((line, idx) => {
        if (/\bshadow-(xs|sm|md|lg|xl|2xl)\b/.test(line)) {
          hits.push(`${rel(f)}:${idx + 1}: ${line.trim()}`)
        }
      })
    }
    expect(hits, `Found Tailwind drop-shadow classes:\n${hits.join('\n')}`).toEqual([])
  })

  it('enforces the 5-token radius scale (exempting only 1.5px/2px/3px miniature wireframes & canvas micro-handles)', () => {
    const hits: string[] = []
    const rogueRadiusRe = /\brounded-\[(?!var\(--radius-)(?!1\.5px\]|2px\]|3px\])[^\]]+\]/g
    for (const f of tsxFiles) {
      const lines = readFileSync(f, 'utf8').split(/\r?\n/)
      lines.forEach((line, idx) => {
        const m = line.match(rogueRadiusRe)
        if (m) hits.push(`${rel(f)}:${idx + 1}: ${m.join(', ')}`)
      })
    }
    expect(hits, `Found non-token arbitrary radii:\n${hits.join('\n')}`).toEqual([])
  })

  it('forbids migrated legacy domains (codecvcv / tcb.qcloud.la) across shared, functions, and web/src source files', () => {
    const legacyPatterns = [`codecv${'cv.com'}`, `tcb.qc${'loud.la'}`]
    const dirs = [join(ROOT, 'shared'), join(ROOT, 'functions'), join(ROOT, 'web/src')]
    const hits: string[] = []
    for (const dir of dirs) {
      for (const f of walkFiles(dir, ['.ts', '.tsx', '.css'])) {
        if (f.endsWith('.test.ts') || f.endsWith('.test.tsx')) continue
        const lines = readFileSync(f, 'utf8').split(/\r?\n/)
        lines.forEach((line, idx) => {
          for (const pat of legacyPatterns) {
            if (line.toLowerCase().includes(pat)) {
              hits.push(`${rel(f)}:${idx + 1}: matched ${pat}`)
            }
          }
        })
      }
    }
    expect(hits, `Found legacy domain strings:\n${hits.join('\n')}`).toEqual([])
  })

  it('ensures every var(--*) CSS custom property used in web/src/**/*.tsx is defined in tokens.css or known runtime vars', () => {
    const tokenCss =
      readFileSync(join(ROOT, 'web/src/design-system/tokens.css'), 'utf8') +
      '\n' +
      readFileSync(join(ROOT, 'web/src/index.css'), 'utf8')
    const definedVars = new Set<string>()
    for (const m of tokenCss.matchAll(/(--[a-z0-9-]+)\s*:/gi)) {
      definedVars.add(m[1])
    }
    // Runtime/Base UI / resume paper CSS custom properties
    const runtimeAllowed = new Set([
      '--anchor-width',
      '--available-height',
      '--available-width',
      '--bg',
      '--fg',
      '--font',
      '--lh',
      '--fs',
      '--pad',
      '--accent',
      '--avatar-w',
      '--avatar-r',
      '--avatar-b',
      '--avatar-x',
      '--avatar-y',
      '--markdown-primary-bg-color',
      '--markdown-primary-color',
      '--cv-cols',
    ])
    const hits: string[] = []
    for (const f of tsxFiles) {
      const lines = readFileSync(f, 'utf8').split(/\r?\n/)
      lines.forEach((line, idx) => {
        for (const m of line.matchAll(/var\(\s*(--[a-z0-9-]+)\s*[,)]/gi)) {
          const varName = m[1]
          if (!definedVars.has(varName) && !runtimeAllowed.has(varName)) {
            hits.push(`${rel(f)}:${idx + 1}: undefined CSS token ${varName}`)
          }
        }
      })
    }
    expect(hits, `Found undefined CSS custom properties:\n${hits.join('\n')}`).toEqual([])
  })
})
