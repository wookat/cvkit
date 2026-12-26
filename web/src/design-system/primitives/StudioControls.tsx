// Figma Studio UI3 专用高频控件原语：Switch / Slider（Base UI）/ SwatchPicker / BrandMark
import { Slider as BaseSlider } from '@base-ui/react/slider'
import { Switch as BaseSwitch } from '@base-ui/react/switch'
import { BRAND } from '../../../../shared/brand'

export interface SwitchProps {
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  label: string
  /** 仅当外部调用方已在旁侧单独渲染文字标签时传 true，默认渲染可见文字标签避免“盲点开关” */
  hideLabel?: boolean
  disabled?: boolean
  className?: string
}

export function Switch({
  checked,
  onCheckedChange,
  label,
  hideLabel = false,
  disabled = false,
  className = '',
}: SwitchProps) {
  const control = (
    <BaseSwitch.Root
      checked={checked}
      onCheckedChange={onCheckedChange}
      disabled={disabled}
      aria-label={label}
      className={`relative inline-flex h-[18px] w-8 shrink-0 items-center rounded-full border border-[var(--border-control)] p-[1px] cursor-pointer transition-colors duration-100 bg-[var(--surface-hover)] data-[checked]:bg-[var(--action-primary-bg)] data-[checked]:border-transparent disabled:opacity-50 disabled:cursor-not-allowed ${hideLabel ? className : ''}`}
    >
      <BaseSwitch.Thumb className="block h-3.5 w-3.5 rounded-full bg-[var(--action-primary-fg)] transition-transform duration-100 translate-x-0 data-[checked]:translate-x-3.5" />
    </BaseSwitch.Root>
  )
  if (hideLabel) return control
  return (
    <label
      className={`inline-flex items-center gap-2 select-none text-[12px] text-[var(--ink-secondary)] ${disabled ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer hover:text-[var(--ink-primary)]'} ${className}`}
    >
      {control}
      <span className="leading-snug">{label}</span>
    </label>
  )
}

export interface SliderProps {
  value: number
  min: number
  max: number
  step?: number
  label: string
  showHeader?: boolean
  valueText?: string
  onChange: (value: number) => void
  className?: string
}

export function Slider({
  value,
  min,
  max,
  step = 1,
  label,
  showHeader = false,
  valueText,
  onChange,
  className = '',
}: SliderProps) {
  const sliderEl = (
    <BaseSlider.Root
      value={value}
      min={min}
      max={max}
      step={step}
      aria-label={label}
      onValueChange={next => {
        const num = Array.isArray(next) ? next[0] : next
        if (typeof num === 'number') onChange(num)
      }}
      className={`relative flex items-center select-none touch-none py-1.5 ${showHeader ? '' : className}`}
    >
      <BaseSlider.Control className="flex w-full items-center cursor-pointer">
        <BaseSlider.Track className="relative h-1 w-full rounded-full bg-[var(--surface-hover)]">
          <BaseSlider.Indicator className="h-full rounded-full bg-[var(--action-primary-bg)]" />
          <BaseSlider.Thumb className="h-3 w-3 rounded-full bg-[var(--action-primary-bg)] border-2 border-[var(--surface-card)] cursor-pointer" />
        </BaseSlider.Track>
      </BaseSlider.Control>
    </BaseSlider.Root>
  )
  if (!showHeader) return sliderEl
  return (
    <div className={`space-y-1 ${className}`}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-medium text-[var(--ink-secondary)]">{label}</span>
        <span className="font-studio-mono text-[11px] text-[var(--ink-primary)]">{valueText ?? value}</span>
      </div>
      {sliderEl}
    </div>
  )
}

export interface SwatchOption {
  hex: string
  label: string
}

export interface SwatchPickerProps {
  value: string
  options: ReadonlyArray<SwatchOption>
  onChange: (hex: string) => void
  columns?: 4 | 5
  className?: string
}

export function SwatchPicker({ value, options, onChange, columns, className = '' }: SwatchPickerProps) {
  const cur = value.toLowerCase()
  const layoutCls =
    columns === 4
      ? 'grid grid-cols-4 gap-2 w-fit'
      : columns === 5
        ? 'grid grid-cols-5 gap-2 w-fit'
        : 'flex items-center gap-1.5 flex-wrap'
  return (
    <div className={`${layoutCls} ${className}`}>
      {options.map(opt => {
        const active = cur === opt.hex.toLowerCase()
        return (
          <button
            key={opt.hex}
            type="button"
            aria-label={`选择主题色 ${opt.label}`}
            aria-pressed={active}
            title={opt.label}
            onClick={() => onChange(opt.hex)}
            className={`w-5 h-5 rounded-[var(--radius-sm)] cursor-pointer transition-transform ${
              active ? 'outline-2 outline-[var(--brand-ring)] outline-offset-2' : 'hover:scale-105'
            }`}
            style={{
              backgroundColor: opt.hex,
              border: '1.5px solid var(--swatch-ring)',
            }}
          />
        )
      })}
    </div>
  )
}

export function BrandMark({ size = 18 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="shrink-0 text-[var(--ink-primary)]"
    >
      <rect x="2" y="2" width="5.5" height="5.5" rx="1.2" fill="currentColor" />
      <rect x="2" y="9.5" width="5.5" height="12.5" rx="1.2" fill="currentColor" />
      <path d="M9.5 2H20.8C21.46 2 22 2.54 22 3.2V14.5H16.5V7.5H9.5V2Z" fill="currentColor" />
      <rect x="9.5" y="9.5" width="5" height="12.5" rx="1.2" fill="currentColor" />
      <rect x="16.5" y="16.5" width="5.5" height="5.5" rx="1.2" fill={BRAND.primaryHex} />
    </svg>
  )
}
