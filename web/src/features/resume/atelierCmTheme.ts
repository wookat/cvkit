// Warm Paper Atelier CodeMirror 6 主题（亮色暖棉纸 / 暗色暖曜石 + 自动软折行）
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
          fontSize: '13px',
          lineHeight: '1.65',
        },
        '.cm-scroller': {
          overflow: 'auto',
          fontFamily: 'var(--font-mono)',
        },
        '.cm-content': {
          padding: '14px 12px',
          caretColor: 'var(--accent-fg)',
        },
        '.cm-gutters': {
          backgroundColor: 'var(--surface-subtle)',
          color: 'var(--ink-muted)',
          borderRight: '1px solid var(--border-default)',
          fontSize: '11px',
        },
        '.cm-activeLine': {
          backgroundColor: dark ? 'rgba(245, 242, 235, 0.05)' : 'rgba(28, 25, 23, 0.035)',
        },
        '.cm-activeLineGutter': {
          backgroundColor: 'var(--surface-hover)',
          color: 'var(--ink-primary)',
        },
        '.cm-cursor, .cm-dropCursor': {
          borderLeftColor: 'var(--accent-fg)',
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
