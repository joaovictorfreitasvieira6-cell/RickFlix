import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useSession } from '../auth/useSession'
import { AuthShowcase } from '../components/AuthShowcase'
import { validateLogin } from '../auth/authValidation'

/** Sign-in screen. Email and passwords are only sent to the server; nothing is stored in the browser. */
export function LoginPage() {
  const { signIn, status, busy, error } = useSession()
  const navigate = useNavigate()
  const location = useLocation()
  const [handle, setHandle] = useState('')
  const [password, setPassword] = useState('')
  const [problem, setProblem] = useState<string | null>(null)

  if (status === 'signed-in') return <Navigate to="/" replace />

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const invalid = validateLogin({ handle, password })
    setProblem(invalid)
    if (invalid) return
    const ok = await signIn({ handle: handle.trim(), password })
    if (ok) navigate((location.state as { from?: string } | null)?.from ?? '/', { replace: true })
  }

  return (
    <div className="auth-page">
      <AuthShowcase />
      <section className="auth-card" aria-labelledby="login-title">
        <p className="auth-card__brand">
          <span className="brand__portal" aria-hidden="true" /> RickFlix
        </p>
        <h1 id="login-title">Entrar</h1>
        <form className="auth-form" onSubmit={handleSubmit} aria-label="Entrar">
          <label className="field">
            <span>Usuário</span>
            <input
              value={handle}
              onChange={(event) => setHandle(event.target.value)}
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
            />
          </label>
          <label className="field">
            <span>Senha</span>
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
            />
          </label>
          {(problem || error) && (
            <p className="form__error" role="alert">
              {problem ?? error}
            </p>
          )}
          <button type="submit" className="button button--primary" disabled={busy}>
            {busy ? 'Entrando…' : 'Entrar'}
          </button>
        </form>
        <p className="auth-card__switch">
          Ainda não tem conta? <Link to="/criar-conta">Criar conta com código de convite</Link>
        </p>
        {status === 'server-off' && (
          <p className="muted">O servidor parece estar desligado. A conta não pode ser usada agora.</p>
        )}
      </section>
    </div>
  )
}
