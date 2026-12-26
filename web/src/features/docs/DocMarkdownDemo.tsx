// 文档教程专用交互式 CVMD 1.0 演示组件：支持「原始源码 / MD 预览 / 简历效果 / 分屏对照」即时切换与在线试改
import { useEffect, useMemo, useRef, useState } from 'react'
import { formatRatioSummary, resolveColumnAligns, resolveColumnWidths } from '../../../../shared/columnRatios'
import { convertResumeDOM } from '../../../../shared/mth/render'
import { parseNormalText } from '../../../../shared/mth/lib/core/parseText'
import { parseSingleLineCols } from '../../../../shared/mth/utils/index'
import { Icon } from '../../design-system'

export type DemoViewMode = 'source' | 'md' | 'resume'

export interface DocMarkdownDemoProps {
  label: string
  code: string
  defaultView?: DemoViewMode
  onCopy: (code: string) => void
  copied?: boolean
}

const DEMO_PAPER_CSS = `
.cv-doc-paper {
  background: #ffffff;
  color: #18181b;
  font-family: 'Noto Sans SC', 'PingFang SC', 'Microsoft YaHei', -apple-system, BlinkMacSystemFont, sans-serif;
  font-size: 13px;
  line-height: 1.6;
  padding: 20px 24px;
}
.cv-doc-paper h1 {
  font-size: 20px;
  font-weight: 700;
  color: #111827;
  margin: 0 0 6px;
  line-height: 1.3;
}
.cv-doc-paper h2 {
  font-size: 14px;
  font-weight: 700;
  color: #126ce0;
  margin: 12px 0 6px;
  padding: 2px 0 4px 8px;
  border-left: 3px solid #126ce0;
  border-bottom: 1px solid #e6edf6;
  line-height: 1.35;
}
.cv-doc-paper h2:first-child { margin-top: 0; }
.cv-doc-paper h3 {
  font-size: 13px;
  font-weight: 600;
  color: #18181b;
  margin: 8px 0 4px;
}
.cv-doc-paper p {
  margin: 3px 0;
}
.cv-doc-paper ul, .cv-doc-paper ol {
  margin: 4px 0 6px;
  padding-left: 18px;
}
.cv-doc-paper ul { list-style: disc; }
.cv-doc-paper ol { list-style: decimal; }
.cv-doc-paper li { margin: 2px 0; }
.cv-doc-paper strong { font-weight: 700; color: #111827; }
.cv-doc-paper a { color: #126ce0; text-decoration: none; }
.cv-doc-paper hr {
  border: 0;
  border-top: 1px solid #cbd5e1;
  margin: 10px 0;
}
.cv-doc-paper blockquote {
  margin: 6px 0;
  padding: 4px 10px;
  border-left: 3px solid #94a3b8;
  background: #f8fafc;
  color: #475569;
}
.cv-doc-paper .head-layout {
  padding-bottom: 10px;
  margin-bottom: 10px;
  border-bottom: 1px solid #e2e8f0;
}
.cv-doc-paper .flex-layout {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
  margin: 4px 0;
  width: 100%;
}
.cv-doc-paper .flex-layout-item {
  min-width: 0;
}
.cv-doc-paper .flex-layout-item img {
  display: block;
  width: 64px;
  height: 80px;
  object-fit: cover;
  border-radius: 6px;
  margin-left: auto;
  border: 1px solid #e2e8f0;
}
.cv-doc-paper .single-code {
  display: inline-block;
  padding: 0 5px;
  margin: 0 1px;
  border-radius: 4px;
  background: #f1f5f9;
  border: 1px solid #e2e8f0;
  color: #0f172a;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 11.5px;
  line-height: 1.5;
}
.cv-doc-paper .font-bg {
  padding: 0 4px;
  border-radius: 3px;
}
.cv-doc-paper .cv-ic-grp {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  white-space: nowrap;
}
.cv-doc-paper .cv-ic {
  display: inline-flex;
  align-items: center;
  vertical-align: -2px;
  color: #126ce0;
}
.cv-doc-paper .cv-ic svg {
  width: 13px;
  height: 13px;
}
.cv-doc-paper table {
  width: 100%;
  border-collapse: collapse;
  margin: 8px 0;
  font-size: 12px;
}
.cv-doc-paper th, .cv-doc-paper td {
  border: 1px solid #e2e8f0;
  padding: 5px 8px;
}
.cv-doc-paper th {
  background: #f8fafc;
  font-weight: 600;
  color: #0f172a;
}
`

