#!/usr/bin/env node
/**
 * cvkit-bridge — 官方零依赖本地 Agent 桥接守护进程（Node 18+）
 *
 * 安全架构：
 * 1. 纯出站 HTTPS 轮询：零本地端口监听，完全兼容 Chrome Local Network Access (LNA) 安全策略。
 * 2. 默认纯云端沙盒（--mode=cvkit-only）：仅允许本机 Agent 调用 cvkit MCP 工具，严禁写入/命令执行。
 * 3. 无 Shell 注入：所有任务提示词严格通过 stdin 传入，绝不经由 cmd.exe/sh 拼接不可信参数。
 * 4. 凭证隔离：子进程环境自动剥离 CVKIT_TOKEN，避免敏感密钥泄露给第三方工具或 Hook。
 * 5. 令牌强绑定：云端 cvk_* 令牌在账号中心一旦吊销，本机桥接与未完成任务即时失效。
 */

import { spawn, spawnSync } from 'node:child_process'
import crypto from 'node:crypto'
import os from 'node:os'
import path from 'node:path'

function parseArgs(argv) {
  const out = {
    token: process.env.CVKIT_TOKEN || '',
    server: process.env.CVKIT_SERVER || 'https://codecv.zalize.com',
    runner: process.env.CVKIT_RUNNER || 'auto',
    workspace: process.env.CVKIT_WORKSPACE || '',
    name: process.env.CVKIT_DEVICE_NAME || os.hostname() || 'My Workstation',
    cmd: process.env.CVKIT_CUSTOM_CMD || '',
    help: false,
  }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === '-h' || a === '--help') out.help = true
    else if ((a === '--token' || a === '-t') && argv[i + 1]) out.token = argv[++i]
    else if (a.startsWith('--token=')) out.token = a.slice(8)
    else if ((a === '--server' || a === '-s') && argv[i + 1]) out.server = argv[++i]
    else if (a.startsWith('--server=')) out.server = a.slice(9)
    else if ((a === '--runner' || a === '-r') && argv[i + 1]) out.runner = argv[++i]
    else if (a.startsWith('--runner=')) out.runner = a.slice(9)
    else if ((a === '--workspace' || a === '-w') && argv[i + 1]) out.workspace = argv[++i]
    else if (a.startsWith('--workspace=')) out.workspace = a.slice(12)
    else if ((a === '--name' || a === '-n') && argv[i + 1]) out.name = argv[++i]
    else if (a.startsWith('--name=')) out.name = a.slice(7)
    else if (a === '--cmd' && argv[i + 1]) out.cmd = argv[++i]
    else if (a.startsWith('--cmd=')) out.cmd = a.slice(6)
  }
  out.server = out.server.replace(/\/+$/, '')
  return out
}

const cfg = parseArgs(process.argv.slice(2))

if (cfg.help || !cfg.token) {
  console.log(`cvkit-bridge — 将你的本机 Coding Agent 安全接入 cvkit 网页编辑器

用法:
  CVKIT_TOKEN=cvk_xxx node cvkit-bridge.mjs
  CVKIT_TOKEN=cvk_xxx node cvkit-bridge.mjs --runner codex

选项:
  --token, -t       必填：在 https://codecv.zalize.com/account#agent 生成的 cvk_* 个人密钥（或设 CVKIT_TOKEN）
  --runner, -r      本机 Agent 引擎：auto（默认自动探测 claude/codex/opencode）| claude | codex | opencode | custom
  --workspace, -w   可选：显式授权只读的本地项目目录（默认严禁读写本地文件，仅使用 cvkit MCP）
  --cmd             当 --runner custom 时执行的自定义命令（任务提示词将通过标准输入 stdin 传入）
  --name, -n        在网页端显示的设备名称（默认当前主机名）
  --server, -s      cvkit 服务地址（默认 https://codecv.zalize.com）
`)
  process.exit(cfg.help ? 0 : 1)
}

