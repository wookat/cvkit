import { createRoot } from 'react-dom/client'
import App from './App'
import { AuthProvider } from './core/auth'
import { FeedbackProvider } from './components/Feedback'
import './index.css'

createRoot(document.getElementById('root')!).render(
  <AuthProvider>
    <FeedbackProvider>
      <App />
    </FeedbackProvider>
  </AuthProvider>,
)