const DEMO_MD_PREVIEW_CSS = `
.cv-doc-md-preview {
  background: var(--surface-card);
  color: var(--ink-primary);
  font-size: 13px;
  line-height: 1.65;
  padding: 16px 20px;
}
.cv-doc-md-preview .md-h1 {
  font-size: 18px;
  font-weight: 700;
  margin: 0 0 6px;
}
.cv-doc-md-preview .md-h2 {
  font-size: 14px;
  font-weight: 700;
  margin: 12px 0 6px;
  padding-bottom: 4px;
  border-bottom: 1px solid var(--border-default);
}
.cv-doc-md-preview .md-h2:first-child { margin-top: 0; }
.cv-doc-md-preview .md-h3 {
  font-size: 13px;
  font-weight: 600;
  margin: 8px 0 4px;
}
.cv-doc-md-preview .md-col-card {
  margin: 6px 0;
  padding: 6px 8px;
  border-radius: 6px;
  border: 1px dashed var(--border-strong);
  background: var(--surface-subtle);
}
.cv-doc-md-preview .md-col-meta {
  font-size: 10.5px;
  color: var(--ink-muted);
  margin-bottom: 5px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.cv-doc-md-preview .md-col-grid {
  display: flex;
  gap: 6px;
  width: 100%;
}
.cv-doc-md-preview .md-col-cell {
  min-width: 0;
  padding: 4px 7px;
  border-radius: 4px;
  border: 1px solid var(--border-default);
  background: var(--surface-card);
  font-size: 12.5px;
}
.cv-doc-md-preview .md-ul {
  list-style: disc;
  padding-left: 18px;
  margin: 4px 0;
}
.cv-doc-md-preview .md-li { margin: 2px 0; }
.cv-doc-md-preview .md-p { margin: 4px 0; }
.cv-doc-md-preview .md-hr {
  border: 0;
  border-top: 1px solid var(--border-strong);
  margin: 10px 0;
}
.cv-doc-md-preview .single-code {
  display: inline-block;
  padding: 0 5px;
  border-radius: 4px;
  background: var(--surface-subtle);
  border: 1px solid var(--border-default);
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 11.5px;
}
.cv-doc-md-preview .font-bg {
  padding: 0 4px;
  border-radius: 3px;
  color: #18181b;
}
.cv-doc-md-preview .cv-ic-grp {
  display: inline-flex;
  align-items: center;
  gap: 3px;
}
.cv-doc-md-preview .cv-ic svg {
  width: 13px;
  height: 13px;
  color: var(--accent-fg);
}
.cv-doc-md-preview table {
  width: 100%;
  border-collapse: collapse;
  margin: 8px 0;
  font-size: 12px;
}
.cv-doc-md-preview th, .cv-doc-md-preview td {
  border: 1px solid var(--border-default);
  padding: 5px 8px;
}
.cv-doc-md-preview th {
  background: var(--surface-subtle);
  font-weight: 600;
}
`

function sanitizeDemoDom(root: ParentNode): void {
  const blocked = root.querySelectorAll('script, iframe, object, embed, form, meta, link')
  for (const el of Array.from(blocked)) el.remove()
  for (const el of Array.from(root.querySelectorAll('*'))) {
    for (const attr of Array.from(el.attributes)) {
      const name = attr.name.toLowerCase()
      const val = attr.value.trim().toLowerCase()
      if (name.startsWith('on') || ((name === 'href' || name === 'src') && val.startsWith('javascript:'))) {
        el.removeAttribute(attr.name)
      }
    }
  }
}

