// cvkit 22 套声明式原创旗舰皮肤家族引擎（零 !important、零 mm、全 CSS 变量主题响应、A4 & US Letter 双纸幅、100% ATS 线性流、分页防孤立标题）

export const ARCHETYPE_STYLE_MAP = {
  // minimal（极简经典）
  'ivy-classic': 'minimal',
  'swiss-minimal': 'minimal',
  'dense-pro': 'minimal',
  // ribbon（现代色带）
  'atelier-rail': 'ribbon',
  'metro-ribbon': 'ribbon',
  'campus-fresh': 'ribbon',
  // executive（商务精英）
  'executive-banner': 'executive',
  'split-header-card': 'executive',
  'civic-formal': 'executive',
  // academic（学术衬线）
  'academic-latex': 'academic',
  'scholar-clean': 'academic',
  'medical-clinical': 'academic',
  // geek（极客科技）
  'silicon-mono': 'geek',
  'blueprint-spec': 'geek',
  'obsidian-geek': 'geek',
  // editorial（创意编辑）
  'editorial-serif': 'editorial',
  'creative-accent': 'editorial',
  'warm-gallery': 'editorial',
  // structured（分栏 / 时间轴 / 规整表单）
  'timeline-track': 'structured',
  'sidebar-accent': 'structured',
  'craft-practical': 'structured',
  'jp-shokumu': 'structured',
}

export const ARCHETYPE_IDS = Object.keys(ARCHETYPE_STYLE_MAP)

const DENSITY_TOKENS = {
  compact: { padY: 28, padX: 36, fs: 12.6, lh: 1.44, h2Mt: 11, h2Mb: 5, liMt: 2.5 },
  standard: { padY: 36, padX: 44, fs: 13.3, lh: 1.5, h2Mt: 14, h2Mb: 6, liMt: 3.5 },
  airy: { padY: 42, padX: 48, fs: 13.8, lh: 1.56, h2Mt: 16, h2Mb: 7, liMt: 4 },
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
  align-items: baseline;
  break-after: avoid;
  page-break-after: avoid;
}
.markdown-transform-html .head-layout .flex-layout {
  align-items: center;
  padding-top: 0;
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
}`,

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
}`,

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
}`,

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
  font-family: ui-monospace, 'Cascadia Code', Consolas, monospace;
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
  font-family: ui-monospace, Consolas, monospace;
  font-size: 11.5px;
  opacity: 0.72;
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
  font-family: ui-monospace, Consolas, monospace;
  color: var(--markdown-primary-bg-color, ${accent});
}
.markdown-transform-html code.single-code {
  font-family: ui-monospace, Consolas, monospace;
  background: #111827;
  color: #f8fafc;
  font-size: ${Number((t.fs - 1.6).toFixed(1))}px;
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
}`,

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
  const t = DENSITY_TOKENS[density] ?? DENSITY_TOKENS.standard
  const fallbackFont = DEFAULT_LANG_FONT[lang] ?? DEFAULT_LANG_FONT.zh
  const bodyFont = spec.bodyFont || fallbackFont
  const headingFont = spec.headingFont || bodyFont
  return `/* cvkit Flagship Skin: ${id} · Archetype: ${archetype} · ATS 100% · A4 & US Letter */
${baseRules(t, accent, ink, muted, bodyFont, headingFont)}
${layerFn({ t, accent, ink, muted, bodyFont, headingFont }).trim()}
`
}
