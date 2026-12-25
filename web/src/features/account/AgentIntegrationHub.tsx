// AI Agent 接入中心：个人 cvk_* API / MCP 令牌管理 + 5 大客户端一键配置 + Skill 安装脚本 + 29 工具 + 本机 Agent Bridge 桥接
import { useEffect, useState } from 'react'
import { resolveBrandOrigin } from '../../../../shared/brand'
import type { BridgeDevice, McpTokenMeta } from '../../../../shared/types'
import { useFeedback } from '../../components/Feedback'
import { api } from '../../core/api/client'
import { Alert, Badge, Button, Card, Icon, Input, Tabs } from '../../design-system'

type ClientTab = 'antigravity' | 'codex' | 'claude' | 'cursor' | 'curl'
type ShellTab = 'unix' | 'powershell'

async function copySafe(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}

const CAPABILITY_PILLS = [
  { icon: 'layout-grid' as const, title: '160 套皮肤 · 10 种模块', desc: 'template_list / snippet_list / resume_create' },
  { icon: 'columns' as const, title: 'CVMD 1.0 Patch & 多栏对齐', desc: 'resume_patch / resume_insert_block / resume_layout_edit' },
  { icon: 'image' as const, title: '头像质感 · 插图与水印 · 控页', desc: 'resume_avatar_set / resume_image_style / resume_inspect' },
  { icon: 'eye' as const, title: '免登录实时观摩 · PDF 导出', desc: '/live/:id 蓝光实时同步 · resume_export (PDF/PNG/MD)' },
] as const

