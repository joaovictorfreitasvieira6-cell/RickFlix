import { useSession } from '../auth/useSession'

/** Shows who is signed in and a sign-out button, at the bottom of the sidebar. */
export function SessionBox() {
  const { member, signOut, busy } = useSession()
  if (!member) return null
  return (
    <div className="session-box">
      <p className="session-box__name">
        {member.name} <span className="muted">@{member.handle}</span>
      </p>
      <button type="button" className="button" onClick={() => void signOut()} disabled={busy}>
        Sair
      </button>
    </div>
  )
}
