import { Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext.jsx'
import UserMenu from './UserMenu.jsx'
import { MenuIcon } from './icons.jsx'

export default function Navbar({ onToggleSidebar }) {
  const { user, isAdmin } = useAuth()

  return (
    <nav className="navbar">
      <div className="nav-left">
        {user && (
          <button
            type="button"
            className="sidebar-toggle"
            onClick={onToggleSidebar}
            aria-label="Toggle side menu"
          >
            <MenuIcon />
          </button>
        )}
        <Link to="/" className="brand">Housing Management</Link>
      </div>
      {user && (
        <div className="nav-links">
          <UserMenu user={user} isAdmin={isAdmin} />
        </div>
      )}
    </nav>
  )
}
