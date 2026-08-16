import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getMyTenantProfile } from '../api/tenants.js'
import { getMatches } from '../api/matching.js'
import { apiErrorMessage } from '../api/errors.js'
import { conditionBadgeClass } from './PropertiesPage.jsx'

const CATEGORY_MAX = {
  budget: 20,
  location: 17,
  condition: 13,
  accessibility: 13,
  environment: 9,
  amenities: 13,
  security: 15,
}

const formatPrice = (value) =>
  Number(value).toLocaleString('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })

export default function TenantMatchDashboard() {
  const [needsProfile, setNeedsProfile] = useState(false)
  const [matches, setMatches] = useState(null)
  const [sharedOnly, setSharedOnly] = useState(false)
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getMyTenantProfile()
      .then((profile) => getMatches(profile.id))
      .then(setMatches)
      .catch((err) => {
        if (err?.response?.status === 404) {
          setNeedsProfile(true)
        } else {
          setError(apiErrorMessage(err, 'Failed to load matches'))
        }
      })
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <p className="muted center">Loading…</p>

  if (needsProfile) {
    return (
      <div className="card">
        <h1>My Matches</h1>
        <p className="muted">Set up your tenant profile first so we know what you're looking for.</p>
        <Link to="/tenant-profile"><button>Set up tenant profile</button></Link>
      </div>
    )
  }

  const visibleMatches = sharedOnly ? matches?.filter((m) => m.property.isSharedProperty) : matches

  return (
    <div className="card">
      <div className="page-header">
        <h1>My Matches</h1>
      </div>

      <section className="card flatmates-section">
        <div className="page-header">
          <h3>Find a Flatmate</h3>
        </div>
        <p className="muted">Looking to share costs? Browse tenants seeking roommates and shared listings below.</p>
        <div className="row-actions">
          <Link to="/roommates"><button className="secondary">Find a Flatmate</button></Link>
          <label className="checkbox-label" style={{ marginLeft: 'auto' }}>
            <input type="checkbox" checked={sharedOnly} onChange={(e) => setSharedOnly(e.target.checked)} />
            Show only shared properties
          </label>
        </div>
      </section>

      {error && <p className="error">{error}</p>}

      {matches && (
        <div className="grid-cards">
          {visibleMatches.map((match, index) => (
            <div key={match.propertyId} className="card property-card match-card">
              <div className="page-header">
                <h3>{match.property.title}</h3>
                {index === 0 && <span className="badge best-fit">Best Fit</span>}
              </div>
              <p className="match-meta">
                <strong>{formatPrice(match.property.price)}</strong> · {match.property.bedrooms} bd ·{' '}
                <span className={conditionBadgeClass(match.property.conditionStatus)}>{match.property.conditionStatus}</span>
                {' '}
                <span className={`badge ${match.property.isSharedProperty ? 'ok' : 'warn'}`}>
                  {match.property.isSharedProperty ? `Shared · up to ${match.property.maxRoommates ?? '—'}` : 'Entire property'}
                </span>
              </p>
              <p className={`score-total ${match.matchScore < 60 ? 'match-score-low' : 'match-score-high'}`}>
                Match score: <strong>{match.matchScore} / 100</strong>
              </p>
              <div className="score-bars">
                {Object.entries(match.scoreBreakdown).map(([category, score]) => (
                  <div key={category} className="score-bar-row">
                    <span className="score-bar-label">{category}</span>
                    <div className="score-bar">
                      <div
                        className="score-bar-fill"
                        style={{ width: `${(score / CATEGORY_MAX[category]) * 100}%` }}
                      />
                    </div>
                    <span className="score-bar-value">{score}/{CATEGORY_MAX[category]}</span>
                  </div>
                ))}
              </div>
              <Link to={`/properties/${match.propertyId}`} className="property-card-link">View full details →</Link>
            </div>
          ))}
          {matches.length === 0 && <p className="muted center">No available properties to match against yet.</p>}
          {matches.length > 0 && visibleMatches.length === 0 && (
            <p className="muted center">No shared-property matches — try unchecking the filter above.</p>
          )}
        </div>
      )}
    </div>
  )
}
