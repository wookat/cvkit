// surgical-serializer：md 文档的外科手术式序列化器
// 规则（设计文档 §5.1）：
//   1. ::: 指令行 → 原子保序回写
//   2. 未编辑 chunk → 回写 source 原文（渲染逐字节一致）
//   3. 编辑过的 chunk → 先方言归一化，再 remark 归一化
// 不变量：全文未编辑时 serialize(md) ≡ md

import { unified } from 'unified'
import remarkParse from 'remark-parse'
import remarkStringify from 'remark-stringify'
import { splitBlocks, type MdBlock } from './blocks'
import { normalizeMd } from './normalize'

const proc = unified()
  .use(remarkParse)
  .use(remarkStringify, {
    bullet: '-',
    emphasis: '*',
    fences: true,
    listItemIndent: 'one',
    tightDefinitions: true,
    resourceLink: true,
  })

/** 反转义 Remark/Milkdown 序列化时给 CVMD 1.0 [text]{#hex} 与 ==highlight== 自动注入的反斜杠（跳过代码块与行内代码） */
export function unescapeCvmdSyntax(md: string): string {
  if (!md || (!md.includes('\\[') && !md.includes('\\=='))) return md
  const lines = md.split('\n')
  let inFence = false
  return lines
    .map(line => {
      if (line.trimStart().startsWith('```')) {
        inFence = !inFence
        return line
      }
      if (inFence) return line
      if (!line.includes('\\[') && !line.includes('\\==')) return line
      // 保护行内代码段 `...`
      let out = ''
      let i = 0
      const n = line.length
      let plain = ''
      const flush = () => {
        if (!plain) return
        let seg = plain
        // 1. CVMD 1.0 彩色文字 [text]{#hex}
        seg = seg.replace(/\\\[([^\[\]\n]+)\\?\]\{(#[0-9a-fA-F]{3,6})\}/g, '[$1]{$2}')
        // 2. 普通方括号占位符与编号（如 [约 X 条]、[约 X%]、[J1]），Milkdown/Remark 会自动转义为 \[...]；排除 Markdown 链接 [text](url)
        seg = seg.replace(/\\\[([^\[\]\n]+?)\\?\](?!\()/g, '[$1]')
        // 3. 兜底剥离孤立的 \[ 或 \] 转义
        seg = seg.replace(/\\\[(?![^\[\]\n]*\]\()/g, '[').replace(/\\\](?!\()/g, ']')
        // 4. CVMD 1.0 荧光高亮 ==body==(#hex)
        seg = seg.replace(
          /\\==((?:(?!==)[^\n])+?)==(?:\((#[0-9a-fA-F]{3,8})\))?/g,
          (_m, body: string, hex?: string) => (hex ? `==${body}==(${hex})` : `==${body}==`),
        )
        out += seg
        plain = ''
      }
      while (i < n) {
        if (line[i] === '`') {
          let tickLen = 1
          while (i + tickLen < n && line[i + tickLen] === '`') tickLen++
          const fence = '`'.repeat(tickLen)
          const closeIdx = line.indexOf(fence, i + tickLen)
          if (closeIdx !== -1) {
            flush()
            out += line.slice(i, closeIdx + tickLen)
            i = closeIdx + tickLen
            continue
          }
        }
        plain += line[i]
        i++
      }
      flush()
      return out
    })
    .join('\n')
}

export function normalizeChunk(chunk: string): string {
  const out = String(proc.processSync(normalizeMd(chunk)))
  return unescapeCvmdSyntax(out.replace(/\n+$/, ''))
}

export function serializeBlocks(blocks: MdBlock[]): string {
  const parts: string[] = []
  for (const b of blocks) {
    if (b.kind === 'directive') {
      parts.push(b.source)
      continue
    }
    if (b.editedText === undefined || b.editedText === b.source) {
      // 未编辑或内容未变 → 原文回写（含纯空白块——它们是原布局的一部分）
      parts.push(b.source)
    } else {
      const norm = normalizeChunk(b.editedText)
      if (norm) parts.push(norm)
    }
  }
  return parts.join('\n')
}

/** 文档级序列化：编辑器把 blocks 的 editedText 写好后调此函数 */
export function serialize(md: string, edited?: Map<number, string>): string {
  const blocks = splitBlocks(md)
  if (edited) {
    blocks.forEach((b, i) => {
      const t = edited.get(i)
      if (t !== undefined && b.kind === 'chunk') b.editedText = t
    })
  }
  return serializeBlocks(blocks)
}
