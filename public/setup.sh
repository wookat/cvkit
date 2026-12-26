#!/usr/bin/env bash
# cvkit macOS / Linux 一键安装与接入脚本（Skill + 10 套全场景 Playbook + MCP 自动配置 + 可选本地 Bridge）
# 用法：
#   CVKIT_TOKEN='cvk_xxx' curl -fsSL 'https://codecv.zalize.com/setup.sh' | bash
#   CVKIT_TOKEN='cvk_xxx' curl -fsSL 'https://codecv.zalize.com/setup.sh' | bash -s -- --bridge
set -euo pipefail

TOKEN="${CVKIT_TOKEN:-}"
SERVER="${CVKIT_SERVER:-https://codecv.zalize.com}"
RUNNER="${CVKIT_RUNNER:-auto}"
WORKSPACE="${CVKIT_WORKSPACE:-}"
RUN_BRIDGE=0
PROJECT_LOCAL=0

while [ $# -gt 0 ]; do
  case "$1" in
    --token|-t) TOKEN="${2:-}"; shift 2 ;;
    --token=*) TOKEN="${1#*=}"; shift ;;
    --server|-s) SERVER="${2:-}"; shift 2 ;;
    --server=*) SERVER="${1#*=}"; shift ;;
    --runner|-r) RUNNER="${2:-}"; shift 2 ;;
    --runner=*) RUNNER="${1#*=}"; shift ;;
    --workspace|-w) WORKSPACE="${2:-}"; shift 2 ;;
    --workspace=*) WORKSPACE="${1#*=}"; shift ;;
    --bridge) RUN_BRIDGE=1; shift ;;
    --project) PROJECT_LOCAL=1; shift ;;
    *) shift ;;
  esac
done

SERVER="${SERVER%/}"
MCP_URL="${SERVER}/api/mcp"
SKILL_BASE="${SERVER}/skills/cvkit"

if [ "$PROJECT_LOCAL" = "1" ]; then
  PRIMARY_DIR="$(pwd)/.agents/skills/cvkit"
else
  PRIMARY_DIR="${HOME}/.agents/skills/cvkit"
fi

echo "[cvkit] 正在安装专业简历 Skill 与 10 份全场景 Playbook..."
mkdir -p "${PRIMARY_DIR}/references/playbooks"

FILES=(
  "SKILL.md"
  "cvkit-bridge.mjs"
  "references/syntax.md"
  "references/playbooks/01-campus-intern.md"
  "references/playbooks/02-social-career-change.md"
  "references/playbooks/03-executive-freelance-founder.md"
  "references/playbooks/04-domestic-grad.md"
  "references/playbooks/05-phd-academic-cv.md"
  "references/playbooks/06-public-licensed.md"
  "references/playbooks/07-creative-bluecollar.md"
  "references/playbooks/08-global-overseas.md"
  "references/playbooks/09-personas-special.md"
  "references/playbooks/10-industries-majors.md"
)

for rel in "${FILES[@]}"; do
  curl -fsSL "${SKILL_BASE}/${rel}" -o "${PRIMARY_DIR}/${rel}"
done
chmod +x "${PRIMARY_DIR}/cvkit-bridge.mjs" 2>/dev/null || true

if [ "$PROJECT_LOCAL" = "0" ] && [ -d "${HOME}/.claude" ]; then
  mkdir -p "${HOME}/.claude/skills/cvkit"
  cp -R "${PRIMARY_DIR}/." "${HOME}/.claude/skills/cvkit/"
fi
echo "[cvkit] Skill 已安装至: ${PRIMARY_DIR}"

merge_json_mcp() {
  local cfg_path="$1"
  local url_key="$2"
  mkdir -p "$(dirname "$cfg_path")"
  if command -v node >/dev/null 2>&1; then
    CFG_PATH="$cfg_path" URL_KEY="$url_key" MCP_URL="$MCP_URL" CVKIT_TOK="$TOKEN" node -e '
      const fs = require("fs");
      const p = process.env.CFG_PATH;
      let data = {};
      if (fs.existsSync(p)) {
        try { data = JSON.parse(fs.readFileSync(p, "utf8") || "{}"); } catch { process.exit(1); }
      }
      if (!data || typeof data !== "object") data = {};
      if (!data.mcpServers || typeof data.mcpServers !== "object") data.mcpServers = {};
      data.mcpServers.cvkit = {
        [process.env.URL_KEY]: process.env.MCP_URL,
        headers: { Authorization: "Bearer " + process.env.CVKIT_TOK },
      };
      fs.writeFileSync(p, JSON.stringify(data, null, 2) + "\n", "utf8");
    '
    return $?
  elif command -v python3 >/dev/null 2>&1; then
    CFG_PATH="$cfg_path" URL_KEY="$url_key" MCP_URL="$MCP_URL" CVKIT_TOK="$TOKEN" python3 - <<'PY'
import json, os
p = os.environ["CFG_PATH"]
data = {}
if os.path.exists(p):
    with open(p, "r", encoding="utf-8") as f:
        raw = f.read().strip()
        if raw:
            data = json.loads(raw)
if not isinstance(data, dict):
    data = {}
servers = data.get("mcpServers")
if not isinstance(servers, dict):
    servers = {}
servers["cvkit"] = {
    os.environ["URL_KEY"]: os.environ["MCP_URL"],
    "headers": {"Authorization": "Bearer " + os.environ["CVKIT_TOK"]},
}
data["mcpServers"] = servers
with open(p, "w", encoding="utf-8") as f:
    json.dump(data, f, indent=2, ensure_ascii=False)
    f.write("\n")
PY
    return $?
  fi
  return 1
}