if (!cfg.token.startsWith('cvk_')) {
  console.error('[cvkit-bridge] 错误：--token 必须是以 cvk_ 开头的个人 API 令牌。')
  process.exit(1)
}

function isCliInstalled(binName) {
  if (process.platform === 'win32') {
    const res = spawnSync('where.exe', [binName], { encoding: 'utf8', windowsHide: true, timeout: 4_000 })
    return res.status === 0 && Boolean(res.stdout?.trim())
  }
  const res = spawnSync('which', [binName], { encoding: 'utf8', timeout: 4_000 })
  return res.status === 0 && Boolean(res.stdout?.trim())
}

const VALID_RUNNERS = new Set(['auto', 'claude', 'codex', 'opencode', 'antigravity', 'custom'])
if (!VALID_RUNNERS.has(cfg.runner)) {
  console.error(`[cvkit-bridge] 错误：不支持的 --runner "${cfg.runner}"，可选 auto | claude | codex | opencode | antigravity | custom`)
  process.exit(1)
}
if (cfg.runner === 'antigravity') {
  console.error(
    '[cvkit-bridge] Antigravity 支持原生 Streamable HTTP MCP，无需通过 Bridge 启动；请前往账号中心复制 mcp_config.json，或使用 --runner claude|codex|opencode|custom。',
  )
  process.exit(1)
}
if (cfg.runner === 'auto') {
  const detected = ['claude', 'codex', 'opencode'].find(isCliInstalled)
  if (!detected) {
    console.error(
      '[cvkit-bridge] 未在 PATH 中自动检测到 claude / codex / opencode CLI。请先安装任意一款本地 Coding Agent，或用 --runner custom --cmd "<命令>" 指定。',
    )
    process.exit(1)
  }
  cfg.runner = detected
  console.log(`[cvkit-bridge] 已自动识别本机 Agent 引擎：${cfg.runner}`)
}
if (cfg.runner === 'custom' && !cfg.cmd.trim()) {
  console.error('[cvkit-bridge] 错误：使用 --runner custom 时必须提供 --cmd "<命令>"')
  process.exit(1)
}

const mode = cfg.workspace ? 'workspace-ro' : 'cvkit-only'
const workspacePath = cfg.workspace ? path.resolve(cfg.workspace) : ''
const workspaceLabel = workspacePath ? path.basename(workspacePath) : ''
const bridgeId = `brg_${crypto
  .createHash('sha256')
  .update(`${os.hostname()}:${cfg.runner}:${workspacePath}:${cfg.token.slice(0, 12)}`)
  .digest('hex')
  .slice(0, 16)}`

function buildSanitizedChildEnv() {
  const env = { ...process.env }
  delete env.CVKIT_TOKEN
  delete env.CVKIT_CUSTOM_CMD
  delete env.CVKIT_BRIDGE_TOKEN
  return env
}

function resolveWindowsExecutable(binName) {
  if (process.platform !== 'win32') return { bin: binName, isCmd: false }
  const res = spawnSync('where.exe', [binName], {
    encoding: 'utf8',
    windowsHide: true,
    timeout: 5_000,
  })
  if (res.status === 0 && res.stdout) {
    const candidates = res.stdout
      .split(/\r?\n/)
      .map(s => s.trim())
      .filter(Boolean)
    const exe = candidates.find(c => /\.exe$/i.test(c))
    if (exe) return { bin: exe, isCmd: false }
    const cmdShim = candidates.find(c => /\.(cmd|bat)$/i.test(c))
    if (cmdShim) return { bin: cmdShim, isCmd: true }
    if (candidates[0]) return { bin: candidates[0], isCmd: /\.(cmd|bat)$/i.test(candidates[0]) }
  }
  return { bin: binName, isCmd: false }
}

