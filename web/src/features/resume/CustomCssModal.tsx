// 高级作用域自定义 CSS 弹窗（自动限定在 .markdown-transform-html.jufe 纸张内、屏蔽外部请求/脚本，预览与导出四端一致）
import { useEffect, useState } from 'react'
import { useI18n } from '../../core/i18n'
import { Button, Dialog } from '../../design-system'
import { MAX_CUSTOM_CSS_CHARS, sanitizeCustomCss, scopeCustomCss } from './renderContract'

const CSS_STARTERS: ReadonlyArray<{ label: string; en: string; code: string }> = [
  {
    label: '模块标题下划线加粗',
    en: 'Bold Section Divider',
    code: 'h2 {\n  border-bottom-width: 2px;\n  letter-spacing: 0.06em;\n}',
  },
  {
    label: '紧凑条目间距',
    en: 'Tighter List Spacing',
    code: 'li {\n  margin-top: 2px;\n}\n.resume-module {\n  margin-bottom: 6px;\n}',
  },
  {
    label: '强调词随主题色',
    en: 'Accent Bold Keywords',
    code: 'strong {\n  color: var(--markdown-primary-bg-color);\n}',
  },
]

export interface CustomCssModalProps {
  open: boolean
  onClose: () => void
  value?: string
  onSave: (nextCss: string | undefined) => void
}

export default function CustomCssModal({ open, onClose, value, onSave }: CustomCssModalProps) {
  const { locale } = useI18n()
  const [draft, setDraft] = useState(value ?? '')

  useEffect(() => {
    if (open) setDraft(value ?? '')
  }, [open, value])

  const cleaned = sanitizeCustomCss(draft) ?? ''
  const scopedPreview = cleaned ? scopeCustomCss(cleaned) : ''

  const handleApply = () => {
    onSave(cleaned || undefined)
    onClose()
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={(locale !== 'zh' && locale !== 'zh-TW') ? 'Custom Scoped CSS' : '自定义简历样式 (CSS)'}
      description={
        locale === 'en'
          ? 'Selectors are automatically scoped to the resume paper (.markdown-transform-html). You can also edit side-by-side in "Markdown → Custom CSS" or ask AI Agent to style it visually.'
          : '所有选择器会自动限定在简历纸张作用域内，绝不影响编辑器界面；也可切到「Markdown → 自定义 CSS」分屏实时调样式，或让 AI Agent 先看图再写 CSS 美化。'
      }
      size="md"
    >
      <div className="space-y-3">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-[11px] text-[var(--ink-muted)]">
            {(locale !== 'zh' && locale !== 'zh-TW') ? 'Quick snippets:' : '常用示例：'}
          </span>
          {CSS_STARTERS.map(s => (
            <button
              key={s.label}
              type="button"
              onClick={() => setDraft(cur => (cur.trim() ? `${cur.trim()}\n\n${s.code}` : s.code))}
              className="h-6 px-2 rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--surface-subtle)] hover:border-[var(--brand-ring)] hover:text-[var(--accent-fg)] text-[11px] text-[var(--ink-secondary)] cursor-pointer transition-colors"
            >
              + {(locale !== 'zh' && locale !== 'zh-TW') ? s.en : s.label}
            </button>
          ))}
        </div>

        <textarea
          rows={10}
          maxLength={MAX_CUSTOM_CSS_CHARS}
          spellCheck={false}
          aria-label={(locale !== 'zh' && locale !== 'zh-TW') ? 'Custom resume CSS' : '自定义简历 CSS 代码'}
          placeholder={
            locale === 'en'
              ? '/* Example: write plain selectors — automatically scoped to resume paper */\nh2 {\n  letter-spacing: 0.05em;\n  padding-bottom: 4px;\n}\nli {\n  margin-top: 3px;\n}'
              : '/* 示例：直接写简历内元素选择器，无需外层前缀 */\nh2 {\n  letter-spacing: 0.05em;\n  padding-bottom: 4px;\n}\nli {\n  margin-top: 3px;\n}'
          }
          value={draft}
          onChange={e => setDraft(e.target.value)}
          className="w-full p-3 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-subtle)]/50 focus:bg-[var(--surface-card)] focus:border-[var(--brand-ring)] font-studio-mono text-xs leading-relaxed text-[var(--ink-primary)] outline-none resize-y"
        />

        <div className="flex items-center justify-between text-[11px] text-[var(--ink-muted)]">
          <span>
            {scopedPreview
              ? locale === 'en'
                ? 'Valid scoped rules ready'
                : '已校验安全作用域规则，可立即应用'
              : draft.trim()
                ? locale === 'en'
                  ? 'No valid CSS rule block detected yet (use selector { property: value; })'
                  : '暂未检测到有效规则块（请按 选择器 { 属性: 值; } 格式书写）'
                : locale === 'en'
                  ? 'Empty (template default styling active)'
                  : '留空即使用模板默认样式'}
          </span>
          <span className="font-studio-mono">
            {draft.length} / {MAX_CUSTOM_CSS_CHARS}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2 pt-1">
          <Button
            variant="ghost"
            size="sm"
            disabled={!draft.trim() && !value}
            onClick={() => {
              setDraft('')
              onSave(undefined)
            }}
          >
            {(locale !== 'zh' && locale !== 'zh-TW') ? 'Clear CSS' : '清空样式'}
          </Button>
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" onClick={onClose}>
              {(locale !== 'zh' && locale !== 'zh-TW') ? 'Cancel' : '取消'}
            </Button>
            <Button variant="primary" size="sm" onClick={handleApply}>
              {(locale !== 'zh' && locale !== 'zh-TW') ? 'Apply CSS' : '应用样式'}
            </Button>
          </div>
        </div>
      </div>
    </Dialog>
  )
}
