import { useCallback, useEffect, useMemo, useState } from 'react'
import { listUsers, setUserStatus, setUserVerified, deleteUser, setRenterVerification } from '../api/users.js'
import { apiErrorMessage } from '../api/errors.js'
import { useAuth } from '../contexts/AuthContext.jsx'
import { formatDate } from '../utils/format.js'
import { CheckIcon, CloseIcon, TrashIcon } from '../components/icons.jsx'
import ConfirmDialog from '../components/ConfirmDialog.jsx'
import Toast from '../components/Toast.jsx'
import { SkeletonTableRows, SkeletonCardList } from '../components/SkeletonRows.jsx'

const PAGE_SIZE = 10

const ROLE_OPTIONS = ['', 'ADMIN', 'RENTER', 'TENANT']
const VERIFIED_OPTIONS = ['', 'verified', 'unverified']
const STATUS_OPTIONS = ['', 'active', 'deactivated']

const SORT_ACCESSORS = {
  id: (u) => u.id,
  name: (u) => `${u.firstName} ${u.lastName}`.toLowerCase(),
  email: (u) => u.email.toLowerCase(),
  role: (u) => u.role,
  emailVerified: (u) => u.emailVerified,
  active: (u) => u.active,
  createdDate: (u) => new Date(u.createdDate).getTime(),
}

function RenterVerificationCell({ u, busy, onDecide }) {
  if (u.role !== 'ROLE_RENTER') return <span className="muted">—</span>
  return (
    <div className="row-actions user-status-actions">
      <span className={`badge ${u.renterVerificationStatus === 'VERIFIED' ? 'ok' : u.renterVerificationStatus === 'REJECTED' ? 'bad' : 'warn'}`}>
        {(u.renterVerificationStatus ?? 'PENDING').toLowerCase()}
      </span>
      {u.idProofUrl && <a href={u.idProofUrl} target="_blank" rel="noreferrer" className="property-card-link">ID proof</a>}
      {u.renterVerificationStatus !== 'VERIFIED' && (
        <button type="button" className="icon-btn" title="Verify renter" disabled={busy} onClick={() => onDecide(u, 'VERIFIED')}>
          <CheckIcon />
        </button>
      )}
      {u.renterVerificationStatus !== 'REJECTED' && (
        <button type="button" className="icon-btn danger" title="Reject renter" disabled={busy} onClick={() => onDecide(u, 'REJECTED')}>
          <CloseIcon />
        </button>
      )}
    </div>
  )
}

