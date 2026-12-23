// @vitest-environment jsdom
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { describe, expect, it, vi } from 'vitest'
import CommandPalette from './CommandPalette'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
if (typeof window !== 'undefined' && typeof window.ResizeObserver === 'undefined') {
  ;(window as unknown as { ResizeObserver: unknown }).ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
}
if (typeof HTMLElement !== 'undefined' && !HTMLElement.prototype.scrollIntoView) {
  HTMLElement.prototype.scrollIntoView = () => {}
}

describe('CommandPalette (cmdk + Base UI Dialog)', () => {
  it('renders navigation commands, triggers route & theme actions, and selects a template', async () => {
    const host = document.createElement('div')
    document.body.appendChild(host)
    const root = createRoot(host)
    const onClose = vi.fn()
    const onNavigate = vi.fn()
    const onPickTemplate = vi.fn()
    const onToggleDark = vi.fn()

    await act(async () => {
      root.render(
        React.createElement(CommandPalette, {
          open: true,
          dark: false,
          onClose,
          onNavigate,
          onPickTemplate,
          onToggleDark,
        }),
      )
      await Promise.resolve()
    })

    const dialog = document.querySelector('[role="dialog"]')
    expect(dialog).not.toBeNull()

    const items = Array.from(document.querySelectorAll<HTMLElement>('[cmdk-item]'))
    expect(items.length).toBeGreaterThanOrEqual(6)

    const toggleItem = items.find(el => el.textContent?.includes('深色画布'))
    expect(toggleItem).toBeDefined()
    await act(async () => {
      toggleItem!.click()
    })
    expect(onToggleDark).toHaveBeenCalledTimes(1)
    expect(onClose).toHaveBeenCalledTimes(1)

    const tplItem = items.find(el => el.getAttribute('data-template-id'))
    expect(tplItem).toBeDefined()
    const tplId = tplItem!.getAttribute('data-template-id')!
    await act(async () => {
      tplItem!.click()
    })
    expect(onPickTemplate).toHaveBeenCalledWith(tplId)

    await act(async () => {
      root.unmount()
    })
    host.remove()
  })
})
