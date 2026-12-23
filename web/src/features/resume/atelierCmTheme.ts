// Figma Studio UI3 CodeMirror 6 主题（亮色极净白 / 暗色石墨 + 语义化原始源码着色：标题/加粗/代码/链接/:::排版行/icon:图标）
import { HighlightStyle, syntaxHighlighting } from '@codemirror/language'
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
      color: dark ? '#F4F4F5' : '#18181B',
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
      backgroundColor: dark ? 'rgba(52, 211, 153, 0.12)' : 'rgba(4, 120, 87, 0.08)',
      borderRadius: '3px',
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
      color: dark ? '#71717A' : '#9CA3AF',
    },
  ])
}

const directiveDecorator = new MatchDecorator({
  regexp: /^\s*:::.*$/gm,
  decoration: Decoration.mark({ class: 'cm-cv-directive' }),
})

const iconDecorator = new MatchDecorator({
  regexp: /\bicon:[A-Za-z0-9_-]+\b/g,
  decoration: Decoration.mark({ class: 'cm-cv-icon-token' }),
})

const directivePlugin = ViewPlugin.fromClass(
  class {
    decorations: DecorationSet
    constructor(view: EditorView) {
      this.decorations = directiveDecorator.createDeco(view)
    }
    update(update: Parameters<typeof directiveDecorator.updateDeco>[0]) {
      this.decorations = directiveDecorator.updateDeco(update, this.decorations)
    }
  },
  { decorations: v => v.decorations },
)

const iconTokenPlugin = ViewPlugin.fromClass(
  class {
    decorations: DecorationSet
    constructor(view: EditorView) {
      this.decorations = iconDecorator.createDeco(view)
    }
    update(update: Parameters<typeof iconDecorator.updateDeco>[0]) {
      this.decorations = iconDecorator.updateDeco(update, this.decorations)
    }
  },
  { decorations: v => v.decorations },
)

export function createAtelierCmExtensions(dark: boolean) {
  return [
    EditorView.lineWrapping,
    syntaxHighlighting(createAtelierHighlightStyle(dark)),
    directivePlugin,
    iconTokenPlugin,
    EditorView.theme(
      {
        '&': {
          height: '100%',
          backgroundColor: 'var(--surface-card)',
          color: 'var(--ink-primary)',
          fontFamily: 'var(--font-mono)',
          fontSize: '12.5px',
          lineHeight: '1.72',
        },
        '.cm-scroller': {
          overflow: 'auto',
          fontFamily: 'var(--font-mono)',
        },
        '.cm-content': {
          padding: '14px 12px',
          caretColor: 'var(--brand-ring)',
        },
        '.cm-gutters': {
          backgroundColor: 'var(--surface-subtle)',
          color: 'var(--ink-muted)',
          borderRight: '1px solid var(--border-default)',
          fontSize: '11px',
        },
        '.cm-activeLine': {
          backgroundColor: dark ? 'rgba(255, 255, 255, 0.04)' : 'rgba(13, 153, 255, 0.045)',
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
          color: dark ? '#C084FC' : '#7B2CBF',
          backgroundColor: dark ? 'rgba(192, 132, 252, 0.12)' : 'rgba(123, 44, 191, 0.08)',
          borderRadius: '3px',
          padding: '0 3px',
          fontSize: '11.5px',
        },
        '.cm-cv-icon-token': {
          color: dark ? '#F472B6' : '#BE185D',
          backgroundColor: dark ? 'rgba(244, 114, 182, 0.12)' : 'rgba(190, 24, 93, 0.07)',
          borderRadius: '3px',
          padding: '0 3px',
        },
        '.cm-focused': {
          outline: 'none',
        },
      },
      { dark },
    ),
  ]
}
