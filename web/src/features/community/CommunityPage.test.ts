// @vitest-environment jsdom
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { getExperienceGuidesByLang } from '../../../../shared/experienceGuides'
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
    snapshots: vi.fn().mockResolvedValue([
      {
        id: 'snap_demo_cn_swe',
        title: '双非硕后端 1 页脱敏求诊',
        lang: 'zh',
        track: 'tech',
        targetRole: '后端开发工程师',
        templateId: 'fg_01_cn_swe_backend',
        anonymized: true,
        openPins: 1,
        adoptedPins: 0,
        createdAt: '2026-12-28T08:00:00Z',
      },
    ]),
    communityOutcomes: vi.fn().mockResolvedValue({
      unlocked: false,
      userContributions: 0,
      requiredContributions: 1,
      stats: [],
      totalDebriefs: 12,
      totalSnapshots: 3,
      totalAdoptedPins: 1,
    }),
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

describe('CommunityPage v2 (2-Hub Clinic + Native Multi-Locale Playbooks)', () => {
  it('renders all native ZH Experience Guides on guides tab with zero OS-native <select>', async () => {
    window.localStorage.setItem('cvkit:locale', 'zh')
    const view = mount(
      React.createElement(CommunityPage, {
        initialTab: 'guides',
      }),
    )
    await act(async () => {
      await Promise.resolve()
    })
    const text = view.container.textContent || ''
    const zhGuides = getExperienceGuidesByLang('zh')
    expect(zhGuides.length).toBeGreaterThanOrEqual(13)
    for (const g of zhGuides) {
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

  it('renders native EN Resume Clinic & Playbooks without leaking Chinese-only tracks', async () => {
    window.localStorage.setItem('cvkit:locale', 'en')
    const view = mount(
      React.createElement(CommunityPage, {
        initialTab: 'guides',
      }),
    )
    await act(async () => {
      await Promise.resolve()
    })
    const text = view.container.textContent || ''
    expect(text).toContain('NoteCV Resume Clinic & Career Playbooks')
    const enGuides = getExperienceGuidesByLang('en')
    expect(enGuides.length).toBeGreaterThanOrEqual(4)
    for (const g of enGuides) {
      expect(text).toContain(g.nameEn)
    }
    expect(text).not.toContain('后端开发工程师')
    view.unmount()
  })

  it('renders JA zero-ops native hub with Japanese playbooks & cloneable native templates only', async () => {
    window.localStorage.setItem('cvkit:locale', 'ja')
    const view = mount(
      React.createElement(CommunityPage, {
        initialTab: 'guides',
      }),
    )
    await act(async () => {
      await Promise.resolve()
    })
    const text = view.container.textContent || ''
    const jaGuides = getExperienceGuidesByLang('ja')
    expect(jaGuides.length).toBeGreaterThanOrEqual(2)
    expect(text).toContain('日本語テンプレート')
    expect(text).not.toContain('双非硕后端')
    view.unmount()
  })
})
