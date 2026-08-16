import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext.jsx'
import { apiErrorMessage } from '../api/errors.js'
import { uploadDocumentToCloudinary } from '../api/cloudinary.js'
import AuthLayout from '../components/AuthLayout.jsx'
import PasswordInput from '../components/PasswordInput.jsx'
import RequiredMark from '../components/RequiredMark.jsx'
import PasswordStrengthMeter, { isPasswordStrong } from '../components/PasswordStrengthMeter.jsx'
import { MailIcon, LockIcon, UserIcon, BuildingIcon, SearchIcon } from '../components/icons.jsx'
import { TENANT_ONBOARDING_PREFILL_KEY } from '../constants/onboarding.js'

const ID_PROOF_OPTIONS = ['AADHAR', 'PAN', 'DRIVING_LICENSE']

const EMPTY = {
  role: '', // 'RENTER' | 'TENANT' — chosen first, gates the rest of the form
  firstName: '', lastName: '', email: '', phone: '',
  password: '', confirmPassword: '', reenterPassword: '',
  // Renter-only
  idProofType: 'AADHAR', idProofFile: null, agreedToTerms: false,
  // Tenant-only — NOT sent to the register endpoint (TenantProfile doesn't exist until they
  // complete /tenant-profile). Stashed to localStorage at submit time and picked up there so
  // the tenant doesn't have to re-type what they already told us here. See TenantProfilePage's
  // TENANT_ONBOARDING_PREFILL_KEY handling.
  budget: '', moveInDate: '', wantsToShare: 'true',
}

