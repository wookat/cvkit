// cvkit Studio Flat (Design System v2) 权威共享 Token（供 SPA 与 Cloudflare Workers SSR 共用，严格零投影）
export const DESIGN_TOKENS = {
  fonts: {
    sans: "'Inter', -apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Segoe UI', 'Noto Sans SC', sans-serif",
    mono: "'JetBrains Mono', ui-monospace, 'SFMono-Regular', 'Cascadia Code', Menlo, Consolas, monospace",
  },
  colors: {
    surfaceCanvas: '#EEF0F3',
    surfaceCard: '#FFFFFF',
    surfaceSubtle: '#F4F4F6',
    surfaceHover: '#E9E9EE',
    borderDefault: '#E5E6EB',
    borderControl: '#CFD2DA',
    borderFloating: '#C8CCD6',
    borderStrong: '#8E929E',
    inkPrimary: '#18181B',
    inkSecondary: '#52525B',
    inkMuted: '#5E5E68',
    primary: '#0072E5',
    primaryHover: '#005EC4',
    accentSoft: '#E6F3FF',
    accentBorder: '#A8D4FF',
    brandRing: '#0B8AE6',
    compFg: '#7B2CBF',
    compSoft: '#F3EBFF',
    compBorder: '#DEC9FF',
    successBg: '#E6F7EE',
    successFg: '#0D7A40',
    successBorder: '#B5E6CA',
    warningBg: '#FEF3C7',
    warningFg: '#92400E',
    warningBorder: '#FDE08A',
    dangerBg: '#FEECE8',
    dangerFg: '#C93312',
    dangerBorder: '#FAC4B8',
  },
  radii: {
    sm: '4px',
    md: '6px',
    lg: '8px',
    xl: '10px',
    full: '9999px',
  },
  spaces: {
    1: '4px',
    1.5: '6px',
    2: '8px',
    3: '12px',
    4: '16px',
    5: '20px',
    6: '24px',
    8: '32px',
    12: '48px',
  },
  containers: {
    reading: '800px',
    workspace: '1200px',
    gallery: '1360px',
  },
  stages: {
    blue: '#EDF4FB',
    purple: '#F3EEFB',
    green: '#EAF6EF',
    neutral: '#F0F1F4',
    coral: '#FBF0ED',
    amber: '#F4F1EA',
  },
} as const

export const STAGE_HEX_LIST: ReadonlyArray<string> = [
  DESIGN_TOKENS.stages.blue,
  DESIGN_TOKENS.stages.purple,
  DESIGN_TOKENS.stages.green,
  DESIGN_TOKENS.stages.neutral,
  DESIGN_TOKENS.stages.coral,
  DESIGN_TOKENS.stages.amber,
]

/** Workers SSR 页面统一基础样式（严格零投影，与 SPA Light Studio Flat 完全一致） */
export function ssrBaseCss(): string {
  const c = DESIGN_TOKENS.colors
  const r = DESIGN_TOKENS.radii
  return `*{box-sizing:border-box}
body{margin:0;background:${c.surfaceCard};color:${c.inkPrimary};font-family:${DESIGN_TOKENS.fonts.sans};font-size:13px;line-height:1.6;-webkit-font-smoothing:antialiased}
a{color:${c.primaryHover};text-decoration:none}
a:hover{text-decoration:underline}
.cv-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;height:32px;padding:0 12px;border-radius:${r.md};font-size:13px;font-weight:500;border:1px solid transparent;cursor:pointer;text-decoration:none;white-space:nowrap}
.cv-btn-primary{background:${c.primary};color:#FFFFFF}
.cv-btn-primary:hover{background:${c.primaryHover};text-decoration:none}
.cv-btn-secondary{background:${c.surfaceSubtle};color:${c.inkPrimary};border-color:${c.borderDefault}}
.cv-btn-secondary:hover{background:${c.surfaceHover};border-color:${c.borderStrong};text-decoration:none}
.cv-card{background:${c.surfaceCard};border:1px solid ${c.borderDefault};border-radius:${r.lg};padding:16px}`
}
