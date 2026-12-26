// 自定义下拉选择器原语：基于 @base-ui/react/select 无头底座（100% 取代系统原生 <select>、支持分组/说明/空值占位/Portal 防裁剪/浅深双色一致）
import { Select as BaseSelect } from '@base-ui/react/select'
import {
  Children,
  Fragment,
  isValidElement,
  useId,
  useMemo,
  type ReactElement,
  type ReactNode,
} from 'react'
import { Icon } from './Icon'

const EMPTY_VALUE_SENTINEL = '__cvkit_select_empty__'

export interface SelectOption {
  value: string
  label: string
  description?: string
  keywords?: string
  group?: string
  disabled?: boolean
}

export type SelectSize = 'xs' | 'sm' | 'md' | 'lg'

export interface SelectProps {
  value: string | number
  onValueChange?: (value: string) => void
  /** 过渡兼容签名（全站迁移至 options + onValueChange 后可移除） */
  onChange?: (e: { target: { value: string } }) => void
  options?: ReadonlyArray<SelectOption>
  children?: ReactNode
  placeholder?: string
  label?: string
  hint?: string
  error?: string
  ariaLabel?: string
  'aria-label'?: string
  id?: string
  controlSize?: SelectSize
  disabled?: boolean
  wrapperClassName?: string
  className?: string
  popupClassName?: string
}

const SIZE_CLS: Record<SelectSize, string> = {
  xs: 'h-6 px-2 text-[11px] rounded-[var(--radius-sm)]',
  sm: 'h-8 px-2.5 text-[12.5px] rounded-[var(--radius-md)]',
  md: 'h-9 px-3 text-[13px] rounded-[var(--radius-md)]',
  lg: 'h-10 px-3.5 text-[13.5px] rounded-[var(--radius-lg)]',
}

function encodeVal(v: string): string {
  return v === '' ? EMPTY_VALUE_SENTINEL : v
}

function decodeVal(v: string | null): string {
  if (v === null || v === EMPTY_VALUE_SENTINEL) return ''
  return v
}

function extractOptionsFromChildren(children: ReactNode, group?: string): SelectOption[] {
  const out: SelectOption[] = []
  Children.forEach(children, child => {
    if (!isValidElement(child)) return
    const el = child as ReactElement<{
      value?: string | number
      label?: string
      disabled?: boolean
      children?: ReactNode
    }>
    if (el.type === Fragment) {
      out.push(...extractOptionsFromChildren(el.props.children, group))
      return
    }
    if (el.type === 'optgroup') {
      out.push(...extractOptionsFromChildren(el.props.children, el.props.label || ''))
      return
    }
    if (el.type === 'option') {
      const text =
        typeof el.props.children === 'string' || typeof el.props.children === 'number'
          ? String(el.props.children)
          : Children.toArray(el.props.children)
              .map(c => (typeof c === 'string' || typeof c === 'number' ? String(c) : ''))
              .join('')
      const val = el.props.value !== undefined ? String(el.props.value) : text
      out.push({
        value: val,
        label: text || val,
        ...(group ? { group } : {}),
        ...(el.props.disabled ? { disabled: true } : {}),
      })
    }
  })
  return out
}