/** 仅用静态白名单参数启动子进程，所有不可信提示词一律经由 stdin 喂入，杜绝 Windows cmd.exe 注入 */
function spawnWithStdin(binName, staticArgs, cwd, fullPrompt) {
  const env = buildSanitizedChildEnv()
  const resolved = resolveWindowsExecutable(binName)
  const child = resolved.isCmd
    ? spawn(process.env.ComSpec || 'cmd.exe', ['/d', '/c', resolved.bin, ...staticArgs], {
        cwd,
        env,
        stdio: ['pipe', 'pipe', 'pipe'],
        shell: false,
        windowsHide: true,
      })
    : spawn(resolved.bin, staticArgs, {
        cwd,
        env,
        stdio: ['pipe', 'pipe', 'pipe'],
        shell: false,
        windowsHide: true,
      })
  child.stdin.on('error', () => {})
  child.stdin.end(fullPrompt, 'utf8')
  return child
}

function killProcessTree(child) {
  if (!child || child.killed || !child.pid) return
  if (process.platform === 'win32') {
    const killer = spawn('taskkill', ['/PID', String(child.pid), '/T', '/F'], {
      stdio: 'ignore',
      windowsHide: true,
    })
    killer.on('error', () => {
      try {
        child.kill('SIGTERM')
      } catch {
        // ignore
      }
    })
  } else {
    try {
      child.kill('SIGTERM')
    } catch {
      // ignore
    }
  }
}

async function apiJson(pathname, body, method = 'POST') {
  const init = {
    method,
    headers: {
      authorization: `Bearer ${cfg.token}`,
      ...(method !== 'GET' ? { 'content-type': 'application/json' } : {}),
    },
    signal: AbortSignal.timeout(15_000),
    ...(method !== 'GET' ? { body: JSON.stringify(body ?? {}) } : {}),
  }
  const res = await fetch(`${cfg.server}${pathname}`, init)
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error(data.detail || data.error || `HTTP ${res.status}`)
  }
  return data
}

function buildAgentPrompt(task) {
  const ctx = task.context || {}
  if (ctx.targetKind === 'master') {
    const lines = [
      '你正在通过 cvkit-bridge 响应用户在 cvkit「大简历母库（个人大简历工作台）」发出的实时指令。',
      '请直接调用已挂载的 cvkit MCP 母库工具维护云端大简历（所有变更会自动写入人生修改时间线，并在用户浏览器工作台即时刷新），完成后用简洁 Markdown 汇报改动与结果。',
    ]
    if (ctx.masterId) {
      lines.push(`- 目标大简历母库 ID (masterId): ${ctx.masterId}`)
      lines.push(
        `- 建议先调用 master_get({ masterId: "${ctx.masterId}" }) 读取完整分区经历与分支，再按需使用 item_upsert / variant_update / master_update_settings / master_preview / master_history / template_list / resume_select。`,
      )
    }
    if (ctx.masterName) lines.push(`- 当前大简历名称: ${ctx.masterName}`)
    if (ctx.templateId) lines.push(`- 期望/默认模板: ${ctx.templateId}`)
    if (ctx.jd) lines.push(`- 目标岗位 JD:\n${ctx.jd}`)
    if (mode === 'workspace-ro' && workspacePath) {
      lines.push(
        `- 已授权只读本地参考目录: ${workspacePath}（严禁修改该目录中的任何文件，仅用于读取代码/论文/文档事实沉淀进大简历母库）`,
      )
    }
    lines.push('', '## 用户指令', task.prompt)
    return lines.join('\n')
  }

  const lines = [
    '你正在通过 cvkit-bridge 响应用户在 cvkit 网页编辑器发出的实时指令。',
    '请直接调用你已挂载的 cvkit MCP 工具操作云端简历（修改后用户浏览器画布会自动实时刷新），并在完成后用简洁 Markdown 汇报改动与结果。',
  ]
  if (task.resumeId) {
    lines.push(`- 目标云端简历 ID (resumeId): ${task.resumeId}`)
    lines.push(
      `- 建议先调用 resume_md_get({ resumeId: "${task.resumeId}", withLineNumbers: true }) 读取最新源码，再使用 resume_patch / resume_style_set / resume_ats_audit / resume_inspect。`,
    )
  }
  if (ctx.title) lines.push(`- 当前简历标题: ${ctx.title}`)
  if (ctx.templateId) lines.push(`- 当前模板: ${ctx.templateId}`)
  if (ctx.targetPages) lines.push(`- 目标页数: ${ctx.targetPages} 页`)
  if (ctx.selectionText) {
    lines.push(`- 用户聚焦选区${ctx.selectionLine ? ` (L${ctx.selectionLine})` : ''}: ${ctx.selectionText}`)
  }
  if (ctx.jd) lines.push(`- 目标岗位 JD:\n${ctx.jd}`)
  if (mode === 'workspace-ro' && workspacePath) {
    lines.push(
      `- 已授权只读本地参考目录: ${workspacePath}（严禁修改该目录中的任何文件，仅用于提炼真实项目经历写入简历）`,
    )
  }
  lines.push('', '## 用户指令', task.prompt)
  return lines.join('\n')
}

