import { Navigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext.jsx'

// `allow`, when given, restricts the route to specific roles (e.g. ['ROLE_RENTER']) — used for
// the renter/tenant portal split. `requireAdmin` is kept as its own flag (rather than folded
// into `allow`) since it predates the role split and every existing admin-only route already
// uses it. Admins bypass `allow` entirely — the platform's design principle is that admins have
// unrestricted access to every page (renter portal, tenant portal, everything), not just the
// admin-only ones.
export default function ProtectedRoute({ children, requireAdmin = false, allow = null }) {
  const { user, loading, isAdmin } = useAuth()

  if (loading) {
    return <p className="muted center">Loading…</p>
  }
  if (!user) {
    return <Navigate to="/register" replace />
  }
  if (requireAdmin && !isAdmin) {
    return <Navigate to="/" replace />
  }
  if (allow && !isAdmin && !allow.includes(user.role)) {
    return <Navigate to="/" replace />
  }
  return children
}
