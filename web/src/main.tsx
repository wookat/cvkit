import { createRoot } from 'react-dom/client'
import App from './App'
import { initZeroCookieAnalytics } from './core/analytics'
import { AuthProvider } from './core/auth'
import { I18nProvider } from './core/i18n'
import { attemptStaleChunkReload } from './core/lazyWithRetry'
import { FeedbackProvider } from './components/Feedback'
import { ErrorBoundary, TooltipProvider } from './design-system'
import './index.css'

if (typeof window !== 'undefined') {
  window.addEventListener('vite:preloadError', event => {
    event.preventDefault()
    attemptStaleChunkReload()
  })
  initZeroCookieAnalytics()
}

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary fallbackTitle="简记 NoteCV 渲染遇到意外错误">
    <I18nProvider>
      <AuthProvider>
        <TooltipProvider>
          <FeedbackProvider>
            <App />
          </FeedbackProvider>
        </TooltipProvider>
      </AuthProvider>
    </I18nProvider>
  </ErrorBoundary>,
)
