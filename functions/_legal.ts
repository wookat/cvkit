// 中英双语法律与隐私合规 SSR 页面（/privacy, /terms, /en/privacy, /en/terms）
// 支持 GDPR / PIPL 透明声明、Local-First 本地优先、敏感字段自动脱敏与零隐形续费陷阱条款
import { BRAND, brandHostOf, brandOgImageUrl } from '../shared/brand'
import { DESIGN_TOKENS } from '../shared/designTokens'
import { CSP_HEADER, esc, ldScript, SSR_BRAND_MARK_HTML, SSR_NAV_CSS } from './_seo/render'

export type LegalKind = 'privacy' | 'terms'
export type LegalLang = 'zh' | 'en'

const EFFECTIVE_DATE = '2026-12-28'
const CONTACT_PRIVACY = 'privacy@notecv.com'
const CONTACT_SUPPORT = 'support@notecv.com'

const C = DESIGN_TOKENS.colors
const R = DESIGN_TOKENS.radii

const LEGAL_CSS = `*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}body{margin:0;background:${C.surfaceCard};color:${C.inkPrimary};font:14px/1.75 ${DESIGN_TOKENS.fonts.sans}}
a{color:${C.primary}}
.wrap{max-width:860px;margin:0 auto;padding:0 20px}
${SSR_NAV_CSS}
.crumbs{font-size:12px;color:${C.inkMuted};margin:18px 0 8px}.crumbs ol{list-style:none;padding:0;margin:0;display:flex;flex-wrap:wrap;gap:6px}.crumbs li+li:before{content:"›";margin-right:6px;color:${C.borderStrong}}.crumbs a{color:${C.inkMuted};text-decoration:none}.crumbs a:hover{color:${C.inkPrimary}}
.hero{padding:12px 0 18px;border-bottom:1px solid ${C.borderDefault};margin-bottom:22px}
.hero h1{font-size:26px;line-height:1.3;margin:0 0 8px;letter-spacing:0}
.hero .lead{font-size:14.5px;color:${C.inkSecondary};margin:0 0 10px}
.hero .meta{font-size:12px;color:${C.inkMuted};display:flex;gap:14px;flex-wrap:wrap}
.pill{display:inline-flex;align-items:center;padding:2px 10px;border-radius:${R.full};background:${C.accentSoft};color:${C.accentFg};font-size:11.5px;font-weight:600}
.card{background:${C.surfaceCard};border:1px solid ${C.borderDefault};border-radius:${R.xl};padding:20px 24px;margin:0 0 16px}
.card h2{font-size:17px;line-height:1.35;margin:0 0 10px;letter-spacing:0}
.card p{margin:8px 0;color:${C.inkSecondary}}
.card ul,.card ol{padding-left:20px;margin:8px 0;color:${C.inkSecondary}}
.card li{margin:5px 0}
.card strong{color:${C.inkPrimary}}
.tbl{width:100%;border-collapse:collapse;font-size:13px;margin:10px 0}
.tbl th,.tbl td{padding:9px 11px;border:1px solid ${C.borderDefault};text-align:left;vertical-align:top}
.tbl th{background:${C.surfaceSubtle};color:${C.inkPrimary};font-weight:600}
.foot{margin-top:42px;border-top:1px solid ${C.borderDefault};padding:22px 0 28px;font-size:12px;color:${C.inkMuted}}
.foot-in{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px}
.foot a{color:${C.inkMuted};text-decoration:none;margin-right:14px}.foot a:hover{color:${C.inkPrimary}}
@media(max-width:720px){.hero h1{font-size:21px}.card{padding:16px}}`

function legalHeader(lang: LegalLang, kind: LegalKind): string {
  const isEn = lang === 'en'
  const brandName = isEn ? BRAND.name : BRAND.nameZh
  const homeHref = isEn ? '/en' : '/'
  const altHref = isEn ? `/${kind}` : `/en/${kind}`
  const altLabel = isEn ? '中文版' : 'English'
  const links = isEn
    ? [
        { href: '/templates', label: 'Templates' },
        { href: '/master', label: 'Master CV' },
        { href: '/en/privacy', label: 'Privacy', on: kind === 'privacy' },
        { href: '/en/terms', label: 'Terms', on: kind === 'terms' },
        { href: altHref, label: altLabel },
      ]
    : [
        { href: '/templates', label: '模板中心' },
        { href: '/master', label: '大简历母库' },
        { href: '/privacy', label: '隐私政策', on: kind === 'privacy' },
        { href: '/terms', label: '服务条款', on: kind === 'terms' },
        { href: altHref, label: altLabel },
      ]
  const ctaLabel = isEn ? 'Open Editor Free' : '免费制作简历'
  return `<header class="cv-top"><div class="cv-top-in"><a class="cv-brand" href="${homeHref}">${SSR_BRAND_MARK_HTML}<span>${esc(brandName)}</span></a><nav class="cv-nav" aria-label="${isEn ? 'Legal navigation' : '页面导航'}">${links
    .map(l => `<a href="${l.href}"${l.on ? ' class="on" aria-current="page"' : ''}>${esc(l.label)}</a>`)
    .join('')}</nav><span class="cv-sp"></span><a class="cv-cta" href="/templates">${ctaLabel}</a></div></header>`
}

