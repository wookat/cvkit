// 逐元素「间距、字号与字距」右侧无遮挡抽屉微调面板（边调边看左侧简历画布实时变化，四端同构同步）
import { useEffect, useState } from 'react'
import { useI18n } from '../../core/i18n'
import { Button, Drawer, Icon } from '../../design-system'
import {
  ELEMENT_STYLE_SPECS,
  type ElementStyleKey,
  type ElementStyleOverride,
  type InspectedElementInfo,
} from './renderContract'

type ElementStyleField = 'mt' | 'mb' | 'fs' | 'ls'

export interface ElementStyleMatrixModalProps {
  open: boolean
  onClose: () => void
  value: Partial<Record<ElementStyleKey, ElementStyleOverride>> | undefined
  inspected: Partial<Record<ElementStyleKey, InspectedElementInfo>>
  onChange: (next: Partial<Record<ElementStyleKey, ElementStyleOverride>> | undefined) => void
}

function clampField(field: ElementStyleField, raw: number): number {
  if (field === 'fs') return Math.min(36, Math.max(9, Number(raw.toFixed(1))))
  if (field === 'ls') return Math.min(4, Math.max(-1, Number(raw.toFixed(2))))
  return Math.min(64, Math.max(-12, Math.round(raw)))
}

export default function ElementStyleMatrixModal({
  open,
  onClose,
  value,
  inspected,
  onChange,
}: ElementStyleMatrixModalProps) {
  const { locale } = useI18n()
  const [drafts, setDrafts] = useState<Record<string, string>>({})

  useEffect(() => {
    if (open) setDrafts({})
  }, [open])

  const inspectedKeys = Object.keys(inspected)
  const visibleSpecs = ELEMENT_STYLE_SPECS.filter(spec => {
    if (inspectedKeys.length === 0) return true
    if (value?.[spec.key]) return true
    return inspected[spec.key]?.present === true
  })

  const activeCount = Object.keys(value ?? {}).length

  const updateField = (key: ElementStyleKey, field: ElementStyleField, nextVal: number | undefined) => {
    const draftKey = `${key}:${field}`
    setDrafts(prev => {
      if (!(draftKey in prev)) return prev
      const next = { ...prev }
      delete next[draftKey]
      return next
    })
    const nextMap: Partial<Record<ElementStyleKey, ElementStyleOverride>> = { ...(value ?? {}) }
    const curRow: ElementStyleOverride = { ...(nextMap[key] ?? {}) }
    if (nextVal === undefined || !Number.isFinite(nextVal)) {
      delete curRow[field]
    } else {
      curRow[field] = clampField(field, nextVal)
    }
    if (Object.keys(curRow).length === 0) {
      delete nextMap[key]
    } else {
      nextMap[key] = curRow
    }
    onChange(Object.keys(nextMap).length > 0 ? nextMap : undefined)
  }

  const commitDraft = (key: ElementStyleKey, field: ElementStyleField) => {
    const draftKey = `${key}:${field}`
    const raw = drafts[draftKey]
    if (raw === undefined) return
    const trimmed = raw.trim()
    if (!trimmed) {
      updateField(key, field, undefined)
      return
    }
    const n = Number(trimmed)
    if (Number.isFinite(n)) {
      updateField(key, field, n)
    } else {
      setDrafts(prev => {
        const next = { ...prev }
        delete next[draftKey]
        return next
      })
    }
  }

  const clearRow = (key: ElementStyleKey) => {
    if (!value?.[key]) return
    setDrafts(prev => {
      const next = { ...prev }
      delete next[`${key}:mt`]
      delete next[`${key}:mb`]
      delete next[`${key}:fs`]
      delete next[`${key}:ls`]
      return next
    })
    const nextMap = { ...value }
    delete nextMap[key]
    onChange(Object.keys(nextMap).length > 0 ? nextMap : undefined)
  }

  const fieldLabel = (field: ElementStyleField) => {
    if (locale === 'en') {
      return field === 'mt'
        ? 'top margin'
        : field === 'mb'
          ? 'bottom margin'
          : field === 'fs'
            ? 'font size'
            : 'letter spacing'
    }
    return field === 'mt' ? '上边距' : field === 'mb' ? '下边距' : field === 'fs' ? '字号' : '字间距'
  }

  return (
    <Drawer
      open={open}
      onClose={onClose}
      side="right"
      scrim="none"
      widthClass="w-full max-w-[560px]"
      title={(locale !== 'zh' && locale !== 'zh-TW') ? 'Element Spacing, Size & Tracking' : '精细调整元素间距与字距'}
      description={
        locale === 'en'
          ? 'Live-edit without covering the canvas. Only elements present in this resume are shown.'
          : '右侧无遮挡实时调节，边调边看左侧画布；自动筛选当前简历已用元素，同步导出 PDF。'
      }
      footer={
        <div className="w-full flex items-center justify-between gap-2">
          <Button
            variant="ghost"
            size="sm"
            disabled={activeCount === 0}
            onClick={() => {
              setDrafts({})
              onChange(undefined)
            }}
          >
            {(locale !== 'zh' && locale !== 'zh-TW') ? 'Reset All to Default' : '恢复全部默认'}
          </Button>
          <Button variant="primary" size="sm" onClick={onClose}>
            {(locale !== 'zh' && locale !== 'zh-TW') ? 'Done' : '完成'}
          </Button>
        </div>
      }
    >
      <div className="overflow-x-auto border border-[var(--border-default)] rounded-[var(--radius-lg)]">
        <table className="w-full text-xs border-collapse">
          <thead>
            <tr className="bg-[var(--surface-subtle)] text-[var(--ink-secondary)] border-b border-[var(--border-default)]">
              <th className="text-left font-medium px-2.5 py-2">
                {(locale !== 'zh' && locale !== 'zh-TW') ? 'Element' : '排版元素'}
              </th>
              <th className="text-center font-medium px-1.5 py-2 w-[96px]">
                {(locale !== 'zh' && locale !== 'zh-TW') ? 'Top' : '上距'}
              </th>
              <th className="text-center font-medium px-1.5 py-2 w-[96px]">
                {(locale !== 'zh' && locale !== 'zh-TW') ? 'Bottom' : '下距'}
              </th>
              <th className="text-center font-medium px-1.5 py-2 w-[96px]">
                {(locale !== 'zh' && locale !== 'zh-TW') ? 'Size' : '字号'}
              </th>
              <th className="text-center font-medium px-1.5 py-2 w-[96px]">
                {(locale !== 'zh' && locale !== 'zh-TW') ? 'Track' : '字距'}
              </th>
              <th className="w-7 px-0.5 py-2" aria-label={(locale !== 'zh' && locale !== 'zh-TW') ? 'Reset row' : '还原单行'} />
            </tr>
          </thead>
          <tbody>
            {visibleSpecs.map(spec => {
              const rowVal = value?.[spec.key]
              const base = inspected[spec.key]
              const hasCustom = Boolean(rowVal && Object.keys(rowVal).length > 0)
              const elemName = (locale !== 'zh' && locale !== 'zh-TW') ? spec.en : spec.zh

              const renderStepper = (field: ElementStyleField, step: number, baseNum: number | undefined) => {
                const draftKey = `${spec.key}:${field}`
                const current = rowVal?.[field]
                const fallback =
                  typeof baseNum === 'number' && Number.isFinite(baseNum) ? baseNum : field === 'fs' ? 14 : 0
                const displayNum = current !== undefined ? current : fallback
                const isEdited = current !== undefined
                const inputValue =
                  drafts[draftKey] !== undefined ? drafts[draftKey] : current !== undefined ? String(current) : ''
                const fl = fieldLabel(field)
                return (
                  <div
                    className={`inline-flex items-center h-7 rounded-[var(--radius-sm)] border overflow-hidden ${
                      isEdited
                        ? 'border-[var(--brand-ring)] bg-[var(--accent-soft)]/35'
                        : 'border-[var(--border-default)] bg-[var(--surface-card)]'
                    }`}
                  >
                    <button
                      type="button"
                      aria-label={(locale !== 'zh' && locale !== 'zh-TW') ? `Decrease ${elemName} ${fl}` : `减小${elemName}${fl}`}
                      onClick={() => updateField(spec.key, field, displayNum - step)}
                      className="h-full w-5 flex items-center justify-center text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] cursor-pointer border-r border-[var(--border-default)]"
                    >
                      <Icon name="minus" size={10} />
                    </button>
                    <input
                      type="text"
                      inputMode="decimal"
                      aria-label={`${elemName} ${fl}`}
                      value={inputValue}
                      placeholder={String(fallback)}
                      onFocus={e => {
                        setDrafts(prev => ({
                          ...prev,
                          [draftKey]: current !== undefined ? String(current) : '',
                        }))
                        e.currentTarget.select()
                      }}
                      onChange={e => setDrafts(prev => ({ ...prev, [draftKey]: e.target.value }))}
                      onBlur={() => commitDraft(spec.key, field)}
                      onKeyDown={e => {
                        if (e.key === 'Enter') {
                          e.preventDefault()
                          commitDraft(spec.key, field)
                          e.currentTarget.blur()
                        } else if (e.key === 'Escape') {
                          e.stopPropagation()
                          setDrafts(prev => {
                            const next = { ...prev }
                            delete next[draftKey]
                            return next
                          })
                          e.currentTarget.blur()
                        }
                      }}
                      className="w-10 h-full text-center font-studio-mono text-[11px] bg-transparent text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] outline-none"
                    />
                    <button
                      type="button"
                      aria-label={(locale !== 'zh' && locale !== 'zh-TW') ? `Increase ${elemName} ${fl}` : `增大${elemName}${fl}`}
                      onClick={() => updateField(spec.key, field, displayNum + step)}
                      className="h-full w-5 flex items-center justify-center text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] cursor-pointer border-l border-[var(--border-default)]"
                    >
                      <Icon name="plus" size={10} />
                    </button>
                  </div>
                )
              }

              return (
                <tr
                  key={spec.key}
                  className="border-b last:border-b-0 border-[var(--border-default)] hover:bg-[var(--surface-subtle)]/35"
                >
                  <td className="px-2.5 py-2" title={spec.selector}>
                    <span className="font-medium text-[var(--ink-primary)] whitespace-nowrap">{elemName}</span>
                  </td>
                  <td className="px-1 py-1.5 text-center">{renderStepper('mt', 1, base?.mt)}</td>
                  <td className="px-1 py-1.5 text-center">{renderStepper('mb', 1, base?.mb)}</td>
                  <td className="px-1 py-1.5 text-center">{renderStepper('fs', 0.5, base?.fs)}</td>
                  <td className="px-1 py-1.5 text-center">{renderStepper('ls', 0.2, base?.ls)}</td>
                  <td className="px-0.5 py-1.5 text-center">
                    {hasCustom && (
                      <button
                        type="button"
                        title={(locale !== 'zh' && locale !== 'zh-TW') ? 'Reset element' : '恢复该元素默认'}
                        aria-label={(locale !== 'zh' && locale !== 'zh-TW') ? `Reset ${spec.en}` : `恢复${spec.zh}默认`}
                        onClick={() => clearRow(spec.key)}
                        className="h-6 w-6 rounded-[var(--radius-sm)] inline-flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--status-danger-fg)] hover:bg-[var(--surface-subtle)] cursor-pointer"
                      >
                        <Icon name="x" size={11} />
                      </button>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </Drawer>
  )
}
