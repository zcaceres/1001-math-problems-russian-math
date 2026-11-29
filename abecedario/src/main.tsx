import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { registerOfflineServiceWorker } from './integrations/service-worker-cache/browser'
import './styles.css'

if (import.meta.env.PROD) {
  void registerOfflineServiceWorker()
}

const rootElement = document.getElementById('root')
if (!rootElement) {
  throw new Error('Root mount element #root is missing')
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
