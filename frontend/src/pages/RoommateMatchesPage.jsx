import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getMyTenantProfile } from '../api/tenants.js'
import { getRoommateMatches } from '../api/roommates.js'
import { apiErrorMessage } from '../api/errors.js'

const CATEGORY_MAX = {
  budget: 35,
  cleanliness: 15,
  sleepSchedule: 15,
  smoking: 10,
  pets: 10,
  personality: 15,
}

const CATEGORY_LABELS = {
  budget: 'budget',
  cleanliness: 'cleanliness',
  sleepSchedule: 'sleep schedule',
  smoking: 'smoking',
  pets: 'pets',
  personality: 'personality',
}

const formatPrice = (value) =>
  Number(value).toLocaleString('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })

const formatEnum = (value) => (value ? value.replaceAll('_', ' ').toLowerCase() : 'No preference stated')

export default function RoommateMatchesPage() {
  const [needsProfile, setNeedsProfile] = useState(false)
  const [notSeeking, setNotSeeking] = useState(false)
  const [matches, setMatches] = useState(null)
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getMyTenantProfile()
      .then((profile) => {
        if (!profile.seekingRoommate) {
          setNotSeeking(true)
          return null
        }
        return getRoommateMatches(profile.id)
      })
      .then((result) => {
        if (result) setMatches(result)
      })
      .catch((err) => {
        if (err?.response?.status === 404) {
          setNeedsProfile(true)
        } else {
          setError(apiErrorMessage(err, 'Failed to load roommate matches'))
        }
      })
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <p className="muted center">Loading…</p>

  if (needsProfile) {
    return (
      <div className="card">
        <h1>Roommate Matches</h1>
        <p className="muted">Set up your tenant profile first so we know what you're looking for.</p>
        <Link to="/tenant-profile"><button>Set up tenant profile</button></Link>
      </div>
    )
  }

  if (notSeeking) {
    return (
      <div className="card">
        <h1>Roommate Matches</h1>
        <p className="muted roommate-not-seeking-text">
          You haven't opted in to roommate matching yet. Enable "I'm looking for a roommate" on your tenant
          profile to see compatible roommates and appear in their matches.
        </p>
        <Link to="/tenant-profile"><button>Update tenant profile</button></Link>
      </div>
    )
  }

  return (
    <div className="card">
      <div className="page-header">
        <h1>Roommate Matches</h1>
      </div>

      {error && <p className="error">{error}</p>}

      {matches && (
        <div className="grid-cards">
          {matches.map((match, index) => (
            <div key={match.tenantProfileId} className="card property-card match-card">
              <div className="page-header">
                <h3>{match.firstName} {match.lastName}</h3>
                {index === 0 && <span className="badge best-fit">Best Fit</span>}
              </div>
              <p className="match-meta">
                Budget <strong>{formatPrice(match.budget)}</strong>
              </p>
              <p className="muted">
                {formatEnum(match.cleanlinessLevel)} · {formatEnum(match.sleepSchedule)}
                <br />
                {formatEnum(match.smokingPreference)} · {formatEnum(match.petsPreference)}
              </p>
              <p className="score-total">Compatibility: <strong>{match.matchScore}</strong> / 100</p>
              <div className="score-bars">
                {Object.entries(match.scoreBreakdown).map(([category, score]) => (
                  <div key={category} className="score-bar-row">
                    <span className="score-bar-label">{CATEGORY_LABELS[category] ?? category}</span>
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
            </div>
          ))}
          {matches.length === 0 && <p className="muted center">No other tenants are looking for a roommate yet.</p>}
        </div>
      )}
    </div>
  )
}
