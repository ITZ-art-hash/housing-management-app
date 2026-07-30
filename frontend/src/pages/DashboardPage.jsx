import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
} from 'recharts'
import { getDashboardSummary } from '../api/dashboard.js'
import { apiErrorMessage } from '../api/errors.js'
import { formatDate } from '../utils/format.js'
import ChartPanel from '../components/ChartPanel.jsx'
import { useAuth } from '../contexts/AuthContext.jsx'
import { conditionBadgeClass } from './PropertiesPage.jsx'

const formatPrice = (value) =>
  Number(value).toLocaleString('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })

const KPI_CARDS = [
  { key: 'totalProperties', label: 'Total Properties', format: (v) => v },
  { key: 'totalTenants', label: 'Total Tenants', format: (v) => v },
  { key: 'averageRent', label: 'Average Rent', format: (v) => formatPrice(v) },
  { key: 'occupancyRatePercent', label: 'Occupancy Rate', format: (v) => `${Math.round(v)}%` },
  { key: 'propertiesAvailableNow', label: 'Available Now', format: (v) => v },
  { key: 'highDemandProperties', label: 'High Demand Properties', format: (v) => v },
  { key: 'averageMatchScore', label: 'Avg Match Score', format: (v) => `${Math.round(v)}/100` },
]

function KpiCard({ label, value }) {
  return (
    <div className="kpi-card">
      <div className="kpi-label">{label}</div>
      <div className="kpi-value">{value}</div>
    </div>
  )
}

function KpiSkeleton() {
  return (
    <div className="kpi-grid">
      {Array.from({ length: 7 }).map((_, i) => (
        <div key={i} className="kpi-card skeleton">
          <div className="kpi-label">loading</div>
          <div className="kpi-value">--</div>
        </div>
      ))}
    </div>
  )
}

export default function DashboardPage() {
  const { isAdmin } = useAuth()
  const [summary, setSummary] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    getDashboardSummary()
      .then(setSummary)
      .catch((err) => setError(apiErrorMessage(err, 'Failed to load dashboard')))
  }, [])

  if (!summary && !error) return <KpiSkeleton />

  return (
    <div className="card">
      <div className="page-header">
        <h1>Dashboard</h1>
      </div>

      {error && <p className="error">{error}</p>}

      {summary && (
        <>
          <section className="kpi-grid">
            {KPI_CARDS.map((c) => (
              <KpiCard key={c.key} label={c.label} value={c.format(summary.kpis[c.key])} />
            ))}
          </section>

          <section className="quick-actions">
            {isAdmin && <Link to="/properties?new=true"><button className="secondary">Add Property</button></Link>}
            <Link to="/tenant-profile"><button className="secondary">Update Tenant Preferences</button></Link>
            <Link to="/matches"><button className="secondary">Run Matching Engine</button></Link>
            <Link to="/matches"><button className="secondary">View Low Match Properties</button></Link>
            <Link to="/properties/search"><button className="secondary">View High Demand Areas</button></Link>
          </section>

          {summary.insights.length > 0 && (
            <section className="insights-panel">
              <h3 style={{margin:"0px"}}>Insights</h3>
              <ul>
                {summary.insights.map((insight, i) => (
                  <li key={i}>{insight}</li>
                ))}
              </ul>
            </section>
          )}

          <div className="grid-cards analytics-grid">
            <ChartPanel title="Price distribution">
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={summary.charts.priceDistribution}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="priceRange" tick={{ fontSize: 11 }} />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="avgPrice" fill="#6b46c1" name="Avg price" />
                </BarChart>
              </ResponsiveContainer>
            </ChartPanel>

            <ChartPanel title="Bedrooms vs demand">
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={summary.charts.bedroomsVsDemand}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="bedrooms" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="propertyCount" fill="#9f7aea" name="Properties" />
                </BarChart>
              </ResponsiveContainer>
            </ChartPanel>

            <ChartPanel title="Condition status distribution">
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={summary.charts.conditionDistribution}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="conditionStatus" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="propertyCount" fill="#276749" name="Properties" />
                </BarChart>
              </ResponsiveContainer>
            </ChartPanel>

            <ChartPanel title="Integrity score distribution">
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={summary.charts.integrityScoreDistribution}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="bucket" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="propertyCount" fill="#553c8f" name="Properties" />
                </BarChart>
              </ResponsiveContainer>
            </ChartPanel>

            <ChartPanel title="Location rating breakdown">
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={summary.charts.locationRatingBreakdown}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="locationRating" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="propertyCount" fill="#6b46c1" name="Properties" />
                </BarChart>
              </ResponsiveContainer>
            </ChartPanel>

            <ChartPanel title="Accessibility vs price">
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={summary.charts.accessibilityVsPrice}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="priceRange" tick={{ fontSize: 11 }} />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="avgDistanceToHealthcare" fill="#c53030" name="Avg dist. to healthcare (km)" />
                </BarChart>
              </ResponsiveContainer>
            </ChartPanel>

            <ChartPanel title="Match score distribution">
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={summary.charts.matchScoreDistribution}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="bucket" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="pairCount" fill="#9f7aea" name="Tenant-property pairs" />
                </BarChart>
              </ResponsiveContainer>
            </ChartPanel>

            <ChartPanel title="Top matching factors">
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={summary.charts.topMatchingFactors} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" />
                  <YAxis type="category" dataKey="factor" tick={{ fontSize: 11 }} width={100} />
                  <Tooltip formatter={(value, _name, item) => [`${value.toFixed(1)}/${item.payload.maxScore}`, 'Avg score']} />
                  <Bar dataKey="avgScore" fill="#6b46c1" name="Avg score" />
                </BarChart>
              </ResponsiveContainer>
            </ChartPanel>
          </div>

          <section className="activity-feed">
            <div className="card">
              <h3>Recently added properties</h3>
              {summary.recentActivity.recentlyAdded.map((p) => (
                <div key={p.id} className="activity-item">
                  <strong>{p.title}</strong>,{'  '}{formatPrice(p.price)},{'  '}{formatDate(p.createdDate)}
                </div>
              ))}
              {summary.recentActivity.recentlyAdded.length === 0 && <p className="muted">No properties yet.</p>}
            </div>

            <div className="card">
              <h3>Renovation updates</h3>
              {summary.recentActivity.renovationUpdates.map((p) => (
                <div key={p.id} className="activity-item">
                  <strong>{p.title}</strong>{' '}
                  <span className={conditionBadgeClass(p.conditionStatus)}>{p.renovationStage}</span>
                  {' · '}{formatDate(p.lastModifiedDate)}
                </div>
              ))}
              {summary.recentActivity.renovationUpdates.length === 0 && <p className="muted">No properties under renovation.</p>}
            </div>

            {summary.recentActivity.yourLatestMatch && (
              <div className="card">
                <h3>Your latest match</h3>
                <div className="activity-item">
                  <strong>{summary.recentActivity.yourLatestMatch.property.title}</strong>{' '}
                  · match score {summary.recentActivity.yourLatestMatch.matchScore}/100
                </div>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  )
}