export default function RegisterPage() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState(EMPTY)
  const [touched, setTouched] = useState({})
  const [error, setError] = useState(null)
  const [idProofError, setIdProofError] = useState(null)
  const [uploadingIdProof, setUploadingIdProof] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value })
  const markTouched = (field) => () => setTouched((t) => ({ ...t, [field]: true }))

  const passwordStrong = isPasswordStrong(form.password)
  const confirmMatches = form.confirmPassword !== '' && form.confirmPassword === form.password
  const reenterMatches = form.reenterPassword !== '' && form.reenterPassword === form.password

  const renterFieldsValid = form.role !== 'RENTER' || (form.idProofFile && form.agreedToTerms)
  const tenantFieldsValid = form.role !== 'TENANT' || (form.budget !== '' && Number(form.budget) > 0)

  const isFormValid =
    form.role !== '' && passwordStrong && confirmMatches && reenterMatches && renterFieldsValid && tenantFieldsValid

  const handleIdProofFile = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setIdProofError(null)
    setUploadingIdProof(true)
    try {
      const { url } = await uploadDocumentToCloudinary(file, 'id_proofs')
      setForm((f) => ({ ...f, idProofFile: { name: file.name, url } }))
    } catch (err) {
      setIdProofError(err.message || 'Failed to upload ID proof')
    } finally {
      setUploadingIdProof(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(null)
    if (!isFormValid) return
    setSubmitting(true)
    try {
      const payload = {
        firstName: form.firstName,
        lastName: form.lastName,
        email: form.email,
        phone: form.phone,
        password: form.password,
        role: form.role,
      }
      if (form.role === 'RENTER') {
        payload.idProofType = form.idProofType
        payload.idProofUrl = form.idProofFile.url
        payload.agreedToTerms = form.agreedToTerms
      }
      await register(payload)

      if (form.role === 'TENANT') {
        localStorage.setItem(TENANT_ONBOARDING_PREFILL_KEY, JSON.stringify({
          budget: form.budget,
          moveInDate: form.moveInDate || null,
          seekingRoommate: form.wantsToShare === 'true',
        }))
      }

      navigate('/login', { state: { message: 'Account created — you can sign in now.' } })
    } catch (err) {
      setError(apiErrorMessage(err, 'Registration failed'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout title="Create Account">
      {form.role === '' ? (
        <div className="role-select-grid">
          <button type="button" className="role-select-card" onClick={() => setForm((f) => ({ ...f, role: 'RENTER' }))}>
            <BuildingIcon width={28} height={28} />
            <h3>I want to RENT OUT properties</h3>
            <p className="muted">List and manage your properties as a Renter.</p>
          </button>
          <button type="button" className="role-select-card" onClick={() => setForm((f) => ({ ...f, role: 'TENANT' }))}>
            <SearchIcon width={28} height={28} />
            <h3>I want to FIND a property</h3>
            <p className="muted">Search, match, and rent as a Tenant.</p>
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="auth-form">
          <div className="role-selected-banner">
            <span>Registering as <strong>{form.role === 'RENTER' ? 'Renter' : 'Tenant'}</strong></span>
            <button type="button" className="secondary" onClick={() => setForm(EMPTY)}>Change</button>
          </div>

          <label>
            <span>First name<RequiredMark /></span>
            <div className="input-icon-field">
              <UserIcon className="input-icon" />
              <input value={form.firstName} onChange={set('firstName')} placeholder="Jane" required minLength={2} autoFocus />
            </div>
          </label>
          <label>
            <span>Last name<RequiredMark /></span>
            <div className="input-icon-field">
              <UserIcon className="input-icon" />
              <input value={form.lastName} onChange={set('lastName')} placeholder="Doe" required minLength={2} />
            </div>
          </label>
          <label>
            <span>Email<RequiredMark /></span>
            <div className="input-icon-field">
              <MailIcon className="input-icon" />
              <input
                type="email"
                value={form.email}
                onChange={set('email')}
                placeholder="you@example.com"
                pattern="[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$"
                title="Enter a valid email address (e.g. you@example.com)"
                required
              />
            </div>
            {error && <p className="field-error" role="alert">{error}</p>}
          </label>
          <label>
            <span>Phone No.<RequiredMark /></span>
            <input
              value={form.phone}
              onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value.replace(/\D/g, '').slice(0, 10) }))}
              placeholder="10-digit phone no."
              inputMode="numeric"
              pattern="\d{10}"
              maxLength={10}
              title="Enter exactly 10 digits"
              required
            />
          </label>

          {form.role === 'RENTER' && (
            <div className="card profile-section role-fields-section">
              <h3>Renter verification</h3>
              <p className="muted">
                Admins verify your ID proof before you can post properties — you can fill out your
                profile in the meantime, but listings stay disabled until verification completes.
              </p>
              <label>
                ID proof type<RequiredMark />
                <select value={form.idProofType} onChange={set('idProofType')}>
                  {ID_PROOF_OPTIONS.map((o) => (
                    <option key={o} value={o}>{o.replaceAll('_', ' ')}</option>
                  ))}
                </select>
              </label>
              <label>
                <span>Upload ID proof<RequiredMark /></span>
                <input type="file" accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf" onChange={handleIdProofFile} disabled={uploadingIdProof} />
                {uploadingIdProof && <p className="muted">Uploading…</p>}
                {form.idProofFile && <p className="success">Uploaded: {form.idProofFile.name}</p>}
                {idProofError && <p className="field-error" role="alert">{idProofError}</p>}
              </label>
              <label className="checkbox-label">
                <input type="checkbox" checked={form.agreedToTerms} onChange={(e) => setForm((f) => ({ ...f, agreedToTerms: e.target.checked }))} />
                I agree to the Renter Terms of Service (accurate listings, timely inquiry responses, no discriminatory criteria)
              </label>
            </div>
          )}

          {form.role === 'TENANT' && (
            <div className="card profile-section role-fields-section">
              <h3>Tell us what you're looking for</h3>
              <p className="muted">
                You'll set full search preferences (location, bedrooms, lifestyle) and take the
                personality compatibility test after registering — this is just a head start.
              </p>
              <label>
                <span>Budget (INR/month)<RequiredMark /></span>
                <input type="number" min="1" value={form.budget} onChange={set('budget')} placeholder="e.g. 25000" required />
              </label>
              <label>
                Move-in date
                <input type="date" value={form.moveInDate} onChange={set('moveInDate')} />
              </label>
              <label>
                Roommate preference
                <select value={form.wantsToShare} onChange={set('wantsToShare')}>
                  <option value="true">I want to share a property and split costs</option>
                  <option value="false">I'll cover the entire amount alone</option>
                </select>
              </label>
            </div>
          )}

          <label>
            <span>Password<RequiredMark /></span>
            <div className="input-icon-field">
              <LockIcon className="input-icon" />
              <PasswordInput
                value={form.password}
                onChange={set('password')}
                onBlur={markTouched('password')}
                required
                minLength={8}
                placeholder="8+ chars, upper, lower, digit, symbol"
              />
            </div>
            <PasswordStrengthMeter password={form.password} />
            {touched.password && form.password !== '' && !passwordStrong && (
              <p className="field-error" role="alert">
                Password must be 8+ characters and include an uppercase letter, lowercase letter, digit, and symbol.
              </p>
            )}
          </label>
          <label>
            <span>Confirm password<RequiredMark /></span>
            <div className="input-icon-field">
              <LockIcon className="input-icon" />
              <PasswordInput
                value={form.confirmPassword}
                onChange={set('confirmPassword')}
                onBlur={markTouched('confirmPassword')}
                required
                placeholder="Re-enter your password"
              />
            </div>
            {touched.confirmPassword && form.confirmPassword !== '' && !confirmMatches && (
              <p className="field-error" role="alert">Passwords do not match.</p>
            )}
          </label>
          <label>
            <span>Re-enter password<RequiredMark /></span>
            <div className="input-icon-field">
              <LockIcon className="input-icon" />
              <PasswordInput
                value={form.reenterPassword}
                onChange={set('reenterPassword')}
                onBlur={markTouched('reenterPassword')}
                required
                placeholder="Re-enter your password once more"
              />
            </div>
            {touched.reenterPassword && form.reenterPassword !== '' && !reenterMatches && (
              <p className="field-error" role="alert">Passwords do not match.</p>
            )}
          </label>
          <button type="submit" className="auth-submit" disabled={submitting || !isFormValid}>
            {submitting ? 'Creating…' : 'Register'}
          </button>
        </form>
      )}
      <p className="auth-switch">
        Already have an account? <Link to="/login">Sign in</Link>
      </p>
    </AuthLayout>
  )
}