export default function UsersPage() {
  const { user: me } = useAuth()
  const [page, setPage] = useState(0)
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [busyId, setBusyId] = useState(null)
  const [deletingId, setDeletingId] = useState(null)
  const [toast, setToast] = useState(null)
  const [confirmDeleteTarget, setConfirmDeleteTarget] = useState(null)

  const [userIdFilter, setUserIdFilter] = useState('')
  const [nameFilter, setNameFilter] = useState('')
  const [emailFilter, setEmailFilter] = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const [verifiedFilter, setVerifiedFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')

  const [sortField, setSortField] = useState(null)
  const [sortDir, setSortDir] = useState('asc')

  const load = useCallback(() => {
    setLoading(true)
    listUsers(page, PAGE_SIZE)
      .then(setData)
      .catch((err) => setError(apiErrorMessage(err, 'Failed to load users')))
      .finally(() => setLoading(false))
  }, [page])

  useEffect(load, [load])

  const toggleStatus = async (u) => {
    setError(null)
    setBusyId(u.id)
    try {
      await setUserStatus(u.id, !u.active)
      load()
    } catch (err) {
      setError(apiErrorMessage(err, 'Failed to update user'))
    } finally {
      setBusyId(null)
    }
  }

  const toggleVerified = async (u) => {
    setError(null)
    setBusyId(u.id)
    try {
      await setUserVerified(u.id, !u.emailVerified)
      load()
    } catch (err) {
      setError(apiErrorMessage(err, 'Failed to update verification'))
    } finally {
      setBusyId(null)
    }
  }

  const handleRenterVerification = async (u, status) => {
    setError(null)
    setBusyId(u.id)
    try {
      await setRenterVerification(u.id, status)
      load()
    } catch (err) {
      setError(apiErrorMessage(err, 'Failed to update renter verification'))
    } finally {
      setBusyId(null)
    }
  }

  const handleDelete = (u) => {
    setConfirmDeleteTarget(u)
  }

  const confirmDelete = async () => {
    const target = confirmDeleteTarget
    setConfirmDeleteTarget(null)
    setError(null)
    setBusyId(target.id)
    try {
      await deleteUser(target.id)
      setToast({ type: 'success', message: 'User deleted successfully.' })
      setDeletingId(target.id)
      setTimeout(() => {
        load()
        setDeletingId(null)
      }, 450)
    } catch (err) {
      const message = apiErrorMessage(err, 'Failed to delete user')
      setError(message)
      setToast({ type: 'error', message })
    } finally {
      setBusyId(null)
    }
  }

  const filteredContent = useMemo(() => {
    if (!data) return []
    const idTerm = userIdFilter.trim()
    const nameTerm = nameFilter.trim().toLowerCase()
    const emailTerm = emailFilter.trim().toLowerCase()
    return data.content.filter((u) => {
      if (idTerm && !String(u.id).includes(idTerm)) return false
      if (nameTerm && !`${u.firstName} ${u.lastName}`.toLowerCase().includes(nameTerm)) return false
      if (emailTerm && !u.email.toLowerCase().includes(emailTerm)) return false
      if (roleFilter && u.role.replace('ROLE_', '') !== roleFilter) return false
      if (verifiedFilter === 'verified' && !u.emailVerified) return false
      if (verifiedFilter === 'unverified' && u.emailVerified) return false
      if (statusFilter === 'active' && !u.active) return false
      if (statusFilter === 'deactivated' && u.active) return false
      return true
    })
  }, [data, userIdFilter, nameFilter, emailFilter, roleFilter, verifiedFilter, statusFilter])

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

  if (!data && !error) {
    return (
      <div className="card">
        <h1>Users</h1>
        <div className="table-wrapper">
          <table>
            <tbody><SkeletonTableRows columns={9} rows={PAGE_SIZE} /></tbody>
          </table>
        </div>
      </div>
    )
  }

  return (
    <div className="card">
      <h1>Users</h1>
      {error && <p className="error">{error}</p>}

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      {confirmDeleteTarget && (
        <ConfirmDialog
          title="Delete user"
          message={`Delete "${confirmDeleteTarget.firstName} ${confirmDeleteTarget.lastName}"? This cannot be undone.`}
          confirmLabel="Delete"
          danger
          onConfirm={confirmDelete}
          onCancel={() => setConfirmDeleteTarget(null)}
        />
      )}

      <div className="filters-panel">
        <label>
          User ID
          <input value={userIdFilter} onChange={(e) => setUserIdFilter(e.target.value)} placeholder="Search by ID" />
        </label>
        <label>
          Name
          <input value={nameFilter} onChange={(e) => setNameFilter(e.target.value)} placeholder="Search by name" />
        </label>
        <label>
          Email
          <input value={emailFilter} onChange={(e) => setEmailFilter(e.target.value)} placeholder="Search by email" />
        </label>
        <label>
          Role
          <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
            {ROLE_OPTIONS.map((o) => (
              <option key={o} value={o}>{o || 'All'}</option>
            ))}
          </select>
        </label>
        <label>
          Verified
          <select value={verifiedFilter} onChange={(e) => setVerifiedFilter(e.target.value)}>
            {VERIFIED_OPTIONS.map((o) => (
              <option key={o} value={o}>{o || 'All'}</option>
            ))}
          </select>
        </label>
        <label>
          Status
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            {STATUS_OPTIONS.map((o) => (
              <option key={o} value={o}>{o || 'All'}</option>
            ))}
          </select>
        </label>
      </div>

      {data && (
        <>
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th className="sortable" onClick={() => handleSort('id')}>User ID{sortIndicator('id')}</th>
                  <th className="sortable" onClick={() => handleSort('name')}>Name{sortIndicator('name')}</th>
                  <th className="sortable" onClick={() => handleSort('email')}>Email{sortIndicator('email')}</th>
                  <th className="sortable" onClick={() => handleSort('role')}>Role{sortIndicator('role')}</th>
                  <th>Renter Verification</th>
                  <th className="sortable" onClick={() => handleSort('emailVerified')}>Verified{sortIndicator('emailVerified')}</th>
                  <th className="sortable" onClick={() => handleSort('active')}>Status{sortIndicator('active')}</th>
                  <th className="sortable" onClick={() => handleSort('createdDate')}>Created{sortIndicator('createdDate')}</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading && <SkeletonTableRows columns={9} rows={PAGE_SIZE} />}
                {!loading && sortedContent.map((u) => (
                  <tr key={u.id} className={`${u.active ? '' : 'inactive'}${u.id === deletingId ? ' row-deleting' : ''}`}>
                    <td>{u.id}</td>
                    <td>{u.firstName} {u.lastName}</td>
                    <td>{u.email}</td>
                    <td>{u.role.replace('ROLE_', '')}</td>
                    <td><RenterVerificationCell u={u} busy={busyId === u.id} onDecide={handleRenterVerification} /></td>
                    <td>
                      <div className="row-actions user-status-actions">
                        {u.emailVerified
                          ? <span className="badge ok">verified</span>
                          : <span className="badge warn">unverified</span>}
                        <button
                          type="button"
                          className={`icon-btn${u.emailVerified ? ' danger' : ''}`}
                          title={u.emailVerified ? 'Unverify' : 'Verify'}
                          aria-label={`${u.emailVerified ? 'Unverify' : 'Verify'} ${u.firstName} ${u.lastName}`}
                          disabled={busyId === u.id}
                          onClick={() => toggleVerified(u)}
                        >
                          {u.emailVerified ? <CloseIcon /> : <CheckIcon />}
                        </button>
                      </div>
                    </td>
                    <td>
                      <div className="row-actions user-status-actions">
                        {u.active
                          ? <span className="badge ok">active</span>
                          : <span className="badge warn">deactivated</span>}
                        {u.id !== me.id && (
                          <button
                            type="button"
                            className={`icon-btn${u.active ? ' danger' : ''}`}
                            title={u.active ? 'Deactivate' : 'Activate'}
                            aria-label={`${u.active ? 'Deactivate' : 'Activate'} ${u.firstName} ${u.lastName}`}
                            disabled={busyId === u.id}
                            onClick={() => toggleStatus(u)}
                          >
                            {u.active ? <CloseIcon /> : <CheckIcon />}
                          </button>
                        )}
                      </div>
                    </td>
                    <td>{formatDate(u.createdDate)}</td>
                    <td>
                      {u.id !== me.id && (
                        <div className="row-actions">
                          <button
                            type="button"
                            className="icon-btn danger"
                            title="Delete"
                            aria-label={`Delete ${u.firstName} ${u.lastName}`}
                            disabled={busyId === u.id}
                            onClick={() => handleDelete(u)}
                          >
                            <TrashIcon />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
                {!loading && filteredContent.length === 0 && (
                  <tr><td colSpan={9} className="muted center">No users match these filters.</td></tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="mobile-card-list">
            {loading && <SkeletonCardList count={PAGE_SIZE} />}
            {!loading && sortedContent.map((u) => (
              <div key={u.id} className={`record-card${u.active ? '' : ' inactive'}${u.id === deletingId ? ' row-deleting' : ''}`}>
                <div className="record-card-header">
                  <h3>{u.firstName} {u.lastName}</h3>
                  <span className={`badge ${u.active ? 'ok' : 'warn'}`}>{u.active ? 'active' : 'deactivated'}</span>
                </div>
                <dl className="record-card-body">
                  <div className="record-card-row"><dt>User ID</dt><dd>{u.id}</dd></div>
                  <div className="record-card-row"><dt>Email</dt><dd>{u.email}</dd></div>
                  <div className="record-card-row"><dt>Role</dt><dd>{u.role.replace('ROLE_', '')}</dd></div>
                  {u.role === 'ROLE_RENTER' && (
                    <div className="record-card-row">
                      <dt>Renter Verification</dt>
                      <dd><RenterVerificationCell u={u} busy={busyId === u.id} onDecide={handleRenterVerification} /></dd>
                    </div>
                  )}
                  <div className="record-card-row">
                    <dt>Verified</dt>
                    <dd>
                      {u.emailVerified
                        ? <span className="badge ok">verified</span>
                        : <span className="badge warn">unverified</span>}
                    </dd>
                  </div>
                  <div className="record-card-row"><dt>Created</dt><dd>{formatDate(u.createdDate)}</dd></div>
                </dl>
                <div className="record-card-actions">
                  <button
                    type="button"
                    className={`icon-btn${u.emailVerified ? ' danger' : ''}`}
                    title={u.emailVerified ? 'Unverify' : 'Verify'}
                    aria-label={`${u.emailVerified ? 'Unverify' : 'Verify'} ${u.firstName} ${u.lastName}`}
                    disabled={busyId === u.id}
                    onClick={() => toggleVerified(u)}
                  >
                    {u.emailVerified ? <CloseIcon /> : <CheckIcon />}
                  </button>
                  {u.id !== me.id && (
                    <button
                      type="button"
                      className={`icon-btn${u.active ? ' danger' : ''}`}
                      title={u.active ? 'Deactivate' : 'Activate'}
                      aria-label={`${u.active ? 'Deactivate' : 'Activate'} ${u.firstName} ${u.lastName}`}
                      disabled={busyId === u.id}
                      onClick={() => toggleStatus(u)}
                    >
                      {u.active ? <CloseIcon /> : <CheckIcon />}
                    </button>
                  )}
                  {u.id !== me.id && (
                    <button
                      type="button"
                      className="icon-btn danger"
                      title="Delete"
                      aria-label={`Delete ${u.firstName} ${u.lastName}`}
                      disabled={busyId === u.id}
                      onClick={() => handleDelete(u)}
                    >
                      <TrashIcon />
                    </button>
                  )}
                </div>
              </div>
            ))}
            {!loading && filteredContent.length === 0 && <p className="muted center">No users match these filters.</p>}
          </div>

          <div className="pagination">
            <button className="users-page-btn" disabled={loading || data.page === 0} onClick={() => setPage(page - 1)}>Previous</button>
            <span className="muted">
              {data.totalElements === 0
                ? 'No users'
                : `Showing ${data.page * PAGE_SIZE + 1}-${Math.min(data.page * PAGE_SIZE + data.content.length, data.totalElements)} of ${data.totalElements} users`}
              {' '}(page {data.page + 1} of {Math.max(data.totalPages, 1)})
            </span>
            <button className="users-page-btn" disabled={loading || data.last} onClick={() => setPage(page + 1)}>Next</button>
          </div>
        </>
      )}
    </div>
  )
}
