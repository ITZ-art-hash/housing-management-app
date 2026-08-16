import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getMyTenantProfile, saveMyTenantProfile } from '../api/tenants.js'
import { listGuarantorDocuments, addGuarantorDocument, deleteGuarantorDocument } from '../api/guarantorDocuments.js'
import { uploadDocumentToCloudinary } from '../api/cloudinary.js'
import { apiErrorMessage } from '../api/errors.js'
import RequiredMark from '../components/RequiredMark.jsx'
import GuarantorDocumentUploader from '../components/GuarantorDocumentUploader.jsx'
import ConfirmDialog from '../components/ConfirmDialog.jsx'
import Toast from '../components/Toast.jsx'
import SearchableSelect from '../components/SearchableSelect.jsx'
import { TENANT_ONBOARDING_PREFILL_KEY } from '../constants/onboarding.js'

const VERIFICATION_BADGES = [
  { key: 'identityVerified', label: 'Identity Verified' },
  { key: 'incomeVerified', label: 'Income Verified' },
  { key: 'pastLandlordReferenceVerified', label: 'Landlord Reference Verified' },
  { key: 'guarantorAttached', label: 'Guarantor Attached' },
]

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

const readOnboardingPrefill = () => {
  try {
    const raw = localStorage.getItem(TENANT_ONBOARDING_PREFILL_KEY)
    if (!raw) return null
    localStorage.removeItem(TENANT_ONBOARDING_PREFILL_KEY)
    return JSON.parse(raw)
  } catch {
    return null
  }
}

const emptyForm = {
  phone: '',
  email: '',
  budget: '',
  moveInDate: '',
  preferredBedroomsMin: '',
  preferredBedroomsMax: '',
  prefersPool: false,
  preferredLocationRating: '',
  preferredCommunityEnvironment: '',
  preferredSocialEnvironment: '',
  maxDistanceHealthcare: '',
  maxDistanceEducation: '',
  maxDistanceRoads: '',
  seekingRoommate: false,
  cleanlinessLevel: '',
  sleepSchedule: '',
  smokingPreference: '',
  petsPreference: '',
  preferredRoommateGender: '',
  dietaryPreference: '',
  preferredRoommateAgeMin: '',
  preferredRoommateAgeMax: '',
  drinkingPreference: '',
  workSchedule: '',
  guestPolicy: '',
  houseSocialVibe: '',
}

const toFormState = (profile) => ({
  phone: profile.phone ?? '',
  email: profile.email ?? '',
  budget: profile.budget,
  moveInDate: profile.moveInDate ?? '',
  preferredBedroomsMin: profile.preferredBedroomsMin,
  preferredBedroomsMax: profile.preferredBedroomsMax,
  prefersPool: profile.prefersPool,
  preferredLocationRating: profile.preferredLocationRating ?? '',
  preferredCommunityEnvironment: profile.preferredCommunityEnvironment ?? '',
  preferredSocialEnvironment: profile.preferredSocialEnvironment ?? '',
  maxDistanceHealthcare: profile.maxDistanceHealthcare ?? '',
  maxDistanceEducation: profile.maxDistanceEducation ?? '',
  maxDistanceRoads: profile.maxDistanceRoads ?? '',
  seekingRoommate: profile.seekingRoommate ?? false,
  cleanlinessLevel: profile.cleanlinessLevel ?? '',
  sleepSchedule: profile.sleepSchedule ?? '',
  smokingPreference: profile.smokingPreference ?? '',
  petsPreference: profile.petsPreference ?? '',
  preferredRoommateGender: profile.preferredRoommateGender ?? '',
  dietaryPreference: profile.dietaryPreference ?? '',
  preferredRoommateAgeMin: profile.preferredRoommateAgeMin ?? '',
  preferredRoommateAgeMax: profile.preferredRoommateAgeMax ?? '',
  drinkingPreference: profile.drinkingPreference ?? '',
  workSchedule: profile.workSchedule ?? '',
  guestPolicy: profile.guestPolicy ?? '',
  houseSocialVibe: profile.houseSocialVibe ?? '',
})