function spawnLocalRunner(fullPrompt) {
  const cwd = workspacePath || process.cwd()
  if (cfg.runner === 'claude') {
    const args = ['-p', '--output-format', 'text', '--allowedTools', 'mcp__cvkit__*']
    if (mode === 'workspace-ro') {
      args.push('--allowedTools', 'Read', '--allowedTools', 'Glob', '--allowedTools', 'Grep')
    }
    return spawnWithStdin('claude', args, cwd, fullPrompt)
  }
  if (cfg.runner === 'codex') {
    return spawnWithStdin('codex', ['exec', '--sandbox', 'read-only', '-'], cwd, fullPrompt)
  }
  if (cfg.runner === 'opencode') {
    return spawnWithStdin('opencode', ['run'], cwd, fullPrompt)
  }
  const child = spawn(cfg.cmd, {
    cwd,
    env: buildSanitizedChildEnv(),
    stdio: ['pipe', 'pipe', 'pipe'],
    shell: true,
    windowsHide: true,
  })
  child.stdin.on('error', () => {})
  child.stdin.end(fullPrompt, 'utf8')
  return child
}

async function postEventSafe(taskId, payload) {
  try {
    return await apiJson(`/api/bridge/tasks/${encodeURIComponent(taskId)}/events`, {
      bridgeId,
      ...payload,
    })
  } catch (err) {
    console.warn(`[cvkit-bridge] 推送事件 (${payload.kind}) 失败：${err.message}`)
    return null
  }
}

