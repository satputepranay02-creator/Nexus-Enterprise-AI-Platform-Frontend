import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { useAuth } from './session'
import { loginConfigured, safeReturn } from './auth'
import { Brand } from '../components/Brand'
import { Button } from '../components/Button'
import type { Department } from '../types/workspace'

export function LoginPage({ signup = false }: { signup?: boolean }) {
  const { session, loading, error, needsDepartments, login } = useAuth()
  const { search } = useLocation()
  const target = safeReturn(new URLSearchParams(search).get('next'))
  const [departments, setDepartments] = useState<Department[]>([])
  const title = signup ? 'Create account' : 'Sign in'
  if (session) return <Navigate to={target} replace />
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    void login(target, {
      email: String(fields.get('email')),
      password: String(fields.get('password')),
      signup,
      departments,
    })
  }
  return (
    <section className="m-4 grid w-[calc(100%-2rem)] max-w-sm gap-5 rounded-2xl border border-line bg-white p-7">
      <Brand dark />
      <h1 className="text-2xl font-semibold">{title}</h1>
      <form onSubmit={submit} className="grid gap-4">
        <label className="grid gap-1">
          Email
          <input
            className="rounded-lg border border-line p-2"
            name="email"
            type="email"
            autoComplete="email"
            required
          />
        </label>
        <label className="grid gap-1">
          Password
          <input
            className="rounded-lg border border-line p-2"
            name="password"
            type="password"
            autoComplete={signup ? 'new-password' : 'current-password'}
            minLength={signup ? 6 : undefined}
            required
          />
        </label>
        {(signup || needsDepartments) && (
          <fieldset>
            <legend>Departments (choose one or both)</legend>
            {(['Finance', 'Technology'] as const).map((d) => (
              <label key={d} className="mt-2 flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={departments.includes(d)}
                  onChange={(e) =>
                    setDepartments(
                      e.target.checked ? [...departments, d] : departments.filter((v) => v !== d),
                    )
                  }
                />
                {d}
              </label>
            ))}
          </fieldset>
        )}
        {!loginConfigured && (
          <p role="status">Firebase sign-in needs this project's web app settings.</p>
        )}
        <Button
          variant="primary"
          disabled={
            loading || !loginConfigured || ((signup || needsDepartments) && !departments.length)
          }
        >
          {title}
        </Button>
        <Link className="text-center underline" to={(signup ? '/login' : '/signup') + search}>
          {signup ? 'Sign in to an existing account' : 'Create an account'}
        </Link>
      </form>
      {error && (
        <p role="alert" className="text-[#75331e]">
          {error}
        </p>
      )}
    </section>
  )
}
