// The whole app: shared providers wrapped around the page routes.
import { Providers } from './providers'
import { AppRouter } from './router'

export function App() {
  return (
    <Providers>
      <AppRouter />
    </Providers>
  )
}
