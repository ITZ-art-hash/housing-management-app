import { useCallback, useEffect, useMemo, useState } from 'react'
import { listTenantProfiles, updateTenantProfile, updateTenantVerification, deleteTenantProfile } from '../api/tenants.js'
import { listGuarantorDocuments, deleteGuarantorDocument } from '../api/guarantorDocuments.js'
import { apiErrorMessage } from '../api/errors.js'
import Modal from '../components/Modal.jsx'
import ConfirmDialog from '../components/ConfirmDialog.jsx'
import Toast from '../components/Toast.jsx'
import { PencilIcon, TrashIcon } from '../components/icons.jsx'
import RequiredMark from '../components/RequiredMark.jsx'
import SearchableSelect from '../components/SearchableSelect.jsx'
import { SkeletonTableRows, SkeletonCardList } from '../components/SkeletonRows.jsx'

const PAGE_SIZE = 10

const LOCATION_RATING_OPTIONS = ['', 'EXCELLENT', 'GOOD', 'BAD']
const COMMUNITY_ENVIRONMENT_OPTIONS = ['', 'SILENT', 'FESTIVE', 'NOISY']
const SOCIAL_ENVIRONMENT_OPTIONS = ['', 'FRIENDLY', 'NEUTRAL', 'UNFRIENDLY']
const CLEANLINESS_OPTIONS = ['', 'TIDY', 'AVERAGE', 'RELAXED']
const SLEEP_SCHEDULE_OPTIONS = ['', 'EARLY_BIRD', 'NIGHT_OWL', 'FLEXIBLE']
const SMOKING_OPTIONS = ['', 'NON_SMOKER', 'SMOKER', 'OUTSIDE_ONLY']
const PETS_OPTIONS = ['', 'NO_PETS', 'HAS_PETS', 'PET_FRIENDLY']
const ROOMMATE_GENDER_OPTIONS = ['', 'MALE', 'FEMALE', 'ANY_OTHER']
const DIETARY_PREFERENCE_OPTIONS = ['', 'VEGETARIAN', 'NON_VEGETARIAN', 'EGGETARIAN', 'VEGAN']
const DRINKING_OPTIONS = ['', 'NON_DRINKER', 'SOCIAL_DRINKER', 'REGULAR']

const WORK_SCHEDULE_OPTIONS = [
  { value: '', label: 'Not specified' },
  { value: 'STUDENT', label: 'Student' },
  { value: 'WORKING_PROFESSIONAL', label: 'Working professional' },
  { value: 'WORKING_STUDENT', label: 'Working student' },
  { value: 'STANDARD_9_TO_5', label: 'Standard (9 to 5)' },
  { value: 'WORK_FROM_HOME', label: 'Work from home (WFH)' },
  { value: 'NIGHT_SHIFT', label: 'Night shift' },
  { value: 'FLEXIBLE', label: 'Flexible' },
]

const GUEST_POLICY_OPTIONS = [
  { value: '', label: 'No preference' },
  { value: 'RARELY_NO_OVERNIGHT_GUESTS', label: 'Rarely / no overnight guests' },
  { value: 'WEEKENDS_ONLY', label: 'Weekends only' },
  { value: 'FLEXIBLE_GUEST_FRIENDLY', label: 'Flexible / guest friendly' },
]

const HOUSE_VIBE_OPTIONS = [
  { value: '', label: 'Not specified' },
  { value: 'PRIVATE_QUIET', label: 'Private / quiet' },
  { value: 'NEUTRAL_INDEPENDENT', label: 'Neutral / independent' },
  { value: 'SOCIAL_FRIENDLY', label: 'Social / friendly' },
]

const EMAIL_PATTERN = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/
const isValidEmail = (value) => EMAIL_PATTERN.test(value)

