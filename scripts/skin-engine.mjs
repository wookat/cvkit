// cvkit 44 套声明式原创旗舰皮肤家族引擎（零 !important、零 mm、全 CSS 变量主题响应、对标 FlowCV/Resume.io/Enhancv/Read.cv/木及/Lebenslauf 招牌结构版式、A4 & US Letter 双纸幅、100% ATS 线性流、分页防孤立标题）

export const ARCHETYPE_STYLE_MAP = {
  // minimal（极简经典）
  'ivy-classic': 'minimal',
  'swiss-minimal': 'minimal',
  'dense-pro': 'minimal',
  'swiss-marginalia': 'minimal',
  'de-lebenslauf-grid': 'minimal',
  'authority-framed': 'minimal',
  'date-left-flow': 'minimal',
  // ribbon（现代色带）
  'atelier-rail': 'ribbon',
  'metro-ribbon': 'ribbon',
  'campus-fresh': 'ribbon',
  'cn-bento-card': 'ribbon',
  'fr-cv-moderne': 'ribbon',
  'diagonal-accent-eu': 'ribbon',
  // executive（商务精英）
  'executive-banner': 'executive',
  'split-header-card': 'executive',
  'civic-formal': 'executive',
  'banner-split-body': 'executive',
  'kr-profile-table': 'executive',
  'qiufeng-banner-split': 'executive',
  'dark-right-elegant': 'executive',
  // academic（学术衬线）
  'academic-latex': 'academic',
  'scholar-clean': 'academic',
  'medical-clinical': 'academic',
  'corporate-double-rule': 'academic',
  // geek（极客科技）
  'silicon-mono': 'geek',
  'blueprint-spec': 'geek',
  'obsidian-geek': 'geek',
  // editorial（创意编辑）
  'editorial-serif': 'editorial',
  'creative-accent': 'editorial',
  'warm-gallery': 'editorial',
  'editorial-magazine': 'editorial',
  'halftone-sand-split': 'editorial',
  'readcv-editorial': 'editorial',
  // structured（分栏 / 时间轴 / 规整表单）
  'timeline-track': 'structured',
  'sidebar-accent': 'structured',
  'craft-practical': 'structured',
  'jp-shokumu': 'structured',
  'sidebar-dark-left': 'structured',
  'sidebar-tint-left': 'structured',
  'sidebar-right-rail': 'structured',
  'timeline-rail': 'structured',
  'jp-rirekisho-grid': 'structured',
  'industrial-nameplate': 'structured',
  'cn-official-table': 'structured',
}

export const ARCHETYPE_IDS = Object.keys(ARCHETYPE_STYLE_MAP)

const DENSITY_TOKENS = {
  compact: { padY: 28, padX: 36, fs: 12.6, lh: 1.44, h2Mt: 11, h2Mb: 5, liMt: 2.5 },
  standard: { padY: 36, padX: 44, fs: 13.3, lh: 1.5, h2Mt: 14, h2Mb: 6, liMt: 3.5 },
  airy: { padY: 42, padX: 48, fs: 13.8, lh: 1.56, h2Mt: 16, h2Mb: 7, liMt: 4 },
}

const WESTERN_DENSITY_TOKENS = {
  compact: { padY: 26, padX: 34, fs: 12.2, lh: 1.38, h2Mt: 10, h2Mb: 4, liMt: 2 },
  standard: { padY: 30, padX: 38, fs: 12.6, lh: 1.42, h2Mt: 12, h2Mb: 5, liMt: 2.5 },
  airy: { padY: 36, padX: 42, fs: 13.1, lh: 1.48, h2Mt: 14, h2Mb: 6, liMt: 3 },
}

const MONO_FONT_STACK = "'JetBrains Mono', 'Fira Code', ui-monospace, SFMono-Regular, monospace"

function understatedCodeRule(t, ink) {
  return `.markdown-transform-html code.single-code {
  background: rgba(15, 23, 42, 0.045);
  color: ${ink};
  border: none;
  border-bottom: none;
  border-radius: 3px;
  padding: 0 4px;
  font-size: ${Number((t.fs - 0.8).toFixed(1))}px;
}`
}

function academicPublicationRules(t) {
  return `.markdown-transform-html .academic-pub-list,
.markdown-transform-html .resume-module[data-module-title*="Publication" i] > ul,
.markdown-transform-html .resume-module[data-module-title*="Journal" i] > ul,
.markdown-transform-html .resume-module[data-module-title*="Conference" i] > ul,
.markdown-transform-html .resume-module[data-module-title*="Paper" i] > ul,
.markdown-transform-html .resume-module[data-module-title*="发表"] > ul,
.markdown-transform-html .resume-module[data-module-title*="论文"] > ul,
.markdown-transform-html .resume-module[data-module-title*="论著"] > ul {
  list-style-type: none;
  padding-left: 0;
}
.markdown-transform-html .academic-pub-list li,
.markdown-transform-html .resume-module[data-module-title*="Publication" i] > ul > li,
.markdown-transform-html .resume-module[data-module-title*="Journal" i] > ul > li,
.markdown-transform-html .resume-module[data-module-title*="Conference" i] > ul > li,
.markdown-transform-html .resume-module[data-module-title*="Paper" i] > ul > li,
.markdown-transform-html .resume-module[data-module-title*="发表"] > ul > li,
.markdown-transform-html .resume-module[data-module-title*="论文"] > ul > li,
.markdown-transform-html .resume-module[data-module-title*="论著"] > ul > li {
  padding-left: 1.4em;
  text-indent: -1.4em;
  margin-top: ${Number((t.liMt + 1).toFixed(1))}px;
}`
}

const DEFAULT_LANG_FONT = {
  zh: "'Noto Sans SC', 'Inter', -apple-system, sans-serif",
  en: "'Inter', -apple-system, 'Noto Sans SC', sans-serif",
  ja: "'Noto Sans JP', 'Noto Sans SC', sans-serif",
  ko: "'Noto Sans KR', 'Noto Sans SC', sans-serif",
  de: "'Inter', -apple-system, sans-serif",
  fr: "'Inter', -apple-system, sans-serif",
}

function baseRules(t, accent, ink, muted, bodyFont, headingFont) {
  return `.markdown-transform-html {
  width: var(--paper-width, 794px);
  min-height: var(--paper-height, 1123px);
  padding: ${t.padY}px ${t.padX}px;
  color: ${ink};
  font-family: ${bodyFont};
  font-size: ${t.fs}px;
  line-height: ${t.lh};
  font-variant-numeric: tabular-nums;
}
.markdown-transform-html h1,
.markdown-transform-html h2,
.markdown-transform-html h3 {
  font-family: ${headingFont};
  break-after: avoid;
  page-break-after: avoid;
}
.markdown-transform-html .flex-layout {
  padding-top: 4px;
  gap: 10px;
  align-items: baseline;
  break-after: avoid;
  page-break-after: avoid;
}
.markdown-transform-html .flex-layout > .flex-layout-item {
  margin-right: 0;
}
.markdown-transform-html .flex-layout > .flex-layout-item:not(:last-child):not(:has(h1, h2, h3, ul, ol, table, .flex-layout, .head-layout, .main-layout, img)) {
  flex: 0 1 auto;
  min-width: 0;
}
.markdown-transform-html .flex-layout > .flex-layout-item:last-child:not(:has(h1, h2, h3, ul, ol, table, .flex-layout, .head-layout, .main-layout, img)) {
  white-space: nowrap;
  flex-shrink: 0;
}
.markdown-transform-html .head-layout .flex-layout {
  align-items: center;
  padding-top: 0;
}
.markdown-transform-html .head-layout .flex-layout:has(img) {
  flex-wrap: nowrap;
}
.markdown-transform-html .head-layout .flex-layout > .flex-layout-item:last-child,
.markdown-transform-html .main-layout > .flex-layout > .flex-layout-item:last-child {
  white-space: normal;
  flex-shrink: 1;
}
.markdown-transform-html .head-layout .flex-layout img[data-cv-avatar="1"],
.markdown-transform-html .head-layout .flex-layout img[alt*="个人头像"] {
  margin: 0 0 0 auto;
}
.markdown-transform-html h3 {
  font-size: ${Number((t.fs + 0.4).toFixed(1))}px;
  font-weight: 700;
  color: ${ink};
  margin-top: 7px;
  margin-bottom: 2px;
}
.markdown-transform-html ul,
.markdown-transform-html ol {
  padding-left: 17px;
  margin-top: 3px;
}
.markdown-transform-html li {
  margin-top: ${t.liMt}px;
  break-inside: avoid;
  page-break-inside: avoid;
}
.markdown-transform-html p {
  margin-top: 2px;
}
.markdown-transform-html .head-layout p {
  color: ${muted};
  font-size: ${Number((t.fs - 1).toFixed(1))}px;
}
.markdown-transform-html img[data-cv-avatar="1"],
.markdown-transform-html img[alt*="个人头像"] {
  border-radius: 5px;
  border: 1px solid color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 22%, #e4e4e7);
}
.markdown-transform-html a {
  color: var(--markdown-primary-bg-color, ${accent});
  text-decoration: none;
}
.markdown-transform-html code.single-code {
  color: var(--markdown-primary-bg-color, ${accent});
  background: color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 8%, transparent);
  padding: 1px 6px;
  border-radius: 4px;
  font-size: ${Number((t.fs - 1.2).toFixed(1))}px;
}
.markdown-transform-html strong {
  color: ${ink};
  font-weight: 700;
}`
}