export function Select({
  value,
  onValueChange,
  onChange,
  options,
  children,
  placeholder = '请选择…',
  label,
  hint,
  error,
  ariaLabel,
  'aria-label': ariaLabelAttr,
  id,
  controlSize = 'md',
  disabled = false,
  wrapperClassName = '',
  className = '',
  popupClassName = '',
}: SelectProps) {
  const autoId = useId()
  const fieldId = id ?? autoId
  const descId = error ? `${fieldId}-err` : hint ? `${fieldId}-hint` : undefined
  const resolvedAriaLabel = ariaLabel ?? ariaLabelAttr
  const resolvedOptions = useMemo(
    () => (options ? options : extractOptionsFromChildren(children)),
    [options, children],
  )

  const strValue = String(value ?? '')

  const { grouped, selectedOption, encodedValue, itemsRecord } = useMemo(() => {
    const map = new Map<string, SelectOption[]>()
    const record: Record<string, string> = {}
    let match: SelectOption | undefined
    for (const opt of resolvedOptions) {
      const key = opt.group ?? ''
      const arr = map.get(key)
      if (arr) arr.push(opt)
      else map.set(key, [opt])
      record[encodeVal(opt.value)] = opt.label
      if (opt.value === strValue) match = opt
    }
    const enc = match ? encodeVal(match.value) : null
    return {
      grouped: [...map.entries()],
      selectedOption: match,
      encodedValue: enc,
      itemsRecord: record,
    }
  }, [resolvedOptions, strValue])

  return (
    <div className={`flex flex-col gap-1 min-w-0 ${wrapperClassName}`}>
      {label && (
        <label htmlFor={fieldId} className="text-[11px] font-medium text-[var(--ink-secondary)]">
          {label}
        </label>
      )}
      <BaseSelect.Root
        value={encodedValue}
        items={itemsRecord}
        disabled={disabled}
        onValueChange={next => {
          const decoded = decodeVal(typeof next === 'string' ? next : null)
          onValueChange?.(decoded)
          onChange?.({ target: { value: decoded } })
        }}
      >
        <BaseSelect.Trigger
          id={fieldId}
          aria-label={!label ? resolvedAriaLabel : undefined}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={descId}
          className={`w-full inline-flex items-center justify-between gap-1.5 border bg-[var(--surface-subtle)] text-[var(--ink-primary)] transition-colors duration-150 hover:bg-[var(--surface-hover)] hover:border-[var(--border-strong)] focus:outline-none focus:bg-[var(--surface-card)] focus:border-[var(--brand-ring)] data-[popup-open]:bg-[var(--surface-card)] data-[popup-open]:border-[var(--brand-ring)] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${SIZE_CLS[controlSize]} ${
            error ? 'border-[var(--status-danger-fg)]' : 'border-[var(--border-default)]'
          } ${className}`}
        >
          <span
            className={`truncate text-left flex-1 ${
              selectedOption ? 'text-[var(--ink-primary)]' : 'text-[var(--ink-muted)]'
            }`}
          >
            {selectedOption ? selectedOption.label : placeholder}
          </span>
          <BaseSelect.Icon className="shrink-0 text-[var(--ink-muted)] flex items-center">
            <Icon name="chevron-down" size={controlSize === 'xs' ? 12 : 14} />
          </BaseSelect.Icon>
        </BaseSelect.Trigger>

        <BaseSelect.Portal>
          <BaseSelect.Positioner
            side="bottom"
            align="start"
            sideOffset={4}
            collisionPadding={10}
            alignItemWithTrigger={false}
            className="z-[var(--z-popover)]"
          >
            <BaseSelect.Popup
              style={{ animation: 'studioPopIn var(--dur-fast) var(--ease-out)' }}
              className={`min-w-[var(--anchor-width)] max-w-[min(340px,92vw)] max-h-[min(320px,60vh)] overflow-y-auto rounded-[var(--radius-lg)] border border-[var(--border-floating)] bg-[var(--surface-card)] text-[var(--ink-primary)] p-1.5 ${popupClassName}`}
            >
              <BaseSelect.List className="space-y-0.5">
                {grouped.map(([groupName, groupItems], gIdx) => (
                  <Fragment key={groupName || '__default'}>
                    {gIdx > 0 && <BaseSelect.Separator className="my-1 h-px bg-[var(--border-default)]" />}
                    {groupName ? (
                      <BaseSelect.Group>
                        <BaseSelect.GroupLabel className="px-2 py-1 text-[11px] font-semibold text-[var(--ink-muted)] select-none">
                          {groupName}
                        </BaseSelect.GroupLabel>
                        {groupItems.map(opt => (
                          <SelectOptionRow key={`${groupName}:${opt.value}`} opt={opt} />
                        ))}
                      </BaseSelect.Group>
                    ) : (
                      groupItems.map(opt => <SelectOptionRow key={opt.value || '__empty'} opt={opt} />)
                    )}
                  </Fragment>
                ))}
              </BaseSelect.List>
            </BaseSelect.Popup>
          </BaseSelect.Positioner>
        </BaseSelect.Portal>
      </BaseSelect.Root>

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

function SelectOptionRow({ opt }: { opt: SelectOption }) {
  return (
    <BaseSelect.Item
      value={encodeVal(opt.value)}
      disabled={opt.disabled}
      className="flex items-start gap-2 w-full rounded-[var(--radius-md)] px-2.5 py-2 text-left text-[12.5px] text-[var(--ink-primary)] cursor-pointer select-none outline-none transition-colors data-[highlighted]:bg-[var(--surface-subtle)] data-[selected]:bg-[var(--accent-soft)] data-[selected]:text-[var(--accent-fg)] data-[disabled]:opacity-45 data-[disabled]:cursor-not-allowed"
    >
      <BaseSelect.ItemIndicator className="w-3.5 h-4 flex items-center justify-center shrink-0 text-[var(--accent-fg)]">
        <Icon name="check" size={13} />
      </BaseSelect.ItemIndicator>
      <div className="min-w-0 flex-1">
        <BaseSelect.ItemText className="block truncate font-medium">{opt.label}</BaseSelect.ItemText>
        {opt.description && (
          <span className="block text-[11px] text-[var(--ink-muted)] truncate mt-0.5">{opt.description}</span>
        )}
      </div>
    </BaseSelect.Item>
  )
}
