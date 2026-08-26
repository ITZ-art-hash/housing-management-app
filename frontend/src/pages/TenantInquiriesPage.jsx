import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { listSentInquiries, createInquiry } from '../api/inquiries.js'
import { apiErrorMessage } from '../api/errors.js'
import { formatDate } from '../utils/format.js'
import { SkeletonCardList } from '../components/SkeletonRows.jsx'
import Toast from '../components/Toast.jsx'

const PAGE_SIZE = 10

// The backend's 4-value inquiry status enum collapses to a tenant-friendly 3-value display —
// there's no separate "thread" concept, so NEW and READ both just mean "still pending a reply".
const DISPLAY_STATUS = { NEW: 'Pending', READ: 'Pending', RESPONDED: 'Responded', ARCHIVED: 'Archived' }
const DISPLAY_BADGE = { NEW: 'warn', READ: 'warn', RESPONDED: 'ok', ARCHIVED: 'warn' }

export default function TenantInquiriesPage() {
  const [page, setPage] = useState(0)
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [toast, setToast] = useState(null)
  const [sortDir, setSortDir] = useState('desc')
  const [followUpOpenId, setFollowUpOpenId] = useState(null)
  const [followUpDrafts, setFollowUpDrafts] = useState({})
  const [sendingId, setSendingId] = useState(null)

  const load = useCallback(() => {
    setLoading(true)
    listSentInquiries(page, PAGE_SIZE)
      .then(setData)
      .catch((err) => setError(apiErrorMessage(err, 'Failed to load your inquiries')))
      .finally(() => setLoading(false))
  }, [page])

  useEffect(load, [load])

  const sortedContent = useMemo(() => {
    if (!data) return []
    const sorted = [...data.content].sort((a, b) => new Date(a.createdDate) - new Date(b.createdDate))
    return sortDir === 'asc' ? sorted : sorted.reverse()
  }, [data, sortDir])

  const handleSendFollowUp = async (inq) => {
    const message = (followUpDrafts[inq.id] ?? '').trim()
    if (!message) return
    setSendingId(inq.id)
    try {
      await createInquiry(inq.propertyId, message)
      setToast({ type: 'success', message: 'Follow-up inquiry sent.' })
      setFollowUpDrafts((d) => ({ ...d, [inq.id]: '' }))
      setFollowUpOpenId(null)
      load()
    } catch (err) {
      setToast({ type: 'error', message: apiErrorMessage(err, 'Failed to send follow-up inquiry') })
    } finally {
      setSendingId(null)
    }
  }

  if (!data && !error) {
    return (
      <div className="card">
        <div className="page-header"><h1>My Inquiries</h1></div>
        <div className="mobile-card-list"><SkeletonCardList count={PAGE_SIZE} /></div>
      </div>
    )
  }

  return (
    <div className="card">
      <div className="page-header">
        <h1>My Inquiries</h1>
      </div>

      {error && <p className="error">{error}</p>}
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      <div className="filters-panel">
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
            {!loading && sortedContent.map((inq) => (
              <div key={inq.id} className="record-card">
                <div className="record-card-header">
                  <h3><Link to={`/properties/${inq.propertyId}`}>{inq.propertyTitle}</Link></h3>
                  <span className={`badge ${DISPLAY_BADGE[inq.status] ?? 'warn'}`}>{DISPLAY_STATUS[inq.status] ?? inq.status}</span>
                </div>
                <dl className="record-card-body">
                  <div className="record-card-row"><dt>Sent</dt><dd>{formatDate(inq.createdDate)}</dd></div>
                </dl>
                <p>{inq.message}</p>
                {inq.responseMessage && (
                  <div className="property-detail-inquiry-response">
                    <strong>Renter's response:</strong>
                    <p>{inq.responseMessage}</p>
                    <p className="muted">Responded {formatDate(inq.respondedAt)}</p>
                  </div>
                )}

                {followUpOpenId === inq.id ? (
                  <div className="property-detail-inquiry-form">
                    <textarea
                      rows={2}
                      value={followUpDrafts[inq.id] ?? ''}
                      onChange={(e) => setFollowUpDrafts((d) => ({ ...d, [inq.id]: e.target.value }))}
                      placeholder="Write a follow-up message…"
                    />
                    <div className="form-actions">
                      <button
                        type="button"
                        onClick={() => handleSendFollowUp(inq)}
                        disabled={sendingId === inq.id || !(followUpDrafts[inq.id] ?? '').trim()}
                      >
                        Send follow-up
                      </button>
                      <button type="button" className="secondary" onClick={() => setFollowUpOpenId(null)}>Cancel</button>
                    </div>
                  </div>
                ) : (
                  <div className="record-card-actions">
                    <button type="button" className="secondary" onClick={() => setFollowUpOpenId(inq.id)}>
                      Send follow-up inquiry
                    </button>
                  </div>
                )}
              </div>
            ))}
            {!loading && data.content.length === 0 && <p className="muted center">You haven't sent any inquiries yet.</p>}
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
