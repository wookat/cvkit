// 全站统一 AI Agent 一键接入工具集：自动签发并复用会话 cvk_* 密钥 + Cursor / VS Code 协议一键唤起 + 一句话安装 + 一行终端与 Bridge 脚本
import { api } from '../../core/api/client'

const SESSION_TOK_KEY = 'cvkit_auto_mcp_token_v1'

export type ShellKind = 'unix' | 'powershell'

export function detectDefaultShell(): ShellKind {
  if (typeof navigator === 'undefined') return 'unix'
  return /win/i.test(navigator.platform || navigator.userAgent) ? 'powershell' : 'unix'
}

export function getCachedSessionToken(): string {
  try {
    const v = sessionStorage.getItem(SESSION_TOK_KEY) || ''
    return v.startsWith('cvk_') ? v : ''
  } catch {
    return ''
  }
}

export function setCachedSessionToken(token: string): void {
  try {
    if (token && token.startsWith('cvk_')) sessionStorage.setItem(SESSION_TOK_KEY, token)
    else sessionStorage.removeItem(SESSION_TOK_KEY)
  } catch {
    // ignore private browsing storage limits
  }
}

/** 获取当前会话已签发密钥，如无则自动静默签发一把个人 cvk_* 密钥并缓存 */
export async function ensureAutoMcpToken(
  existingToken?: string,
  label?: string,
): Promise<{ token: string; freshlyMinted: boolean }> {
  const cur = existingToken || getCachedSessionToken()
  if (cur && cur.startsWith('cvk_')) {
    return { token: cur, freshlyMinted: false }
  }
  const name = label || `一键接入 (${new Date().toLocaleDateString()})`
  const res = await api.createMcpToken(name)
  setCachedSessionToken(res.token)
  return { token: res.token, freshlyMinted: true }
}

export async function copyTextReliable(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}

export function buildOneSentencePrompt(origin: string, token: string, locale: string = 'zh'): string {
  if (locale !== 'zh' && locale !== 'zh-TW') {
    return `Please read ${origin}/install.md and set up the NoteCV MCP v3.4 server (48 private tools + 4 zero-auth public tools at /api/mcp/public, covering resume editing, Master CV, BibTeX import, career rubrics, and application tracking) and resume playbooks using my personal token ${token}. After setup, call template_list to verify connectivity and let me know when ready.`
  }
  return `请阅读 ${origin}/install.md 并按步骤帮我完成 NoteCV MCP v3.4（48 私有工具 + /api/mcp/public 4 公开工具，含简历精修、大简历母库、BibTeX 导入、职业情报与投递记录追踪）与全套简历专家 Playbooks 的自动安装与接入，我的个人访问令牌是 ${token}。完成后直接用 template_list 校验连通性并告诉我可以使用了。`
}

export function buildTerminalSetupCmd(
  origin: string,
  token: string,
  shell: ShellKind,
  withBridge = false,
): string {
  if (shell === 'powershell') {
    return withBridge
      ? `$env:CVKIT_TOKEN='${token}'; & ([scriptblock]::Create((irm '${origin}/setup.ps1').TrimStart([char]0xFEFF))) -Bridge`
      : `$env:CVKIT_TOKEN='${token}'; & ([scriptblock]::Create((irm '${origin}/setup.ps1').TrimStart([char]0xFEFF)))`
  }
  return withBridge
    ? `CVKIT_TOKEN='${token}' curl -fsSL '${origin}/setup.sh' | bash -s -- --bridge`
    : `CVKIT_TOKEN='${token}' curl -fsSL '${origin}/setup.sh' | bash`
}

export function buildClaudeCliCmd(origin: string, token: string): string {
  return `claude mcp add --scope user --transport http cvkit "${origin}/api/mcp" --header "Authorization: Bearer ${token}"`
}

export function buildCodexTomlBlock(origin: string, token: string): string {
  return `[mcp_servers.cvkit]\nurl = "${origin}/api/mcp"\nhttp_headers = { Authorization = "Bearer ${token}" }`
}

