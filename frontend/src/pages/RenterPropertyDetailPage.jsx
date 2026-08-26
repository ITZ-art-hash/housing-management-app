import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams, Link } from 'react-router-dom'
import { getProperty, listPropertyPhotos, setPropertyActive, updateProperty, deleteProperty } from '../api/properties.js'
import { listReceivedInquiries, respondToInquiry } from '../api/inquiries.js'
import { apiErrorMessage } from '../api/errors.js'
import { formatDate } from '../utils/format.js'
import { conditionBadgeClass, bathroomTypeLabel } from './PropertiesPage.jsx'
import PropertySlideshow from '../components/PropertySlideshow.jsx'
import ConfirmDialog from '../components/ConfirmDialog.jsx'
import Toast from '../components/Toast.jsx'
import PowerOutageManager from '../components/PowerOutageManager.jsx'
import GoLiveWizard from '../components/GoLiveWizard.jsx'

const formatPrice = (value) =>
  value === null || value === undefined
    ? '—'
    : Number(value).toLocaleString('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })

const INQUIRY_STATUS_LABEL = { NEW: 'New', READ: 'Read', RESPONDED: 'Responded', ARCHIVED: 'Archived' }

const computeAvgResponseHours = (inquiries) => {
  const responded = inquiries.filter((i) => i.status === 'RESPONDED' && i.respondedAt && i.createdDate)
  if (responded.length === 0) return null
  const totalHours = responded.reduce((sum, i) => sum + (new Date(i.respondedAt) - new Date(i.createdDate)) / 3.6e6, 0)
  return totalHours / responded.length
}

export default function RenterPropertyDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [property, setProperty] = useState(null)
  const [photos, setPhotos] = useState([])
  const [inquiries, setInquiries] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [toast, setToast] = useState(null)
  const [busy, setBusy] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [goLiveOpen, setGoLiveOpen] = useState(false)
  const [responseDrafts, setResponseDrafts] = useState({})
  const [respondingId, setRespondingId] = useState(null)

  const load = useCallback(() => {
    setLoading(true)
    setError(null)
    Promise.all([
      getProperty(id),
      listPropertyPhotos(id),
      listReceivedInquiries(0, 100, { propertyId: id }),
    ])
      .then(([p, ph, inq]) => {
        setProperty(p)
        setPhotos(ph)
        setInquiries(inq.content)
      })
      .catch((err) => setError(apiErrorMessage(err, 'Failed to load property')))
      .finally(() => setLoading(false))
  }, [id])

  useEffect(load, [load])

  const avgResponseHours = useMemo(() => (inquiries ? computeAvgResponseHours(inquiries) : null), [inquiries])

  const handleToggleActive = async () => {
    setBusy(true)
    try {
      const updated = await setPropertyActive(property.id, !property.active)
      setProperty(updated)
      setToast({ type: 'success', message: `Property marked ${updated.active ? 'active' : 'inactive'}.` })
    } catch (err) {
      setToast({ type: 'error', message: apiErrorMessage(err, 'Failed to update property status') })
    } finally {
      setBusy(false)
    }
  }

  const handleMarkRented = async () => {
    setBusy(true)
    try {
      const updated = await updateProperty(property.id, { ...property, status: 'RENTED' })
      setProperty(updated)
      setToast({ type: 'success', message: 'Property marked as rented.' })
    } catch (err) {
      setToast({ type: 'error', message: apiErrorMessage(err, 'Failed to mark property as rented') })
    } finally {
      setBusy(false)
    }
  }

  const handleDelete = async () => {
    setConfirmDelete(false)
    setBusy(true)
    try {
      await deleteProperty(property.id)
      setToast({ type: 'success', message: 'Property deleted successfully.' })
      navigate('/renter/properties')
    } catch (err) {
      setToast({ type: 'error', message: apiErrorMessage(err, 'Failed to delete property') })
      setBusy(false)
    }
  }

  const handleRespond = async (inquiryId) => {
    const message = (responseDrafts[inquiryId] ?? '').trim()
    if (!message) return
    setRespondingId(inquiryId)
    try {
      const updated = await respondToInquiry(inquiryId, message)
      setInquiries((list) => list.map((i) => (i.id === inquiryId ? updated : i)))
      setResponseDrafts((d) => ({ ...d, [inquiryId]: '' }))
      setToast({ type: 'success', message: 'Response sent.' })
    } catch (err) {
      setToast({ type: 'error', message: apiErrorMessage(err, 'Failed to send response') })
    } finally {
      setRespondingId(null)
    }
  }

  if (loading) return <p className="muted center">Loading…</p>

  if (error) {
    return (
      <div className="card">
        <p className="error">{error}</p>
        <Link to="/renter/properties">Back to my properties</Link>
      </div>
    )
  }

  if (!property) return null

  return (
    <div className="card">
      <div className="page-header">
        <h1>{property.title}</h1>
        <div className="row-actions">
          {!property.active && (
            <button type="button" onClick={() => setGoLiveOpen(true)}>Go Live</button>
          )}
          <Link to={`/renter/properties/${property.id}/edit`}><button className="secondary">Edit</button></Link>
          <button type="button" className="danger" onClick={() => setConfirmDelete(true)} disabled={busy}>Delete</button>
        </div>
      </div>

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      {goLiveOpen && (
        <GoLiveWizard
          property={property}
          onClose={() => setGoLiveOpen(false)}
          onSuccess={() => {
            setToast({ type: 'success', message: 'Property is now live.' })
            load()
          }}
        />
      )}

      {confirmDelete && (
        <ConfirmDialog
          title="Delete property"
          message={`Delete "${property.title}"? This cannot be undone.`}
          confirmLabel="Delete"
          danger
          onConfirm={handleDelete}
          onCancel={() => setConfirmDelete(false)}
        />
      )}

      <PropertySlideshow photos={photos} />

      <div className="chips">
        <span className={conditionBadgeClass(property.conditionStatus)}>{property.conditionStatus}</span>
        <span className={`badge ${property.status === 'AVAILABLE' ? 'ok' : property.status === 'RENTED' ? 'best-fit' : 'warn'}`}>{property.status}</span>
        <span className={`badge ${property.active ? 'ok' : 'warn'}`}>{property.active ? 'Active' : 'Inactive'}</span>
      </div>

      <div className="row-actions">
        <button type="button" className="secondary" onClick={handleToggleActive} disabled={busy}>
          {property.active ? 'Mark inactive' : 'Mark active'}
        </button>
        <button type="button" className="secondary" onClick={handleMarkRented} disabled={busy || property.status === 'RENTED'}>
          Mark as rented
        </button>
      </div>

      <h3>Details</h3>
      <div className="details">
        <dt>Address</dt><dd>{property.address}, {property.city}, {property.state} {property.zipCode}</dd>
        <dt>Phone</dt><dd>{property.phone ?? '—'}</dd>
        <dt>Price</dt><dd>{formatPrice(property.price)}/mo</dd>
        <dt>Security deposit</dt><dd>{formatPrice(property.securityDeposit)}</dd>
        <dt>Bedrooms / Bathrooms</dt>
        <dd>{property.bedrooms} bed · {property.bathrooms} bath{bathroomTypeLabel(property) && ` (${bathroomTypeLabel(property)})`}</dd>
        <dt>Area</dt><dd>{property.areaSqft} sqft · {property.floors} floor(s) · built {property.yearBuilt ?? '—'}</dd>
        <dt>Furnished status</dt><dd>{property.furnishedStatus ?? 'Not specified'}</dd>
        <dt>Maintenance / HOA / Utilities</dt>
        <dd>{formatPrice(property.maintenanceFee)} / {formatPrice(property.hoaFee)} / {formatPrice(property.estimatedUtilities)}</dd>
        <dt>Description</dt><dd>{property.description || '—'}</dd>
      </div>

      <h3>Roommates</h3>
      <p className={`badge ${property.isSharedProperty ? 'ok' : 'warn'}`}>
        {property.isSharedProperty
          ? `Shared — up to ${property.maxRoommates ?? '—'} roommates, ${property.availableRooms ?? '—'} rooms available`
          : 'Entire property'}
      </p>
      {property.isSharedProperty && (
        <p className="muted">
          Rent per room: {formatPrice(property.rentPerRoom)}
          {property.roomTypes?.length > 0 && ` · Room types: ${property.roomTypes.join(', ')}`}
        </p>
      )}

      <h3>Analytics</h3>
      <section className="kpi-grid">
        <div className="kpi-card"><div className="kpi-label">Views</div><div className="kpi-value">{property.viewCount ?? 0}</div></div>
        <div className="kpi-card"><div className="kpi-label">Inquiries</div><div className="kpi-value">{inquiries?.length ?? 0}</div></div>
        <div className="kpi-card">
          <div className="kpi-label">Avg. response time</div>
          <div className="kpi-value">{avgResponseHours == null ? '—' : `${avgResponseHours.toFixed(1)}h`}</div>
        </div>
      </section>

      <h3>Power Outages</h3>
      <PowerOutageManager propertyId={property.id} />

      <h3>Inquiries for this property</h3>
      {inquiries && inquiries.length === 0 && <p className="muted">No inquiries yet for this property.</p>}
      {inquiries && inquiries.length > 0 && (
        <div className="mobile-card-list">
          {inquiries.map((inq) => (
            <div key={inq.id} className="record-card">
              <div className="record-card-header">
                <h3>{inq.tenantName}</h3>
                <span className={`badge ${inq.status === 'RESPONDED' ? 'ok' : inq.status === 'ARCHIVED' ? 'warn' : 'good'}`}>
                  {INQUIRY_STATUS_LABEL[inq.status] ?? inq.status}
                </span>
              </div>
              <p>{inq.message}</p>
              <p className="muted">Sent {formatDate(inq.createdDate)}</p>
              {inq.responseMessage ? (
                <div className="property-detail-inquiry-response">
                  <strong>Your response:</strong>
                  <p>{inq.responseMessage}</p>
                  <p className="muted">Responded {formatDate(inq.respondedAt)}</p>
                </div>
              ) : (
                <div className="property-detail-inquiry-form">
                  <textarea
                    rows={2}
                    value={responseDrafts[inq.id] ?? ''}
                    onChange={(e) => setResponseDrafts((d) => ({ ...d, [inq.id]: e.target.value }))}
                    placeholder="Write a response…"
                  />
                  <div className="form-actions">
                    <button
                      type="button"
                      onClick={() => handleRespond(inq.id)}
                      disabled={respondingId === inq.id || !(responseDrafts[inq.id] ?? '').trim()}
                    >
                      Send response
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
