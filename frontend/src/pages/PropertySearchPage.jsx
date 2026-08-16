import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { searchProperties } from '../api/properties.js'
import { getMyTenantProfile } from '../api/tenants.js'
import { getMyProfile } from '../api/profile.js'
import { getMatches } from '../api/matching.js'
import { listSafetyReviews, addSafetyReview } from '../api/safetyReviews.js'
import { listSavedProperties, saveProperty, unsaveProperty } from '../api/savedProperties.js'
import { apiErrorMessage } from '../api/errors.js'
import { conditionBadgeClass, securityScoreBadgeClass } from './PropertiesPage.jsx'
import PropertySlideshow from '../components/PropertySlideshow.jsx'
import Modal from '../components/Modal.jsx'
import AddressMapPicker from '../components/AddressMapPicker.jsx'
import SearchableSelect from '../components/SearchableSelect.jsx'
import { SkeletonCardList } from '../components/SkeletonRows.jsx'
import { bathroomTypeLabel } from './PropertiesPage.jsx'
import { HeartIcon } from '../components/icons.jsx'
import AmenityFilters from '../components/AmenityFilters.jsx'

const PAGE_SIZE = 10

// Ultimate fallback center for the landmark map when both geolocation and the user's profile
// address are unavailable/denied — Bangalore, so a pin is always visible instead of a pin-less
// world view.
const FALLBACK_CITY_CENTER = { latitude: 12.9716, longitude: 77.5946 }

const SECURITY_BADGE_LABELS = {
  hasSecurityGuard: '24/7 Security guard',
  hasGatedEntry: 'Gated entry',
  hasCctv: 'CCTV coverage',
  hasBiometricAccess: 'Biometric / keycard access',
  hasIntercom: 'Intercom',
  femaleOnlyFloors: 'Female-only / single occupant floors',
  visitorLoggingPolicy: 'Visitor logging policy',
}

const PRICE_RANGE_OPTIONS = [
  { value: '', label: 'Any price' },
  { value: 'RANGE_0_50K', label: '₹0 - ₹50k' },
  { value: 'RANGE_50_100K', label: '₹50k - ₹100k' },
  { value: 'RANGE_100_200K', label: '₹100k - ₹200k' },
  { value: 'RANGE_200_500K', label: '₹200k - ₹500k' },
  { value: 'RANGE_500K_PLUS', label: '₹500k+' },
]
const LOCATION_RATING_OPTIONS = ['', 'EXCELLENT', 'GOOD', 'BAD']
const CONDITION_OPTIONS = ['', 'EXCELLENT', 'GOOD', 'BAD']
const COMMUNITY_ENVIRONMENT_OPTIONS = ['', 'SILENT', 'FESTIVE', 'NOISY']

const emptyFilters = {
  priceRange: '',
  minBedrooms: '',
  maxBedrooms: '',
  hasPool: false,
  locationRating: '',
  conditionStatus: '',
  maxDistanceHealthcare: '',
  maxFireResponseTime: '',
  communityEnvironment: '',
  hasSecurityGuard: false,
  hasGatedEntry: false,
  hasCctv: false,
  hasBiometricAccess: false,
  hasIntercom: false,
  femaleOnlyFloors: false,
  visitorLoggingPolicy: false,
  hasWesternBathroom: false,
  hasIndianBathroom: false,
  // '' = any, 'true' = shareable with roommates only, 'false' = entire property only
  sharedOnly: '',
  landmarkLat: '',
  landmarkLng: '',
  maxCommuteMinutes: '',

  // New amenity-contract filters (see AmenityFilters) — passed straight through to
  // searchProperties as extra query params, same pattern as hasPool/hasWesternBathroom above.
  hasGym: false,
  hasElevator: false,
  hasParking: false,
  hasSecurity: false,
  furnishedStatus: '',
  hasAc: false,
  hasInternet: false,
  hasWashingMachine: false,
  hasRefrigerator: false,
  hasSwimmingPool: false,
  hasGarden: false,
  hasClubhouse: false,
  allowsPets: false,
  hasPowerBackup: false,
  hasFireSafety: false,
  hasAtmNearby: false,
  nearWellKnownPlace: false,
}

// Assumed average transit speed (km/h), matching the backend's PropertyService constant —
// used to convert a straight-line (Haversine) distance into an estimated commute time.
// This is a rough estimate, not a real transit-routing calculation (no external routing API
// is wired into this project).
const ASSUMED_TRANSIT_SPEED_KMH = 25