export function buildMcpJson(origin: string, token: string, urlKey: 'url' | 'serverUrl' = 'url'): string {
  return JSON.stringify(
    {
      mcpServers: {
        cvkit: {
          [urlKey]: `${origin}/api/mcp`,
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      },
    },
    null,
    2,
  )
}

/** 官方 Cursor MCP 一键唤起深链（点击直接拉起 Cursor 弹窗点 Install） */
export function buildCursorDeepLink(origin: string, token: string): string {
  const cfg = JSON.stringify({
    url: `${origin}/api/mcp`,
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })
  const b64 = typeof btoa === 'function' ? btoa(cfg) : ''
  return `cursor://anysphere.cursor-deeplink/mcp/install?name=cvkit&config=${encodeURIComponent(b64)}`
}

/** 官方 VS Code MCP 一键唤起深链 */
export function buildVsCodeDeepLink(origin: string, token: string): string {
  const cfg = JSON.stringify({
    name: 'cvkit',
    type: 'http',
    url: `${origin}/api/mcp`,
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })
  return `vscode:mcp/install?${encodeURIComponent(cfg)}`
}

export function downloadMcpJsonFile(
  origin: string,
  token: string,
  filename = 'cvkit-mcp.json',
  urlKey: 'url' | 'serverUrl' = 'url',
): void {
  const blob = new Blob([`${buildMcpJson(origin, token, urlKey)}\n`], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function buildRestCurlSnippet(origin: string, token: string, locale: string = 'zh'): string {
  if (locale !== 'zh' && locale !== 'zh-TW') {
    return `# 1. Verify token & list cloud resumes
curl -sS "${origin}/api/resumes" \\
  -H "Authorization: Bearer ${token}"

# 2. Create a cloud resume
curl -sS -X POST "${origin}/api/resumes" \\
  -H "Authorization: Bearer ${token}" \\
  -H "Content-Type: application/json" \\
  -d '{"templateId":"fg_01_ivy_classic","title":"Software Engineer","contentMd":"# Alex Morgan\\n\\n## Experience\\n{68L 32R} **Northstar Tech** || 2023 - Present"}'

# 3. Mint a 24h Live Watch link (/live/:id?t=...)
curl -sS -X POST "${origin}/api/resumes/<RESUME_ID>/live-token" \\
  -H "Authorization: Bearer ${token}"

# 4. Log & track a job application
curl -sS -X POST "${origin}/api/progress" \\
  -H "Authorization: Bearer ${token}" \\
  -H "Content-Type: application/json" \\
  -d '{"name":"Stripe","post":"Senior SWE","status":"已投递","channel":"Referral","workLocation":"Remote"}'`
  }
  return `# 1. 验证身份并拉取云端简历列表
curl -sS "${origin}/api/resumes" \\
  -H "Authorization: Bearer ${token}"

# 2. 创建一份云端简历（测试期不限量）
curl -sS -X POST "${origin}/api/resumes" \\
  -H "Authorization: Bearer ${token}" \\
  -H "Content-Type: application/json" \\
  -d '{"templateId":"fg_25_cn_campus_pro","title":"前端开发工程师","contentMd":"# 林见微\\n\\n## 经历\\n{68L 32R} **星辰科技** || 2024 - 至今"}'

# 3. 签发 24 小时实时观摩导演台链接（/live/:id?t=...）
curl -sS -X POST "${origin}/api/resumes/<RESUME_ID>/live-token" \\
  -H "Authorization: Bearer ${token}"

# 4. 记录一条投递进度（可自动关联云端简历）
curl -sS -X POST "${origin}/api/progress" \\
  -H "Authorization: Bearer ${token}" \\
  -H "Content-Type: application/json" \\
  -d '{"name":"字节跳动","post":"后端开发工程师","status":"已投递","channel":"官网","workLocation":"上海"}'`
}