function privacyBody(lang: LegalLang): { title: string; desc: string; h1: string; lead: string; html: string } {
  if (lang === 'en') {
    return {
      title: 'Privacy Policy — Local-First & GDPR Resume Privacy | NoteCV',
      desc: 'How NoteCV (notecv.com) protects your resume and Master CV data: local-first browser storage, automatic privacy redaction, zero model training, and full GDPR deletion rights.',
      h1: 'NoteCV Privacy Policy',
      lead: 'Your career history is deeply personal. NoteCV is engineered Local-First: you can draft and export resumes in your browser without creating an account, sensitive Master CV fields are automatically redacted before AI calls or derived resumes, and we never sell your data or train AI models on your resumes.',
      html: `
<section class="card">
  <h2>1. Core Privacy Commitments at a Glance</h2>
  <table class="tbl">
    <thead><tr><th>Data Scope</th><th>Where It Lives</th><th>How It Is Protected</th></tr></thead>
    <tbody>
      <tr><td><strong>Guest / No-Login Drafts</strong></td><td>Your browser local storage (Local-First)</td><td>Never uploaded to our database unless you explicitly export via cloud rendering, call cloud AI, or sign in to sync.</td></tr>
      <tr><td><strong>Master CV Sensitive Fields</strong></td><td>Browser local storage or your private cloud account</td><td>ID numbers, full street addresses, and emergency contacts are automatically masked/omitted when deriving job resumes or sending prompts to AI models.</td></tr>
      <tr><td><strong>Cloud Synced Resumes</strong></td><td>Cloudflare D1 / R2 infrastructure (encrypted in transit via HTTPS/TLS)</td><td>Accessible only by your authenticated account or explicitly enabled public share links (which you can revoke in 1 click).</td></tr>
      <tr><td><strong>AI &amp; BYOK Requests</strong></td><td>Transient processing only</td><td>We do not use your resumes to train foundation models. If you configure BYOK (Bring Your Own Key), your key stays in your browser and requests go directly to your chosen provider.</td></tr>
    </tbody>
  </table>
</section>

<section class="card">
  <h2>2. Information We Collect (and What We Do Not Collect)</h2>
  <ul>
    <li><strong>Content You Create</strong>: Resume text, Master CV experience blocks, uploaded portraits/attachments, and job application tracker notes that you choose to save or sync.</li>
    <li><strong>Account Information (Optional)</strong>: When you sign in, we store your account identifier, email address, display name, and personal MCP API tokens (stored strictly as one-way SHA-256 hashes — we never store plaintext tokens).</li>
    <li><strong>Essential Security &amp; Abuse-Prevention Logs</strong>: Hashed IP rate-limit counters (to prevent automated abuse of free guest AI and PDF export endpoints). We do not run invasive ad trackers or cross-site behavioral cookies.</li>
    <li><strong>No Third-Party Ad Tracking</strong>: NoteCV does not embed ad networks, data brokers, or third-party tracking cookies.</li>
  </ul>
</section>

<section class="card">
  <h2>3. How AI Features &amp; Local MCP Agents Handle Your Data</h2>
  <ul>
    <li><strong>Cloud AI Assistant</strong>: Only the active resume section or explicitly selected context is sent to the configured LLM provider to fulfill your requested edit or ATS audit. Sensitive identity fields in your Master CV are stripped automatically before transmission.</li>
    <li><strong>Local MCP / Bridge Clients</strong>: When you generate a personal <code>cvk_*</code> token for Claude Code, Codex, Antigravity, or Cursor, those tools act strictly under your token scope and you can revoke any token instantly from Account Settings.</li>
  </ul>
</section>

<section class="card">
  <h2>4. Public Sharing &amp; Community Posts</h2>
  <p>By default, all resumes and Master CV archives are strictly private. A resume becomes publicly viewable at <code>/r/:id</code> only when you explicitly turn on public sharing, and you can turn it off at any time. Please review and redact personal contact information before posting in the public Gallery or Community.</p>
</section>

<section class="card">
  <h2>5. Your Rights (GDPR, UK GDPR, CCPA &amp; Global Privacy)</h2>
  <ul>
    <li><strong>Access &amp; Portability</strong>: Export your full resume or Master CV at any time in open Markdown (<code>.md</code>), editable Word (<code>.docx</code>), PDF, or JSON backup format with zero lock-in.</li>
    <li><strong>Correction &amp; Deletion</strong>: Delete individual resumes, Master CV blocks, uploaded images, or your entire local draft cache directly in the app. To request full cloud account erasure, email <a href="mailto:${CONTACT_PRIVACY}">${CONTACT_PRIVACY}</a>.</li>
    <li><strong>Withdrawal of Consent</strong>: Disable public share links, revoke MCP tokens, or clear local browser data at any time.</li>
  </ul>
</section>

<section class="card">
  <h2>6. Contact Us</h2>
  <p>For privacy inquiries, GDPR/CCPA data requests, or security reports, contact our privacy team at <a href="mailto:${CONTACT_PRIVACY}">${CONTACT_PRIVACY}</a> (or general support at <a href="mailto:${CONTACT_SUPPORT}">${CONTACT_SUPPORT}</a>).</p>
</section>`,
    }
  }

  return {
    title: '隐私政策 — 本地优先与简历数据脱敏保护 | 简记 NoteCV',
    desc: '简记 NoteCV（notecv.com）隐私政策：免登录本地优先存储、大简历母库敏感字段自动脱敏、不拿简历训练模型，以及完整的导出与删除权利说明。',
    h1: '简记 NoteCV 隐私政策',
    lead: '简历包含你的个人身份、教育履历与职业轨迹等高度敏感信息。简记 NoteCV 采用「本地优先（Local-First）」架构：免登录即可在浏览器本地起草并导出，大简历母库中的敏感身份信息在派生投递简历与调用 AI 时自动脱敏，我们绝不出售用户数据，也不会将你的简历用于 AI 模型训练。',
    html: `
<section class="card">
  <h2>一、核心隐私保护承诺一览</h2>
  <table class="tbl">
    <thead><tr><th>数据类型</th><th>存储位置</th><th>保护机制</th></tr></thead>
    <tbody>
      <tr><td><strong>免登录本地草稿</strong></td><td>你的浏览器本地存储（Local-First）</td><td>默认不上传云端数据库，仅在你主动触发云端导出、云端 AI 润色或登录同步时按需传输。</td></tr>
      <tr><td><strong>大简历母库敏感信息</strong></td><td>浏览器本地或你的私有云端空间</td><td>身份证号、详细家庭住址、紧急联系人等字段在按 JD 派生投递简历或调用 AI 助手时自动脱敏隐藏，附件图片默认不带入投递版本。</td></tr>
      <tr><td><strong>登录后的云端简历与母库</strong></td><td>Cloudflare D1 / R2 基础设施（全程 HTTPS/TLS 加密）</td><td>仅本人账号可访问；公开分享链接默认关闭，开启后可随时一键撤销。</td></tr>
      <tr><td><strong>AI 润色与自备密钥（BYOK）</strong></td><td>仅作当次请求实时处理</td><td>不将你的简历用于基础模型训练；若填写自定义模型密钥（BYOK），密钥仅保存在你的本地浏览器。</td></tr>
    </tbody>
  </table>
</section>

<section class="card">
  <h2>二、我们收集哪些信息（以及我们不收集什么）</h2>
  <ul>
    <li><strong>你主动创建的内容</strong>：你在编辑器和大简历母库中录入的经历文本、头像/附件图片及投递进度记录。</li>
    <li><strong>可选账号信息</strong>：当你登录账号以启用云端多端同步时，我们保存用户标识、邮箱、显示昵称以及你生成的个人 MCP 令牌（服务端仅存不可逆的 SHA-256 哈希，不存明文）。</li>
    <li><strong>最小限度的安全与防刷记录</strong>：仅对访客免费 AI 体验与导出接口使用哈希后的 IP 频控计数，用于防止恶意脚本刷量。</li>
    <li><strong>零广告追踪</strong>：本站不接入第三方广告网络，不向招聘中介或数据经纪商出售简历，不植入跨站跟踪 Cookie。</li>
  </ul>
</section>

<section class="card">
  <h2>三、AI 助手与本地 MCP 接入的数据边界</h2>
  <ul>
    <li><strong>云端 AI 助手</strong>：仅将你当前编辑或框选的简历上下文发送给模型接口以完成润色、排版或 ATS 关键词体检，母库中的敏感证件与家庭地址字段会在发送前自动剔除。</li>
    <li><strong>本地 Agent（MCP）</strong>：当你生成 <code>cvk_*</code> 个人令牌供 Claude Code、Codex、Antigravity 或 Cursor 连接时，调用权限严格限定在你本人账号范围内，可随时在「账号中心」一键吊销。</li>
  </ul>
</section>

<section class="card">
  <h2>四、公开分享与社区投稿</h2>
  <p>你创建的所有简历与大简历母库默认完全私密。仅当你主动打开某份简历的「公开分享」开关或主动发帖求诊时，对应内容才会公开展示；发帖或公开前请自行确认已隐藏手机号、邮箱等隐私信息，并可随时关闭分享或删除帖子。</p>
</section>

<section class="card">
  <h2>五、你的数据权利（导出、更正与彻底删除）</h2>
  <ul>
    <li><strong>随时自由带走</strong>：支持以开放的 Markdown（<code>.md</code>）、可编辑 Word（<code>.docx</code>）、矢量 PDF 与 JSON 备份格式随时导出全部内容，无任何数据锁定。</li>
    <li><strong>随时更正与删除</strong>：可在工作台直接删除任意简历、母库分块、上传图片或清空本地草稿；如需彻底注销并删除全部云端数据，请发送邮件至 <a href="mailto:${CONTACT_PRIVACY}">${CONTACT_PRIVACY}</a>。</li>
  </ul>
</section>

<section class="card">
  <h2>六、联系我们</h2>
  <p>如对本隐私政策、个人信息保护（含 GDPR / 个人信息保护法相关请求）或安全漏洞有任何疑问，请联系 <a href="mailto:${CONTACT_PRIVACY}">${CONTACT_PRIVACY}</a>（常规产品支持：<a href="mailto:${CONTACT_SUPPORT}">${CONTACT_SUPPORT}</a>）。</p>
</section>`,
  }
}