const estimateCommuteMinutes = (lat1, lng1, lat2, lng2) => {
  const toRad = (deg) => (deg * Math.PI) / 180
  const dLat = toRad(lat2 - lat1)
  const dLng = toRad(lng2 - lng1)
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2
  const distanceKm = 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return (distanceKm / ASSUMED_TRANSIT_SPEED_KMH) * 60
}

const formatPrice = (value) =>
  Number(value).toLocaleString('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })

const isValidBedroomsValue = (value) => value === '' || Number(value) >= 1

const bedroomsError = (filters) => {
  if (!isValidBedroomsValue(filters.minBedrooms) || !isValidBedroomsValue(filters.maxBedrooms)) {
    return 'Bedrooms must be at least 1 — 0 is not a valid value.'
  }
  return null
}

const toSearchParams = (filters) => {
  const params = {}
  if (filters.priceRange) params.priceRange = filters.priceRange
  if (isValidBedroomsValue(filters.minBedrooms) && filters.minBedrooms !== '') params.minBedrooms = Number(filters.minBedrooms)
  if (isValidBedroomsValue(filters.maxBedrooms) && filters.maxBedrooms !== '') params.maxBedrooms = Number(filters.maxBedrooms)
  if (filters.hasPool) params.hasPool = true
  if (filters.locationRating) params.locationRating = filters.locationRating
  if (filters.conditionStatus) params.conditionStatus = filters.conditionStatus
  if (filters.maxDistanceHealthcare !== '') params.maxDistanceHealthcare = Number(filters.maxDistanceHealthcare)
  if (filters.maxFireResponseTime !== '') params.maxFireResponseTime = Number(filters.maxFireResponseTime)
  if (filters.communityEnvironment) params.communityEnvironment = filters.communityEnvironment
  if (filters.hasSecurityGuard) params.hasSecurityGuard = true
  if (filters.hasGatedEntry) params.hasGatedEntry = true
  if (filters.hasCctv) params.hasCctv = true
  if (filters.hasBiometricAccess) params.hasBiometricAccess = true
  if (filters.hasIntercom) params.hasIntercom = true
  if (filters.femaleOnlyFloors) params.femaleOnlyFloors = true
  if (filters.visitorLoggingPolicy) params.visitorLoggingPolicy = true
  if (filters.hasWesternBathroom) params.hasWesternBathroom = true
  if (filters.hasIndianBathroom) params.hasIndianBathroom = true
  if (filters.sharedOnly !== '') params.isSharedProperty = filters.sharedOnly === 'true'
  if (filters.landmarkLat !== '' && filters.landmarkLng !== '' && filters.maxCommuteMinutes !== '') {
    params.landmarkLat = Number(filters.landmarkLat)
    params.landmarkLng = Number(filters.landmarkLng)
    params.maxCommuteMinutes = Number(filters.maxCommuteMinutes)
  }
  if (filters.hasGym) params.hasGym = true
  if (filters.hasElevator) params.hasElevator = true
  if (filters.hasParking) params.hasParking = true
  if (filters.hasSecurity) params.hasSecurity = true
  if (filters.furnishedStatus) params.furnishedStatus = filters.furnishedStatus
  if (filters.hasAc) params.hasAc = true
  if (filters.hasInternet) params.hasInternet = true
  if (filters.hasWashingMachine) params.hasWashingMachine = true
  if (filters.hasRefrigerator) params.hasRefrigerator = true
  if (filters.hasSwimmingPool) params.hasSwimmingPool = true
  if (filters.hasGarden) params.hasGarden = true
  if (filters.hasClubhouse) params.hasClubhouse = true
  if (filters.allowsPets) params.allowsPets = true
  if (filters.hasPowerBackup) params.hasPowerBackup = true
  if (filters.hasFireSafety) params.hasFireSafety = true
  if (filters.hasAtmNearby) params.hasAtmNearby = true
  if (filters.nearWellKnownPlace) params.nearWellKnownPlace = true
  return params
}

const activeChips = (filters) =>
  Object.entries(filters).filter(([, value]) => value !== '' && value !== false)

export default function PropertySearchPage() {
  const [filters, setFilters] = useState(emptyFilters)
  const [page, setPage] = useState(0)
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [sortBy, setSortBy] = useState('price')
  const [matchScores, setMatchScores] = useState(null)
  const [profileAddress, setProfileAddress] = useState(null)
  const [savedIds, setSavedIds] = useState(new Set())
  const [savingId, setSavingId] = useState(null)


  const [reviewsFor, setReviewsFor] = useState(null)
  const [reviews, setReviews] = useState(null)
  const [reviewsError, setReviewsError] = useState(null)
  const [reviewForm, setReviewForm] = useState({ rating: 5, comment: '' })
  const [reviewSaving, setReviewSaving] = useState(false)

  const openReviews = (property) => {
    setReviewsFor(property)
    setReviews(null)
    setReviewsError(null)
    setReviewForm({ rating: 5, comment: '' })
    listSafetyReviews(property.id)
      .then(setReviews)
      .catch((err) => setReviewsError(apiErrorMessage(err, 'Failed to load safety reviews')))
  }

  const closeReviews = () => {
    setReviewsFor(null)
    setReviews(null)
  }

  const handleReviewSubmit = async (e) => {
    e.preventDefault()
    setReviewsError(null)
    setReviewSaving(true)
    try {
      await addSafetyReview(reviewsFor.id, reviewForm)
      const updated = await listSafetyReviews(reviewsFor.id)
      setReviews(updated)
    } catch (err) {
      setReviewsError(apiErrorMessage(err, 'Failed to save safety review'))
    } finally {
      setReviewSaving(false)
    }
  }

  // Fallback center for the landmark map when geolocation is denied/unavailable — geocoded
  // from the user's own profile address instead of defaulting to a generic world view.
  useEffect(() => {
    getMyProfile()
      .then((profile) => setProfileAddress(profile.address || null))
      .catch(() => {})
  }, [])

  // Fetch the current user's tenant profile (if any) so matchScore sorting
  // becomes available; silently ignored if no profile exists yet.
  useEffect(() => {
    getMyTenantProfile()
      .then((profile) => getMatches(profile.id))
      .then((matches) => {
        const map = new Map(matches.map((m) => [m.propertyId, m.matchScore]))
        setMatchScores(map)
      })
      .catch(() => setMatchScores(null))
  }, [])

  useEffect(() => {
    listSavedProperties(0, 200)
      .then((data) => setSavedIds(new Set(data.content.map((s) => s.propertyId))))
      .catch(() => {})
  }, [])

  const toggleSaved = async (propertyId) => {
    setSavingId(propertyId)
    try {
      if (savedIds.has(propertyId)) {
        await unsaveProperty(propertyId)
        setSavedIds((s) => new Set([...s].filter((id) => id !== propertyId)))
      } else {
        await saveProperty(propertyId)
        setSavedIds((s) => new Set([...s, propertyId]))
      }
    } catch {
      // best-effort — the button just stays in its previous state on failure
    } finally {
      setSavingId(null)
    }
  }

  useEffect(() => setPage(0), [filters])

  useEffect(() => {
    setLoading(true)
    const timeout = setTimeout(() => {
      searchProperties(toSearchParams(filters), page, PAGE_SIZE)
        .then(setData)
        .catch((err) => setError(apiErrorMessage(err, 'Failed to search properties')))
        .finally(() => setLoading(false))
    }, 400)
    return () => clearTimeout(timeout)
  }, [filters, page])

  const handleChange = (field) => (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value
    setFilters((f) => ({ ...f, [field]: value }))
  }

  const clearFilter = (field) => {
    setFilters((f) => ({ ...f, [field]: emptyFilters[field] }))
  }

  const sortedContent = useMemo(() => {
    if (!data) return []
    const content = [...data.content]
    if (sortBy === 'matchScore' && matchScores) {
      return content.sort((a, b) => (matchScores.get(b.id) ?? -1) - (matchScores.get(a.id) ?? -1))
    }
    if (sortBy === 'distance') {
      return content.sort((a, b) => a.distanceToHealthcare - b.distanceToHealthcare)
    }
    return content.sort((a, b) => a.price - b.price)
  }, [data, sortBy, matchScores])

  return (
    <div className="card">
      <div className="page-header">
        <h1>Property Search</h1>
      </div>

      <div className="filters-panel">
        <label>
          Price range
          <SearchableSelect
            value={filters.priceRange}
            onChange={(value) => setFilters((f) => ({ ...f, priceRange: value }))}
            options={PRICE_RANGE_OPTIONS}
            placeholder="Any price"
          />
        </label>
        <label>
          Min bedrooms
          <input type="number" min="1" value={filters.minBedrooms} onChange={handleChange('minBedrooms')} placeholder="Select min no. of bedrooms" />
        </label>
        <label>
          Max bedrooms
          <input type="number" min="1" value={filters.maxBedrooms} onChange={handleChange('maxBedrooms')} placeholder="Select max no. of bedrooms" />
        </label>
        <label>
          Location rating
          <select value={filters.locationRating} onChange={handleChange('locationRating')}>
            {LOCATION_RATING_OPTIONS.map((o) => (
              <option key={o} value={o}>{o || 'All'}</option>
            ))}
          </select>
        </label>
        <label>
          Condition
          <select value={filters.conditionStatus} onChange={handleChange('conditionStatus')}>
            {CONDITION_OPTIONS.map((o) => (
              <option key={o} value={o}>{o || 'All'}</option>
            ))}
          </select>
        </label>
        <label>
          Max distance to healthcare (km)
          <input type="number" min="0" step="0.1" value={filters.maxDistanceHealthcare} onChange={handleChange('maxDistanceHealthcare')} placeholder="Select distance" />
        </label>
        <label>
          Max fire response time (min)
          <input type="number" min="0" step="0.1" value={filters.maxFireResponseTime} onChange={handleChange('maxFireResponseTime')} placeholder="Select time duration" />
        </label>
        <label>
          Community environment
          <select value={filters.communityEnvironment} onChange={handleChange('communityEnvironment')}>
            {COMMUNITY_ENVIRONMENT_OPTIONS.map((o) => (
              <option key={o} value={o}>{o || 'All'}</option>
            ))}
          </select>
        </label>
        <label>
          Max commute time (minutes)
          <input type="number" min="1" value={filters.maxCommuteMinutes} onChange={handleChange('maxCommuteMinutes')} placeholder="e.g. 30" />
        </label>
        <label>
          Can I share with flatmates?
          <select value={filters.sharedOnly} onChange={handleChange('sharedOnly')}>
            <option value="">Any</option>
            <option value="true">Shared rooms available</option>
            <option value="false">Entire property only</option>
          </select>
        </label>
        <div className="filters-panel-full">
          <label>Landmark <span className="muted">(commute search estimate — search an address or drop a pin)</span></label>
          <AddressMapPicker
            latitude={filters.landmarkLat}
            longitude={filters.landmarkLng}
            fallbackAddress={profileAddress}
            fallbackCityCenter={FALLBACK_CITY_CENTER}
            compact
            requireClickToScroll
            smoothZoom
            onChange={({ latitude, longitude }) =>
              setFilters((f) => ({ ...f, landmarkLat: String(latitude), landmarkLng: String(longitude) }))}
          />
        </div>
        <label className="checkbox-label">
          <input type="checkbox" checked={filters.hasPool} onChange={handleChange('hasPool')} />
          Has pool
        </label>
        <label className="checkbox-label">
          <input type="checkbox" checked={filters.hasSecurityGuard} onChange={handleChange('hasSecurityGuard')} />
          24/7 Security guard
        </label>
        <label className="checkbox-label">
          <input type="checkbox" checked={filters.hasGatedEntry} onChange={handleChange('hasGatedEntry')} />
          Gated entry
        </label>
        <label className="checkbox-label">
          <input type="checkbox" checked={filters.hasCctv} onChange={handleChange('hasCctv')} />
          CCTV coverage
        </label>
        <label className="checkbox-label">
          <input type="checkbox" checked={filters.hasBiometricAccess} onChange={handleChange('hasBiometricAccess')} />
          Biometric / keycard access
        </label>
        <label className="checkbox-label">
          <input type="checkbox" checked={filters.hasIntercom} onChange={handleChange('hasIntercom')} />
          Intercom
        </label>
        <label className="checkbox-label">
          <input type="checkbox" checked={filters.femaleOnlyFloors} onChange={handleChange('femaleOnlyFloors')} />
          Female-only / single occupant floors
        </label>
        <label className="checkbox-label">
          <input type="checkbox" checked={filters.visitorLoggingPolicy} onChange={handleChange('visitorLoggingPolicy')} />
          Visitor logging policy
        </label>
        <label className="checkbox-label">
          <input type="checkbox" checked={filters.hasWesternBathroom} onChange={handleChange('hasWesternBathroom')} />
          Western bathroom
        </label>
        <label className="checkbox-label">
          <input type="checkbox" checked={filters.hasIndianBathroom} onChange={handleChange('hasIndianBathroom')} />
          Indian bathroom
        </label>
        <div className="filters-panel-full">
          <AmenityFilters
            values={filters}
            onChange={(field, value) => setFilters((f) => ({ ...f, [field]: value }))}
          />
        </div>
      </div>

      {bedroomsError(filters) && <p className="error">{bedroomsError(filters)}</p>}

      {activeChips(filters).length > 0 && (
        <div className="chips">
          {activeChips(filters).map(([field, value]) => (
            <span key={field} className="chip">
              {field}: {String(value)}
              <button type="button" className="chip-remove" onClick={() => clearFilter(field)}>×</button>
            </span>
          ))}
        </div>
      )}

      <div className="page-header sort-bar">
        <label>
          Sort by
          <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
            <option value="price">Price</option>
            <option value="distance">Distance to healthcare</option>
            <option value="matchScore" disabled={!matchScores}>
              Match score {matchScores ? '' : '(set up a tenant profile first)'}
            </option>
          </select>
        </label>
      </div>

      {error && <p className="error">{error}</p>}

      {reviewsFor && (
        <Modal title={`Safety — ${reviewsFor.title}`} onClose={closeReviews} maxWidth="700px">
          <div className="safety-modal-layout">
            <div className="safety-modal-content">
              <p className="score-inline safety-score-gap">
                <span className={securityScoreBadgeClass(reviewsFor.securityScore)}>
                  Security score: {reviewsFor.securityScore}/100
                </span>
              </p>
              <div className="chips">
                {Object.entries(SECURITY_BADGE_LABELS).map(([key, label]) => (
                  <span key={key} className={`badge ${reviewsFor[key] ? 'ok' : 'warn'}`}>
                    {reviewsFor[key] ? '✓' : '—'} {label}
                  </span>
                ))}
              </div>

              <hr className="section-divider property-search-divider" />
              <h3>Tenant safety reviews</h3>
              {reviewsError && <p className="error">{reviewsError}</p>}
              {reviews === null && !reviewsError && <p className="muted">Loading…</p>}
              {reviews && reviews.length === 0 && <p className="muted">No safety reviews yet — be the first to add one.</p>}
              {reviews && reviews.length > 0 && (
                <ul className="safety-review-list">
                  {reviews.map((r) => (
                    <li key={r.id}>
                      <strong>{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</strong> — {r.reviewerFirstName} {r.reviewerLastName}
                      {r.comment && <p className="muted">{r.comment}</p>}
                    </li>
                  ))}
                </ul>
              )}

              <form onSubmit={handleReviewSubmit}>
                <label>
                  Your rating
                  <select
                    value={reviewForm.rating}
                    onChange={(e) => setReviewForm((f) => ({ ...f, rating: Number(e.target.value) }))}
                  >
                    {[5, 4, 3, 2, 1].map((n) => (
                      <option key={n} value={n}>{n} star{n === 1 ? '' : 's'}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Comment (optional)
                  <textarea
                    rows={2}
                    value={reviewForm.comment}
                    onChange={(e) => setReviewForm((f) => ({ ...f, comment: e.target.value }))}
                    placeholder="Share your experience with safety at this property"
                  />
                </label>
                <div className="form-actions">
                  <button type="submit" disabled={reviewSaving}>Submit review</button>
                </div>
              </form>
            </div>
            <div className="safety-modal-image">
              <PropertySlideshow photos={reviewsFor.photos ?? []} />
            </div>
          </div>
        </Modal>
      )}

      {loading && (
        <div className="grid-cards property-search-grid">
          <SkeletonCardList count={PAGE_SIZE} />
        </div>
      )}

      {!loading && data && (
        <>
          <div className="grid-cards property-search-grid">
            {sortedContent.map((p) => (
              <div key={p.id} className="card property-card">
                <div className="page-header">
                  <h3>{p.title}</h3>
                  <div className="row-actions">
                    <button
                      type="button"
                      className={`icon-btn${savedIds.has(p.id) ? ' danger' : ''}`}
                      title={savedIds.has(p.id) ? 'Remove from saved' : 'Save property'}
                      aria-label={savedIds.has(p.id) ? 'Remove from saved' : 'Save property'}
                      disabled={savingId === p.id}
                      onClick={() => toggleSaved(p.id)}
                    >
                      <HeartIcon fill={savedIds.has(p.id) ? 'currentColor' : 'none'} />
                    </button>
                    <span className={conditionBadgeClass(p.conditionStatus)}>{p.conditionStatus}</span>
                  </div>
                </div>
                <p className="score-inline">
                  <span className={`badge ${p.isSharedProperty ? 'ok' : 'warn'}`}>
                    {p.isSharedProperty ? `Shared · up to ${p.maxRoommates ?? '—'} roommates` : 'Entire property'}
                  </span>
                </p>
                {p.averageSafetyRating != null && (
                  <p className="score-inline muted">
                    ★ {p.averageSafetyRating.toFixed(1)} ({p.safetyReviewCount} review{p.safetyReviewCount === 1 ? '' : 's'})
                    {p.favoriteCount != null && <span> · {p.favoriteCount} saved</span>}
                  </p>
                )}
                {p.averageSafetyRating == null && p.favoriteCount != null && (
                  <p className="score-inline muted">{p.favoriteCount} saved</p>
                )}
                {(p.hasGym || p.hasElevator || p.hasParking || p.hasCarParking || p.hasInternet || p.hasSecurity || p.hasSecurityGuard) && (
                  <div className="chips property-search-amenity-row">
                    {p.hasGym && <span className="chip" title="Gym">🏋️ Gym</span>}
                    {p.hasElevator && <span className="chip" title="Elevator">🛗 Elevator</span>}
                    {(p.hasParking || p.hasCarParking) && <span className="chip" title="Parking">🅿️ Parking</span>}
                    {p.hasInternet && <span className="chip" title="WiFi">📶 WiFi</span>}
                    {(p.hasSecurity || p.hasSecurityGuard) && <span className="chip" title="Security">🛡️ Security</span>}
                  </div>
                )}
                {filters.landmarkLat !== '' && filters.landmarkLng !== '' && p.latitude != null && p.longitude != null && (
                  <p className="muted">
                    ~{Math.round(estimateCommuteMinutes(Number(filters.landmarkLat), Number(filters.landmarkLng), p.latitude, p.longitude))} min commute to landmark (estimate)
                  </p>
                )}
                <div className="property-search-card-layout">
                  <div className="property-search-card-content">
                    {matchScores?.has(p.id) && (
                      <p className="score-inline">Match score: <strong>{matchScores.get(p.id)}</strong></p>
                    )}
                    <p className="property-card-price">
                      <strong>{formatPrice(p.price)}</strong> rent/mo
                      {p.totalMonthlyCost > p.price && (
                        <>
                          <br />
                          <span className="muted">Est. total {formatPrice(p.totalMonthlyCost)}/mo (fees incl.)</span>
                        </>
                      )}
                      {p.securityDeposit != null && (
                        <>
                          <br />
                          <span className="muted">Deposit {formatPrice(p.securityDeposit)}</span>
                        </>
                      )}
                      <br />
                      {p.bedrooms} Bedroom
                      <br />
                      {p.bathrooms} Bathroom{bathroomTypeLabel(p) && ` (${bathroomTypeLabel(p)})`}
                    </p>
                  </div>
                  <div className="property-search-card-image">
                    <PropertySlideshow photos={p.photos ?? []} compact />
                  </div>
                </div>
                <div className="row-actions">
                  <Link to={`/properties/${p.id}`} className="property-card-link">View full details →</Link>
                  <button type="button" className="secondary property-card-link-btn" onClick={() => openReviews(p)}>
                    Safety details &amp; reviews
                  </button>
                </div>
              </div>
            ))}
            {sortedContent.length === 0 && <p className="muted center">No properties match these filters.</p>}
          </div>
          <div className="pagination">
            <button disabled={data.page === 0} onClick={() => setPage(page - 1)}>Previous</button>
            <span className="muted">
              Page {data.page + 1} of {Math.max(data.totalPages, 1)} ({data.totalElements} properties)
            </span>
            <button disabled={data.last} onClick={() => setPage(page + 1)}>Next</button>
          </div>
        </>
      )}
    </div>
  )
}
