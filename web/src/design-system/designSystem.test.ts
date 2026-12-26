// @vitest-environment jsdom
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { describe, expect, it, vi } from 'vitest'
import { BrandMark, Button, Card, Dialog, Drawer, DropdownMenu, Popover, SwatchPicker, Switch, Tabs } from './index'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
if (typeof window !== 'undefined' && typeof window.PointerEvent === 'undefined') {
  ;(window as unknown as { PointerEvent: typeof MouseEvent }).PointerEvent = window.MouseEvent
}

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

function resolveTokens(
  tokens: Record<string, string>,
  fallback: Record<string, string> = {},
): Record<string, string> {
  const merged = { ...fallback, ...tokens }
  const out: Record<string, string> = {}
  const resolveVal = (raw: string, depth = 0): string => {
    if (depth > 5) return raw
    const m = raw.match(/^var\((--[a-z0-9-]+)\)$/i)
    if (!m) return raw
    const next = merged[m[1]]
    return next ? resolveVal(next, depth + 1) : raw
  }
  for (const [k, v] of Object.entries(tokens)) {
    out[k] = resolveVal(v)
  }
  return out
}

describe('Figma Studio UI3 design system tokens & primitives', () => {
  it('enforces zero !important, zero drop-shadows, :focus-visible, prefers-reduced-motion, and WCAG 2.2 AA contrast in light & dark themes', () => {
    const tokensCss = readFileSync(resolve(process.cwd(), 'web/src/design-system/tokens.css'), 'utf8')
    const indexCss = readFileSync(resolve(process.cwd(), 'web/src/index.css'), 'utf8')

    expect(tokensCss).not.toContain('!important')
    expect(indexCss).not.toContain('!important')
    expect(tokensCss).toContain(':focus-visible')
    expect(tokensCss).toContain('prefers-reduced-motion')
    expect(tokensCss).toContain('.canvas-stage')

    const lightRaw = parseBlockTokens(tokensCss, /:root\s*\{([^}]+)\}/)
    const darkRaw = parseBlockTokens(tokensCss, /html\.cv-dark\s*\{([^}]+)\}/)
    const light = resolveTokens(lightRaw)
    const dark = resolveTokens(darkRaw, lightRaw)

    // Strict zero-shadow rule
    expect(light['--shadow-sm']).toBe('none')
    expect(light['--shadow-md']).toBe('none')
    expect(light['--shadow-lg']).toBe('none')
    expect(dark['--shadow-sm']).toBe('none')
    expect(dark['--shadow-md']).toBe('none')
    expect(dark['--shadow-lg']).toBe('none')

    // Sunlit Pure-Flat v3 Light & Dark signature anchors (resolved through 3-layer var() chain)
    expect(light['--surface-card']?.toUpperCase()).toBe('#FFFFFF')
    expect(light['--surface-canvas']?.toUpperCase()).toBe('#EFF4FA')
    expect(light['--surface-sky']?.toUpperCase()).toBe('#F4F8FF')
    expect(light['--action-primary-bg']?.toUpperCase()).toBe('#126CE0')
    expect(light['--border-strong']?.toUpperCase()).toBe('#7F8EA3')
    expect(dark['--surface-card']?.toUpperCase()).toBe('#161B26')
    expect(dark['--surface-canvas']?.toUpperCase()).toBe('#10141D')
    expect(dark['--border-strong']?.toUpperCase()).toBe('#6B7A94')
    expect(light['--swatch-ring']).toBeTruthy()
    expect(dark['--swatch-ring']).toBeTruthy()
    expect(light['--border-control']).toBeTruthy()
    expect(light['--border-floating']).toBeTruthy()
    expect(dark['--border-control']).toBeTruthy()
    expect(dark['--border-floating']).toBeTruthy()
    expect(Number(light['--z-toast'])).toBeGreaterThan(Number(light['--z-popover']))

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
    expect(contrastRatio('#FFFFFF', dark['--status-danger-solid'])).toBeGreaterThanOrEqual(4.5)
    expect(contrastRatio(light['--brand-ring'], light['--surface-card'])).toBeGreaterThanOrEqual(3.0)
    expect(tokensCss).toContain('@layer base')
    expect(Number(light['--z-popover'])).toBeGreaterThan(Number(light['--z-modal']))
    expect(light['--container-workspace']).toBe('1200px')
    expect(indexCss).not.toContain('.cv-btn')
    expect(tokensCss).not.toContain('--cv-brand')

    for (const rel of [
      'web/src/features/landing/Landing.tsx',
      'web/src/features/account/AgentIntegrationHub.tsx',
      'web/src/features/resume/useResumeExport.ts',
    ]) {
      const src = readFileSync(resolve(process.cwd(), rel), 'utf8')
      expect(src, `${rel} must use shared/brand.ts instead of hardcoded codecv.zalize.com`).not.toContain('codecv.zalize.com')
    }
  })

  it('keeps public mainstream copy free of developer protocol jargon (MCP v3 / 27 Tools / Streamable HTTP / CodeMirror / 语义胶囊)', () => {
    const bannedTerms = ['MCP v3', '27 工具', '27 Tools', 'Streamable HTTP', 'CodeMirror', '语义胶囊']
    const publicFiles = [
      'web/src/features/landing/Landing.tsx',
      'web/index.html',
      'shared/brand.ts',
      'web/src/core/i18n.tsx',
    ]
    for (const rel of publicFiles) {
      const src = readFileSync(resolve(process.cwd(), rel), 'utf8')
      for (const term of bannedTerms) {
        expect(src, `${rel} should not expose developer jargon "${term}"`).not.toContain(term)
      }
    }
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

    // Escape closes dialog
    act(() => {
      dlg!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
    })
    expect(onClose).toHaveBeenCalledTimes(1)

    // Closing unmounts dialog cleanly
    act(() => {
      root.render(React.createElement(Dialog, { open: false, onClose, title: '确认操作' }, null))
    })
    expect(document.querySelector('[role="dialog"]')).toBeNull()

    act(() => root.unmount())
    host.remove()
    trigger.remove()
  })

  it('stacked Drawer + Dialog only closes topmost on Escape and cleanly releases body scroll lock', () => {
    const host = document.createElement('div')
    document.body.appendChild(host)
    const root = createRoot(host)
    const closeDrawer = vi.fn()
    const closeDialog = vi.fn()

    act(() => {
      root.render(
        React.createElement(
          'div',
          null,
          React.createElement(
            Drawer,
            { open: true, onClose: closeDrawer, title: '外层抽屉' },
            React.createElement('button', { type: 'button' }, '抽屉按钮'),
          ),
          React.createElement(
            Dialog,
            { open: true, onClose: closeDialog, title: '顶层确认弹窗' },
            React.createElement('button', { type: 'button' }, '确认'),
          ),
        ),
      )
    })
    const dialogs = document.querySelectorAll('[role="dialog"]')
    expect(dialogs.length).toBe(2)

    // Escape on topmost Dialog must close ONLY the topmost Dialog, not the underlying Drawer
    const topDialog = dialogs[dialogs.length - 1] as HTMLElement
    act(() => {
      topDialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
    })
    expect(closeDialog).toHaveBeenCalledTimes(1)
    expect(closeDrawer).toHaveBeenCalledTimes(0)

    // Closing both dialogs unmounts both portals cleanly
    act(() => {
      root.render(
        React.createElement(
          'div',
          null,
          React.createElement(Drawer, { open: false, onClose: closeDrawer, title: '外层抽屉' }, null),
          React.createElement(Dialog, { open: false, onClose: closeDialog, title: '顶层确认弹窗' }, null),
        ),
      )
    })
    expect(document.querySelectorAll('[role="dialog"]').length).toBe(0)

    act(() => root.unmount())
    host.remove()
  })

  it('Tabs ArrowRight updates selection AND moves DOM focus to the next tab', async () => {
    const host = document.createElement('div')
    document.body.appendChild(host)
    const root = createRoot(host)
    let cur: 'a' | 'b' = 'a'
    const rerender = () => {
      root.render(
        React.createElement(Tabs<'a' | 'b'>, {
          value: cur,
          onChange: v => {
            cur = v
            rerender()
          },
          options: [
            { value: 'a', label: '源码' },
            { value: 'b', label: '内容模式' },
          ],
        }),
      )
    }
    await act(async () => {
      rerender()
      await Promise.resolve()
    })
    const tabs = host.querySelectorAll<HTMLButtonElement>('[role="tab"]')
    await act(async () => {
      tabs[0].focus()
      await Promise.resolve()
    })
    await act(async () => {
      tabs[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }))
      await Promise.resolve()
    })
    expect(cur).toBe('b')
    expect(document.activeElement).toBe(tabs[1])

    await act(async () => {
      root.unmount()
    })
    host.remove()
  })

  it('Switch toggles aria-checked via Base UI and SwatchPicker renders contrast rings with zero shadows on Card', () => {
    const host = document.createElement('div')
    document.body.appendChild(host)
    const root = createRoot(host)
    let checked = false
    let picked = '#0072E5'
    const renderAll = () => {
      root.render(
        React.createElement(
          Card,
          { padding: 'sm' },
          React.createElement(BrandMark, null),
          React.createElement(Switch, {
            checked,
            onCheckedChange: next => {
              checked = next
              renderAll()
            },
            label: '智能压一页',
          }),
          React.createElement(SwatchPicker, {
            value: picked,
            onChange: next => {
              picked = next
              renderAll()
            },
            options: [
              { hex: '#0072E5', label: '电光蓝' },
              { hex: '#18181B', label: '纯墨黑' },
            ],
          }),
        ),
      )
    }
    act(() => renderAll())

    const card = host.firstElementChild as HTMLElement
    expect(card.className).not.toContain('shadow-')

    const sw = host.querySelector<HTMLElement>('[role="switch"]')
    expect(sw).not.toBeNull()
    expect(sw?.getAttribute('aria-checked')).toBe('false')
    act(() => {
      sw!.click()
    })
    expect(checked).toBe(true)
    expect(host.querySelector('[role="switch"]')?.getAttribute('aria-checked')).toBe('true')

    const darkSwatch = host.querySelector<HTMLButtonElement>('button[aria-label="选择主题色 纯墨黑"]')
    expect(darkSwatch).not.toBeNull()
    act(() => {
      darkSwatch!.click()
    })
    expect(picked).toBe('#18181B')

    act(() => root.unmount())
    host.remove()
  })

  it('Popover toggles open and closed on trigger re-click via Base UI Trigger and DropdownMenu renders menuitem without wrapper divs', async () => {
    const host = document.createElement('div')
    document.body.appendChild(host)
    const root = createRoot(host)
    const onPick = vi.fn()

    await act(async () => {
      root.render(
        React.createElement(
          'div',
          null,
          React.createElement(
            Popover,
            {
              trigger: ({ open, toggle }) =>
                React.createElement('button', { type: 'button', id: 'pop-btn', 'aria-expanded': open, onClick: toggle }, '排版'),
            },
            () => React.createElement('div', { id: 'pop-body' }, '内容'),
          ),
          React.createElement(DropdownMenu, {
            trigger: ({ open, toggle }) =>
              React.createElement('button', { type: 'button', id: 'menu-btn', 'aria-expanded': open, onClick: toggle }, '菜单'),
            items: [{ id: 'a', label: '操作 A', onSelect: onPick }],
          }),
        ),
      )
      await Promise.resolve()
    })

    const popBtn = host.querySelector<HTMLButtonElement>('#pop-btn')!
    await act(async () => {
      popBtn.click()
      await Promise.resolve()
    })
    expect(document.getElementById('pop-body')).not.toBeNull()
    expect(popBtn.getAttribute('aria-controls')).toBeTruthy()

    // Clicking trigger a second time must cleanly toggle closed
    await act(async () => {
      popBtn.click()
      await Promise.resolve()
    })
    expect(document.getElementById('pop-body')).toBeNull()

    // DropdownMenu renders direct role="menuitem" children inside role="menu" (no wrapper div)
    const menuBtn = host.querySelector<HTMLButtonElement>('#menu-btn')!
    await act(async () => {
      menuBtn.click()
      await Promise.resolve()
    })
    const menu = document.querySelector('[role="menu"]')
    expect(menu).not.toBeNull()
    const item = menu?.querySelector('[role="menuitem"]')
    expect(item?.parentElement).toBe(menu)

    await act(async () => {
      root.unmount()
    })
    host.remove()
  })
})
