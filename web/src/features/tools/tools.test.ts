// @vitest-environment jsdom
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, describe, expect, it } from 'vitest'
import { ACTION_VERB_CATEGORIES, evaluateBulletXyz } from '../../../../shared/actionVerbsData'
import { GLOBAL_RESUME_RULES } from '../../../../shared/globalResumeRules'
import { FeedbackProvider } from '../../components/Feedback'
import { I18nProvider } from '../../core/i18n'
import { TooltipProvider } from '../../design-system'
import { getDocsChapters } from '../docs/docsContent'
import { CATALOG_MAP } from '../resume/composer'
import ToolsHubPage from './ToolsHubPage'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
if (typeof window !== 'undefined' && typeof window.ResizeObserver === 'undefined') {
  ;(window as unknown as { ResizeObserver: unknown }).ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
}

function mount(node: React.ReactElement) {
  const container = document.createElement('div')
  document.body.appendChild(container)
  const root = createRoot(container)
  act(() => {
    root.render(
      React.createElement(
        I18nProvider,
        null,
        React.createElement(TooltipProvider, null, React.createElement(FeedbackProvider, null, node)),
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

describe('Phase 3A: Free Micro-Tools, Global Rules Integrity & Bilingual Docs', () => {
  it('verifies all 16 action-verb categories and Google XYZ bullet scorer', () => {
    expect(ACTION_VERB_CATEGORIES).toHaveLength(16)
    const weak = evaluateBulletXyz('Responsible for working on backend APIs and spearheaded updates.', 'en')
    const strong = evaluateBulletXyz(
      'Re-indexed 14 PostgreSQL hot tables via partial indexes, cutting checkout P99 latency from 420ms to 78ms (-81%).',
      'en',
    )
    expect(strong.score).toBeGreaterThan(weak.score)
    expect(strong.grade).toBe('S')
    expect(weak.slopHits.length).toBeGreaterThanOrEqual(2)
  })

  it('verifies all 9 global resume regions reference real existing catalog templates', () => {
    expect(GLOBAL_RESUME_RULES).toHaveLength(9)
    for (const r of GLOBAL_RESUME_RULES) {
      expect(r.recommendedTemplates.length).toBeGreaterThanOrEqual(3)
      for (const tplId of r.recommendedTemplates) {
        expect(CATALOG_MAP[tplId], `missing template ${tplId} in ${r.code}`).toBeDefined()
      }
    }
  })

  it('renders all 4 micro-tool views cleanly with zero OS-native <select>', () => {
    window.localStorage.setItem('cvkit:locale', 'en')
    for (const slug of ['ats-resume-checker', 'action-verbs', 'bullet-rewriter', 'global-resume-rules']) {
      const view = mount(React.createElement(ToolsHubPage, { toolSlug: slug }))
      expect(view.container.textContent || '').toContain('Free Resume & Career Micro-Tools')
      expect(view.container.querySelectorAll('select')).toHaveLength(0)
      view.unmount()
    }
  })

  it('returns native English documentation chapters for non-ZH locales without Chinese body walls', () => {
    const enChapters = getDocsChapters('https://notecv.com', 'en')
    const zhChapters = getDocsChapters('https://notecv.com', 'zh')
    expect(enChapters).toHaveLength(6)
    expect(zhChapters).toHaveLength(6)
    const enMcp = enChapters.find(c => c.slug === 'mcp-setup')
    expect(enMcp?.title).toContain('Public MCP')
    expect(enMcp?.summary).toContain('/api/mcp/public')
    expect(enMcp?.title).not.toMatch(/[\u4e00-\u9fff]/)
  })
})
