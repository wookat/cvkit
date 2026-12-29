// cvkit 内置官方使用指南（/docs & /docs/:slug）：Figma Studio UI3 扁平零阴影 · 左侧章节目录与搜索 · 交互式 SVG 图标复制墙 · 代码与 Agent 提示词一键复制
import { Fragment, useMemo, useState, type ReactNode } from 'react'
import { resolveBrandOrigin } from '../../../../shared/brand'
import {
  ICON_ALIAS_COUNT,
  ICON_GALLERY_ITEMS,
  ICON_GLYPH_COUNT,
  resolveIconGlyphKey,
  type GlyphKey,
} from '../../../../shared/mth/icons'
import { SITE_METRICS } from '../../../../shared/siteMetrics'
import { useFeedback } from '../../components/Feedback'
import { parseInlineTokens, type InlineToken } from '../../components/RichMarkdown'
import { useAuth } from '../../core/auth'
import { useI18n } from '../../core/i18n'
import { WORKSPACE_COPY } from '../../core/workspaceCopy'
import { Badge, Button, Icon, Input, Select } from '../../design-system'
import { QuickAgentConnectBar } from '../account/AgentIntegrationHub'
import { getCachedSessionToken } from '../account/agentOneClick'
import DocMarkdownDemo from './DocMarkdownDemo'
import { getDocChapter, getDocsChapters, type DocSlug } from './docsContent'

function renderDocTokens(tokens: InlineToken[], keyPrefix: string): ReactNode[] {
  return tokens.map((tok, idx) => {
    const k = `${keyPrefix}_${idx}`
    switch (tok.type) {
      case 'text':
        return <Fragment key={k}>{tok.value}</Fragment>
      case 'code':
        return (
          <code
            key={k}
            className="px-1.5 py-[1px] rounded-[var(--radius-sm)] bg-[var(--surface-subtle)] border border-[var(--border-default)] font-studio-mono text-[0.9em] text-[var(--ink-primary)]"
          >
            {tok.value}
          </code>
        )
      case 'bold_italic':
        return (
          <strong key={k} className="font-semibold italic text-[var(--ink-primary)]">
            {renderDocTokens(tok.children, k)}
          </strong>
        )
      case 'bold':
        return (
          <strong key={k} className="font-semibold text-[var(--ink-primary)]">
            {renderDocTokens(tok.children, k)}
          </strong>
        )
      case 'italic':
        return (
          <em key={k} className="italic">
            {renderDocTokens(tok.children, k)}
          </em>
        )
      case 'strike':
        return (
          <del key={k} className="line-through text-[var(--ink-muted)]">
            {renderDocTokens(tok.children, k)}
          </del>
        )
      case 'highlight':
        return (
          <mark key={k} className="px-1 rounded-[var(--radius-sm)] bg-[var(--accent-soft)] text-[var(--accent-fg)]">
            {renderDocTokens(tok.children, k)}
          </mark>
        )
      case 'cvmd_icon':
        return (
          <code
            key={k}
            className="px-1.5 py-[1px] rounded-[var(--radius-sm)] bg-[var(--accent-soft)] font-studio-mono text-[0.9em] text-[var(--accent-fg)]"
          >
            :{tok.name}:
          </code>
        )
      case 'link':
        return (
          <a
            key={k}
            href={tok.href}
            target={tok.external ? '_blank' : undefined}
            rel={tok.external ? 'noopener noreferrer' : undefined}
            className="text-[var(--accent-fg)] underline underline-offset-2"
          >
            {renderDocTokens(tok.label, k)}
          </a>
        )
      default:
        return null
    }
  })
}

