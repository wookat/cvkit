// 落地页：Figma Creative Studio 扁平零阴影设计 · 可交互点阵画布展示窗 · 8 套色块舞台精选皮肤
import { useState } from 'react'
import { useTheme } from '../../core/theme'
import { Badge, BrandMark, Button, Icon, IconButton, SwatchPicker, Switch } from '../../design-system'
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
  { hex: '#7B2CBF', label: '组件紫' },
  { hex: '#0D7A40', label: '祖母绿' },
  { hex: '#D93818', label: '珊瑚橙' },
  { hex: '#18181B', label: '纯墨黑' },
] as const

const CAPABILITIES = [
  {
    icon: 'sidebar' as const,
    tone: 'bg-[var(--accent-soft)] text-[var(--accent-fg)]',
    title: '高密度精准工作台',
    desc: '字号、行距、主题色与大纲同屏微调，可拖拽分栏，高频操作零弹窗跳转。',
  },
  {
    icon: 'diamond' as const,
    tone: 'bg-[var(--comp-soft)] text-[var(--comp-fg)]',
    title: '组件化大简历母库',
    desc: '把过往经历与多版本写法沉淀为可复用组件，按不同岗位 JD 一键拼装。',
  },
  {
    icon: 'file-text' as const,
    tone: 'bg-[var(--status-success-bg)] text-[var(--status-success-fg)]',
    title: '智能控页矢量 PDF',
    desc: '真实 A4 坐标系实时测高与一键适配页数，免费导出可检索高清 PDF / PNG。',
  },
  {
    icon: 'command' as const,
    tone: 'bg-[var(--status-danger-bg)] text-[var(--status-danger-fg)]',
    title: '原生 AI 与 MCP 协同',
    desc: '免登录即写并留存本地，登录 Zalize 账号一键同步云端并直连 AI MCP 代理。',
  },
] as const

const SEO_LINKS = [
  ['qianduan', '前端工程师简历'],
  ['java-houduan', 'Java 后端简历'],
  ['shuju-fenxi', '数据分析师简历'],
  ['xinmeiti-yunying', '新媒体运营简历'],
  ['hushi', '护士简历模板'],
] as const

