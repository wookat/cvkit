// Figma Studio UI3 CodeMirror 6 主题（亮色极净白 / 暗色石墨 + 电光蓝光标与精准行号）
import { EditorView } from '@uiw/react-codemirror'

export function createAtelierCmExtensions(dark: boolean) {
  return [
    EditorView.lineWrapping,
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
        '.cm-focused': {
          outline: 'none',
        },
      },
      { dark },
    ),
  ]
}
