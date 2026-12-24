import { createRoot } from 'react-dom/client'
import App from './App'
import { AuthProvider } from './core/auth'
import { I18nProvider } from './core/i18n'
import { FeedbackProvider } from './components/Feedback'
import { ErrorBoundary } from './design-system'
import './index.css'

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary fallbackTitle="cvkit 渲染遇到意外错误">
    <I18nProvider>
      <AuthProvider>
        <FeedbackProvider>
          <App />
        </FeedbackProvider>
      </AuthProvider>
    </I18nProvider>
  </ErrorBoundary>,
)
