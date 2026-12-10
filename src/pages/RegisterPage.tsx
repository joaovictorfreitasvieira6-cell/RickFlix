import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useSession } from '../auth/useSession'
import { AuthShowcase } from '../components/AuthShowcase'
import { validateRegistration, MIN_PASSWORD_LENGTH } from '../auth/authValidation'

/** Sign-up screen. Needs the group's invite code, which is checked by the server. */
export function RegisterPage() {
  const { signUp, status, busy, error } = useSession()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [handle, setHandle] = useState('')
  const [password, setPassword] = useState('')
  const [inviteCode, setInviteCode] = useState('')
  const [problem, setProblem] = useState<string | null>(null)

  if (status === 'signed-in') return <Navigate to="/" replace />

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const input = { name, handle: handle.trim().toLowerCase(), password, inviteCode: inviteCode.trim() }
    const invalid = validateRegistration(input)
    setProblem(invalid)
    if (invalid) return
    const ok = await signUp({ ...input, name: name.trim() })
    if (ok) navigate('/', { replace: true })
  }

  return (
    <div className="auth-page">
      <AuthShowcase />
      <section className="auth-card" aria-labelledby="register-title">
        <p className="auth-card__brand">
          <span className="brand__portal" aria-hidden="true" /> RickFlix
        </p>
        <h1 id="register-title">Criar conta</h1>
        <form className="auth-form" onSubmit={handleSubmit} aria-label="Criar conta">
          <label className="field">
            <span>Código de convite</span>
            <input
              value={inviteCode}
              onChange={(event) => setInviteCode(event.target.value)}
              autoComplete="off"
              spellCheck={false}
            />
          </label>
          <label className="field">
            <span>Seu nome</span>
            <input value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" />
          </label>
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
            <span>Senha (mínimo {MIN_PASSWORD_LENGTH} caracteres)</span>
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="new-password"
            />
          </label>
          {(problem || error) && (
            <p className="form__error" role="alert">
              {problem ?? error}
            </p>
          )}
          <button type="submit" className="button button--primary" disabled={busy}>
            {busy ? 'Criando conta…' : 'Criar conta'}
          </button>
        </form>
        <p className="auth-card__switch">
          Já tem conta? <Link to="/entrar">Entrar</Link>
        </p>
      </section>
    </div>
  )
}
