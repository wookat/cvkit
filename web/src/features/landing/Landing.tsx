// 产品官网落地页（/）：Figma Creative Studio UI3 扁平零阴影设计 · 三态交互式点阵画布展示窗 · AI Agent MCP v3 & /live 实时观摩交互演练 · 8 套色块舞台精选皮肤
import { useState } from 'react'
import { BRAND, brandHostOf, resolveBrandOrigin } from '../../../../shared/brand'
import { useI18n } from '../../core/i18n'
import { useTheme } from '../../core/theme'
import { Badge, BrandMark, Button, Icon, IconButton, SwatchPicker, Switch, Tabs } from '../../design-system'
import { CATALOG_MAP, coverHref } from '../resume/composer'
import { cleanCardTags } from '../templates/taxonomy'

const FEATURED_IDS = Object.keys(CATALOG_MAP).slice(0, 8)
const TOTAL_TEMPLATES = Object.keys(CATALOG_MAP).length

const STAGE_VARS = [
  'var(--stage-blue)',
  'var(--stage-purple)',
  'var(--stage-green)',
  'var(--stage-neutral)',
  'var(--stage-coral)',
  'var(--stage-amber)',
] as const

const HERO_SWATCHES = [
  { hex: '#0072E5', label: '电光蓝' },
  { hex: '#0F4C81', label: '深海蓝' },
  { hex: '#7B2CBF', label: '组件紫' },
  { hex: '#0D7A40', label: '祖母绿' },
  { hex: '#18181B', label: '纯墨黑' },
] as const

const CAPABILITIES = [
  {
    icon: 'columns' as const,
    tone: 'bg-[var(--accent-soft)] text-[var(--accent-fg)]',
    titleKey: 'landing.cap1.title' as const,
    descKey: 'landing.cap1.desc' as const,
  },
  {
    icon: 'wand' as const,
    tone: 'bg-[var(--comp-soft)] text-[var(--comp-fg)]',
    titleKey: 'landing.cap2.title' as const,
    descKey: 'landing.cap2.desc' as const,
  },
  {
    icon: 'eye' as const,
    tone: 'bg-[var(--status-success-bg)] text-[var(--status-success-fg)]',
    titleKey: 'landing.cap3.title' as const,
    descKey: 'landing.cap3.desc' as const,
  },
  {
    icon: 'file-text' as const,
    tone: 'bg-[var(--status-danger-bg)] text-[var(--status-danger-fg)]',
    titleKey: 'landing.cap4.title' as const,
    descKey: 'landing.cap4.desc' as const,
  },
] as const

const AGENT_CLIENTS = ['Antigravity', 'Codex CLI', 'Claude Code', 'Cursor', 'Open REST API'] as const

const AGENT_STEPS = [
  {
    id: 'create',
    tag: '创建简历',
    tone: 'accent' as const,
    lineLabel: 'L1',
    time: '00:01',
    summary: '选定皮肤 22 创建「字节跳动 · 飞书资深前端」一页简历',
    targetBlock: 'header',
  },
  {
    id: 'patch',
    tag: '精准修改',
    tone: 'accent' as const,
    lineLabel: 'L14',
    time: '00:04',
    summary: '量化核心业绩：CRDT 延迟 320ms → 68ms，LCP 压缩 62%',
    targetBlock: 'exp1',
  },
  {
    id: 'insert',
    tag: '插入模块',
    tone: 'success' as const,
    lineLabel: 'L28',
    time: '00:07',
    summary: '安全插入三栏对齐项目块（左公司 · 中角色 · 右时间）',
    targetBlock: 'proj',
  },
  {
    id: 'inspect',
    tag: '视觉自查',
    tone: 'success' as const,
    lineLabel: '1/1 页',
    time: '00:11',
    summary: '云端 PNG 测高：1 页 / 目标 1 页（溢出 0px · 版面达标）',
    targetBlock: 'skills',
  },
] as const

const SEO_LINKS = [
  ['qianduan', '前端工程师简历'],
  ['java-houduan', 'Java 后端简历'],
  ['shuju-fenxi', '数据分析师简历'],
  ['xinmeiti-yunying', '新媒体运营简历'],
  ['hushi', '护士简历模板'],
] as const

type DemoMode = 'source' | 'md' | 'canvas'
type ClientSnippetTab = 'antigravity' | 'codex' | 'claude'

