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
      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border border-transparent p-0.5 cursor-pointer transition-colors duration-150 bg-[var(--border-control)] data-[checked]:bg-[var(--action-primary-bg)] disabled:opacity-50 disabled:cursor-not-allowed ${hideLabel ? className : ''}`}
    >
      <BaseSwitch.Thumb className="block h-4 w-4 rounded-full bg-[var(--action-primary-fg)] transition-transform duration-150 translate-x-0 data-[checked]:translate-x-4" />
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
          <BaseSlider.Thumb className="h-3.5 w-3.5 rounded-full bg-[var(--action-primary-bg)] border-2 border-[var(--surface-card)] cursor-pointer" />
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

export function BrandMark({ size = 20, className = '' }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 block ${className}`}
    >
      <rect width="24" height="24" rx="6" fill={BRAND.primaryHex} />
      <path
        d="M5.5 6C5.5 4.9 6.4 4 7.5 4H13.8L18.5 8.7V18C18.5 19.1 17.6 20 16.5 20H7.5C6.4 20 5.5 19.1 5.5 18V6Z"
        fill="#FFFFFF"
      />
      <path d="M13.8 4V7.2C13.8 8.03 14.47 8.7 15.3 8.7H18.5L13.8 4Z" fill={BRAND.accentFoldHex} />
      <rect x="7.8" y="9.5" width="5.2" height="1.9" rx="0.95" fill={BRAND.primaryHex} />
      <rect x="7.8" y="13" width="3.5" height="1.8" rx="0.9" fill={BRAND.primaryHex} fillOpacity="0.82" />
      <rect x="12.3" y="13" width="3.9" height="1.8" rx="0.9" fill={BRAND.primaryHex} fillOpacity="0.82" />
      <rect x="7.8" y="16.4" width="8.4" height="1.8" rx="0.9" fill={BRAND.primaryHex} fillOpacity="0.45" />
    </svg>
  )
}
