// App entry point: loads global styles, reports unhandled errors, and draws <App /> into the page.
import { createRoot } from 'react-dom/client'
import { App } from './app/App'
import { metric } from './shared/api/client'
import './styles/globals.css'

window.addEventListener('unhandledrejection', () =>
  metric('client.unhandled', 500, performance.now()),
)
window.addEventListener('pageshow', (event) => {
  if (event.persisted) location.reload()
})
createRoot(document.getElementById('root')!).render(<App />)