/** 用真实同构引擎渲染「简历效果」画布片段 */
function LiveResumeSnippet({ md }: { md: string }) {
  const hostRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const host = hostRef.current
    if (!host) return
    const dom = convertResumeDOM(md, document)
    sanitizeDemoDom(dom)
    host.replaceChildren(dom)
  }, [md])

  return (
    <div className="cv-doc-paper">
      <style>{DEMO_PAPER_CSS}</style>
      <div ref={hostRef} />
    </div>
  )
}

/** 渲染去模板化 Word 级「MD 预览」（隐藏 ::: 指令，把单行 || 呈现为带列宽标签的富文本多栏卡片） */
function LiveMdPreviewSnippet({ md }: { md: string }) {
  const hostRef = useRef<HTMLDivElement>(null)

  const lines = useMemo(() => md.replace(/\r\n?/g, '\n').split('\n'), [md])

  useEffect(() => {
    const host = hostRef.current
    if (!host) return
    const frag = document.createDocumentFragment()

    const appendInlineHtml = (target: HTMLElement, rawText: string) => {
      const escaped = rawText.replace(/</g, '&lt;').replace(/>/g, '&gt;')
      const html = parseNormalText(escaped)
      const tpl = document.createElement('template')
      tpl.innerHTML = html
      sanitizeDemoDom(tpl.content)
      target.appendChild(tpl.content)
    }

    let i = 0
    while (i < lines.length) {
      const raw = lines[i]
      const trimmed = raw.trim()
      if (!trimmed) {
        i++
        continue
      }
      // 去模板化：静默跳过 ::: / ||| 容器结构行（与编辑器 MD 预览保持一致）
      if (/^:::\b|^:::$|^\|\|\|(?:\s|$)/.test(trimmed)) {
        i++
        continue
      }
      // 跳过注释行（教程说明注释）
      if (trimmed.startsWith('// ')) {
        i++
        continue
      }
      // GFM 表格块
      if (trimmed.startsWith('|') && i + 1 < lines.length && /^\|[\s:|-]+\|?$/.test(lines[i + 1].trim())) {
        const tableLines: string[] = [raw]
        i++
        while (i < lines.length && lines[i].trim().startsWith('|')) {
          tableLines.push(lines[i])
          i++
        }
        const dom = convertResumeDOM(tableLines.join('\n'), document)
        frag.appendChild(dom)
        continue
      }
      // 标题
      const heading = /^(#{1,3})\s+(.+)$/.exec(trimmed)
      if (heading) {
        const lvl = heading[1].length
        const el = document.createElement(lvl === 1 ? 'div' : lvl === 2 ? 'div' : 'div')
        el.className = lvl === 1 ? 'md-h1' : lvl === 2 ? 'md-h2' : 'md-h3'
        appendInlineHtml(el, heading[2])
        frag.appendChild(el)
        i++
        continue
      }
      // 分割线
      if (/^(?:---+|\*\*\*+)$/.test(trimmed)) {
        const hr = document.createElement('hr')
        hr.className = 'md-hr'
        frag.appendChild(hr)
        i++
        continue
      }
      // 无序列表块
      if (/^[-*+]\s+/.test(trimmed)) {
        const ul = document.createElement('ul')
        ul.className = 'md-ul'
        while (i < lines.length && /^[-*+]\s+/.test(lines[i].trim())) {
          const li = document.createElement('li')
          li.className = 'md-li'
          appendInlineHtml(li, lines[i].trim().replace(/^[-*+]\s+/, ''))
          ul.appendChild(li)
          i++
        }
        frag.appendChild(ul)
        continue
      }
      // 单行多栏 ||
      const singleCols = parseSingleLineCols(raw)
      if (singleCols) {
        const widths = resolveColumnWidths(singleCols.widths, singleCols.cols.length)
        const aligns = resolveColumnAligns(singleCols.aligns, singleCols.cols.length)
        const card = document.createElement('div')
        card.className = 'md-col-card'
        const meta = document.createElement('div')
        meta.className = 'md-col-meta'
        const lbl = document.createElement('span')
        lbl.textContent = `多栏 · ${singleCols.cols.length} 列（${formatRatioSummary(widths)}）`
        const alignLbl = document.createElement('span')
        alignLbl.textContent = aligns
          .map(a => (a === 'center' ? '居中' : a === 'right' ? '右对齐' : a === 'justify' ? '两端对齐' : '左对齐'))
          .join(' / ')
        meta.append(lbl, alignLbl)
        card.appendChild(meta)

        const grid = document.createElement('div')
        grid.className = 'md-col-grid'
        singleCols.cols.forEach((cellMd, idx) => {
          const cell = document.createElement('div')
          cell.className = 'md-col-cell'
          cell.style.flex = `1 1 ${widths[idx]}%`
          cell.style.textAlign = aligns[idx]
          appendInlineHtml(cell, cellMd)
          grid.appendChild(cell)
        })
        card.appendChild(grid)
        frag.appendChild(card)
        i++
        continue
      }
      // 头像/图片占位行
      const imgMatch = /^!\[([^\]]*)\]\(([^)]+)\)$/.exec(trimmed)
      if (imgMatch) {
        const chip = document.createElement('div')
        chip.className = 'md-col-card'
        chip.textContent = `🖼️ 图片：${imgMatch[1] || '插图'}（${imgMatch[2]}）`
        frag.appendChild(chip)
        i++
        continue
      }
      // 普通段落
      const p = document.createElement('p')
      p.className = 'md-p'
      appendInlineHtml(p, trimmed)
      frag.appendChild(p)
      i++
    }

    host.replaceChildren(frag)
  }, [lines])

  return (
    <div className="cv-doc-md-preview">
      <style>{DEMO_MD_PREVIEW_CSS}</style>
      <div ref={hostRef} />
    </div>
  )
}

