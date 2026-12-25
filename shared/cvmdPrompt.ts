// CVMD 1.0 官方语法提示词单一事实源 + 轻量行级 Diff 算法（前后端与 Agent 共享）

export const CVMD_SPEC_BRIEF = `你必须严格遵守 cvkit 唯一原生 CVMD 1.0 简历 Markdown 规范：
1. 头部与主体容器（保留原简历已有结构，不要随意删掉）：
   - \`::: header\` ... \`:::\` 包裹顶部个人信息区（支持多栏 \`::: cols\` + \`|||\` + \`:::\` 放置头像与基本信息）。
   - \`::: main\` ... \`:::\` 仅在模板原本使用信封/双栏结构时保留原样闭合。
2. 单行多栏标题行（经历、教育、项目与顶部多维信息的核心结构）：
   - 用 \`||\` 分隔 2~6 列（单列时无需 \`||\`），可选行首或行尾加列宽与对齐修饰 \`{46L 30C 24R}\`、\`{68L 32R}\` 或 \`{20J 20J 20J 20J 20J}\`（L 左对齐 / C 居中 / R 右对齐 / J 两端对齐）。
   - 示例：\`{46L 30C 24R} **字节跳动** || 资深前端工程师 || 2022.06 - 至今\`
   - 示例：\`{68L 32R} **清华大学** \`985\` \`双一流\` || 2018.09 - 2022.06\`
3. 矢量图标短码（仅限内置 21 种）：
   - 常用：\`:phone:\`、\`:email:\`、\`:location:\`、\`:github:\`、\`:linkedin:\`、\`:link:\`、\`:wechat:\`、\`:school:\`、\`:work:\`、\`:calendar:\`、\`:user:\`、\`:star:\`、\`:award:\`、\`:code:\`、\`:juejin:\`、\`:vuejs:\`、\`:blog:\`。
   - 严格只输出上述 CVMD 1.0 唯一规范语法，禁止输出其他平台自定义标记。
4. 重点标注：
   - 关键指标用 \`**加粗**\`；技能标签用反引号 \`\`TypeScript\`\`；高亮底色用 \`==关键词==\` 或 \`==关键词==(#fef3c7)\`；彩字用 \`[文本]{#1a56db}\`。
5. 图片保护：
   - 简历中的 \`![...](/i/...)\`、\`![...](/images/...)\` 是用户头像或插图/水印，除非用户明确要求删除或替换，否则必须原样保留 URL，绝对不能编造或损坏图片链接。
6. 真实性底线：
   - 绝不捏造候选人未提供的真实公司名、学校名、学位或虚假奖项；若需补充量化指标而用户未提供具体数字，可用 \`[约 X%]\` 占位或主动询问用户确认。`

export interface DiffLine {
  kind: 'same' | 'add' | 'del'
  text: string
  oldLine?: number
  newLine?: number
}

/** 轻量 LCS 行级 Diff（供 Agent 改写对比卡片与审查使用，控制大文本复杂度） */
export function computeSimpleLineDiff(before: string, after: string, maxLines = 260): DiffLine[] {
  const a = before ? before.replace(/\r\n?/g, '\n').split('\n') : []
  const b = after ? after.replace(/\r\n?/g, '\n').split('\n') : []
  if (a.length === 0 && b.length === 0) return []
  if (a.length > maxLines || b.length > maxLines) {
    // 大文档退化为前缀/后缀裁剪后对比，保证 O(1) 毫秒级响应
    let prefix = 0
    while (prefix < a.length && prefix < b.length && a[prefix] === b[prefix]) prefix++
    let suffix = 0
    while (
      suffix < a.length - prefix &&
      suffix < b.length - prefix &&
      a[a.length - 1 - suffix] === b[b.length - 1 - suffix]
    ) {
      suffix++
    }
    const out: DiffLine[] = []
    for (let i = Math.max(0, prefix - 1); i < prefix; i++) {
      out.push({ kind: 'same', text: a[i], oldLine: i + 1, newLine: i + 1 })
    }
    for (let i = prefix; i < a.length - suffix; i++) {
      out.push({ kind: 'del', text: a[i], oldLine: i + 1 })
    }
    for (let j = prefix; j < b.length - suffix; j++) {
      out.push({ kind: 'add', text: b[j], newLine: j + 1 })
    }
    const tailStartA = a.length - suffix
    const tailStartB = b.length - suffix
    if (suffix > 0) {
      out.push({ kind: 'same', text: a[tailStartA], oldLine: tailStartA + 1, newLine: tailStartB + 1 })
    }
    return out
  }

  const m = a.length
  const n = b.length
  const dp: Uint16Array[] = Array.from({ length: m + 1 }, () => new Uint16Array(n + 1))
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1])
    }
  }
  const out: DiffLine[] = []
  let i = 0
  let j = 0
  while (i < m && j < n) {
    if (a[i] === b[j]) {
      out.push({ kind: 'same', text: a[i], oldLine: i + 1, newLine: j + 1 })
      i++
      j++
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      out.push({ kind: 'del', text: a[i], oldLine: i + 1 })
      i++
    } else {
      out.push({ kind: 'add', text: b[j], newLine: j + 1 })
      j++
    }
  }
  while (i < m) {
    out.push({ kind: 'del', text: a[i], oldLine: i + 1 })
    i++
  }
  while (j < n) {
    out.push({ kind: 'add', text: b[j], newLine: j + 1 })
    j++
  }
  return out
}

/** 仅保留变更行及前后 1 行上下文，方便在窄侧栏清晰展示改写 Diff */
export function compactDiffLines(lines: DiffLine[]): Array<DiffLine | { kind: 'ellipsis'; skipped: number }> {
  const keep = new Uint8Array(lines.length)
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].kind !== 'same') {
      keep[i] = 1
      if (i > 0) keep[i - 1] = 1
      if (i + 1 < lines.length) keep[i + 1] = 1
    }
  }
  const out: Array<DiffLine | { kind: 'ellipsis'; skipped: number }> = []
  let skipped = 0
  for (let i = 0; i < lines.length; i++) {
    if (keep[i]) {
      if (skipped > 0) {
        out.push({ kind: 'ellipsis', skipped })
        skipped = 0
      }
      out.push(lines[i])
    } else {
      skipped++
    }
  }
  if (skipped > 0) out.push({ kind: 'ellipsis', skipped })
  return out
}
