import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext.jsx'
import { ChevronDownIcon } from './icons.jsx'

const ROLE_BADGE_LABELS = { ROLE_ADMIN: 'Admin', ROLE_RENTER: 'Renter', ROLE_TENANT: 'Tenant' }

export default function UserMenu({ user, isAdmin }) {
  const { logout, isRenter, renterVerificationStatus } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const containerRef = useRef(null)

  useEffect(() => {
    const onDocClick = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [])

  const label = isAdmin ? 'Admin User' : `${user.firstName} ${user.lastName}`
  const roleBadge = ROLE_BADGE_LABELS[user.role]

  const handleLogout = async () => {
    setOpen(false)
    await logout()
    navigate('/login')
  }

  return (
    <div className="user-menu" ref={containerRef}>
      <button
        type="button"
        className="user-menu-trigger"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="true"
        aria-expanded={open}
      >
        <span>{label}</span>
        {roleBadge && <span className={`badge role-badge role-badge-${user.role.toLowerCase()}`}>{roleBadge}</span>}
        {isRenter && renterVerificationStatus && renterVerificationStatus !== 'VERIFIED' && (
          <span className="badge warn">{renterVerificationStatus === 'PENDING' ? 'Pending verification' : 'Verification rejected'}</span>
        )}
        <ChevronDownIcon width={14} height={14} />
      </button>
      {open && (
        <div className="user-menu-dropdown">
          <Link to="/profile" onClick={() => setOpen(false)}>My Profile</Link>
          <button type="button" className="user-menu-dropdown-item" onClick={handleLogout}>
            Logout
          </button>
        </div>
      )}
    </div>
  )
}
