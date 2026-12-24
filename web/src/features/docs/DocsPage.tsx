// cvkit 内置官方使用指南（/docs & /docs/:slug）：Figma Studio UI3 扁平零阴影 · 左侧章节目录与搜索 · 交互式 SVG 图标复制墙 · 代码与 Agent 提示词一键复制
import { useMemo, useState } from 'react'
import { resolveBrandOrigin } from '../../../../shared/brand'
import { ICON_ALIAS_COUNT, ICON_GALLERY_ITEMS, ICON_GLYPH_COUNT, renderInlineSvgIcon } from '../../../../shared/mth/icons'
import { useFeedback } from '../../components/Feedback'
import { Badge, Button, Icon, Input } from '../../design-system'
import { getDocChapter, getDocsChapters, type DocSlug } from './docsContent'

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}

const ICON_CAT_LABELS = {
  all: '全部图标',
  contact: '联系与社交',
  career: '经历与职业',
  highlight: '亮点与装饰',
} as const

export default function DocsPage({
  slug,
  onSelectSlug,
  onGoTemplates,
  onGoAgentHub,
}: {
  slug?: string
  onSelectSlug: (nextSlug: DocSlug) => void
  onGoTemplates: () => void
  onGoAgentHub: () => void
}) {
  const { toast } = useFeedback()
  const origin = resolveBrandOrigin(typeof location !== 'undefined' ? location.origin : '')
  const chapters = useMemo(() => getDocsChapters(origin), [origin])
  const active = useMemo(() => getDocChapter(slug, origin), [slug, origin])
  const activeIdx = chapters.findIndex(c => c.slug === active.slug)
  const prevChapter = activeIdx > 0 ? chapters[activeIdx - 1] : null
  const nextChapter = activeIdx >= 0 && activeIdx < chapters.length - 1 ? chapters[activeIdx + 1] : null

  const [query, setQuery] = useState('')
  const [copiedKey, setCopiedKey] = useState('')
  const [iconCat, setIconCat] = useState<keyof typeof ICON_CAT_LABELS>('all')

  const filteredChapters = useMemo(() => {
    const kw = query.trim().toLowerCase()
    if (!kw) return chapters
    return chapters.filter(
      ch =>
        ch.title.toLowerCase().includes(kw) ||
        ch.summary.toLowerCase().includes(kw) ||
        ch.sections.some(
          s =>
            s.heading.toLowerCase().includes(kw) ||
            (s.paragraphs ?? []).some(p => p.toLowerCase().includes(kw)) ||
            (s.bullets ?? []).some(b => b.toLowerCase().includes(kw)),
        ),
    )
  }, [chapters, query])

  const visibleIcons = useMemo(
    () => (iconCat === 'all' ? ICON_GALLERY_ITEMS : ICON_GALLERY_ITEMS.filter(it => it.category === iconCat)),
    [iconCat],
  )

  const handleCopy = async (key: string, value: string, label: string) => {
    const ok = await copyText(value)
    if (ok) {
      setCopiedKey(key)
      toast(`已复制 ${label}`, 'success')
      setTimeout(() => setCopiedKey(cur => (cur === key ? '' : cur)), 1800)
    } else {
      toast('无法访问剪贴板，请手动选中复制', 'error')
    }
  }

  return (
    <div className="max-w-[1200px] mx-auto px-3.5 sm:px-6 py-5 sm:py-7">
      {/* 移动端紧凑章节切换条 */}
      <div className="lg:hidden mb-4 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-primary)]">
            <Icon name="book-open" size={14} className="text-[var(--accent-fg)]" />
            <span>cvkit 使用指南</span>
          </div>
          <Badge tone="neutral">
            {active.order} / {chapters.length}
          </Badge>
        </div>
        <select
          aria-label="选择文档章节"
          value={active.slug}
          onChange={e => onSelectSlug(e.target.value as DocSlug)}
          className="w-full h-9 px-3 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-card)] text-xs font-medium text-[var(--ink-primary)]"
        >
          {chapters.map(ch => (
            <option key={ch.slug} value={ch.slug}>
              {ch.order}. {ch.title}
            </option>
          ))}
        </select>
      </div>

      <div className="flex items-start gap-7">
        {/* 左侧固定章节导航栏（桌面端） */}
        <aside
          aria-label="文档目录"
          className="hidden lg:flex flex-col w-[248px] shrink-0 sticky top-16 max-h-[calc(100vh-5rem)] overflow-y-auto space-y-4 pr-1"
        >
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-[13px] font-semibold text-[var(--ink-primary)]">
                <Icon name="book-open" size={14} className="text-[var(--accent-fg)]" />
                <span>使用指南</span>
              </div>
              <Badge tone="accent">CVMD 1.0</Badge>
            </div>
            <Input
              type="search"
              aria-label="搜索文档章节"
              placeholder="搜索语法、水印、MCP…"
              value={query}
              onChange={e => setQuery(e.target.value)}
            />
          </div>

          <nav aria-label="章节列表" className="space-y-4">
            {(['基础上手', '语法与排版', 'AI 与 Agent'] as const).map(cat => {
              const items = filteredChapters.filter(c => c.category === cat)
              if (!items.length) return null
              return (
                <div key={cat} className="space-y-1">
                  <div className="px-2 text-[10.5px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                    {cat}
                  </div>
                  {items.map(ch => {
                    const isCur = ch.slug === active.slug
                    return (
                      <button
                        key={ch.slug}
                        type="button"
                        aria-current={isCur ? 'page' : undefined}
                        onClick={() => {
                          onSelectSlug(ch.slug)
                          window.scrollTo({ top: 0, behavior: 'smooth' })
                        }}
                        className={`w-full text-left px-2.5 py-2 rounded-[var(--radius-md)] text-xs transition-colors cursor-pointer flex items-start gap-2 ${
                          isCur
                            ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)] font-semibold'
                            : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]'
                        }`}
                      >
                        <span className="font-studio-mono text-[10.5px] opacity-70 mt-0.5 shrink-0">
                          0{ch.order}
                        </span>
                        <span className="leading-snug">{ch.shortTitle}</span>
                      </button>
                    )
                  })}
                </div>
              )
            })}
            {!filteredChapters.length && (
              <div className="px-2 py-4 text-xs text-[var(--ink-muted)]">没有匹配的章节</div>
            )}
          </nav>

          {/* 底部快速直达操作卡 */}
          <div className="p-3 rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-subtle)]/60 space-y-2">
            <div className="text-[11.5px] font-semibold text-[var(--ink-primary)]">边看边动手</div>
            <div className="flex flex-col gap-1.5">
              <Button variant="primary" size="sm" icon="layout-grid" className="w-full" onClick={onGoTemplates}>
                挑选 160 套模板
              </Button>
              <Button variant="secondary" size="sm" icon="key" className="w-full" onClick={onGoAgentHub}>
                签发 Agent 密钥
              </Button>
            </div>
          </div>
        </aside>

        {/* 右侧文档主内容区 */}
        <article className="flex-1 min-w-0 max-w-[820px] space-y-6">
          {/* 章节头部 */}
          <header className="pb-5 border-b border-[var(--border-default)] space-y-2.5">
            <div className="flex items-center gap-2 flex-wrap text-xs">
              <Badge tone="accent">{active.category}</Badge>
              <span className="font-studio-mono text-[11px] text-[var(--ink-muted)]">
                第 {active.order} / {chapters.length} 章 · {active.readTime}
              </span>
            </div>
            <h1 className="text-[22px] sm:text-[26px] font-bold tracking-tight text-[var(--ink-primary)] leading-tight">
              {active.title}
            </h1>
            <p className="text-[13.5px] leading-relaxed text-[var(--ink-secondary)]">{active.summary}</p>

            {/* 本页小节快跳锚点 */}
            <div className="pt-1 flex flex-wrap gap-1.5">
              {active.sections.map(sec => (
                <a
                  key={sec.id}
                  href={`#${sec.id}`}
                  className="inline-flex items-center h-6 px-2 rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--surface-subtle)]/60 hover:border-[var(--brand-ring)] hover:text-[var(--accent-fg)] text-[11px] text-[var(--ink-secondary)] transition-colors"
                >
                  {sec.heading}
                </a>
              ))}
            </div>
          </header>

          {/* 章节小节正文 */}
          <div className="space-y-8">
            {active.sections.map(sec => (
              <section key={sec.id} id={sec.id} className="scroll-mt-16 space-y-3.5">
                <h2 className="text-[16.5px] font-bold tracking-tight text-[var(--ink-primary)] pb-1.5 border-b border-[var(--border-default)]">
                  {sec.heading}
                </h2>

                {sec.paragraphs?.map((p, idx) => (
                  <p key={idx} className="text-[13.5px] leading-[1.75] text-[var(--ink-secondary)]">
                    {p}
                  </p>
                ))}

                {sec.bullets && sec.bullets.length > 0 && (
                  <ul className="space-y-1.5 pl-5 list-disc text-[13.5px] leading-[1.7] text-[var(--ink-secondary)]">
                    {sec.bullets.map((b, idx) => (
                      <li key={idx}>{b}</li>
                    ))}
                  </ul>
                )}

                {sec.table && (
                  <div className="overflow-x-auto rounded-[var(--radius-lg)] border border-[var(--border-default)]">
                    <table className="w-full text-xs text-left border-collapse">
                      <thead>
                        <tr className="bg-[var(--surface-subtle)] border-b border-[var(--border-default)]">
                          {sec.table.headers.map((h, i) => (
                            <th key={i} className="px-3 py-2 font-semibold text-[var(--ink-primary)] whitespace-nowrap">
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border-default)]">
                        {sec.table.rows.map((row, ri) => (
                          <tr key={ri} className="bg-[var(--surface-card)]">
                            {row.map((cell, ci) => (
                              <td
                                key={ci}
                                className={`px-3 py-2 leading-relaxed ${
                                  ci === 0 ? 'font-medium text-[var(--ink-primary)] whitespace-nowrap' : 'text-[var(--ink-secondary)]'
                                }`}
                              >
                                {cell}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {sec.codeBlocks?.map((cb, idx) => {
                  const key = `code:${sec.id}:${idx}`
                  const isCopied = copiedKey === key
                  return (
                    <div
                      key={key}
                      className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-canvas)] overflow-hidden"
                    >
                      <div className="px-3 py-1.5 border-b border-[var(--border-default)] bg-[var(--surface-subtle)]/80 flex items-center justify-between gap-2">
                        <span className="text-[11.5px] font-medium text-[var(--ink-secondary)] truncate">
                          {cb.label}
                        </span>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="font-studio-mono text-[10px] uppercase text-[var(--ink-muted)]">
                            {cb.lang}
                          </span>
                          <button
                            type="button"
                            onClick={() => void handleCopy(key, cb.code, cb.label)}
                            className="inline-flex items-center gap-1 h-6 px-2 rounded-[4px] border border-[var(--border-default)] bg-[var(--surface-card)] hover:border-[var(--brand-ring)] hover:text-[var(--accent-fg)] text-[11px] font-medium text-[var(--ink-secondary)] cursor-pointer transition-colors"
                          >
                            <Icon name={isCopied ? 'check' : 'copy'} size={11.5} />
                            <span>{isCopied ? '已复制' : '复制'}</span>
                          </button>
                        </div>
                      </div>
                      <pre className="p-3.5 overflow-x-auto font-studio-mono text-[12px] leading-[1.65] text-[var(--ink-primary)]">
                        <code>{cb.code}</code>
                      </pre>
                    </div>
                  )
                })}

                {sec.showIconWall && (
                  <div className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] p-3.5 space-y-3">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-1 flex-wrap">
                        {(Object.keys(ICON_CAT_LABELS) as Array<keyof typeof ICON_CAT_LABELS>).map(cat => {
                          const on = iconCat === cat
                          return (
                            <button
                              key={cat}
                              type="button"
                              aria-pressed={on}
                              onClick={() => setIconCat(cat)}
                              className={`h-7 px-2.5 rounded-[var(--radius-md)] text-[11.5px] font-medium cursor-pointer transition-colors ${
                                on
                                  ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)]'
                                  : 'bg-[var(--surface-subtle)] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)]'
                              }`}
                            >
                              {ICON_CAT_LABELS[cat]}
                            </button>
                          )
                        })}
                      </div>
                      <span className="font-studio-mono text-[10.5px] text-[var(--ink-muted)]">
                        {ICON_GLYPH_COUNT} 种矢量图形 · {ICON_ALIAS_COUNT} 个白名单别名 · 点击复制
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                      {visibleIcons.map(item => {
                        const token = `:${item.name}:`
                        const k = `icon:${item.name}`
                        const isCopied = copiedKey === k
                        return (
                          <button
                            key={item.name}
                            type="button"
                            onClick={() => void handleCopy(k, token, token)}
                            className={`p-2.5 rounded-[var(--radius-md)] border text-left cursor-pointer transition-colors ${
                              isCopied
                                ? 'border-[var(--brand-ring)] bg-[var(--accent-soft)]/50'
                                : 'border-[var(--border-default)] bg-[var(--surface-subtle)]/35 hover:border-[var(--brand-ring)] hover:bg-[var(--accent-soft)]/25'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className="w-6 h-6 rounded-[4px] bg-[var(--surface-card)] border border-[var(--border-default)] flex items-center justify-center text-[var(--accent-fg)] [&>svg]:w-3.5 [&>svg]:h-3.5 shrink-0"
                                // 静态白名单常量 SVG 图标表（shared/mth/icons.ts），无用户输入
                                dangerouslySetInnerHTML={{ __html: renderInlineSvgIcon(item.name) }}
                              />
                              <span className="font-studio-mono text-[10px] text-[var(--ink-muted)]">
                                {isCopied ? '✓ 已复制' : '复制'}
                              </span>
                            </div>
                            <div className="mt-2 font-studio-mono text-[11.5px] font-semibold text-[var(--ink-primary)] truncate">
                              {token}
                            </div>
                            <div className="text-[10.5px] text-[var(--ink-muted)] truncate mt-0.5">
                              {item.label}
                              {item.aliases.length > 0 ? ` · ${item.aliases.slice(0, 2).join('/')}` : ''}
                            </div>
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )}

                {sec.prompts && sec.prompts.length > 0 && (
                  <div className="space-y-3">
                    {sec.prompts.map(card => {
                      const key = `prompt:${card.id}`
                      const isCopied = copiedKey === key
                      return (
                        <div
                          key={card.id}
                          className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] overflow-hidden"
                        >
                          <div className="px-3.5 py-2 border-b border-[var(--border-default)] bg-[var(--surface-subtle)]/60 flex items-center justify-between gap-2 flex-wrap">
                            <div className="flex items-center gap-2 min-w-0">
                              <Badge tone="accent">{card.tag}</Badge>
                              <span className="text-xs font-semibold text-[var(--ink-primary)] truncate">
                                {card.title}
                              </span>
                            </div>
                            <Button
                              variant={isCopied ? 'accent' : 'secondary'}
                              size="sm"
                              icon={isCopied ? 'check' : 'copy'}
                              onClick={() => void handleCopy(key, card.prompt, card.title)}
                            >
                              {isCopied ? '已复制提示词' : '复制提示词'}
                            </Button>
                          </div>
                          <pre className="p-3.5 whitespace-pre-wrap break-words font-studio-mono text-[11.5px] leading-[1.7] text-[var(--ink-secondary)] bg-[var(--surface-canvas)]/50">
                            {card.prompt}
                          </pre>
                        </div>
                      )
                    })}
                  </div>
                )}

                {sec.callouts?.map((c, idx) => (
                  <div
                    key={idx}
                    className={`p-3.5 rounded-[var(--radius-lg)] border text-xs leading-relaxed space-y-1 ${
                      c.tone === 'warning'
                        ? 'border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] text-[var(--status-warning-fg)]'
                        : c.tone === 'tip'
                          ? 'border-[var(--status-success-border)] bg-[var(--status-success-bg)] text-[var(--status-success-fg)]'
                          : 'border-[var(--brand-ring)]/40 bg-[var(--accent-soft)]/45 text-[var(--ink-primary)]'
                    }`}
                  >
                    <div className="font-semibold">{c.title}</div>
                    <div className="opacity-95">{c.body}</div>
                  </div>
                ))}
              </section>
            ))}
          </div>

          {/* 底部章节上一页 / 下一页导航 */}
          <footer className="pt-6 border-t border-[var(--border-default)] grid grid-cols-1 sm:grid-cols-2 gap-3">
            {prevChapter ? (
              <button
                type="button"
                onClick={() => {
                  onSelectSlug(prevChapter.slug)
                  window.scrollTo({ top: 0, behavior: 'smooth' })
                }}
                className="p-3.5 rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] hover:border-[var(--brand-ring)] text-left cursor-pointer transition-colors"
              >
                <div className="text-[11px] text-[var(--ink-muted)] flex items-center gap-1">
                  <Icon name="arrow-left" size={12} />
                  <span>上一章</span>
                </div>
                <div className="text-xs font-semibold text-[var(--ink-primary)] mt-1">{prevChapter.title}</div>
              </button>
            ) : (
              <div />
            )}

            {nextChapter ? (
              <button
                type="button"
                onClick={() => {
                  onSelectSlug(nextChapter.slug)
                  window.scrollTo({ top: 0, behavior: 'smooth' })
                }}
                className="p-3.5 rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] hover:border-[var(--brand-ring)] text-right cursor-pointer transition-colors"
              >
                <div className="text-[11px] text-[var(--ink-muted)] inline-flex items-center gap-1">
                  <span>下一章</span>
                  <Icon name="arrow-right" size={12} />
                </div>
                <div className="text-xs font-semibold text-[var(--ink-primary)] mt-1">{nextChapter.title}</div>
              </button>
            ) : (
              <button
                type="button"
                onClick={onGoAgentHub}
                className="p-3.5 rounded-[var(--radius-lg)] border border-[var(--brand-ring)] bg-[var(--accent-soft)]/45 hover:bg-[var(--accent-soft)] text-right cursor-pointer transition-colors"
              >
                <div className="text-[11px] text-[var(--accent-fg)] inline-flex items-center gap-1">
                  <span>立即实践</span>
                  <Icon name="arrow-right" size={12} />
                </div>
                <div className="text-xs font-semibold text-[var(--ink-primary)] mt-1">前往签发 Agent 密钥与配置 MCP</div>
              </button>
            )}
          </footer>
        </article>
      </div>
    </div>
  )
}
