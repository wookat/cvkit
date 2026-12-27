// @vitest-environment jsdom
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { EXPERIENCE_GUIDES } from '../../../../shared/experienceGuides'
import { FeedbackProvider } from '../../components/Feedback'
import { I18nProvider } from '../../core/i18n'
import { TooltipProvider } from '../../design-system'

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

vi.mock('../../core/auth', () => ({
  useAuth: () => ({
    status: 'guest',
    isAuthed: false,
    me: null,
    login: vi.fn(),
    logout: vi.fn(),
    refreshMe: vi.fn(),
  }),
}))

vi.mock('../../core/api/client', () => ({
  api: {
    posts: vi.fn().mockResolvedValue([]),
    post: vi.fn().mockResolvedValue(null),
    guideEngagement: vi.fn().mockResolvedValue({ slug: 'qianduan', likes: 5, likedByMe: false, comments: [] }),
    mianjing: vi.fn().mockResolvedValue([]),
    mianjingDetail: vi.fn().mockResolvedValue(null),
    gallery: vi.fn().mockResolvedValue([]),
    communityTemplates: vi.fn().mockResolvedValue([]),
    resumes: vi.fn().mockResolvedValue([]),
  },
}))

import CommunityPage from './CommunityPage'

function mount(node: React.ReactElement) {
  window.history.replaceState({}, '', '/community')
  const container = document.createElement('div')
  document.body.appendChild(container)
  const root = createRoot(container)
  act(() => {
    root.render(
      React.createElement(
        I18nProvider,
        null,
        React.createElement(
          TooltipProvider,
          null,
          React.createElement(FeedbackProvider, null, node),
        ),
      ),
    )
  })
  return {
    container,
    unmount: () => {
      act(() => root.unmount())
      container.remove()
    },
  }
}

afterEach(() => {
  document.body.innerHTML = ''
})

describe('CommunityPage (4-Channel Hub & 13 Experience Guides)', () => {
  it('renders all 13 flagship Experience Guides on the default guides channel in ZH with zero OS-native <select>', async () => {
    window.localStorage.setItem('cvkit:locale', 'zh')
    const view = mount(
      React.createElement(CommunityPage, {
        initialTab: 'guides',
      }),
    )
    const text = view.container.textContent || ''
    for (const g of EXPERIENCE_GUIDES) {
      expect(text).toContain(g.name)
    }
    expect(view.container.querySelectorAll('select')).toHaveLength(0)
    view.unmount()
  })

  it('renders interactive Experience Guide detail with 6-second checklist, Before/After diff cards, and template CTA', async () => {
    window.localStorage.setItem('cvkit:locale', 'zh')
    const view = mount(
      React.createElement(CommunityPage, {
        initialTab: 'guides',
        initialId: 'qianduan',
      }),
    )
    await act(async () => {
      await Promise.resolve()
    })
    const text = view.container.textContent || ''
    expect(text).toContain('前端工程师')
    expect(text).toContain('6 秒')
    expect(text).toContain('改前')
    expect(text).toContain('改后')
    expect(view.container.querySelectorAll('select')).toHaveLength(0)
    view.unmount()
  })

  it('supports EN bilingual rendering across all 13 guide cards and detail chrome', async () => {
    window.localStorage.setItem('cvkit:locale', 'en')
    const view = mount(
      React.createElement(CommunityPage, {
        initialTab: 'guides',
      }),
    )
    const text = view.container.textContent || ''
    expect(text).toContain('Resume Community & Experience Hub')
    for (const g of EXPERIENCE_GUIDES) {
      expect(text).toContain(g.nameEn)
    }
    view.unmount()
  })
})
