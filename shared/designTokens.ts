// cvkit Sunlit Pure-Flat (Design System v3) 权威共享 Token（供 SPA 与 Cloudflare Workers SSR 共用，纯白底面、严格零投影）
export const DESIGN_TOKENS = {
  fonts: {
    sans: "'Plus Jakarta Sans', 'Inter', -apple-system, BlinkMacSystemFont, 'SF Pro Text', 'PingFang SC', 'Noto Sans SC', 'Microsoft YaHei UI', sans-serif",
    mono: "'JetBrains Mono', ui-monospace, 'SFMono-Regular', 'Cascadia Code', Menlo, Consolas, monospace",
  },
  colors: {
    surfaceCanvas: '#EFF4FA',
    surfaceCard: '#FFFFFF',
    surfaceSubtle: '#F7F9FC',
    surfaceSky: '#F4F8FF',
    surfaceHover: '#EDF2F8',
    borderDefault: '#E6EDF6',
    borderControl: '#D5E0EE',
    borderFloating: '#C4D2E4',
    borderStrong: '#7F8EA3',
    inkPrimary: '#141B29',
    inkSecondary: '#4B586E',
    inkMuted: '#58667C',
    primary: '#126CE0',
    primaryHover: '#0D5CC4',
    accentFg: '#0F5EC4',
    accentSoft: '#EAF4FF',
    accentSoftHover: '#DCEBFF',
    accentBorder: '#C5DFFB',
    brandRing: '#126CE0',
    compFg: '#4F46E5',
    compSoft: '#EEF2FF',
    compBorder: '#C7D2FE',
    successBg: '#ECFDF5',
    successFg: '#047857',
    successBorder: '#A7F3D0',
    warningBg: '#FFFBEB',
    warningFg: '#B45309',
    warningBorder: '#FDE68A',
    dangerBg: '#FEF2F2',
    dangerFg: '#C93312',
    dangerBorder: '#FECACA',
  },
  radii: {
    sm: '6px',
    md: '8px',
    lg: '12px',
    xl: '16px',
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
    blue: '#EFF4FA',
    purple: '#F3F1FA',
    green: '#EDF7F2',
    neutral: '#F2F5F9',
    coral: '#FAF1EE',
    amber: '#F7F4EC',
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