const formatPrice = (value) =>
  Number(value).toLocaleString('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })

const verifiedCount = (t) =>
  [t.identityVerified, t.incomeVerified, t.pastLandlordReferenceVerified].filter(Boolean).length

const toEditFormState = (t) => ({
  phone: t.phone ?? '',
  email: t.email ?? '',
  budget: t.budget,
  preferredBedroomsMin: t.preferredBedroomsMin,
  preferredBedroomsMax: t.preferredBedroomsMax,
  prefersPool: t.prefersPool,
  preferredLocationRating: t.preferredLocationRating ?? '',
  preferredCommunityEnvironment: t.preferredCommunityEnvironment ?? '',
  preferredSocialEnvironment: t.preferredSocialEnvironment ?? '',
  maxDistanceHealthcare: t.maxDistanceHealthcare ?? '',
  maxDistanceEducation: t.maxDistanceEducation ?? '',
  maxDistanceRoads: t.maxDistanceRoads ?? '',
  seekingRoommate: t.seekingRoommate ?? false,
  cleanlinessLevel: t.cleanlinessLevel ?? '',
  sleepSchedule: t.sleepSchedule ?? '',
  smokingPreference: t.smokingPreference ?? '',
  petsPreference: t.petsPreference ?? '',
  preferredRoommateGender: t.preferredRoommateGender ?? '',
  dietaryPreference: t.dietaryPreference ?? '',
  preferredRoommateAgeMin: t.preferredRoommateAgeMin ?? '',
  preferredRoommateAgeMax: t.preferredRoommateAgeMax ?? '',
  drinkingPreference: t.drinkingPreference ?? '',
  workSchedule: t.workSchedule ?? '',
  guestPolicy: t.guestPolicy ?? '',
  houseSocialVibe: t.houseSocialVibe ?? '',
  identityVerified: t.identityVerified ?? false,
  incomeVerified: t.incomeVerified ?? false,
  pastLandlordReferenceVerified: t.pastLandlordReferenceVerified ?? false,
})

const SORT_ACCESSORS = {
  id: (t) => t.id,
  userId: (t) => t.userId,
  name: (t) => `${t.firstName} ${t.lastName}`.toLowerCase(),
  userEmail: (t) => t.userEmail.toLowerCase(),
  budget: (t) => Number(t.budget),
}

export default function TenantProfilesAdminPage() {
  const [page, setPage] = useState(0)
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [busyId, setBusyId] = useState(null)
  const [deletingId, setDeletingId] = useState(null)
  const [toast, setToast] = useState(null)
  const [confirmDeleteTarget, setConfirmDeleteTarget] = useState(null)

  // A single search box replaces the old per-field (ID / user ID / name / email) filters —
  // it matches against every visible tenant field at once, filtered in real time.
  const [searchTerm, setSearchTerm] = useState('')

  const [sortField, setSortField] = useState(null)
  const [sortDir, setSortDir] = useState('asc')

  const [editingTenant, setEditingTenant] = useState(null)
  const [editForm, setEditForm] = useState(null)
  const [editError, setEditError] = useState(null)
  const [editEmailInvalid, setEditEmailInvalid] = useState(false)
  const [saving, setSaving] = useState(false)
  const [editDocuments, setEditDocuments] = useState([])

  const load = useCallback(() => {
    setLoading(true)
    listTenantProfiles(page, PAGE_SIZE)
      .then(setData)
      .catch((err) => setError(apiErrorMessage(err, 'Failed to load tenants')))
      .finally(() => setLoading(false))
  }, [page])

  useEffect(load, [load])

  const filteredContent = useMemo(() => {
    if (!data) return []
    const term = searchTerm.trim().toLowerCase()
    if (!term) return data.content
    return data.content.filter((t) => {
      const haystack = [
        t.id, t.userId, `${t.firstName} ${t.lastName}`, t.userEmail, t.phone, t.budget,
        t.preferredLocationRating, t.preferredCommunityEnvironment, t.preferredSocialEnvironment,
        t.cleanlinessLevel, t.sleepSchedule, t.smokingPreference, t.petsPreference, t.dietaryPreference,
      ].filter((v) => v !== null && v !== undefined).join(' ').toLowerCase()
      return haystack.includes(term)
    })
  }, [data, searchTerm])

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

  const openEdit = (t) => {
    setEditingTenant(t)
    setEditForm(toEditFormState(t))
    setEditError(null)
    setEditEmailInvalid(false)
    setEditDocuments([])
    listGuarantorDocuments(t.id).then(setEditDocuments).catch(() => {})
  }

  const closeEdit = () => {
    setEditingTenant(null)
    setEditForm(null)
    setEditError(null)
    setEditEmailInvalid(false)
    setEditDocuments([])
  }

  const handleEditDocDelete = async (documentId) => {
    try {
      await deleteGuarantorDocument(editingTenant.id, documentId)
      setEditDocuments((docs) => docs.filter((d) => d.id !== documentId))
    } catch (err) {
      setEditError(apiErrorMessage(err, 'Failed to delete document'))
    }
  }

  const handleEditChange = (field) => (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value
    setEditForm((f) => ({ ...f, [field]: value }))
  }

  const handleEditSubmit = async (e) => {
    e.preventDefault()
    setEditError(null)

    if (!isValidEmail(editForm.email)) {
      setEditEmailInvalid(true)
      return
    }
    setEditEmailInvalid(false)

    if (Number(editForm.preferredBedroomsMin) < 1 || Number(editForm.preferredBedroomsMax) < 1) {
      setEditError('Preferred bedrooms must be at least 1 — 0 is not accepted.')
      return
    }

    setSaving(true)
    const { identityVerified, incomeVerified, pastLandlordReferenceVerified, ...preferences } = editForm
    const payload = {
      ...preferences,
      budget: Number(editForm.budget),
      preferredBedroomsMin: Number(editForm.preferredBedroomsMin),
      preferredBedroomsMax: Number(editForm.preferredBedroomsMax),
      preferredLocationRating: editForm.preferredLocationRating || null,
      preferredCommunityEnvironment: editForm.preferredCommunityEnvironment || null,
      preferredSocialEnvironment: editForm.preferredSocialEnvironment || null,
      maxDistanceHealthcare: editForm.maxDistanceHealthcare === '' ? null : Number(editForm.maxDistanceHealthcare),
      maxDistanceEducation: editForm.maxDistanceEducation === '' ? null : Number(editForm.maxDistanceEducation),
      maxDistanceRoads: editForm.maxDistanceRoads === '' ? null : Number(editForm.maxDistanceRoads),
      cleanlinessLevel: editForm.cleanlinessLevel || null,
      sleepSchedule: editForm.sleepSchedule || null,
      smokingPreference: editForm.smokingPreference || null,
      petsPreference: editForm.petsPreference || null,
      preferredRoommateGender: editForm.preferredRoommateGender || null,
      dietaryPreference: editForm.dietaryPreference || null,
      preferredRoommateAgeMin: editForm.preferredRoommateAgeMin === '' ? null : Number(editForm.preferredRoommateAgeMin),
      preferredRoommateAgeMax: editForm.preferredRoommateAgeMax === '' ? null : Number(editForm.preferredRoommateAgeMax),
      drinkingPreference: editForm.drinkingPreference || null,
      workSchedule: editForm.workSchedule || null,
      guestPolicy: editForm.guestPolicy || null,
      houseSocialVibe: editForm.houseSocialVibe || null,
    }
    try {
      await Promise.all([
        updateTenantProfile(editingTenant.id, payload),
        updateTenantVerification(editingTenant.id, { identityVerified, incomeVerified, pastLandlordReferenceVerified }),
      ])
      setToast({ type: 'success', message: 'Tenant updated successfully.' })
      closeEdit()
      load()
    } catch (err) {
      setEditError(apiErrorMessage(err, 'Failed to update tenant'))
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = (t) => {
    setConfirmDeleteTarget(t)
  }

  const confirmDelete = async () => {
    const target = confirmDeleteTarget
    setConfirmDeleteTarget(null)
    setError(null)
    setBusyId(target.id)
    try {
      await deleteTenantProfile(target.id)
      setToast({ type: 'success', message: 'Tenant deleted successfully.' })
      setDeletingId(target.id)
      setTimeout(() => {
        load()
        setDeletingId(null)
      }, 450)
    } catch (err) {
      const message = apiErrorMessage(err, 'Failed to delete tenant')
      setError(message)
      setToast({ type: 'error', message })
    } finally {
      setBusyId(null)
    }
  }

  if (!data && !error) {
    return (
      <div className="card">
        <div className="page-header"><h1>Tenants</h1></div>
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
        <h1>Tenants</h1>
      </div>

      {error && <p className="error">{error}</p>}

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      {confirmDeleteTarget && (
        <ConfirmDialog
          title="Delete tenant"
          message={`Delete the tenant profile for "${confirmDeleteTarget.firstName} ${confirmDeleteTarget.lastName}"? This cannot be undone.`}
          confirmLabel="Delete"
          danger
          onConfirm={confirmDelete}
          onCancel={() => setConfirmDeleteTarget(null)}
        />
      )}

      {editingTenant && (
        <Modal title={`Edit tenant — ${editingTenant.firstName} ${editingTenant.lastName}`} onClose={closeEdit} maxWidth="640px">
          <form onSubmit={handleEditSubmit}>
            <div className="form-grid">
              <label>
                <span>Phone No.<RequiredMark /></span>
                <input
                  value={editForm.phone}
                  onChange={(e) => setEditForm((f) => ({ ...f, phone: e.target.value.replace(/\D/g, '').slice(0, 10) }))}
                  placeholder="Enter phone no."
                  inputMode="numeric"
                  pattern="\d{10}"
                  maxLength={10}
                  title="Enter exactly 10 digits"
                  required
                />
              </label>
              <label className="field-with-popup">
                <span>Email<RequiredMark /></span>
                <input
                  type="email"
                  value={editForm.email}
                  onChange={(e) => { setEditEmailInvalid(false); handleEditChange('email')(e) }}
                  onBlur={(e) => setEditEmailInvalid(e.target.value !== '' && !isValidEmail(e.target.value))}
                  placeholder="Enter email"
                  required
                />
                {editEmailInvalid && (
                  <div className="popup-tooltip" role="alert">
                    Enter a valid email address (e.g. you@example.com).
                  </div>
                )}
              </label>
              <label>
                <span>Budget (INR)<RequiredMark /></span>
                <input type="number" min="0" step="0.01" value={editForm.budget} onChange={handleEditChange('budget')} placeholder="Enter budget" required />
              </label>
              <label>
                <span>Preferred min bedrooms<RequiredMark /></span>
                <input type="number" min="1" value={editForm.preferredBedroomsMin} onChange={handleEditChange('preferredBedroomsMin')} placeholder="Select no. of bedrooms" required />
              </label>
              <label>
                <span>Preferred max bedrooms<RequiredMark /></span>
                <input type="number" min="1" value={editForm.preferredBedroomsMax} onChange={handleEditChange('preferredBedroomsMax')} placeholder="Select no. of bedrooms" required />
              </label>
              <label>
                <span>Preferred location rating<RequiredMark /></span>
                <select value={editForm.preferredLocationRating} onChange={handleEditChange('preferredLocationRating')} required>
                  {LOCATION_RATING_OPTIONS.map((o) => (
                    <option key={o} value={o}>{o || 'Select location rating'}</option>
                  ))}
                </select>
              </label>
              <label>
                <span>Preferred community environment<RequiredMark /></span>
                <select value={editForm.preferredCommunityEnvironment} onChange={handleEditChange('preferredCommunityEnvironment')} required>
                  {COMMUNITY_ENVIRONMENT_OPTIONS.map((o) => (
                    <option key={o} value={o}>{o || 'Select preferred community environment'}</option>
                  ))}
                </select>
              </label>
              <label>
                <span>Preferred social environment<RequiredMark /></span>
                <select value={editForm.preferredSocialEnvironment} onChange={handleEditChange('preferredSocialEnvironment')} required>
                  {SOCIAL_ENVIRONMENT_OPTIONS.map((o) => (
                    <option key={o} value={o}>{o || 'Select preferred social community'}</option>
                  ))}
                </select>
              </label>
              <label>
                <span>Max distance to healthcare (km)<RequiredMark /></span>
                <input type="number" min="0" step="0.1" value={editForm.maxDistanceHealthcare} onChange={handleEditChange('maxDistanceHealthcare')} placeholder="Enter the distance to healthcare" required />
              </label>
              <label>
                <span>Max distance to education (km)<RequiredMark /></span>
                <input type="number" min="0" step="0.1" value={editForm.maxDistanceEducation} onChange={handleEditChange('maxDistanceEducation')} placeholder="Enter distance to education" required />
              </label>
              <label>
                <span>Max distance to major roads (km)<RequiredMark /></span>
                <input type="number" min="0" step="0.1" value={editForm.maxDistanceRoads} onChange={handleEditChange('maxDistanceRoads')} placeholder="Enter distance to major road" required />
              </label>
              <label className="checkbox-label">
                <input type="checkbox" checked={editForm.prefersPool} onChange={handleEditChange('prefersPool')} />
                Prefers a pool
              </label>
            </div>

            <label>Roommate matching</label>
            <div className="form-grid roommate-matching-grid">
              <label className="checkbox-label">
                <input type="checkbox" checked={editForm.seekingRoommate} onChange={handleEditChange('seekingRoommate')} />
                Looking for a roommate
              </label>

              <label>
                Preferred roommate gender
                <select value={editForm.preferredRoommateGender} onChange={handleEditChange('preferredRoommateGender')}>
                  {ROOMMATE_GENDER_OPTIONS.map((o) => (
                    <option key={o} value={o}>{o || 'No preference'}</option>
                  ))}
                </select>
              </label>
              <label>
                Preferred roommate age (min)
                <input type="number" min="18" value={editForm.preferredRoommateAgeMin} onChange={handleEditChange('preferredRoommateAgeMin')} placeholder="No preference" />
              </label>
              <label>
                Preferred roommate age (max)
                <input type="number" min="18" value={editForm.preferredRoommateAgeMax} onChange={handleEditChange('preferredRoommateAgeMax')} placeholder="No preference" />
              </label>
              <label>
                Dietary preference
                <SearchableSelect
                  value={editForm.dietaryPreference}
                  onChange={(value) => setEditForm((f) => ({ ...f, dietaryPreference: value }))}
                  options={DIETARY_PREFERENCE_OPTIONS.map((o) => ({ value: o, label: o || 'No preference' }))}
                  placeholder="No preference"
                />
              </label>

              <label>
                Cleanliness
                <select value={editForm.cleanlinessLevel} onChange={handleEditChange('cleanlinessLevel')}>
                  {CLEANLINESS_OPTIONS.map((o) => (
                    <option key={o} value={o}>{o || 'No preference'}</option>
                  ))}
                </select>
              </label>
              <label>
                Sleep schedule
                <select value={editForm.sleepSchedule} onChange={handleEditChange('sleepSchedule')}>
                  {SLEEP_SCHEDULE_OPTIONS.map((o) => (
                    <option key={o} value={o}>{o || 'No preference'}</option>
                  ))}
                </select>
              </label>
              <label>
                Smoking
                <select value={editForm.smokingPreference} onChange={handleEditChange('smokingPreference')}>
                  {SMOKING_OPTIONS.map((o) => (
                    <option key={o} value={o}>{o || 'No preference'}</option>
                  ))}
                </select>
              </label>
              <label>
                Drinking
                <select value={editForm.drinkingPreference} onChange={handleEditChange('drinkingPreference')}>
                  {DRINKING_OPTIONS.map((o) => (
                    <option key={o} value={o}>{o || 'No preference'}</option>
                  ))}
                </select>
              </label>
              <label>
                Work / study schedule
                <SearchableSelect
                  value={editForm.workSchedule}
                  onChange={(value) => setEditForm((f) => ({ ...f, workSchedule: value }))}
                  options={WORK_SCHEDULE_OPTIONS}
                  placeholder="Not specified"
                />
              </label>

              <label>
                Pets
                <select value={editForm.petsPreference} onChange={handleEditChange('petsPreference')}>
                  {PETS_OPTIONS.map((o) => (
                    <option key={o} value={o}>{o || 'No preference'}</option>
                  ))}
                </select>
              </label>
              <label>
                Guest / visitor policy
                <select value={editForm.guestPolicy} onChange={handleEditChange('guestPolicy')}>
                  {GUEST_POLICY_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              </label>
              <label>
                Social vibe / house environment
                <select value={editForm.houseSocialVibe} onChange={handleEditChange('houseSocialVibe')}>
                  {HOUSE_VIBE_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              </label>
            </div>

            <label>Verification &amp; trust</label>
            <div className="form-grid">
              <label className="checkbox-label">
                <input type="checkbox" checked={editForm.identityVerified} onChange={handleEditChange('identityVerified')} />
                Identity Verified
              </label>
              <label className="checkbox-label">
                <input type="checkbox" checked={editForm.incomeVerified} onChange={handleEditChange('incomeVerified')} />
                Income Verified
              </label>
              <label className="checkbox-label">
                <input type="checkbox" checked={editForm.pastLandlordReferenceVerified} onChange={handleEditChange('pastLandlordReferenceVerified')} />
                Landlord Reference Verified
              </label>
            </div>

            <label>Guarantor documents ({editingTenant.guarantorAttached ? 'attached' : 'none attached'})</label>
            {editDocuments.length === 0 && <p className="muted">No documents uploaded.</p>}
            {editDocuments.length > 0 && (
              <ul className="safety-review-list">
                {editDocuments.map((doc) => (
                  <li key={doc.id} className="row-actions">
                    <a href={doc.url} target="_blank" rel="noreferrer">{doc.fileName}</a>
                    <button type="button" className="secondary" onClick={() => handleEditDocDelete(doc.id)}>Remove</button>
                  </li>
                ))}
              </ul>
            )}

            {editError && <p className="error">{editError}</p>}

            <div className="form-actions">
              <button type="submit" disabled={saving}>Save changes</button>
              <button type="button" className="secondary" onClick={closeEdit} disabled={saving}>Cancel</button>
            </div>
          </form>
        </Modal>
      )}

      <div className="filters-panel">
        <label className="filters-panel-full">
          Search tenants
          <input
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by ID No., user ID, name, email, phone, budget, or preferences"
          />
        </label>
      </div>

      {data && (
        <>
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th className="sortable" onClick={() => handleSort('id')}>ID No.{sortIndicator('id')}</th>
                  <th className="sortable" onClick={() => handleSort('userId')}>User ID{sortIndicator('userId')}</th>
                  <th className="sortable" onClick={() => handleSort('name')}>Name{sortIndicator('name')}</th>
                  <th className="sortable" onClick={() => handleSort('userEmail')}>Email{sortIndicator('userEmail')}</th>
                  <th>Phone</th>
                  <th className="sortable" onClick={() => handleSort('budget')}>Budget{sortIndicator('budget')}</th>
                  <th>Verified</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading && <SkeletonTableRows columns={8} rows={PAGE_SIZE} />}
                {!loading && sortedContent.map((t) => (
                  <tr key={t.id} className={t.id === deletingId ? 'row-deleting' : ''}>
                    <td>{t.id}</td>
                    <td>{t.userId}</td>
                    <td>{t.firstName} {t.lastName}</td>
                    <td>{t.userEmail}</td>
                    <td>{t.phone || '—'}</td>
                    <td>{formatPrice(t.budget)}</td>
                    <td>
                      <span className={`badge ${verifiedCount(t) === 3 ? 'ok' : 'warn'}`}>{verifiedCount(t)}/3 verified</span>
                    </td>
                    <td>
                      <div className="row-actions">
                        <button
                          type="button"
                          className="icon-btn"
                          title="Edit"
                          aria-label={`Edit ${t.firstName} ${t.lastName}`}
                          onClick={() => openEdit(t)}
                          disabled={busyId === t.id}
                        >
                          <PencilIcon />
                        </button>
                        <button
                          type="button"
                          className="icon-btn danger"
                          title="Delete"
                          aria-label={`Delete ${t.firstName} ${t.lastName}`}
                          onClick={() => handleDelete(t)}
                          disabled={busyId === t.id}
                        >
                          <TrashIcon />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {!loading && data.content.length > 0 && filteredContent.length === 0 && (
                  <tr><td colSpan={8} className="muted center">No tenants match these filters.</td></tr>
                )}
                {!loading && data.content.length === 0 && (
                  <tr><td colSpan={8} className="muted center">No tenants yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="mobile-card-list">
            {loading && <SkeletonCardList count={PAGE_SIZE} />}
            {!loading && sortedContent.map((t) => (
              <div key={t.id} className={`record-card${t.id === deletingId ? ' row-deleting' : ''}`}>
                <div className="record-card-header">
                  <h3>{t.firstName} {t.lastName}</h3>
                </div>
                <dl className="record-card-body">
                  <div className="record-card-row"><dt>ID No.</dt><dd>{t.id}</dd></div>
                  <div className="record-card-row"><dt>User ID</dt><dd>{t.userId}</dd></div>
                  <div className="record-card-row"><dt>Email</dt><dd>{t.userEmail}</dd></div>
                  <div className="record-card-row"><dt>Phone</dt><dd>{t.phone || '—'}</dd></div>
                  <div className="record-card-row"><dt>Budget</dt><dd>{formatPrice(t.budget)}</dd></div>
                  <div className="record-card-row">
                    <dt>Verified</dt>
                    <dd><span className={`badge ${verifiedCount(t) === 3 ? 'ok' : 'warn'}`}>{verifiedCount(t)}/3</span></dd>
                  </div>
                </dl>
                <div className="record-card-actions">
                  <button
                    type="button"
                    className="icon-btn"
                    title="Edit"
                    aria-label={`Edit ${t.firstName} ${t.lastName}`}
                    onClick={() => openEdit(t)}
                    disabled={busyId === t.id}
                  >
                    <PencilIcon />
                  </button>
                  <button
                    type="button"
                    className="icon-btn danger"
                    title="Delete"
                    aria-label={`Delete ${t.firstName} ${t.lastName}`}
                    onClick={() => handleDelete(t)}
                    disabled={busyId === t.id}
                  >
                    <TrashIcon />
                  </button>
                </div>
              </div>
            ))}
            {!loading && data.content.length > 0 && filteredContent.length === 0 && (
              <p className="muted center">No tenants match these filters.</p>
            )}
            {!loading && data.content.length === 0 && (
              <p className="muted center">No tenants yet.</p>
            )}
          </div>

          <div className="pagination">
            <button className="tenants-btn" disabled={loading || data.page === 0} onClick={() => setPage(page - 1)}>Previous</button>
            <span className="muted">
              Page {data.page + 1} of {Math.max(data.totalPages, 1)} ({data.totalElements} tenants)
            </span>
            <button className="tenants-btn" disabled={loading || data.last} onClick={() => setPage(page + 1)}>Next</button>
          </div>
        </>
      )}
    </div>
  )
}