function termsBody(lang: LegalLang): { title: string; desc: string; h1: string; lead: string; html: string } {
  if (lang === 'en') {
    return {
      title: 'Terms of Service — Free Beta & User Ownership | NoteCV',
      desc: 'NoteCV (notecv.com) Terms of Service: you retain 100% ownership of your resumes, transparent free public beta with zero surprise $29/mo auto-renewals, and fair-use guidelines.',
      h1: 'NoteCV Terms of Service',
      lead: 'Clear, human-readable terms for using NoteCV (notecv.com). You own 100% of your career content, we do not hide surprise $29/month subscription traps behind free exports, and we ask only for fair, lawful use of our shared free infrastructure.',
      html: `
<section class="card">
  <h2>1. Your Content Belongs 100% to You</h2>
  <p>You retain full ownership and intellectual property rights over every resume, Master CV archive, experience branch, uploaded portrait, and custom CSS you create on NoteCV. You grant NoteCV only the limited technical license needed to render, sync, export, or (when explicitly enabled by you) display your shared link.</p>
</section>

<section class="card">
  <h2>2. Transparent Free Beta &amp; Zero Subscription Traps</h2>
  <ul>
    <li><strong>Free Public Beta</strong>: Core editing, Master CV Archive, 200 official flagship templates, and selectable PDF / PNG / editable Word (<code>.docx</code>) / Markdown export are currently available for free without requiring a credit card.</li>
    <li><strong>No Surprise Auto-Renewals</strong>: If optional paid Pro/Max plans or advanced AI packs are introduced in the future, they will always require explicit opt-in consent with transparent upfront pricing — never silent 4-week recurring charges disguised as a $2 trial.</li>
    <li><strong>Fair-Use Quotas</strong>: To keep free cloud AI and headless PDF rendering fast for everyone, reasonable per-minute and daily rate limits apply.</li>
  </ul>
</section>

<section class="card">
  <h2>3. Acceptable Use</h2>
  <p>You agree not to use NoteCV to:</p>
  <ul>
    <li>Automate scraping, stress-testing, or mass abuse of free guest AI, PDF export, or image upload endpoints;</li>
    <li>Upload malicious scripts, unlawful content, or use NoteCV image hosting as a general public CDN unrelated to resumes;</li>
    <li>Impersonate another person or publish someone else's private personal information in the public Gallery or Community without consent.</li>
  </ul>
</section>

<section class="card">
  <h2>4. AI-Assisted Content Responsibility</h2>
  <p>NoteCV's AI Agent and ATS keyword checker are assistive tools designed to help you refine wording and structure. You remain solely responsible for verifying the factual accuracy of your final resume before submitting job or academic applications.</p>
</section>

<section class="card">
  <h2>5. Service Availability &amp; Disclaimer</h2>
  <p>NoteCV is provided on an "as-is" and "as-available" basis. Because browser storage can be cleared by browser settings or device resets, we recommend keeping periodic Markdown/PDF exports or enabling cloud sync for important career archives.</p>
</section>

<section class="card">
  <h2>6. Contact</h2>
  <p>Questions about these Terms of Service can be sent to <a href="mailto:${CONTACT_SUPPORT}">${CONTACT_SUPPORT}</a>.</p>
</section>`,
    }
  }

  return {
    title: '服务条款 — 内容归属与透明公测说明 | 简记 NoteCV',
    desc: '简记 NoteCV（notecv.com）服务条款：你对自己的简历与大简历母库享有 100% 完整版权，透明免费公测无隐形续费陷阱，以及合理使用规范。',
    h1: '简记 NoteCV 服务条款',
    lead: '本条款采用直白清晰的说明方式：你在简记 NoteCV（notecv.com）创建的全部简历与大简历内容 100% 归你本人所有；我们坚持透明定价、拒绝任何隐形自动续费陷阱；同时希望每位用户合理使用免费的云端 AI 与导出基础设施。',
    html: `
<section class="card">
  <h2>一、用户内容归属权（100% 归你所有）</h2>
  <p>你在简记 NoteCV 中编写和上传的所有简历正文、大简历母库、多岗位分支、个人照片及自定义 CSS 皮肤，其全部知识产权与内容所有权均归你本人所有。你仅授予本站为提供排版渲染、云端同步、文件导出及你主动开启的公开分享页所必需的最小技术处理许可。</p>
</section>

<section class="card">
  <h2>二、免费公测期与透明计费承诺</h2>
  <ul>
    <li><strong>当前免费公测</strong>：基础编辑、大简历母库、200 套官方旗舰模板以及高清 PDF、PNG、可编辑 Word（<code>.docx</code>）和 Markdown 导出在当前阶段均免费开放，无需绑定银行卡。</li>
    <li><strong>拒绝隐形订阅陷阱</strong>：未来若上线面向高阶 AI 精修、大批量 JD 派生等增值付费套餐，必定采用清晰明示的主动开通方式，绝不会以低价试用诱导静默续费。</li>
    <li><strong>公平使用限额</strong>：为保障全体用户的流畅体验，免登录云端 AI、云端导出与图床上传设有合理的分钟级与日级频控保护。</li>
  </ul>
</section>

<section class="card">
  <h2>三、合理使用规范</h2>
  <p>使用本站服务时，你同意不从事以下行为：</p>
  <ul>
    <li>使用自动化脚本恶意刷取免费 AI 额度、云端渲染导出接口或图床存储；</li>
    <li>上传违法违规内容、恶意代码，或将简历图床当作与简历无关的公共外链图床；</li>
    <li>未经他人授权在公开简历广场或社区发布他人真实个人隐私信息。</li>
  </ul>
</section>

<section class="card">
  <h2>四、AI 辅助内容核对责任</h2>
  <p>本站内置的 AI 润色、口语转 STAR 与 ATS 关键词体检仅作为写作辅助工具。你在正式投递求职或升学申请前，需自行核对所有时间、成绩、项目指标与经历描述的真实性与准确性。</p>
</section>

<section class="card">
  <h2>五、服务说明与备份建议</h2>
  <p>本站按「现状」与「可用」状态持续提供与迭代服务。免登录模式的草稿依赖你当前浏览器的本地存储，清理浏览器缓存可能导致本地草稿丢失，建议对重要简历定期导出 Markdown/PDF 备份或开启云端同步。</p>
</section>

<section class="card">
  <h2>六、联系与反馈</h2>
  <p>如对本服务条款有任何疑问或建议，请联系 <a href="mailto:${CONTACT_SUPPORT}">${CONTACT_SUPPORT}</a>。</p>
</section>`,
  }
}

