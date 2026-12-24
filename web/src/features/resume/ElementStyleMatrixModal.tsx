// 逐元素「间距与字号」可视化微调矩阵（动态检测当前简历真实出现的元素，仅展示当前在用元素，实时驱动画布与 PDF 导出）
import { useEffect, useState } from 'react'
import { useI18n } from '../../core/i18n'
import { Button, Dialog, Icon } from '../../design-system'
import {
  ELEMENT_STYLE_SPECS,
  type ElementStyleKey,
  type ElementStyleOverride,
  type InspectedElementInfo,
} from './renderContract'

export interface ElementStyleMatrixModalProps {
  open: boolean
  onClose: () => void
  value: Partial<Record<ElementStyleKey, ElementStyleOverride>> | undefined
  inspected: Partial<Record<ElementStyleKey, InspectedElementInfo>>
  onChange: (next: Partial<Record<ElementStyleKey, ElementStyleOverride>> | undefined) => void
}

function clampField(field: 'mt' | 'mb' | 'fs', raw: number): number {
  if (field === 'fs') return Math.min(36, Math.max(9, Number(raw.toFixed(1))))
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

  const updateField = (key: ElementStyleKey, field: 'mt' | 'mb' | 'fs', nextVal: number | undefined) => {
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

  const commitDraft = (key: ElementStyleKey, field: 'mt' | 'mb' | 'fs') => {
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
      return next
    })
    const nextMap = { ...value }
    delete nextMap[key]
    onChange(Object.keys(nextMap).length > 0 ? nextMap : undefined)
  }

  const fieldLabel = (field: 'mt' | 'mb' | 'fs') => {
    if (locale === 'en') return field === 'mt' ? 'top margin' : field === 'mb' ? 'bottom margin' : 'font size'
    return field === 'mt' ? '上边距' : field === 'mb' ? '下边距' : '字号'
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={locale === 'en' ? 'Fine-tune Element Spacing & Font Size' : '微调元素间距与字号'}
      description={
        locale === 'en'
          ? 'Showing only elements currently present in your resume. All edits sync live to preview, print PDF, and cloud export.'
          : '已智能筛出当前简历中实际出现的排版元素；修改实时生效并同步至打印 PDF、高清导出与分享页。'
      }
      size="lg"
    >
      <div className="space-y-3">
        <div className="overflow-x-auto border border-[var(--border-default)] rounded-[var(--radius-lg)]">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-[var(--surface-subtle)] text-[var(--ink-secondary)] border-b border-[var(--border-default)]">
                <th className="text-left font-medium px-3 py-2">
                  {locale === 'en' ? 'Element' : '简历元素'}
                </th>
                <th className="text-center font-medium px-2 py-2 w-[124px]">
                  {locale === 'en' ? 'Top (px)' : '上边距 (px)'}
                </th>
                <th className="text-center font-medium px-2 py-2 w-[124px]">
                  {locale === 'en' ? 'Bottom (px)' : '下边距 (px)'}
                </th>
                <th className="text-center font-medium px-2 py-2 w-[124px]">
                  {locale === 'en' ? 'Font (px)' : '字号 (px)'}
                </th>
                <th className="w-10 px-1 py-2" aria-label={locale === 'en' ? 'Reset row' : '还原单行'} />
              </tr>
            </thead>
            <tbody>
              {visibleSpecs.map(spec => {
                const rowVal = value?.[spec.key]
                const base = inspected[spec.key]
                const hasCustom = Boolean(rowVal && Object.keys(rowVal).length > 0)
                const elemName = locale === 'en' ? spec.en : spec.zh

                const renderStepper = (field: 'mt' | 'mb' | 'fs', step: number, baseNum: number | undefined) => {
                  const draftKey = `${spec.key}:${field}`
                  const current = rowVal?.[field]
                  const fallback = typeof baseNum === 'number' && Number.isFinite(baseNum) ? baseNum : field === 'fs' ? 14 : 0
                  const displayNum = current !== undefined ? current : fallback
                  const isEdited = current !== undefined
                  const inputValue = drafts[draftKey] !== undefined ? drafts[draftKey] : current !== undefined ? String(current) : ''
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
                        aria-label={locale === 'en' ? `Decrease ${elemName} ${fl}` : `减小${elemName}${fl}`}
                        onClick={() => updateField(spec.key, field, displayNum - step)}
                        className="h-full w-6 flex items-center justify-center text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] cursor-pointer"
                      >
                        <Icon name="minus" size={10.5} />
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
                            setDrafts(prev => {
                              const next = { ...prev }
                              delete next[draftKey]
                              return next
                            })
                            e.currentTarget.blur()
                          }
                        }}
                        className="w-11 h-full text-center font-studio-mono text-[11px] bg-transparent text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] outline-none"
                      />
                      <button
                        type="button"
                        aria-label={locale === 'en' ? `Increase ${elemName} ${fl}` : `增大${elemName}${fl}`}
                        onClick={() => updateField(spec.key, field, displayNum + step)}
                        className="h-full w-6 flex items-center justify-center text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] cursor-pointer border-l border-[var(--border-default)]"
                      >
                        <Icon name="plus" size={10.5} />
                      </button>
                    </div>
                  )
                }

                return (
                  <tr
                    key={spec.key}
                    className="border-b last:border-b-0 border-[var(--border-default)] hover:bg-[var(--surface-subtle)]/35"
                  >
                    <td className="px-3 py-2">
                      <div className="flex items-center gap-1.5">
                        <span className="font-medium text-[var(--ink-primary)]">{elemName}</span>
                        <code className="font-studio-mono text-[10px] px-1 py-0.5 rounded bg-[var(--surface-subtle)] text-[var(--ink-muted)]">
                          {spec.tagHint}
                        </code>
                      </div>
                    </td>
                    <td className="px-2 py-1.5 text-center">{renderStepper('mt', 1, base?.mt)}</td>
                    <td className="px-2 py-1.5 text-center">{renderStepper('mb', 1, base?.mb)}</td>
                    <td className="px-2 py-1.5 text-center">{renderStepper('fs', 0.5, base?.fs)}</td>
                    <td className="px-1 py-1.5 text-center">
                      {hasCustom && (
                        <button
                          type="button"
                          title={locale === 'en' ? 'Reset element' : '恢复该元素默认'}
                          aria-label={locale === 'en' ? `Reset ${spec.en}` : `恢复${spec.zh}默认`}
                          onClick={() => clearRow(spec.key)}
                          className="h-6 w-6 rounded-[4px] inline-flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--status-danger-fg)] hover:bg-[var(--surface-subtle)] cursor-pointer"
                        >
                          <Icon name="x" size={11.5} />
                        </button>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between gap-2 pt-1">
          <Button
            variant="ghost"
            size="sm"
            disabled={activeCount === 0}
            onClick={() => {
              setDrafts({})
              onChange(undefined)
            }}
          >
            {locale === 'en' ? 'Reset All to Template Default' : '恢复全部为模板默认'}
          </Button>
          <Button variant="primary" size="sm" onClick={onClose}>
            {locale === 'en' ? 'Done' : '完成'}
          </Button>
        </div>
      </div>
    </Dialog>
  )
}
