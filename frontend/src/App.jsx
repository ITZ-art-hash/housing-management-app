import { useState } from 'react'
import { Routes, Route, useLocation } from 'react-router-dom'
import Navbar from './components/Navbar.jsx'
import Sidebar from './components/Sidebar.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import { useAuth } from './contexts/AuthContext.jsx'
import LoginPage from './pages/LoginPage.jsx'
import RegisterPage from './pages/RegisterPage.jsx'
import ForgotPasswordPage from './pages/ForgotPasswordPage.jsx'
import ResetPasswordPage from './pages/ResetPasswordPage.jsx'
import DashboardPage from './pages/DashboardPage.jsx'
import PropertiesPage from './pages/PropertiesPage.jsx'
import PropertySearchPage from './pages/PropertySearchPage.jsx'
import TenantProfilePage from './pages/TenantProfilePage.jsx'
import TenantMatchDashboard from './pages/TenantMatchDashboard.jsx'
import RoommateMatchesPage from './pages/RoommateMatchesPage.jsx'
import AnalyticsDashboard from './pages/AnalyticsDashboard.jsx'
import ProfilePage from './pages/ProfilePage.jsx'
import UsersPage from './pages/UsersPage.jsx'
import TenantProfilesAdminPage from './pages/TenantProfilesAdminPage.jsx'
import VerifyEmailPage from './pages/VerifyEmailPage.jsx'

const AUTH_ROUTES = ['/login', '/register', '/forgot-password']

export default function App() {
  const { user } = useAuth()
  const location = useLocation()
  const isAuthPage = AUTH_ROUTES.includes(location.pathname)
  const [sidebarOpen, setSidebarOpen] = useState(() => {
    const stored = localStorage.getItem('sidebarOpen')
    if (stored !== null) return stored !== 'false'
    return window.innerWidth > 768
  })

  const toggleSidebar = () => {
    setSidebarOpen((current) => {
      const next = !current
      localStorage.setItem('sidebarOpen', String(next))
      return next
    })
  }

  const closeSidebarOnMobile = () => {
    if (window.innerWidth <= 768) setSidebarOpen(false)
  }

  return (
    <>
      {!isAuthPage && <Navbar onToggleSidebar={toggleSidebar} />}
      <div className={`${isAuthPage ? 'auth-shell' : `shell${user ? ` app-shell${sidebarOpen ? '' : ' sidebar-collapsed'}` : ''}`}`}>
        {user && <div className={`sidebar-backdrop${sidebarOpen ? ' open' : ''}`} onClick={toggleSidebar} />}
        {user && <Sidebar open={sidebarOpen} onNavigate={closeSidebarOnMobile} />}
        <main className={isAuthPage ? 'auth-main' : undefined}>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/verify-email" element={<VerifyEmailPage />} />
            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <DashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/properties"
              element={
                <ProtectedRoute>
                  <PropertiesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/properties/search"
              element={
                <ProtectedRoute>
                  <PropertySearchPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/tenant-profile"
              element={
                <ProtectedRoute>
                  <TenantProfilePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/matches"
              element={
                <ProtectedRoute>
                  <TenantMatchDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/roommates"
              element={
                <ProtectedRoute>
                  <RoommateMatchesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <ProfilePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/analytics"
              element={
                <ProtectedRoute requireAdmin>
                  <AnalyticsDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/users"
              element={
                <ProtectedRoute requireAdmin>
                  <UsersPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/tenants"
              element={
                <ProtectedRoute requireAdmin>
                  <TenantProfilesAdminPage />
                </ProtectedRoute>
              }
            />
          </Routes>
        </main>
      </div>
    </>
  )
}
