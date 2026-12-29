// AI Agent 一键接入中心：自动签发真实 cvk_* 密钥 + 一句话全自动安装 + Cursor/VS Code 协议一键唤起 + 全客户端 1 行接入 + 本机 Bridge 管理
import { useEffect, useState } from 'react'
import { resolveBrandOrigin } from '../../../../shared/brand'
import type { BridgeDevice } from '../../../../shared/types'
import { useFeedback } from '../../components/Feedback'
import { api } from '../../core/api/client'
import { useI18n } from '../../core/i18n'
import { Badge, Button, Card, Icon, Tabs } from '../../design-system'
import {
  buildClaudeCliCmd,
  buildCodexTomlBlock,
  buildCursorDeepLink,
  buildMcpJson,
  buildOneSentencePrompt,
  buildRestCurlSnippet,
  buildTerminalSetupCmd,
  buildVsCodeDeepLink,
  copyTextReliable,
  detectDefaultShell,
  downloadMcpJsonFile,
  ensureAutoMcpToken,
  getCachedSessionToken,
  type ShellKind,
} from './agentOneClick'

type RawClientTab = 'antigravity' | 'codex' | 'claude' | 'cursor' | 'curl'

export function QuickAgentConnectBar({
  isAuthed,
  onLogin,
  onTokenMinted,
  compact = false,
}: {
  isAuthed: boolean
  onLogin: () => void
  onTokenMinted?: (tok: string) => void
  compact?: boolean
}) {
  const { toast } = useFeedback()
  const { locale } = useI18n()
  const isEn = locale !== 'zh' && locale !== 'zh-TW'
  const origin = resolveBrandOrigin(typeof location !== 'undefined' ? location.origin : '')
  const [token, setToken] = useState(getCachedSessionToken)
  const [shell, setShell] = useState<ShellKind>(detectDefaultShell)
  const [busyKey, setBusyKey] = useState('')
  const [copiedKey, setCopiedKey] = useState('')

  const markCopied = (key: string, label: string) => {
    setCopiedKey(key)
    toast(`${label}已就绪`, 'success')
    setTimeout(() => setCopiedKey(cur => (cur === key ? '' : cur)), 2200)
  }

  const withRealToken = async (key: string, fn: (tok: string) => Promise<void> | void) => {
    if (!isAuthed) {
      toast(
        isEn
          ? 'Please sign in first to auto-provision your personal MCP token.'
          : '请先登录账号，系统将自动签发专属接入密钥',
        'info',
      )
      onLogin()
      return
    }
    setBusyKey(key)
    try {
      const { token: tok, freshlyMinted } = await ensureAutoMcpToken(token, '一键接入令牌')
      if (tok !== token) setToken(tok)
      if (freshlyMinted) onTokenMinted?.(tok)
      await fn(tok)
    } catch (e: unknown) {
      toast(e instanceof Error ? e.message : String(e), 'error')
    } finally {
      setBusyKey('')
    }
  }

  return (
    <div className="rounded-[var(--radius-xl)] border border-[var(--border-default)] bg-[var(--surface-sky)] p-4 space-y-3">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-1.5 flex-wrap">
          <Icon name="sparkles" size={15} className="text-[var(--accent-fg)]" />
          <span className="text-xs font-semibold text-[var(--ink-primary)]">
            {isEn
              ? '1-Click Agent Setup (auto-mints real key · zero manual config)'
              : '一键零门槛接入（自动签发真实密钥 · 免手工改配置）'}
          </span>
          <Badge tone="accent">{isEn ? '48 Private + 4 Public MCP' : '48 私有 + 4 公开 MCP'}</Badge>
          {token && (
            <Badge tone="success">
              {isEn ? `Key Ready ${token.slice(0, 8)}…` : `密钥已就绪 ${token.slice(0, 8)}…`}
            </Badge>
          )}
        </div>
        {!compact && (
          <Tabs
            size="sm"
            ariaLabel="系统终端类型"
            value={shell}
            onChange={setShell}
            options={[
              { value: 'unix', label: 'macOS / Linux' },
              { value: 'powershell', label: 'PowerShell' },
            ]}
          />
        )}
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        <Button
          variant="primary"
          size="sm"
          icon={copiedKey === 'prompt' ? 'check' : 'sparkles'}
          loading={busyKey === 'prompt'}
          onClick={() =>
            void withRealToken('prompt', async tok => {
              const ok = await copyTextReliable(buildOneSentencePrompt(origin, tok, locale))
              if (ok) markCopied('prompt', '一句话自动安装指令（发给任意 AI Agent 即可）')
              else toast('复制被浏览器阻止，请重试', 'error')
            })
          }
        >
          {copiedKey === 'prompt' ? '已复制！直接发给你的 Agent' : '一键复制「一句话自动接入」'}
        </Button>

        <Button
          variant="secondary"
          size="sm"
          icon="external-link"
          loading={busyKey === 'cursor'}
          onClick={() =>
            void withRealToken('cursor', tok => {
              window.location.href = buildCursorDeepLink(origin, tok)
              markCopied('cursor', 'Cursor 一键安装唤起')
            })
          }
        >
          一键唤起 Cursor
        </Button>

        <Button
          variant="secondary"
          size="sm"
          icon="external-link"
          loading={busyKey === 'vscode'}
          onClick={() =>
            void withRealToken('vscode', tok => {
              window.location.href = buildVsCodeDeepLink(origin, tok)
              markCopied('vscode', 'VS Code MCP 安装唤起')
            })
          }
        >
          一键唤起 VS Code
        </Button>

        <Button
          variant="secondary"
          size="sm"
          icon={copiedKey === 'claude' ? 'check' : 'terminal'}
          loading={busyKey === 'claude'}
          onClick={() =>
            void withRealToken('claude', async tok => {
              const ok = await copyTextReliable(buildClaudeCliCmd(origin, tok))
              if (ok) markCopied('claude', 'Claude Code 一键命令')
            })
          }
        >
          {copiedKey === 'claude' ? '已复制 Claude 命令' : '一键接入 Claude Code'}
        </Button>

        <Button
          variant="secondary"
          size="sm"
          icon={copiedKey === 'term' ? 'check' : 'terminal'}
          loading={busyKey === 'term'}
          onClick={() =>
            void withRealToken('term', async tok => {
              const ok = await copyTextReliable(buildTerminalSetupCmd(origin, tok, shell, false))
              if (ok) markCopied('term', '全客户端 1 行安装命令')
            })
          }
        >
          {copiedKey === 'term' ? '已复制 1 行脚本' : '1 行终端全自动安装'}
        </Button>
      </div>
    </div>
  )
}

