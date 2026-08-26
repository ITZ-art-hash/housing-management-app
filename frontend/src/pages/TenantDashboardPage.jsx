import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { getMyTenantProfile } from '../api/tenants.js'
import { getMatches } from '../api/matching.js'
import { getRoommateMatches } from '../api/roommates.js'
import { listSavedProperties } from '../api/savedProperties.js'
import { listSentInquiries } from '../api/inquiries.js'
import { apiErrorMessage } from '../api/errors.js'
import { formatDate } from '../utils/format.js'

// Key fields a tenant needs to fill in for matching to work well — used only to compute a
// rough completion percentage for the dashboard, not for validation (TenantProfilePage owns that).
const PROFILE_COMPLETION_FIELDS = [
  'phone', 'email', 'budget', 'preferredBedroomsMin', 'preferredBedroomsMax',
  'preferredLocationRating', 'preferredCommunityEnvironment', 'preferredSocialEnvironment',
  'maxDistanceHealthcare', 'maxDistanceEducation', 'maxDistanceRoads',
]

const RECENTLY_VIEWED_KEY = 'recentlyViewedProperties'
// Read by TenantPropertyDetailPage on mount (pushes the viewed property to the front, caps at 5).
export const readRecentlyViewed = () => {
  try {
    return JSON.parse(localStorage.getItem(RECENTLY_VIEWED_KEY) ?? '[]')
  } catch {
    return []
  }
}

const hasPersonalityResults = (profile) => profile?.personalityOpenness != null

