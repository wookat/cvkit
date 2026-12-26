# cvkit Windows 一键安装与接入脚本（Skill + 10 套全场景 Playbook + MCP 自动配置 + 可选本地 Bridge）
# 用法：
#   $env:CVKIT_TOKEN='cvk_xxx'; & ([scriptblock]::Create((irm 'https://codecv.zalize.com/setup.ps1').TrimStart([char]0xFEFF)))
#   $env:CVKIT_TOKEN='cvk_xxx'; & ([scriptblock]::Create((irm 'https://codecv.zalize.com/setup.ps1').TrimStart([char]0xFEFF))) -Bridge
param(
  [string]$Token = $env:CVKIT_TOKEN,
  [string]$Server = $(if ($env:CVKIT_SERVER) { $env:CVKIT_SERVER } else { 'https://codecv.zalize.com' }),
  [string]$Runner = $(if ($env:CVKIT_RUNNER) { $env:CVKIT_RUNNER } else { 'auto' }),
  [string]$Workspace = $env:CVKIT_WORKSPACE,
  [switch]$Bridge,
  [switch]$ProjectLocal
)

$ErrorActionPreference = 'Stop'
$Server = $Server.TrimEnd('/')
$McpUrl = "$Server/api/mcp"
$SkillBase = "$Server/skills/cvkit"

$Files = @(
  'SKILL.md',
  'cvkit-bridge.mjs',
  'references/syntax.md',
  'references/playbooks/01-campus-intern.md',
  'references/playbooks/02-social-career-change.md',
  'references/playbooks/03-executive-freelance-founder.md',
  'references/playbooks/04-domestic-grad.md',
  'references/playbooks/05-phd-academic-cv.md',
  'references/playbooks/06-public-licensed.md',
  'references/playbooks/07-creative-bluecollar.md',
  'references/playbooks/08-global-overseas.md',
  'references/playbooks/09-personas-special.md',
  'references/playbooks/10-industries-majors.md'
)

$TargetDirs = @()
if ($ProjectLocal) {
  $TargetDirs += (Join-Path (Get-Location).Path '.agents\skills\cvkit')
} else {
  $TargetDirs += (Join-Path $HOME '.agents\skills\cvkit')
  if (Test-Path (Join-Path $HOME '.claude')) {
    $TargetDirs += (Join-Path $HOME '.claude\skills\cvkit')
  }
}

Write-Host "[cvkit] 正在安装专业简历 Skill 与 10 份全场景 Playbook..." -ForegroundColor Cyan
$PrimaryDir = $TargetDirs[0]
New-Item -ItemType Directory -Force (Join-Path $PrimaryDir 'references\playbooks') | Out-Null

