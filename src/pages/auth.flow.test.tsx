import { describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { SessionProvider } from '../auth/SessionProvider'
import { RequireAuth } from '../auth/RequireAuth'
import { LoginPage } from './LoginPage'
import { RegisterPage } from './RegisterPage'
import { AuthError } from '../auth/authErrors'
import type { AuthClient } from '../auth/AuthClient'
import type { AuthMember } from '../auth/authTypes'

const ANA: AuthMember = { id: '1', name: 'Ana Lima', handle: 'ana' }

function fakeClient(overrides: Partial<Record<keyof AuthClient, unknown>> = {}) {
  return {
    currentMember: vi.fn(async () => null),
    login: vi.fn(async () => ANA),
    register: vi.fn(async () => ANA),
    logout: vi.fn(async () => undefined),
    ...overrides,
  } as unknown as AuthClient
}

function renderAt(path: string, client: AuthClient) {
  return render(
    <SessionProvider client={client}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="entrar" element={<LoginPage />} />
          <Route path="criar-conta" element={<RegisterPage />} />
          <Route
            path="/"
            element={
              <RequireAuth>
                <p>Painel protegido</p>
              </RequireAuth>
            }
          />
        </Routes>
      </MemoryRouter>
    </SessionProvider>,
  )
}

describe('sign-in flow', () => {
  it('sends a visitor to the sign-in page when protected content is opened signed out', async () => {
    renderAt('/', fakeClient())
    expect(await screen.findByRole('heading', { name: 'Entrar' })).toBeInTheDocument()
    expect(screen.queryByText('Painel protegido')).not.toBeInTheDocument()
  })

  it('shows a status line while the session is checked', () => {
    renderAt('/', fakeClient({ currentMember: vi.fn(() => new Promise(() => {})) }))
    expect(screen.getByRole('status')).toHaveTextContent('Verificando sua sessão')
  })

  it('signs in and opens the protected page', async () => {
    const client = fakeClient()
    renderAt('/entrar', client)
    const user = userEvent.setup()
    await user.type(screen.getByLabelText('Usuário'), 'ana')
    await user.type(screen.getByLabelText('Senha'), 'senha-de-teste')
    await user.click(screen.getByRole('button', { name: 'Entrar' }))
    expect(await screen.findByText('Painel protegido')).toBeInTheDocument()
    expect(client.login).toHaveBeenCalledWith({ handle: 'ana', password: 'senha-de-teste' })
  })

  it('shows the server message on a wrong password and stays on the page', async () => {
    const client = fakeClient({
      login: vi.fn(async () => {
        throw new AuthError('Usuário ou senha incorretos.', 'INVALID_CREDENTIALS', 401)
      }),
    })
    renderAt('/entrar', client)
    const user = userEvent.setup()
    await user.type(screen.getByLabelText('Usuário'), 'ana')
    await user.type(screen.getByLabelText('Senha'), 'errada-errada')
    await user.click(screen.getByRole('button', { name: 'Entrar' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Usuário ou senha incorretos.')
    expect(screen.getByRole('heading', { name: 'Entrar' })).toBeInTheDocument()
  })

  it('shows the server-off state when the server cannot be reached', async () => {
    const client = fakeClient({
      currentMember: vi.fn(async () => {
        throw new AuthError('Não foi possível falar com o servidor.', 'NETWORK', 0)
      }),
    })
    renderAt('/', client)
    expect(await screen.findByRole('heading', { name: 'Servidor indisponível' })).toBeInTheDocument()
  })

  it('does not call the server when the form is incomplete', async () => {
    const client = fakeClient()
    renderAt('/entrar', client)
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'Entrar' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Informe seu usuário.')
    expect(client.login).not.toHaveBeenCalled()
  })
})

describe('sign-up flow', () => {
  it('creates an account with the invite code and opens the protected page', async () => {
    const client = fakeClient()
    renderAt('/criar-conta', client)
    const user = userEvent.setup()
    await user.type(screen.getByLabelText('Código de convite'), 'codigo-de-convite-longo')
    await user.type(screen.getByLabelText('Seu nome'), 'Ana Lima')
    await user.type(screen.getByLabelText('Usuário'), 'ana')
    await user.type(screen.getByLabelText(/Senha/), 'senha-de-teste')
    await user.click(screen.getByRole('button', { name: 'Criar conta' }))
    expect(await screen.findByText('Painel protegido')).toBeInTheDocument()
    expect(client.register).toHaveBeenCalledWith({
      inviteCode: 'codigo-de-convite-longo',
      name: 'Ana Lima',
      handle: 'ana',
      password: 'senha-de-teste',
    })
  })

  it('shows the invite error from the server', async () => {
    const client = fakeClient({
      register: vi.fn(async () => {
        throw new AuthError('Código de convite inválido.', 'INVALID_INVITE', 403)
      }),
    })
    renderAt('/criar-conta', client)
    const user = userEvent.setup()
    await user.type(screen.getByLabelText('Código de convite'), 'codigo-errado-longo')
    await user.type(screen.getByLabelText('Seu nome'), 'Ana')
    await user.type(screen.getByLabelText('Usuário'), 'ana')
    await user.type(screen.getByLabelText(/Senha/), 'senha-de-teste')
    await user.click(screen.getByRole('button', { name: 'Criar conta' }))
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Código de convite inválido.'))
  })
})