export default function TenantDashboardPage() {
  const [profile, setProfile] = useState(null)
  const [profileMissing, setProfileMissing] = useState(false)
  const [matches, setMatches] = useState(null)
  const [savedCount, setSavedCount] = useState(null)
  const [sentInquiries, setSentInquiries] = useState([])
  const [roommateMatches, setRoommateMatches] = useState(null)
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getMyTenantProfile()
      .then((p) => {
        setProfile(p)
        return Promise.all([
          getMatches(p.id).catch(() => []),
          listSavedProperties(0, 1).catch(() => ({ totalElements: 0 })),
          listSentInquiries(0, 5).catch(() => ({ content: [] })),
          p.seekingRoommate ? getRoommateMatches(p.id).catch(() => []) : Promise.resolve(null),
        ])
      })
      .then((result) => {
        if (!result) return
        const [m, saved, inquiries, roommates] = result
        setMatches(m)
        setSavedCount(saved.totalElements)
        setSentInquiries(inquiries.content)
        setRoommateMatches(roommates)
      })
      .catch((err) => {
        if (err?.response?.status === 404) setProfileMissing(true)
        else setError(apiErrorMessage(err, 'Failed to load your dashboard'))
      })
      .finally(() => setLoading(false))
  }, [])

  const profileCompletionPercent = useMemo(() => {
    if (!profile) return 0
    const filled = PROFILE_COMPLETION_FIELDS.filter((f) => profile[f] !== null && profile[f] !== undefined && profile[f] !== '').length
    return Math.round((filled / PROFILE_COMPLETION_FIELDS.length) * 100)
  }, [profile])

  const pendingInquiries = sentInquiries.filter((i) => i.status !== 'RESPONDED').length
  const recentlyViewed = useMemo(() => readRecentlyViewed().slice(0, 5), [])

  if (loading) return <p className="muted center">Loading…</p>

  if (profileMissing) {
    return (
      <div className="card">
        <h1>Tenant Dashboard</h1>
        <p className="muted">Set up your tenant profile to start getting matched with properties.</p>
        <Link to="/tenant-profile"><button>Set up tenant profile</button></Link>
      </div>
    )
  }

  return (
    <div className="card">
      <div className="page-header">
        <h1>Tenant Dashboard</h1>
      </div>

      {error && <p className="error">{error}</p>}

      <section className="kpi-grid">
        <div className="kpi-card"><div className="kpi-label">Matched Properties</div><div className="kpi-value">{matches?.length ?? 0}</div></div>
        <div className="kpi-card"><div className="kpi-label">Saved Properties</div><div className="kpi-value">{savedCount ?? 0}</div></div>
        <div className="kpi-card"><div className="kpi-label">Pending Inquiries</div><div className="kpi-value">{pendingInquiries}</div></div>
        <div className="kpi-card"><div className="kpi-label">Profile Completion</div><div className="kpi-value">{profileCompletionPercent}%</div></div>
      </section>

      <section className="quick-actions">
        <Link to="/properties/search"><button className="secondary">Search Properties</button></Link>
        <Link to="/matches"><button className="secondary">View My Matches</button></Link>
        <Link to="/tenant-profile"><button className="secondary">Complete Profile</button></Link>
        <Link to="/tenant/inquiries"><button className="secondary">My Inquiries</button></Link>
      </section>

      <div className="grid-cards analytics-grid">
        <div className="card">
          <h3>Roommate preference</h3>
          <p className="muted">
            {profile.seekingRoommate
              ? `You've said you'd like to share a property and split costs${profile.roommatesNeeded ? ` with ${profile.roommatesNeeded} roommate(s)` : ''}.`
              : "You've said you'll rent a place on your own."}
          </p>
          <Link to="/tenant-profile"><button className="secondary">Change preference</button></Link>
        </div>

        <div className="card">
          <h3>Personality &amp; Psychology Compatibility Test</h3>
          {hasPersonalityResults(profile) ? (
            <>
              <p className="muted">You've completed the personality test — it's factored into your roommate compatibility scores.</p>
              <Link to="/personality-test"><button className="secondary">Retake test</button></Link>
            </>
          ) : (
            <>
              <p className="muted">Take the short personality test to improve your roommate match accuracy.</p>
              <Link to="/personality-test"><button className="secondary">Take Personality Test</button></Link>
            </>
          )}
        </div>
      </div>

      {profile.seekingRoommate && (
        <section className="card flatmates-section">
          <div className="page-header">
            <h3>More Than One &amp; Flatmates</h3>
          </div>
          {roommateMatches === null ? (
            <p className="muted">Finding compatible flatmates…</p>
          ) : roommateMatches.length === 0 ? (
            <p className="muted">No compatible flatmates found yet — check back as more tenants join.</p>
          ) : (
            <>
              <p className="muted">{roommateMatches.length} compatible flatmate(s) found. Top matches:</p>
              <div className="chips">
                {roommateMatches.slice(0, 5).map((m) => (
                  <span key={m.tenantProfileId} className="chip">{m.firstName} {m.lastName} · {m.matchScore}/100</span>
                ))}
              </div>
            </>
          )}
          <div className="row-actions">
            <Link to="/roommates"><button className="secondary">View All Flatmates</button></Link>
          </div>
        </section>
      )}

      {matches && matches.length > 0 && (
        <section>
          <h3>Recommended for you</h3>
          <div className="grid-cards property-search-grid">
            {matches.slice(0, 3).map((m) => (
              <div key={m.propertyId} className="card property-card">
                <h3>{m.property.title}</h3>
                <p className="score-inline">Match score: <strong>{m.matchScore}</strong>/100</p>
                <Link to={`/properties/${m.propertyId}`} className="property-card-link">View details →</Link>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="activity-feed">
        <div className="card">
          <h3>Recently viewed</h3>
          {recentlyViewed.map((v) => (
            <div key={v.id} className="activity-item">
              <Link to={`/properties/${v.id}`}>{v.title}</Link> <span className="muted">· {formatDate(v.viewedAt)}</span>
            </div>
          ))}
          {recentlyViewed.length === 0 && <p className="muted">No properties viewed yet.</p>}
        </div>

        <div className="card">
          <h3>Sent inquiries</h3>
          {sentInquiries.map((i) => (
            <div key={i.id} className="activity-item">
              {i.propertyTitle} <span className={`badge ${i.status === 'RESPONDED' ? 'ok' : 'warn'}`}>{i.status}</span>
              {' '}<span className="muted">· {formatDate(i.createdDate)}</span>
            </div>
          ))}
          {sentInquiries.length === 0 && <p className="muted">No inquiries sent yet.</p>}
        </div>
      </section>
    </div>
  )
}