foreach ($rel in $Files) {
  $dest = Join-Path $PrimaryDir ($rel -replace '/', '\')
  $parent = Split-Path -Parent $dest
  if (-not (Test-Path $parent)) { New-Item -ItemType Directory -Force $parent | Out-Null }
  Invoke-WebRequest -UseBasicParsing -Uri "$SkillBase/$rel" -OutFile $dest
}

for ($i = 1; $i -lt $TargetDirs.Count; $i++) {
  $mirror = $TargetDirs[$i]
  New-Item -ItemType Directory -Force (Join-Path $mirror 'references\playbooks') | Out-Null
  Copy-Item -Recurse -Force (Join-Path $PrimaryDir '*') $mirror
}
Write-Host "[cvkit] Skill 已安装至: $($TargetDirs -join ', ')" -ForegroundColor Green

function Merge-JsonMcpConfig {
  param([string]$ConfigPath, [string]$UrlKey, [string]$McpEndpoint, [string]$Tok)
  $dir = Split-Path -Parent $ConfigPath
  if (-not (Test-Path $dir)) { New-Item -ItemType Directory -Force $dir | Out-Null }
  $obj = @{}
  if (Test-Path $ConfigPath) {
    try {
      $raw = Get-Content -Raw -Encoding UTF8 $ConfigPath
      if ($raw -and $raw.Trim()) {
        $parsed = $raw | ConvertFrom-Json
        if ($parsed) {
          foreach ($p in $parsed.PSObject.Properties) { $obj[$p.Name] = $p.Value }
        }
      }
    } catch {
      Write-Warning "[cvkit] 跳过解析异常的配置文件: $ConfigPath"
      return $false
    }
  }
  $servers = @{}
  if ($obj.ContainsKey('mcpServers') -and $obj['mcpServers']) {
    foreach ($p in $obj['mcpServers'].PSObject.Properties) { $servers[$p.Name] = $p.Value }
  }
  $entry = @{ headers = @{ Authorization = "Bearer $Tok" } }
  $entry[$UrlKey] = $McpEndpoint
  $servers['cvkit'] = $entry
  $obj['mcpServers'] = $servers
  $json = $obj | ConvertTo-Json -Depth 12
  [System.IO.File]::WriteAllText($ConfigPath, $json, [System.Text.UTF8Encoding]::new($false))
  return $true
}

if ($Token -and $Token.StartsWith('cvk_')) {
  $configured = @()

  # 1. Claude Code CLI（--scope user 全局可用）
  if (Get-Command claude -ErrorAction SilentlyContinue) {
    try {
      & claude mcp remove --scope user cvkit 2>$null | Out-Null
      & claude mcp remove cvkit 2>$null | Out-Null
    } catch {}
    try {
      & claude mcp add --scope user --transport http cvkit $McpUrl --header "Authorization: Bearer $Token" | Out-Null
      if ($LASTEXITCODE -eq 0) { $configured += 'Claude Code' }
    } catch {}
  }

  # 2. Codex CLI (~/.codex/config.toml)
  $codexDir = Join-Path $HOME '.codex'
  if ((Test-Path $codexDir) -or (Get-Command codex -ErrorAction SilentlyContinue)) {
    if (-not (Test-Path $codexDir)) { New-Item -ItemType Directory -Force $codexDir | Out-Null }
    $codexCfg = Join-Path $codexDir 'config.toml'
    $content = if (Test-Path $codexCfg) { Get-Content -Raw -Encoding UTF8 $codexCfg } else { '' }
    if (-not $content) { $content = '' }
    $block = "[mcp_servers.cvkit]`nurl = `"$McpUrl`"`nhttp_headers = { Authorization = `"Bearer $Token`" }`n"
    if ($content -match '(?ms)^\[mcp_servers\.cvkit\].*?(?=^\[|\z)') {
      $content = [regex]::Replace($content, '(?ms)^\[mcp_servers\.cvkit\].*?(?=^\[|\z)', $block)
    } else {
      if ($content -and -not $content.EndsWith("`n")) { $content += "`n" }
      $content += "`n$block"
    }
    [System.IO.File]::WriteAllText($codexCfg, $content, [System.Text.UTF8Encoding]::new($false))
    $configured += 'Codex CLI'
  }

  # 3. Antigravity (~/.gemini/config/mcp_config.json)
  $agyDir = Join-Path $HOME '.gemini\config'
  if (Test-Path $agyDir) {
    if (Merge-JsonMcpConfig -ConfigPath (Join-Path $agyDir 'mcp_config.json') -UrlKey 'serverUrl' -McpEndpoint $McpUrl -Tok $Token) {
      $configured += 'Antigravity'
    }
  }

  # 4. Cursor (~/.cursor/mcp.json)
  $cursorDir = Join-Path $HOME '.cursor'
  if (Test-Path $cursorDir) {
    if (Merge-JsonMcpConfig -ConfigPath (Join-Path $cursorDir 'mcp.json') -UrlKey 'url' -McpEndpoint $McpUrl -Tok $Token) {
      $configured += 'Cursor'
    }
  }

  # 5. Windsurf (~/.codeium/windsurf/mcp_config.json)
  $windsurfDir = Join-Path $HOME '.codeium\windsurf'
  if (Test-Path $windsurfDir) {
    if (Merge-JsonMcpConfig -ConfigPath (Join-Path $windsurfDir 'mcp_config.json') -UrlKey 'serverUrl' -McpEndpoint $McpUrl -Tok $Token) {
      $configured += 'Windsurf'
    }
  }

  if ($configured.Count -gt 0) {
    Write-Host "[cvkit] 已自动写入 MCP 配置: $($configured -join ', ')" -ForegroundColor Green
  } else {
    Write-Host "[cvkit] 未检测到已安装的桌面/CLI Agent 目录，已保存 Skill；可在 $Server/account#agent 查看客户端配置片段。" -ForegroundColor Yellow
  }
} else {
  Write-Host "[cvkit] 未传入 CVKIT_TOKEN，已完成全部 Skill 与 Playbook 下载（稍后传入 -Token cvk_xxx 即可自动配好 MCP）。" -ForegroundColor Yellow
}

if ($Bridge) {
  if (-not ($Token -and $Token.StartsWith('cvk_'))) {
    Write-Error '[cvkit] 启动本地 Bridge 需要传入有效的 cvk_* 令牌（-Token 或 $env:CVKIT_TOKEN）。'
    exit 1
  }
  if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    Write-Error '[cvkit] 未检测到 Node.js 18+，请先安装 Node.js 后重试。'
    exit 1
  }
  $bridgeScript = Join-Path $PrimaryDir 'cvkit-bridge.mjs'
  $bridgeArgs = @($bridgeScript, '--token', $Token, '--server', $Server, '--runner', $Runner)
  if ($Workspace) { $bridgeArgs += @('--workspace', $Workspace) }
  Write-Host "[cvkit] 正在启动本地 Agent Bridge（引擎模式: $Runner）..." -ForegroundColor Cyan
  & node @bridgeArgs
}