export default function Landing({
  onEnter,
  onPickTemplate,
  onLogin,
}: {
  onEnter: () => void
  onPickTemplate: (templateId: string) => void
  onLogin: () => void
}) {
  const { dark, toggleDark } = useTheme()
  const [heroAccent, setHeroAccent] = useState('#0072E5')
  const [mods, setMods] = useState({ exp1: true, exp2: true, proj: true })

  const matchScore = 74 + (mods.exp1 ? 8 : 0) + (mods.exp2 ? 6 : 0) + (mods.proj ? 6 : 0)
  const fillPct = 52 + (mods.exp1 ? 16 : 0) + (mods.exp2 ? 12 : 0) + (mods.proj ? 11 : 0)

  return (
    <div className="min-h-screen flex flex-col bg-[var(--surface-card)] text-[var(--ink-primary)]">
      {/* 48px 独立营销顶栏（零阴影、零工作台控件泄漏） */}
      <header className="sticky top-0 z-[var(--z-header)] h-12 border-b border-[var(--border-default)] bg-[var(--surface-card)]">
        <div className="max-w-[1180px] mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <BrandMark size={18} />
            <span className="font-semibold text-[14.5px] tracking-tight text-[var(--ink-primary)]">cvkit</span>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2">
            <a
              href="/gallery"
              className="hidden sm:inline-flex items-center gap-1 px-2.5 h-7 rounded-[var(--radius-md)] text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)] transition-colors"
            >
              <span>简历广场</span>
              <Icon name="external-link" size={12} />
            </a>
            <IconButton
              icon={dark ? 'sun' : 'moon'}
              label={dark ? '切换至浅色画布' : '切换至深色画布'}
              size="sm"
              onClick={toggleDark}
            />
            <Button variant="ghost" size="sm" onClick={onLogin}>
              登录
            </Button>
            <Button variant="primary" size="sm" iconRight="arrow-right" onClick={onEnter}>
              打开工作台
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero — 清晰两行结构 + 独立无碰撞 Figma 蓝框选中态 */}
        <section className="max-w-[820px] mx-auto text-center pt-12 sm:pt-16 pb-10 px-5">
          <div className="mb-6 flex justify-center">
            <Badge tone="component" size="md">
              <Icon name="diamond" size={11.5} />
              <span>Markdown 驱动 · {TOTAL_TEMPLATES} 套中文排版皮肤 · 原生支持 AI MCP</span>
            </Badge>
          </div>

          <h1 className="text-[32px] sm:text-[48px] font-bold tracking-[-0.035em] leading-[1.2] text-[var(--ink-primary)]">
            <span className="block">像在 Figma 里一样，打磨</span>
            <span className="block mt-5">
              <span className="relative inline-flex items-center border-[1.5px] border-[var(--brand-ring)] px-3.5 pt-1 pb-1.5 leading-[1.1] text-[var(--accent-fg)]">
                <span aria-hidden="true" className="absolute -top-[3.5px] -left-[3.5px] w-1.5 h-1.5 bg-white border-[1.5px] border-[var(--brand-ring)]" />
                <span aria-hidden="true" className="absolute -top-[3.5px] -right-[3.5px] w-1.5 h-1.5 bg-white border-[1.5px] border-[var(--brand-ring)]" />
                <span aria-hidden="true" className="absolute -bottom-[3.5px] -left-[3.5px] w-1.5 h-1.5 bg-white border-[1.5px] border-[var(--brand-ring)]" />
                <span aria-hidden="true" className="absolute -bottom-[3.5px] -right-[3.5px] w-1.5 h-1.5 bg-white border-[1.5px] border-[var(--brand-ring)]" />
                <span className="absolute -top-[21px] -left-[1.5px] font-studio-mono text-[10.5px] font-medium px-2 py-[2px] rounded-t-[4px] bg-[var(--action-primary-bg)] text-white leading-tight whitespace-nowrap">
                  Frame · A4 像素级排版
                </span>
                每一份精准简历
              </span>
            </span>
          </h1>

          <p className="mt-6 text-[14.5px] sm:text-[15.5px] text-[var(--ink-secondary)] max-w-[590px] mx-auto leading-[1.7]">
            高信息密度而不杂乱。一份简历母库按岗位自由拼装，右侧实时微调字号、行距与主题色，一键控页并免费导出高清矢量 PDF。免登录直接开写。
          </p>

          <div className="mt-7 flex items-center justify-center gap-2.5 flex-wrap">
            <Button variant="primary" size="lg" iconRight="arrow-right" onClick={onEnter}>
              免登录免费开始
            </Button>
            <Button variant="secondary" size="lg" onClick={onEnter}>
              浏览 {TOTAL_TEMPLATES} 套模板
            </Button>
          </div>
        </section>

        {/* 交互式 Figma 点阵画布展示窗（真交互：左侧开关裁剪、右侧实时改色、中间 210:297 A4 预演） */}
        <section className="max-w-[1140px] mx-auto px-4 sm:px-6 pb-14">
          <div className="rounded-[12px] border border-[var(--border-default)] canvas-stage p-4 sm:p-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              {/* 左：紧凑母库组件开关 */}
              <div className="lg:col-span-3 rounded-[var(--radius-xl)] bg-[var(--surface-card)] border border-[var(--border-default)] p-3.5 space-y-2.5">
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
              </div>

              {/* 中：真实 210:297 A4 零阴影画板 */}
              <div className="lg:col-span-6 flex flex-col items-center">
                <div className="w-full max-w-[356px]">
                  <div className="flex items-center justify-between mb-1.5 text-[11px]">
                    <span className="font-medium text-[var(--accent-fg)]">Frame 1 · 资深架构师（一页版）</span>
                    <span className="font-studio-mono text-[var(--ink-muted)]">210 × 297 mm</span>
                  </div>
                  <div className="aspect-[210/297] w-full bg-white text-[#18181B] border-[1.5px] border-[var(--brand-ring)] p-5 sm:p-6 overflow-hidden text-[10px] leading-[1.55]">
                    <div className="pb-2.5 mb-3 border-b border-[#E5E6EB]">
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
                            <div className="flex justify-between font-semibold text-[#18181B]">
                              <span>星辰数据科技 · 资深前端架构师</span>
                              <span className="font-studio-mono font-normal text-[#71717A] text-[9px]">2022–至今</span>
                            </div>
                            <ul className="list-disc pl-4 mt-0.5 space-y-0.5 text-[#3F3F46]">
                              <li>基于 Base UI + Tailwind v4 构建高密度设计系统，画布稳定 60fps。</li>
                              <li>优化构建拆包与边缘缓存，首屏 LCP 缩短 62%，主包压降至 78 kB。</li>
                              <li>设计矢量 PDF 导出管线与 114 套模板像素回归门禁，缺陷率降 74%。</li>
                            </ul>
                          </div>
                        )}
                        {mods.exp2 && (
                          <div>
                            <div className="flex justify-between font-semibold text-[#18181B]">
                              <span>云帆互动 · 高级前端工程师</span>
                              <span className="font-studio-mono font-normal text-[#71717A] text-[9px]">2019–2022</span>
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
                        <div className="flex justify-between font-semibold text-[#18181B]">
                          <span>cvkit · Markdown 精准简历引擎</span>
                          <span className="font-studio-mono font-normal text-[#71717A] text-[9px]">2.1k Stars</span>
                        </div>
                        <ul className="list-disc pl-4 mt-0.5 space-y-0.5 text-[#3F3F46]">
                          <li>自研 A4 坐标系智能一页收敛与 114 套皮肤热切，原生支持 MCP 协议。</li>
                        </ul>
                      </div>
                    )}

                    <div>
                      <div className="flex items-center gap-1.5 mb-1">
                        <span className="w-1.5 h-1.5 rounded-[1.5px]" style={{ backgroundColor: heroAccent }} />
                        <span className="font-bold text-[10.5px] text-[#111114]">技术栈与教育</span>
                      </div>
                      <div className="text-[#3F3F46]">
                        TypeScript · React 19 · Base UI · Tailwind v4 · Cloudflare Workers · Drizzle
                      </div>
                      <div className="flex justify-between mt-1 text-[#18181B]">
                        <span className="font-semibold">华东理工大学 · 计算机科学与技术 本科</span>
                        <span className="font-studio-mono text-[#71717A] text-[9px]">2015–2019</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* 右：紧凑实时主题色与进入工作台 */}
              <div className="lg:col-span-3 rounded-[var(--radius-xl)] bg-[var(--surface-card)] border border-[var(--border-default)] p-3.5 space-y-3">
                <div className="text-xs font-semibold">实时排版属性</div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="p-2 rounded-[var(--radius-md)] bg-[var(--surface-subtle)]">
                    <div className="text-[10px] text-[var(--ink-muted)]">正文字号</div>
                    <div className="font-studio-mono text-xs font-semibold mt-0.5">14 px</div>
                  </div>
                  <div className="p-2 rounded-[var(--radius-md)] bg-[var(--surface-subtle)]">
                    <div className="text-[10px] text-[var(--ink-muted)]">行距倍数</div>
                    <div className="font-studio-mono text-xs font-semibold mt-0.5">1.55 ×</div>
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-[var(--ink-muted)] mb-1.5">点选切换主题色（实时生效）</div>
                  <SwatchPicker value={heroAccent} options={HERO_SWATCHES} onChange={setHeroAccent} />
                </div>
                <div className="px-2.5 py-2 rounded-[var(--radius-md)] bg-[var(--status-success-bg)] text-[var(--status-success-fg)] text-[11.5px] font-medium">
                  ✓ {fillPct}% 满页均衡 · 矢量文字可读
                </div>
                <Button variant="primary" size="md" iconRight="arrow-right" className="w-full" onClick={onEnter}>
                  进入完整工作台
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* 四大核心能力：柔和填充色块 + 语义色图标（零投影） */}
        <section className="max-w-[1140px] mx-auto px-4 sm:px-6 pb-14">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {CAPABILITIES.map(cap => (
              <div key={cap.title} className="p-4 rounded-[var(--radius-xl)] bg-[var(--surface-subtle)]">
                <div className={`w-8 h-8 rounded-[var(--radius-lg)] flex items-center justify-center mb-3 ${cap.tone}`}>
                  <Icon name={cap.icon} size={16} />
                </div>
                <h2 className="text-[13.5px] font-semibold text-[var(--ink-primary)]">{cap.title}</h2>
                <p className="mt-1.5 text-xs text-[var(--ink-secondary)] leading-relaxed">{cap.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 8 套精选皮肤：Figma Community 4 列柔和色块舞台（零投影） */}
        <section className="max-w-[1140px] mx-auto px-4 sm:px-6 pb-16">
          <div className="flex items-end justify-between gap-4 mb-5">
            <div>
              <h2 className="text-lg sm:text-xl font-bold tracking-tight text-[var(--ink-primary)]">
                精选排版模板
              </h2>
              <p className="text-xs text-[var(--ink-secondary)] mt-1">
                柔和色块舞台直览，点击任意版式即刻进入 Figma 风格多栏工作台
              </p>
            </div>
            <Button variant="secondary" size="sm" iconRight="arrow-right" onClick={onEnter}>
              全部 {TOTAL_TEMPLATES} 套
            </Button>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-x-5 gap-y-7">
            {FEATURED_IDS.map((id, idx) => {
              const t = CATALOG_MAP[id]
              const tags = cleanCardTags(t.tags ?? [], 2)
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
                        src={coverHref(id, t.slug)}
                        alt={t.name}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover object-top"
                      />
                    </div>
                  </div>
                  <div className="mt-2.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-[13px] font-semibold text-[var(--ink-primary)] truncate">{t.name}</div>
                      <div className="text-[11px] text-[var(--ink-muted)] truncate mt-0.5">
                        {tags.join(' · ') || '通用版式'}
                      </div>
                    </div>
                    <span className="shrink-0 text-[11.5px] font-medium px-2 py-1 rounded-[var(--radius-md)] bg-[var(--surface-subtle)] text-[var(--ink-secondary)] group-hover:bg-[var(--accent-soft)] group-hover:text-[var(--accent-fg)] transition-colors">
                      套用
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
              按职业找简历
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
          </nav>
          <div className="text-center font-studio-mono text-[11px]">cvkit · codecv.zalize.com</div>
        </div>
      </footer>
    </div>
  )
}