function buildClientSnippets(origin: string): Record<ClientSnippetTab, { hint: string; code: string }> {
  const mcpUrl = `${origin}/api/mcp`
  return {
    antigravity: {
      hint: 'mcp_config.json · 同时内置 .agents/skills/cvkit/SKILL.md 编排规范',
      code: `{
  "mcpServers": {
    "${BRAND.name}": {
      "serverUrl": "${mcpUrl}",
      "headers": { "Authorization": "Bearer cvk_YOUR_TOKEN" }
    }
  }
}`,
    },
    codex: {
      hint: '~/.codex/config.toml · 重启 Codex 即自动发现全部 27 个简历工具',
      code: `[mcp_servers.${BRAND.name}]
url = "${mcpUrl}"
http_headers = { Authorization = "Bearer cvk_YOUR_TOKEN" }`,
    },
    claude: {
      hint: '终端一行命令接入，支持视觉 PNG 控页与 PDF/PNG/MD 导出',
      code: `claude mcp add --transport http ${BRAND.name} \\
  "${mcpUrl}" \\
  --header "Authorization: Bearer cvk_YOUR_TOKEN"`,
    },
  }
}

export default function Landing({
  isAuthed = false,
  userName = '',
  hasDrafts = false,
  onEnter,
  onGoResumes,
  onGoAccount,
  onPickTemplate,
  onLogin,
}: {
  isAuthed?: boolean
  userName?: string
  hasDrafts?: boolean
  onEnter: () => void
  onGoResumes: () => void
  onGoAccount: () => void
  onPickTemplate: (templateId: string) => void
  onLogin: () => void
}) {
  const { dark, toggleDark } = useTheme()
  const { toggleLocale, t } = useI18n()
  const [heroAccent, setHeroAccent] = useState('#0072E5')
  const [demoMode, setDemoMode] = useState<DemoMode>('canvas')
  const [mods, setMods] = useState({ exp1: true, exp2: true, proj: true })
  const [clientTab, setClientTab] = useState<ClientSnippetTab>('antigravity')
  const [activeAgentStep, setActiveAgentStep] = useState<string>('patch')

  const matchScore = 74 + (mods.exp1 ? 8 : 0) + (mods.exp2 ? 6 : 0) + (mods.proj ? 6 : 0)
  const fillPct = 52 + (mods.exp1 ? 16 : 0) + (mods.exp2 ? 12 : 0) + (mods.proj ? 11 : 0)
  const activeStepObj = AGENT_STEPS.find(s => s.id === activeAgentStep) ?? AGENT_STEPS[1]

  return (
    <div className="min-h-screen flex flex-col bg-[var(--surface-card)] text-[var(--ink-primary)]">
      {/* 48px 独立官网顶栏（扁平零阴影） */}
      <header className="sticky top-0 z-[var(--z-header)] h-12 border-b border-[var(--border-default)] bg-[var(--surface-card)]">
        <div className="max-w-[1180px] mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-6">
            <a
              href="/"
              className="flex items-center gap-2 font-semibold text-[14.5px] tracking-tight text-[var(--ink-primary)] shrink-0"
            >
              <BrandMark size={18} />
              <span>cvkit</span>
            </a>
            <nav aria-label="官网导航" className="hidden md:flex items-center gap-1 text-xs font-medium">
              <button
                type="button"
                onClick={onEnter}
                className="h-7 px-2.5 rounded-[var(--radius-md)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)] cursor-pointer transition-colors"
              >
                {t('nav.templates')}
              </button>
              <a
                href="#studio"
                className="inline-flex items-center h-7 px-2.5 rounded-[var(--radius-md)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)] transition-colors"
              >
                {t('landing.nav.studio')}
              </a>
              <a
                href="#agent"
                className="inline-flex items-center gap-1 h-7 px-2.5 rounded-[var(--radius-md)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)] transition-colors"
              >
                <span>{t('landing.nav.agent')}</span>
                <span className="font-studio-mono text-[10px] px-1 rounded bg-[var(--accent-soft)] text-[var(--accent-fg)]">
                  v3
                </span>
              </a>
              <a
                href="/gallery"
                className="inline-flex items-center gap-1 h-7 px-2.5 rounded-[var(--radius-md)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)] transition-colors"
              >
                <span>{t('landing.nav.gallery')}</span>
                <Icon name="external-link" size={11.5} />
              </a>
            </nav>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={toggleLocale}
              aria-label={t('nav.langSwitch')}
              title={t('nav.langSwitch')}
              className="inline-flex items-center justify-center h-7 px-2 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-subtle)] hover:bg-[var(--surface-hover)] font-studio-mono text-[11px] font-semibold text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer transition-colors"
            >
              {t('nav.langBadge')}
            </button>
            <IconButton
              icon={dark ? 'sun' : 'moon'}
              label={dark ? t('nav.themeToLight') : t('nav.themeToDark')}
              size="sm"
              onClick={toggleDark}
            />
            {isAuthed ? (
              <Button variant="ghost" size="sm" icon="user" onClick={onGoAccount}>
                <span className="hidden sm:inline max-w-[110px] truncate">{userName || t('landing.nav.account')}</span>
                <span className="sm:hidden">{t('landing.nav.accountShort')}</span>
              </Button>
            ) : (
              <Button variant="ghost" size="sm" onClick={onLogin}>
                {t('nav.login')}
              </Button>
            )}
            <Button
              variant="primary"
              size="sm"
              iconRight="arrow-right"
              onClick={isAuthed || hasDrafts ? onGoResumes : onEnter}
            >
              {isAuthed || hasDrafts ? t('landing.nav.workspace') : t('landing.nav.startFree')}
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero — Figma 蓝框选中态 + 人类与 AI Agent 双核定位 */}
        <section className="max-w-[860px] mx-auto text-center pt-12 sm:pt-16 pb-10 px-5">
          <div className="mb-6 flex justify-center">
            <Badge
              tone="component"
              size="md"
              className="max-w-full flex-wrap justify-center whitespace-normal text-center leading-snug py-1"
            >
              <Icon name="diamond" size={11.5} />
              <span>{t('landing.hero.badge', { total: TOTAL_TEMPLATES })}</span>
            </Badge>
          </div>

          <h1 className="text-[28px] sm:text-[48px] font-bold tracking-[-0.035em] leading-[1.2] text-[var(--ink-primary)]">
            <span className="block">{t('landing.hero.h1Line1')}</span>
            <span className="block mt-5">
              <span className="relative inline-flex items-center border-[1.5px] border-[var(--brand-ring)] px-3.5 pt-1 pb-1.5 leading-[1.1] text-[var(--accent-fg)]">
                <span aria-hidden="true" className="absolute -top-[3.5px] -left-[3.5px] w-1.5 h-1.5 bg-white border-[1.5px] border-[var(--brand-ring)]" />
                <span aria-hidden="true" className="absolute -top-[3.5px] -right-[3.5px] w-1.5 h-1.5 bg-white border-[1.5px] border-[var(--brand-ring)]" />
                <span aria-hidden="true" className="absolute -bottom-[3.5px] -left-[3.5px] w-1.5 h-1.5 bg-white border-[1.5px] border-[var(--brand-ring)]" />
                <span aria-hidden="true" className="absolute -bottom-[3.5px] -right-[3.5px] w-1.5 h-1.5 bg-white border-[1.5px] border-[var(--brand-ring)]" />
                <span className="absolute -top-[21px] -left-[1.5px] font-studio-mono text-[10.5px] font-medium px-2 py-[2px] rounded-t-[4px] bg-[var(--action-primary-bg)] text-white leading-tight whitespace-nowrap">
                  {t('landing.hero.frameTag')}
                </span>
                {t('landing.hero.h1Line2')}
              </span>
            </span>
          </h1>

          <p className="mt-6 text-[14.5px] sm:text-[15.5px] text-[var(--ink-secondary)] max-w-[650px] mx-auto leading-[1.7]">
            {t('landing.hero.subtitle')}
          </p>

          <div className="mt-7 flex items-center justify-center gap-2.5 flex-wrap">
            <Button variant="primary" size="lg" iconRight="arrow-right" onClick={onEnter}>
              {isAuthed || hasDrafts ? t('landing.hero.ctaNew') : t('landing.hero.ctaStart')}
            </Button>
            {isAuthed || hasDrafts ? (
              <Button variant="secondary" size="lg" icon="file-text" onClick={onGoResumes}>
                {t('landing.hero.ctaResumes')}
              </Button>
            ) : (
              <Button variant="secondary" size="lg" icon="wand" onClick={onGoAccount}>
                {t('landing.hero.ctaAgent')}
              </Button>
            )}
            <a
              href="#agent"
              className="inline-flex items-center gap-1.5 h-10 px-4 rounded-[var(--radius-lg)] text-[13.5px] font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)] transition-colors"
            >
              <span>{t('landing.hero.ctaLearnMcp')}</span>
              <Icon name="chevron-down" size={14} />
            </a>
          </div>
        </section>

        {/* 交互式三态点阵画布展示窗（真交互：顶部切三态模式、左侧母库裁剪、右侧实时改色、中间 210:297 A4 预演） */}
        <section id="studio" className="max-w-[1140px] mx-auto px-4 sm:px-6 pb-14 scroll-mt-16">
          <div className="rounded-[12px] border border-[var(--border-default)] canvas-stage p-4 sm:p-6 space-y-4">
            {/* 展示窗内三态切换演示条 */}
            <div className="flex items-center justify-between gap-3 flex-wrap pb-3 border-b border-[var(--border-default)]/70">
              <div className="flex items-center gap-2 text-xs text-[var(--ink-secondary)]">
                <span className="font-semibold text-[var(--ink-primary)]">{t('landing.studio.title')}</span>
                <span className="hidden sm:inline text-[var(--ink-muted)]">{t('landing.studio.hint')}</span>
              </div>
              <Tabs
                size="sm"
                ariaLabel="切换三态编辑演练视图"
                value={demoMode}
                onChange={setDemoMode}
                options={[
                  { value: 'source', label: t('editor.mode.source') },
                  { value: 'md', label: t('editor.mode.md') },
                  { value: 'canvas', label: t('editor.mode.canvas') },
                ]}
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              {/* 左：紧凑母库组件开关 / 源码或标准 MD 面板 */}
              <div className="lg:col-span-3 rounded-[var(--radius-xl)] bg-[var(--surface-card)] border border-[var(--border-default)] p-3.5 space-y-2.5">
                {demoMode === 'source' ? (
                  <>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold">原始源码（语法高亮）</span>
                      <Badge tone="neutral">CodeMirror</Badge>
                    </div>
                    <pre className="rounded-[var(--radius-md)] bg-[var(--surface-canvas)] border border-[var(--border-default)] p-2.5 font-studio-mono text-[10px] leading-[1.6] text-[var(--ink-secondary)] overflow-x-auto">
{`## 工作经历
::: start 34 left
**星辰数据科技**
::: 33 center
资深前端架构师
::: 33 right
2022 - 至今
::: end
- 首屏 LCP 缩短 62%
---`}
                    </pre>
                    <p className="text-[11px] text-[var(--ink-muted)] leading-relaxed">
                      规范三栏指令、分割线与 GFM 表格全语法统一，与画布和 PDF 像素级一致。
                    </p>
                  </>
                ) : demoMode === 'md' ? (
                  <>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold">标准 Markdown 视图</span>
                      <Badge tone="component">语义胶囊</Badge>
                    </div>
                    <div className="space-y-1.5 text-[11px]">
                      <div className="px-2 py-1 rounded bg-[var(--comp-soft)] text-[var(--comp-fg)] font-medium text-right text-[10px]">
                        多栏排版 · 开始（34% 左）
                      </div>
                      <div className="px-2 py-1.5 rounded bg-[var(--surface-subtle)] font-semibold text-[var(--ink-primary)]">
                        星辰数据科技
                      </div>
                      <div className="px-2 py-1 rounded bg-[var(--comp-soft)] text-[var(--comp-fg)] font-medium text-right text-[10px]">
                        分栏列分隔（33% 中）
                      </div>
                      <div className="px-2 py-1.5 rounded bg-[var(--surface-subtle)] text-[var(--ink-secondary)]">
                        资深前端架构师
                      </div>
                      <div className="px-2 py-1 rounded bg-[var(--comp-soft)] text-[var(--comp-fg)] font-medium text-right text-[10px]">
                        多栏排版 · 结束
                      </div>
                    </div>
                    <p className="text-[11px] text-[var(--ink-muted)]">所见即所得书写结构，紫色语义胶囊保护多栏边界。</p>
                  </>
                ) : (
                  <>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold">母库组件勾选</span>
                      <Badge tone="component">
                        <Icon name="diamond" size={10} />
                        实时裁剪
                      </Badge>
                    </div>
                    <div className="space-y-1.5 text-xs">
                      <div className="px-2.5 py-2 rounded-[var(--radius-md)] bg-[var(--surface-subtle)] flex items-center justify-between gap-2">
                        <span className="font-medium truncate">星辰数据 · 架构经历</span>
                        <Switch
                          checked={mods.exp1}
                          onCheckedChange={v => setMods(m => ({ ...m, exp1: v }))}
                          label="切换星辰数据经历"
                        />
                      </div>
                      <div className="px-2.5 py-2 rounded-[var(--radius-md)] bg-[var(--surface-subtle)] flex items-center justify-between gap-2">
                        <span className="font-medium truncate">云帆互动 · 协作画布</span>
                        <Switch
                          checked={mods.exp2}
                          onCheckedChange={v => setMods(m => ({ ...m, exp2: v }))}
                          label="切换云帆互动经历"
                        />
                      </div>
                      <div className="px-2.5 py-2 rounded-[var(--radius-md)] bg-[var(--surface-subtle)] flex items-center justify-between gap-2">
                        <span className="font-medium truncate">代表开源项目块</span>
                        <Switch
                          checked={mods.proj}
                          onCheckedChange={v => setMods(m => ({ ...m, proj: v }))}
                          label="切换代表项目"
                        />
                      </div>
                    </div>
                    <div className="pt-2 border-t border-[var(--border-default)] flex items-center justify-between text-[11.5px]">
                      <span className="text-[var(--ink-muted)]">目标 JD 匹配度</span>
                      <span className="font-studio-mono font-semibold text-[var(--status-success-fg)]">
                        {matchScore}%
                      </span>
                    </div>
                  </>
                )}
              </div>

              {/* 中：真实 210:297 A4 零阴影画板（三栏严格左/中/右对齐 + 主题分割线） */}
              <div className="lg:col-span-6 flex flex-col items-center">
                <div className="w-full max-w-[366px]">
                  <div className="flex items-center justify-between mb-1.5 text-[11px]">
                    <span className="font-medium text-[var(--accent-fg)]">
                      Frame 1 · 资深架构师（三栏对齐 · 一页版）
                    </span>
                    <span className="font-studio-mono text-[var(--ink-muted)]">210 × 297 mm</span>
                  </div>
                  <div className="aspect-[210/297] w-full bg-white text-[#18181B] border-[1.5px] border-[var(--brand-ring)] p-5 sm:p-6 overflow-hidden text-[10px] leading-[1.55]">
                    <div className="pb-2.5 mb-2.5 border-b" style={{ borderColor: `${heroAccent}44` }}>
                      <div className="text-[17px] font-bold tracking-tight text-[#111114]">林知远</div>
                      <div className="text-[9.5px] text-[#52525B] mt-0.5">
                        高级前端架构师 · 上海 · zhiyuan.lin@example.com · github.com/linzy
                      </div>
                    </div>

                    {(mods.exp1 || mods.exp2) && (
                      <div className="mb-3">
                        <div className="flex items-center gap-1.5 mb-1.5">
                          <span className="w-1.5 h-1.5 rounded-[1.5px]" style={{ backgroundColor: heroAccent }} />
                          <span className="font-bold text-[10.5px] text-[#111114]">工作经历</span>
                        </div>
                        {mods.exp1 && (
                          <div className="mb-2">
                            <div className="grid grid-cols-3 items-baseline font-semibold text-[#18181B]">
                              <span className="text-left truncate">星辰数据科技</span>
                              <span className="text-center font-normal text-[#3F3F46] truncate">资深前端架构师</span>
                              <span className="text-right font-studio-mono font-normal text-[#71717A] text-[9px]">
                                2022–至今
                              </span>
                            </div>
                            <ul className="list-disc pl-4 mt-0.5 space-y-0.5 text-[#3F3F46]">
                              <li>基于 Base UI + Tailwind v4 构建高密度设计系统，画布稳定 60fps。</li>
                              <li>优化构建拆包与边缘缓存，首屏 LCP 缩短 62%，主包压降至 78 kB。</li>
                              <li>设计矢量 PDF 导出管线与 150 套皮肤像素回归门禁，缺陷率降 74%。</li>
                            </ul>
                          </div>
                        )}
                        {mods.exp2 && (
                          <div>
                            <div className="grid grid-cols-3 items-baseline font-semibold text-[#18181B]">
                              <span className="text-left truncate">云帆互动</span>
                              <span className="text-center font-normal text-[#3F3F46] truncate">高级前端工程师</span>
                              <span className="text-right font-studio-mono font-normal text-[#71717A] text-[9px]">
                                2019–2022
                              </span>
                            </div>
                            <ul className="list-disc pl-4 mt-0.5 space-y-0.5 text-[#3F3F46]">
                              <li>负责实时协作画布与编辑器内核开发，支持千级节点平滑缩放。</li>
                              <li>落地 TypeScript 严格模式与 OpenAPI 契约，联调返工成本降 55%。</li>
                            </ul>
                          </div>
                        )}
                      </div>
                    )}

                    {mods.proj && (
                      <div className="mb-3">
                        <div className="flex items-center gap-1.5 mb-1">
                          <span className="w-1.5 h-1.5 rounded-[1.5px]" style={{ backgroundColor: heroAccent }} />
                          <span className="font-bold text-[10.5px] text-[#111114]">代表项目</span>
                        </div>
                        <div className="grid grid-cols-3 items-baseline font-semibold text-[#18181B]">
                          <span className="text-left truncate">cvkit 简历引擎</span>
                          <span className="text-center font-normal text-[#3F3F46] truncate">架构负责人</span>
                          <span className="text-right font-studio-mono font-normal text-[#71717A] text-[9px]">
                            2.1k Stars
                          </span>
                        </div>
                        <ul className="list-disc pl-4 mt-0.5 space-y-0.5 text-[#3F3F46]">
                          <li>自研三态编辑器与 27 工具 MCP v3 服务，支持免登录 /live 实时观摩。</li>
                        </ul>
                      </div>
                    )}

                    <div>
                      <div className="flex items-center gap-1.5 mb-1">
                        <span className="w-1.5 h-1.5 rounded-[1.5px]" style={{ backgroundColor: heroAccent }} />
                        <span className="font-bold text-[10.5px] text-[#111114]">技术栈与教育</span>
                      </div>
                      <div className="text-[#3F3F46]">
                        TypeScript · React 19 · Base UI · Tailwind v4 · Cloudflare Workers · MCP
                      </div>
                      <div className="grid grid-cols-3 items-baseline mt-1 text-[#18181B]">
                        <span className="font-semibold text-left truncate">华东理工大学</span>
                        <span className="text-center text-[#3F3F46] truncate">计算机 · 本科</span>
                        <span className="text-right font-studio-mono text-[#71717A] text-[9px]">2015–2019</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* 右：紧凑实时主题色与进入工作台 */}
              <div className="lg:col-span-3 rounded-[var(--radius-xl)] bg-[var(--surface-card)] border border-[var(--border-default)] p-3.5 space-y-3">
                <div className="text-xs font-semibold">{t('landing.studio.props')}</div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="p-2 rounded-[var(--radius-md)] bg-[var(--surface-subtle)]">
                    <div className="text-[10px] text-[var(--ink-muted)]">{t('landing.studio.fontSize')}</div>
                    <div className="font-studio-mono text-xs font-semibold mt-0.5">14 px</div>
                  </div>
                  <div className="p-2 rounded-[var(--radius-md)] bg-[var(--surface-subtle)]">
                    <div className="text-[10px] text-[var(--ink-muted)]">{t('landing.studio.lineHeight')}</div>
                    <div className="font-studio-mono text-xs font-semibold mt-0.5">1.55 ×</div>
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-[var(--ink-muted)] mb-1.5">{t('landing.studio.accentHint')}</div>
                  <SwatchPicker value={heroAccent} options={HERO_SWATCHES} onChange={setHeroAccent} />
                </div>
                <div className="px-2.5 py-2 rounded-[var(--radius-md)] bg-[var(--status-success-bg)] text-[var(--status-success-fg)] text-[11.5px] font-medium">
                  {t('landing.studio.fitBadge', { fillPct })}
                </div>
                <Button variant="primary" size="md" iconRight="arrow-right" className="w-full" onClick={onEnter}>
                  {t('landing.studio.enter')}
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* AI Agent 原生接入（MCP v3 + Skill + 免登录 /live 实时观摩） */}
        <section id="agent" className="max-w-[1140px] mx-auto px-4 sm:px-6 pb-16 scroll-mt-16">
          <div className="rounded-[12px] border border-[var(--border-default)] bg-[var(--surface-subtle)]/55 p-5 sm:p-7 space-y-6">
            <div className="flex items-end justify-between gap-4 flex-wrap">
              <div className="space-y-1.5 max-w-2xl">
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge tone="accent">MCP v3 · 27 Tools</Badge>
                  <Badge tone="success">{t('landing.agent.badgeLive')}</Badge>
                </div>
                <h2 className="text-lg sm:text-2xl font-bold tracking-tight text-[var(--ink-primary)]">
                  {t('landing.agent.title')}
                </h2>
                <p className="text-xs sm:text-[13px] text-[var(--ink-secondary)] leading-relaxed">
                  {t('landing.agent.desc')}
                </p>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <Button variant="primary" size="sm" icon="key" onClick={onGoAccount}>
                  {t('landing.agent.ctaKey')}
                </Button>
                <a
                  href="/skills/cvkit/SKILL.md"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--surface-card)] text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)] transition-colors"
                >
                  <Icon name="book-open" size={13} />
                  <span>{t('landing.agent.ctaSkill')}</span>
                </a>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
              {/* 左：支持客户端与极简配置切换 */}
              <div className="lg:col-span-6 rounded-[var(--radius-xl)] border border-[var(--border-default)] bg-[var(--surface-card)] p-4 flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-xs font-semibold text-[var(--ink-primary)]">{t('landing.agent.clientsTitle')}</span>
                    <Tabs
                      size="sm"
                      ariaLabel="查看客户端配置示例"
                      value={clientTab}
                      onChange={setClientTab}
                      options={[
                        { value: 'antigravity', label: 'Antigravity' },
                        { value: 'codex', label: 'Codex CLI' },
                        { value: 'claude', label: 'Claude Code' },
                      ]}
                    />
                  </div>
                  {(() => {
                    const snippet = buildClientSnippets(
                      resolveBrandOrigin(typeof location !== 'undefined' ? location.origin : ''),
                    )[clientTab]
                    return (
                      <>
                        <p className="text-[11px] text-[var(--ink-muted)]">{snippet.hint}</p>
                        <pre className="rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-canvas)] p-3 overflow-x-auto font-studio-mono text-[11px] leading-relaxed text-[var(--ink-primary)]">
                          {snippet.code}
                        </pre>
                      </>
                    )
                  })()}
                </div>

                <div className="flex items-center gap-1.5 flex-wrap pt-2 border-t border-[var(--border-default)]">
                  {AGENT_CLIENTS.map(name => (
                    <span
                      key={name}
                      className="text-[11px] font-medium px-2 py-0.5 rounded-[var(--radius-md)] bg-[var(--surface-subtle)] text-[var(--ink-secondary)]"
                    >
                      {name}
                    </span>
                  ))}
                </div>
              </div>

              {/* 右：可点击演练的 /live 实时观摩体验窗 */}
              <div className="lg:col-span-6 rounded-[var(--radius-xl)] border border-[var(--border-default)] bg-[var(--surface-card)] overflow-hidden flex flex-col">
                <div className="h-9 px-3 border-b border-[var(--border-default)] bg-[var(--surface-subtle)] flex items-center justify-between gap-2 text-[11px]">
                  <div className="flex items-center gap-1.5">
                    <Badge tone="accent">LIVE</Badge>
                    <span className="w-1.5 h-1.5 rounded-full bg-[var(--status-success-fg)] animate-pulse" />
                    <span className="font-medium text-[var(--ink-primary)]">{t('landing.agent.liveStatus')}</span>
                  </div>
                  <span className="font-studio-mono text-[10.5px] text-[var(--ink-muted)]">A4 · 1/1 页</span>
                </div>

                <div className="p-3.5 grid grid-cols-1 sm:grid-cols-12 gap-3 flex-1">
                  {/* 迷你 A4 蓝光脉冲联动区 */}
                  <div className="sm:col-span-6 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-white text-[#18181B] p-3 text-[9.5px] leading-[1.5] space-y-2">
                    <div
                      className={`p-1.5 rounded transition-colors ${
                        activeStepObj.targetBlock === 'header'
                          ? 'bg-[#0072E5]/12 ring-1 ring-[#0072E5]'
                          : 'bg-[#0F4C81]/8'
                      }`}
                    >
                      <div className="font-bold text-[11px] text-[#0F4C81]">陈墨白 · 资深前端工程师</div>
                      <div className="text-[8.5px] text-[#52525B]">字节跳动 · 飞书协同办公架构</div>
                    </div>

                    <div
                      className={`p-1.5 rounded transition-colors ${
                        activeStepObj.targetBlock === 'exp1' ? 'bg-[#0072E5]/12 ring-1 ring-[#0072E5]' : ''
                      }`}
                    >
                      <div className="flex justify-between font-semibold">
                        <span>腾讯 · WXG</span>
                        <span className="font-studio-mono text-[8.5px] text-[#71717A]">2022–至今</span>
                      </div>
                      <div className="text-[#3F3F46]">CRDT 协同延迟 320ms → 68ms，LCP 缩短 62%。</div>
                    </div>

                    <div
                      className={`p-1.5 rounded transition-colors ${
                        activeStepObj.targetBlock === 'proj' ? 'bg-[#0072E5]/12 ring-1 ring-[#0072E5]' : ''
                      }`}
                    >
                      <div className="grid grid-cols-3 font-semibold">
                        <span>DocGrid</span>
                        <span className="text-center font-normal text-[#52525B]">架构负责人</span>
                        <span className="text-right font-studio-mono text-[8.5px] text-[#71717A]">2023–至今</span>
                      </div>
                      <div className="text-[#3F3F46]">10 万行多维表格公式重算 1.9s → 140ms。</div>
                    </div>

                    <div
                      className={`p-1.5 rounded transition-colors ${
                        activeStepObj.targetBlock === 'skills' ? 'bg-[#0072E5]/12 ring-1 ring-[#0072E5]' : ''
                      }`}
                    >
                      <div className="font-semibold text-[#0F4C81]">专业技能 · 1/1 页达标 ✓</div>
                      <div className="text-[#3F3F46]">React 18 · TypeScript · Rust/WASM · Rspack</div>
                    </div>
                  </div>

                  {/* 可点击的 Agent 操作轨迹列表 */}
                  <div className="sm:col-span-6 space-y-1.5">
                    <div className="text-[10.5px] font-semibold text-[var(--ink-muted)]">
                      {t('landing.agent.stepsHint')}
                    </div>
                    {AGENT_STEPS.map(step => {
                      const active = step.id === activeAgentStep
                      return (
                        <button
                          key={step.id}
                          type="button"
                          onClick={() => setActiveAgentStep(step.id)}
                          className={`w-full text-left p-2 rounded-[var(--radius-md)] border cursor-pointer transition-colors space-y-1 ${
                            active
                              ? 'border-[var(--accent-fg)] bg-[var(--accent-soft)]/50'
                              : 'border-[var(--border-default)] bg-[var(--surface-subtle)]/60 hover:border-[var(--border-strong)]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <Badge tone={step.tone}>{step.tag}</Badge>
                            <span className="font-studio-mono text-[10px] text-[var(--accent-fg)]">
                              {step.lineLabel}
                            </span>
                          </div>
                          <div className="text-[11px] text-[var(--ink-primary)] leading-snug">{step.summary}</div>
                        </button>
                      )
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 四大核心能力：柔和填充色块 + 语义色图标（零投影） */}
        <section className="max-w-[1140px] mx-auto px-4 sm:px-6 pb-14">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {CAPABILITIES.map(cap => (
              <div key={cap.titleKey} className="p-4 rounded-[var(--radius-xl)] bg-[var(--surface-subtle)]">
                <div className={`w-8 h-8 rounded-[var(--radius-lg)] flex items-center justify-center mb-3 ${cap.tone}`}>
                  <Icon name={cap.icon} size={16} />
                </div>
                <h2 className="text-[13.5px] font-semibold text-[var(--ink-primary)]">{t(cap.titleKey)}</h2>
                <p className="mt-1.5 text-xs text-[var(--ink-secondary)] leading-relaxed">{t(cap.descKey)}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 8 套精选皮肤：Figma Community 4 列柔和色块舞台（零投影） */}
        <section className="max-w-[1140px] mx-auto px-4 sm:px-6 pb-16">
          <div className="flex items-end justify-between gap-4 mb-5">
            <div>
              <h2 className="text-lg sm:text-xl font-bold tracking-tight text-[var(--ink-primary)]">
                {t('landing.featured.title')}
              </h2>
              <p className="text-xs text-[var(--ink-secondary)] mt-1">
                {t('landing.featured.subtitle')}
              </p>
            </div>
            <Button variant="secondary" size="sm" iconRight="arrow-right" onClick={onEnter}>
              {t('landing.featured.all', { total: TOTAL_TEMPLATES })}
            </Button>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-x-5 gap-y-7">
            {FEATURED_IDS.map((id, idx) => {
              const tpl = CATALOG_MAP[id]
              const tags = cleanCardTags(tpl.tags ?? [], 2)
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onPickTemplate(id)}
                  className="group text-left cursor-pointer"
                >
                  <div
                    className="rounded-[10px] p-3.5 pb-2.5 border-[1.5px] border-transparent group-hover:border-[var(--brand-ring)] transition-colors"
                    style={{ backgroundColor: STAGE_VARS[idx % STAGE_VARS.length] }}
                  >
                    <div className="aspect-[210/297] w-full overflow-hidden bg-white border border-[var(--border-default)]">
                      <img
                        src={coverHref(id, tpl.slug)}
                        alt={tpl.name}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover object-top"
                      />
                    </div>
                  </div>
                  <div className="mt-2.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-[13px] font-semibold text-[var(--ink-primary)] truncate">{tpl.name}</div>
                      <div className="text-[11px] text-[var(--ink-muted)] truncate mt-0.5">
                        {tags.join(' · ') || '通用版式'}
                      </div>
                    </div>
                    <span className="shrink-0 text-[11.5px] font-medium px-2 py-1 rounded-[var(--radius-md)] bg-[var(--surface-subtle)] text-[var(--ink-secondary)] group-hover:bg-[var(--accent-soft)] group-hover:text-[var(--accent-fg)] transition-colors">
                      {t('landing.featured.use')}
                    </span>
                  </div>
                </button>
              )
            })}
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--border-default)] bg-[var(--surface-card)] py-6 px-4 text-xs text-[var(--ink-muted)]">
        <div className="max-w-[1140px] mx-auto space-y-3">
          <nav aria-label="按职业找简历" className="flex flex-wrap justify-center gap-x-4 gap-y-1.5">
            <a href="/jianli" className="hover:text-[var(--ink-primary)] hover:underline">
              {t('landing.footer.byRole')}
            </a>
            {SEO_LINKS.map(([slug, label]) => (
              <a key={slug} href={`/jianli/${slug}`} className="hover:text-[var(--ink-primary)] hover:underline">
                {label}
              </a>
            ))}
            <a href="/jianli/hushi/zenmexie" className="hover:text-[var(--ink-primary)] hover:underline">
              护士简历怎么写
            </a>
            <a href="/jianli/qianduan/fanwen" className="hover:text-[var(--ink-primary)] hover:underline">
              前端简历范文
            </a>
            <a href="/skills/cvkit/SKILL.md" className="hover:text-[var(--ink-primary)] hover:underline">
              Agent Skill (MCP v3)
            </a>
          </nav>
          <div className="text-center font-studio-mono text-[11px]">
            {BRAND.name} · {brandHostOf(typeof location !== 'undefined' ? location.origin : '')}
          </div>
        </div>
      </footer>
    </div>
  )
}
