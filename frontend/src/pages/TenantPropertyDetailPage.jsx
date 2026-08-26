import { Fragment, useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { getProperty, listPropertyPhotos } from '../api/properties.js'
import { listSavedProperties, saveProperty, unsaveProperty } from '../api/savedProperties.js'
import { createInquiry } from '../api/inquiries.js'
import { getMyTenantProfile } from '../api/tenants.js'
import { apiErrorMessage } from '../api/errors.js'
import { conditionBadgeClass, bathroomTypeLabel } from './PropertiesPage.jsx'
import PropertySlideshow from '../components/PropertySlideshow.jsx'
import Modal from '../components/Modal.jsx'
import Toast from '../components/Toast.jsx'
import { HeartIcon } from '../components/icons.jsx'
import AmenitiesGrid from '../components/AmenitiesGrid.jsx'

// Curated subset of the amenity contract's distance-to fields, rendered as a single "at a
// glance" summary block — AmenitiesGrid's Location Highlights category also lists these (mixed
// in with ATM/bank/transport booleans), this block exists purely for a quick, prettier scan of
// just the distances.
const DISTANCE_ITEMS = [
  { key: 'nearestParkDistance', label: 'Nearest park', nameKey: 'nearestParkName' },
  { key: 'distanceToRailway', label: 'Railway station' },
  { key: 'distanceToBusStop', label: 'Bus stop' },
  { key: 'distanceToAirport', label: 'Airport' },
  { key: 'distanceToMetro', label: 'Metro' },
  { key: 'distanceToHighway', label: 'Highway', nameKey: 'nearestHighwayName' },
  { key: 'atmDistance', label: 'ATM' },
  { key: 'bankDistance', label: 'Bank', nameKey: 'nearestBankName' },
  { key: 'hospitalDistance', label: 'Hospital' },
  { key: 'policeStationDistance', label: 'Police station' },
  { key: 'wellKnownPlaceDistance', label: 'Well-known place', nameKey: 'wellKnownPlaceName' },
]

const RECENTLY_VIEWED_KEY = 'recentlyViewedProperties'
const RECENTLY_VIEWED_MAX = 5

const recordRecentlyViewed = (property) => {
  try {
    const existing = JSON.parse(localStorage.getItem(RECENTLY_VIEWED_KEY) ?? '[]')
    const withoutCurrent = existing.filter((v) => v.id !== property.id)
    const updated = [{ id: property.id, title: property.title, viewedAt: new Date().toISOString() }, ...withoutCurrent]
      .slice(0, RECENTLY_VIEWED_MAX)
    localStorage.setItem(RECENTLY_VIEWED_KEY, JSON.stringify(updated))
  } catch {
    // localStorage unavailable/corrupt — not critical, ignore
  }
}

const formatPrice = (value) =>
  value === null || value === undefined
    ? '—'
    : Number(value).toLocaleString('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })

const formatAmount = (value) =>
  value === null || value === undefined ? '—' : Number(value).toLocaleString('en-IN', { maximumFractionDigits: 0 })

export default function TenantPropertyDetailPage() {
  const { id } = useParams()
  const [property, setProperty] = useState(null)
  const [photos, setPhotos] = useState([])
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState(null)

  const [saved, setSaved] = useState(false)
  const [savingToggle, setSavingToggle] = useState(false)

  const [budget, setBudget] = useState(null)

  const [inquiryOpen, setInquiryOpen] = useState(false)
  const [inquiryMessage, setInquiryMessage] = useState('')
  const [sendingInquiry, setSendingInquiry] = useState(false)
  const [inquiryError, setInquiryError] = useState(null)

  useEffect(() => {
    setLoading(true)
    Promise.all([getProperty(id), listPropertyPhotos(id)])
      .then(([p, ph]) => {
        setProperty(p)
        setPhotos(ph)
        recordRecentlyViewed(p)
      })
      .catch((err) => setError(apiErrorMessage(err, 'Failed to load property')))
      .finally(() => setLoading(false))
  }, [id])

  useEffect(() => {
    listSavedProperties(0, 200)
      .then((data) => setSaved(data.content.some((s) => String(s.propertyId) === String(id))))
      .catch(() => {})
  }, [id])

  useEffect(() => {
    getMyTenantProfile()
      .then((profile) => setBudget(profile.budget ?? null))
      .catch(() => setBudget(null)) // no profile yet, or any other error — hide the afford hint
  }, [])

  const handleToggleSaved = async () => {
    setSavingToggle(true)
    try {
      if (saved) {
        await unsaveProperty(id)
        setSaved(false)
      } else {
        await saveProperty(id)
        setSaved(true)
      }
    } catch (err) {
      setToast({ type: 'error', message: apiErrorMessage(err, 'Failed to update saved properties') })
    } finally {
      setSavingToggle(false)
    }
  }

  const openInquiry = () => {
    setInquiryMessage('')
    setInquiryError(null)
    setInquiryOpen(true)
  }

  const handleSendInquiry = async (e) => {
    e.preventDefault()
    setInquiryError(null)
    setSendingInquiry(true)
    try {
      await createInquiry(id, inquiryMessage)
      setInquiryOpen(false)
      setToast({ type: 'success', message: 'Inquiry sent to the property owner.' })
    } catch (err) {
      setInquiryError(apiErrorMessage(err, 'Failed to send inquiry'))
    } finally {
      setSendingInquiry(false)
    }
  }

  if (loading) return <p className="muted center">Loading…</p>

  if (error) {
    return (
      <div className="card">
        <p className="error">{error}</p>
        <Link to="/properties/search">← Back to search</Link>
      </div>
    )
  }

  if (!property) return null

  const relevantRent = property.isSharedProperty && property.rentPerRoom != null ? property.rentPerRoom : property.price
  const affordHint = budget != null
    ? relevantRent <= budget
      ? { cls: 'ok', text: "I can afford this" }
      : { cls: 'warn', text: "I'd need roommates to split this" }
    : null

  return (
    <div className="card">
      <div className="page-header">
        <h1>{property.title}</h1>
        <button
          type="button"
          className={`icon-btn${saved ? ' danger' : ''}`}
          title={saved ? 'Remove from saved' : 'Save property'}
          aria-label={saved ? 'Remove from saved' : 'Save property'}
          onClick={handleToggleSaved}
          disabled={savingToggle}
        >
          <HeartIcon fill={saved ? 'currentColor' : 'none'} />
        </button>
      </div>

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      <PropertySlideshow photos={photos} />

      <div className="chips">
        <span className={conditionBadgeClass(property.conditionStatus)}>{property.conditionStatus}</span>
        <span className={`badge ${property.status === 'AVAILABLE' ? 'ok' : 'warn'}`}>{property.status}</span>
      </div>

      <h3>Roommates</h3>
      <p className={`badge ${property.isSharedProperty ? 'ok' : 'warn'}`}>
        {property.isSharedProperty ? `Shared — up to ${property.maxRoommates ?? '—'} roommates` : 'Entire property'}
      </p>
      <p className="score-inline">
        {property.isSharedProperty
          ? <>₹{formatAmount(property.rentPerRoom)}/room/mo (₹{formatAmount(property.price)} total)</>
          : <>{formatPrice(property.price)}/mo</>}
      </p>
      {affordHint && <p className={`badge ${affordHint.cls}`}>{affordHint.text}</p>}

      <h3>Details</h3>
      <div className="details">
        <dt>Address</dt><dd>{property.address}, {property.city}, {property.state} {property.zipCode}</dd>
        <dt>Bedrooms / Bathrooms</dt>
        <dd>{property.bedrooms} bed · {property.bathrooms} bath{bathroomTypeLabel(property) && ` (${bathroomTypeLabel(property)})`}</dd>
        <dt>Area</dt><dd>{property.areaSqft} sqft · {property.floors} floor(s)</dd>
        <dt>Security deposit</dt><dd>{formatPrice(property.securityDeposit)}</dd>
        <dt>Furnished status</dt><dd>{property.furnishedStatus ?? 'Not specified'}</dd>
        <dt>Description</dt><dd>{property.description || '—'}</dd>
        <dt>Property owner</dt><dd>{property.ownerName ?? '—'}</dd>
      </div>

      <h3>Amenities</h3>
      <AmenitiesGrid values={property} mode="view" />

      <h3>Distance to Key Places</h3>
      {DISTANCE_ITEMS.some((item) => property[item.key]) ? (
        <div className="details">
          {DISTANCE_ITEMS.filter((item) => property[item.key]).map((item) => (
            <Fragment key={item.key}>
              <dt>{item.label}{item.nameKey && property[item.nameKey] ? ` (${property[item.nameKey]})` : ''}</dt>
              <dd>{property[item.key]}</dd>
            </Fragment>
          ))}
        </div>
      ) : (
        <p className="muted">No distance information provided.</p>
      )}

      <div className="row-actions">
        <button type="button" onClick={openInquiry}>Send Inquiry</button>
        <Link to="/properties/search">← Back to search</Link>
      </div>

      {inquiryOpen && (
        <Modal title={`Inquire about ${property.title}`} onClose={() => setInquiryOpen(false)} maxWidth="500px">
          <form onSubmit={handleSendInquiry}>
            <label>
              Message
              <textarea
                rows={4}
                value={inquiryMessage}
                onChange={(e) => setInquiryMessage(e.target.value)}
                placeholder="Tell the owner why you're interested and when you'd like to view the property…"
                required
              />
            </label>
            {inquiryError && <p className="error">{inquiryError}</p>}
            <div className="form-actions">
              <button type="submit" disabled={sendingInquiry}>Send inquiry</button>
              <button type="button" className="secondary" onClick={() => setInquiryOpen(false)} disabled={sendingInquiry}>Cancel</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}
