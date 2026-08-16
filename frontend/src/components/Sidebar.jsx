import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext.jsx'
import {
  HomeIcon, BuildingIcon, SearchIcon, ClipboardIcon, HeartIcon, UserIcon, ChartIcon, UsersIcon,
  LogoutIcon, MessageIcon,
} from './icons.jsx'

function AdminNav({ onNavigate }) {
  return (
    <>
      <NavLink to="/" end title="Dashboard" onClick={onNavigate}>
        <HomeIcon /> <span className="link-label">Dashboard</span>
      </NavLink>
      <NavLink to="/properties" end title="Properties" onClick={onNavigate}>
        <BuildingIcon /> <span className="link-label">Properties</span>
      </NavLink>
      <NavLink to="/analytics" title="Analytics" onClick={onNavigate}>
        <ChartIcon /> <span className="link-label">Analytics</span>
      </NavLink>
      <NavLink to="/users" title="Users" onClick={onNavigate}>
        <UsersIcon /> <span className="link-label">Users</span>
      </NavLink>
      <NavLink to="/tenants" title="Tenants" onClick={onNavigate}>
        <ClipboardIcon /> <span className="link-label">Tenants</span>
      </NavLink>
    </>
  )
}

function RenterNav({ onNavigate }) {
  return (
    <>
      <NavLink to="/renter/dashboard" end title="Dashboard" onClick={onNavigate}>
        <HomeIcon /> <span className="link-label">Dashboard</span>
      </NavLink>
      <NavLink to="/renter/properties" title="My Properties" onClick={onNavigate}>
        <BuildingIcon /> <span className="link-label">My Properties</span>
      </NavLink>
      <NavLink to="/renter/inquiries" title="Inquiries" onClick={onNavigate}>
        <MessageIcon /> <span className="link-label">Inquiries</span>
      </NavLink>
      <NavLink to="/renter/analytics" title="Analytics" onClick={onNavigate}>
        <ChartIcon /> <span className="link-label">Analytics</span>
      </NavLink>
    </>
  )
}

function TenantNav({ onNavigate }) {
  return (
    <>
      <NavLink to="/tenant/dashboard" end title="Dashboard" onClick={onNavigate}>
        <HomeIcon /> <span className="link-label">Dashboard</span>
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
      <NavLink to="/personality-test" title="Personality Test" onClick={onNavigate}>
        <HeartIcon /> <span className="link-label">Personality Test</span>
      </NavLink>
      <NavLink to="/tenant/inquiries" title="My Inquiries" onClick={onNavigate}>
        <MessageIcon /> <span className="link-label">My Inquiries</span>
      </NavLink>
    </>
  )
}

export default function Sidebar({ open, onNavigate }) {
  const { isAdmin, isRenter, isTenant, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  return (
    <aside className={`sidebar${open ? ' open' : ' collapsed'}`}>
      <nav>
        {isAdmin && (
          <>
            <AdminNav onNavigate={onNavigate} />
            {/* Admins have unrestricted access to every page — including the renter and tenant
                portals, not just the admin-only ones — so surface real nav links to both rather
                than leaving them reachable only by typing a URL. */}
            <div className="sidebar-section-label link-label">Renter Portal</div>
            <RenterNav onNavigate={onNavigate} />
            <div className="sidebar-section-label link-label">Tenant Portal</div>
            <TenantNav onNavigate={onNavigate} />
          </>
        )}
        {isRenter && <RenterNav onNavigate={onNavigate} />}
        {isTenant && <TenantNav onNavigate={onNavigate} />}
        <NavLink to="/profile" title="My Profile" onClick={onNavigate}>
          <UserIcon /> <span className="link-label">My Profile</span>
        </NavLink>
      </nav>
      <div className="sidebar-footer">
        <button type="button" className="secondary logout-btn" onClick={handleLogout} title="Logout">
          <LogoutIcon /> <span className="link-label">Logout</span>
        </button>
      </div>
    </aside>
  )
}