export default function AgentIntegrationHub({
  isAuthed,
  tokenCount,
  onTokensChanged,
  onGoSecurityTab,
  onLogin,
  onError,
}: {
  isAuthed: boolean
  tokenCount: number
  onTokensChanged: () => void
  onGoSecurityTab?: () => void
  onLogin: () => void
  onError?: (msg: string) => void
}) {
  const { toast } = useFeedback()
  const { locale } = useI18n()
  const isEn = locale !== 'zh' && locale !== 'zh-TW'
  const [sessionToken, setSessionToken] = useState(getCachedSessionToken)
  const [shellTab, setShellTab] = useState<ShellKind>(detectDefaultShell)
  const [rawTab, setRawTab] = useState<RawClientTab>('antigravity')
  const [showAdvanced, setShowAdvanced] = useState(false)
  const [busyKey, setBusyKey] = useState('')
  const [copiedKey, setCopiedKey] = useState('')
  const [devices, setDevices] = useState<BridgeDevice[]>([])

  useEffect(() => {
    if (!isAuthed) {
      setDevices([])
      return
    }
    api.bridgeDevices().then(setDevices).catch(() => {})
  }, [isAuthed, tokenCount])

  const origin = resolveBrandOrigin(typeof location !== 'undefined' ? location.origin : '')
  const tokenDisplay = sessionToken || (isEn ? 'cvk_click_any_1click_button_to_auto_mint' : 'cvk_点击任意一键按钮自动签发')

  const runAction = async (key: string, fn: (tok: string) => Promise<void> | void) => {
    if (!isAuthed) {
      toast(
        isEn
          ? 'Please sign in first to auto-provision your personal MCP token.'
          : '请先登录账号，系统将自动签发专属接入密钥',
        'info',
      )
      onLogin()
      return
    }
    setBusyKey(key)
    try {
      const { token, freshlyMinted } = await ensureAutoMcpToken(sessionToken, '一键自动接入')
      if (token !== sessionToken) setSessionToken(token)
      if (freshlyMinted) onTokensChanged()
      await fn(token)
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e)
      onError?.(msg)
      toast(msg, 'error')
    } finally {
      setBusyKey('')
    }
  }

  const copyWithFeedback = async (key: string, text: string, label: string) => {
    const ok = await copyTextReliable(text)
    if (ok) {
      setCopiedKey(key)
      toast(`${label}已复制`, 'success')
      setTimeout(() => setCopiedKey(cur => (cur === key ? '' : cur)), 2200)
    } else {
      toast('无法访问剪贴板，请重试或展开下方高级配置', 'error')
    }
  }

  const rawCodeByTab: Record<RawClientTab, { hint: string; code: string }> = {
    antigravity: {
      hint: '~/.gemini/config/mcp_config.json（支持 Streamable HTTP MCP + 原生读取 SKILL.md）',
      code: buildMcpJson(origin, tokenDisplay, 'serverUrl'),
    },
    codex: {
      hint: '~/.codex/config.toml（重启 Codex 即可自动加载全部 48 个简历、大简历母库、BibTeX、职业情报与投递追踪工具）',
      code: buildCodexTomlBlock(origin, tokenDisplay),
    },
    claude: {
      hint: 'Claude Code 终端一行命令',
      code: buildClaudeCliCmd(origin, tokenDisplay),
    },
    cursor: {
      hint: 'Cursor / Windsurf / 通用 MCP 客户端（mcp.json）',
      code: buildMcpJson(origin, tokenDisplay, 'url'),
    },
    curl: {
      hint: 'Open REST API（同一把 cvk_* 密钥同时解锁全部简历业务接口与云端导出）',
      code: buildRestCurlSnippet(origin, tokenDisplay, locale),
    },
  }

  return (
    <div className="space-y-4">
      {/* 1. 主推荐：一句话免终端全自动接入 */}
      <Card variant="sky" padding="lg" className="space-y-3.5">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <Icon name="sparkles" size={16} className="text-[var(--accent-fg)]" />
              <h2 className="text-[14px] font-semibold text-[var(--ink-primary)]">
                最简单 · 一句话全自动接入（免开终端、免改配置）
              </h2>
              <Badge tone="accent">48 工具 + 4 公开工具 + 10 份专家手册</Badge>
              {sessionToken && <Badge tone="success">密钥已自动就绪</Badge>}
            </div>
            <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">
              点击复制后直接发给 Antigravity、Codex、Claude Code、Cursor 或 Windsurf，Agent 会自动完成 MCP 配置、下载 10 份全场景简历 Playbook 并自检连通性。
            </p>
          </div>
          <a
            href="/docs/mcp-setup"
            className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-fg)] hover:underline shrink-0"
          >
            <Icon name="book-open" size={13} />
            <span>查看完整文档 →</span>
          </a>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Button
            variant="primary"
            size="md"
            icon={copiedKey === 'one-sentence' ? 'check' : 'sparkles'}
            loading={busyKey === 'one-sentence'}
            onClick={() =>
              void runAction('one-sentence', tok =>
                copyWithFeedback('one-sentence', buildOneSentencePrompt(origin, tok, locale), isEn ? '1-Line Auto-Setup Prompt' : '一句话自动安装指令'),
              )
            }
          >
            {copiedKey === 'one-sentence' ? '已复制！直接粘贴发给你的 AI Agent' : '一键复制「一句话自动安装」'}
          </Button>
          <Button
            variant="secondary"
            size="md"
            icon={copiedKey === 'setup-all' ? 'check' : 'terminal'}
            loading={busyKey === 'setup-all'}
            onClick={() =>
              void runAction('setup-all', tok =>
                copyWithFeedback(
                  'setup-all',
                  buildTerminalSetupCmd(origin, tok, shellTab, false),
                  '全客户端 1 行自动安装命令',
                ),
              )
            }
          >
            {copiedKey === 'setup-all' ? '已复制 1 行安装命令' : '复制 1 行终端全自动安装'}
          </Button>
          <div className="ml-auto">
            <Tabs
              size="sm"
              ariaLabel="选择终端系统"
              value={shellTab}
              onChange={setShellTab}
              options={[
                { value: 'unix', label: 'macOS / Linux' },
                { value: 'powershell', label: 'Windows' },
              ]}
            />
          </div>
        </div>
      </Card>

      {/* 2. 主流客户端一键直连矩阵（每个客户端 1 键直达，自动带入真实密钥） */}
      <Card padding="lg" className="space-y-3.5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div>
            <h3 className="text-[13.5px] font-semibold text-[var(--ink-primary)]">主流 AI 客户端一键直连</h3>
            <p className="text-xs text-[var(--ink-muted)] mt-0.5">
              点击任意客户端自动签发并填入你的专属密钥，零占位符、即点即用。
            </p>
          </div>
          {onGoSecurityTab && isAuthed && (
            <Button variant="ghost" size="sm" icon="key" onClick={onGoSecurityTab}>
              管理我的密钥（{tokenCount}）
            </Button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {/* Cursor 协议一键唤起 */}
          <div className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] p-3.5 flex flex-col justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[var(--ink-primary)]">Cursor</span>
                <Badge tone="accent">协议唤起</Badge>
              </div>
              <p className="text-[11px] text-[var(--ink-muted)]">直接拉起 Cursor 客户端并预填 MCP，点 Install 即完成。</p>
            </div>
            <div className="flex items-center gap-1.5">
              <Button
                variant="primary"
                size="sm"
                icon="external-link"
                className="flex-1"
                loading={busyKey === 'cursor-deep'}
                onClick={() =>
                  void runAction('cursor-deep', tok => {
                    window.location.href = buildCursorDeepLink(origin, tok)
                    toast('已唤起 Cursor 安装弹窗，点击确认即可接入', 'success')
                  })
                }
              >
                一键安装到 Cursor
              </Button>
              <Button
                variant="secondary"
                size="sm"
                icon={copiedKey === 'cursor-json' ? 'check' : 'copy'}
                loading={busyKey === 'cursor-json'}
                onClick={() =>
                  void runAction('cursor-json', tok =>
                    copyWithFeedback('cursor-json', buildMcpJson(origin, tok, 'url'), 'Cursor JSON 配置'),
                  )
                }
              >
                JSON
              </Button>
            </div>
          </div>

          {/* VS Code 协议一键唤起 */}
          <div className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] p-3.5 flex flex-col justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[var(--ink-primary)]">VS Code / Copilot</span>
                <Badge tone="accent">协议唤起</Badge>
              </div>
              <p className="text-[11px] text-[var(--ink-muted)]">通过官方 <code className="font-studio-mono px-1 rounded bg-[var(--surface-subtle)]">vscode:mcp/install</code> 协议一键写入工作区。</p>
            </div>
            <div className="flex items-center gap-1.5">
              <Button
                variant="primary"
                size="sm"
                icon="external-link"
                className="flex-1"
                loading={busyKey === 'vscode-deep'}
                onClick={() =>
                  void runAction('vscode-deep', tok => {
                    window.location.href = buildVsCodeDeepLink(origin, tok)
                    toast('已唤起 VS Code MCP 安装弹窗', 'success')
                  })
                }
              >
                一键安装到 VS Code
              </Button>
              <Button
                variant="secondary"
                size="sm"
                icon="download"
                loading={busyKey === 'dl-json'}
                onClick={() =>
                  void runAction('dl-json', tok => {
                    downloadMcpJsonFile(origin, tok, 'cvkit-mcp.json', 'url')
                    toast('已下载含真实密钥的 cvkit-mcp.json', 'success')
                  })
                }
              >
                下载
              </Button>
            </div>
          </div>

          {/* Claude Code */}
          <div className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] p-3.5 flex flex-col justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[var(--ink-primary)]">Claude Code</span>
                <Badge tone="neutral">1 行命令</Badge>
              </div>
              <p className="text-[11px] text-[var(--ink-muted)]">原生远程 HTTP MCP，终端执行 1 行即刻发现 48 私有工具（另提供零鉴权公开 MCP：/api/mcp/public）。</p>
            </div>
            <Button
              variant="secondary"
              size="sm"
              icon={copiedKey === 'claude-cli' ? 'check' : 'terminal'}
              loading={busyKey === 'claude-cli'}
              onClick={() =>
                void runAction('claude-cli', tok =>
                  copyWithFeedback('claude-cli', buildClaudeCliCmd(origin, tok), 'Claude Code 接入命令'),
                )
              }
            >
              {copiedKey === 'claude-cli' ? '已复制，去终端粘贴执行' : '一键复制 claude mcp add'}
            </Button>
          </div>

          {/* Antigravity */}
          <div className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] p-3.5 flex flex-col justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[var(--ink-primary)]">Antigravity</span>
                <Badge tone="neutral">MCP + Skill</Badge>
              </div>
              <p className="text-[11px] text-[var(--ink-muted)]">自动写入 <code className="font-studio-mono px-1 rounded bg-[var(--surface-subtle)]">mcp_config.json</code> 并同步 10 份简历专家 Playbook。</p>
            </div>
            <div className="flex items-center gap-1.5">
              <Button
                variant="secondary"
                size="sm"
                icon={copiedKey === 'agy-cmd' ? 'check' : 'terminal'}
                className="flex-1"
                loading={busyKey === 'agy-cmd'}
                onClick={() =>
                  void runAction('agy-cmd', tok =>
                    copyWithFeedback(
                      'agy-cmd',
                      buildTerminalSetupCmd(origin, tok, shellTab, false),
                      'Antigravity 自动写入命令',
                    ),
                  )
                }
              >
                {copiedKey === 'agy-cmd' ? '已复制自动脚本' : '1 行自动写入配置'}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                icon={copiedKey === 'agy-json' ? 'check' : 'copy'}
                loading={busyKey === 'agy-json'}
                onClick={() =>
                  void runAction('agy-json', tok =>
                    copyWithFeedback('agy-json', buildMcpJson(origin, tok, 'serverUrl'), 'Antigravity JSON'),
                  )
                }
              >
                JSON
              </Button>
            </div>
          </div>

          {/* Codex CLI */}
          <div className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] p-3.5 flex flex-col justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[var(--ink-primary)]">Codex CLI</span>
                <Badge tone="neutral">TOML 自动写入</Badge>
              </div>
              <p className="text-[11px] text-[var(--ink-muted)]">自动合并写入 <code className="font-studio-mono px-1 rounded bg-[var(--surface-subtle)]">~/.codex/config.toml</code> 与全局 Skill 目录。</p>
            </div>
            <div className="flex items-center gap-1.5">
              <Button
                variant="secondary"
                size="sm"
                icon={copiedKey === 'codex-cmd' ? 'check' : 'terminal'}
                className="flex-1"
                loading={busyKey === 'codex-cmd'}
                onClick={() =>
                  void runAction('codex-cmd', tok =>
                    copyWithFeedback(
                      'codex-cmd',
                      buildTerminalSetupCmd(origin, tok, shellTab, false),
                      'Codex 自动写入命令',
                    ),
                  )
                }
              >
                {copiedKey === 'codex-cmd' ? '已复制自动脚本' : '1 行自动写入配置'}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                icon={copiedKey === 'codex-toml' ? 'check' : 'copy'}
                loading={busyKey === 'codex-toml'}
                onClick={() =>
                  void runAction('codex-toml', tok =>
                    copyWithFeedback('codex-toml', buildCodexTomlBlock(origin, tok), 'Codex TOML 片段'),
                  )
                }
              >
                TOML
              </Button>
            </div>
          </div>

          {/* Open REST API / 通用脚本 */}
          <div className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] p-3.5 flex flex-col justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[var(--ink-primary)]">Open REST API</span>
                <Badge tone="neutral">CI / 自定义脚本</Badge>
              </div>
              <p className="text-[11px] text-[var(--ink-muted)]">同一把密钥直调全部简历创建、改写、观摩与 PDF 导出 API。</p>
            </div>
            <Button
              variant="secondary"
              size="sm"
              icon={copiedKey === 'rest-curl' ? 'check' : 'code'}
              loading={busyKey === 'rest-curl'}
              onClick={() =>
                void runAction('rest-curl', tok =>
                  copyWithFeedback('rest-curl', buildRestCurlSnippet(origin, tok, locale), isEn ? 'REST API curl example' : 'REST API curl 示例'),
                )
              }
            >
              {copiedKey === 'rest-curl' ? '已复制 curl 示例' : '一键复制带密钥 curl'}
            </Button>
          </div>
        </div>
      </Card>

      {/* 3. 网页直控本机 Agent（Bridge 桥接） */}
      <Card padding="lg" className="space-y-3">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <Icon name="laptop" size={15} className="text-[var(--accent-fg)]" />
              <h3 className="text-[13.5px] font-semibold text-[var(--ink-primary)]">
                网页直控本机 Agent（Bridge 桥接）
              </h3>
              <Badge tone={devices.length > 0 ? 'success' : 'neutral'}>
                {devices.length > 0 ? `${devices.length} 台设备在线` : '未连接'}
              </Badge>
            </div>
            <p className="text-xs text-[var(--ink-secondary)]">
              运行 1 行命令后，即可在网页编辑器右侧「本地 Agent」直接调度本机 Claude Code / Codex / OpenCode 改画布，默认最小权限沙箱。
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <Button
              variant="primary"
              size="sm"
              icon={copiedKey === 'bridge-run' ? 'check' : 'terminal'}
              loading={busyKey === 'bridge-run'}
              onClick={() =>
                void runAction('bridge-run', tok =>
                  copyWithFeedback(
                    'bridge-run',
                    buildTerminalSetupCmd(origin, tok, shellTab, true),
                    '本地 Bridge 一键启动命令',
                  ),
                )
              }
            >
              {copiedKey === 'bridge-run' ? '已复制启动命令' : '一键复制 Bridge 启动命令'}
            </Button>
            <a
              href="/skills/cvkit/cvkit-bridge.mjs"
              download="cvkit-bridge.mjs"
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-card)] text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)] transition-colors"
            >
              <Icon name="download" size={13} />
              <span>下载脚本</span>
            </a>
          </div>
        </div>

        {devices.length > 0 && (
          <div className="space-y-1.5 pt-1">
            {devices.map(d => (
              <div
                key={d.id}
                className="rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-subtle)]/60 px-3 py-2 flex items-center justify-between gap-2 flex-wrap"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-2 h-2 rounded-full bg-[var(--status-success-fg)] shrink-0" />
                  <span className="text-xs font-semibold text-[var(--ink-primary)] truncate">{d.deviceName}</span>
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
      </Card>

      {/* 4. 可折叠高级区：原始配置片段与 Skill 离线下载（默认收起，保持页面清爽） */}
      <Card padding="md" className="space-y-3">
        <button
          type="button"
          aria-expanded={showAdvanced}
          onClick={() => setShowAdvanced(v => !v)}
          className="w-full flex items-center justify-between gap-2 text-left cursor-pointer"
        >
          <div className="flex items-center gap-2">
            <Icon name="code" size={14} className="text-[var(--ink-secondary)]" />
            <span className="text-xs font-semibold text-[var(--ink-primary)]">
              高级选项：查看各客户端原始配置与离线下载 Skill 文件
            </span>
          </div>
          <Icon name={showAdvanced ? 'chevron-up' : 'chevron-down'} size={14} className="text-[var(--ink-muted)]" />
        </button>

        {showAdvanced && (
          <div className="space-y-3 pt-2 border-t border-[var(--border-default)]">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <Tabs
                size="sm"
                ariaLabel="查看原始配置格式"
                value={rawTab}
                onChange={setRawTab}
                options={[
                  { value: 'antigravity', label: 'Antigravity' },
                  { value: 'codex', label: 'Codex CLI' },
                  { value: 'claude', label: 'Claude Code' },
                  { value: 'cursor', label: 'Cursor / JSON' },
                  { value: 'curl', label: 'REST API' },
                ]}
              />
              <div className="flex items-center gap-2">
                <a
                  href="/skills/cvkit/SKILL.md"
                  download="SKILL.md"
                  className="inline-flex items-center gap-1 h-8 px-3 rounded-full border border-[var(--border-default)] bg-[var(--surface-card)] text-[11.5px] font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)] transition-colors"
                >
                  <Icon name="download" size={12} />
                  <span>SKILL.md</span>
                </a>
                <a
                  href="/skills/cvkit/references/syntax.md"
                  download="syntax.md"
                  className="inline-flex items-center gap-1 h-8 px-3 rounded-full border border-[var(--border-default)] bg-[var(--surface-card)] text-[11.5px] font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)] transition-colors"
                >
                  <Icon name="book-open" size={12} />
                  <span>syntax.md</span>
                </a>
              </div>
            </div>

            <p className="text-[11px] text-[var(--ink-muted)]">{rawCodeByTab[rawTab].hint}</p>
            <pre className="rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-canvas)] p-3 overflow-x-auto font-studio-mono text-[11px] leading-relaxed text-[var(--ink-primary)]">
              {rawCodeByTab[rawTab].code}
            </pre>
            <Button
              variant="secondary"
              size="sm"
              icon={copiedKey === `raw:${rawTab}` ? 'check' : 'copy'}
              loading={busyKey === `raw:${rawTab}`}
              onClick={() =>
                void runAction(`raw:${rawTab}`, tok => {
                  const freshCode =
                    rawTab === 'antigravity'
                      ? buildMcpJson(origin, tok, 'serverUrl')
                      : rawTab === 'codex'
                        ? buildCodexTomlBlock(origin, tok)
                        : rawTab === 'claude'
                          ? buildClaudeCliCmd(origin, tok)
                          : rawTab === 'cursor'
                            ? buildMcpJson(origin, tok, 'url')
                            : buildRestCurlSnippet(origin, tok, locale)
                  return copyWithFeedback(`raw:${rawTab}`, freshCode, '带真实密钥的配置代码')
                })
              }
            >
              {copiedKey === `raw:${rawTab}` ? '已复制' : '一键复制当前配置（自动填入真实密钥）'}
            </Button>
          </div>
        )}
      </Card>
    </div>
  )
}
