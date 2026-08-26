import { useEffect, useMemo, useState } from 'react'
import { getActiveOutage, listOutageHistory, reportOutage, resolveOutage } from '../api/powerOutages.js'
import { apiErrorMessage } from '../api/errors.js'
import { formatDate } from '../utils/format.js'
import Toast from './Toast.jsx'
import { LightningIcon } from './icons.jsx'

const POWER_BACKUP_OPTIONS = ['UPS', 'GENERATOR', 'INVERTER', 'NONE']

const formatDuration = (minutes) => {
  if (minutes === null || minutes === undefined) return '—'
  const h = Math.floor(minutes / 60)
  const m = Math.round(minutes % 60)
  return `${h}h ${m}m`
}

const elapsedMinutes = (startedAt) => Math.max(0, Math.floor((Date.now() - new Date(startedAt).getTime()) / 60000))

// Report/view/resolve power outages for a single property. {propertyId} is the only input —
// callers that need a property picker first (e.g. the renter dashboard, which may have several
// properties) resolve which id to pass before mounting this.
export default function PowerOutageManager({ propertyId }) {
  const [activeOutage, setActiveOutage] = useState(null)
  const [history, setHistory] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [toast, setToast] = useState(null)
  const [, setTick] = useState(0)

  const [reportOpen, setReportOpen] = useState(false)
  const [backupUsed, setBackupUsed] = useState('NONE')
  const [notes, setNotes] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [resolving, setResolving] = useState(false)

  const load = () => {
    setLoading(true)
    setError(null)
    Promise.all([
      getActiveOutage(propertyId).catch(() => null),
      listOutageHistory(propertyId, 0, 5).catch(() => null),
    ])
      .then(([active, hist]) => {
        setActiveOutage(active ?? null)
        setHistory(hist?.content ?? [])
      })
      .catch((err) => setError(apiErrorMessage(err, 'Failed to load power outage information')))
      .finally(() => setLoading(false))
  }

  useEffect(load, [propertyId]) // eslint-disable-line react-hooks/exhaustive-deps

  // Recomputes the "ongoing for Xh Ym" label once a minute while an outage is active.
  useEffect(() => {
    if (!activeOutage) return undefined
    const interval = setInterval(() => setTick((t) => t + 1), 60000)
    return () => clearInterval(interval)
  }, [activeOutage])

  const elapsed = useMemo(
    () => (activeOutage ? elapsedMinutes(activeOutage.startedAt) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activeOutage],
  )

  const handleReport = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const outage = await reportOutage(propertyId, { powerBackupUsed: backupUsed, notes: notes.trim() || undefined })
      setActiveOutage(outage)
      setReportOpen(false)
      setNotes('')
      setBackupUsed('NONE')
      setToast({ type: 'success', message: 'Power outage reported.' })
    } catch (err) {
      setToast({ type: 'error', message: apiErrorMessage(err, 'Failed to report outage') })
    } finally {
      setSubmitting(false)
    }
  }

  const handleResolve = async () => {
    if (!activeOutage) return
    setResolving(true)
    try {
      await resolveOutage(propertyId, activeOutage.id)
      setToast({ type: 'success', message: 'Outage marked as resolved.' })
      load()
    } catch (err) {
      setToast({ type: 'error', message: apiErrorMessage(err, 'Failed to resolve outage') })
    } finally {
      setResolving(false)
    }
  }

  if (loading) return <p className="muted">Loading power outage status…</p>

  return (
    <div className="power-outage-manager">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
      {error && <p className="error">{error}</p>}

      {activeOutage ? (
        <div className="power-outage-active-card">
          <p className="score-inline">
            <span className="badge bad"><LightningIcon width={14} height={14} /> Power outage in progress</span>
          </p>
          <p className="muted">
            Started {formatDate(activeOutage.startedAt)} · ongoing for {formatDuration(elapsed)}
          </p>
          {activeOutage.powerBackupUsed && <p className="muted">Backup in use: {activeOutage.powerBackupUsed}</p>}
          {activeOutage.notes && <p>{activeOutage.notes}</p>}
          <div className="form-actions">
            <button type="button" onClick={handleResolve} disabled={resolving}>
              {resolving ? 'Resolving…' : 'Mark resolved'}
            </button>
          </div>
        </div>
      ) : (
        <div className="power-outage-report-section">
          {!reportOpen ? (
            <button type="button" className="secondary" onClick={() => setReportOpen(true)}>Report New Outage</button>
          ) : (
            <form onSubmit={handleReport} className="power-outage-report-form">
              <label>
                Power backup in use
                <select value={backupUsed} onChange={(e) => setBackupUsed(e.target.value)}>
                  {POWER_BACKUP_OPTIONS.map((o) => <option key={o} value={o}>{o}</option>)}
                </select>
              </label>
              <label>
                Notes (optional)
                <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Any details about the outage…" />
              </label>
              <div className="form-actions">
                <button type="submit" disabled={submitting}>{submitting ? 'Reporting…' : 'Submit'}</button>
                <button type="button" className="secondary" onClick={() => setReportOpen(false)} disabled={submitting}>Cancel</button>
              </div>
            </form>
          )}
        </div>
      )}

      <h4 className="power-outage-history-heading">Recent outage history</h4>
      {history && history.length === 0 && <p className="muted">No past outages recorded.</p>}
      {history && history.length > 0 && (
        <ul className="power-outage-history-list">
          {history.map((o) => (
            <li key={o.id}>
              <span className={`badge ${o.status === 'RESOLVED' ? 'ok' : 'bad'}`}>{o.status}</span>{' '}
              {formatDate(o.startedAt)} · {formatDuration(o.durationMinutes)}
              {o.powerBackupUsed && o.powerBackupUsed !== 'NONE' && ` · ${o.powerBackupUsed}`}
              {o.reportedByName && <span className="muted"> · reported by {o.reportedByName}</span>}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
