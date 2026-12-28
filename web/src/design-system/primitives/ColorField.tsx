// 自定义颜色选择器原语：Popover + 预设色板 + 纯前端 2D HSV 色盘 + 色相滑条 + 校验型十六进制输入（100% 取代系统原生 <input type="color">）
import { useEffect, useMemo, useRef, useState } from 'react'
import { Input } from './Field'
import { Icon } from './Icon'
import { Popover } from './Popover'
import { SwatchPicker, type SwatchOption } from './StudioControls'

export interface ColorSpecialOption {
  value: string
  label: string
  previewColor?: string
}

export interface ColorFieldProps {
  value: string
  onChange: (value: string) => void
  swatches?: ReadonlyArray<SwatchOption>
  specialOptions?: ReadonlyArray<ColorSpecialOption>
  label?: string
  ariaLabel?: string
  controlSize?: 'xs' | 'sm' | 'md'
  className?: string
}

const HEX_RE = /^#[0-9a-fA-F]{6}$/

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n))
}

function hexToHsv(hex: string): { h: number; s: number; v: number } {
  const clean = HEX_RE.test(hex) ? hex.slice(1) : '126CE0'
  const r = Number.parseInt(clean.slice(0, 2), 16) / 255
  const g = Number.parseInt(clean.slice(2, 4), 16) / 255
  const b = Number.parseInt(clean.slice(4, 6), 16) / 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const d = max - min
  let h = 0
  if (d !== 0) {
    if (max === r) h = ((g - b) / d) % 6
    else if (max === g) h = (b - r) / d + 2
    else h = (r - g) / d + 4
    h = Math.round(h * 60)
    if (h < 0) h += 360
  }
  const s = max === 0 ? 0 : d / max
  return { h, s, v: max }
}

