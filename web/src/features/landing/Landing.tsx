// 落地页：Warm Paper Atelier 人文杂志排版 · 12 套静态 WebP 封面直出 · 免登录即写
import { useTheme } from '../../core/theme'
import { Badge, Button, Card, Icon, IconButton } from '../../design-system'
import { CATALOG_MAP, coverHref } from '../resume/composer'
import { cleanCardTags } from '../templates/taxonomy'

const FEATURED_IDS = Object.keys(CATALOG_MAP).slice(0, 12)
const TOTAL_TEMPLATES = Object.keys(CATALOG_MAP).length

const PILLARS = [
  {
    index: '01',
    title: '打开即写，本地隐私优先',
    desc: '免注册免登录即可套用全部 114 套中文排版皮肤，源码与所见即所得双模式编辑，草稿自动保存在本地浏览器。',
  },
  {
    index: '02',
    title: '一份母库，多版本精准投递',
    desc: '把全部经历、项目与成果沉淀为「大简历母库」，同一项目按前端、全栈或算法方向维护多版写法，按需拼装。',
  },
  {
    index: '03',
    title: '印刷级排版，双链路免费导出',
    desc: '支持浏览器矢量打印与云端无头 Chromium 高清 PDF / PNG / Markdown 导出，智能控页，中文字体真实还原。',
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

  return (
    <div className="min-h-screen atelier-hero flex flex-col">
      {/* 52px 静谧单行导航 */}
      <header className="sticky top-0 z-[var(--z-header)] h-[52px] border-b border-[var(--border-default)] bg-[var(--surface-card)]/90 backdrop-blur-md">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="font-atelier-serif font-bold text-lg tracking-tight text-[var(--ink-primary)]">
              cvkit
            </span>
            <Badge tone="neutral" className="hidden sm:inline-flex">
              Warm Paper Atelier
            </Badge>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2">
            <a
              href="/gallery"
              className="hidden sm:inline-flex items-center gap-1 px-3 h-8 rounded-[var(--radius-md)] text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)] transition-colors"
            >
              <span>简历广场</span>
              <Icon name="external-link" size={12} />
            </a>
            <IconButton
              icon={dark ? 'sun' : 'moon'}
              label={dark ? '切换至浅色暖纸模式' : '切换至深色曜石模式'}
              size="sm"
              onClick={toggleDark}
            />
            <Button variant="ghost" size="sm" onClick={onLogin}>
              登录
            </Button>
            <Button variant="primary" size="sm" iconRight="arrow-right" onClick={onEnter}>
              开始制作
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero — 自托管 Noto Serif SC (400/700) 人文展示排版 */}
        <section className="max-w-4xl mx-auto text-center pt-14 sm:pt-20 pb-12 sm:pb-16 px-5">
          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border-default)] bg-[var(--surface-card)] px-3.5 py-1 text-xs font-medium text-[var(--ink-secondary)] shadow-[var(--shadow-sm)] mb-6">
            <Icon name="sparkles" size={13} className="text-[var(--accent-fg)]" />
            <span>免登录即写 · {TOTAL_TEMPLATES} 套中文皮肤 · 免费导出 PDF</span>
          </div>

          <h1 className="font-atelier-serif font-bold text-[2rem] sm:text-[3rem] leading-[1.2] tracking-tight text-[var(--ink-primary)] mb-5">
            一份经历母库，
            <br />
            雕琢每一份目标简历
          </h1>

          <p className="text-[15px] sm:text-base text-[var(--ink-secondary)] max-w-2xl mx-auto leading-[1.75] mb-8">
            打开浏览器直接开写，无需注册登录。把过往实习、项目与获奖沉淀进「大简历母库」，同一段经历维护多套岗位写法；按需套用专业中文皮肤、一键控页并高清导出。
          </p>

          <div className="flex items-center justify-center gap-3 flex-wrap">
            <Button variant="primary" size="lg" iconRight="arrow-right" onClick={onEnter}>
              免登录免费开始
            </Button>
            <a
              href="/gallery"
              className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-[var(--radius-lg)] border border-[var(--border-strong)] bg-[var(--surface-card)] text-sm font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)] transition-colors"
            >
              <span>浏览精选范例</span>
              <Icon name="external-link" size={15} className="text-[var(--ink-secondary)]" />
            </a>
          </div>

          <div className="mt-7 flex items-center justify-center gap-x-5 gap-y-2 flex-wrap text-xs text-[var(--ink-muted)]">
            <span className="inline-flex items-center gap-1.5">
              <Icon name="shield" size={13} />
              本地草稿私有留存
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Icon name="cloud" size={13} />
              登录 Zalize 账号一键同步云端
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Icon name="wand" size={13} />
              支持 AI 按 JD 定制与 MCP 直连
            </span>
          </div>
        </section>

        {/* 12 套静态 WebP 精选模板展墙（零 /api/thumb 延迟与裂图） */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-16">
          <div className="flex items-end justify-between gap-4 mb-5">
            <div>
              <h2 className="font-atelier-serif font-bold text-xl sm:text-2xl text-[var(--ink-primary)]">
                精选中文排版皮肤
              </h2>
              <p className="text-xs sm:text-sm text-[var(--ink-secondary)] mt-1">
                点击任意版式即刻进入沉浸式双栏工作台，所见即所得
              </p>
            </div>
            <Button variant="ghost" size="sm" iconRight="arrow-right" onClick={onEnter}>
              全部 {TOTAL_TEMPLATES} 套
            </Button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3.5">
            {FEATURED_IDS.map(id => {
              const t = CATALOG_MAP[id]
              const tags = cleanCardTags(t.tags ?? [], 2)
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onPickTemplate(id)}
                  className="group text-left rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] overflow-hidden shadow-[var(--shadow-sm)] hover:-translate-y-1 hover:shadow-[var(--shadow-md)] hover:border-[var(--border-strong)] transition-all duration-200 cursor-pointer"
                >
                  <div className="aspect-[3/4] w-full overflow-hidden bg-[var(--surface-subtle)]">
                    <img
                      src={coverHref(id, t.slug)}
                      alt={t.name}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover object-top group-hover:scale-[1.02] transition-transform duration-300"
                    />
                  </div>
                  <div className="px-2.5 py-2 border-t border-[var(--border-default)]">
                    <div className="text-xs font-medium text-[var(--ink-primary)] truncate">{t.name}</div>
                    <div className="text-[11px] text-[var(--ink-muted)] truncate mt-0.5">
                      {tags.join(' · ') || '通用版式'}
                    </div>
                  </div>
                </button>
              )
            })}
          </div>
        </section>

        {/* 三大核心工艺原则 */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-20">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
            {PILLARS.map(p => (
              <Card key={p.index} padding="lg" className="space-y-3">
                <div className="font-atelier-serif text-sm font-bold text-[var(--accent-fg)] tracking-wider">
                  {p.index}
                </div>
                <h3 className="text-[15px] font-semibold text-[var(--ink-primary)] leading-snug">
                  {p.title}
                </h3>
                <p className="text-[13px] text-[var(--ink-secondary)] leading-relaxed">{p.desc}</p>
              </Card>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--border-default)] bg-[var(--surface-card)]/60 py-7 px-4 text-xs text-[var(--ink-muted)]">
        <div className="max-w-6xl mx-auto space-y-3">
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
          <div className="text-center text-[var(--ink-muted)]">cvkit · codecv.zalize.com</div>
        </div>
      </footer>
    </div>
  )
}
