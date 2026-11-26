// The simple centered frame around the sign-in pages.
import { Outlet } from 'react-router-dom'

export function AuthLayout() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-[15px]">
      <Outlet />
    </main>
  )
}