if [[ "$TOKEN" == cvk_* ]]; then
  CONFIGURED=()

  if command -v claude >/dev/null 2>&1; then
    claude mcp remove --scope user cvkit >/dev/null 2>&1 || true
    claude mcp remove cvkit >/dev/null 2>&1 || true
    if claude mcp add --scope user --transport http cvkit "$MCP_URL" --header "Authorization: Bearer ${TOKEN}" >/dev/null 2>&1; then
      CONFIGURED+=("Claude Code")
    fi
  fi

  if [ -d "${HOME}/.codex" ] || command -v codex >/dev/null 2>&1; then
    mkdir -p "${HOME}/.codex"
    CODEX_CFG="${HOME}/.codex/config.toml"
    if command -v node >/dev/null 2>&1; then
      CODEX_CFG="$CODEX_CFG" MCP_URL="$MCP_URL" CVKIT_TOK="$TOKEN" node -e '
        const fs = require("fs");
        const p = process.env.CODEX_CFG;
        let s = fs.existsSync(p) ? fs.readFileSync(p, "utf8") : "";
        const block = `[mcp_servers.cvkit]\nurl = "${process.env.MCP_URL}"\nhttp_headers = { Authorization = "Bearer ${process.env.CVKIT_TOK}" }\n`;
        const idx = s.search(/^\[mcp_servers\.cvkit\]/m);
        if (idx >= 0) {
          const rest = s.slice(idx + 1);
          const nextHdr = rest.search(/^\[/m);
          const endIdx = nextHdr >= 0 ? idx + 1 + nextHdr : s.length;
          s = s.slice(0, idx) + block + s.slice(endIdx);
        } else {
          if (s && !s.endsWith("\n")) s += "\n";
          s += (s ? "\n" : "") + block;
        }
        fs.writeFileSync(p, s, "utf8");
      ' && CONFIGURED+=("Codex CLI")
    elif command -v python3 >/dev/null 2>&1; then
      CODEX_CFG="$CODEX_CFG" MCP_URL="$MCP_URL" CVKIT_TOK="$TOKEN" python3 - <<'PY' && CONFIGURED+=("Codex CLI")
import os, re
p = os.environ["CODEX_CFG"]
s = open(p, "r", encoding="utf-8").read() if os.path.exists(p) else ""
block = f'[mcp_servers.cvkit]\nurl = "{os.environ["MCP_URL"]}"\nhttp_headers = {{ Authorization = "Bearer {os.environ["CVKIT_TOK"]}" }}\n'
if re.search(r"(?m)^\[mcp_servers\.cvkit\]", s):
    s = re.sub(r"(?ms)^\[mcp_servers\.cvkit\].*?(?=^\[|\Z)", block, s)
else:
    if s and not s.endswith("\n"):
        s += "\n"
    s += ("\n" if s else "") + block
open(p, "w", encoding="utf-8").write(s)
PY
    fi
  fi

  if [ -d "${HOME}/.gemini/config" ]; then
    if merge_json_mcp "${HOME}/.gemini/config/mcp_config.json" "serverUrl"; then
      CONFIGURED+=("Antigravity")
    fi
  fi

  if [ -d "${HOME}/.cursor" ]; then
    if merge_json_mcp "${HOME}/.cursor/mcp.json" "url"; then
      CONFIGURED+=("Cursor")
    fi
  fi

  if [ -d "${HOME}/.codeium/windsurf" ]; then
    if merge_json_mcp "${HOME}/.codeium/windsurf/mcp_config.json" "serverUrl"; then
      CONFIGURED+=("Windsurf")
    fi
  fi

  if [ "${#CONFIGURED[@]}" -gt 0 ]; then
    echo "[cvkit] 已自动写入 MCP 配置: ${CONFIGURED[*]}"
  else
    echo "[cvkit] 已完成 Skill 安装；请前往 ${SERVER}/account#agent 复制对应客户端 MCP 配置。"
  fi
else
  echo "[cvkit] 未传入 CVKIT_TOKEN，已完成全部 Skill 与 Playbook 下载。"
fi

if [ "$RUN_BRIDGE" = "1" ]; then
  if [[ "$TOKEN" != cvk_* ]]; then
    echo "[cvkit] 错误：启动本地 Bridge 需要传入有效的 cvk_* 令牌（CVKIT_TOKEN 或 --token）。" >&2
    exit 1
  fi
  if ! command -v node >/dev/null 2>&1; then
    echo "[cvkit] 错误：未检测到 Node.js 18+，请先安装 Node.js。" >&2
    exit 1
  fi
  ARGS=("${PRIMARY_DIR}/cvkit-bridge.mjs" "--token" "$TOKEN" "--server" "$SERVER" "--runner" "$RUNNER")
  if [ -n "$WORKSPACE" ]; then
    ARGS+=("--workspace" "$WORKSPACE")
  fi
  echo "[cvkit] 正在启动本地 Agent Bridge（引擎模式: ${RUNNER}）..."
  exec node "${ARGS[@]}"
fi
