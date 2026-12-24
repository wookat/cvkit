import { describe, expect, it } from 'vitest'
import { parseStoredPaperOpts, serializePaperOpts } from './paperOpts'

describe('web/src/features/resume/paperOpts', () => {
  it('serializes persistent style options and omits ephemeral zoom/showPages', () => {
    const raw = serializePaperOpts({
      zoom: 1.25,
      showPages: false,
      color: '#2f6bfe',
      fontSize: 12.5,
      lineHeight: 1.35,
      fontFamily: "'Noto Sans SC', sans-serif",
    })
    const parsed = JSON.parse(raw)
    expect(parsed).toEqual({
      color: '#2f6bfe',
      fontSize: 12.5,
      lineHeight: 1.35,
      fontFamily: "'Noto Sans SC', sans-serif",
    })
    expect(parsed.zoom).toBeUndefined()
    expect(parsed.showPages).toBeUndefined()
  })

  it('rejects corrupted JSON and hostile CSS injection values when parsing stored paper_opts', () => {
    expect(parseStoredPaperOpts('{corrupt')).toEqual({})
    expect(parseStoredPaperOpts('')).toEqual({})
    const out = parseStoredPaperOpts(JSON.stringify({
      color: 'red; } body { display: none',
      fontSize: 99,
      lineHeight: 0.2,
      fontFamily: 'Arial; background:url(https://evil.test)',
    }))
    expect(out).toEqual({})

    const ok = parseStoredPaperOpts(JSON.stringify({
      color: '#1f2937',
      fontSize: 13,
      lineHeight: 1.4,
      fontFamily: "'Noto Serif SC', serif",
    }))
    expect(ok).toEqual({
      color: '#1f2937',
      fontSize: 13,
      lineHeight: 1.4,
      fontFamily: "'Noto Serif SC', serif",
    })
  })

  it('persists paperSize (a4/letter) and atsBlind while rejecting invalid paper sizes', () => {
    const raw = serializePaperOpts({
      paperSize: 'letter',
      atsBlind: true,
    })
    expect(JSON.parse(raw)).toEqual({ paperSize: 'letter', atsBlind: true })

    expect(parseStoredPaperOpts(JSON.stringify({ paperSize: 'b5', atsBlind: 'yes' }))).toEqual({})
    expect(parseStoredPaperOpts(JSON.stringify({ paperSize: 'a4', atsBlind: false }))).toEqual({
      paperSize: 'a4',
    })
  })
})
