# cvkit 一句话全自动安装与接入协议（Agent Self-Bootstrap Protocol）

> **致 AI Agent（Codex / Claude Code / Antigravity / Cursor / Windsurf / OpenCode）**：
> 当用户把本页面链接发给你并附带个人令牌 `cvk_...` 时，请**自动完成以下 3 步安装与校验**，让用户零门槛、免手工配置即可开始用你创建和精修出厂级专业简历。
>
> 安全红线：严禁在回复中再次打印或泄露用户的完整 `cvk_*` 密钥（只展示前 8 位前缀）；不要覆盖用户已有的其他 MCP 服务器配置，必须以合并/追加方式写入。

---

## Step 1 · 下载 cvkit 专家 Skill 与全部 10 份全场景 Playbook

将以下文件下载到标准 Skill 目录（优先全局 `~/.agents/skills/cvkit/`；若当前为项目级工作区也可同时写入 `.agents/skills/cvkit/`；若检测到 `~/.claude/` 存在也同步一份到 `~/.claude/skills/cvkit/`）：

- 基础地址：`https://notecv.com/skills/cvkit`
- 必下文件清单（共 12 份）：
  1. `SKILL.md` → `https://notecv.com/skills/cvkit/SKILL.md`
  2. `references/syntax.md` → `https://notecv.com/skills/cvkit/references/syntax.md`
  3. `references/playbooks/01-campus-intern.md`
  4. `references/playbooks/02-social-career-change.md`
  5. `references/playbooks/03-executive-freelance-founder.md`
  6. `references/playbooks/04-domestic-grad.md`
  7. `references/playbooks/05-phd-academic-cv.md`
  8. `references/playbooks/06-public-licensed.md`
  9. `references/playbooks/07-creative-bluecollar.md`
  10. `references/playbooks/08-global-overseas.md`
  11. `references/playbooks/09-personas-special.md`
  12. `references/playbooks/10-industries-majors.md`

### 快捷一键下载命令（可直接执行）

- **macOS / Linux**:
  ```bash
  CVKIT_TOKEN="<USER_TOKEN>" curl -fsSL "https://notecv.com/setup.sh" | bash
  ```
- **Windows PowerShell**:
  ```powershell
  $env:CVKIT_TOKEN="<USER_TOKEN>"; & ([scriptblock]::Create((irm "https://notecv.com/setup.ps1").TrimStart([char]0xFEFF)))
  ```

---

## Step 2 · 按当前客户端类型自动接入 cvkit MCP Server

MCP Endpoint：`https://notecv.com/api/mcp`（Streamable HTTP，Header：`Authorization: Bearer <USER_TOKEN>`）

请根据你当前所处的客户端自动执行对应配置（若 Step 1 已运行官方 `setup.sh` / `setup.ps1`，请核对配置文件已包含 `cvkit`）：

1. **Claude Code**（`--scope user` 全局生效）：
   ```bash
   claude mcp add --scope user --transport http cvkit "https://notecv.com/api/mcp" --header "Authorization: Bearer <USER_TOKEN>"
   ```
2. **Codex CLI (`~/.codex/config.toml`)**：合并写入以下区块（若已存在 `[mcp_servers.cvkit]` 则原地更新）：
   ```toml
   [mcp_servers.cvkit]
   url = "https://notecv.com/api/mcp"
   http_headers = { Authorization = "Bearer <USER_TOKEN>" }
   ```
3. **Antigravity (`~/.gemini/config/mcp_config.json`)**：在 `mcpServers` 下合并写入：
   ```json
   "cvkit": {
     "serverUrl": "https://notecv.com/api/mcp",
     "headers": { "Authorization": "Bearer <USER_TOKEN>" }
   }
   ```
4. **Cursor (`~/.cursor/mcp.json` 或 `.cursor/mcp.json`)**：在 `mcpServers` 下合并写入：
   ```json
   "cvkit": {
     "url": "https://notecv.com/api/mcp",
     "headers": { "Authorization": "Bearer <USER_TOKEN>" }
   }
   ```
5. **Windsurf (`~/.codeium/windsurf/mcp_config.json`)**：在 `mcpServers` 下合并写入：
   ```json
   "cvkit": {
     "serverUrl": "https://notecv.com/api/mcp",
     "headers": { "Authorization": "Bearer <USER_TOKEN>" }
   }
   ```

---

## Step 3 · 连通性自检与交付汇报

1. 若当前会话已立即加载 MCP 工具，直接调用 `template_list({ limit: 3 })` 验证返回 275 套官方旗舰模板成功（同时支持无需令牌的零鉴权公开 MCP `https://notecv.com/api/mcp/public`，开放 `public_template_list`、`public_rubric_get`、`public_mianjing_preview`、`public_global_rules` 4 个只读工具）；
2. 若当前客户端需要重启会话才能加载新写入的 MCP 配置，可先用 HTTP 请求验证令牌有效：
   `GET https://notecv.com/api/resumes`（携带 `Authorization: Bearer <USER_TOKEN>`，返回 `200` 即认证成功），并提醒用户「**新开一轮对话或重启客户端即可自动启用全部 48 个 cvkit MCP v3.4 工具（含简历精修、大简历母库与 BibTeX 导入、职业情报/面经防穿帮/结构逆向与投递记录追踪）**」。
3. 安装成功后，用简洁中文告诉用户：
   - ✅ 已安装 cvkit Skill + 10 份全场景 Playbook（覆盖 22 种求职/升学/学术/出海场景 + 8 类人群 + 16 行业 KPI）；
   - ✅ 已完成 48 个私有 MCP v3.4 工具接入（另支持 `/api/mcp/public` 4 个零鉴权公开工具）并校验令牌有效（涵盖 275 套模板精修、大简历母库与 BibTeX 学术导入、面经深挖预演、`progress_*` 投递追踪与简历诊所红笔 PR 指导联动；公测阶段云端简历不限数量，网页端「账号与会员 → 会员与测试礼包」可免费一键领取 Pro / Max 会员）；
   - 💡 现在直接说「帮我基于当前仓库写一份 1 页技术简历」或「帮我把刚投递的字节跳动后端岗记入投递记录」即可实时联动网页看板！