export default function TenantProfilePage() {
  const [profileId, setProfileId] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [verification, setVerification] = useState(null)
  const [documents, setDocuments] = useState([])
  const [docUploading, setDocUploading] = useState(false)
  const [docError, setDocError] = useState(null)
  const [confirmDeleteDocId, setConfirmDeleteDocId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [emailInvalid, setEmailInvalid] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    getMyTenantProfile()
      .then((profile) => {
        setProfileId(profile.id)
        setForm(toFormState(profile))
        setVerification({
          identityVerified: profile.identityVerified,
          incomeVerified: profile.incomeVerified,
          pastLandlordReferenceVerified: profile.pastLandlordReferenceVerified,
          guarantorAttached: profile.guarantorAttached,
        })
        return listGuarantorDocuments(profile.id)
      })
      .then((docs) => docs && setDocuments(docs))
      .catch(() => {
        // No profile yet — a brand-new tenant. Pick up whatever they already told us at
        // registration (budget / move-in date / roommate preference) instead of making them
        // retype it.
        const prefill = readOnboardingPrefill()
        if (prefill) {
          setForm((f) => ({
            ...f,
            budget: prefill.budget ?? f.budget,
            moveInDate: prefill.moveInDate ?? f.moveInDate,
            seekingRoommate: prefill.seekingRoommate ?? f.seekingRoommate,
          }))
        }
      })
      .finally(() => setLoading(false))
  }, [])

  const handleDocumentFilesSelected = async (files) => {
    if (files.length === 0 || !profileId) return
    setDocUploading(true)
    setDocError(null)
    try {
      for (const file of files) {
        const { url, publicId } = await uploadDocumentToCloudinary(file, 'guarantor_documents')
        const doc = await addGuarantorDocument(profileId, { fileName: file.name, url, publicId })
        setDocuments((docs) => [doc, ...docs])
      }
      setVerification((v) => ({ ...v, guarantorAttached: true }))
    } catch (err) {
      setDocError(apiErrorMessage(err, 'Failed to upload document'))
    } finally {
      setDocUploading(false)
    }
  }

  const handleDocumentDelete = async (documentId) => {
    setDocError(null)
    try {
      await deleteGuarantorDocument(profileId, documentId)
      setDocuments((docs) => {
        const remaining = docs.filter((d) => d.id !== documentId)
        setVerification((v) => ({ ...v, guarantorAttached: remaining.length > 0 }))
        return remaining
      })
    } catch (err) {
      setDocError(apiErrorMessage(err, 'Failed to delete document'))
    }
  }

  const confirmDocumentDelete = async () => {
    const documentId = confirmDeleteDocId
    setConfirmDeleteDocId(null)
    await handleDocumentDelete(documentId)
  }

  const handleChange = (field) => (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value
    setForm((f) => ({ ...f, [field]: value }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(null)
    setSaved(false)

    if (!isValidEmail(form.email)) {
      setEmailInvalid(true)
      return
    }
    setEmailInvalid(false)

    if (Number(form.preferredBedroomsMin) < 1 || Number(form.preferredBedroomsMax) < 1) {
      setError('Preferred bedrooms must be at least 1 — 0 is not accepted.')
      return
    }

    if (profileId && documents.length === 0) {
      setError('Please upload at least one guarantor document before saving your profile.')
      return
    }

    setSaving(true)
    // When the user isn't looking for a roommate, the whole "Roommate matching" section is
    // hidden — so its fields are omitted from the submitted payload too (null) rather than
    // sending along whatever was last entered there (possibly stale, from before they
    // unchecked the box). The in-page form state itself is left untouched, so re-checking the
    // box brings the same values right back instead of forcing the user to re-enter them.
    const roommatePreferences = form.seekingRoommate
      ? {
          preferredRoommateGender: form.preferredRoommateGender || null,
          dietaryPreference: form.dietaryPreference || null,
          preferredRoommateAgeMin: form.preferredRoommateAgeMin === '' ? null : Number(form.preferredRoommateAgeMin),
          preferredRoommateAgeMax: form.preferredRoommateAgeMax === '' ? null : Number(form.preferredRoommateAgeMax),
          cleanlinessLevel: form.cleanlinessLevel || null,
          sleepSchedule: form.sleepSchedule || null,
          smokingPreference: form.smokingPreference || null,
          drinkingPreference: form.drinkingPreference || null,
          workSchedule: form.workSchedule || null,
          petsPreference: form.petsPreference || null,
          guestPolicy: form.guestPolicy || null,
          houseSocialVibe: form.houseSocialVibe || null,
        }
      : {
          preferredRoommateGender: null,
          dietaryPreference: null,
          preferredRoommateAgeMin: null,
          preferredRoommateAgeMax: null,
          cleanlinessLevel: null,
          sleepSchedule: null,
          smokingPreference: null,
          drinkingPreference: null,
          workSchedule: null,
          petsPreference: null,
          guestPolicy: null,
          houseSocialVibe: null,
        }
    const payload = {
      ...form,
      budget: Number(form.budget),
      moveInDate: form.moveInDate === '' ? null : form.moveInDate,
      preferredBedroomsMin: Number(form.preferredBedroomsMin),
      preferredBedroomsMax: Number(form.preferredBedroomsMax),
      preferredLocationRating: form.preferredLocationRating || null,
      preferredCommunityEnvironment: form.preferredCommunityEnvironment || null,
      preferredSocialEnvironment: form.preferredSocialEnvironment || null,
      maxDistanceHealthcare: form.maxDistanceHealthcare === '' ? null : Number(form.maxDistanceHealthcare),
      maxDistanceEducation: form.maxDistanceEducation === '' ? null : Number(form.maxDistanceEducation),
      maxDistanceRoads: form.maxDistanceRoads === '' ? null : Number(form.maxDistanceRoads),
      ...roommatePreferences,
    }
    try {
      const saved = await saveMyTenantProfile(payload)
      setProfileId(saved.id)
      setSaved(true)
    } catch (err) {
      setError(apiErrorMessage(err, 'Failed to save tenant profile'))
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <p className="muted center">Loading…</p>

  const isFormValid =
    /^\d{10}$/.test(form.phone) &&
    isValidEmail(form.email) &&
    form.budget !== '' &&
    form.preferredBedroomsMin !== '' && Number(form.preferredBedroomsMin) >= 1 &&
    form.preferredBedroomsMax !== '' && Number(form.preferredBedroomsMax) >= 1 &&
    form.preferredLocationRating !== '' &&
    form.preferredCommunityEnvironment !== '' &&
    form.preferredSocialEnvironment !== '' &&
    form.maxDistanceHealthcare !== '' &&
    form.maxDistanceEducation !== '' &&
    form.maxDistanceRoads !== '' &&
    (!profileId || documents.length > 0)

  return (
    <div className="card">
      <div className="page-header">
        <h1>Tenant Profile</h1>
      </div>
      <p className="muted profile-intro">Tell us what you're looking for so we can find your best-matched properties.</p>

      {saved && <Toast message="Tenant profile saved." type="success" onClose={() => setSaved(false)} />}

      {verification && (
        <div className="chips">
          {VERIFICATION_BADGES.map(({ key, label }) => (
            <span key={key} className={`badge ${verification[key] ? 'ok' : 'warn'}`}>
              {verification[key] ? '✓' : '—'} {label}
            </span>
          ))}
        </div>
      )}

      <form id="tenant-profile-form" onSubmit={handleSubmit}>
        <div className="form-grid">
          {profileId && (
            <label>
              ID No.
              <input value={profileId} disabled />
            </label>
          )}
          <label>
            <span>Phone No.<RequiredMark /></span>
            <input
              value={form.phone}
              onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value.replace(/\D/g, '').slice(0, 10) }))}
              placeholder="Enter phone no."
              inputMode="numeric"
              pattern="\d{10}"
              maxLength={10}
              title="Enter exactly 10 digits"
              required
            />
          </label>
          <label>
            <span>Email<RequiredMark /></span>
            <input
              type="email"
              value={form.email}
              onChange={(e) => { setEmailInvalid(false); handleChange('email')(e) }}
              onBlur={(e) => setEmailInvalid(e.target.value !== '' && !isValidEmail(e.target.value))}
              placeholder="Enter email"
              required
            />
            {emailInvalid && (
              <p className="field-error" role="alert">Enter a valid email address (e.g. you@example.com).</p>
            )}
          </label>
          <label>
            <span>Budget (INR)<RequiredMark /></span>
            <input type="number" min="0" step="0.01" value={form.budget} onChange={handleChange('budget')} placeholder="Enter budget" required />
          </label>
          <label>
            Move-in date
            <input type="date" value={form.moveInDate} onChange={handleChange('moveInDate')} />
          </label>
          <label>
            <span>Preferred min bedrooms<RequiredMark /></span>
            <input type="number" min="1" value={form.preferredBedroomsMin} onChange={handleChange('preferredBedroomsMin')} placeholder="Select no. of bedrooms" required />
          </label>
          <label>
            <span>Preferred max bedrooms<RequiredMark /></span>
            <input type="number" min="1" value={form.preferredBedroomsMax} onChange={handleChange('preferredBedroomsMax')} placeholder="Select no. of bedrooms" required />
          </label>
          <label>
            <span>Preferred location rating<RequiredMark /></span>
            <select value={form.preferredLocationRating} onChange={handleChange('preferredLocationRating')} required>
              {LOCATION_RATING_OPTIONS.map((o) => (
                <option key={o} value={o}>{o || 'Select location rating'}</option>
              ))}
            </select>
          </label>
          <label>
            <span>Preferred community environment<RequiredMark /></span>
            <select value={form.preferredCommunityEnvironment} onChange={handleChange('preferredCommunityEnvironment')} required>
              {COMMUNITY_ENVIRONMENT_OPTIONS.map((o) => (
                <option key={o} value={o}>{o || 'Select preferred community environment'}</option>
              ))}
            </select>
          </label>
          <label>
            <span>Preferred social environment<RequiredMark /></span>
            <select value={form.preferredSocialEnvironment} onChange={handleChange('preferredSocialEnvironment')} required>
              {SOCIAL_ENVIRONMENT_OPTIONS.map((o) => (
                <option key={o} value={o}>{o || 'Select preferred social community'}</option>
              ))}
            </select>
          </label>
          <label>
            <span>Max distance to healthcare (km)<RequiredMark /></span>
            <input type="number" min="0" step="0.1" value={form.maxDistanceHealthcare} onChange={handleChange('maxDistanceHealthcare')} placeholder="Enter the distance to healthcare" required />
          </label>
          <label>
            <span>Max distance to education (km)<RequiredMark /></span>
            <input type="number" min="0" step="0.1" value={form.maxDistanceEducation} onChange={handleChange('maxDistanceEducation')} placeholder="Enter distance to education" required />
          </label>
          <label>
            <span>Max distance to major roads (km)<RequiredMark /></span>
            <input type="number" min="0" step="0.1" value={form.maxDistanceRoads} onChange={handleChange('maxDistanceRoads')} placeholder="Enter distance to major road" required />
          </label>
          <label className="checkbox-label">
            <input type="checkbox" checked={form.prefersPool} onChange={handleChange('prefersPool')} />
            Prefers a pool
          </label>
          <label className="checkbox-label">
            <input type="checkbox" checked={form.seekingRoommate} onChange={handleChange('seekingRoommate')} />
            I'm looking for a roommate
          </label>
        </div>

        {form.seekingRoommate && (
          <div className="roommate-matching-section">
            <hr className="section-divider tenant-profile-divider" />
            <label className="section-label"><strong>Roommate matching (optional)</strong></label>
            <div className="form-grid roommate-matching-grid">
              <label>
                Preferred roommate gender
                <select value={form.preferredRoommateGender} onChange={handleChange('preferredRoommateGender')}>
                  {ROOMMATE_GENDER_OPTIONS.map((o) => (
                    <option key={o} value={o}>{o || 'No preference'}</option>
                  ))}
                </select>
              </label>
              <label>
                Preferred roommate age (min)
                <input type="number" min="18" value={form.preferredRoommateAgeMin} onChange={handleChange('preferredRoommateAgeMin')} placeholder="No preference" />
              </label>
              <label>
                Preferred roommate age (max)
                <input type="number" min="18" value={form.preferredRoommateAgeMax} onChange={handleChange('preferredRoommateAgeMax')} placeholder="No preference" />
              </label>
              <label>
                Dietary preference
                <SearchableSelect
                  value={form.dietaryPreference}
                  onChange={(value) => setForm((f) => ({ ...f, dietaryPreference: value }))}
                  options={DIETARY_PREFERENCE_OPTIONS.map((o) => ({ value: o, label: o || 'No preference' }))}
                  placeholder="No preference"
                />
              </label>

              <label>
                Cleanliness
                <select value={form.cleanlinessLevel} onChange={handleChange('cleanlinessLevel')}>
                  {CLEANLINESS_OPTIONS.map((o) => (
                    <option key={o} value={o}>{o || 'No preference'}</option>
                  ))}
                </select>
              </label>
              <label>
                Sleep schedule
                <select value={form.sleepSchedule} onChange={handleChange('sleepSchedule')}>
                  {SLEEP_SCHEDULE_OPTIONS.map((o) => (
                    <option key={o} value={o}>{o || 'No preference'}</option>
                  ))}
                </select>
              </label>
              <label>
                Smoking
                <select value={form.smokingPreference} onChange={handleChange('smokingPreference')}>
                  {SMOKING_OPTIONS.map((o) => (
                    <option key={o} value={o}>{o || 'No preference'}</option>
                  ))}
                </select>
              </label>
              <label>
                Drinking
                <select value={form.drinkingPreference} onChange={handleChange('drinkingPreference')}>
                  {DRINKING_OPTIONS.map((o) => (
                    <option key={o} value={o}>{o || 'No preference'}</option>
                  ))}
                </select>
              </label>
              <label>
                Work / study schedule
                <SearchableSelect
                  value={form.workSchedule}
                  onChange={(value) => setForm((f) => ({ ...f, workSchedule: value }))}
                  options={WORK_SCHEDULE_OPTIONS}
                  placeholder="Not specified"
                />
              </label>

              <label>
                Pets
                <select value={form.petsPreference} onChange={handleChange('petsPreference')}>
                  {PETS_OPTIONS.map((o) => (
                    <option key={o} value={o}>{o || 'No preference'}</option>
                  ))}
                </select>
              </label>
              <label>
                Guest / visitor policy
                <select value={form.guestPolicy} onChange={handleChange('guestPolicy')}>
                  {GUEST_POLICY_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              </label>
              <label>
                Social vibe / house environment
                <select value={form.houseSocialVibe} onChange={handleChange('houseSocialVibe')}>
                  {HOUSE_VIBE_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              </label>
            </div>
          </div>
        )}
        <hr className="section-divider tenant-profile-divider" />
      </form>

      {profileId && (
        <>
          <h3>Guarantor documents<RequiredMark /></h3>
          <div className="card profile-section">
            <p className="muted">
              Attach at least one guarantor document (e.g. a parent/sponsor letter) — this is required
              before your profile can be saved.
            </p>

            {docError && <p className="error">{docError}</p>}

            <GuarantorDocumentUploader
              documents={documents}
              uploading={docUploading}
              onFilesSelected={handleDocumentFilesSelected}
              onRemove={(documentId) => setConfirmDeleteDocId(documentId)}
            />
          </div>
        </>
      )}

      {confirmDeleteDocId && (
        <ConfirmDialog
          title="Delete Document"
          message="Are you sure you want to delete this guarantor document? This action cannot be undone."
          confirmLabel="Delete"
          danger
          onConfirm={confirmDocumentDelete}
          onCancel={() => setConfirmDeleteDocId(null)}
        />
      )}

      {error && <p className="error">{error}</p>}

      <div className="form-actions">
        <button type="submit" form="tenant-profile-form" className="tenant-profile-btn" disabled={saving || !isFormValid}>Save profile</button>
        <button type="button" className="secondary tenant-profile-btn view-matches-btn" onClick={() => navigate('/matches')} disabled={saving}>
          View my matches
        </button>
        {form.seekingRoommate && (
          <button type="button" className="secondary tenant-profile-btn" onClick={() => navigate('/roommates')} disabled={saving}>
            View roommate matches
          </button>
        )}
        <button type="button" className="secondary tenant-profile-btn" onClick={() => navigate('/personality-test')} disabled={saving}>
          Take personality test
        </button>
      </div>
    </div>
  )
}
