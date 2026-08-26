import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { listMyProperties, setPropertyActive, deleteProperty } from '../api/properties.js'
import { apiErrorMessage } from '../api/errors.js'
import { formatDate } from '../utils/format.js'
import { useAuth } from '../contexts/AuthContext.jsx'
import ConfirmDialog from '../components/ConfirmDialog.jsx'
import Toast from '../components/Toast.jsx'
import { SkeletonTableRows, SkeletonCardList } from '../components/SkeletonRows.jsx'
import { PencilIcon, TrashIcon, CheckIcon, CloseIcon, EyeIcon } from '../components/icons.jsx'
import GoLiveWizard from '../components/GoLiveWizard.jsx'

const PAGE_SIZE = 10
const STATUS_OPTIONS = ['AVAILABLE', 'RENTED', 'SOLD']

const formatPrice = (value) =>
  Number(value).toLocaleString('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })

// Lifecycle badge, derived from existing fields only (status + the standard soft-active flag) —
// there is no separate PENDING/REJECTED workflow status on Property. "Rented" takes priority
// over "Inactive" since it's the more meaningful terminal state to show a renter at a glance.
const lifecycleInfo = (p) => {
  if (p.status === 'RENTED') return { label: 'Rented', cls: 'badge best-fit' }
  if (p.active === false) return { label: 'Inactive', cls: 'badge warn' }
  if (p.status === 'AVAILABLE') return { label: 'Active', cls: 'badge ok' }
  return { label: p.status, cls: 'badge warn' }
}

const SORT_ACCESSORS = {
  title: (p) => p.title.toLowerCase(),
  city: (p) => p.city.toLowerCase(),
  price: (p) => Number(p.price),
  viewCount: (p) => Number(p.viewCount ?? 0),
  lastModifiedDate: (p) => new Date(p.lastModifiedDate).getTime(),
}

export default function RenterPropertiesPage() {
  const { isAdmin, renterVerificationStatus } = useAuth()
  const [page, setPage] = useState(0)
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [busyId, setBusyId] = useState(null)
  const [deletingId, setDeletingId] = useState(null)
  const [toast, setToast] = useState(null)

  const [titleFilter, setTitleFilter] = useState('')
  const [cityFilter, setCityFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [minPrice, setMinPrice] = useState('')
  const [maxPrice, setMaxPrice] = useState('')

  const [sortField, setSortField] = useState('lastModifiedDate')
  const [sortDir, setSortDir] = useState('desc')

  const [confirmDeleteTarget, setConfirmDeleteTarget] = useState(null)
  const [goLiveTarget, setGoLiveTarget] = useState(null)

  const load = useCallback(() => {
    setLoading(true)
    listMyProperties(page, PAGE_SIZE)
      .then(setData)
      .catch((err) => setError(apiErrorMessage(err, 'Failed to load your properties')))
      .finally(() => setLoading(false))
  }, [page])

  useEffect(load, [load])

  const filteredContent = useMemo(() => {
    if (!data) return []
    const title = titleFilter.trim().toLowerCase()
    const city = cityFilter.trim().toLowerCase()
    return data.content.filter((p) => {
      if (title && !p.title.toLowerCase().includes(title)) return false
      if (city && !p.city.toLowerCase().includes(city)) return false
      if (statusFilter && p.status !== statusFilter) return false
      if (minPrice !== '' && Number(p.price) < Number(minPrice)) return false
      if (maxPrice !== '' && Number(p.price) > Number(maxPrice)) return false
      return true
    })
  }, [data, titleFilter, cityFilter, statusFilter, minPrice, maxPrice])

  const sortedContent = useMemo(() => {
    if (!sortField) return filteredContent
    const accessor = SORT_ACCESSORS[sortField]
    const sorted = [...filteredContent].sort((a, b) => {
      const av = accessor(a)
      const bv = accessor(b)
      if (av < bv) return -1
      if (av > bv) return 1
      return 0
    })
    return sortDir === 'asc' ? sorted : sorted.reverse()
  }, [filteredContent, sortField, sortDir])

  const handleSort = (field) => {
    if (sortField === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortField(field)
      setSortDir('asc')
    }
  }

  const sortIndicator = (field) => {
    if (sortField !== field) return null
    return <span className="sort-indicator">{sortDir === 'asc' ? '▲' : '▼'}</span>
  }

  const handleToggleActive = async (property) => {
    setBusyId(property.id)
    try {
      await setPropertyActive(property.id, !property.active)
      setToast({ type: 'success', message: `Property marked ${property.active ? 'inactive' : 'active'}.` })
      load()
    } catch (err) {
      setToast({ type: 'error', message: apiErrorMessage(err, 'Failed to update property status') })
    } finally {
      setBusyId(null)
    }
  }

  const confirmDelete = async () => {
    const property = confirmDeleteTarget
    setConfirmDeleteTarget(null)
    setBusyId(property.id)
    try {
      await deleteProperty(property.id)
      setToast({ type: 'success', message: 'Property deleted successfully.' })
      setDeletingId(property.id)
      setTimeout(() => {
        load()
        setDeletingId(null)
      }, 450)
    } catch (err) {
      setToast({ type: 'error', message: apiErrorMessage(err, 'Failed to delete property') })
    } finally {
      setBusyId(null)
    }
  }

  const canAddProperty = isAdmin || renterVerificationStatus === 'VERIFIED'

  if (!data && !error) {
    return (
      <div className="card">
        <div className="page-header"><h1>My Properties</h1></div>
        <div className="table-wrapper">
          <table>
            <tbody><SkeletonTableRows columns={8} rows={PAGE_SIZE} /></tbody>
          </table>
        </div>
      </div>
    )
  }

  return (
    <div className="card">
      <div className="page-header">
        <h1>My Properties</h1>
        <div>
          {canAddProperty ? (
            <Link to="/renter/properties/new"><button>Add New Property</button></Link>
          ) : (
            <button disabled title="Your account must be verified before you can post properties">Add New Property</button>
          )}
        </div>
      </div>
      {!canAddProperty && (
        <p className="muted">
          You need a verified renter account before you can list a new property. Check your{' '}
          <Link to="/renter/dashboard">dashboard</Link> for your verification status.
        </p>
      )}

      {error && <p className="error">{error}</p>}
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      {confirmDeleteTarget && (
        <ConfirmDialog
          title="Delete property"
          message={`Delete "${confirmDeleteTarget.title}"? This cannot be undone.`}
          confirmLabel="Delete"
          danger
          onConfirm={confirmDelete}
          onCancel={() => setConfirmDeleteTarget(null)}
        />
      )}

      {goLiveTarget && (
        <GoLiveWizard
          property={goLiveTarget}
          onClose={() => setGoLiveTarget(null)}
          onSuccess={() => {
            setToast({ type: 'success', message: 'Property is now live.' })
            load()
          }}
        />
      )}

      {data && (
        <>
          <div className="filters-panel">
            <label>
              Title
              <input value={titleFilter} onChange={(e) => setTitleFilter(e.target.value)} placeholder="Search by title" />
            </label>
            <label>
              City
              <input value={cityFilter} onChange={(e) => setCityFilter(e.target.value)} placeholder="Search by city" />
            </label>
            <label>
              Status
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                <option value="">All</option>
                {STATUS_OPTIONS.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </label>
            <label>
              Min price (INR)
              <input type="number" min="0" value={minPrice} onChange={(e) => setMinPrice(e.target.value)} placeholder="Select minimum price" />
            </label>
            <label>
              Max price (INR)
              <input type="number" min="0" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} placeholder="Select maximum price" />
            </label>
          </div>

          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Sl No.</th>
                  <th className="sortable" onClick={() => handleSort('title')}>Title{sortIndicator('title')}</th>
                  <th className="sortable" onClick={() => handleSort('city')}>City{sortIndicator('city')}</th>
                  <th className="sortable" onClick={() => handleSort('price')}>Price{sortIndicator('price')}</th>
                  <th className="sortable" onClick={() => handleSort('viewCount')}>Views{sortIndicator('viewCount')}</th>
                  <th>Status</th>
                  <th className="sortable" onClick={() => handleSort('lastModifiedDate')}>Updated{sortIndicator('lastModifiedDate')}</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading && <SkeletonTableRows columns={8} rows={PAGE_SIZE} />}
                {!loading && sortedContent.map((p, index) => {
                  const lifecycle = lifecycleInfo(p)
                  return (
                    <tr key={p.id} className={p.id === deletingId ? 'row-deleting' : ''}>
                      <td>{page * PAGE_SIZE + index + 1}</td>
                      <td>{p.title}</td>
                      <td>{p.city}</td>
                      <td>{formatPrice(p.price)}</td>
                      <td>{p.viewCount ?? 0}</td>
                      <td><span className={lifecycle.cls}>{lifecycle.label}</span></td>
                      <td>{formatDate(p.lastModifiedDate)}</td>
                      <td>
                        <div className="row-actions">
                          {!p.active && (
                            <button
                              type="button"
                              className="secondary renter-properties-golive-btn"
                              title="Go live"
                              onClick={() => setGoLiveTarget(p)}
                              disabled={busyId === p.id}
                            >
                              Go Live
                            </button>
                          )}
                          <Link to={`/renter/properties/${p.id}`} className="icon-btn" title="View details" aria-label={`View ${p.title}`}>
                            <EyeIcon />
                          </Link>
                          <Link to={`/renter/properties/${p.id}/edit`} className="icon-btn" title="Edit" aria-label={`Edit ${p.title}`}>
                            <PencilIcon />
                          </Link>
                          <button
                            type="button"
                            className="icon-btn"
                            title={p.active ? 'Mark inactive' : 'Mark active'}
                            aria-label={p.active ? `Mark ${p.title} inactive` : `Mark ${p.title} active`}
                            onClick={() => handleToggleActive(p)}
                            disabled={busyId === p.id}
                          >
                            {p.active ? <CloseIcon /> : <CheckIcon />}
                          </button>
                          <button
                            type="button"
                            className="icon-btn danger"
                            title="Delete"
                            aria-label={`Delete ${p.title}`}
                            onClick={() => setConfirmDeleteTarget(p)}
                            disabled={busyId === p.id}
                          >
                            <TrashIcon />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
                {!loading && data.content.length > 0 && filteredContent.length === 0 && (
                  <tr><td colSpan={8} className="muted center">No properties match these filters.</td></tr>
                )}
                {!loading && data.content.length === 0 && (
                  <tr><td colSpan={8} className="muted center">You haven't listed any properties yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="mobile-card-list">
            {loading && <SkeletonCardList count={PAGE_SIZE} />}
            {!loading && sortedContent.map((p, index) => {
              const lifecycle = lifecycleInfo(p)
              return (
                <div key={p.id} className={`record-card${p.id === deletingId ? ' row-deleting' : ''}`}>
                  <div className="record-card-header">
                    <h3>{p.title}</h3>
                    <span className={lifecycle.cls}>{lifecycle.label}</span>
                  </div>
                  <dl className="record-card-body">
                    <div className="record-card-row"><dt>Sl No.</dt><dd>{page * PAGE_SIZE + index + 1}</dd></div>
                    <div className="record-card-row"><dt>City</dt><dd>{p.city}</dd></div>
                    <div className="record-card-row"><dt>Price</dt><dd>{formatPrice(p.price)}</dd></div>
                    <div className="record-card-row"><dt>Views</dt><dd>{p.viewCount ?? 0}</dd></div>
                    <div className="record-card-row"><dt>Updated</dt><dd>{formatDate(p.lastModifiedDate)}</dd></div>
                  </dl>
                  <div className="record-card-actions">
                    {!p.active && (
                      <button
                        type="button"
                        className="secondary renter-properties-golive-btn"
                        title="Go live"
                        onClick={() => setGoLiveTarget(p)}
                        disabled={busyId === p.id}
                      >
                        Go Live
                      </button>
                    )}
                    <Link to={`/renter/properties/${p.id}`} className="icon-btn" title="View details" aria-label={`View ${p.title}`}>
                      <EyeIcon />
                    </Link>
                    <Link to={`/renter/properties/${p.id}/edit`} className="icon-btn" title="Edit" aria-label={`Edit ${p.title}`}>
                      <PencilIcon />
                    </Link>
                    <button
                      type="button"
                      className="icon-btn"
                      title={p.active ? 'Mark inactive' : 'Mark active'}
                      aria-label={p.active ? `Mark ${p.title} inactive` : `Mark ${p.title} active`}
                      onClick={() => handleToggleActive(p)}
                      disabled={busyId === p.id}
                    >
                      {p.active ? <CloseIcon /> : <CheckIcon />}
                    </button>
                    <button
                      type="button"
                      className="icon-btn danger"
                      title="Delete"
                      aria-label={`Delete ${p.title}`}
                      onClick={() => setConfirmDeleteTarget(p)}
                      disabled={busyId === p.id}
                    >
                      <TrashIcon />
                    </button>
                  </div>
                </div>
              )
            })}
            {!loading && data.content.length > 0 && filteredContent.length === 0 && (
              <p className="muted center">No properties match these filters.</p>
            )}
            {!loading && data.content.length === 0 && (
              <p className="muted center">You haven't listed any properties yet.</p>
            )}
          </div>

          <div className="pagination">
            <button disabled={loading || data.page === 0} onClick={() => setPage(page - 1)}>Previous</button>
            <span className="muted">
              Page {data.page + 1} of {Math.max(data.totalPages, 1)} ({data.totalElements} properties)
            </span>
            <button disabled={loading || data.last} onClick={() => setPage(page + 1)}>Next</button>
          </div>
        </>
      )}
    </div>
  )
}
