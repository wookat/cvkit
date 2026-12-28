// 表单输入原语：NoteCV v4 纯白晴蓝细边输入控件（纯白底 #FFFFFF + 细晴灰边 + 晴蓝精准聚焦边 + SearchInput）
import {
  useId,
  type InputHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react'
import { Icon } from './Icon'

interface FieldChromeProps {
  label?: string
  hint?: string
  error?: string
  wrapperClassName?: string
  controlSize?: 'xs' | 'sm' | 'md' | 'lg'
}

const CONTROL_BASE =
  'w-full rounded-[var(--radius-lg)] border bg-[var(--surface-card)] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] px-3.5 transition-colors duration-150 hover:border-[var(--border-strong)] focus:outline-none focus:bg-[var(--surface-card)] focus:border-[var(--brand-ring)] disabled:opacity-50 disabled:cursor-not-allowed'

const CONTROL_SIZE_CLS: Record<'xs' | 'sm' | 'md' | 'lg', string> = {
  xs: 'h-6 py-0 px-2 text-[11px] rounded-[var(--radius-sm)]',
  sm: 'h-8 py-0 px-3 text-[12.5px] rounded-[var(--radius-md)]',
  md: 'h-10 py-1.5 text-[13.5px]',
  lg: 'h-11 py-2 text-[14px]',
}

export interface InputProps extends InputHTMLAttributes<HTMLInputElement>, FieldChromeProps {}

export function Input({
  label,
  hint,
  error,
  id,
  controlSize = 'md',
  className = '',
  wrapperClassName = '',
  ...rest
}: InputProps) {
  const autoId = useId()
  const fieldId = id ?? autoId
  const descId = error ? `${fieldId}-err` : hint ? `${fieldId}-hint` : undefined
  return (
    <div className={`flex flex-col gap-1 ${wrapperClassName}`}>
      {label && (
        <label htmlFor={fieldId} className="text-[12.5px] font-medium text-[var(--ink-primary)]">
          {label}
        </label>
      )}
      <input
        id={fieldId}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={descId}
        className={`${CONTROL_SIZE_CLS[controlSize]} ${CONTROL_BASE} ${error ? 'border-[var(--status-danger-fg)]' : 'border-[var(--border-control)]'} ${className}`}
        {...rest}
      />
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

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement>, FieldChromeProps {}

export function Textarea({
  label,
  hint,
  error,
  id,
  className = '',
  wrapperClassName = '',
  ...rest
}: TextareaProps) {
  const autoId = useId()
  const fieldId = id ?? autoId
  const descId = error ? `${fieldId}-err` : hint ? `${fieldId}-hint` : undefined
  return (
    <div className={`flex flex-col gap-1 ${wrapperClassName}`}>
      {label && (
        <label htmlFor={fieldId} className="text-[12.5px] font-medium text-[var(--ink-primary)]">
          {label}
        </label>
      )}
      <textarea
        id={fieldId}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={descId}
        className={`${CONTROL_BASE} text-[13px] leading-relaxed py-2 ${error ? 'border-[var(--status-danger-fg)]' : 'border-[var(--border-control)]'} ${className}`}
        {...rest}
      />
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

export interface SearchInputProps {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  ariaLabel?: string
  controlSize?: 'sm' | 'md'
  className?: string
}

export function SearchInput({
  value,
  onChange,
  placeholder = '搜索…',
  ariaLabel = '搜索',
  controlSize = 'md',
  className = '',
}: SearchInputProps) {
  const sizeCls = controlSize === 'sm' ? 'h-8 text-[12.5px]' : 'h-9 text-[13px]'
  return (
    <div className={`relative flex items-center min-w-0 max-w-full ${className}`}>
      <Icon name="search" size={14} className="pointer-events-none absolute left-3 text-[var(--ink-muted)]" />
      <input
        type="search"
        aria-label={ariaLabel}
        placeholder={placeholder}
        value={value}
        onChange={e => onChange(e.target.value)}
        className={`w-full pl-9 pr-8 rounded-full border border-[var(--border-control)] bg-[var(--surface-card)] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] transition-colors duration-150 hover:border-[var(--border-strong)] focus:outline-none focus:bg-[var(--surface-card)] focus:border-[var(--brand-ring)] ${sizeCls}`}
      />
      {value && (
        <button
          type="button"
          aria-label="清空搜索"
          onClick={() => onChange('')}
          className="absolute right-2 h-5 w-5 rounded-full flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-hover)] cursor-pointer"
        >
          <Icon name="x" size={12} />
        </button>
      )}
    </div>
  )
}
