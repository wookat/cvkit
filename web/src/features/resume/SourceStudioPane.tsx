// 增强版「原始源码」工作室窗格：CVMD 1.0 语义高亮 + 章节/区块一键折叠 + 快捷格式/图标/多栏插入条 + 选区自适应浮动气泡 + 实时修改前后 Diff 对比视图
import { markdown } from '@codemirror/lang-markdown'
import { foldAll, unfoldAll } from '@codemirror/language'
import { EditorView } from '@codemirror/view'
import CodeMirror, { type ReactCodeMirrorRef } from '@uiw/react-codemirror'
import { forwardRef, useImperativeHandle, useMemo, useRef, useState } from 'react'
import { computeSimpleLineDiff } from '../../../../shared/cvmdPrompt'
import type { AgentQuoteItem } from '../../../../shared/types'
import { useI18n } from '../../core/i18n'
import { Button, DropdownMenu, Icon } from '../../design-system'
import { createAtelierCmExtensions } from './atelierCmTheme'
import { getInsertSnippets, type InsertSnippet } from './insertSnippets'
import SelectionActionBubble, { type SelectionBubbleAnchor } from './SelectionActionBubble'

const QUICK_ICONS = [
  { code: ':phone:', zh: '电话 :phone:', en: 'Phone :phone:' },
  { code: ':email:', zh: '邮箱 :email:', en: 'Email :email:' },
  { code: ':location:', zh: '城市 :location:', en: 'Location :location:' },
  { code: ':github:', zh: 'GitHub :github:', en: 'GitHub :github:' },
  { code: ':linkedin:', zh: 'LinkedIn :linkedin:', en: 'LinkedIn :linkedin:' },
  { code: ':globe:', zh: '个人站 :globe:', en: 'Website :globe:' },
  { code: ':wechat:', zh: '微信 :wechat:', en: 'WeChat :wechat:' },
  { code: ':school:', zh: '教育 :school:', en: 'School :school:' },
  { code: ':work:', zh: '工作 :work:', en: 'Work :work:' },
  { code: ':trophy:', zh: '奖项 :trophy:', en: 'Award :trophy:' },
] as const

interface SourceSelBubble {
  text: string
  from: number
  to: number
  line: number
  endLine: number
  anchor: SelectionBubbleAnchor
}

export interface SourceStudioPaneProps {
  md: string
  baselineMd: string
  previousMd?: string
  dark: boolean
  onChange: (nextMd: string) => void
  onInsertSnippet?: (snippet: InsertSnippet) => void
  onQuoteToAgent?: (quote: Omit<AgentQuoteItem, 'id'>) => void
  onSaveToMaster?: (sel: { text: string; sectionTitle?: string }) => void
  onAddReviewComment?: (c: {
    source: 'source'
    line?: number
    endLine?: number
    excerpt: string
    comment: string
  }) => void
}