const ARCHETYPE_LAYERS = {
  'ivy-classic': ({ t, accent, ink }) => `
.markdown-transform-html h1 {
  font-size: 25px;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-align: center;
  color: ${ink};
  margin-bottom: 4px;
}
.markdown-transform-html .head-layout {
  text-align: center;
  padding-bottom: 10px;
  margin-bottom: 10px;
  border-bottom: 1.5px solid var(--markdown-primary-bg-color, ${accent});
}
.markdown-transform-html h2 {
  font-size: 13.8px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--markdown-primary-bg-color, ${accent});
  border-bottom: 1px solid color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 48%, #d4d4d8);
  padding-bottom: 3px;
  margin-top: ${t.h2Mt}px;
  margin-bottom: ${t.h2Mb}px;
}
${understatedCodeRule(t, ink)}`,

  'swiss-minimal': ({ t, accent, ink }) => `
.markdown-transform-html {
  border-top: 6px solid var(--markdown-primary-bg-color, ${accent});
}
.markdown-transform-html h1 {
  font-size: 25px;
  font-weight: 700;
  letter-spacing: -0.025em;
  color: ${ink};
  margin-bottom: 4px;
}
.markdown-transform-html .head-layout {
  padding-bottom: 11px;
  margin-bottom: 10px;
  border-bottom: 1px solid #e4e4e7;
}
.markdown-transform-html h2 {
  font-size: 13.5px;
  font-weight: 700;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--markdown-primary-bg-color, ${accent});
  border-bottom: 1px solid #e4e4e7;
  padding-bottom: 4px;
  margin-top: ${t.h2Mt}px;
  margin-bottom: ${t.h2Mb}px;
}`,

  'dense-pro': ({ t, accent, ink }) => `
.markdown-transform-html {
  padding: ${Math.max(24, t.padY - 6)}px ${Math.max(32, t.padX - 6)}px;
}
.markdown-transform-html h1 {
  font-size: 22px;
  font-weight: 800;
  letter-spacing: -0.02em;
  color: ${ink};
  margin-bottom: 3px;
}
.markdown-transform-html .head-layout {
  padding-bottom: 8px;
  margin-bottom: 8px;
  border-bottom: 2px solid ${ink};
}
.markdown-transform-html h2 {
  font-size: 13.2px;
  font-weight: 700;
  color: ${ink};
  border-bottom: 1.5px solid var(--markdown-primary-bg-color, ${accent});
  padding-bottom: 2px;
  margin-top: ${Math.max(9, t.h2Mt - 3)}px;
  margin-bottom: ${Math.max(4, t.h2Mb - 1)}px;
}`,

  'atelier-rail': ({ t, accent, ink }) => `
.markdown-transform-html h1 {
  font-size: 24px;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: ${ink};
  margin-bottom: 4px;
}
.markdown-transform-html .head-layout {
  padding-left: 14px;
  border-left: 4px solid var(--markdown-primary-bg-color, ${accent});
  margin-bottom: 12px;
}
.markdown-transform-html h2 {
  font-size: 14px;
  font-weight: 700;
  color: ${ink};
  padding-left: 10px;
  border-left: 3.5px solid var(--markdown-primary-bg-color, ${accent});
  margin-top: ${t.h2Mt}px;
  margin-bottom: ${t.h2Mb}px;
}`,

  'metro-ribbon': ({ t, accent, ink }) => `
.markdown-transform-html h1 {
  font-size: 24px;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: ${ink};
  margin-bottom: 4px;
}
.markdown-transform-html .head-layout {
  background: color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 7%, #f8fafc);
  border: 1px solid color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 18%, #e4e4e7);
  border-radius: 8px;
  padding: 14px 18px;
  margin-bottom: 12px;
}
.markdown-transform-html h2 {
  font-size: 13.8px;
  font-weight: 700;
  color: var(--markdown-primary-bg-color, ${accent});
  background: color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 8%, #f8fafc);
  border-left: 3.5px solid var(--markdown-primary-bg-color, ${accent});
  border-radius: 0 5px 5px 0;
  padding: 4px 10px;
  margin-top: ${t.h2Mt}px;
  margin-bottom: ${t.h2Mb}px;
}`,

  'campus-fresh': ({ t, accent, ink }) => `
.markdown-transform-html {
  border-top: 4px solid var(--markdown-primary-bg-color, ${accent});
}
.markdown-transform-html h1 {
  font-size: 24px;
  font-weight: 700;
  color: var(--markdown-primary-bg-color, ${accent});
  margin-bottom: 4px;
}
.markdown-transform-html .head-layout {
  padding-bottom: 10px;
  margin-bottom: 10px;
  border-bottom: 1px dashed color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 42%, #cbd5e1);
}
.markdown-transform-html h2 {
  font-size: 13.6px;
  font-weight: 700;
  color: #ffffff;
  background: var(--markdown-primary-bg-color, ${accent});
  display: inline-block;
  padding: 2px 12px;
  border-radius: 14px;
  margin-top: ${t.h2Mt}px;
  margin-bottom: ${t.h2Mb}px;
}
.markdown-transform-html .resume-module {
  border-top: 1px solid color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 14%, #f1f5f9);
  padding-top: 4px;
}`,

  'executive-banner': ({ t, accent }) => `
.markdown-transform-html {
  padding: 0 0 ${t.padY}px 0;
}
.markdown-transform-html .head-layout {
  background: var(--markdown-primary-bg-color, ${accent});
  color: #ffffff;
  padding: 26px ${t.padX}px 22px;
  margin-bottom: 12px;
}
.markdown-transform-html .head-layout h1 {
  font-size: 25px;
  font-weight: 700;
  color: #ffffff;
  letter-spacing: -0.01em;
  margin-bottom: 4px;
}
.markdown-transform-html .head-layout p,
.markdown-transform-html .head-layout a,
.markdown-transform-html .head-layout strong {
  color: rgba(255, 255, 255, 0.92);
}
.markdown-transform-html > :not(.head-layout) {
  padding-left: ${t.padX}px;
  padding-right: ${t.padX}px;
}
.markdown-transform-html h2 {
  font-size: 13.8px;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--markdown-primary-bg-color, ${accent});
  border-bottom: 1.5px solid color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 35%, #e4e4e7);
  padding-bottom: 3px;
  margin-top: ${t.h2Mt}px;
  margin-bottom: ${t.h2Mb}px;
}`,

  'split-header-card': ({ t, accent, ink }) => `
.markdown-transform-html h1 {
  font-size: 24px;
  font-weight: 800;
  color: ${ink};
  letter-spacing: -0.015em;
  margin-bottom: 4px;
}
.markdown-transform-html .head-layout {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-bottom: 3px solid var(--markdown-primary-bg-color, ${accent});
  border-radius: 6px;
  padding: 14px 18px;
  margin-bottom: 12px;
}
.markdown-transform-html h2 {
  font-size: 13.8px;
  font-weight: 700;
  color: ${ink};
  border-bottom: 1px solid #cbd5e1;
  padding-bottom: 4px;
  margin-top: ${t.h2Mt}px;
  margin-bottom: ${t.h2Mb}px;
  display: flex;
  align-items: center;
  gap: 8px;
}
.markdown-transform-html h2::before {
  content: "";
  width: 8px;
  height: 8px;
  border-radius: 2px;
  background: var(--markdown-primary-bg-color, ${accent});
  flex-shrink: 0;
}`,

  'civic-formal': ({ t, accent, ink }) => `
.markdown-transform-html h1 {
  font-size: 25px;
  font-weight: 700;
  letter-spacing: 0.12em;
  color: ${ink};
  margin-bottom: 4px;
}
.markdown-transform-html .head-layout {
  padding-bottom: 10px;
  margin-bottom: 10px;
  border-bottom: 3px double var(--markdown-primary-bg-color, ${accent});
}
.markdown-transform-html h2 {
  font-size: 14px;
  font-weight: 700;
  letter-spacing: 0.08em;
  color: var(--markdown-primary-bg-color, ${accent});
  background: color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 5%, #f8fafc);
  border-top: 1px solid color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 24%, #d4d4d8);
  border-bottom: 1.5px solid var(--markdown-primary-bg-color, ${accent});
  padding: 3px 8px;
  margin-top: ${t.h2Mt}px;
  margin-bottom: ${t.h2Mb}px;
}`,

  'academic-latex': ({ t, accent, ink }) => `
.markdown-transform-html h1 {
  font-size: 24px;
  font-weight: 700;
  letter-spacing: 0.03em;
  text-align: center;
  color: ${ink};
  margin-bottom: 4px;
}
.markdown-transform-html .head-layout {
  text-align: center;
  padding-bottom: 8px;
  margin-bottom: 10px;
  border-bottom: 1px solid ${ink};
}
.markdown-transform-html h2 {
  font-size: 13.5px;
  font-weight: 700;
  font-variant: small-caps;
  letter-spacing: 0.08em;
  color: var(--markdown-primary-bg-color, ${accent});
  border-bottom: 1px solid color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 70%, ${ink});
  padding-bottom: 2px;
  margin-top: ${t.h2Mt}px;
  margin-bottom: ${t.h2Mb}px;
}
${understatedCodeRule(t, ink)}
${academicPublicationRules(t)}`,

  'scholar-clean': ({ t, accent, ink }) => `
.markdown-transform-html {
  border-top: 3px solid var(--markdown-primary-bg-color, ${accent});
}
.markdown-transform-html h1 {
  font-size: 24px;
  font-weight: 700;
  letter-spacing: 0.06em;
  color: var(--markdown-primary-bg-color, ${accent});
  margin-bottom: 4px;
}
.markdown-transform-html .head-layout {
  padding-bottom: 10px;
  margin-bottom: 10px;
  border-bottom: 1.5px solid color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 32%, #d4d4d8);
}
.markdown-transform-html h2 {
  font-size: 14px;
  font-weight: 700;
  color: ${ink};
  padding-bottom: 3px;
  border-bottom: 1px solid #cbd5e1;
  box-shadow: inset 0 -2px 0 0 var(--markdown-primary-bg-color, ${accent});
  display: inline-block;
  padding-right: 14px;
  margin-top: ${t.h2Mt}px;
  margin-bottom: ${t.h2Mb}px;
}
${academicPublicationRules(t)}`,

  'medical-clinical': ({ t, accent, ink }) => `
.markdown-transform-html {
  border-top: 5px solid var(--markdown-primary-bg-color, ${accent});
}
.markdown-transform-html h1 {
  font-size: 23px;
  font-weight: 700;
  color: ${ink};
  margin-bottom: 4px;
}
.markdown-transform-html .head-layout {
  background: color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 5%, #ffffff);
  border: 1px solid color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 22%, #e2e8f0);
  border-left: 4px solid var(--markdown-primary-bg-color, ${accent});
  padding: 12px 16px;
  margin-bottom: 12px;
}
.markdown-transform-html h2 {
  font-size: 13.8px;
  font-weight: 700;
  color: var(--markdown-primary-bg-color, ${accent});
  border-bottom: 1.5px solid color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 30%, #e2e8f0);
  padding-bottom: 3px;
  margin-top: ${t.h2Mt}px;
  margin-bottom: ${t.h2Mb}px;
}`,

  'silicon-mono': ({ t, accent, ink }) => `
.markdown-transform-html h1 {
  font-size: 24px;
  font-weight: 800;
  letter-spacing: -0.025em;
  color: ${ink};
  margin-bottom: 4px;
}
.markdown-transform-html .head-layout {
  padding-bottom: 10px;
  margin-bottom: 10px;
  border-bottom: 2px solid var(--markdown-primary-bg-color, ${accent});
}
.markdown-transform-html h2 {
  font-size: 13.4px;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--markdown-primary-bg-color, ${accent});
  border-bottom: 1px solid #e4e4e7;
  padding-bottom: 3px;
  margin-top: ${t.h2Mt}px;
  margin-bottom: ${t.h2Mb}px;
}
.markdown-transform-html code.single-code {
  font-family: ${MONO_FONT_STACK};
  font-size: ${Number((t.fs - 1.5).toFixed(1))}px;
  border: 1px solid color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 20%, transparent);
}`,

  'blueprint-spec': ({ t, accent, ink }) => `
.markdown-transform-html {
  counter-reset: cvsec;
  border-top: 3px solid var(--markdown-primary-bg-color, ${accent});
}
.markdown-transform-html h1 {
  font-size: 23px;
  font-weight: 700;
  letter-spacing: -0.01em;
  color: ${ink};
  margin-bottom: 4px;
}
.markdown-transform-html .head-layout {
  padding-bottom: 10px;
  margin-bottom: 10px;
  border-bottom: 1px dashed color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 55%, #a1a1aa);
}
.markdown-transform-html h2 {
  counter-increment: cvsec;
  font-size: 13.4px;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--markdown-primary-bg-color, ${accent});
  border-bottom: 1px dashed #d4d4d8;
  padding-bottom: 3px;
  margin-top: ${t.h2Mt}px;
  margin-bottom: ${t.h2Mb}px;
}
.markdown-transform-html h2::before {
  content: "0" counter(cvsec) " / ";
  font-family: ${MONO_FONT_STACK};
  font-size: 11.5px;
  opacity: 0.72;
}
.markdown-transform-html code.single-code {
  font-family: ${MONO_FONT_STACK};
  font-size: ${Number((t.fs - 1.5).toFixed(1))}px;
}`,

  'obsidian-geek': ({ t, accent, ink }) => `
.markdown-transform-html {
  padding: 0 0 ${t.padY}px 0;
}
.markdown-transform-html .head-layout {
  background: #111827;
  color: #f9fafb;
  border-bottom: 4px solid var(--markdown-primary-bg-color, ${accent});
  padding: 24px ${t.padX}px 20px;
  margin-bottom: 12px;
}
.markdown-transform-html .head-layout h1 {
  font-size: 24px;
  font-weight: 800;
  color: #ffffff;
  letter-spacing: -0.02em;
  margin-bottom: 4px;
}
.markdown-transform-html .head-layout p,
.markdown-transform-html .head-layout a,
.markdown-transform-html .head-layout strong {
  color: #d1d5db;
}
.markdown-transform-html > :not(.head-layout) {
  padding-left: ${t.padX}px;
  padding-right: ${t.padX}px;
}
.markdown-transform-html h2 {
  font-size: 13.4px;
  font-weight: 800;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: ${ink};
  border-bottom: 1.5px solid #111827;
  padding-bottom: 3px;
  margin-top: ${t.h2Mt}px;
  margin-bottom: ${t.h2Mb}px;
}
.markdown-transform-html h2::before {
  content: "> ";
  font-family: ${MONO_FONT_STACK};
  color: var(--markdown-primary-bg-color, ${accent});
}
.markdown-transform-html code.single-code {
  font-family: ${MONO_FONT_STACK};
  background: #F1F5F9;
  color: #0F172A;
  border: 1px solid #CBD5E1;
  border-radius: 4px;
  padding: 1px 5px;
  font-size: ${Number((t.fs - 1.5).toFixed(1))}px;
}`,

  'editorial-serif': ({ t, accent, ink }) => `
.markdown-transform-html h1 {
  font-size: 27px;
  font-weight: 700;
  letter-spacing: 0.01em;
  color: ${ink};
  margin-bottom: 5px;
}
.markdown-transform-html .head-layout {
  border-top: 2px solid ${ink};
  border-bottom: 1px solid #d4d4d8;
  padding: 12px 0 10px;
  margin-bottom: 12px;
}
.markdown-transform-html h2 {
  font-size: 14.5px;
  font-weight: 700;
  color: var(--markdown-primary-bg-color, ${accent});
  letter-spacing: 0.04em;
  border-bottom: 1px solid color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 28%, #e4e4e7);
  padding-bottom: 4px;
  margin-top: ${t.h2Mt}px;
  margin-bottom: ${t.h2Mb}px;
}
${understatedCodeRule(t, ink)}`,

  'creative-accent': ({ t, accent, ink }) => `
.markdown-transform-html h1 {
  font-size: 25px;
  font-weight: 800;
  letter-spacing: -0.025em;
  color: ${ink};
  margin-bottom: 4px;
}
.markdown-transform-html .head-layout {
  padding: 10px 0 10px 16px;
  border-left: 7px solid var(--markdown-primary-bg-color, ${accent});
  margin-bottom: 12px;
}
.markdown-transform-html h2 {
  font-size: 13.5px;
  font-weight: 700;
  color: var(--markdown-primary-bg-color, ${accent});
  background: color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 10%, #ffffff);
  display: inline-block;
  padding: 3px 11px;
  border-radius: 4px;
  border: 1px solid color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 24%, transparent);
  margin-top: ${t.h2Mt}px;
  margin-bottom: ${t.h2Mb}px;
}`,

  'warm-gallery': ({ t, accent, ink }) => `
.markdown-transform-html h1 {
  font-size: 25px;
  font-weight: 700;
  color: ${ink};
  letter-spacing: 0.01em;
  margin-bottom: 4px;
}
.markdown-transform-html .head-layout {
  background: color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 6%, #faf8f5);
  border-bottom: 2px solid var(--markdown-primary-bg-color, ${accent});
  padding: 14px 18px;
  margin-bottom: 12px;
}
.markdown-transform-html h2 {
  font-size: 14px;
  font-weight: 700;
  color: var(--markdown-primary-bg-color, ${accent});
  letter-spacing: 0.05em;
  border-bottom: 1px solid color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 35%, #e7e5e4);
  padding-bottom: 3px;
  margin-top: ${t.h2Mt}px;
  margin-bottom: ${t.h2Mb}px;
}`,

  'timeline-track': ({ t, accent, ink }) => `
.markdown-transform-html h1 {
  font-size: 24px;
  font-weight: 700;
  color: ${ink};
  margin-bottom: 4px;
}
.markdown-transform-html .head-layout {
  padding-bottom: 10px;
  margin-bottom: 10px;
  border-bottom: 2px solid color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 35%, #e2e8f0);
}
.markdown-transform-html h2 {
  font-size: 14px;
  font-weight: 700;
  color: var(--markdown-primary-bg-color, ${accent});
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: ${t.h2Mt}px;
  margin-bottom: ${t.h2Mb}px;
}
.markdown-transform-html h2::before {
  content: "";
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: var(--markdown-primary-bg-color, ${accent});
  flex-shrink: 0;
}
.markdown-transform-html .resume-module > ul {
  border-left: 1.5px solid color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 28%, #e2e8f0);
  margin-left: 4px;
  padding-left: 16px;
}`,

  'sidebar-accent': ({ t, accent, ink }) => `
.markdown-transform-html {
  border-left: 10px solid var(--markdown-primary-bg-color, ${accent});
  padding-left: ${Math.max(30, t.padX - 6)}px;
}
.markdown-transform-html h1 {
  font-size: 24px;
  font-weight: 800;
  color: ${ink};
  margin-bottom: 4px;
}
.markdown-transform-html .head-layout {
  padding-bottom: 10px;
  margin-bottom: 10px;
  border-bottom: 1.5px solid #e2e8f0;
}
.markdown-transform-html h2 {
  font-size: 13.8px;
  font-weight: 700;
  color: var(--markdown-primary-bg-color, ${accent});
  background: color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 7%, #f8fafc);
  padding: 3px 10px;
  border-radius: 4px;
  margin-top: ${t.h2Mt}px;
  margin-bottom: ${t.h2Mb}px;
}`,

  'craft-practical': ({ t, accent, ink }) => `
.markdown-transform-html h1 {
  font-size: 24px;
  font-weight: 800;
  color: ${ink};
  margin-bottom: 4px;
}
.markdown-transform-html .head-layout {
  background: #f4f6f9;
  border: 1.5px solid #cbd5e1;
  border-top: 4px solid var(--markdown-primary-bg-color, ${accent});
  padding: 12px 16px;
  margin-bottom: 12px;
}
.markdown-transform-html h2 {
  font-size: 14px;
  font-weight: 800;
  color: #ffffff;
  background: var(--markdown-primary-bg-color, ${accent});
  padding: 3px 10px;
  border-radius: 3px;
  margin-top: ${t.h2Mt}px;
  margin-bottom: ${t.h2Mb}px;
}
.markdown-transform-html table {
  border: 1px solid #cbd5e1;
  border-collapse: collapse;
}`,

  'jp-shokumu': ({ t, accent, ink }) => `
.markdown-transform-html h1 {
  font-size: 23px;
  font-weight: 700;
  letter-spacing: 0.08em;
  color: ${ink};
  margin-bottom: 4px;
}
.markdown-transform-html .head-layout {
  border: 1px solid #94a3b8;
  border-top: 3px solid var(--markdown-primary-bg-color, ${accent});
  padding: 12px 16px;
  margin-bottom: 12px;
}
.markdown-transform-html h2 {
  font-size: 13.8px;
  font-weight: 700;
  letter-spacing: 0.06em;
  color: ${ink};
  padding: 3px 0 3px 10px;
  border-left: 4px solid var(--markdown-primary-bg-color, ${accent});
  border-bottom: 1px solid #94a3b8;
  margin-top: ${t.h2Mt}px;
  margin-bottom: ${t.h2Mb}px;
}
.markdown-transform-html table {
  border: 1px solid #94a3b8;
  border-collapse: collapse;
}`,

  // =========================================================================
  // 12 BRAND-NEW MULTI-LAYOUT & REGIONAL STRUCTURAL ARCHETYPES
  // =========================================================================

  'sidebar-dark-left': ({ t, accent, ink }) => `
.markdown-transform-html {
  padding: 28px 30px;
  background: linear-gradient(
    to right,
    color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 82%, #0f172a) 0,
    color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 82%, #0f172a) 256px,
    #ffffff 256px,
    #ffffff 100%
  );
}
.markdown-transform-html > .flex-layout {
  display: flex;
  align-items: stretch;
  justify-content: flex-start;
  padding-top: 0;
  gap: 0;
  break-after: auto;
  page-break-after: auto;
}
.markdown-transform-html > .flex-layout > .flex-layout-item:first-child {
  flex: 0 0 202px;
  width: 202px;
  margin-right: 48px;
  color: #e2e8f0;
}
.markdown-transform-html > .flex-layout > .flex-layout-item:last-child {
  flex: 1;
  min-width: 0;
  margin-right: 0;
}
.markdown-transform-html .head-layout {
  color: #e2e8f0;
}
.markdown-transform-html .head-layout img[data-cv-avatar="1"],
.markdown-transform-html .head-layout img[alt*="个人头像"],
.markdown-transform-html .head-layout img[alt*="avatar"] {
  width: 92px;
  height: 92px;
  border-radius: 50%;
  margin: 0 auto 12px;
  border: 2.5px solid rgba(255, 255, 255, 0.32);
}
.markdown-transform-html .head-layout h1 {
  font-size: 21px;
  line-height: 1.25;
  font-weight: 800;
  letter-spacing: -0.015em;
  color: #ffffff;
  margin-bottom: 4px;
}
.markdown-transform-html .head-layout p {
  color: rgba(241, 245, 249, 0.88);
  font-size: ${Number((t.fs - 1.3).toFixed(1))}px;
  line-height: 1.5;
  margin-top: 3px;
}
.markdown-transform-html .head-layout strong {
  color: #ffffff;
}
.markdown-transform-html .head-layout a {
  color: #bfdbfe;
}
.markdown-transform-html .head-layout h3 {
  font-size: 11.5px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #ffffff;
  border-bottom: 1px solid rgba(255, 255, 255, 0.24);
  padding-bottom: 4px;
  margin-top: 14px;
  margin-bottom: 5px;
}
.markdown-transform-html .head-layout ul {
  padding-left: 14px;
  margin-top: 4px;
}
.markdown-transform-html .head-layout li {
  color: rgba(241, 245, 249, 0.9);
  font-size: ${Number((t.fs - 1.3).toFixed(1))}px;
  line-height: 1.46;
  margin-top: 3px;
}
.markdown-transform-html .head-layout code.single-code {
  color: #ffffff;
  background: rgba(255, 255, 255, 0.14);
  border: 1px solid rgba(255, 255, 255, 0.2);
  font-size: 10.8px;
  padding: 1px 6px;
}
.markdown-transform-html > .flex-layout > .flex-layout-item:last-child h2 {
  font-size: 13.6px;
  font-weight: 800;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--markdown-primary-bg-color, ${accent});
  border-bottom: 1.5px solid color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 32%, #e2e8f0);
  padding-bottom: 3px;
  margin-top: ${Math.max(10, t.h2Mt - 2)}px;
  margin-bottom: ${t.h2Mb}px;
}
.markdown-transform-html > .flex-layout > .flex-layout-item:last-child h2:first-child {
  margin-top: 0;
}
.markdown-transform-html > .flex-layout > .flex-layout-item:last-child .flex-layout {
  padding-top: 5px;
}`,

  'sidebar-tint-left': ({ t, accent, ink, muted }) => `
.markdown-transform-html {
  padding: 28px 30px;
  border-top: 5px solid var(--markdown-primary-bg-color, ${accent});
  background: linear-gradient(
    to right,
    color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 6%, #f8fafc) 0,
    color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 6%, #f8fafc) 253px,
    color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 22%, #e2e8f0) 253px,
    color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 22%, #e2e8f0) 254px,
    #ffffff 254px,
    #ffffff 100%
  );
}
.markdown-transform-html > .flex-layout {
  display: flex;
  align-items: stretch;
  justify-content: flex-start;
  padding-top: 0;
  gap: 0;
  break-after: auto;
  page-break-after: auto;
}
.markdown-transform-html > .flex-layout > .flex-layout-item:first-child {
  flex: 0 0 202px;
  width: 202px;
  margin-right: 48px;
}
.markdown-transform-html > .flex-layout > .flex-layout-item:last-child {
  flex: 1;
  min-width: 0;
  margin-right: 0;
}
.markdown-transform-html .head-layout img[data-cv-avatar="1"],
.markdown-transform-html .head-layout img[alt*="个人头像"],
.markdown-transform-html .head-layout img[alt*="avatar"] {
  width: 88px;
  height: 104px;
  border-radius: 8px;
  margin: 0 0 10px;
  border: 1.5px solid color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 28%, #cbd5e1);
}
.markdown-transform-html .head-layout h1 {
  font-size: 21px;
  line-height: 1.25;
  font-weight: 800;
  letter-spacing: -0.02em;
  color: ${ink};
  margin-bottom: 4px;
}
.markdown-transform-html .head-layout p {
  color: ${muted};
  font-size: ${Number((t.fs - 1.3).toFixed(1))}px;
  line-height: 1.5;
  margin-top: 3px;
}
.markdown-transform-html .head-layout h3 {
  font-size: 11.8px;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--markdown-primary-bg-color, ${accent});
  border-bottom: 1.5px solid color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 35%, #cbd5e1);
  padding-bottom: 3px;
  margin-top: 14px;
  margin-bottom: 5px;
}
.markdown-transform-html .head-layout ul {
  padding-left: 14px;
  margin-top: 4px;
}
.markdown-transform-html .head-layout li {
  font-size: ${Number((t.fs - 1.3).toFixed(1))}px;
  line-height: 1.46;
  margin-top: 3px;
}
.markdown-transform-html > .flex-layout > .flex-layout-item:last-child h2 {
  font-size: 13.8px;
  font-weight: 700;
  color: ${ink};
  padding-left: 9px;
  border-left: 3.5px solid var(--markdown-primary-bg-color, ${accent});
  margin-top: ${Math.max(10, t.h2Mt - 2)}px;
  margin-bottom: ${t.h2Mb}px;
}
.markdown-transform-html > .flex-layout > .flex-layout-item:last-child h2:first-child {
  margin-top: 0;
}`,

  'sidebar-right-rail': ({ t, accent, ink, muted }) => `
.markdown-transform-html {
  padding: 28px 30px;
  background: linear-gradient(
    to left,
    color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 6%, #f8fafc) 0,
    color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 6%, #f8fafc) 253px,
    color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 24%, #e2e8f0) 253px,
    color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 24%, #e2e8f0) 254px,
    #ffffff 254px,
    #ffffff 100%
  );
}
.markdown-transform-html > .flex-layout {
  display: flex;
  flex-direction: row-reverse;
  align-items: stretch;
  justify-content: flex-start;
  padding-top: 0;
  gap: 0;
  break-after: auto;
  page-break-after: auto;
}
.markdown-transform-html > .flex-layout > .flex-layout-item:first-child {
  flex: 0 0 202px;
  width: 202px;
  margin-right: 0;
  margin-left: 48px;
}
.markdown-transform-html > .flex-layout > .flex-layout-item:last-child {
  flex: 1;
  min-width: 0;
  margin-right: 0;
}
.markdown-transform-html .head-layout img[data-cv-avatar="1"],
.markdown-transform-html .head-layout img[alt*="个人头像"],
.markdown-transform-html .head-layout img[alt*="avatar"] {
  width: 88px;
  height: 104px;
  border-radius: 6px;
  margin: 0 0 10px;
  border: 1.5px solid color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 25%, #cbd5e1);
}
.markdown-transform-html .head-layout h1 {
  font-size: 21px;
  line-height: 1.25;
  font-weight: 800;
  letter-spacing: -0.02em;
  color: var(--markdown-primary-bg-color, ${accent});
  margin-bottom: 4px;
}
.markdown-transform-html .head-layout p {
  color: ${muted};
  font-size: ${Number((t.fs - 1.3).toFixed(1))}px;
  line-height: 1.5;
  margin-top: 3px;
}
.markdown-transform-html .head-layout h3 {
  font-size: 11.6px;
  font-weight: 800;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: ${ink};
  border-top: 2px solid var(--markdown-primary-bg-color, ${accent});
  padding-top: 5px;
  margin-top: 14px;
  margin-bottom: 5px;
}
.markdown-transform-html .head-layout ul {
  padding-left: 14px;
  margin-top: 4px;
}
.markdown-transform-html .head-layout li {
  font-size: ${Number((t.fs - 1.3).toFixed(1))}px;
  line-height: 1.46;
  margin-top: 3px;
}
.markdown-transform-html > .flex-layout > .flex-layout-item:last-child h2 {
  font-size: 13.8px;
  font-weight: 800;
  letter-spacing: 0.03em;
  color: var(--markdown-primary-bg-color, ${accent});
  border-bottom: 1.5px solid color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 35%, #e2e8f0);
  padding-bottom: 3px;
  margin-top: ${Math.max(10, t.h2Mt - 2)}px;
  margin-bottom: ${t.h2Mb}px;
}
.markdown-transform-html > .flex-layout > .flex-layout-item:last-child h2:first-child {
  margin-top: 0;
}`,

  'banner-split-body': ({ t, accent, ink }) => `
.markdown-transform-html {
  padding: 28px 34px;
}
.markdown-transform-html .head-layout {
  background: color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 86%, #0f172a);
  color: #ffffff;
  margin: -28px -34px 16px -34px;
  padding: 22px 34px 18px;
  border-bottom: 4px solid var(--markdown-primary-bg-color, ${accent});
}
.markdown-transform-html .head-layout h1 {
  font-size: 25px;
  font-weight: 800;
  letter-spacing: -0.02em;
  color: #ffffff;
  margin-bottom: 4px;
}
.markdown-transform-html .head-layout p {
  color: rgba(241, 245, 249, 0.9);
  font-size: ${Number((t.fs - 0.9).toFixed(1))}px;
}
.markdown-transform-html .head-layout strong {
  color: #ffffff;
}
.markdown-transform-html .head-layout a {
  color: #bfdbfe;
}
.markdown-transform-html .head-layout img[data-cv-avatar="1"],
.markdown-transform-html .head-layout img[alt*="个人头像"],
.markdown-transform-html .head-layout img[alt*="avatar"] {
  border-radius: 8px;
  border: 2px solid rgba(255, 255, 255, 0.35);
}
.markdown-transform-html .main-layout {
  display: grid;
  grid-template-columns: 1.78fr 1fr;
  column-gap: 22px;
  row-gap: 10px;
  align-items: start;
}
.markdown-transform-html .main-layout > .resume-module:first-child {
  grid-column: 1 / -1;
  background: color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 5%, #f8fafc);
  border-left: 3.5px solid var(--markdown-primary-bg-color, ${accent});
  padding: 8px 14px;
  border-radius: 0 6px 6px 0;
}
.markdown-transform-html .main-layout > .resume-module:first-child h2 {
  margin-top: 0;
  border-bottom: none;
  padding-bottom: 0;
  margin-bottom: 3px;
}
.markdown-transform-html .main-layout > .resume-module:nth-child(2) {
  grid-column: 1;
  grid-row: 2 / span 4;
}
.markdown-transform-html .main-layout > .resume-module:nth-child(n+3) {
  grid-column: 2;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 6px;
  padding: 8px 12px;
}
.markdown-transform-html .main-layout > .resume-module:nth-child(n+3) h2 {
  margin-top: 0;
  font-size: 12.6px;
}
.markdown-transform-html h2 {
  font-size: 13.6px;
  font-weight: 800;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--markdown-primary-bg-color, ${accent});
  border-bottom: 1.5px solid color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 35%, #cbd5e1);
  padding-bottom: 3px;
  margin-top: 4px;
  margin-bottom: 5px;
}
.markdown-transform-html .main-layout > .resume-module:nth-child(n+3) ul {
  padding-left: 14px;
}
.markdown-transform-html .main-layout > .resume-module:nth-child(n+3) li,
.markdown-transform-html .main-layout > .resume-module:nth-child(n+3) p {
  font-size: ${Number((t.fs - 0.9).toFixed(1))}px;
  line-height: 1.44;
}`,

  'swiss-marginalia': ({ t, accent, ink }) => `
.markdown-transform-html {
  padding: 30px 36px;
  border-top: 5px solid ${ink};
}
.markdown-transform-html .head-layout {
  padding-bottom: 12px;
  margin-bottom: 4px;
}
.markdown-transform-html h1 {
  font-size: 27px;
  font-weight: 800;
  letter-spacing: -0.03em;
  color: ${ink};
  margin-bottom: 4px;
}
.markdown-transform-html .main-layout > .flex-layout {
  display: flex;
  align-items: flex-start;
  justify-content: flex-start;
  padding-top: 10px;
  padding-bottom: 8px;
  border-top: 1px solid #d4d4d8;
  gap: 20px;
  break-after: auto;
  page-break-after: auto;
}
.markdown-transform-html .main-layout > .flex-layout:first-child {
  border-top: 2px solid ${ink};
}
.markdown-transform-html .main-layout > .flex-layout > .flex-layout-item:first-child {
  flex: 0 0 132px;
  width: 132px;
  margin-right: 0;
}
.markdown-transform-html .main-layout > .flex-layout > .flex-layout-item:last-child {
  flex: 1;
  min-width: 0;
  margin-right: 0;
}
.markdown-transform-html .main-layout > .flex-layout > .flex-layout-item:first-child h2 {
  font-size: 11.4px;
  font-weight: 800;
  letter-spacing: 0.09em;
  text-transform: uppercase;
  color: var(--markdown-primary-bg-color, ${accent});
  margin-top: 3px;
  margin-bottom: 0;
  line-height: 1.4;
}
.markdown-transform-html .main-layout > .flex-layout > .flex-layout-item:last-child > .flex-layout:first-child {
  padding-top: 0;
}`,

  'editorial-magazine': ({ t, accent, ink, muted }) => `
.markdown-transform-html {
  padding: 28px 32px;
  background: linear-gradient(
    to right,
    color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 5%, #f7f4ee) 0,
    color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 5%, #f7f4ee) 264px,
    #ffffff 264px,
    #ffffff 100%
  );
  border-top: 3px solid ${ink};
}
.markdown-transform-html > .flex-layout {
  display: flex;
  align-items: stretch;
  justify-content: flex-start;
  padding-top: 0;
  gap: 0;
  break-after: auto;
  page-break-after: auto;
}
.markdown-transform-html > .flex-layout > .flex-layout-item:first-child {
  flex: 0 0 208px;
  width: 208px;
  margin-right: 48px;
}
.markdown-transform-html > .flex-layout > .flex-layout-item:last-child {
  flex: 1;
  min-width: 0;
  margin-right: 0;
}
.markdown-transform-html .head-layout img[data-cv-avatar="1"],
.markdown-transform-html .head-layout img[alt*="个人头像"],
.markdown-transform-html .head-layout img[alt*="avatar"] {
  width: 112px;
  height: 132px;
  border-radius: 2px;
  margin: 0 0 12px;
  border: 1px solid #d6d3d1;
}
.markdown-transform-html .head-layout h1 {
  font-size: 25px;
  line-height: 1.16;
  font-weight: 700;
  letter-spacing: -0.01em;
  color: ${ink};
  margin-bottom: 6px;
}
.markdown-transform-html .head-layout p {
  color: ${muted};
  font-size: ${Number((t.fs - 1.2).toFixed(1))}px;
  line-height: 1.52;
}
.markdown-transform-html .head-layout h3 {
  font-size: 11.2px;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--markdown-primary-bg-color, ${accent});
  border-top: 1px solid #d6d3d1;
  padding-top: 7px;
  margin-top: 14px;
  margin-bottom: 5px;
}
.markdown-transform-html .head-layout ul {
  padding-left: 14px;
}
.markdown-transform-html .head-layout li {
  font-size: ${Number((t.fs - 1.2).toFixed(1))}px;
  line-height: 1.48;
}
.markdown-transform-html > .flex-layout > .flex-layout-item:last-child h2 {
  font-size: 14px;
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: ${ink};
  border-bottom: 1.5px solid var(--markdown-primary-bg-color, ${accent});
  padding-bottom: 4px;
  margin-top: ${Math.max(11, t.h2Mt - 1)}px;
  margin-bottom: ${t.h2Mb}px;
}
.markdown-transform-html > .flex-layout > .flex-layout-item:last-child h2:first-child {
  margin-top: 0;
}`,

  'timeline-rail': ({ t, accent, ink }) => `
.markdown-transform-html {
  padding: 28px 36px;
}
.markdown-transform-html .head-layout {
  padding: 0 0 12px 16px;
  margin-bottom: 12px;
  border-left: 4px solid var(--markdown-primary-bg-color, ${accent});
  border-bottom: 1px solid #e2e8f0;
}
.markdown-transform-html h1 {
  font-size: 24px;
  font-weight: 800;
  letter-spacing: -0.02em;
  color: ${ink};
  margin-bottom: 4px;
}
.markdown-transform-html h2 {
  font-size: 13.8px;
  font-weight: 800;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--markdown-primary-bg-color, ${accent});
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: ${Math.max(10, t.h2Mt - 1)}px;
  margin-bottom: 6px;
}
.markdown-transform-html h2::before {
  content: "";
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: var(--markdown-primary-bg-color, ${accent});
  flex-shrink: 0;
}
.markdown-transform-html .resume-module {
  position: relative;
}
.markdown-transform-html .resume-module > .flex-layout {
  position: relative;
  margin-left: 4px;
  padding-left: 18px;
  padding-top: 6px;
  border-left: 2px solid color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 28%, #cbd5e1);
}
.markdown-transform-html .resume-module > .flex-layout::before {
  content: "";
  position: absolute;
  left: -5px;
  top: 11px;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #ffffff;
  border: 2px solid var(--markdown-primary-bg-color, ${accent});
}
.markdown-transform-html .resume-module > .flex-layout > .flex-layout-item:last-child p {
  display: inline-block;
  font-size: ${Number((t.fs - 1.3).toFixed(1))}px;
  font-weight: 600;
  color: var(--markdown-primary-bg-color, ${accent});
  background: color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 8%, #f8fafc);
  padding: 1px 8px;
  border-radius: 99px;
}
.markdown-transform-html .resume-module > ul,
.markdown-transform-html .resume-module > p {
  margin-left: 4px;
  padding-left: 24px;
  border-left: 2px solid color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 22%, #e2e8f0);
}
.markdown-transform-html .resume-module > p {
  padding-left: 18px;
}`,

  'cn-bento-card': ({ t, accent, ink }) => `
.markdown-transform-html {
  padding: 26px 32px;
  background: #fafbfc;
}
.markdown-transform-html .head-layout {
  background: #ffffff;
  border: 1px solid color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 22%, #e2e8f0);
  border-top: 4px solid var(--markdown-primary-bg-color, ${accent});
  border-radius: 10px;
  padding: 14px 18px;
  margin-bottom: 10px;
}
.markdown-transform-html h1 {
  font-size: 23px;
  font-weight: 800;
  letter-spacing: -0.02em;
  color: ${ink};
  margin-bottom: 3px;
}
.markdown-transform-html .main-layout {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  align-items: stretch;
}
.markdown-transform-html .main-layout > .resume-module {
  grid-column: 1 / -1;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 9px 14px;
}
.markdown-transform-html .main-layout > .resume-module:nth-last-child(2),
.markdown-transform-html .main-layout > .resume-module:last-child {
  grid-column: span 1;
}
.markdown-transform-html h2 {
  display: inline-block;
  font-size: 12.6px;
  font-weight: 700;
  color: var(--markdown-primary-bg-color, ${accent});
  background: color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 9%, #ffffff);
  border: 1px solid color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 22%, transparent);
  padding: 2px 10px;
  border-radius: 5px;
  margin-top: 0;
  margin-bottom: 5px;
}
.markdown-transform-html .main-layout > .resume-module:nth-last-child(2) li,
.markdown-transform-html .main-layout > .resume-module:last-child li,
.markdown-transform-html .main-layout > .resume-module:nth-last-child(2) p,
.markdown-transform-html .main-layout > .resume-module:last-child p {
  font-size: ${Number((t.fs - 0.8).toFixed(1))}px;
  line-height: 1.44;
}`,

  'jp-rirekisho-grid': ({ t, accent, ink }) => `
.markdown-transform-html {
  padding: 26px 32px;
}
.markdown-transform-html .head-layout {
  border: 1.5px solid #334155;
  border-top: 3.5px solid var(--markdown-primary-bg-color, ${accent});
  padding: 12px 16px;
  margin-bottom: 10px;
  background: #ffffff;
}
.markdown-transform-html h1 {
  font-size: 22px;
  font-weight: 700;
  letter-spacing: 0.14em;
  color: ${ink};
  margin-bottom: 4px;
}
.markdown-transform-html .head-layout img[data-cv-avatar="1"],
.markdown-transform-html .head-layout img[alt*="証明写真"],
.markdown-transform-html .head-layout img[alt*="avatar"] {
  width: 88px;
  height: 114px;
  border-radius: 0;
  border: 1px solid #334155;
}
.markdown-transform-html h2 {
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.08em;
  color: ${ink};
  background: #f1f5f9;
  border: 1px solid #334155;
  border-left: 4px solid var(--markdown-primary-bg-color, ${accent});
  padding: 3px 10px;
  margin-top: ${Math.max(9, t.h2Mt - 3)}px;
  margin-bottom: 5px;
}
.markdown-transform-html table {
  width: 100%;
  border-collapse: collapse;
  border: 1.2px solid #334155;
  margin-top: 0;
}
.markdown-transform-html table thead {
  background: #f1f5f9;
  color: ${ink};
  border-radius: 0;
}
.markdown-transform-html table thead th {
  border: 1px solid #64748b;
  font-weight: 700;
  font-size: 12px;
  padding: 4px 8px;
}
.markdown-transform-html table tbody td {
  border: 1px solid #94a3b8;
  font-size: 12.2px;
  padding: 4px 8px;
  text-align: left;
  vertical-align: top;
}
.markdown-transform-html table tbody td:first-child {
  text-align: center;
  white-space: nowrap;
  font-weight: 600;
  color: #334155;
}`,

  'kr-profile-table': ({ t, accent, ink }) => `
.markdown-transform-html {
  padding: 26px 34px;
}
.markdown-transform-html .head-layout {
  border: 1.5px solid color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 35%, #cbd5e1);
  border-top: 4px solid var(--markdown-primary-bg-color, ${accent});
  background: #f8fafc;
  padding: 13px 16px;
  margin-bottom: 11px;
}
.markdown-transform-html .head-layout .flex-layout {
  gap: 18px;
}
.markdown-transform-html .head-layout .flex-layout img[data-cv-avatar="1"],
.markdown-transform-html .head-layout .flex-layout img[alt*="avatar"] {
  width: 92px;
  height: 116px;
  margin: 0;
  border-radius: 3px;
  border: 1.5px solid #cbd5e1;
}
.markdown-transform-html h1 {
  font-size: 23px;
  font-weight: 800;
  letter-spacing: 0.04em;
  color: ${ink};
  margin-bottom: 4px;
}
.markdown-transform-html h2 {
  font-size: 13.6px;
  font-weight: 800;
  color: var(--markdown-primary-bg-color, ${accent});
  background: color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 7%, #f8fafc);
  border-left: 4px solid var(--markdown-primary-bg-color, ${accent});
  border-bottom: 1.5px solid color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 35%, #cbd5e1);
  padding: 4px 10px;
  margin-top: ${Math.max(10, t.h2Mt - 2)}px;
  margin-bottom: 6px;
}
.markdown-transform-html table {
  width: 100%;
  border-collapse: collapse;
  border: 1px solid #cbd5e1;
  margin-top: 3px;
}
.markdown-transform-html table thead {
  background: color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 9%, #f1f5f9);
  color: ${ink};
}
.markdown-transform-html table thead th {
  border: 1px solid #cbd5e1;
  font-size: 12px;
  font-weight: 700;
  padding: 5px 8px;
}
.markdown-transform-html table tbody td {
  border: 1px solid #e2e8f0;
  font-size: 12.2px;
  padding: 5px 8px;
  text-align: left;
}`,

  'de-lebenslauf-grid': ({ t, accent, ink, muted }) => `
.markdown-transform-html {
  padding: 30px 36px;
}
.markdown-transform-html .head-layout {
  padding-bottom: 12px;
  margin-bottom: 6px;
  border-bottom: 2.5px solid var(--markdown-primary-bg-color, ${accent});
}
.markdown-transform-html h1 {
  font-size: 26px;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: ${ink};
  margin-bottom: 4px;
}
.markdown-transform-html .head-layout img[data-cv-avatar="1"],
.markdown-transform-html .head-layout img[alt*="avatar"] {
  width: 88px;
  height: 112px;
  border-radius: 3px;
  border: 1px solid #cbd5e1;
}
.markdown-transform-html .main-layout > .flex-layout {
  display: flex;
  align-items: flex-start;
  justify-content: flex-start;
  padding-top: 9px;
  padding-bottom: 7px;
  border-bottom: 1px solid #e4e4e7;
  gap: 20px;
  break-after: auto;
  page-break-after: auto;
}
.markdown-transform-html .main-layout > .flex-layout:last-child {
  border-bottom: none;
}
.markdown-transform-html .main-layout > .flex-layout > .flex-layout-item:first-child {
  flex: 0 0 138px;
  width: 138px;
  margin-right: 0;
}
.markdown-transform-html .main-layout > .flex-layout > .flex-layout-item:last-child {
  flex: 1;
  min-width: 0;
  margin-right: 0;
}
.markdown-transform-html .main-layout > .flex-layout > .flex-layout-item:first-child h2 {
  font-size: 11.8px;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--markdown-primary-bg-color, ${accent});
  margin-top: 2px;
  margin-bottom: 0;
  line-height: 1.38;
}
.markdown-transform-html .main-layout > .flex-layout > .flex-layout-item:last-child > .flex-layout:first-child {
  padding-top: 0;
}
.markdown-transform-html .main-layout > .flex-layout > .flex-layout-item:last-child p {
  color: ${ink};
}
.markdown-transform-html .head-layout p {
  color: ${muted};
}`,

  'fr-cv-moderne': ({ t, accent, ink }) => `
.markdown-transform-html {
  padding: 28px 30px;
  background: linear-gradient(
    to right,
    color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 86%, #0b1324) 0,
    color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 86%, #0b1324) 252px,
    #ffffff 252px,
    #ffffff 100%
  );
}
.markdown-transform-html > .flex-layout {
  display: flex;
  align-items: stretch;
  justify-content: flex-start;
  padding-top: 0;
  gap: 0;
  break-after: auto;
  page-break-after: auto;
}
.markdown-transform-html > .flex-layout > .flex-layout-item:first-child {
  flex: 0 0 198px;
  width: 198px;
  margin-right: 48px;
  color: #f1f5f9;
}
.markdown-transform-html > .flex-layout > .flex-layout-item:last-child {
  flex: 1;
  min-width: 0;
  margin-right: 0;
}
.markdown-transform-html .head-layout {
  color: #f1f5f9;
}
.markdown-transform-html .head-layout img[data-cv-avatar="1"],
.markdown-transform-html .head-layout img[alt*="avatar"] {
  width: 100px;
  height: 100px;
  border-radius: 50%;
  margin: 0 auto 12px;
  border: 3px solid rgba(255, 255, 255, 0.42);
}
.markdown-transform-html .head-layout h1 {
  font-size: 21px;
  line-height: 1.22;
  font-weight: 800;
  text-align: center;
  color: #ffffff;
  margin-bottom: 4px;
}
.markdown-transform-html .head-layout p {
  color: rgba(241, 245, 249, 0.88);
  font-size: ${Number((t.fs - 1.3).toFixed(1))}px;
  line-height: 1.5;
  margin-top: 3px;
}
.markdown-transform-html .head-layout strong {
  color: #ffffff;
}
.markdown-transform-html .head-layout a {
  color: #dbeafe;
}
.markdown-transform-html .head-layout h3 {
  font-size: 11.4px;
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: #ffffff;
  border-bottom: 1px solid rgba(255, 255, 255, 0.28);
  padding-bottom: 4px;
  margin-top: 14px;
  margin-bottom: 5px;
}
.markdown-transform-html .head-layout ul {
  padding-left: 14px;
}
.markdown-transform-html .head-layout li {
  color: rgba(241, 245, 249, 0.92);
  font-size: ${Number((t.fs - 1.3).toFixed(1))}px;
  line-height: 1.46;
  margin-top: 3px;
}
.markdown-transform-html .head-layout code.single-code {
  color: #ffffff;
  background: rgba(255, 255, 255, 0.15);
  border: 1px solid rgba(255, 255, 255, 0.2);
  font-size: 10.6px;
}
.markdown-transform-html > .flex-layout > .flex-layout-item:last-child h2 {
  font-size: 13.8px;
  font-weight: 800;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--markdown-primary-bg-color, ${accent});
  border-bottom: 2px solid color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 28%, #e2e8f0);
  padding-bottom: 4px;
  margin-top: ${Math.max(10, t.h2Mt - 2)}px;
  margin-bottom: ${t.h2Mb}px;
}
.markdown-transform-html > .flex-layout > .flex-layout-item:last-child h2:first-child {
  margin-top: 0;
}
.markdown-transform-html > .flex-layout > .flex-layout-item:last-child strong {
  color: ${ink};
}`,

  // =========================================================================
  // 8 COMMERCIAL BENCHMARK ARCHETYPES (FlowCV / Resume.io / Enhancv / MujiCV / Lebenslauf.de)
  // =========================================================================

  'qiufeng-banner-split': ({ t, accent, ink }) => `
.markdown-transform-html {
  padding: 28px 34px;
  color: #2d3136;
}
.markdown-transform-html .head-layout {
  background: color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 88%, #0f172a);
  color: #ffffff;
  margin: -28px -34px 20px -34px;
  padding: 24px 34px 20px;
}
.markdown-transform-html .head-layout h1 {
  font-size: 25px;
  font-weight: 800;
  letter-spacing: -0.015em;
  color: #ffffff;
  margin-bottom: 4px;
}
.markdown-transform-html .head-layout p {
  color: rgba(241, 245, 249, 0.88);
  font-size: ${Number((t.fs - 0.8).toFixed(1))}px;
  line-height: 1.5;
}
.markdown-transform-html .head-layout strong {
  color: #ffffff;
}
.markdown-transform-html .head-layout a {
  color: #bfdbfe;
}
.markdown-transform-html .head-layout img[data-cv-avatar="1"],
.markdown-transform-html .head-layout img[alt*="个人头像"],
.markdown-transform-html .head-layout img[alt*="avatar"] {
  width: 82px;
  height: 82px;
  border-radius: 50%;
  border: 2.5px solid rgba(255, 255, 255, 0.36);
}
.markdown-transform-html .main-layout {
  display: grid;
  grid-template-columns: 1.62fr 1fr;
  grid-template-rows: auto auto auto auto 1fr;
  column-gap: 32px;
  row-gap: 14px;
  align-items: start;
  background: linear-gradient(
    to right,
    #ffffff 0,
    #ffffff calc(61.8% - 1px),
    #e5e7eb calc(61.8% - 1px),
    #e5e7eb 61.8%,
    #ffffff 61.8%,
    #ffffff 100%
  );
}
.markdown-transform-html .main-layout > .resume-module:nth-child(1) {
  grid-column: 1;
  grid-row: 1 / span 5;
}
.markdown-transform-html .main-layout > .resume-module:nth-child(n+2) {
  grid-column: 2;
}
.markdown-transform-html h2 {
  font-size: 13px;
  font-weight: 800;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--markdown-primary-bg-color, ${accent});
  border-bottom: 1.5px solid color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 32%, #e2e8f0);
  padding-bottom: 4px;
  margin-top: 0;
  margin-bottom: 7px;
}
${understatedCodeRule(t, ink)}
.markdown-transform-html .main-layout > .resume-module:nth-child(n+2) p,
.markdown-transform-html .main-layout > .resume-module:nth-child(n+2) li {
  font-size: ${Number((t.fs - 0.8).toFixed(1))}px;
  line-height: 1.5;
}`,

  'halftone-sand-split': ({ t, accent, ink, muted }) => `
.markdown-transform-html {
  padding: ${t.padY}px ${t.padX}px;
  color: #2d3136;
  background: #ffffff;
}
.markdown-transform-html .head-layout {
  background: color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 9%, #f3ece1);
  margin: -${t.padY}px -${t.padX}px 0 -${t.padX}px;
  padding: ${t.padY}px ${t.padX}px 14px;
  border-bottom: 1px solid color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 22%, #dfd6c7);
}
.markdown-transform-html .head-layout img[data-cv-avatar="1"],
.markdown-transform-html .head-layout img[alt*="个人头像"],
.markdown-transform-html .head-layout img[alt*="avatar"] {
  width: 84px;
  height: 100px;
  border-radius: 3px;
  border: 2px solid #ffffff;
}
.markdown-transform-html h1 {
  font-size: 25px;
  font-weight: 800;
  letter-spacing: 0.03em;
  text-transform: uppercase;
  color: ${ink};
  margin-bottom: 3px;
}
.markdown-transform-html .head-layout p {
  color: ${muted};
}
.markdown-transform-html .main-layout > .resume-module:first-of-type {
  background: color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 7%, #f6f0e6);
  margin: 0 -${t.padX}px 14px -${t.padX}px;
  padding: 12px ${t.padX}px 14px;
  border-bottom: 1px solid color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 24%, #dfd6c7);
}
.markdown-transform-html .main-layout > .resume-module:first-of-type:not(:has(.flex-layout, ul, ol, table)) > h2 {
  display: none;
}
.markdown-transform-html .main-layout > .resume-module:first-of-type p {
  font-size: ${Number((t.fs + 0.6).toFixed(1))}px;
  line-height: 1.54;
  color: ${ink};
  font-weight: 500;
  margin-bottom: 4px;
}
.markdown-transform-html .main-layout > .resume-module:nth-child(2) {
  padding-bottom: 8px;
  margin-bottom: 8px;
}
.markdown-transform-html h2 {
  font-size: 12.6px;
  font-weight: 800;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--markdown-primary-bg-color, ${accent});
  padding-top: 6px;
  border-top: 2px solid var(--markdown-primary-bg-color, ${accent});
  display: inline-block;
  margin-top: 12px;
  margin-bottom: 7px;
}
.markdown-transform-html .main-layout > .resume-module:nth-child(2) h2 {
  margin-top: 4px;
}
${understatedCodeRule(t, ink)}`,

  'authority-framed': ({ t, accent, ink, muted }) => `
.markdown-transform-html {
  padding: 40px 44px;
  color: #27272a;
  outline: 1.5px solid color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 70%, #18181b);
  outline-offset: -22px;
}
.markdown-transform-html .head-layout {
  padding-bottom: 16px;
  margin-bottom: 8px;
  border-bottom: 1.5px solid ${ink};
}
.markdown-transform-html .head-layout img[data-cv-avatar="1"],
.markdown-transform-html .head-layout img[alt*="个人头像"],
.markdown-transform-html .head-layout img[alt*="avatar"] {
  width: 88px;
  height: 88px;
  border-radius: 50%;
  border: 1.5px solid ${ink};
}
.markdown-transform-html h1 {
  font-size: 29px;
  font-weight: 800;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  line-height: 1.15;
  color: ${ink};
  margin-bottom: 5px;
}
.markdown-transform-html .head-layout p {
  color: ${muted};
}
.markdown-transform-html .main-layout > .flex-layout {
  display: flex;
  align-items: flex-start;
  justify-content: flex-start;
  padding-top: 11px;
  padding-bottom: 9px;
  border-bottom: 1px solid #e4e4e7;
  gap: 22px;
  break-after: auto;
  page-break-after: auto;
}
.markdown-transform-html .main-layout > .flex-layout:last-child {
  border-bottom: none;
}
.markdown-transform-html .main-layout > .flex-layout > .flex-layout-item:first-child {
  flex: 0 0 128px;
  width: 128px;
  margin-right: 0;
}
.markdown-transform-html .main-layout > .flex-layout > .flex-layout-item:last-child {
  flex: 1;
  min-width: 0;
  margin-right: 0;
}
.markdown-transform-html .main-layout > .flex-layout > .flex-layout-item:first-child h2 {
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--markdown-primary-bg-color, ${accent});
  margin-top: 2px;
  margin-bottom: 0;
  line-height: 1.4;
}
.markdown-transform-html .main-layout > .flex-layout > .flex-layout-item:last-child > .flex-layout:first-child {
  padding-top: 0;
}
${understatedCodeRule(t, ink)}`,

  'industrial-nameplate': ({ t, accent, ink, muted }) => `
.markdown-transform-html {
  padding: 30px 34px;
  color: #2d3136;
  background: linear-gradient(
    to right,
    #f6f3ec 0,
    #f6f3ec 252px,
    #e5e1d8 252px,
    #e5e1d8 253px,
    #ffffff 253px,
    #ffffff 100%
  );
}
.markdown-transform-html .head-layout {
  max-width: 470px;
  margin: 0 auto 18px;
  padding: 13px 22px;
  text-align: center;
  background: #ffffff;
  border: 2px solid color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 82%, #18181b);
}
.markdown-transform-html .head-layout h1 {
  font-size: 24px;
  font-weight: 800;
  letter-spacing: 0.04em;
  color: ${ink};
  margin-bottom: 3px;
}
.markdown-transform-html .head-layout p {
  color: ${muted};
  font-size: ${Number((t.fs - 1).toFixed(1))}px;
}
.markdown-transform-html .main-layout {
  display: grid;
  grid-template-columns: 204px 1fr;
  grid-template-rows: auto auto auto auto 1fr;
  column-gap: 44px;
  row-gap: 13px;
  align-items: start;
}
.markdown-transform-html .main-layout > .resume-module:nth-child(1) {
  grid-column: 2;
  grid-row: 1 / span 5;
}
.markdown-transform-html .main-layout > .resume-module:nth-child(n+2) {
  grid-column: 1;
}
.markdown-transform-html h2 {
  font-size: 12.2px;
  font-weight: 800;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--markdown-primary-bg-color, ${accent});
  border-bottom: 1.5px solid color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 35%, #d6d3cb);
  padding-bottom: 4px;
  margin-top: 0;
  margin-bottom: 6px;
}
.markdown-transform-html .main-layout > .resume-module:nth-child(n+2) ul {
  padding-left: 14px;
}
.markdown-transform-html .main-layout > .resume-module:nth-child(n+2) li,
.markdown-transform-html .main-layout > .resume-module:nth-child(n+2) p {
  font-size: ${Number((t.fs - 1).toFixed(1))}px;
  line-height: 1.48;
}`,

  'dark-right-elegant': ({ t, accent, ink }) => `
.markdown-transform-html {
  padding: 28px 30px;
  color: #2d3136;
  background: linear-gradient(
    to left,
    color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 84%, #0b1324) 0,
    color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 84%, #0b1324) 256px,
    #ffffff 256px,
    #ffffff 100%
  );
}
.markdown-transform-html > .flex-layout {
  display: flex;
  flex-direction: row-reverse;
  align-items: stretch;
  justify-content: flex-start;
  padding-top: 0;
  gap: 0;
  break-after: auto;
  page-break-after: auto;
}
.markdown-transform-html > .flex-layout > .flex-layout-item:first-child {
  flex: 0 0 202px;
  width: 202px;
  margin-right: 0;
  margin-left: 48px;
  color: #e2e8f0;
}
.markdown-transform-html > .flex-layout > .flex-layout-item:last-child {
  flex: 1;
  min-width: 0;
  margin-right: 0;
}
.markdown-transform-html .head-layout {
  color: #e2e8f0;
}
.markdown-transform-html .head-layout img[data-cv-avatar="1"],
.markdown-transform-html .head-layout img[alt*="个人头像"],
.markdown-transform-html .head-layout img[alt*="avatar"] {
  width: 94px;
  height: 94px;
  border-radius: 50%;
  margin: 0 auto 12px;
  border: 2.5px solid rgba(255, 255, 255, 0.36);
}
.markdown-transform-html .head-layout h1 {
  font-size: 21px;
  line-height: 1.24;
  font-weight: 800;
  color: #ffffff;
  margin-bottom: 4px;
}
.markdown-transform-html .head-layout p {
  color: rgba(241, 245, 249, 0.88);
  font-size: ${Number((t.fs - 1.2).toFixed(1))}px;
  line-height: 1.5;
  margin-top: 3px;
}
.markdown-transform-html .head-layout strong {
  color: #ffffff;
}
.markdown-transform-html .head-layout a {
  color: #93c5fd;
}
.markdown-transform-html .head-layout h3 {
  font-size: 11.4px;
  font-weight: 700;
  letter-spacing: 0.09em;
  text-transform: uppercase;
  color: #ffffff;
  border-bottom: 1px solid rgba(255, 255, 255, 0.26);
  padding-bottom: 4px;
  margin-top: 14px;
  margin-bottom: 6px;
}
.markdown-transform-html .head-layout ul {
  padding-left: 14px;
}
.markdown-transform-html .head-layout li {
  color: rgba(241, 245, 249, 0.92);
  font-size: ${Number((t.fs - 1.2).toFixed(1))}px;
  line-height: 1.48;
  margin-top: 3px;
}
.markdown-transform-html .head-layout code.single-code {
  color: #ffffff;
  background: rgba(255, 255, 255, 0.14);
  border: 1px solid rgba(255, 255, 255, 0.22);
  font-size: 10.6px;
}
.markdown-transform-html > .flex-layout > .flex-layout-item:last-child h2 {
  font-size: 13.6px;
  font-weight: 800;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--markdown-primary-bg-color, ${accent});
  border-bottom: 2px solid color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 28%, #e2e8f0);
  padding-bottom: 4px;
  margin-top: ${Math.max(11, t.h2Mt - 1)}px;
  margin-bottom: ${t.h2Mb}px;
}
.markdown-transform-html > .flex-layout > .flex-layout-item:last-child h2:first-child {
  margin-top: 0;
}
.markdown-transform-html > .flex-layout > .flex-layout-item:last-child strong {
  color: ${ink};
}`,

  'diagonal-accent-eu': ({ t, accent, ink, muted }) => `
.markdown-transform-html {
  padding: 28px 30px;
  color: #2d3136;
  background:
    linear-gradient(
      138deg,
      color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 88%, #0f172a) 0,
      color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 88%, #0f172a) 118px,
      transparent 118.5px
    ),
    linear-gradient(
      to right,
      #f4f6f9 0,
      #f4f6f9 252px,
      #e2e8f0 252px,
      #e2e8f0 253px,
      #ffffff 253px,
      #ffffff 100%
    );
}
.markdown-transform-html > .flex-layout {
  display: flex;
  align-items: stretch;
  justify-content: flex-start;
  padding-top: 0;
  gap: 0;
  break-after: auto;
  page-break-after: auto;
}
.markdown-transform-html > .flex-layout > .flex-layout-item:first-child {
  flex: 0 0 200px;
  width: 200px;
  margin-right: 48px;
}
.markdown-transform-html > .flex-layout > .flex-layout-item:last-child {
  flex: 1;
  min-width: 0;
  margin-right: 0;
}
.markdown-transform-html .head-layout img[data-cv-avatar="1"],
.markdown-transform-html .head-layout img[alt*="个人头像"],
.markdown-transform-html .head-layout img[alt*="avatar"] {
  width: 108px;
  height: 108px;
  border-radius: 50%;
  margin: 4px auto 14px;
  border: 4px solid #ffffff;
}
.markdown-transform-html .head-layout h1 {
  font-size: 21px;
  line-height: 1.24;
  font-weight: 800;
  color: ${ink};
  margin-bottom: 4px;
}
.markdown-transform-html .head-layout p {
  color: ${muted};
  font-size: ${Number((t.fs - 1.2).toFixed(1))}px;
  line-height: 1.5;
  margin-top: 3px;
}
.markdown-transform-html .head-layout h3 {
  font-size: 11.4px;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--markdown-primary-bg-color, ${accent});
  border-bottom: 1.5px solid color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 32%, #cbd5e1);
  padding-bottom: 3px;
  margin-top: 14px;
  margin-bottom: 5px;
}
.markdown-transform-html .head-layout ul {
  padding-left: 14px;
}
.markdown-transform-html .head-layout li {
  font-size: ${Number((t.fs - 1.2).toFixed(1))}px;
  line-height: 1.48;
  margin-top: 3px;
}
.markdown-transform-html > .flex-layout > .flex-layout-item:last-child h2 {
  font-size: 13.6px;
  font-weight: 800;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--markdown-primary-bg-color, ${accent});
  border-bottom: 1.5px solid color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 30%, #e2e8f0);
  padding-bottom: 4px;
  margin-top: ${Math.max(11, t.h2Mt - 1)}px;
  margin-bottom: ${t.h2Mb}px;
}
.markdown-transform-html > .flex-layout > .flex-layout-item:last-child h2:first-child {
  margin-top: 0;
}`,

  'date-left-flow': ({ t, accent, ink, muted }) => `
.markdown-transform-html {
  padding: 28px 36px;
  color: #2d3136;
}
.markdown-transform-html .head-layout {
  background: color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 6%, #f3f5f8);
  margin: -28px -36px 16px -36px;
  padding: 22px 36px 18px;
  border-bottom: 1.5px solid color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 22%, #e2e8f0);
}
.markdown-transform-html .head-layout img[data-cv-avatar="1"],
.markdown-transform-html .head-layout img[alt*="个人头像"],
.markdown-transform-html .head-layout img[alt*="avatar"] {
  width: 84px;
  height: 84px;
  border-radius: 50%;
  border: 2.5px solid #ffffff;
}
.markdown-transform-html h1 {
  font-size: 25px;
  font-weight: 800;
  letter-spacing: -0.02em;
  color: ${ink};
  margin-bottom: 4px;
}
.markdown-transform-html .head-layout p {
  color: ${muted};
}
.markdown-transform-html h2 {
  font-size: 12.6px;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  text-align: center;
  color: var(--markdown-primary-bg-color, ${accent});
  background: color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 7%, #f1f5f9);
  padding: 4px 12px;
  border-radius: 3px;
  margin-top: ${Math.max(12, t.h2Mt)}px;
  margin-bottom: 8px;
}
.markdown-transform-html .resume-module > .flex-layout {
  flex-direction: row-reverse;
  justify-content: flex-end;
  align-items: baseline;
  gap: 18px;
  padding-top: 6px;
}
.markdown-transform-html .resume-module > .flex-layout > .flex-layout-item:last-child {
  flex: 0 0 136px;
  width: 136px;
  margin-right: 0;
  text-align: left;
  color: #64748b;
  font-size: ${Number((t.fs - 1.1).toFixed(1))}px;
  font-weight: 500;
}
.markdown-transform-html .resume-module > .flex-layout > .flex-layout-item:first-child {
  flex: 1;
  min-width: 0;
  margin-right: 0;
  text-align: left;
}
.markdown-transform-html .resume-module > .flex-layout ~ ul {
  margin-left: 154px;
}
${understatedCodeRule(t, ink)}`,

  'corporate-double-rule': ({ t, accent, ink, muted }) => `
.markdown-transform-html {
  padding: 34px 42px;
  background: #fdfcfa;
  color: #2c2e33;
}
.markdown-transform-html .head-layout {
  text-align: center;
  padding-bottom: 14px;
  margin-bottom: 10px;
}
.markdown-transform-html h1 {
  font-size: 27px;
  font-weight: 700;
  letter-spacing: 0.04em;
  color: ${ink};
  margin-bottom: 4px;
}
.markdown-transform-html .head-layout p {
  color: ${muted};
}
.markdown-transform-html h2 {
  font-size: 12.2px;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  text-align: center;
  color: var(--markdown-primary-bg-color, ${accent});
  border-top: 1px solid color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 42%, #cbd5e1);
  border-bottom: 1px solid color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 42%, #cbd5e1);
  padding: 4px 0;
  margin-top: ${Math.max(13, t.h2Mt)}px;
  margin-bottom: 8px;
}
${understatedCodeRule(t, ink)}`,

  // =========================================================================
  // 2 NEW GLOBAL EDITORIAL & OFFICIAL FORM ARCHETYPES
  // =========================================================================

  'readcv-editorial': ({ t, accent, ink, muted }) => `
.markdown-transform-html {
  padding: ${Math.max(30, t.padY + 2)}px ${Math.max(40, t.padX + 4)}px;
  color: ${ink};
  background: #ffffff;
}
.markdown-transform-html .head-layout {
  padding-bottom: 14px;
  margin-bottom: 14px;
  border-bottom: 1px solid #e5e7eb;
}
.markdown-transform-html h1 {
  font-size: 25px;
  font-weight: 700;
  letter-spacing: -0.025em;
  line-height: 1.2;
  color: ${ink};
  margin-bottom: 5px;
}
.markdown-transform-html .head-layout p {
  color: ${muted};
  font-size: ${Number((t.fs - 0.8).toFixed(1))}px;
  line-height: 1.5;
  margin-top: 2px;
}
.markdown-transform-html .head-layout a {
  color: ${muted};
  border-bottom: 1px solid #d4d4d8;
}
.markdown-transform-html h2 {
  font-size: 11.4px;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: ${muted};
  padding-top: 10px;
  border-top: 1px solid #e5e7eb;
  margin-top: ${Math.max(12, t.h2Mt)}px;
  margin-bottom: ${Math.max(6, t.h2Mb)}px;
}
.markdown-transform-html .resume-module:first-of-type > h2 {
  border-top: none;
  padding-top: 0;
  margin-top: 2px;
}
.markdown-transform-html .resume-module > .flex-layout {
  padding-top: 6px;
}
.markdown-transform-html .resume-module > .flex-layout > .flex-layout-item:last-child p {
  color: ${muted};
  font-size: ${Number((t.fs - 0.9).toFixed(1))}px;
  font-weight: 500;
}
.markdown-transform-html h3 {
  font-size: ${Number((t.fs + 0.5).toFixed(1))}px;
  font-weight: 600;
  color: ${ink};
  margin-top: 8px;
  margin-bottom: 2px;
}
.markdown-transform-html ul {
  padding-left: 15px;
}
.markdown-transform-html li::marker {
  color: color-mix(in srgb, var(--markdown-primary-bg-color, ${accent}) 60%, #9ca3af);
}
${understatedCodeRule(t, ink)}`,

  'cn-official-table': ({ t, accent, ink, muted }) => `
.markdown-transform-html {
  padding: ${Math.max(24, t.padY - 4)}px ${Math.max(30, t.padX - 4)}px;
  color: ${ink};
  background: #ffffff;
}
.markdown-transform-html .head-layout {
  border: 1px solid #334155;
  border-top: 3px solid var(--markdown-primary-bg-color, ${accent});
  background: #F8FAFC;
  padding: 12px 16px;
  margin-bottom: 10px;
}
.markdown-transform-html .head-layout .flex-layout {
  align-items: center;
  gap: 16px;
}
.markdown-transform-html .head-layout img[data-cv-avatar="1"],
.markdown-transform-html .head-layout img[alt*="个人头像"],
.markdown-transform-html .head-layout img[alt*="证件照"],
.markdown-transform-html .head-layout img[alt*="avatar"] {
  width: 88px;
  height: 116px;
  border-radius: 0;
  border: 1px solid #334155;
  margin: 0 0 0 auto;
  background: #ffffff;
}
.markdown-transform-html h1 {
  font-size: 22px;
  font-weight: 700;
  letter-spacing: 0.16em;
  color: ${ink};
  margin-bottom: 5px;
}
.markdown-transform-html .head-layout p {
  color: ${muted};
  font-size: ${Number((t.fs - 0.8).toFixed(1))}px;
  line-height: 1.5;
}
.markdown-transform-html h2 {
  font-size: 13.2px;
  font-weight: 700;
  letter-spacing: 0.08em;
  color: ${ink};
  background: #F8FAFC;
  border: 1px solid #334155;
  border-left: 4px solid var(--markdown-primary-bg-color, ${accent});
  padding: 4px 10px;
  margin-top: ${Math.max(10, t.h2Mt - 2)}px;
  margin-bottom: 0;
}
.markdown-transform-html .resume-module > ul,
.markdown-transform-html .resume-module > p,
.markdown-transform-html .resume-module > .flex-layout {
  padding-left: 10px;
  padding-right: 10px;
}
.markdown-transform-html .resume-module > ul {
  padding-left: 24px;
  padding-top: 4px;
  padding-bottom: 4px;
  border-left: 1px solid #334155;
  border-right: 1px solid #334155;
  border-bottom: 1px solid #334155;
  margin-top: 0;
}
.markdown-transform-html table {
  width: 100%;
  border-collapse: collapse;
  border: 1px solid #334155;
  margin-top: 0;
  margin-bottom: 2px;
}
.markdown-transform-html table thead {
  background: #F8FAFC;
  color: ${ink};
  border-radius: 0;
}
.markdown-transform-html table thead th {
  border: 1px solid #334155;
  background: #F8FAFC;
  font-weight: 700;
  font-size: ${Number((t.fs - 0.7).toFixed(1))}px;
  padding: 5px 8px;
  color: ${ink};
  text-align: center;
}
.markdown-transform-html table tbody tr {
  break-inside: avoid;
  page-break-inside: avoid;
}
.markdown-transform-html table tbody td {
  border: 1px solid #334155;
  font-size: ${Number((t.fs - 0.6).toFixed(1))}px;
  padding: 5px 8px;
  text-align: left;
  vertical-align: top;
}
.markdown-transform-html table tbody td:first-child {
  background: #F8FAFC;
  font-weight: 600;
  color: #1e293b;
  white-space: nowrap;
  text-align: center;
}`,
}

export function renderSkinCss(spec) {
  const {
    id = 'flagship',
    archetype = 'swiss-minimal',
    accent = '#0072E5',
    ink = '#18181B',
    muted = '#52525B',
    lang = 'zh',
    density = 'standard',
  } = spec
  const layerFn = ARCHETYPE_LAYERS[archetype]
  if (!layerFn) {
    throw new Error(`Unknown skin archetype: ${archetype}`)
  }
  const isWestern = lang === 'en' || lang === 'de' || lang === 'fr'
  const densityMap = isWestern ? WESTERN_DENSITY_TOKENS : DENSITY_TOKENS
  const t = densityMap[density] ?? densityMap.standard
  const fallbackFont = DEFAULT_LANG_FONT[lang] ?? DEFAULT_LANG_FONT.zh
  const bodyFont = spec.bodyFont || fallbackFont
  const headingFont = spec.headingFont || bodyFont
  return `/* cvkit Flagship Skin: ${id} · Archetype: ${archetype} · ATS 100% · A4 & US Letter */
${baseRules(t, accent, ink, muted, bodyFont, headingFont)}
${layerFn({ t, accent, ink, muted, bodyFont, headingFont }).trim()}
`
}