export default function DocMarkdownDemo({
  label,
  code,
  defaultView = 'resume',
  onCopy,
  copied = false,
}: DocMarkdownDemoProps) {
  const [liveCode, setLiveCode] = useState(code)
  const [view, setView] = useState<DemoViewMode>(defaultView)
  const [split, setSplit] = useState(true)

  useEffect(() => {
    setLiveCode(code)
  }, [code])

  const isModified = liveCode !== code
  const renderableMd = useMemo(
    () =>
      liveCode
        .split('\n')
        .filter(line => !line.trim().startsWith('// '))
        .join('\n'),
    [liveCode],
  )

  return (
    <div className="rounded-[var(--radius-xl)] border border-[var(--border-default)] bg-[var(--surface-card)] overflow-hidden">
      {/* 顶栏：演示名称 + 三态预览切换 + 分屏对照 + 复制/重置 */}
      <div className="px-3 py-1.5 border-b border-[var(--border-default)] bg-[var(--surface-subtle)]/80 flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-[11.5px] font-semibold text-[var(--ink-primary)] truncate">{label}</span>
          <span className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded-[var(--radius-sm)] bg-[var(--accent-soft)] text-[var(--accent-fg)] text-[10px] font-medium shrink-0">
            实时互动演示
          </span>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap shrink-0">
          <div
            role="toolbar"
            aria-label="切换演示预览模式"
            className="inline-flex items-center gap-0.5 p-0.5 rounded-[var(--radius-md)] bg-[var(--surface-card)] border border-[var(--border-default)]"
          >
            {(
              [
                { id: 'source', label: '原始源码', icon: 'code' },
                { id: 'md', label: 'MD 预览', icon: 'edit' },
                { id: 'resume', label: '简历效果', icon: 'eye' },
              ] as const
            ).map(tab => {
              const active = !split && view === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setSplit(false)
                    setView(tab.id)
                  }}
                  className={`inline-flex items-center gap-1 h-6 px-2 rounded-[var(--radius-sm)] text-[11px] font-medium whitespace-nowrap cursor-pointer transition-colors ${
                    active
                      ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)]'
                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]'
                  }`}
                >
                  <Icon name={tab.icon} size={11.5} />
                  <span>{tab.label}</span>
                </button>
              )
            })}
          </div>

          <button
            type="button"
            aria-pressed={split}
            onClick={() => setSplit(v => !v)}
            title="左侧实时修改源码，右侧同步查看渲染效果"
            className={`hidden md:inline-flex items-center gap-1 h-6 px-2 rounded-[var(--radius-sm)] border text-[11px] font-medium whitespace-nowrap cursor-pointer transition-colors ${
              split
                ? 'border-[var(--brand-ring)]/50 bg-[var(--accent-soft)] text-[var(--accent-fg)]'
                : 'border-[var(--border-default)] bg-[var(--surface-card)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
            }`}
          >
            <Icon name="columns" size={11.5} />
            <span>源码+预览对照</span>
          </button>

          {isModified && (
            <button
              type="button"
              onClick={() => setLiveCode(code)}
              className="inline-flex items-center gap-1 h-6 px-2 rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--surface-card)] hover:border-[var(--brand-ring)] text-[11px] font-medium text-[var(--ink-secondary)] cursor-pointer transition-colors"
            >
              <Icon name="refresh" size={11} />
              <span>重置</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onCopy(liveCode)}
            className="inline-flex items-center gap-1 h-6 px-2 rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--surface-card)] hover:border-[var(--brand-ring)] hover:text-[var(--accent-fg)] text-[11px] font-medium text-[var(--ink-secondary)] cursor-pointer transition-colors"
          >
            <Icon name={copied ? 'check' : 'copy'} size={11.5} />
            <span>{copied ? '已复制' : '复制'}</span>
          </button>
        </div>
      </div>

      {/* 内容区：桌面分屏对照（左可编辑源码 + 右可切 MD 预览 / 简历效果），或单视图切换 */}
      {split ? (
        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[var(--border-default)]">
          <div className="flex flex-col bg-[var(--surface-canvas)]">
            <div className="px-3 py-1 border-b border-[var(--border-default)]/70 flex items-center justify-between text-[10.5px] text-[var(--ink-muted)]">
              <span>CVMD 1.0 源码（可直接编辑试效果）</span>
              <span className="font-studio-mono">LIVE</span>
            </div>
            <textarea
              aria-label={`${label} 源码编辑器`}
              value={liveCode}
              onChange={e => setLiveCode(e.target.value)}
              spellCheck={false}
              rows={Math.min(16, Math.max(5, liveCode.split('\n').length + 1))}
              className="w-full flex-1 p-3 bg-transparent font-studio-mono text-[11.5px] leading-[1.65] text-[var(--ink-primary)] outline-none resize-y"
            />
          </div>

          <div className="flex flex-col bg-[var(--surface-card)]">
            <div className="px-3 py-1 border-b border-[var(--border-default)]/70 flex items-center justify-between text-[10.5px] text-[var(--ink-muted)] bg-[var(--surface-subtle)]/40">
              <span>实时渲染预览</span>
              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  aria-pressed={view === 'md'}
                  onClick={() => setView('md')}
                  className={`px-1.5 py-0.5 rounded-[var(--radius-sm)] text-[10.5px] cursor-pointer transition-colors ${
                    view === 'md'
                      ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)] font-semibold'
                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  MD 预览
                </button>
                <button
                  type="button"
                  aria-pressed={view !== 'md'}
                  onClick={() => setView('resume')}
                  className={`px-1.5 py-0.5 rounded-[var(--radius-sm)] text-[10.5px] cursor-pointer transition-colors ${
                    view !== 'md'
                      ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)] font-semibold'
                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  简历效果
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-x-auto">
              {view === 'md' ? <LiveMdPreviewSnippet md={renderableMd} /> : <LiveResumeSnippet md={renderableMd} />}
            </div>
          </div>
        </div>
      ) : view === 'source' ? (
        <div className="bg-[var(--surface-canvas)]">
          <textarea
            aria-label={`${label} 源码编辑器`}
            value={liveCode}
            onChange={e => setLiveCode(e.target.value)}
            spellCheck={false}
            rows={Math.min(18, Math.max(5, liveCode.split('\n').length + 1))}
            className="w-full p-3.5 bg-transparent font-studio-mono text-[12px] leading-[1.65] text-[var(--ink-primary)] outline-none resize-y"
          />
        </div>
      ) : view === 'md' ? (
        <div className="overflow-x-auto">
          <LiveMdPreviewSnippet md={renderableMd} />
        </div>
      ) : (
        <div className="overflow-x-auto">
          <LiveResumeSnippet md={renderableMd} />
        </div>
      )}
    </div>
  )
}
