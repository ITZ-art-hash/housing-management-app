import { useCallback, useEffect, useMemo, useState } from 'react'
import { listReceivedInquiries, setInquiryStatus, respondToInquiry } from '../api/inquiries.js'
import { listMyProperties } from '../api/properties.js'
import { apiErrorMessage } from '../api/errors.js'
import { formatDate } from '../utils/format.js'
import SearchableSelect from '../components/SearchableSelect.jsx'
import { SkeletonCardList } from '../components/SkeletonRows.jsx'
import Toast from '../components/Toast.jsx'

const PAGE_SIZE = 10
const STATUS_OPTIONS = ['NEW', 'READ', 'RESPONDED', 'ARCHIVED']
const STATUS_BADGE = { NEW: 'good', READ: 'warn', RESPONDED: 'ok', ARCHIVED: 'warn' }

// Local-only quick-response templates — no backend persistence, just fills the textarea.
const QUICK_TEMPLATES = [
  "Thanks for your interest! The property is still available — when would you like to view it?",
  "Thank you for reaching out. Could you share your preferred move-in date?",
  "This property currently has a few other inquiries, but it's still open — let me know if you'd like to schedule a visit.",
  "Thanks for reaching out — this property has just been rented. I'll keep you in mind for future listings.",
]

const responseHours = (inq) => {
  if (inq.status !== 'RESPONDED' || !inq.respondedAt || !inq.createdDate) return null
  return (new Date(inq.respondedAt) - new Date(inq.createdDate)) / 3.6e6
}

