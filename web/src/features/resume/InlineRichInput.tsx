// 零语法暴露的轻量化单行富文本输入框（展示真实粗体/行内代码/链接，内置中文 IME 保护、纯文本粘贴清洗与 B 加粗按钮）
import { useEffect, useRef, useState } from 'react'
import { useI18n } from '../../core/i18n'
import { applyInlineFormatInElement, serializeEditableDomToMd } from './canvasEdit'

function escapeHtmlText(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

function safeHref(url: string): string {
  const t = url.trim()
  return /^(?:https?:|mailto:|tel:)/i.test(t) ? t : ''
}

export function inlineMdToHtml(md: string): string {
  const src = String(md || '')
  if (!src) return ''
  // Tokenize **bold**, *italic*, `code`, [text](url)
  const tokenRe = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\)|\*[^*\s][^*]*\*)/g
  let out = ''
  let last = 0

  for (const m of src.matchAll(tokenRe)) {
    const idx = m.index ?? 0
    if (idx > last) out += escapeHtmlText(src.slice(last, idx))
    const tok = m[0]
    if (tok.startsWith('**') && tok.endsWith('**')) {
      out += `<strong>${escapeHtmlText(tok.slice(2, -2))}</strong>`
    } else if (tok.startsWith('`') && tok.endsWith('`')) {
      out += `<code class="single-code">${escapeHtmlText(tok.slice(1, -1))}</code>`
    } else if (tok.startsWith('[')) {
      const lm = tok.match(/^\[([^\]]+)\]\(([^)]+)\)$/)
      if (lm) {
        const href = safeHref(lm[2])
        out += href
          ? `<a href="${escapeHtmlText(href)}">${escapeHtmlText(lm[1])}</a>`
          : escapeHtmlText(lm[1])
      } else {
        out += escapeHtmlText(tok)
      }
    } else if (tok.startsWith('*') && tok.endsWith('*')) {
      out += `<em>${escapeHtmlText(tok.slice(1, -1))}</em>`
    }
    last = idx + tok.length
  }
  if (last < src.length) out += escapeHtmlText(src.slice(last))
  return out
}

const HTML_TAG_RE =
  /<\/?(?:script|style|iframe|object|embed|svg|math|form|input|button|div|span|p|br|hr|b|i|u|s|em|strong|a|img|table|thead|tbody|tr|td|th|ul|ol|li|h[1-6]|pre|code|blockquote|section|article|header|footer|nav|main|meta|link|font|mark|sup|sub)(?:\s[^>]*)?\/?>/gi