export default function AgentIntegrationHub({
  isAuthed,
  tokens,
  onTokensChanged,
  onLogin,
  onError,
}: {
  isAuthed: boolean
  tokens: McpTokenMeta[]
  onTokensChanged: () => void
  onLogin: () => void
  onError?: (msg: string) => void
}) {
  const { toast, confirm } = useFeedback()
  const [tokName, setTokName] = useState('')
  const [createdToken, setCreatedToken] = useState('')
  const [copied, setCopied] = useState('')
  const [clientTab, setClientTab] = useState<ClientTab>('antigravity')
  const [shellTab, setShellTab] = useState<ShellTab>('unix')
  const [devices, setDevices] = useState<BridgeDevice[]>([])

  useEffect(() => {
    if (!isAuthed) {
      setDevices([])
      return
    }
    api.bridgeDevices().then(setDevices).catch(() => {})
  }, [isAuthed, tokens.length])

  const origin = resolveBrandOrigin(typeof location !== 'undefined' ? location.origin : '')
  const mcpUrl = `${origin}/api/mcp`
  const tokenVal = createdToken || 'cvk_REPLACE_WITH_YOUR_TOKEN'

  const clientSnippets: Record<ClientTab, { pathHint: string; code: string }> = {
    antigravity: {
      pathHint: 'Antigravity · mcp_config.json（支持 Streamable HTTP MCP + 原生读取 .agents/skills/cvkit/SKILL.md）',
      code: JSON.stringify(
        {
          mcpServers: {
            cvkit: {
              serverUrl: mcpUrl,
              headers: {
                Authorization: `Bearer ${tokenVal}`,
              },
            },
          },
        },
        null,
        2,
      ),
    },
    codex: {
      pathHint: 'Codex CLI · ~/.codex/config.toml（重启 Codex 即可自动发现全部 29 个简历工具）',
      code: `[mcp_servers.cvkit]
url = "${mcpUrl}"
http_headers = { Authorization = "Bearer ${tokenVal}" }`,
    },
    claude: {
      pathHint: 'Claude Code · 终端一行命令直接添加远程 HTTP MCP 服务',
      code: `claude mcp add --transport http cvkit "${mcpUrl}" \\
  --header "Authorization: Bearer ${tokenVal}"`,
    },
    cursor: {
      pathHint: 'Cursor / Windsurf / 通用 MCP 客户端 · .cursor/mcp.json',
      code: JSON.stringify(
        {
          mcpServers: {
            cvkit: {
              url: mcpUrl,
              headers: {
                Authorization: `Bearer ${tokenVal}`,
              },
            },
          },
        },
        null,
        2,
      ),
    },
    curl: {
      pathHint: 'Open REST API · 同一把 cvk_* 密钥同时解锁全部简历业务接口与云端导出（/mcp-tokens 与 /admin 除外）',
      code: `# 1. 创建简历并拿回 resumeId
curl -sS -X POST "${origin}/api/resumes" \\
  -H "Authorization: Bearer ${tokenVal}" \\
  -H "Content-Type: application/json" \\
  -d '{"templateId":"22","title":"前端工程师简历","contentMd":"## 个人简介\\n林见微"}'

# 2. 为指定简历签发 24 小时免登录实时观摩链接（/live/:id?t=...）
curl -sS -X POST "${origin}/api/resumes/<RESUME_ID>/live-token" \\
  -H "Authorization: Bearer ${tokenVal}"

# 3. 云端渲染导出高清 PDF
curl -sS -X POST "${origin}/api/export" \\
  -H "Authorization: Bearer ${tokenVal}" \\
  -H "Content-Type: application/json" \\
  -d '{"templateId":"22","type":"pdf","name":"resume","md":"## 个人简介\\n林见微"}' \\
  -o resume.pdf`,
    },
  }

  const skillCommands: Record<ShellTab, { label: string; code: string }> = {
    unix: {
      label: 'macOS / Linux（安装到当前项目或 ~/.agents/skills/cvkit）',
      code: `mkdir -p .agents/skills/cvkit/references && \\
  curl -fsSL "${origin}/skills/cvkit/SKILL.md" -o .agents/skills/cvkit/SKILL.md && \\
  curl -fsSL "${origin}/skills/cvkit/references/syntax.md" -o .agents/skills/cvkit/references/syntax.md`,
    },
    powershell: {
      label: 'Windows PowerShell（安装到当前目录 .agents/skills/cvkit）',
      code: `New-Item -ItemType Directory -Force .agents\\skills\\cvkit\\references | Out-Null
Invoke-WebRequest "${origin}/skills/cvkit/SKILL.md" -OutFile .agents\\skills\\cvkit\\SKILL.md
Invoke-WebRequest "${origin}/skills/cvkit/references/syntax.md" -OutFile .agents\\skills\\cvkit\\references\\syntax.md`,
    },
  }

  const doCopy = async (key: string, value: string, label: string) => {
    const ok = await copySafe(value)
    if (ok) {
      setCopied(key)
      toast(`${label}已复制`, 'success')
      setTimeout(() => setCopied(cur => (cur === key ? '' : cur)), 2000)
    } else {
      toast('无法访问剪贴板，请手动选中复制', 'error')
    }
  }

  const activeClient = clientSnippets[clientTab]
  const activeShell = skillCommands[shellTab]

  return (
    <Card padding="lg" className="space-y-5">
      {/* 标题与能力亮点 */}
      <div className="space-y-2">
        <div className="flex items-center gap-2 flex-wrap">
          <Icon name="wand" size={16} className="text-[var(--accent-fg)]" />
          <h2 className="text-[14px] font-semibold text-[var(--ink-primary)]">
            AI Agent 接入中心（MCP v3 + Skill + 本地 Bridge）
          </h2>
          <Badge tone="accent">29 个 MCP 工具</Badge>
          <Badge tone="success">实时观摩 /live</Badge>
          <a
            href="/docs/mcp-setup"
            className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-fg)] hover:underline"
          >
            <Icon name="book-open" size={13} />
            <span>完整文档与 7 套提示词 →</span>
          </a>
        </div>
        <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">
          通过{' '}
          <code className="font-studio-mono px-1.5 py-0.5 rounded bg-[var(--surface-subtle)] text-[var(--ink-primary)]">
            {mcpUrl}
          </code>{' '}
          让 Antigravity、Codex CLI、Claude Code、Cursor 等 Agent 直接帮你创建、局部精修、多栏排版、上传头像、视觉控页并导出 PDF；每次操作都会自动返回免登录实时观摩链接，打开浏览器即可看着 Agent 一步步修改简历。
        </p>
      </div>

      {/* 四大核心能力速览 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {CAPABILITY_PILLS.map(item => (
          <div
            key={item.title}
            className="rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-canvas)] p-2.5 flex items-start gap-2.5"
          >
            <Icon name={item.icon} size={15} className="text-[var(--accent-fg)] mt-0.5" />
            <div className="min-w-0">
              <div className="text-xs font-semibold text-[var(--ink-primary)]">{item.title}</div>
              <div className="font-studio-mono text-[10.5px] text-[var(--ink-muted)] truncate mt-0.5">
                {item.desc}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* 个人 API / MCP 密钥签发区 */}
      <div className="space-y-3 pt-3 border-t border-[var(--border-default)]">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <h3 className="text-xs font-semibold text-[var(--ink-primary)]">
            第 1 步 · 生成个人 API / MCP 密钥（cvk_*）
          </h3>
          <span className="text-[11px] text-[var(--ink-muted)]">
            一把密钥同时解锁 MCP 与全部业务 REST API，完整密钥仅在创建时展示一次
          </span>
        </div>

        {!isAuthed ? (
          <div className="rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-subtle)] p-3 flex items-center justify-between gap-3 flex-wrap">
            <span className="text-xs text-[var(--ink-secondary)]">
              登录 Zalize 账号即可签发长期个人 <code className="font-studio-mono">cvk_*</code> 密钥并连接本地 AI Agent。
            </span>
            <Button variant="primary" size="sm" iconRight="arrow-right" onClick={onLogin}>
              登录生成密钥
            </Button>
          </div>
        ) : (
          <>
            <div className="flex gap-2 items-end flex-wrap">
              <Input
                aria-label="MCP 令牌名称"
                wrapperClassName="flex-1 min-w-[200px]"
                placeholder="令牌备注（如 Antigravity / Codex / Claude Code）"
                value={tokName}
                onChange={e => setTokName(e.target.value)}
              />
              <Button
                variant="primary"
                size="md"
                icon="plus"
                onClick={async () => {
                  try {
                    const res = await api.createMcpToken(tokName.trim() || '我的 Agent 令牌')
                    setCreatedToken(res.token)
                    setTokName('')
                    toast('已生成新的 Agent 密钥，下方客户端配置已自动填入', 'success')
                    onTokensChanged()
                  } catch (e: unknown) {
                    const msg = e instanceof Error ? e.message : String(e)
                    onError?.(msg)
                    toast(msg, 'error')
                  }
                }}
              >
                生成新密钥
              </Button>
            </div>

            {createdToken && (
              <Alert tone="success" title="新密钥已生成（关闭页面后无法再次查看完整密钥，下方配置已自动替换）">
                <div className="flex gap-2 items-center mt-2 flex-wrap">
                  <code className="flex-1 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-card)] px-2.5 py-1.5 font-studio-mono text-xs break-all text-[var(--ink-primary)]">
                    {createdToken}
                  </code>
                  <Button
                    variant="primary"
                    size="sm"
                    icon={copied === 'tok' ? 'check' : 'copy'}
                    onClick={() => void doCopy('tok', createdToken, '密钥')}
                  >
                    {copied === 'tok' ? '已复制' : '复制密钥'}
                  </Button>
                </div>
              </Alert>
            )}

            {tokens.length > 0 && (
              <div className="overflow-x-auto rounded-[var(--radius-md)] border border-[var(--border-default)]">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[var(--border-default)] bg-[var(--surface-subtle)] text-[var(--ink-secondary)]">
                      <th className="p-2.5 font-semibold">名称</th>
                      <th className="p-2.5 font-semibold">前缀</th>
                      <th className="p-2.5 font-semibold">最近使用</th>
                      <th className="p-2.5 font-semibold">创建时间</th>
                      <th className="p-2.5 font-semibold text-right">操作</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-default)]">
                    {tokens.map(t => (
                      <tr key={t.id}>
                        <td className="p-2.5 font-medium">{t.name}</td>
                        <td className="p-2.5 font-studio-mono text-[var(--ink-secondary)]">{t.prefix}…</td>
                        <td className="p-2.5 text-[var(--ink-secondary)]">
                          {t.lastUsedAt ? new Date(t.lastUsedAt).toLocaleString() : '未使用'}
                        </td>
                        <td className="p-2.5 text-[var(--ink-muted)]">
                          {new Date(t.createdAt).toLocaleDateString()}
                        </td>
                        <td className="p-2.5 text-right">
                          <button
                            type="button"
                            className="text-[var(--status-danger-fg)] hover:underline cursor-pointer"
                            onClick={async () => {
                              const ok = await confirm(
                                `确认吊销密钥「${t.name}」？使用该密钥的 Agent 与脚本将立即失去访问权限。`,
                                { title: '吊销密钥', danger: true },
                              )
                              if (!ok) return
                              try {
                                await api.deleteMcpToken(t.id)
                                toast('密钥已吊销')
                                onTokensChanged()
                              } catch (e: unknown) {
                                toast(`吊销失败：${e instanceof Error ? e.message : String(e)}`, 'error')
                              }
                            }}
                          >
                            吊销
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </div>

      {/* 第 2 步：多客户端一键配置 */}
      <div className="space-y-2.5 pt-3 border-t border-[var(--border-default)]">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <h3 className="text-xs font-semibold text-[var(--ink-primary)]">
            第 2 步 · 粘贴到你的 AI 客户端
          </h3>
          <Tabs
            size="sm"
            ariaLabel="AI 客户端配置格式"
            value={clientTab}
            onChange={setClientTab}
            options={[
              { value: 'antigravity', label: 'Antigravity' },
              { value: 'codex', label: 'Codex CLI' },
              { value: 'claude', label: 'Claude Code' },
              { value: 'cursor', label: 'Cursor / JSON' },
              { value: 'curl', label: 'REST API' },
            ]}
          />
        </div>

        <p className="text-[11.5px] text-[var(--ink-secondary)]">{activeClient.pathHint}</p>

        <div className="relative">
          <pre className="rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-canvas)] p-3 overflow-x-auto font-studio-mono text-[11px] leading-relaxed text-[var(--ink-primary)]">
            {activeClient.code}
          </pre>
          <div className="mt-2 flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              icon={copied === `client:${clientTab}` ? 'check' : 'copy'}
              onClick={() => void doCopy(`client:${clientTab}`, activeClient.code, '配置代码')}
            >
              {copied === `client:${clientTab}` ? '已复制' : '复制当前配置'}
            </Button>
          </div>
        </div>
      </div>

      {/* 第 3 步：一键安装 Agent Skill */}
      <div className="space-y-2.5 pt-3 border-t border-[var(--border-default)]">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="space-y-0.5">
            <h3 className="text-xs font-semibold text-[var(--ink-primary)]">
              第 3 步 · 安装 cvkit Agent Skill（强烈推荐）
            </h3>
            <p className="text-[11px] text-[var(--ink-muted)]">
              安装后 Agent 会自动掌握 29 个工具编排、CVMD 1.0 多栏/图标语法、插图水印与 1 页视觉控页闭环，并第一时间把实时观摩链接发给你。
            </p>
          </div>
          <Tabs
            size="sm"
            ariaLabel="Skill 安装命令行"
            value={shellTab}
            onChange={setShellTab}
            options={[
              { value: 'unix', label: 'macOS / Linux' },
              { value: 'powershell', label: 'PowerShell' },
            ]}
          />
        </div>

        <p className="text-[11px] text-[var(--ink-secondary)]">{activeShell.label}</p>
        <pre className="rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-canvas)] p-3 overflow-x-auto font-studio-mono text-[11px] leading-relaxed text-[var(--ink-primary)]">
          {activeShell.code}
        </pre>
        <div className="flex items-center gap-2 flex-wrap">
          <Button
            variant="secondary"
            size="sm"
            icon={copied === `skill:${shellTab}` ? 'check' : 'copy'}
            onClick={() => void doCopy(`skill:${shellTab}`, activeShell.code, 'Skill 安装命令')}
          >
            {copied === `skill:${shellTab}` ? '已复制命令' : '复制安装命令'}
          </Button>
          <a
            href="/skills/cvkit/SKILL.md"
            download="SKILL.md"
            className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--surface-card)] text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)] transition-colors"
          >
            <Icon name="download" size={13} />
            <span>下载 SKILL.md</span>
          </a>
          <a
            href="/skills/cvkit/references/syntax.md"
            download="syntax.md"
            className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--surface-card)] text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)] transition-colors"
          >
            <Icon name="book-open" size={14} />
            <span>下载排版语法手册</span>
          </a>
        </div>
      </div>

      {/* 第 4 步：本机 Agent Bridge（在网页编辑器里直接调度本机 Claude Code / Codex / OpenCode） */}
      <div className="space-y-3 pt-3 border-t border-[var(--border-default)]">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <Icon name="laptop" size={14} className="text-[var(--accent-fg)]" />
              <h3 className="text-[12px] font-semibold text-[var(--ink-primary)]">
                第 4 步 · 本机 Agent 桥接（网页端一键调度本地 Agent）
              </h3>
              <Badge tone={devices.length > 0 ? 'success' : 'neutral'}>
                {devices.length > 0 ? `${devices.length} 台在线` : '未连接'}
              </Badge>
            </div>
            <p className="text-[11px] text-[var(--ink-muted)]">
              出站 HTTPS 云中继（绕过 Chrome Local Network Access 拦截），默认仅放行 cvkit MCP 工具，绝不开放本地 Shell；吊销令牌即刻断连。
            </p>
          </div>
        </div>

        {devices.length > 0 && (
          <div className="space-y-1.5">
            {devices.map(d => (
              <div
                key={d.id}
                className="rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-subtle)]/60 px-3 py-2 flex items-center justify-between gap-2 flex-wrap"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-2 h-2 rounded-full bg-[var(--status-success-fg)] shrink-0" />
                  <span className="text-[12px] font-semibold text-[var(--ink-primary)] truncate">
                    {d.deviceName}
                  </span>
                  <Badge tone="accent">{d.runner}</Badge>
                  <Badge tone={d.mode === 'workspace-ro' ? 'warning' : 'success'}>
                    {d.mode === 'workspace-ro' ? `只读目录 ${d.workspaceLabel || ''}` : 'MCP 最小权限沙箱'}
                  </Badge>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-[var(--status-danger-fg)]"
                  onClick={async () => {
                    await api.bridgeDeleteDevice(d.id).catch(() => {})
                    setDevices(prev => prev.filter(x => x.id !== d.id))
                    toast(`已断开本机桥接「${d.deviceName}」`)
                  }}
                >
                  断开连接
                </Button>
              </div>
            ))}
          </div>
        )}

        <pre className="rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-canvas)] p-3 overflow-x-auto font-studio-mono text-[11px] leading-relaxed text-[var(--ink-primary)]">
          {shellTab === 'unix'
            ? `curl -fsSL "${origin}/skills/cvkit/cvkit-bridge.mjs" -o cvkit-bridge.mjs && \\\n  node cvkit-bridge.mjs --token "${tokenVal}" --runner claude`
            : `Invoke-WebRequest "${origin}/skills/cvkit/cvkit-bridge.mjs" -OutFile cvkit-bridge.mjs\nnode cvkit-bridge.mjs --token "${tokenVal}" --runner claude`}
        </pre>
        <div className="flex items-center gap-2 flex-wrap">
          <Button
            variant="secondary"
            size="sm"
            icon={copied === 'bridge:cmd' ? 'check' : 'terminal'}
            onClick={() =>
              void doCopy(
                'bridge:cmd',
                shellTab === 'unix'
                  ? `curl -fsSL "${origin}/skills/cvkit/cvkit-bridge.mjs" -o cvkit-bridge.mjs && node cvkit-bridge.mjs --token "${tokenVal}" --runner claude`
                  : `Invoke-WebRequest "${origin}/skills/cvkit/cvkit-bridge.mjs" -OutFile cvkit-bridge.mjs; node cvkit-bridge.mjs --token "${tokenVal}" --runner claude`,
                '本地桥接启动命令',
              )
            }
          >
            {copied === 'bridge:cmd' ? '已复制命令' : '复制桥接启动命令'}
          </Button>
          <a
            href="/skills/cvkit/cvkit-bridge.mjs"
            download="cvkit-bridge.mjs"
            className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-[var(--radius-md)] border border-[var(--border-control)] bg-[var(--surface-subtle)] text-[12px] font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-hover)] transition-colors"
          >
            <Icon name="download" size={14} />
            <span>下载 cvkit-bridge.mjs</span>
          </a>
        </div>
      </div>
    </Card>
  )
}
