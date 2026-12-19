// 落地页：无登录即可直接开始制作；同时提供可选 Zalize 统一账号登录入口
import catalog from '../templates/catalog.json'

export default function Landing({ onEnter, onLogin }: { onEnter: () => void; onLogin: () => void }) {
  const ids = Object.keys(catalog).slice(0, 12)
  return (
    <div className="min-h-screen cv-hero">
      <nav className="flex items-center justify-between px-6 sm:px-8 py-3.5 cv-glass border-b border-[var(--cv-line)] sticky top-0 z-30">
        <span className="font-bold text-lg">cvkit</span>
        <div className="flex items-center gap-2">
          <a href="/gallery" className="cv-btn cv-btn-ghost">简历广场</a>
          <button className="cv-btn cv-btn-ghost" onClick={onLogin}>登录 Zalize 账号</button>
          <button className="cv-btn cv-btn-primary" onClick={onEnter}>免登录直接制作</button>
        </div>
      </nav>
      <main>
        <section className="text-center pt-20 pb-14 px-6">
          <div className="inline-block cv-chip mb-5" style={{ background: 'var(--cv-brand-soft)', color: 'var(--cv-brand-text)', fontWeight: 600 }}>
            免登录即用 · AI 优先 · MCP 直连 Agent
          </div>
          <h1 className="text-4xl sm:text-5xl font-extrabold mb-5 tracking-tight">
            一份大简历库，<br /><span className="cv-grad">生成所有岗位</span>的简历
          </h1>
          <p className="cv-sub max-w-2xl mx-auto mb-9 text-[15px] leading-7">
            无需注册登录，打开即可套用 114 套中文模板并导出 PDF。把全部经历/项目/奖项维护成「大简历母库」，同一项目维护多个岗位版本——登录 Zalize 账号还可一键云同步、按 JD 智能拼装与 MCP 直连。
          </p>
          <div className="flex gap-3 justify-center flex-wrap">
            <button className="cv-btn cv-btn-primary cv-elev" style={{ padding: '13px 34px', fontSize: 15, borderRadius: 12 }} onClick={onEnter}>
              免登录免费开始
            </button>
            <a href="/gallery" className="cv-btn cv-btn-ghost" style={{ padding: '13px 24px', fontSize: 15, borderRadius: 12 }}>
              看看别人做的
            </a>
          </div>
        </section>
        <section className="px-8 pb-10">
          <h2 className="text-center font-semibold mb-6">114 套中文简历模板（点开即编辑）</h2>
          <div className="grid grid-cols-3 md:grid-cols-6 gap-3 max-w-5xl mx-auto">
            {ids.map(id => (
              <a key={id} href={`/?tpl=${id}`} title={(catalog as any)[id].name}>
                <img
                  src={`/api/thumb/${id}`}
                  loading="lazy"
                  alt={(catalog as any)[id].name}
                  className="cv-card cv-card-hover rounded-lg aspect-[3/4] object-cover w-full"
                />
              </a>
            ))}
          </div>
          <p className="text-center text-xs cv-sub mt-4">
            还有 {Object.keys(catalog).length - 12} 套 · <button className="underline text-[var(--cv-brand)] cursor-pointer" onClick={onEnter}>浏览全部模板 →</button>
          </p>
        </section>
        <section className="grid md:grid-cols-3 gap-6 max-w-4xl mx-auto px-8 py-12 text-sm">
          <div className="cv-card cv-card-hover cv-elev p-5">
            <b style={{ color: 'var(--cv-brand)' }}>打开即写 · 本地优先</b>
            <p className="cv-sub mt-1">无需登录也能完整使用 114 套模板、双模式编辑、本地母库与导出；登录 Zalize 账号一键同步上云。</p>
          </div>
          <div className="cv-card cv-card-hover cv-elev p-5">
            <b style={{ color: 'var(--cv-brand)' }}>多版本母库 + MCP 闭环</b>
            <p className="cv-sub mt-1">同一项目按岗位写多版，支持页数控制与 PNG 视觉自查，Cursor / Antigravity / Codex 原生直连。</p>
          </div>
          <div className="cv-card cv-card-hover cv-elev p-5">
            <b style={{ color: 'var(--cv-brand)' }}>PDF / PNG / Markdown 导出</b>
            <p className="cv-sub mt-1">浏览器高保真打印 + 云端无头 Chromium 渲染双链路，中文排版与字体全真还原。</p>
          </div>
        </section>
      </main>
      <footer className="text-xs cv-sub py-6 border-t" style={{ borderColor: 'var(--cv-line)' }}>
        <nav aria-label="按职业找简历" className="flex flex-wrap justify-center gap-x-4 gap-y-1 mb-3">
          <a href="/jianli" className="hover:underline">按职业找简历</a>
          {[['qianduan', '前端工程师简历模板'], ['java-houduan', 'Java简历模板'], ['shuju-fenxi', '数据分析师简历模板'], ['xinmeiti-yunying', '新媒体运营简历模板'], ['hushi', '护士简历模板']].map(([s, n]) => (
            <a key={s} href={`/jianli/${s}`} className="hover:underline">{n}</a>
          ))}
          <a href="/jianli/hushi/zenmexie" className="hover:underline">护士简历怎么写</a>
          <a href="/jianli/qianduan/fanwen" className="hover:underline">前端简历范文</a>
        </nav>
        <div className="text-center">cvkit · codecv.zalize.com</div>
      </footer>
    </div>
  )
}
