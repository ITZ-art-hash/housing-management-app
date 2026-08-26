import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ResponsiveContainer, ComposedChart, Line, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
} from 'recharts'
import { listMyProperties } from '../api/properties.js'
import { listReceivedInquiries } from '../api/inquiries.js'
import { getRenterAnalyticsOverview, getRenterViewsTimeseries, getRenterInquiriesTimeseries } from '../api/analytics.js'
import { apiErrorMessage } from '../api/errors.js'
import { formatDate } from '../utils/format.js'
import { useAuth } from '../contexts/AuthContext.jsx'
import PowerOutageManager from '../components/PowerOutageManager.jsx'

function VerificationBanner({ status, isAdmin }) {
  // Renter verification is a renter-only concept — an admin viewing this dashboard (admins have
  // unrestricted access to every page) has no status at all, so show nothing rather than the
  // misleading "pending verification" fallback below.
  if (isAdmin) return null
  if (status === 'VERIFIED') {
    return <p className="verification-banner verified">Your account is verified ✓ — you can post properties.</p>
  }
  if (status === 'REJECTED') {
    return (
      <p className="verification-banner rejected">
        Your ID proof verification was rejected. Update your ID proof from your profile and contact support to resubmit.
      </p>
    )
  }
  return (
    <p className="verification-banner pending">
      Your account is pending verification — an admin needs to approve your ID proof before you can post properties.
    </p>
  )
}

// A "properties I own that are set up for multiple roommates" summary — distinct from the
// performance stats above, since it's about how a renter's listings are *configured* (Step 4
// of the property wizard: whole-property vs shared rooms), not how they're performing. See the
// PART 1 analysis in the accompanying response for why this replaced the earlier tenant-only
// version of "More Than One & Flatmates".
function SharedListingsSection({ properties }) {
  const shared = properties.filter((p) => p.isSharedProperty)
  const totalAvailableRooms = shared.reduce((sum, p) => sum + (p.availableRooms ?? 0), 0)

  return (
    <section className="card flatmates-section">
      <div className="page-header">
        <h3>More Than One &amp; Flatmates</h3>
      </div>
      {shared.length === 0 ? (
        <p className="muted">
          None of your listings are currently set up for multiple roommates. Enable "Shared rooms"
          in a property's Roommates step to open it up to flatmate-splitting tenants.
        </p>
      ) : (
        <p className="muted">
          <strong>{shared.length}</strong> of your listings allow multiple roommates, with{' '}
          <strong>{totalAvailableRooms}</strong> room{totalAvailableRooms === 1 ? '' : 's'} currently available across them.
        </p>
      )}
      <div className="row-actions">
        <Link to="/renter/properties"><button className="secondary">Manage Roommate Settings</button></Link>
      </div>
    </section>
  )
}

