import { describe, expect, it } from 'vitest'
import {
  buildClaudeCliCmd,
  buildCodexTomlBlock,
  buildCursorDeepLink,
  buildMcpJson,
  buildOneSentencePrompt,
  buildTerminalSetupCmd,
  buildVsCodeDeepLink,
} from './agentOneClick'

describe('agentOneClick helpers', () => {
  const origin = 'https://codecv.zalize.com'
  const token = 'cvk_0123456789abcdef0123456789abcdef0123456789abcdef'

  it('builds valid Cursor and VS Code protocol deep links containing real token and endpoint', () => {
    const cursorUrl = buildCursorDeepLink(origin, token)
    expect(cursorUrl.startsWith('cursor://anysphere.cursor-deeplink/mcp/install?name=cvkit&config=')).toBe(true)
    const encodedCfg = cursorUrl.split('config=')[1]
    const decoded = JSON.parse(atob(decodeURIComponent(encodedCfg)))
    expect(decoded.url).toBe('https://codecv.zalize.com/api/mcp')
    expect(decoded.headers.Authorization).toBe(`Bearer ${token}`)

    const vscodeUrl = buildVsCodeDeepLink(origin, token)
    expect(vscodeUrl.startsWith('vscode:mcp/install?')).toBe(true)
    const vsDecoded = JSON.parse(decodeURIComponent(vscodeUrl.slice('vscode:mcp/install?'.length)))
    expect(vsDecoded.name).toBe('cvkit')
    expect(vsDecoded.type).toBe('http')
    expect(vsDecoded.url).toBe('https://codecv.zalize.com/api/mcp')
    expect(vsDecoded.headers.Authorization).toBe(`Bearer ${token}`)
  })

  it('builds one-sentence prompt, Claude CLI, Codex TOML, MCP JSON, and Unix/PowerShell setup commands cleanly', () => {
    expect(buildOneSentencePrompt(origin, token)).toContain(`${origin}/install.md`)
    expect(buildOneSentencePrompt(origin, token)).toContain(token)
    expect(buildOneSentencePrompt(origin, token)).toContain('48 私有工具')

    expect(buildClaudeCliCmd(origin, token)).toContain('claude mcp add --scope user --transport http cvkit')
    expect(buildClaudeCliCmd(origin, token)).toContain(token)

    expect(buildCodexTomlBlock(origin, token)).toContain('[mcp_servers.cvkit]')
    expect(buildCodexTomlBlock(origin, token)).toContain(token)

    const agyJson = JSON.parse(buildMcpJson(origin, token, 'serverUrl'))
    expect(agyJson.mcpServers.cvkit.serverUrl).toBe(`${origin}/api/mcp`)

    expect(buildTerminalSetupCmd(origin, token, 'unix', false)).toContain('setup.sh')
    expect(buildTerminalSetupCmd(origin, token, 'unix', true)).toContain('--bridge')
    expect(buildTerminalSetupCmd(origin, token, 'powershell', true)).toContain('-Bridge')
  })
})
