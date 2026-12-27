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

    const toggleItem = items.find(
      el => el.textContent?.includes('Switch to Dark Theme') || el.textContent?.includes('深色画布'),
    )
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

  it('filters commands interactively when typing into the cmdk search input', async () => {
    const host = document.createElement('div')
    document.body.appendChild(host)
    const root = createRoot(host)

    await act(async () => {
      root.render(
        React.createElement(CommandPalette, {
          open: true,
          dark: false,
          onClose: vi.fn(),
          onNavigate: vi.fn(),
          onPickTemplate: vi.fn(),
          onToggleDark: vi.fn(),
        }),
      )
      await Promise.resolve()
    })

    const beforeCount = document.querySelectorAll('[cmdk-item]').length
    const input = document.querySelector<HTMLInputElement>('[cmdk-input]')
    expect(input).not.toBeNull()

    await act(async () => {
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set
      setter?.call(input, '投递进度')
      input!.dispatchEvent(new Event('input', { bubbles: true }))
      await Promise.resolve()
    })

    const afterItems = Array.from(document.querySelectorAll<HTMLElement>('[cmdk-item]'))
    expect(afterItems.length).toBeGreaterThan(0)
    expect(afterItems.length).toBeLessThan(beforeCount)
    expect(
      afterItems.some(
        el => el.textContent?.includes('Job Tracker') || el.textContent?.includes('Applications') || el.textContent?.includes('投递进度'),
      ),
    ).toBe(true)

    await act(async () => {
      root.unmount()
    })
    host.remove()
  })

  it('loads and opens personal resumes when loadResumes & onOpenResume are provided', async () => {
    const host = document.createElement('div')
    document.body.appendChild(host)
    const root = createRoot(host)
    const onOpenResume = vi.fn()
    const onClose = vi.fn()
    const loadResumes = vi.fn().mockResolvedValue([
      {
        id: 'res_test_01',
        title: '清华大学申博学术 CV',
        templateId: 'fg_01_cn_campus',
        updatedAt: Date.now(),
      },
    ])

    await act(async () => {
      root.render(
        React.createElement(CommandPalette, {
          open: true,
          dark: false,
          onClose,
          onNavigate: vi.fn(),
          onPickTemplate: vi.fn(),
          loadResumes,
          onOpenResume,
          onToggleDark: vi.fn(),
        }),
      )
      await Promise.resolve()
      await Promise.resolve()
    })

    const items = Array.from(document.querySelectorAll<HTMLElement>('[cmdk-item]'))
    const myResItem = items.find(el => el.textContent?.includes('清华大学申博学术 CV'))
    expect(myResItem).toBeDefined()
    await act(async () => {
      myResItem!.click()
    })
    expect(onOpenResume).toHaveBeenCalledWith('res_test_01')
    expect(onClose).toHaveBeenCalledTimes(1)

    await act(async () => {
      root.unmount()
    })
    host.remove()
  })
})
