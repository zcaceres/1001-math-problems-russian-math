import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { registerOfflineServiceWorker } from './offline/register'
import './styles.css'

if (import.meta.env.PROD) {
  void registerOfflineServiceWorker()
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
