// 编辑器内「自定义 CSS」专属查看与编辑视图（实时预览、Agent 写入可视化对比、预设样式片段与安全校验）
import { useState } from 'react'
import { Button, Icon } from '../../design-system'
import { MAX_CUSTOM_CSS_CHARS, sanitizeCustomCss } from './renderContract'

const CSS_PRESETS: ReadonlyArray<{ id: string; label: string; desc: string; css: string }> = [
  {
    id: 'h2-pill',
    label: '章节柔色圆角标题',
    desc: '给 H2 章节标题加左色条 + 极浅圆角底色',
    css: `h2 {\n  padding: 3px 10px;\n  border-radius: 5px;\n  background: rgba(18, 108, 224, 0.06);\n  border-left: 3px solid #126CE0;\n}`,
  },
  {
    id: 'tag-capsule',
    label: '高级技能标签胶囊',
    desc: '美化行内代码 `技能` 胶囊圆角与配色',
    css: `code {\n  background: rgba(18, 108, 224, 0.08);\n  color: #0F5EC4;\n  border: 1px solid rgba(18, 108, 224, 0.22);\n  border-radius: 4px;\n  padding: 1px 6px;\n  font-size: 0.9em;\n}`,
  },
  {
    id: 'compact-bullets',
    label: '高密度紧凑列表',
    desc: '微调要点间距与段前呼吸感，更适合一页控页',
    css: `ul {\n  margin-top: 3px;\n  margin-bottom: 6px;\n}\nli {\n  margin-bottom: 2px;\n  line-height: 1.48;\n}`,
  },
  {
    id: 'clean-header',
    label: '页眉优雅分隔线',
    desc: '为顶部页眉下方增添精致底边框留白',
    css: `.head-layout {\n  padding-bottom: 10px;\n  margin-bottom: 12px;\n  border-bottom: 1px solid #E5E7EB;\n}`,
  },
]

export default function CustomCssTabPane({
  customCss,
  onChange,
  onAskAiCss,
}: {
  customCss: string
  onChange: (nextCss: string) => void
  onAskAiCss?: (prompt: string) => void
}) {
  const [copied, setCopied] = useState(false)
  const sanitized = sanitizeCustomCss(customCss) ?? ''
  const hasStrippedUnsafe = Boolean(customCss.trim()) && sanitized.replace(/\s+/g, '') !== customCss.trim().replace(/\s+/g, '')

  const appendSnippet = (snippet: string) => {
    const next = customCss.trim() ? `${customCss.trimEnd()}\n\n${snippet}` : snippet
    onChange(next.slice(0, MAX_CUSTOM_CSS_CHARS))
  }

  return (
    <div className="h-full flex flex-col bg-[var(--surface-card)] text-[var(--ink-primary)]">
      {/* 顶部工具条 */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 border-b border-[var(--border-default)] bg-[var(--surface-subtle)]/70 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <Icon name="palette" size={14} className="text-[var(--accent-fg)] shrink-0" />
          <span className="text-xs font-semibold truncate">自定义局部样式 CSS（实时作用域隔离）</span>
          <span className="font-studio-mono text-[10.5px] text-[var(--ink-muted)] shrink-0">
            {customCss.length}/{MAX_CUSTOM_CSS_CHARS}
          </span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {onAskAiCss && (
            <Button
              variant="accent"
              size="sm"
              icon="sparkles"
              className="h-6 px-2 text-[11px]"
              onClick={() =>
                onAskAiCss(
                  '请先调用 inspect_visual 观察我当前简历的整体视觉排版，再用 update_design 编写一套克制高级的 customCss（美化标题层级、技能标签胶囊和模块留白），完成后再次看图确认无瑕疵。',
                )
              }
            >
              让 AI Agent 写 CSS 美化
            </Button>
          )}
          {customCss.trim() && (
            <>
              <Button
                variant="ghost"
                size="sm"
                icon={copied ? 'check' : 'copy'}
                className="h-6 px-2 text-[11px]"
                onClick={() => {
                  void navigator.clipboard
                    ?.writeText(customCss)
                    .then(() => {
                      setCopied(true)
                      setTimeout(() => setCopied(false), 1600)
                    })
                    .catch(() => {})
                }}
              >
                {copied ? '已复制' : '复制'}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="h-6 px-2 text-[11px] text-[var(--status-danger-fg)]"
                onClick={() => onChange('')}
              >
                清空
              </Button>
            </>
          )}
        </div>
      </div>

      {/* 一键插入常用样式片段 */}
      <div className="px-3 py-2 border-b border-[var(--border-default)] bg-[var(--surface-subtle)]/35 flex flex-wrap items-center gap-1.5 shrink-0">
        <span className="text-[11px] text-[var(--ink-muted)]">快捷片段：</span>
        {CSS_PRESETS.map(p => (
          <button
            key={p.id}
            type="button"
            title={p.desc}
            onClick={() => appendSnippet(p.css)}
            className="h-6 px-2 rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--surface-card)] hover:border-[var(--brand-ring)] hover:text-[var(--accent-fg)] text-[11px] font-medium text-[var(--ink-secondary)] cursor-pointer transition-colors"
          >
            + {p.label}
          </button>
        ))}
      </div>

      {/* CSS 代码编辑区 */}
      <div className="flex-1 min-h-0 flex flex-col p-3 gap-2">
        <textarea
          aria-label="自定义简历样式 CSS"
          spellCheck={false}
          maxLength={MAX_CUSTOM_CSS_CHARS}
          value={customCss}
          onChange={e => onChange(e.target.value)}
          placeholder={`/* 所有选择器会自动限定在简历纸张容器内生效，不影响编辑器界面。\n   你可以手写 CSS，也可以直接让右侧 AI Agent 帮你写！ */\n\nh2 {\n  letter-spacing: 0.04em;\n}\nstrong {\n  color: #111827;\n}`}
          className="flex-1 min-h-[240px] w-full p-3 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-canvas)] focus:bg-[var(--surface-card)] focus:border-[var(--brand-ring)] font-studio-mono text-[12.5px] leading-[1.7] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] outline-none resize-none"
        />

        <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--ink-muted)] flex-wrap">
          <span>
            支持选择器：<code className="font-studio-mono">h1</code> <code className="font-studio-mono">h2</code>{' '}
            <code className="font-studio-mono">.head-layout</code>{' '}
            <code className="font-studio-mono">.resume-module</code>{' '}
            <code className="font-studio-mono">.flex-layout</code> <code className="font-studio-mono">li</code>{' '}
            <code className="font-studio-mono">code</code> <code className="font-studio-mono">strong</code>
          </span>
          {hasStrippedUnsafe && (
            <span className="text-[var(--status-warning-fg)]">
              已自动过滤受限语法（禁止 @import / url() / position:fixed）
            </span>
          )}
        </div>
      </div>
    </div>
  )
}
