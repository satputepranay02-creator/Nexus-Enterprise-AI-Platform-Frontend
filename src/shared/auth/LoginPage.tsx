// The sign-in page.
import { Navigate, useLocation } from 'react-router-dom'
import { isDemo, useAuth } from './session'
import { loginConfigured, safeReturn } from './auth'
import { Brand } from '../components/Brand'
import { Button } from '../components/Button'
import { overline } from '../components/Page'

export function LoginPage() {
  const { session, loading, error, login } = useAuth()
  const location = useLocation()
  const target = safeReturn(new URLSearchParams(location.search).get('next'))
  if (session) return <Navigate to={target} replace />
  return (
    <div className="m-4 max-w-[450px] rounded-2xl border border-line bg-white p-10 [&_p]:my-4">
      <div className="mb-[30px]">
        <Brand dark />
      </div>
      <div className={overline + ' text-[#5e7852]'}>ENTERPRISE WORKSPACE</div>
      <h1 className="my-3 text-[2em]">Welcome to Nexus</h1>
      <p>
        {isDemo
          ? 'Explore the assistant with a sample workspace.'
          : 'Sign in with your organization to access your workspace.'}
      </p>
      {error && (
        <p className="text-[#75331e]" role="alert">
          {error}
        </p>
      )}
      {!isDemo && !loginConfigured && (
        <p role="status">
          Enterprise sign-in needs an identity provider. Configure Identity Platform for this
          deployment.
        </p>
      )}
      <Button
        variant="primary"
        disabled={loading || (!isDemo && !loginConfigured)}
        onClick={() => void login(target)}
      >
        {isDemo ? 'Enter demo workspace' : 'Sign in with SSO'}
      </Button>
    </div>
  )
}