export function sanitizePastedPlainText(raw: string): string {
  return String(raw || '')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(HTML_TAG_RE, '')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export default function InlineRichInput({
  value,
  placeholder,
  ariaLabel,
  onChange,
  onEnter,
  onBackspaceEmpty,
  className = '',
}: {
  value: string
  placeholder?: string
  ariaLabel?: string
  onChange: (nextMd: string) => void
  onEnter?: () => void
  onBackspaceEmpty?: () => void
  className?: string
}) {
  const { locale } = useI18n()
  const isZh = locale === 'zh' || locale === 'zh-TW'
  const ref = useRef<HTMLDivElement>(null)
  const composingRef = useRef(false)
  const lastEmittedRef = useRef(value)
  const savedRangeRef = useRef<Range | null>(null)
  const mouseDownBoldRef = useRef(false)
  const [focused, setFocused] = useState(false)

  const captureSelection = () => {
    const el = ref.current
    if (!el || typeof window === 'undefined') return
    const sel = window.getSelection()
    if (!sel || sel.rangeCount === 0) return
    const r = sel.getRangeAt(0)
    if (!el.contains(r.commonAncestorContainer)) return
    if (!r.collapsed) savedRangeRef.current = r.cloneRange()
  }

  // Only sync DOM when value changes from outside (undo/AI/template switch)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (value === lastEmittedRef.current && el.innerHTML !== '') return
    if (document.activeElement === el && serializeEditableDomToMd(el) === value) {
      lastEmittedRef.current = value
      return
    }
    el.innerHTML = inlineMdToHtml(value)
    lastEmittedRef.current = value
  }, [value])

  const emitFromDom = () => {
    const el = ref.current
    if (!el) return
    const next = serializeEditableDomToMd(el)
    if (next !== lastEmittedRef.current) {
      lastEmittedRef.current = next
      onChange(next)
    }
  }

  const toggleBold = () => {
    const el = ref.current
    if (!el) return
    el.focus()
    const sel = window.getSelection()
    const hasActiveRange =
      sel &&
      sel.rangeCount > 0 &&
      el.contains(sel.getRangeAt(0).commonAncestorContainer) &&
      !sel.getRangeAt(0).collapsed
    if (!hasActiveRange && savedRangeRef.current && el.contains(savedRangeRef.current.commonAncestorContainer)) {
      sel?.removeAllRanges()
      sel?.addRange(savedRangeRef.current.cloneRange())
    }
    const applied = applyInlineFormatInElement(document, el, 'strong')
    if (!applied) {
      try {
        document.execCommand('bold')
      } catch {
        // ignore unsupported env
      }
    }
    captureSelection()
    emitFromDom()
  }

  const isEmpty = !value.trim()

  return (
    <div
      className={`group/rich relative flex items-start gap-1 rounded-[var(--radius-md)] border bg-[var(--surface-card)] transition-colors ${
        focused
          ? 'border-[var(--brand-ring)]'
          : 'border-[var(--border-default)] hover:border-[var(--border-strong)]'
      } ${className}`}
    >
      <div className="relative flex-1 min-w-0">
        {isEmpty && placeholder && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-2.5 top-1.5 text-[12px] text-[var(--ink-muted)] truncate"
          >
            {placeholder}
          </span>
        )}
        {/* biome-ignore lint/a11y/useSemanticElements: contentEditable rich-text input renders inline bold/code/links */}
        <div
          ref={ref}
          role="textbox"
          tabIndex={0}
          aria-label={ariaLabel}
          contentEditable
          suppressContentEditableWarning
          onFocus={() => setFocused(true)}
          onBlur={() => {
            setFocused(false)
            if (!composingRef.current) emitFromDom()
          }}
          onMouseUp={captureSelection}
          onKeyUp={captureSelection}
          onSelect={captureSelection}
          onCompositionStart={() => {
            composingRef.current = true
          }}
          onCompositionEnd={() => {
            composingRef.current = false
            emitFromDom()
          }}
          onInput={() => {
            if (!composingRef.current) emitFromDom()
          }}
          onPaste={e => {
            e.preventDefault()
            const raw = e.clipboardData?.getData('text/plain') || ''
            const clean = sanitizePastedPlainText(raw)
            if (!clean) return
            try {
              document.execCommand('insertText', false, clean)
            } catch {
              const el = ref.current
              if (el) el.textContent = `${el.textContent || ''}${clean}`
            }
            emitFromDom()
          }}
          onKeyDown={e => {
            if (e.nativeEvent.isComposing || composingRef.current) return
            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'b') {
              e.preventDefault()
              toggleBold()
              return
            }
            if (e.key === 'Enter') {
              e.preventDefault()
              // Collapse any full-text selection to end so browsers never replace selected text before onEnter
              const sel = window.getSelection()
              const el = ref.current
              if (sel && el && sel.rangeCount > 0 && !sel.getRangeAt(0).collapsed && el.contains(sel.getRangeAt(0).commonAncestorContainer)) {
                const endRange = document.createRange()
                endRange.selectNodeContents(el)
                endRange.collapse(false)
                sel.removeAllRanges()
                sel.addRange(endRange)
              }
              emitFromDom()
              onEnter?.()
              return
            }
            if (e.key === 'Backspace' && !value.trim()) {
              e.preventDefault()
              onBackspaceEmpty?.()
            }
          }}
          className="min-h-[30px] px-2.5 py-1.5 text-[12px] leading-[1.55] text-[var(--ink-primary)] outline-none break-words [&_strong]:font-semibold [&_code]:font-studio-mono [&_code]:text-[11px] [&_code]:px-1 [&_code]:rounded [&_code]:bg-[var(--surface-subtle)] [&_a]:text-[var(--accent-fg)] [&_a]:underline"
        />
      </div>
      <button
        type="button"
        title={isZh ? '加粗选中文字 (Ctrl+B)' : 'Bold selected text (Ctrl+B)'}
        aria-label={isZh ? '加粗选中文字' : 'Bold selected text'}
        onMouseDown={e => {
          e.preventDefault()
          mouseDownBoldRef.current = true
          toggleBold()
        }}
        onClick={() => {
          if (mouseDownBoldRef.current) {
            mouseDownBoldRef.current = false
            return
          }
          toggleBold()
        }}
        className={`mt-1 mr-1 h-5 w-5 shrink-0 rounded-[var(--radius-sm)] flex items-center justify-center text-[11px] font-bold cursor-pointer transition-colors ${
          focused
            ? 'text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]'
            : 'text-[var(--ink-muted)] opacity-0 group-hover/rich:opacity-100 hover:bg-[var(--surface-subtle)]'
        }`}
      >
        B
      </button>
    </div>
  )
}