export function renderLegalPage(origin: string, kind: LegalKind, lang: LegalLang): Response {
  const isEn = lang === 'en'
  const path = isEn ? `/en/${kind}` : `/${kind}`
  const zhUrl = `${origin}/${kind}`
  const enUrl = `${origin}/en/${kind}`
  const canonical = `${origin}${path}`
  const ogImg = brandOgImageUrl(origin, lang)
  const content = kind === 'privacy' ? privacyBody(lang) : termsBody(lang)
  const brandName = isEn ? BRAND.name : BRAND.nameZh

  const crumbs = isEn
    ? [
        { name: 'NoteCV', url: '/en' },
        { name: kind === 'privacy' ? 'Privacy Policy' : 'Terms of Service', url: path },
      ]
    : [
        { name: '首页', url: '/' },
        { name: kind === 'privacy' ? '隐私政策' : '服务条款', url: path },
      ]

  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${origin}/#organization`,
        name: BRAND.name,
        alternateName: BRAND.nameZh,
        url: `${origin}/`,
        logo: `${origin}/apple-touch-icon.png`,
      },
      {
        '@type': 'WebPage',
        '@id': `${canonical}#webpage`,
        url: canonical,
        name: content.title,
        description: content.desc,
        inLanguage: isEn ? 'en' : 'zh-CN',
        dateModified: EFFECTIVE_DATE,
        isPartOf: { '@id': `${origin}/#website` },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: crumbs.map((c, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name: c.name,
          item: `${origin}${c.url}`,
        })),
      },
    ],
  }

  const html = `<!doctype html><html lang="${isEn ? 'en' : 'zh-CN'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="${BRAND.primaryHex}">
<title>${esc(content.title)}</title>
<meta name="description" content="${esc(content.desc)}">
<link rel="canonical" href="${esc(canonical)}">
<link rel="alternate" hreflang="zh-CN" href="${esc(zhUrl)}">
<link rel="alternate" hreflang="en" href="${esc(enUrl)}">
<link rel="alternate" hreflang="x-default" href="${esc(enUrl)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(brandName)}">
<meta property="og:title" content="${esc(content.title)}">
<meta property="og:description" content="${esc(content.desc)}">
<meta property="og:url" content="${esc(canonical)}">
<meta property="og:image" content="${esc(ogImg)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(content.title)}">
<meta name="twitter:description" content="${esc(content.desc)}">
<meta name="twitter:image" content="${esc(ogImg)}">
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">
<style>${LEGAL_CSS}</style>
${ldScript(ld)}
</head><body>
${legalHeader(lang, kind)}
<main class="wrap">
  <nav class="crumbs" aria-label="${isEn ? 'Breadcrumb' : '面包屑'}"><ol>${crumbs
    .map((c, i) => (i === crumbs.length - 1 ? `<li aria-current="page">${esc(c.name)}</li>` : `<li><a href="${c.url}">${esc(c.name)}</a></li>`))
    .join('')}</ol></nav>
  <section class="hero">
    <h1>${esc(content.h1)}</h1>
    <p class="lead">${esc(content.lead)}</p>
    <div class="meta">
      <span class="pill">${isEn ? 'Local-First · Zero Ad Tracking' : '本地优先 · 零广告追踪'}</span>
      <span>${isEn ? `Effective Date: ${EFFECTIVE_DATE}` : `更新与生效日期：${EFFECTIVE_DATE}`}</span>
      <span>${esc(brandHostOf(origin))}</span>
    </div>
  </section>
  ${content.html}
</main>
<footer class="foot"><div class="wrap foot-in">
  <div>
    <a href="${isEn ? '/en' : '/'}">${esc(brandName)}</a>
    <a href="${isEn ? '/en/privacy' : '/privacy'}">${isEn ? 'Privacy Policy' : '隐私政策'}</a>
    <a href="${isEn ? '/en/terms' : '/terms'}">${isEn ? 'Terms of Service' : '服务条款'}</a>
    <a href="${isEn ? `/${kind}` : `/en/${kind}`}">${isEn ? '中文版' : 'English'}</a>
  </div>
  <span>© ${new Date().getFullYear()} ${esc(brandName)} · ${esc(brandHostOf(origin))}</span>
</div></footer>
</body></html>`

  return new Response(html, {
    status: 200,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'public, max-age=600, s-maxage=3600',
      'content-security-policy': CSP_HEADER,
      'x-content-type-options': 'nosniff',
      'referrer-policy': 'strict-origin-when-cross-origin',
    },
  })
}
