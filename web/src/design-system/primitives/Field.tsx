// 表单输入原语：Input / Textarea / Select（显式 label + hint + 就近 error 校验）
import {
  useId,
  type InputHTMLAttributes,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react'

interface FieldChromeProps {
  label?: string
  hint?: string
  error?: string
  wrapperClassName?: string
}

const CONTROL_BASE =
  'w-full rounded-[var(--radius-md)] border bg-[var(--surface-card)] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] text-[13px] px-3 py-2 transition-colors duration-150 focus:outline-none focus:border-[var(--accent-fg)] focus:ring-2 focus:ring-[var(--accent-soft)] disabled:opacity-50 disabled:cursor-not-allowed'

export interface InputProps extends InputHTMLAttributes<HTMLInputElement>, FieldChromeProps {}

export function Input({
  label,
  hint,
  error,
  id,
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
        <label htmlFor={fieldId} className="text-xs font-medium text-[var(--ink-secondary)]">
          {label}
        </label>
      )}
      <input
        id={fieldId}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={descId}
        className={`${CONTROL_BASE} ${error ? 'border-[var(--status-danger-fg)]' : 'border-[var(--border-strong)]'} ${className}`}
        {...rest}
      />
      {error ? (
        <span id={`${fieldId}-err`} className="text-xs text-[var(--status-danger-fg)]" role="alert">
          {error}
        </span>
      ) : hint ? (
        <span id={`${fieldId}-hint`} className="text-xs text-[var(--ink-muted)]">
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
        <label htmlFor={fieldId} className="text-xs font-medium text-[var(--ink-secondary)]">
          {label}
        </label>
      )}
      <textarea
        id={fieldId}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={descId}
        className={`${CONTROL_BASE} leading-relaxed ${error ? 'border-[var(--status-danger-fg)]' : 'border-[var(--border-strong)]'} ${className}`}
        {...rest}
      />
      {error ? (
        <span id={`${fieldId}-err`} className="text-xs text-[var(--status-danger-fg)]" role="alert">
          {error}
        </span>
      ) : hint ? (
        <span id={`${fieldId}-hint`} className="text-xs text-[var(--ink-muted)]">
          {hint}
        </span>
      ) : null}
    </div>
  )
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement>, FieldChromeProps {}

export function Select({
  label,
  hint,
  error,
  id,
  className = '',
  wrapperClassName = '',
  children,
  ...rest
}: SelectProps) {
  const autoId = useId()
  const fieldId = id ?? autoId
  const descId = error ? `${fieldId}-err` : hint ? `${fieldId}-hint` : undefined
  return (
    <div className={`flex flex-col gap-1 ${wrapperClassName}`}>
      {label && (
        <label htmlFor={fieldId} className="text-xs font-medium text-[var(--ink-secondary)]">
          {label}
        </label>
      )}
      <select
        id={fieldId}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={descId}
        className={`${CONTROL_BASE} ${error ? 'border-[var(--status-danger-fg)]' : 'border-[var(--border-strong)]'} ${className}`}
        {...rest}
      >
        {children}
      </select>
      {error ? (
        <span id={`${fieldId}-err`} className="text-xs text-[var(--status-danger-fg)]" role="alert">
          {error}
        </span>
      ) : hint ? (
        <span id={`${fieldId}-hint`} className="text-xs text-[var(--ink-muted)]">
          {hint}
        </span>
      ) : null}
    </div>
  )
}
