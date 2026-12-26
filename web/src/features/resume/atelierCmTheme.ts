// Figma Studio UI3 CodeMirror 6 主题（亮色极净白 / 暗色石墨 + 全量 CVMD 1.0 语义高亮 + 章节/多栏块折叠）
import { foldGutter, foldService, HighlightStyle, syntaxHighlighting } from '@codemirror/language'
import { Decoration, EditorView, MatchDecorator, ViewPlugin, type DecorationSet } from '@codemirror/view'
import { tags } from '@lezer/highlight'

function createAtelierHighlightStyle(dark: boolean) {
  return HighlightStyle.define([
    {
      tag: [tags.heading1, tags.heading2, tags.heading3, tags.heading4, tags.heading],
      color: dark ? '#60A5FA' : '#005BB5',
      fontWeight: '700',
    },
    {
      tag: tags.strong,
      color: dark ? '#FAFAFA' : '#111827',
      fontWeight: '700',
    },
    {
      tag: tags.emphasis,
      color: dark ? '#D4D4D8' : '#3F3F46',
      fontStyle: 'italic',
    },
    {
      tag: tags.monospace,
      color: dark ? '#34D399' : '#047857',
      backgroundColor: dark ? 'rgba(52, 211, 153, 0.14)' : 'rgba(4, 120, 87, 0.08)',
      borderRadius: '4px',
      padding: '0 3px',
    },
    {
      tag: [tags.link, tags.url],
      color: dark ? '#38BDF8' : '#0284C7',
      textDecoration: 'underline',
    },
    {
      tag: tags.quote,
      color: dark ? '#A1A1AA' : '#52525B',
    },
    {
      tag: [tags.processingInstruction, tags.punctuation, tags.meta],
      color: dark ? '#71717A' : '#94A3B8',
    },
  ])
}

function makeMarkPlugin(regexp: RegExp, className: string) {
  const dec = new MatchDecorator({
    regexp,
    decoration: Decoration.mark({ class: className }),
  })
  return ViewPlugin.fromClass(
    class {
      decorations: DecorationSet
      constructor(view: EditorView) {
        this.decorations = dec.createDeco(view)
      }
      update(update: Parameters<typeof dec.updateDeco>[0]) {
        this.decorations = dec.updateDeco(update, this.decorations)
      }
    },
    { decorations: v => v.decorations },
  )
}