function hsvToHex(h: number, s: number, v: number): string {
  const c = v * s
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1))
  const m = v - c
  let r = 0
  let g = 0
  let b = 0
  if (h < 60) [r, g, b] = [c, x, 0]
  else if (h < 120) [r, g, b] = [x, c, 0]
  else if (h < 180) [r, g, b] = [0, c, x]
  else if (h < 240) [r, g, b] = [0, x, c]
  else if (h < 300) [r, g, b] = [x, 0, c]
  else [r, g, b] = [c, 0, x]
  const toHex = (n: number) =>
    Math.round((n + m) * 255)
      .toString(16)
      .padStart(2, '0')
      .toUpperCase()
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`
}

const SIZE_CLS: Record<'xs' | 'sm' | 'md', string> = {
  xs: 'h-6 px-2 text-[11px] rounded-[var(--radius-sm)]',
  sm: 'h-8 px-2.5 text-[12.5px] rounded-[var(--radius-md)]',
  md: 'h-9 px-3 text-[13px] rounded-[var(--radius-md)]',
}

export function ColorField({
  value,
  onChange,
  swatches = [],
  specialOptions = [],
  label,
  ariaLabel = 'Color',
  controlSize = 'sm',
  className = '',
}: ColorFieldProps) {
  const isZhDoc = typeof document !== 'undefined' && /^zh/i.test(document.documentElement.lang || '')
  const isHex = HEX_RE.test(value)
  const specialHit = useMemo(() => specialOptions.find(s => s.value === value) ?? null, [specialOptions, value])
  const [hsv, setHsv] = useState(() => hexToHsv(isHex ? value : '#126CE0'))
  const [hexDraft, setHexDraft] = useState(isHex ? value.toUpperCase() : '')
  const svRef = useRef<HTMLDivElement>(null)
  const hueRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (HEX_RE.test(value)) {
      setHsv(hexToHsv(value))
      setHexDraft(value.toUpperCase())
    } else {
      setHexDraft('')
    }
  }, [value])

  const commitHsv = (next: { h: number; s: number; v: number }) => {
    setHsv(next)
    const hex = hsvToHex(next.h, next.s, next.v)
    setHexDraft(hex)
    onChange(hex)
  }

  const pickSvFromPointer = (clientX: number, clientY: number) => {
    const el = svRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    if (rect.width <= 0 || rect.height <= 0) return
    const s = clamp((clientX - rect.left) / rect.width, 0, 1)
    const v = clamp(1 - (clientY - rect.top) / rect.height, 0, 1)
    commitHsv({ h: hsv.h, s, v })
  }

  const pickHueFromPointer = (clientX: number) => {
    const el = hueRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    if (rect.width <= 0) return
    const h = Math.round(clamp((clientX - rect.left) / rect.width, 0, 1) * 359)
    commitHsv({ h, s: hsv.s, v: hsv.v })
  }

  const swatchColor = isHex ? value : specialHit?.previewColor || 'var(--action-primary-bg)'
  const displayLabel = specialHit ? specialHit.label : isHex ? value.toUpperCase() : value || 'Auto'

  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      {label && <span className="text-[11px] font-medium text-[var(--ink-secondary)]">{label}</span>}
      <Popover
        align="left"
        panelClassName="w-60 p-3"
        trigger={({ open }) => (
          <button
            type="button"
            aria-label={ariaLabel}
            aria-expanded={open}
            className={`inline-flex items-center gap-2 border bg-[var(--surface-subtle)] text-[var(--ink-primary)] hover:bg-[var(--surface-hover)] hover:border-[var(--border-strong)] transition-colors cursor-pointer ${
              open ? 'border-[var(--brand-ring)] bg-[var(--surface-card)]' : 'border-[var(--border-control)]'
            } ${SIZE_CLS[controlSize]}`}
          >
            <span
              aria-hidden="true"
              className="w-3.5 h-3.5 rounded-[var(--radius-sm)] shrink-0"
              style={{ backgroundColor: swatchColor, border: '1px solid var(--swatch-ring)' }}
            />
            <span className="font-studio-mono truncate">{displayLabel}</span>
            <Icon name="chevron-down" size={12} className="ml-auto text-[var(--ink-muted)] shrink-0" />
          </button>
        )}
      >
        {() => (
          <div className="space-y-3">
            {specialOptions.length > 0 && (
              <div className="flex items-center gap-1.5 flex-wrap">
                {specialOptions.map(sp => {
                  const active = value === sp.value
                  return (
                    <button
                      key={sp.value}
                      type="button"
                      onClick={() => onChange(sp.value)}
                      className={`h-6 px-2 rounded-[var(--radius-sm)] border text-[11px] font-medium cursor-pointer transition-colors ${
                        active
                          ? 'border-[var(--brand-ring)] bg-[var(--accent-soft)] text-[var(--accent-fg)]'
                          : 'border-[var(--border-default)] bg-[var(--surface-subtle)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                      }`}
                    >
                      {sp.label}
                    </button>
                  )
                })}
              </div>
            )}

            {/* 纯前端 2D 饱和度 / 明度色盘 */}
            <div
              ref={svRef}
              role="application"
              aria-label={isZhDoc ? '饱和度与明度色盘' : 'Saturation and brightness'}
              onPointerDown={e => {
                e.currentTarget.setPointerCapture?.(e.pointerId)
                pickSvFromPointer(e.clientX, e.clientY)
              }}
              onPointerMove={e => {
                if (e.buttons === 1) pickSvFromPointer(e.clientX, e.clientY)
              }}
              className="relative h-32 w-full rounded-[var(--radius-md)] border border-[var(--border-control)] cursor-crosshair select-none touch-none overflow-hidden"
              style={{
                backgroundColor: `hsl(${hsv.h}, 100%, 50%)`,
                backgroundImage:
                  'linear-gradient(to top, #000000, transparent), linear-gradient(to right, #FFFFFF, transparent)',
              }}
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute w-3 h-3 -ml-1.5 -mt-1.5 rounded-full border-2 border-white outline outline-1 outline-black/40"
                style={{ left: `${hsv.s * 100}%`, top: `${(1 - hsv.v) * 100}%` }}
              />
            </div>

            {/* 色相滑条 */}
            <div
              ref={hueRef}
              role="slider"
              aria-label={isZhDoc ? '色相' : 'Hue'}
              aria-valuemin={0}
              aria-valuemax={359}
              aria-valuenow={hsv.h}
              tabIndex={0}
              onKeyDown={e => {
                if (e.key === 'ArrowRight') commitHsv({ ...hsv, h: (hsv.h + 5) % 360 })
                else if (e.key === 'ArrowLeft') commitHsv({ ...hsv, h: (hsv.h + 355) % 360 })
              }}
              onPointerDown={e => {
                e.currentTarget.setPointerCapture?.(e.pointerId)
                pickHueFromPointer(e.clientX)
              }}
              onPointerMove={e => {
                if (e.buttons === 1) pickHueFromPointer(e.clientX)
              }}
              className="relative h-3 w-full rounded-full border border-[var(--border-control)] cursor-pointer select-none touch-none"
              style={{
                background:
                  'linear-gradient(to right, #FF0000 0%, #FFFF00 17%, #00FF00 33%, #00FFFF 50%, #0000FF 67%, #FF00FF 83%, #FF0000 100%)',
              }}
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 -translate-y-1/2 -ml-1.5 w-3 h-3 rounded-full bg-white border border-black/40"
                style={{ left: `${(hsv.h / 359) * 100}%` }}
              />
            </div>

            {/* 十六进制色值输入 */}
            <Input
              aria-label={isZhDoc ? '自定义十六进制色值' : 'Custom hex color'}
              controlSize="sm"
              className="font-studio-mono uppercase"
              placeholder="#126CE0"
              value={hexDraft}
              onChange={e => {
                const raw = e.target.value.trim()
                setHexDraft(raw)
                const normalized = raw.startsWith('#') ? raw : `#${raw}`
                if (HEX_RE.test(normalized)) {
                  const up = normalized.toUpperCase()
                  setHsv(hexToHsv(up))
                  onChange(up)
                }
              }}
            />

            {swatches.length > 0 && (
              <SwatchPicker
                value={isHex ? value : ''}
                options={swatches}
                onChange={hex => {
                  const up = hex.toUpperCase()
                  setHsv(hexToHsv(up))
                  setHexDraft(up)
                  onChange(up)
                }}
              />
            )}
          </div>
        )}
      </Popover>
    </div>
  )
}
