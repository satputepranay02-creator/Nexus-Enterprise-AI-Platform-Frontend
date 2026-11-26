import { createRoot } from 'react-dom/client'
import { App } from './app/App'
import { metric } from './shared/api/client'
import './styles/globals.css'

window.addEventListener('unhandledrejection', () =>
  metric('client.unhandled', 500, performance.now()),
)
window.addEventListener('pageshow', (e) => {
  if (e.persisted) location.reload()
})
createRoot(document.getElementById('root')!).render(<App />)