const SourceStudioPane = forwardRef<ReactCodeMirrorRef, SourceStudioPaneProps>(function SourceStudioPane(
  { md, baselineMd, previousMd, dark, onChange, onInsertSnippet, onQuoteToAgent, onSaveToMaster, onAddReviewComment },
  ref,
) {
  const { locale } = useI18n()
  const isZh = locale === 'zh' || locale === 'zh-TW'
  const snippets = useMemo(() => getInsertSnippets(locale), [locale])
  const innerRef = useRef<ReactCodeMirrorRef>(null)
  const lastSelRef = useRef<{ from: number; to: number } | null>(null)
  useImperativeHandle(ref, () => ({
    get editor() {
      return innerRef.current?.editor ?? null
    },
    get state() {
      return innerRef.current?.state
    },
    get view() {
      return innerRef.current?.view
    },
  }))

  const [diffMode, setDiffMode] = useState(false)
  const [diffTarget, setDiffTarget] = useState<'baseline' | 'previous'>('baseline')
  const [selBubble, setSelBubble] = useState<SourceSelBubble | null>(null)

  const syncSelectionBubble = (view: EditorView) => {
    const sel = view.state.selection.main
    lastSelRef.current = { from: sel.from, to: sel.to }
    if (sel.empty || !view.hasFocus) {
      setSelBubble(null)
      return
    }
    const text = view.state.doc.sliceString(sel.from, sel.to).trim()
    if (!text) {
      setSelBubble(null)
      return
    }
    const startCoords = view.coordsAtPos(sel.from)
    const endCoords = view.coordsAtPos(sel.to)
    if (!startCoords || !endCoords) {
      setSelBubble(null)
      return
    }
    const startLine = view.state.doc.lineAt(sel.from).number
    const endLine = view.state.doc.lineAt(sel.to).number
    setSelBubble({
      text: text.slice(0, 1800),
      from: sel.from,
      to: sel.to,
      line: startLine,
      endLine,
      anchor: {
        top: Math.min(startCoords.top, endCoords.top),
        bottom: Math.max(startCoords.bottom, endCoords.bottom),
        left: (startCoords.left + endCoords.left) / 2,
      },
    })
  }

  const selectionExt = useMemo(
    () =>
      EditorView.updateListener.of(update => {
        if (update.selectionSet || update.focusChanged || update.docChanged) {
          syncSelectionBubble(update.view)
        }
      }),
    [],
  )

  const extensions = useMemo(
    () => [markdown(), ...createAtelierCmExtensions(dark), selectionExt],
    [dark, selectionExt],
  )

  const wrapSelection = (before: string, after: string, fallbackText = '文本') => {
    const view = innerRef.current?.view
    if (!view) return
    const sel = view.state.selection.main
    const chosen = view.state.doc.sliceString(sel.from, sel.to)
    let replacement: string
    if (chosen && chosen.startsWith(before) && chosen.endsWith(after) && chosen.length > before.length + after.length) {
      replacement = chosen.slice(before.length, chosen.length - after.length)
    } else {
      replacement = `${before}${chosen || fallbackText}${after}`
    }
    view.dispatch({
      changes: { from: sel.from, to: sel.to, insert: replacement },
      selection: {
        anchor: sel.from + (chosen ? 0 : before.length),
        head: sel.from + (chosen ? replacement.length : before.length + fallbackText.length),
      },
    })
    view.focus()
  }

  const insertAtCursor = (snippet: string) => {
    const view = innerRef.current?.view
    if (!view) return
    const docLen = view.state.doc.length
    const activeSel = view.state.selection.main
    const saved = lastSelRef.current
    const from = Math.min(docLen, Math.max(0, view.hasFocus ? activeSel.from : (saved?.from ?? activeSel.from)))
    const to = Math.min(docLen, Math.max(from, view.hasFocus ? activeSel.to : (saved?.to ?? activeSel.to)))
    view.dispatch({
      changes: { from, to, insert: snippet },
      selection: { anchor: from + snippet.length },
    })
    lastSelRef.current = { from: from + snippet.length, to: from + snippet.length }
    view.focus()
  }

  const compareBase = diffTarget === 'previous' && previousMd !== undefined ? previousMd : baselineMd
  const diffStats = useMemo(() => {
    if (!diffMode) return { rows: [], added: 0, removed: 0 }
    const rows = computeSimpleLineDiff(compareBase, md)
    let added = 0
    let removed = 0
    for (const r of rows) {
      if (r.kind === 'add') added++
      else if (r.kind === 'del') removed++
    }
    return { rows, added, removed }
  }, [compareBase, diffMode, md])

  return (
    <div className="h-full flex flex-col bg-[var(--surface-card)] relative">
      {/* 源码模式快捷工具条：像 MD 预览一样直接插格式/多栏/图标 + 折叠展开 + 对比 Diff */}
      <div className="flex flex-wrap items-center gap-0.5 px-2.5 py-1 min-h-9 border-b border-[var(--border-default)] bg-[var(--surface-subtle)]/70 shrink-0">
        {!diffMode && (
          <>
            <Button
              variant="ghost"
              size="sm"
              className="h-7 px-1.5 shrink-0"
              title={isZh ? '加粗选中文字（**文字**）' : 'Bold (**text**)'}
              onMouseDown={e => e.preventDefault()}
              onClick={() => wrapSelection('**', '**', isZh ? '重点内容' : 'Bold text')}
            >
              <Icon name="bold" size={13} />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="h-7 px-1.5 shrink-0"
              title={isZh ? '斜体（*文字*）' : 'Italic (*text*)'}
              onMouseDown={e => e.preventDefault()}
              onClick={() => wrapSelection('*', '*', isZh ? '斜体内容' : 'Italic text')}
            >
              <Icon name="italic" size={13} />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="h-7 px-1.5 shrink-0"
              title={isZh ? '行内技能/标签胶囊（`标签`）' : 'Inline tag (`Tag`)'}
              onMouseDown={e => e.preventDefault()}
              onClick={() => wrapSelection('`', '`', isZh ? '技能标签' : 'Skill')}
            >
              <Icon name="code" size={13} />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="h-7 px-1.5 shrink-0 text-[11px] font-semibold"
              title={isZh ? '荧光高亮（==文字==）' : 'Highlight (==text==)'}
              onMouseDown={e => e.preventDefault()}
              onClick={() => wrapSelection('==', '==', isZh ? '核心成果' : 'Key impact')}
            >
              <span className="px-1 py-[1px] rounded-[3px] bg-[#fef08a]/85 text-[#713f12]">
                {isZh ? '高亮' : 'Mark'}
              </span>
            </Button>
            <span className="h-4 w-px bg-[var(--border-default)] mx-1 shrink-0" aria-hidden="true" />
            <Button
              variant="ghost"
              size="sm"
              icon="columns"
              className="h-7 px-1.5 shrink-0 text-[11px]"
              title={isZh ? '在光标处插入 CVMD 1.0 三栏对齐行' : 'Insert CVMD 3-column aligned row'}
              onMouseDown={e => e.preventDefault()}
              onClick={() =>
                insertAtCursor(
                  isZh
                    ? '\n{46L 30C 24R} **公司 / 学校名称** || 岗位 / 专业 || 2024.06 - 至今\n'
                    : '\n{46L 30C 24R} **Company / School** || Role / Degree || 2024 – Present\n',
                )
              }
            >
              {isZh ? '多栏' : 'Cols'}
            </Button>
            <DropdownMenu
              align="left"
              widthClass="min-w-[168px]"
              trigger={({ open, toggle }) => (
                <Button
                  variant={open ? 'accent' : 'ghost'}
                  size="sm"
                  iconRight="chevron-down"
                  className="h-7 px-1.5 shrink-0 text-[11px]"
                  aria-expanded={open}
                  onMouseDown={e => e.preventDefault()}
                  onClick={toggle}
                >
                  {isZh ? '图标' : 'Icons'}
                </Button>
              )}
              items={QUICK_ICONS.map(ic => ({
                id: ic.code,
                label: isZh ? ic.zh : ic.en,
                onSelect: () => insertAtCursor(`${ic.code} `),
              }))}
            />
            {onInsertSnippet && (
              <DropdownMenu
                align="left"
                widthClass="min-w-[230px]"
                trigger={({ open, toggle }) => (
                  <Button
                    variant={open ? 'accent' : 'secondary'}
                    size="sm"
                    icon="plus"
                    iconRight="chevron-down"
                    className="h-7 px-2 shrink-0"
                    aria-expanded={open}
                    onMouseDown={e => e.preventDefault()}
                    onClick={toggle}
                  >
                    {isZh ? '插入模块' : 'Insert'}
                  </Button>
                )}
                items={snippets.map((s, idx) => ({
                  id: s.id,
                  label: s.label,
                  hint: s.category === 'section' ? (isZh ? '经历' : 'Section') : isZh ? '排版' : 'Layout',
                  dividerBefore: idx > 0 && snippets[idx - 1].category !== s.category,
                  onSelect: () => onInsertSnippet(s),
                }))}
              />
            )}
            <span className="h-4 w-px bg-[var(--border-default)] mx-1 shrink-0" aria-hidden="true" />
            <Button
              variant="ghost"
              size="sm"
              className="h-7 px-1.5 text-[11px] shrink-0"
              title={isZh ? '折叠全部章节与 ::: 区块' : 'Fold all sections'}
              onClick={() => {
                const view = innerRef.current?.view
                if (view) foldAll(view)
              }}
            >
              {isZh ? '全部折叠' : 'Fold'}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="h-7 px-1.5 text-[11px] shrink-0"
              title={isZh ? '展开全部折叠内容' : 'Unfold all sections'}
              onClick={() => {
                const view = innerRef.current?.view
                if (view) unfoldAll(view)
              }}
            >
              {isZh ? '展开' : 'Unfold'}
            </Button>
          </>
        )}

        {diffMode && (
          <div className="flex items-center gap-1.5 text-[11px]">
            <span className="font-semibold text-[var(--ink-primary)]">
              {isZh ? '修改前后对比：' : 'Diff:'}
            </span>
            <div className="inline-flex items-center p-0.5 rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--surface-card)]">
              <button
                type="button"
                aria-pressed={diffTarget === 'baseline'}
                onClick={() => setDiffTarget('baseline')}
                className={`h-5 px-2 rounded-[3px] text-[10.5px] cursor-pointer ${
                  diffTarget === 'baseline'
                    ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)] font-medium'
                    : 'text-[var(--ink-secondary)]'
                }`}
              >
                {isZh ? '对比初始打开' : 'vs Initial'}
              </button>
              {previousMd !== undefined && (
                <button
                  type="button"
                  aria-pressed={diffTarget === 'previous'}
                  onClick={() => setDiffTarget('previous')}
                  className={`h-5 px-2 rounded-[3px] text-[10.5px] cursor-pointer ${
                    diffTarget === 'previous'
                      ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)] font-medium'
                      : 'text-[var(--ink-secondary)]'
                  }`}
                >
                  {isZh ? '对比上一步改动前' : 'vs Previous'}
                </button>
              )}
            </div>
            <span className="font-studio-mono tabular-nums flex items-center gap-1.5 ml-1">
              <span className="text-[var(--status-success-fg)]">+{diffStats.added}</span>
              <span className="text-[var(--status-danger-fg)]">-{diffStats.removed}</span>
            </span>
          </div>
        )}

        <Button
          variant={diffMode ? 'accent' : 'secondary'}
          size="sm"
          icon="git-compare"
          className="h-7 px-2 ml-auto shrink-0 text-[11px]"
          title={isZh ? '切换查看修改前后红删绿增 Diff 对比' : 'Toggle line-by-line diff view'}
          onClick={() => {
            setSelBubble(null)
            setDiffMode(v => !v)
          }}
        >
          {diffMode ? (isZh ? '返回编辑源码' : 'Back to Code') : isZh ? '对比 Diff' : 'Diff'}
        </Button>
      </div>

      {/* 主区域：CodeMirror 源码编辑 OR 实时修改前后 Diff 视图 */}
      {diffMode ? (
        <div className="flex-1 min-h-0 overflow-auto bg-[var(--surface-canvas)] font-studio-mono text-[12px] leading-[1.65]">
          {diffStats.added === 0 && diffStats.removed === 0 ? (
            <div className="p-8 text-center text-xs text-[var(--ink-muted)]">
              当前源码与对比基线完全一致，暂无新增或删除行。
            </div>
          ) : (
            <div className="divide-y divide-[var(--border-default)]/40">
              {diffStats.rows.map((row, idx) => {
                const bg =
                  row.kind === 'add'
                    ? 'bg-[var(--status-success-bg)] text-[var(--status-success-fg)]'
                    : row.kind === 'del'
                      ? 'bg-[var(--status-danger-bg)] text-[var(--status-danger-fg)] line-through opacity-85'
                      : 'bg-[var(--surface-card)] text-[var(--ink-secondary)]'
                const sign = row.kind === 'add' ? '+' : row.kind === 'del' ? '-' : ' '
                return (
                  <div key={idx} className={`flex items-start px-3 py-0.5 ${bg}`}>
                    <span className="w-8 shrink-0 text-[10.5px] opacity-60 select-none text-right pr-2">
                      {idx + 1}
                    </span>
                    <span className="w-4 shrink-0 font-bold select-none">{sign}</span>
                    <span className="flex-1 whitespace-pre-wrap break-all">{row.text || ' '}</span>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      ) : (
        <div
          className="flex-1 min-h-0"
          onScroll={() => {
            if (selBubble) setSelBubble(null)
          }}
        >
          <CodeMirror
            ref={innerRef}
            value={md}
            height="100%"
            style={{ height: '100%' }}
            theme={dark ? 'dark' : 'light'}
            extensions={extensions}
            onChange={onChange}
          />
        </div>
      )}

      {/* 原始源码选区自适应悬浮条（B/I/标签/高亮 + 引用到 Agent + 批注） */}
      {selBubble && !diffMode && (
        <SelectionActionBubble
          anchor={selBubble.anchor}
          lineLabel={selBubble.endLine > selBubble.line ? `L${selBubble.line}-L${selBubble.endLine}` : `L${selBubble.line}`}
          showFormat
          onFormat={kind => {
            if (kind === 'strong') wrapSelection('**', '**')
            else if (kind === 'i') wrapSelection('*', '*')
            else if (kind === 'code') wrapSelection('`', '`')
            else if (kind === 'highlight') wrapSelection('==', '==')
          }}
          onQuote={
            onQuoteToAgent
              ? () => {
                  onQuoteToAgent({
                    kind: 'text',
                    source: 'source',
                    text: selBubble.text,
                    line: selBubble.line,
                    endLine: selBubble.endLine,
                  })
                }
              : undefined
          }
          onSaveToMaster={
            onSaveToMaster
              ? () => {
                  onSaveToMaster({ text: selBubble.text })
                }
              : undefined
          }
          onSubmitComment={
            onAddReviewComment
              ? comment => {
                  onAddReviewComment({
                    source: 'source',
                    line: selBubble.line,
                    endLine: selBubble.endLine,
                    excerpt: selBubble.text.slice(0, 140),
                    comment,
                  })
                }
              : undefined
          }
          onClose={() => setSelBubble(null)}
        />
      )}
    </div>
  )
})

export default SourceStudioPane