export default function RenterDashboardPage() {
  const { isAdmin, renterVerificationStatus } = useAuth()
  const [properties, setProperties] = useState(null)
  const [recentInquiries, setRecentInquiries] = useState([])
  const [overview, setOverview] = useState(null)
  const [chartData, setChartData] = useState(null)
  const [error, setError] = useState(null)
  const [selectedPropertyId, setSelectedPropertyId] = useState(null)

  useEffect(() => {
    Promise.all([
      listMyProperties(0, 100),
      listReceivedInquiries(0, 5),
      getRenterAnalyticsOverview(30),
      getRenterViewsTimeseries(30),
      getRenterInquiriesTimeseries(30),
    ])
      .then(([props, inquiries, ov, views, inquiriesSeries]) => {
        setProperties(props.content)
        setRecentInquiries(inquiries.content)
        setOverview(ov)
        const byDate = new Map(views.map((v) => [v.date, { date: v.date, views: v.views, inquiries: 0 }]))
        inquiriesSeries.forEach((i) => {
          const existing = byDate.get(i.date) ?? { date: i.date, views: 0, inquiries: 0 }
          existing.inquiries = i.inquiries
          byDate.set(i.date, existing)
        })
        setChartData([...byDate.values()].sort((a, b) => a.date.localeCompare(b.date)))
      })
      .catch((err) => setError(apiErrorMessage(err, 'Failed to load your dashboard')))
  }, [])

  // Default the power outage section to the renter's first active property (falling back to
  // their first property at all) once the property list has loaded.
  useEffect(() => {
    if (properties && properties.length > 0 && selectedPropertyId == null) {
      const firstActive = properties.find((p) => p.active) ?? properties[0]
      setSelectedPropertyId(firstActive.id)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [properties])

  const stats = useMemo(() => {
    if (!properties) return null
    return {
      total: properties.length,
      active: properties.filter((p) => p.active && p.status === 'AVAILABLE').length,
      rented: properties.filter((p) => p.status === 'RENTED').length,
      totalViews: overview?.totalViews ?? 0,
      totalInquiries: overview?.totalInquiries ?? 0,
    }
  }, [properties, overview])

  const recentActivity = useMemo(() => {
    if (!properties) return []
    const listedEvents = properties.map((p) => ({
      type: 'listed', date: p.createdDate, label: `Listed "${p.title}"`,
    }))
    const inquiryEvents = recentInquiries.map((i) => ({
      type: 'inquiry', date: i.createdDate, label: `New inquiry on "${i.propertyTitle}"`,
    }))
    return [...listedEvents, ...inquiryEvents]
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .slice(0, 6)
  }, [properties, recentInquiries])

  if (!properties && !error) return <p className="muted center">Loading…</p>

  return (
    <div className="card">
      <div className="page-header">
        <h1>Renter Dashboard</h1>
      </div>

      {error && <p className="error">{error}</p>}

      {properties && (
        <>
          <VerificationBanner status={renterVerificationStatus} isAdmin={isAdmin} />

          <section className="kpi-grid">
            <div className="kpi-card"><div className="kpi-label">Total Properties</div><div className="kpi-value">{stats.total}</div></div>
            <div className="kpi-card"><div className="kpi-label">Active Listings</div><div className="kpi-value">{stats.active}</div></div>
            <div className="kpi-card"><div className="kpi-label">Rented Properties</div><div className="kpi-value">{stats.rented}</div></div>
            <div className="kpi-card"><div className="kpi-label">Total Views (30d)</div><div className="kpi-value">{stats.totalViews}</div></div>
            <div className="kpi-card"><div className="kpi-label">Total Inquiries (30d)</div><div className="kpi-value">{stats.totalInquiries}</div></div>
          </section>

          <section className="quick-actions">
            <Link to="/renter/properties/new">
              <button className="secondary" disabled={!isAdmin && renterVerificationStatus !== 'VERIFIED'}>Add New Property</button>
            </Link>
            <Link to="/renter/properties"><button className="secondary">View All Properties</button></Link>
            <Link to="/renter/inquiries"><button className="secondary">View Inquiries</button></Link>
            <Link to="/renter/analytics"><button className="secondary">View Analytics</button></Link>
          </section>

          <SharedListingsSection properties={properties} />

          {properties.length > 0 && (
            <section className="card renter-dashboard-outage-section">
              <div className="page-header"><h3>Power Outages</h3></div>
              {properties.length > 1 && (
                <label>
                  Property
                  <select
                    value={selectedPropertyId ?? ''}
                    onChange={(e) => setSelectedPropertyId(Number(e.target.value))}
                  >
                    {properties.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
                  </select>
                </label>
              )}
              {selectedPropertyId != null && <PowerOutageManager propertyId={selectedPropertyId} />}
            </section>
          )}

          <div className="card chart-panel">
            <h3>Property performance — views vs. inquiries (last 30 days)</h3>
            {chartData && (
              <ResponsiveContainer width="100%" height={260}>
                <ComposedChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="inquiries" fill="#9f7aea" name="Inquiries" />
                  <Line type="monotone" dataKey="views" stroke="#6b46c1" strokeWidth={2} name="Views" />
                </ComposedChart>
              </ResponsiveContainer>
            )}
          </div>

          <section className="activity-feed">
            <div className="card">
              <h3>Recent activity</h3>
              {recentActivity.map((a, i) => (
                <div key={i} className="activity-item">
                  {a.label} <span className="muted">· {formatDate(a.date)}</span>
                </div>
              ))}
              {recentActivity.length === 0 && <p className="muted">No activity yet.</p>}
            </div>
          </section>
        </>
      )}
    </div>
  )
}
