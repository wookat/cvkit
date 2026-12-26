// 可搜索下拉组合框原语：基于 @base-ui/react/combobox 无头底座（支持分组筛选、模糊搜索与 allowCustomValue 自由输入）
import { Combobox as BaseCombobox } from '@base-ui/react/combobox'
import { Fragment, useEffect, useId, useMemo, useState } from 'react'
import { Icon } from './Icon'
import type { SelectOption, SelectSize } from './Select'

export interface ComboboxProps {
  value: string
  onValueChange: (value: string) => void
  options: ReadonlyArray<SelectOption>
  allowCustomValue?: boolean
  placeholder?: string
  emptyText?: string
  label?: string
  hint?: string
  error?: string
  ariaLabel?: string
  id?: string
  controlSize?: SelectSize
  disabled?: boolean
  wrapperClassName?: string
  className?: string
  popupClassName?: string
}

const SIZE_CLS: Record<SelectSize, string> = {
  xs: 'h-6 text-[11px] rounded-[var(--radius-sm)]',
  sm: 'h-8 text-[12.5px] rounded-[var(--radius-md)]',
  md: 'h-9 text-[13px] rounded-[var(--radius-md)]',
  lg: 'h-10 text-[13.5px] rounded-[var(--radius-lg)]',
}

export function Combobox({
  value,
  onValueChange,
  options,
  allowCustomValue = false,
  placeholder = '搜索或选择…',
  emptyText = '无匹配项',
  label,
  hint,
  error,
  ariaLabel,
  id,
  controlSize = 'md',
  disabled = false,
  wrapperClassName = '',
  className = '',
  popupClassName = '',
}: ComboboxProps) {
  const autoId = useId()
  const fieldId = id ?? autoId
  const descId = error ? `${fieldId}-err` : hint ? `${fieldId}-hint` : undefined

  const matched = useMemo(() => options.find(o => o.value === value) ?? null, [options, value])
  const displayValue = useMemo(() => {
    if (!allowCustomValue && value === '') return ''
    return matched ? matched.label : value
  }, [allowCustomValue, matched, value])
  const effectivePlaceholder = !allowCustomValue && value === '' && matched ? matched.label : placeholder

  const [query, setQuery] = useState(() => displayValue)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    setQuery(displayValue)
  }, [displayValue])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q || (matched && query === matched.label)) return options
    return options.filter(
      o =>
        o.label.toLowerCase().includes(q) ||
        o.value.toLowerCase().includes(q) ||
        (o.keywords || '').toLowerCase().includes(q) ||
        (o.group || '').toLowerCase().includes(q) ||
        (o.description || '').toLowerCase().includes(q),
    )
  }, [options, query, matched])

  const grouped = useMemo(() => {
    const map = new Map<string, SelectOption[]>()
    for (const opt of filtered) {
      const k = opt.group ?? ''
      const arr = map.get(k)
      if (arr) arr.push(opt)
      else map.set(k, [opt])
    }
    return [...map.entries()]
  }, [filtered])

  return (
    <div className={`flex flex-col gap-1 min-w-0 ${wrapperClassName}`}>
      {label && (
        <label htmlFor={fieldId} className="text-[11px] font-medium text-[var(--ink-secondary)]">
          {label}
        </label>
      )}
      <BaseCombobox.Root
        open={open}
        onOpenChange={nextOpen => {
          setOpen(nextOpen)
          if (!nextOpen && !allowCustomValue) {
            setQuery(displayValue)
          }
        }}
        value={matched ? matched.value : allowCustomValue ? value : null}
        itemToStringLabel={val => {
          if (!allowCustomValue && val === '') return ''
          return options.find(o => o.value === val)?.label ?? String(val ?? '')
        }}
        inputValue={query}
        disabled={disabled}
        onInputValueChange={(nextInput, details) => {
          if (details.reason === 'item-press') return
          setQuery(nextInput)
          if (allowCustomValue) {
            onValueChange(nextInput)
          }
        }}
        onValueChange={nextVal => {
          if (typeof nextVal === 'string') {
            const hit = options.find(o => o.value === nextVal)
            onValueChange(nextVal)
            setQuery(!allowCustomValue && nextVal === '' ? '' : hit ? hit.label : nextVal)
            setOpen(false)
          }
        }}
      >
        <div
          className={`relative flex items-center w-full border bg-[var(--surface-subtle)] transition-colors duration-150 hover:bg-[var(--surface-hover)] hover:border-[var(--border-strong)] focus-within:bg-[var(--surface-card)] focus-within:border-[var(--brand-ring)] ${SIZE_CLS[controlSize]} ${
            error ? 'border-[var(--status-danger-fg)]' : 'border-[var(--border-default)]'
          } ${disabled ? 'opacity-50 cursor-not-allowed' : ''} ${className}`}
        >
          <BaseCombobox.Input
            id={fieldId}
            aria-label={!label ? ariaLabel || effectivePlaceholder : undefined}
            aria-invalid={error ? 'true' : undefined}
            aria-describedby={descId}
            placeholder={effectivePlaceholder}
            className="w-full h-full bg-transparent pl-2.5 pr-7 text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none truncate"
          />
          <BaseCombobox.Trigger
            aria-label="展开选项列表"
            className="absolute right-0 inset-y-0 px-2 flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink-primary)] cursor-pointer"
          >
            <Icon name="chevron-down" size={controlSize === 'xs' ? 12 : 14} />
          </BaseCombobox.Trigger>
        </div>

        <BaseCombobox.Portal>
          <BaseCombobox.Positioner
            side="bottom"
            align="start"
            sideOffset={4}
            collisionPadding={10}
            className="z-[var(--z-popover)]"
          >
            <BaseCombobox.Popup
              style={{ animation: 'studioPopIn var(--dur-fast) var(--ease-out)' }}
              className={`min-w-[var(--anchor-width)] max-w-[min(360px,92vw)] max-h-[min(320px,60vh)] overflow-y-auto rounded-[var(--radius-lg)] border border-[var(--border-floating)] bg-[var(--surface-card)] text-[var(--ink-primary)] p-1.5 ${popupClassName}`}
            >
              {filtered.length === 0 ? (
                <div className="px-2.5 py-4 text-center text-[12px] text-[var(--ink-muted)]">
                  {allowCustomValue && query.trim() ? `直接使用自定义值「${query.trim()}」` : emptyText}
                </div>
              ) : (
                <BaseCombobox.List className="space-y-0.5">
                  {grouped.map(([groupName, groupItems], gIdx) => (
                    <Fragment key={groupName || '__default'}>
                      {gIdx > 0 && <BaseCombobox.Separator className="my-1 h-px bg-[var(--border-default)]" />}
                      {groupName ? (
                        <BaseCombobox.Group>
                          <BaseCombobox.GroupLabel className="px-2 py-1 text-[11px] font-semibold text-[var(--ink-muted)] select-none">
                            {groupName}
                          </BaseCombobox.GroupLabel>
                          {groupItems.map(opt => (
                            <ComboboxOptionRow key={`${groupName}:${opt.value}`} opt={opt} />
                          ))}
                        </BaseCombobox.Group>
                      ) : (
                        groupItems.map(opt => <ComboboxOptionRow key={opt.value} opt={opt} />)
                      )}
                    </Fragment>
                  ))}
                </BaseCombobox.List>
              )}
            </BaseCombobox.Popup>
          </BaseCombobox.Positioner>
        </BaseCombobox.Portal>
      </BaseCombobox.Root>

      {error ? (
        <span id={`${fieldId}-err`} className="text-[11px] text-[var(--status-danger-fg)]" role="alert">
          {error}
        </span>
      ) : hint ? (
        <span id={`${fieldId}-hint`} className="text-[11px] text-[var(--ink-muted)]">
          {hint}
        </span>
      ) : null}
    </div>
  )
}

function ComboboxOptionRow({ opt }: { opt: SelectOption }) {
  return (
    <BaseCombobox.Item
      value={opt.value}
      disabled={opt.disabled}
      className="flex items-start gap-2 w-full rounded-[var(--radius-md)] px-2 py-1.5 text-left text-[12px] text-[var(--ink-primary)] cursor-pointer select-none outline-none transition-colors data-[highlighted]:bg-[var(--surface-subtle)] data-[selected]:bg-[var(--accent-soft)] data-[selected]:text-[var(--accent-fg)] data-[disabled]:opacity-45 data-[disabled]:cursor-not-allowed"
    >
      <BaseCombobox.ItemIndicator className="w-3.5 h-4 flex items-center justify-center shrink-0 text-[var(--accent-fg)]">
        <Icon name="check" size={13} />
      </BaseCombobox.ItemIndicator>
      <div className="min-w-0 flex-1">
        <span className="block truncate font-medium">{opt.label}</span>
        {opt.description && (
          <span className="block text-[11px] text-[var(--ink-muted)] truncate mt-0.5">{opt.description}</span>
        )}
      </div>
    </BaseCombobox.Item>
  )
}
