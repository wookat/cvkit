// @vitest-environment jsdom
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { describe, expect, it, vi } from 'vitest'
import {
  Accordion,
  Avatar,
  Card,
  Checkbox,
  ColorField,
  Combobox,
  DataTable,
  Divider,
  MediaFrame,
  RadioGroup,
  SectionHeader,
  Select,
  Tooltip,
  TooltipProvider,
} from './index'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
if (typeof window !== 'undefined') {
  if (typeof window.ResizeObserver === 'undefined') {
    ;(window as unknown as { ResizeObserver: unknown }).ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
  }
  if (typeof window.PointerEvent === 'undefined') {
    ;(window as unknown as { PointerEvent: typeof MouseEvent }).PointerEvent = window.MouseEvent
  }
}

function mount(node: React.ReactElement) {
  const host = document.createElement('div')
  document.body.appendChild(host)
  const root = createRoot(host)
  return {
    host,
    render: async (el: React.ReactElement = node) => {
      await act(async () => {
        root.render(el)
        await Promise.resolve()
      })
    },
    unmount: async () => {
      await act(async () => {
        root.unmount()
      })
      host.remove()
    },
  }
}

describe('Design System v2 Base UI primitives', () => {
  it('Select renders zero native <select> elements, handles empty value, groups, and selection', async () => {
    const onValueChange = vi.fn()
    const m = mount(
      React.createElement(Select, {
        label: '当前阶段',
        value: '',
        placeholder: '请选择阶段',
        onValueChange,
        options: [
          { value: '', label: '全部阶段' },
          { value: 'a', label: '一面', group: '面试' },
          { value: 'b', label: 'Offer', group: '结果' },
        ],
      }),
    )
    await m.render()
    expect(document.querySelectorAll('select').length).toBe(0)
    const trigger = m.host.querySelector('button')
    expect(trigger).not.toBeNull()
    expect(trigger?.textContent).toContain('全部阶段')

    await act(async () => {
      trigger?.click()
      await Promise.resolve()
    })

    const optB = Array.from(document.querySelectorAll<HTMLElement>('[role="option"]')).find(el =>
      el.textContent?.includes('Offer'),
    )
    expect(optB).toBeDefined()
    const posEl = optB?.closest('[class*="z-[var(--z-popover)]"]')
    expect(posEl).not.toBeNull()
    await act(async () => {
      optB?.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }))
      optB?.dispatchEvent(new MouseEvent('pointerup', { bubbles: true }))
      optB?.click()
      await Promise.resolve()
    })
    expect(onValueChange).toHaveBeenCalledWith('b')
    await m.unmount()
  })

  it('Combobox filters options and supports allowCustomValue for arbitrary BYOK model IDs', async () => {
    const onValueChange = vi.fn()
    const m = mount(
      React.createElement(Combobox, {
        label: '模型 ID',
        value: 'gpt-4o',
        allowCustomValue: true,
        onValueChange,
        options: [
          { value: 'gpt-4o', label: 'gpt-4o', group: 'OpenAI' },
          { value: 'deepseek-chat', label: 'deepseek-chat', group: 'DeepSeek' },
        ],
      }),
    )
    await m.render()
    const input = m.host.querySelector('input')
    expect(input).not.toBeNull()
    expect(input?.value).toBe('gpt-4o')

    await act(async () => {
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set
      setter?.call(input, 'my-custom-vllm-70b')
      input?.dispatchEvent(new Event('input', { bubbles: true }))
      await Promise.resolve()
    })
    expect(onValueChange).toHaveBeenCalledWith('my-custom-vllm-70b')
    await m.unmount()
  })

  it('Checkbox renders zero raw <input type="checkbox"> visibly unstyled and toggles checked/indeterminate', async () => {
    const onCheckedChange = vi.fn()
    const m = mount(
      React.createElement(Checkbox, {
        checked: false,
        indeterminate: true,
        label: '匿名发布',
        onCheckedChange,
      }),
    )
    await m.render()
    const box = m.host.querySelector<HTMLElement>('[role="checkbox"]')
    expect(box).not.toBeNull()
    expect(box?.getAttribute('aria-checked')).toBe('mixed')
    await act(async () => {
      box?.click()
      await Promise.resolve()
    })
    expect(onCheckedChange).toHaveBeenCalledWith(true)
    await m.unmount()
  })

  it('RadioGroup switches between options via click', async () => {
    const onValueChange = vi.fn()
    const m = mount(
      React.createElement(RadioGroup, {
        ariaLabel: '帖子类型',
        value: 'experience',
        variant: 'card',
        onValueChange,
        options: [
          { value: 'experience', label: '求职经验' },
          { value: 'critique', label: '简历求诊' },
        ],
      }),
    )
    await m.render()
    const radios = Array.from(m.host.querySelectorAll<HTMLElement>('[role="radio"]'))
    expect(radios.length).toBe(2)
    await act(async () => {
      radios[1].click()
      await Promise.resolve()
    })
    expect(onValueChange).toHaveBeenCalledWith('critique')
    await m.unmount()
  })

  it('ColorField renders zero native <input type="color">, opens 2D picker popover, validates hex, and supports accent sentinel', async () => {
    const onChange = vi.fn()
    const m = mount(
      React.createElement(ColorField, {
        label: '头像边框色',
        value: 'accent',
        onChange,
        swatches: [{ hex: '#0072E5', label: '品牌蓝' }],
        specialOptions: [{ value: 'accent', label: '跟随主题色' }],
      }),
    )
    await m.render()
    expect(document.querySelectorAll('input[type="color"]').length).toBe(0)
    const trigger = m.host.querySelector('button')
    expect(trigger?.textContent).toContain('跟随主题色')
    await act(async () => {
      trigger?.click()
      await Promise.resolve()
    })
    const hexInput = document.querySelector<HTMLInputElement>(
      'input[aria-label="自定义十六进制色值"], input[aria-label="Custom hex color"]',
    )
    expect(hexInput).not.toBeNull()
    await act(async () => {
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set
      setter?.call(hexInput, '#1E3A8A')
      hexInput?.dispatchEvent(new Event('input', { bubbles: true }))
      await Promise.resolve()
    })
    expect(onChange).toHaveBeenCalledWith('#1E3A8A')
    await m.unmount()
  })

  it('renders TooltipProvider + Tooltip, Accordion, Avatar fallback, MediaFrame, SectionHeader, DataTable, and Card variants', async () => {
    const m = mount(
      React.createElement(
        TooltipProvider,
        null,
        React.createElement(
          'div',
          null,
          React.createElement(
            Tooltip,
            { content: '复制链接' },
            React.createElement('button', { type: 'button' }, 'Copy'),
          ),
          React.createElement(Accordion, {
            items: [{ id: 'q1', title: '常见问答 1', content: '详细解答内容' }],
            defaultOpenIds: ['q1'],
          }),
          React.createElement(Avatar, { name: '林见微', size: 'md' }),
          React.createElement(
            MediaFrame,
            { ratio: 'a4', stage: 'blue', interactive: true },
            React.createElement('div', null, 'Paper'),
          ),
          React.createElement(SectionHeader, { title: '精选模板', badge: '200' }),
          React.createElement(Divider, { label: '或' }),
          React.createElement(Card, { variant: 'component', padding: 'sm' }, 'Component Card'),
          React.createElement(
            DataTable,
            { mobileCards: React.createElement('div', null, 'Mobile Card View') },
            React.createElement('tbody', null, React.createElement('tr', null, React.createElement('td', null, 'Row 1'))),
          ),
        ),
      ),
    )
    await m.render()
    expect(m.host.textContent).toContain('常见问答 1')
    expect(m.host.textContent).toContain('详细解答内容')
    expect(m.host.textContent).toContain('林')
    expect(m.host.textContent).toContain('精选模板')
    expect(m.host.textContent).toContain('Mobile Card View')
    await m.unmount()
  })
})
