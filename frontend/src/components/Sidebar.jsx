import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext.jsx'
import {
  HomeIcon, BuildingIcon, SearchIcon, ClipboardIcon, HeartIcon, UserIcon, ChartIcon, UsersIcon, LogoutIcon,
} from './icons.jsx'

export default function Sidebar({ open, onNavigate }) {
  const { isAdmin, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  return (
    <aside className={`sidebar${open ? ' open' : ' collapsed'}`}>
      <nav>
        <NavLink to="/" end title="Dashboard" onClick={onNavigate}>
          <HomeIcon /> <span className="link-label">Dashboard</span>
        </NavLink>
        <NavLink to="/properties" end title="Properties" onClick={onNavigate}>
          <BuildingIcon /> <span className="link-label">Properties</span>
        </NavLink>
        <NavLink to="/properties/search" title="Property Search" onClick={onNavigate}>
          <SearchIcon /> <span className="link-label">Property Search</span>
        </NavLink>
        <NavLink to="/tenant-profile" title="Tenant Profile" onClick={onNavigate}>
          <ClipboardIcon /> <span className="link-label">Tenant Profile</span>
        </NavLink>
        <NavLink to="/matches" title="My Matches" onClick={onNavigate}>
          <HeartIcon /> <span className="link-label">My Matches</span>
        </NavLink>
        <NavLink to="/roommates" title="Roommate Matches" onClick={onNavigate}>
          <UsersIcon /> <span className="link-label">Roommate Matches</span>
        </NavLink>
        <NavLink to="/profile" title="My Profile" onClick={onNavigate}>
          <UserIcon /> <span className="link-label">My Profile</span>
        </NavLink>
        {isAdmin && (
          <NavLink to="/analytics" title="Analytics" onClick={onNavigate}>
            <ChartIcon /> <span className="link-label">Analytics</span>
          </NavLink>
        )}
        {isAdmin && (
          <NavLink to="/users" title="Users" onClick={onNavigate}>
            <UsersIcon /> <span className="link-label">Users</span>
          </NavLink>
        )}
        {isAdmin && (
          <NavLink to="/tenants" title="Tenants" onClick={onNavigate}>
            <ClipboardIcon /> <span className="link-label">Tenants</span>
          </NavLink>
        )}
      </nav>
      <div className="sidebar-footer">
        <button type="button" className="secondary logout-btn" onClick={handleLogout} title="Logout">
          <LogoutIcon /> <span className="link-label">Logout</span>
        </button>
      </div>
    </aside>
  )
}