function renderInlineCode(text: string): ReactNode {
  if (!/[`*_~=[\\:]/.test(text)) return text
  return renderDocTokens(parseInlineTokens(text), 'doc')
}

function CvGlyphSvg({ glyph }: { glyph: GlyphKey }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="w-3.5 h-3.5"
    >
      {glyph === 'mail' && (
        <>
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path d="M3 7l9 6 9-6" />
        </>
      )}
      {glyph === 'phone' && (
        <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.79 19.79 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.58 2.81.7A2 2 0 0 1 22 16.92z" />
      )}
      {glyph === 'github' && (
        <>
          <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.4 5.4 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
          <path d="M9 18c-4.51 2-5-2-7-2" />
        </>
      )}
      {glyph === 'linkedin' && (
        <>
          <rect x="3" y="3" width="18" height="18" rx="3" />
          <path d="M8 11v5" />
          <path d="M8 8v.01" />
          <path d="M12 16v-5" />
          <path d="M16 16v-3a2 2 0 0 0-4 0" />
        </>
      )}
      {glyph === 'globe' && (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="M3.6 9h16.8" />
          <path d="M3.6 15h16.8" />
          <path d="M12 3a13.5 13.5 0 0 0 0 18" />
          <path d="M12 3a13.5 13.5 0 0 1 0 18" />
        </>
      )}
      {glyph === 'link' && (
        <>
          <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
          <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
        </>
      )}
      {glyph === 'location' && (
        <>
          <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z" />
          <circle cx="12" cy="10" r="3" />
        </>
      )}
      {glyph === 'user' && (
        <>
          <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
          <circle cx="12" cy="7" r="4" />
        </>
      )}
      {glyph === 'briefcase' && (
        <>
          <rect x="2" y="7" width="20" height="14" rx="2" />
          <path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2" />
        </>
      )}
      {glyph === 'building' && (
        <>
          <rect x="4" y="3" width="16" height="18" rx="2" />
          <path d="M9 8h1" />
          <path d="M14 8h1" />
          <path d="M9 12h1" />
          <path d="M14 12h1" />
          <path d="M10 21v-4h4v4" />
        </>
      )}
      {glyph === 'school' && (
        <>
          <path d="M22 10L12 5 2 10l10 5 10-5z" />
          <path d="M6 12v5c3 2 9 2 12 0v-5" />
        </>
      )}
      {glyph === 'project' && (
        <>
          <polygon points="12 2 2 7 12 12 22 7 12 2" />
          <polyline points="2 17 12 22 22 17" />
          <polyline points="2 12 12 17 22 12" />
        </>
      )}
      {glyph === 'trophy' && (
        <>
          <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
          <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
          <path d="M6 4h12v6a6 6 0 0 1-12 0V4z" />
          <path d="M12 16v4" />
          <path d="M8 20h8" />
        </>
      )}
      {glyph === 'code' && (
        <>
          <polyline points="16 18 22 12 16 6" />
          <polyline points="8 6 2 12 8 18" />
        </>
      )}
      {glyph === 'book' && (
        <>
          <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
          <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
        </>
      )}
      {glyph === 'star' && (
        <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
      )}
      {glyph === 'chat' && <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />}
      {glyph === 'home' && (
        <>
          <path d="M3 10.5L12 3l9 7.5" />
          <path d="M5 9.5V20h14V9.5" />
        </>
      )}
      {glyph === 'calendar' && (
        <>
          <rect x="3" y="4" width="18" height="18" rx="2" />
          <path d="M16 2v4" />
          <path d="M8 2v4" />
          <path d="M3 10h18" />
        </>
      )}
      {glyph === 'spark' && <path d="M12 3l2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2L12 3z" />}
      {glyph === 'dot' && <circle cx="12" cy="12" r="4" fill="currentColor" stroke="none" />}
    </svg>
  )
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}

const ICON_CAT_LABELS_ZH = {
  all: '全部图标',
  contact: '联系与社交',
  career: '经历与职业',
  highlight: '亮点与装饰',
} as const

const ICON_CAT_LABELS_EN = {
  all: 'All Icons',
  contact: 'Contact & Social',
  career: 'Career & Academic',
  highlight: 'Highlights',
} as const

const CAT_LABELS_EN: Record<'基础上手' | '语法与排版' | 'AI 与 Agent', string> = {
  基础上手: 'Getting Started',
  语法与排版: 'Syntax & Layout',
  'AI 与 Agent': 'AI & MCP Agents',
}

const INTL_MCP_BANNER: Partial<Record<string, { badge: string; text: string; linkLabel: string; linkHref: string }>> = {
  ja: {
    badge: '日本語クイックガイド',
    text: `開発者ドキュメントは英語で提供しています。アカウント不要の公開 MCP（/api/mcp/public）またはトークン認証の ${SITE_METRICS.mcpToolCount} ツール MCP（/api/mcp）を Claude Code / Cursor に即座に接続できます。`,
    linkLabel: '職務経歴書ガイド →',
    linkHref: '/ja/shokumu-keirekisho',
  },
  ko: {
    badge: '한국어 빠른 안내',
    text: `개발자 문서는 영문으로 제공됩니다. 로그인 없는 공개 MCP(/api/mcp/public) 또는 ${SITE_METRICS.mcpToolCount}개 도구 프라이빗 MCP(/api/mcp)를 Claude Code · Cursor에 바로 연결하세요.`,
    linkLabel: '경력기술서 가이드 →',
    linkHref: '/ko/career-description',
  },
  de: {
    badge: 'Deutsch · Schnellstart',
    text: `Die technische Dokumentation ist auf Englisch verfügbar. Verbinden Sie den öffentlichen MCP (/api/mcp/public) ohne Anmeldung oder den ${SITE_METRICS.mcpToolCount}-Tools-Workspace-MCP (/api/mcp) direkt mit Claude Code / Cursor.`,
    linkLabel: 'Lebenslauf-Vorlagen →',
    linkHref: '/de/lebenslauf-vorlagen',
  },
  fr: {
    badge: 'Français · Démarrage rapide',
    text: `La documentation technique est proposée en anglais. Connectez instantanément le MCP public sans clé (/api/mcp/public) ou les ${SITE_METRICS.mcpToolCount} outils MCP (/api/mcp) à Claude Code / Cursor.`,
    linkLabel: 'Guide CV Alternance →',
    linkHref: '/fr/cv-alternance',
  },
}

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
  const { isAuthed, login } = useAuth()
  const { locale, isZh } = useI18n()
  const dc = (WORKSPACE_COPY[locale] ?? WORKSPACE_COPY.en).docs
  const isEn = !isZh
  const iconCatLabels = isZh ? ICON_CAT_LABELS_ZH : ICON_CAT_LABELS_EN
  const origin = resolveBrandOrigin(typeof location !== 'undefined' ? location.origin : '')
  const chapters = useMemo(() => getDocsChapters(origin, locale), [origin, locale])
  const active = useMemo(() => getDocChapter(slug, origin, locale), [slug, origin, locale])
  const activeIdx = chapters.findIndex(c => c.slug === active.slug)
  const prevChapter = activeIdx > 0 ? chapters[activeIdx - 1] : null
  const nextChapter = activeIdx >= 0 && activeIdx < chapters.length - 1 ? chapters[activeIdx + 1] : null

  const [query, setQuery] = useState('')
  const [copiedKey, setCopiedKey] = useState('')
  const [iconCat, setIconCat] = useState<keyof typeof ICON_CAT_LABELS_ZH>('all')
  const [sessionToken, setSessionToken] = useState(getCachedSessionToken)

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
    <div className="max-w-[1320px] 2xl:max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7">
      {/* 移动端紧凑章节切换条 */}
      <div className="lg:hidden mb-4 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-primary)]">
            <Icon name="book-open" size={14} className="text-[var(--accent-fg)]" />
            <span>{dc.title}</span>
          </div>
          <Badge tone="neutral">
            {active.order} / {chapters.length}
          </Badge>
        </div>
        <Select
          ariaLabel={dc.title}
          controlSize="md"
          value={active.slug}
          onValueChange={val => onSelectSlug(val as DocSlug)}
          options={chapters.map(ch => ({ value: ch.slug, label: `${ch.order}. ${ch.title}` }))}
        />
      </div>

      <div className="flex items-start gap-7 lg:gap-9">
        {/* 左侧固定章节导航栏（桌面端） */}
        <aside
          aria-label={dc.title}
          className="hidden lg:flex flex-col w-[248px] shrink-0 sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto space-y-4 pr-1"
        >
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-[13px] font-semibold text-[var(--ink-primary)]">
                <Icon name="book-open" size={14} className="text-[var(--accent-fg)]" />
                <span>{dc.title}</span>
              </div>
              <Badge tone="accent">CVMD 1.0</Badge>
            </div>
            <Input
              type="search"
              aria-label={dc.searchPlaceholder}
              placeholder={dc.searchPlaceholder}
              value={query}
              onChange={e => setQuery(e.target.value)}
            />
          </div>

          <nav aria-label={isZh ? '章节列表' : 'Documentation chapters'} className="space-y-4">
            {(['基础上手', '语法与排版', 'AI 与 Agent'] as const).map(cat => {
              const items = filteredChapters.filter(c => c.category === cat)
              if (!items.length) return null
              return (
                <div key={cat} className="space-y-1">
                  <div className="px-2.5 text-[11.5px] font-medium text-[var(--ink-muted)]">
                    {isZh ? cat : CAT_LABELS_EN[cat]}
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
          <div className="p-3.5 rounded-[var(--radius-xl)] border border-[var(--accent-border)]/70 bg-[var(--surface-sky)] space-y-2.5">
            <div className="text-[12px] font-semibold text-[var(--ink-primary)]">{dc.title}</div>
            <div className="flex flex-col gap-1.5">
              <Button variant="primary" size="sm" icon="layout-grid" className="w-full" onClick={onGoTemplates}>
                {dc.pickTemplate}
              </Button>
              <Button variant="accent" size="sm" icon="key" className="w-full" onClick={onGoAgentHub}>
                {dc.connectAgent}
              </Button>
            </div>
          </div>
        </aside>

        {/* 右侧文档主内容区 */}
        <article className="flex-1 min-w-0 max-w-[860px] space-y-6">
          {/* 章节头部 */}
          <header className="pb-5 border-b border-[var(--border-default)] space-y-2.5">
            <div className="flex items-center gap-2 flex-wrap text-xs">
              <Badge tone="accent">{isZh ? active.category : CAT_LABELS_EN[active.category]}</Badge>
              <span className="font-studio-mono text-[11px] text-[var(--ink-muted)]">
                {isZh ? `第 ${active.order} / ${chapters.length} 章` : `Chapter ${active.order} / ${chapters.length}`} · {active.readTime}
              </span>
            </div>
            <h1 className="text-[22px] sm:text-[26px] font-semibold tracking-normal text-[var(--ink-primary)] leading-snug">
              {active.title}
            </h1>
            <p className="text-[13.5px] leading-relaxed text-[var(--ink-secondary)]">{renderInlineCode(active.summary)}</p>

            {/* 本页小节快跳锚点 */}
            <div className="pt-1 flex flex-wrap gap-1.5">
              {active.sections.map(sec => (
                <a
                  key={sec.id}
                  href={`#${sec.id}`}
                  className="inline-flex items-center h-7 px-3 rounded-full bg-[var(--surface-subtle)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent-fg)] text-[11.5px] font-medium text-[var(--ink-secondary)] transition-colors"
                >
                  {sec.heading.replace(/`/g, '')}
                </a>
              ))}
            </div>
          </header>

          {/* 国际化快速指引横幅：EN 直达核心专题与 MCP，JA/KO/DE/FR 展示母语 MCP 速览 */}
          {isEn && (
            <div className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-sky)] px-4 py-3 text-xs text-[var(--ink-secondary)] flex flex-wrap items-center justify-between gap-2">
              {INTL_MCP_BANNER[locale] ? (
                <>
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge tone="accent">{INTL_MCP_BANNER[locale]!.badge}</Badge>
                    <span>{INTL_MCP_BANNER[locale]!.text}</span>
                  </div>
                  <a href={INTL_MCP_BANNER[locale]!.linkHref} className="text-[var(--accent-fg)] hover:underline font-medium shrink-0">
                    {INTL_MCP_BANNER[locale]!.linkLabel}
                  </a>
                </>
              ) : (
                <>
                  <span>
                    Explore{' '}
                    <a href="/en/master-cv" className="text-[var(--accent-fg)] font-medium underline">
                      Master CV Archive
                    </a>
                    ,{' '}
                    <a href="/en/ats-resume-templates" className="text-[var(--accent-fg)] font-medium underline">
                      {SITE_METRICS.templateCount} ATS Templates
                    </a>
                    ,{' '}
                    <a href="/tools/ats-resume-checker" className="text-[var(--accent-fg)] font-medium underline">
                      Free Resume Tools
                    </a>
                    , or connect our {SITE_METRICS.mcpToolCount}-tool Private + {SITE_METRICS.publicMcpToolCount}-tool Zero-Auth Public MCP below.
                  </span>
                  <a href="/en/ats-benchmark-2026" className="text-[var(--accent-fg)] hover:underline font-medium">
                    2026 ATS Benchmark →
                  </a>
                </>
              )}
            </div>
          )}

          {/* AI 接入章节顶部内嵌实时「一键接入」交互条（自动签发真实密钥、一键唤起 Cursor/VS Code/一句话安装） */}
          {(active.slug === 'mcp-setup' || active.slug === 'agent-control') && (
            <QuickAgentConnectBar
              isAuthed={isAuthed}
              onLogin={() => login()}
              onTokenMinted={tok => setSessionToken(tok)}
            />
          )}

          {/* 章节小节正文 */}
          <div className="space-y-8">
            {active.sections.map(sec => (
              <section key={sec.id} id={sec.id} className="scroll-mt-16 space-y-3.5">
                <h2 className="text-[16px] font-semibold tracking-normal text-[var(--ink-primary)] pb-1.5 border-b border-[var(--border-default)]">
                  {renderInlineCode(sec.heading)}
                </h2>

                {sec.paragraphs?.map((p, idx) => (
                  <p key={idx} className="text-[13.5px] leading-[1.75] text-[var(--ink-secondary)]">
                    {renderInlineCode(p)}
                  </p>
                ))}

                {sec.bullets && sec.bullets.length > 0 && (
                  <ul className="space-y-1.5 pl-5 list-disc text-[13.5px] leading-[1.7] text-[var(--ink-secondary)]">
                    {sec.bullets.map((b, idx) => (
                      <li key={idx}>{renderInlineCode(b)}</li>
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
                                {renderInlineCode(cell)}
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
                  const resolvedCode = sessionToken
                    ? cb.code.replaceAll('cvk_REPLACE_WITH_YOUR_TOKEN', sessionToken)
                    : cb.code
                  if (cb.interactive) {
                    return (
                      <DocMarkdownDemo
                        key={key}
                        label={cb.label}
                        code={resolvedCode}
                        defaultView={cb.defaultView}
                        copied={isCopied}
                        onCopy={val => void handleCopy(key, val, cb.label)}
                      />
                    )
                  }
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
                            onClick={() => void handleCopy(key, resolvedCode, cb.label)}
                            className="inline-flex items-center gap-1 h-6 px-2 rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--surface-card)] hover:border-[var(--brand-ring)] hover:text-[var(--accent-fg)] text-[11px] font-medium text-[var(--ink-secondary)] cursor-pointer transition-colors"
                          >
                            <Icon name={isCopied ? 'check' : 'copy'} size={11.5} />
                            <span>{isCopied ? '已复制' : '复制'}</span>
                          </button>
                        </div>
                      </div>
                      <pre className="p-3.5 overflow-x-auto font-studio-mono text-[12px] leading-[1.65] text-[var(--ink-primary)]">
                        <code>{resolvedCode}</code>
                      </pre>
                    </div>
                  )
                })}

                {sec.showIconWall && (
                  <div className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] p-3.5 space-y-3">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-1 flex-wrap">
                        {(Object.keys(iconCatLabels) as Array<keyof typeof ICON_CAT_LABELS_ZH>).map(cat => {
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
                              {iconCatLabels[cat]}
                            </button>
                          )
                        })}
                      </div>
                      <span className="font-studio-mono text-[10.5px] text-[var(--ink-muted)]">
                        {isZh
                          ? `${ICON_GLYPH_COUNT} 种矢量图形 · ${ICON_ALIAS_COUNT} 个白名单别名 · 点击复制`
                          : `${ICON_GLYPH_COUNT} vector glyphs · ${ICON_ALIAS_COUNT} aliases · Click to copy`}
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
                              <span className="w-6 h-6 rounded-[var(--radius-sm)] bg-[var(--surface-card)] border border-[var(--border-default)] flex items-center justify-center text-[var(--accent-fg)] shrink-0">
                                <CvGlyphSvg glyph={resolveIconGlyphKey(item.name)} />
                              </span>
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
                              {isCopied ? (isZh ? '已复制提示词' : 'Copied Prompt') : isZh ? '复制提示词' : 'Copy Prompt'}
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
                    <div className="opacity-95">{renderInlineCode(c.body)}</div>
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
                  <span>{isZh ? '上一章' : 'Previous'}</span>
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
                  <span>{isZh ? '下一章' : 'Next'}</span>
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
                  <span>{isZh ? '立即实践' : 'Get Started'}</span>
                  <Icon name="arrow-right" size={12} />
                </div>
                <div className="text-xs font-semibold text-[var(--ink-primary)] mt-1">
                  {isZh ? '前往签发 Agent 密钥与配置 MCP' : 'Mint Agent Token & Connect MCP'}
                </div>
              </button>
            )}
          </footer>
        </article>
      </div>
    </div>
  )
}