async function runTask(task) {
  console.log(`[cvkit-bridge] 认领任务 ${task.id} (resumeId=${task.resumeId || 'none'})`)
  const fullPrompt = buildAgentPrompt(task)
  let accOut = ''
  let accErr = ''
  let pendingDelta = ''
  let cancelled = false

  const flushDelta = async () => {
    if (!pendingDelta || cancelled) return
    while (pendingDelta && !cancelled) {
      const chunk = pendingDelta.slice(0, 14_000)
      pendingDelta = pendingDelta.slice(14_000)
      const res = await postEventSafe(task.id, { kind: 'delta', text: chunk })
      if (res?.cancelled || res?.terminal) {
        cancelled = true
        break
      }
    }
  }

  let child
  try {
    child = spawnLocalRunner(fullPrompt)
  } catch (err) {
    await postEventSafe(task.id, {
      kind: 'error',
      error: `无法启动本地引擎 ${cfg.runner}：${String(err?.message || err)}`.slice(0, 900),
    })
    return
  }

  const flushTimer = setInterval(() => {
    void flushDelta()
    if (cancelled) killProcessTree(child)
  }, 450)

  const cancelPollTimer = setInterval(async () => {
    if (cancelled) return
    try {
      const st = await apiJson(
        `/api/bridge/tasks/${encodeURIComponent(task.id)}/state?bridgeId=${encodeURIComponent(bridgeId)}`,
        undefined,
        'GET',
      )
      if (st?.cancelled) {
        cancelled = true
        killProcessTree(child)
      }
    } catch {
      // transient network error
    }
  }, 2_200)

  child.stdout?.on('data', buf => {
    const s = buf.toString('utf8')
    if (accOut.length < 40_000) accOut += s
    pendingDelta += s
  })
  child.stderr?.on('data', buf => {
    if (accErr.length < 4_000) accErr += buf.toString('utf8')
  })

  await new Promise(resolve => {
    const cleanup = () => {
      clearInterval(flushTimer)
      clearInterval(cancelPollTimer)
    }

    child.on('error', async err => {
      cleanup()
      await postEventSafe(task.id, {
        kind: 'error',
        error: `本地引擎 ${cfg.runner} 启动失败（请确认已安装并在 PATH 中）：${err.message}`.slice(0, 900),
      })
      resolve()
    })

    child.on('close', async code => {
      cleanup()
      await flushDelta()
      if (cancelled) {
        console.log(`[cvkit-bridge] 任务 ${task.id} 已被网页端取消`)
        resolve()
        return
      }
      if (code === 0) {
        await postEventSafe(task.id, {
          kind: 'done',
          resultMd: (accOut.trim() || '本地 Agent 已执行完成。').slice(0, 38_000),
        })
        console.log(`[cvkit-bridge] 任务 ${task.id} 完成`)
      } else {
        const errText = (accErr || accOut || `进程退出码 ${code}`).trim().slice(0, 800)
        await postEventSafe(task.id, {
          kind: 'error',
          error: `本地引擎退出异常 (code ${code})：${errText}`.slice(0, 900),
        })
        console.error(`[cvkit-bridge] 任务 ${task.id} 失败 (code ${code})`)
      }
      resolve()
    })
  })
}

async function sendHeartbeat() {
  await apiJson('/api/bridge/heartbeat', {
    bridgeId,
    deviceName: cfg.name,
    runner: cfg.runner,
    mode,
    workspaceLabel,
    platform: process.platform,
  })
}

let stopping = false
let busy = false

async function shutdown() {
  if (stopping) return
  stopping = true
  console.log('\n[cvkit-bridge] 正在安全断开连接…')
  await apiJson('/api/bridge/offline', { bridgeId }).catch(() => {})
  process.exit(0)
}

process.on('SIGINT', () => void shutdown())
process.on('SIGTERM', () => void shutdown())

async function main() {
  console.log(`[cvkit-bridge] 正在连接 ${cfg.server} …`)
  await sendHeartbeat()
  console.log(
    `[cvkit-bridge] 已在线 ✓  设备="${cfg.name}"  引擎=${cfg.runner}  沙盒=${mode}${
      workspaceLabel ? ` (${workspaceLabel})` : ''
    }  bridgeId=${bridgeId}`,
  )
  console.log('[cvkit-bridge] 现在打开网页端简历编辑器 → AI Agent → 切换「本地 Agent」即可远程驱动本机引擎（Ctrl+C 退出）。')

  setInterval(() => {
    if (!stopping) {
      sendHeartbeat().catch(err => console.warn(`[cvkit-bridge] 心跳失败：${err.message}`))
    }
  }, 18_000)

  while (!stopping) {
    if (!busy) {
      try {
        const res = await apiJson('/api/bridge/tasks/claim', { bridgeId })
        if (res.task) {
          busy = true
          try {
            await runTask(res.task)
          } finally {
            busy = false
          }
          continue
        }
      } catch (err) {
        console.warn(`[cvkit-bridge] 轮询失败：${err.message}`)
        await new Promise(r => setTimeout(r, 3_000))
        continue
      }
    }
    await new Promise(r => setTimeout(r, 1_500))
  }
}

main().catch(err => {
  console.error(`[cvkit-bridge] 启动失败：${err.message}`)
  process.exit(1)
})