export default function RenterInquiriesPage() {
  const [page, setPage] = useState(0)
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [toast, setToast] = useState(null)

  const [propertyOptions, setPropertyOptions] = useState([])
  const [propertyFilter, setPropertyFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [sortDir, setSortDir] = useState('desc')

  const [expandedId, setExpandedId] = useState(null)
  const [responseDrafts, setResponseDrafts] = useState({})
  const [busyId, setBusyId] = useState(null)

  useEffect(() => {
    listMyProperties(0, 100)
      .then((d) => setPropertyOptions(d.content.map((p) => ({ value: String(p.id), label: p.title }))))
      .catch(() => {})
  }, [])

  const load = useCallback(() => {
    setLoading(true)
    const params = {}
    if (propertyFilter) params.propertyId = propertyFilter
    if (statusFilter) params.status = statusFilter
    listReceivedInquiries(page, PAGE_SIZE, params)
      .then(setData)
      .catch((err) => setError(apiErrorMessage(err, 'Failed to load inquiries')))
      .finally(() => setLoading(false))
  }, [page, propertyFilter, statusFilter])

  useEffect(load, [load])
  useEffect(() => setPage(0), [propertyFilter, statusFilter])

  const sortedContent = useMemo(() => {
    if (!data) return []
    const sorted = [...data.content].sort((a, b) => new Date(a.createdDate) - new Date(b.createdDate))
    return sortDir === 'asc' ? sorted : sorted.reverse()
  }, [data, sortDir])

  const patchInquiry = (id, patch) => {
    setData((d) => (d ? { ...d, content: d.content.map((i) => (i.id === id ? { ...i, ...patch } : i)) } : d))
  }

  const handleExpand = (inq) => {
    const opening = expandedId !== inq.id
    setExpandedId(opening ? inq.id : null)
    if (opening && inq.status === 'NEW') {
      setInquiryStatus(inq.id, 'READ')
        .then((updated) => patchInquiry(inq.id, updated))
        .catch(() => {})
    }
  }

  const handleArchive = async (inq) => {
    setBusyId(inq.id)
    try {
      const updated = await setInquiryStatus(inq.id, 'ARCHIVED')
      patchInquiry(inq.id, updated)
      setToast({ type: 'success', message: 'Inquiry archived.' })
    } catch (err) {
      setToast({ type: 'error', message: apiErrorMessage(err, 'Failed to archive inquiry') })
    } finally {
      setBusyId(null)
    }
  }

  const handleRespond = async (inq) => {
    const message = (responseDrafts[inq.id] ?? '').trim()
    if (!message) return
    setBusyId(inq.id)
    try {
      const updated = await respondToInquiry(inq.id, message)
      patchInquiry(inq.id, updated)
      setResponseDrafts((d) => ({ ...d, [inq.id]: '' }))
      setToast({ type: 'success', message: 'Response sent.' })
    } catch (err) {
      setToast({ type: 'error', message: apiErrorMessage(err, 'Failed to send response') })
    } finally {
      setBusyId(null)
    }
  }

  if (!data && !error) {
    return (
      <div className="card">
        <div className="page-header"><h1>Inquiries</h1></div>
        <div className="mobile-card-list"><SkeletonCardList count={PAGE_SIZE} /></div>
      </div>
    )
  }

  return (
    <div className="card">
      <div className="page-header">
        <h1>Inquiries</h1>
      </div>

      {error && <p className="error">{error}</p>}
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      <div className="filters-panel">
        <label>
          Property
          <SearchableSelect
            value={propertyFilter}
            onChange={setPropertyFilter}
            options={propertyOptions}
            placeholder="All properties"
          />
        </label>
        <label>
          Status
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All</option>
            {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
        <label>
          Sort by date
          <select value={sortDir} onChange={(e) => setSortDir(e.target.value)}>
            <option value="desc">Newest first</option>
            <option value="asc">Oldest first</option>
          </select>
        </label>
      </div>

      {data && (
        <>
          <div className="mobile-card-list">
            {loading && <SkeletonCardList count={PAGE_SIZE} />}
            {!loading && sortedContent.map((inq) => {
              const hours = responseHours(inq)
              const expanded = expandedId === inq.id
              return (
                <div key={inq.id} className="record-card">
                  <div className="record-card-header" onClick={() => handleExpand(inq)} style={{ cursor: 'pointer' }}>
                    <h3>{inq.tenantName}</h3>
                    <span className={`badge ${STATUS_BADGE[inq.status] ?? 'warn'}`}>{inq.status}</span>
                  </div>
                  <dl className="record-card-body">
                    <div className="record-card-row"><dt>Property</dt><dd>{inq.propertyTitle}</dd></div>
                    <div className="record-card-row"><dt>Sent</dt><dd>{formatDate(inq.createdDate)}</dd></div>
                    {hours != null && (
                      <div className="record-card-row"><dt>Response time</dt><dd>{hours.toFixed(1)}h</dd></div>
                    )}
                  </dl>
                  <p>{inq.message}</p>

                  {expanded && (
                    <>
                      {inq.responseMessage ? (
                        <div className="property-detail-inquiry-response">
                          <strong>Your response:</strong>
                          <p>{inq.responseMessage}</p>
                          <p className="muted">Responded {formatDate(inq.respondedAt)}</p>
                        </div>
                      ) : (
                        <div className="property-detail-inquiry-form">
                          <div className="chips">
                            {QUICK_TEMPLATES.map((t, i) => (
                              <button
                                key={i}
                                type="button"
                                className="chip"
                                onClick={() => setResponseDrafts((d) => ({ ...d, [inq.id]: t }))}
                              >
                                {t.length > 40 ? `${t.slice(0, 40)}…` : t}
                              </button>
                            ))}
                          </div>
                          <textarea
                            rows={3}
                            value={responseDrafts[inq.id] ?? ''}
                            onChange={(e) => setResponseDrafts((d) => ({ ...d, [inq.id]: e.target.value }))}
                            placeholder="Write a response…"
                          />
                          <div className="form-actions">
                            <button
                              type="button"
                              onClick={() => handleRespond(inq)}
                              disabled={busyId === inq.id || !(responseDrafts[inq.id] ?? '').trim()}
                            >
                              Send response
                            </button>
                          </div>
                        </div>
                      )}
                    </>
                  )}

                  <div className="record-card-actions">
                    <button type="button" className="secondary" onClick={() => handleExpand(inq)}>
                      {expanded ? 'Collapse' : 'Expand'}
                    </button>
                    <button
                      type="button"
                      className="secondary"
                      onClick={() => handleArchive(inq)}
                      disabled={busyId === inq.id || inq.status === 'ARCHIVED'}
                    >
                      Archive
                    </button>
                  </div>
                </div>
              )
            })}
            {!loading && data.content.length === 0 && <p className="muted center">No inquiries received yet.</p>}
          </div>

          <div className="pagination">
            <button disabled={loading || data.page === 0} onClick={() => setPage(page - 1)}>Previous</button>
            <span className="muted">
              Page {data.page + 1} of {Math.max(data.totalPages, 1)} ({data.totalElements} inquiries)
            </span>
            <button disabled={loading || data.last} onClick={() => setPage(page + 1)}>Next</button>
          </div>
        </>
      )}
    </div>
  )
}
