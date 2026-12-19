// @vitest-environment jsdom
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { describe, expect, it, vi } from 'vitest'
import { Button, Dialog } from './index'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.trim().replace(/^#/, '')
  const full = clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean
  const n = Number.parseInt(full, 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

function relLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map(v => {
    const s = v / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function contrastRatio(fg: string, bg: string): number {
  const l1 = relLuminance(fg)
  const l2 = relLuminance(bg)
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)
}

function parseBlockTokens(css: string, selectorRegex: RegExp): Record<string, string> {
  const out: Record<string, string> = {}
  const m = css.match(selectorRegex)
  if (!m) return out
  for (const line of m[1].split(';')) {
    const kv = line.match(/(--[a-z0-9-]+)\s*:\s*([^;]+)/i)
    if (kv) out[kv[1].trim()] = kv[2].trim()
  }
  return out
}

describe('Warm Paper Atelier design system tokens & primitives', () => {
  it('enforces zero !important, :focus-visible, prefers-reduced-motion, and WCAG 2.2 AA contrast in light & dark themes', () => {
    const tokensCss = readFileSync(resolve(process.cwd(), 'web/src/design-system/tokens.css'), 'utf8')
    const indexCss = readFileSync(resolve(process.cwd(), 'web/src/index.css'), 'utf8')

    expect(tokensCss).not.toContain('!important')
    expect(indexCss).not.toContain('!important')
    expect(tokensCss).toContain(':focus-visible')
    expect(tokensCss).toContain('prefers-reduced-motion')

    const light = parseBlockTokens(tokensCss, /:root\s*\{([^}]+)\}/)
    const dark = parseBlockTokens(tokensCss, /html\.cv-dark\s*\{([^}]+)\}/)

    expect(light['--border-strong']?.toUpperCase()).toBe('#958A7B')
    expect(dark['--border-strong']?.toUpperCase()).toBe('#6E655B')

    // Light theme WCAG 2.2 AA verification
    expect(contrastRatio(light['--ink-primary'], light['--surface-canvas'])).toBeGreaterThanOrEqual(4.5)
    expect(contrastRatio(light['--ink-secondary'], light['--surface-canvas'])).toBeGreaterThanOrEqual(4.5)
    expect(contrastRatio(light['--ink-muted'], light['--surface-canvas'])).toBeGreaterThanOrEqual(4.5)
    expect(contrastRatio(light['--ink-muted'], light['--surface-card'])).toBeGreaterThanOrEqual(4.5)
    expect(contrastRatio(light['--action-primary-fg'], light['--action-primary-bg'])).toBeGreaterThanOrEqual(4.5)
    expect(contrastRatio(light['--accent-fg'], light['--surface-card'])).toBeGreaterThanOrEqual(4.5)
    expect(contrastRatio(light['--accent-fg'], light['--accent-soft'])).toBeGreaterThanOrEqual(4.5)
    expect(contrastRatio(light['--border-strong'], light['--surface-card'])).toBeGreaterThanOrEqual(3.0)

    // Dark theme WCAG 2.2 AA verification
    expect(contrastRatio(dark['--ink-primary'], dark['--surface-canvas'])).toBeGreaterThanOrEqual(4.5)
    expect(contrastRatio(dark['--ink-secondary'], dark['--surface-canvas'])).toBeGreaterThanOrEqual(4.5)
    expect(contrastRatio(dark['--ink-muted'], dark['--surface-canvas'])).toBeGreaterThanOrEqual(4.5)
    expect(contrastRatio(dark['--ink-muted'], dark['--surface-card'])).toBeGreaterThanOrEqual(4.5)
    expect(contrastRatio(dark['--action-primary-fg'], dark['--action-primary-bg'])).toBeGreaterThanOrEqual(4.5)
    expect(contrastRatio(dark['--accent-fg'], dark['--surface-card'])).toBeGreaterThanOrEqual(4.5)
    expect(contrastRatio(dark['--accent-fg'], dark['--accent-soft'])).toBeGreaterThanOrEqual(4.5)
    expect(contrastRatio(dark['--border-strong'], dark['--surface-card'])).toBeGreaterThanOrEqual(3.0)
  })

  it('Button defaults to type="button" and sets aria-busy + disabled when loading', () => {
    const host = document.createElement('div')
    document.body.appendChild(host)
    const root = createRoot(host)

    act(() => {
      root.render(
        React.createElement(
          'div',
          null,
          React.createElement(Button, { variant: 'primary' }, '保存'),
          React.createElement(Button, { variant: 'secondary', loading: true }, '提交中'),
        ),
      )
    })

    const buttons = host.querySelectorAll('button')
    expect(buttons).toHaveLength(2)
    expect(buttons[0].getAttribute('type')).toBe('button')
    expect(buttons[0].getAttribute('aria-busy')).toBeNull()
    expect(buttons[1].getAttribute('type')).toBe('button')
    expect(buttons[1].getAttribute('aria-busy')).toBe('true')
    expect(buttons[1].disabled).toBe(true)

    act(() => root.unmount())
    host.remove()
  })

  it('Dialog renders accessible role, traps Tab focus, closes on Escape, and restores focus', () => {
    const trigger = document.createElement('button')
    trigger.textContent = 'open'
    document.body.appendChild(trigger)
    trigger.focus()
    expect(document.activeElement).toBe(trigger)

    const host = document.createElement('div')
    document.body.appendChild(host)
    const root = createRoot(host)
    const onClose = vi.fn()

    act(() => {
      root.render(
        React.createElement(
          Dialog,
          { open: true, onClose, title: '确认操作' },
          React.createElement('button', { type: 'button', id: 'first-act' }, '取消'),
          React.createElement('button', { type: 'button', id: 'last-act' }, '确定'),
        ),
      )
    })

    const dlg = document.querySelector('[role="dialog"]') as HTMLElement | null
    expect(dlg).not.toBeNull()
    expect(dlg?.getAttribute('aria-modal')).toBe('true')
    const labelId = dlg?.getAttribute('aria-labelledby')
    expect(labelId).toBeTruthy()
    expect(document.getElementById(labelId!)?.textContent).toContain('确认操作')

    const focusables = Array.from(dlg!.querySelectorAll<HTMLElement>('button:not([disabled])'))
    expect(focusables.length).toBeGreaterThanOrEqual(2)
    const first = focusables[0]
    const last = focusables[focusables.length - 1]

    // Focus trap: Tab on last wraps to first
    last.focus()
    act(() => {
      dlg!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true }))
    })
    expect(document.activeElement).toBe(first)

    // Focus trap: Shift+Tab on first wraps to last
    first.focus()
    act(() => {
      dlg!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true, cancelable: true }))
    })
    expect(document.activeElement).toBe(last)

    // Escape closes dialog
    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    })
    expect(onClose).toHaveBeenCalledTimes(1)

    // Closing restores focus to trigger
    act(() => {
      root.render(React.createElement(Dialog, { open: false, onClose, title: '确认操作' }, null))
    })
    expect(document.activeElement).toBe(trigger)

    act(() => root.unmount())
    host.remove()
    trigger.remove()
  })
})
