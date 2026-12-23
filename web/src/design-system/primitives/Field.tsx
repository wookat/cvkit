// 表单输入原语：Figma UI3 填充色块控件（浅灰填底、无黑框、浅/深双色电光蓝精准聚焦边）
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
  controlSize?: 'sm' | 'md'
}

const CONTROL_BASE =
  'w-full rounded-[var(--radius-md)] border-[1.5px] bg-[var(--surface-subtle)] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] px-2.5 transition-colors duration-100 hover:bg-[var(--surface-hover)] focus:outline-none focus:bg-[var(--surface-card)] focus:border-[var(--brand-ring)] disabled:opacity-50 disabled:cursor-not-allowed'

const CONTROL_SIZE_CLS: Record<'sm' | 'md', string> = {
  sm: 'h-7 py-0 text-[11.5px]',
  md: 'h-8 py-1.5 text-[12.5px]',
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
        <label htmlFor={fieldId} className="text-[11px] font-medium text-[var(--ink-secondary)]">
          {label}
        </label>
      )}
      <input
        id={fieldId}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={descId}
        className={`${CONTROL_SIZE_CLS[controlSize]} ${CONTROL_BASE} ${error ? 'border-[var(--status-danger-fg)]' : 'border-transparent'} ${className}`}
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
        <label htmlFor={fieldId} className="text-[11px] font-medium text-[var(--ink-secondary)]">
          {label}
        </label>
      )}
      <textarea
        id={fieldId}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={descId}
        className={`${CONTROL_BASE} text-[12.5px] leading-relaxed py-2 ${error ? 'border-[var(--status-danger-fg)]' : 'border-transparent'} ${className}`}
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

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement>, FieldChromeProps {}

export function Select({
  label,
  hint,
  error,
  id,
  controlSize = 'md',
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
        <label htmlFor={fieldId} className="text-[11px] font-medium text-[var(--ink-secondary)]">
          {label}
        </label>
      )}
      <select
        id={fieldId}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={descId}
        className={`${CONTROL_SIZE_CLS[controlSize]} ${CONTROL_BASE} ${error ? 'border-[var(--status-danger-fg)]' : 'border-transparent'} ${className}`}
        {...rest}
      >
        {children}
      </select>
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
