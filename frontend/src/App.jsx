import { useState } from 'react'
import { Routes, Route, useLocation } from 'react-router-dom'
import Navbar from './components/Navbar.jsx'
import Sidebar from './components/Sidebar.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import { useAuth } from './contexts/AuthContext.jsx'
import { ImageLightboxProvider } from './contexts/ImageLightboxContext.jsx'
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
import PersonalityTestPage from './pages/PersonalityTestPage.jsx'
import RenterDashboardPage from './pages/RenterDashboardPage.jsx'
import RenterPropertiesPage from './pages/RenterPropertiesPage.jsx'
import RenterPropertyForm from './pages/RenterPropertyForm.jsx'
import RenterPropertyDetailPage from './pages/RenterPropertyDetailPage.jsx'
import RenterInquiriesPage from './pages/RenterInquiriesPage.jsx'
import RenterAnalyticsPage from './pages/RenterAnalyticsPage.jsx'
import TenantDashboardPage from './pages/TenantDashboardPage.jsx'
import TenantInquiriesPage from './pages/TenantInquiriesPage.jsx'
import TenantPropertyDetailPage from './pages/TenantPropertyDetailPage.jsx'
import PublicBrowsePage from './pages/PublicBrowsePage.jsx'

const AUTH_ROUTES = ['/login', '/register', '/forgot-password']

// Public, no-login browsing page — renders full-page with its own topbar/footer, so it skips
// the authenticated app's Navbar/Sidebar/shell just like the auth pages do.
const CHROMELESS_ROUTES = ['/browse']

// Tenant-facing browse/match pages — renters can't rent, so they're excluded; admins keep the
// same cross-role visibility they had before the role split.
const TENANT_ALLOW = ['ROLE_TENANT', 'ROLE_ADMIN']
const RENTER_ALLOW = ['ROLE_RENTER']

// "/" used to always be the (admin-oriented) DashboardPage for every signed-in role. Now that
// renters and tenants have their own dashboards, this sends them there instead — admins still
// land on DashboardPage directly, unchanged.
function RoleHome() {
  const { isRenter, isTenant } = useAuth()
  if (isRenter) return <RenterDashboardPage />
  if (isTenant) return <TenantDashboardPage />
  return <DashboardPage />
}

export default function App() {
  const { user } = useAuth()
  const location = useLocation()
  const isAuthPage = AUTH_ROUTES.includes(location.pathname)
  const isChromeless = CHROMELESS_ROUTES.includes(location.pathname)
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
    <ImageLightboxProvider>
      {!isAuthPage && !isChromeless && <Navbar onToggleSidebar={toggleSidebar} />}
      <div className={isChromeless ? undefined : `${isAuthPage ? 'auth-shell' : `shell${user ? ` app-shell${sidebarOpen ? '' : ' sidebar-collapsed'}` : ''}`}`}>
        {!isChromeless && user && <div className={`sidebar-backdrop${sidebarOpen ? ' open' : ''}`} onClick={toggleSidebar} />}
        {!isChromeless && user && <Sidebar open={sidebarOpen} onNavigate={closeSidebarOnMobile} />}
        <main className={isAuthPage ? 'auth-main' : undefined}>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/verify-email" element={<VerifyEmailPage />} />
            <Route path="/browse" element={<PublicBrowsePage />} />

            <Route path="/" element={<ProtectedRoute><RoleHome /></ProtectedRoute>} />

            {/* Admin — global property table, unchanged from before the role split. */}
            <Route path="/properties" element={<ProtectedRoute requireAdmin><PropertiesPage /></ProtectedRoute>} />

            {/* Tenant-facing search / matching / profile. */}
            <Route path="/properties/search" element={<ProtectedRoute allow={TENANT_ALLOW}><PropertySearchPage /></ProtectedRoute>} />
            <Route path="/properties/:id" element={<ProtectedRoute allow={TENANT_ALLOW}><TenantPropertyDetailPage /></ProtectedRoute>} />
            <Route path="/tenant-profile" element={<ProtectedRoute allow={TENANT_ALLOW}><TenantProfilePage /></ProtectedRoute>} />
            <Route path="/matches" element={<ProtectedRoute allow={TENANT_ALLOW}><TenantMatchDashboard /></ProtectedRoute>} />
            <Route path="/roommates" element={<ProtectedRoute allow={TENANT_ALLOW}><RoommateMatchesPage /></ProtectedRoute>} />
            <Route path="/personality-test" element={<ProtectedRoute allow={TENANT_ALLOW}><PersonalityTestPage /></ProtectedRoute>} />
            <Route path="/tenant/dashboard" element={<ProtectedRoute allow={['ROLE_TENANT']}><TenantDashboardPage /></ProtectedRoute>} />
            <Route path="/tenant/inquiries" element={<ProtectedRoute allow={['ROLE_TENANT']}><TenantInquiriesPage /></ProtectedRoute>} />

            {/* Renter portal. */}
            <Route path="/renter/dashboard" element={<ProtectedRoute allow={RENTER_ALLOW}><RenterDashboardPage /></ProtectedRoute>} />
            <Route path="/renter/properties" element={<ProtectedRoute allow={RENTER_ALLOW}><RenterPropertiesPage /></ProtectedRoute>} />
            <Route path="/renter/properties/new" element={<ProtectedRoute allow={RENTER_ALLOW}><RenterPropertyForm /></ProtectedRoute>} />
            <Route path="/renter/properties/:id/edit" element={<ProtectedRoute allow={RENTER_ALLOW}><RenterPropertyForm /></ProtectedRoute>} />
            <Route path="/renter/properties/:id" element={<ProtectedRoute allow={RENTER_ALLOW}><RenterPropertyDetailPage /></ProtectedRoute>} />
            <Route path="/renter/inquiries" element={<ProtectedRoute allow={RENTER_ALLOW}><RenterInquiriesPage /></ProtectedRoute>} />
            <Route path="/renter/analytics" element={<ProtectedRoute allow={RENTER_ALLOW}><RenterAnalyticsPage /></ProtectedRoute>} />

            {/* Shared across all authenticated roles. */}
            <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />

            {/* Admin. */}
            <Route path="/analytics" element={<ProtectedRoute requireAdmin><AnalyticsDashboard /></ProtectedRoute>} />
            <Route path="/users" element={<ProtectedRoute requireAdmin><UsersPage /></ProtectedRoute>} />
            <Route path="/tenants" element={<ProtectedRoute requireAdmin><TenantProfilesAdminPage /></ProtectedRoute>} />
          </Routes>
        </main>
      </div>
    </ImageLightboxProvider>
  )
}