const directivePlugin = makeMarkPlugin(/^\s*(?::::.*|\|\|\|.*)$/gm, 'cm-cv-directive')
const colSpecPlugin = makeMarkPlugin(/^\s*\{(?:\d{1,2}[LCRJlcrj]?|-)(?:\s+(?:\d{1,2}[LCRJlcrj]?|-)){1,5}\}/gm, 'cm-cv-colspec')
const pipePlugin = makeMarkPlugin(/(?<!\\)\|\|(?!\|)/g, 'cm-cv-pipe')
const iconTokenPlugin = makeMarkPlugin(
  /(?:(?<![A-Za-z0-9_/:-]):[a-zA-Z0-9_]+:(?![A-Za-z0-9_/:-])|\bicon:[A-Za-z0-9_-]+\b)/g,
  'cm-cv-icon-token',
)
const highlightPlugin = makeMarkPlugin(
  /==(?:(?!==)[^\n])+?==(?:\(#[0-9a-fA-F]{3,8}\))?|\[[^\[\]\n]+\]\{#[0-9a-fA-F]{3,6}\}/g,
  'cm-cv-highlight',
)
const placeholderPlugin = makeMarkPlugin(/\[约[^\]]{1,18}\]/g, 'cm-cv-placeholder')

/** 支持按 `##` 章节标题 与 `::: header / ::: main / ::: cols / ::: start` 容器块智能折叠 */
const cvmdFoldService = foldService.of((state, lineStart) => {
  const doc = state.doc
  const startLine = doc.lineAt(lineStart)
  const text = startLine.text.trim()

  // 1. 容器块 ::: open ... ::: close
  if (/^:::\s*(?:header|main|cols|start|headStart|mainStart)\b/i.test(text)) {
    let depth = 1
    for (let ln = startLine.number + 1; ln <= doc.lines; ln++) {
      const t = doc.line(ln).text.trim()
      if (/^:::\s*(?:header|main|cols|start|headStart|mainStart)\b/i.test(t)) {
        depth++
      } else if (/^:::\s*(?:end|headEnd|mainEnd)?\s*$/i.test(t)) {
        depth--
        if (depth === 0) {
          const endLine = doc.line(ln)
          if (endLine.to > startLine.to) return { from: startLine.to, to: endLine.to }
          return null
        }
      }
    }
    return null
  }

  // 2. Markdown 章节（# / ## / ###）折叠至下一个同级或更高级标题前
  const headingMatch = /^(#{1,3})\s+/.exec(text)
  if (headingMatch) {
    const level = headingMatch[1].length
    let lastContentLine = startLine.number
    for (let ln = startLine.number + 1; ln <= doc.lines; ln++) {
      const t = doc.line(ln).text.trim()
      const nextHeading = /^(#{1,3})\s+/.exec(t)
      if (nextHeading && nextHeading[1].length <= level) break
      if (t) lastContentLine = ln
    }
    if (lastContentLine > startLine.number) {
      return { from: startLine.to, to: doc.line(lastContentLine).to }
    }
  }

  return null
})

export function createAtelierCmExtensions(dark: boolean) {
  return [
    EditorView.lineWrapping,
    syntaxHighlighting(createAtelierHighlightStyle(dark)),
    cvmdFoldService,
    foldGutter({
      openText: '▾',
      closedText: '▸',
    }),
    directivePlugin,
    colSpecPlugin,
    pipePlugin,
    iconTokenPlugin,
    highlightPlugin,
    placeholderPlugin,
    EditorView.theme(
      {
        '&': {
          height: '100%',
          backgroundColor: 'var(--surface-card)',
          color: 'var(--ink-primary)',
          fontFamily: "'Inter', 'Noto Sans SC', -apple-system, BlinkMacSystemFont, sans-serif",
          fontSize: '13px',
          lineHeight: '1.8',
        },
        '.cm-scroller': {
          overflow: 'auto',
          fontFamily: "'Inter', 'Noto Sans SC', -apple-system, BlinkMacSystemFont, sans-serif",
        },
        '.cm-content': {
          padding: '14px 16px 40px 10px',
          caretColor: 'var(--brand-ring)',
        },
        '.cm-line': {
          padding: '1px 2px',
        },
        '.cm-gutters': {
          backgroundColor: 'var(--surface-subtle)',
          color: 'var(--ink-muted)',
          borderRight: '1px solid var(--border-default)',
          fontFamily: 'var(--font-mono)',
          fontSize: '11px',
        },
        '.cm-foldGutter .cm-gutterElement': {
          padding: '0 4px',
          cursor: 'pointer',
          color: 'var(--ink-muted)',
          userSelect: 'none',
        },
        '.cm-foldPlaceholder': {
          backgroundColor: 'var(--accent-soft)',
          border: '1px solid var(--brand-ring)',
          color: 'var(--accent-fg)',
          borderRadius: '4px',
          padding: '0 6px',
          margin: '0 4px',
          fontSize: '11px',
          fontFamily: 'var(--font-mono)',
        },
        '.cm-activeLine': {
          backgroundColor: dark ? 'rgba(255, 255, 255, 0.04)' : 'rgba(13, 153, 255, 0.045)',
          borderRadius: '3px',
        },
        '.cm-activeLineGutter': {
          backgroundColor: 'var(--surface-hover)',
          color: 'var(--ink-primary)',
        },
        '.cm-cursor, .cm-dropCursor': {
          borderLeftColor: 'var(--brand-ring)',
          borderLeftWidth: '2px',
        },
        '&.cm-focused .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection': {
          backgroundColor: 'var(--accent-soft)',
        },
        '.cm-cv-directive': {
          color: dark ? '#C084FC' : '#7C3AED',
          backgroundColor: dark ? 'rgba(192, 132, 252, 0.13)' : 'rgba(124, 58, 237, 0.08)',
          borderRadius: '4px',
          padding: '1px 5px',
          fontFamily: 'var(--font-mono)',
          fontSize: '11px',
        },
        '.cm-cv-colspec': {
          color: dark ? '#93C5FD' : '#1D4ED8',
          backgroundColor: dark ? 'rgba(59, 130, 246, 0.18)' : 'rgba(37, 99, 235, 0.09)',
          borderRadius: '4px',
          padding: '0 5px',
          fontFamily: 'var(--font-mono)',
          fontSize: '11px',
          fontWeight: '600',
        },
        '.cm-cv-pipe': {
          color: dark ? '#60A5FA' : '#126CE0',
          backgroundColor: dark ? 'rgba(96, 165, 250, 0.14)' : 'rgba(18, 108, 224, 0.09)',
          borderRadius: '3px',
          padding: '0 3px',
          fontFamily: 'var(--font-mono)',
          fontWeight: '700',
        },
        '.cm-cv-icon-token': {
          color: dark ? '#F472B6' : '#BE185D',
          backgroundColor: dark ? 'rgba(244, 114, 182, 0.14)' : 'rgba(190, 24, 93, 0.08)',
          borderRadius: '4px',
          padding: '0 4px',
          fontFamily: 'var(--font-mono)',
          fontSize: '11.5px',
        },
        '.cm-cv-highlight': {
          color: dark ? '#FDE047' : '#854D0E',
          backgroundColor: dark ? 'rgba(250, 204, 21, 0.16)' : 'rgba(254, 240, 138, 0.7)',
          borderRadius: '3px',
          padding: '0 3px',
        },
        '.cm-cv-placeholder': {
          color: dark ? '#FDBA74' : '#C2410C',
          backgroundColor: dark ? 'rgba(251, 146, 60, 0.15)' : 'rgba(255, 237, 213, 0.9)',
          borderRadius: '3px',
          padding: '0 3px',
          fontWeight: '600',
        },
        '.cm-focused': {
          outline: 'none',
        },
      },
      { dark },
    ),
  ]
}
