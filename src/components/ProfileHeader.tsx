import type { Member } from '../domain/types'

interface ProfileHeaderProps {
  member: Member
  isOwn: boolean
  editing: boolean
  onToggleEdit: () => void
}

/** Steam-style top of a profile: wide banner, round picture overlapping it, name and handle. */
export function ProfileHeader({ member, isOwn, editing, onToggleEdit }: ProfileHeaderProps) {
  const initials = member.name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join('')
  return (
    <header className="profile-header">
      <div
        className={
          member.bannerUrl ? 'profile-header__banner' : 'profile-header__banner profile-header__banner--default'
        }
        aria-hidden="true"
      >
        {member.bannerUrl && <img src={member.bannerUrl} alt="" />}
      </div>
      <div className="profile-header__identity">
        <div className="profile-header__avatar">
          {member.avatarUrl ? (
            <img src={member.avatarUrl} alt={`Foto de ${member.name}`} />
          ) : (
            <span aria-label={`Foto de ${member.name} (sem imagem)`} role="img">
              {initials}
            </span>
          )}
        </div>
        <div className="profile-header__names">
          <h1>{member.name}</h1>
          <p className="muted">@{member.handle}</p>
        </div>
        {isOwn && (
          <button type="button" className="button profile-header__edit" onClick={onToggleEdit} aria-expanded={editing}>
            {editing ? 'Fechar edição' : 'Editar perfil'}
          </button>
        )}
      </div>
    </header>
  )
}
