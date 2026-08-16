import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getMyProfile, updateMyProfile, changeMyPassword } from '../api/profile.js'
import { getMyTenantProfile } from '../api/tenants.js'
import { apiErrorMessage } from '../api/errors.js'
import { formatDate } from '../utils/format.js'
import PasswordInput from '../components/PasswordInput.jsx'
import RequiredMark from '../components/RequiredMark.jsx'

const EMAIL_PATTERN = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/
const isValidEmail = (value) => EMAIL_PATTERN.test(value)

const GENDER_OPTIONS = [
  { value: 'NOT_SPECIFIED', label: 'Not specified' },
  { value: 'MALE', label: 'Male' },
  { value: 'FEMALE', label: 'Female' },
  { value: 'OTHER', label: 'Other' },
]

export default function ProfilePage() {
  const [profile, setProfile] = useState(null)
  const [profileForm, setProfileForm] = useState({ firstName: '', lastName: '', email: '', phone: '', address: '', gender: 'NOT_SPECIFIED' })
  const [profileError, setProfileError] = useState(null)
  const [profileSaved, setProfileSaved] = useState(false)
  const [savingProfile, setSavingProfile] = useState(false)
  const [emailInvalid, setEmailInvalid] = useState(false)

  const [tenantProfile, setTenantProfile] = useState(null)
  const [tenantProfileMissing, setTenantProfileMissing] = useState(false)

  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' })
  const [passwordError, setPasswordError] = useState(null)
  const [passwordSaved, setPasswordSaved] = useState(false)
  const [changingPassword, setChangingPassword] = useState(false)

  useEffect(() => {
    getMyProfile().then((p) => {
      setProfile(p)
      setProfileForm({
        firstName: p.firstName,
        lastName: p.lastName,
        email: p.email,
        phone: p.phone ?? '',
        address: p.address ?? '',
        gender: p.gender ?? 'NOT_SPECIFIED',
      })
    })

    getMyTenantProfile()
      .then(setTenantProfile)
      .catch((err) => {
        if (err?.response?.status === 404) setTenantProfileMissing(true)
      })
  }, [])

  const handleProfileChange = (field) => (e) => {
    setProfileForm((f) => ({ ...f, [field]: e.target.value }))
  }

  const handleProfileSubmit = async (e) => {
    e.preventDefault()
    setProfileError(null)
    setProfileSaved(false)

    if (!isValidEmail(profileForm.email)) {
      setEmailInvalid(true)
      return
    }
    setEmailInvalid(false)

    setSavingProfile(true)
    try {
      const updated = await updateMyProfile(profileForm)
      setProfile(updated)
      setProfileSaved(true)
    } catch (err) {
      setProfileError(apiErrorMessage(err, 'Failed to update profile'))
    } finally {
      setSavingProfile(false)
    }
  }

  const handlePasswordChange = (field) => (e) => {
    setPasswordForm((f) => ({ ...f, [field]: e.target.value }))
  }

  const handlePasswordSubmit = async (e) => {
    e.preventDefault()
    setPasswordError(null)
    setPasswordSaved(false)

    if (passwordForm.newPassword !== passwordForm.confirmPassword) return

    setChangingPassword(true)
    try {
      await changeMyPassword({
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      })
      setPasswordSaved(true)
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' })
    } catch (err) {
      setPasswordError(apiErrorMessage(err, 'Failed to change password'))
    } finally {
      setChangingPassword(false)
    }
  }

  if (!profile) return <p className="muted center">Loading…</p>

  return (
    <div className="card">
      <div className="page-header">
        <h1>My Profile</h1>
      </div>

      <h3 className="profile-basic-info">Basic info</h3>
      <form onSubmit={handleProfileSubmit}>
        <div className="form-grid">
          <label>
            <span>First name<RequiredMark /></span>
            <input value={profileForm.firstName} onChange={handleProfileChange('firstName')} placeholder="Enter first name" required />
          </label>
          <label>
            <span>Last name<RequiredMark /></span>
            <input value={profileForm.lastName} onChange={handleProfileChange('lastName')} placeholder="Enter last name" required />
          </label>
          <label>
            <span>Email<RequiredMark /></span>
            <input
              type="email"
              value={profileForm.email}
              onChange={(e) => { setEmailInvalid(false); handleProfileChange('email')(e) }}
              onBlur={(e) => setEmailInvalid(e.target.value !== '' && !isValidEmail(e.target.value))}
              placeholder="Enter email"
              required
            />
            {emailInvalid && (
              <p className="field-error" role="alert">Enter a valid email address (e.g. you@example.com).</p>
            )}
          </label>
          <label>
            <span>Phone No.<RequiredMark /></span>
            <input
              value={profileForm.phone}
              onChange={(e) => setProfileForm((f) => ({ ...f, phone: e.target.value.replace(/\D/g, '').slice(0, 10) }))}
              placeholder="Enter phone no."
              inputMode="numeric"
              pattern="\d{10}"
              maxLength={10}
              title="Enter exactly 10 digits"
              required
            />
          </label>
          <label>
            Gender
            <select value={profileForm.gender} onChange={handleProfileChange('gender')}>
              {GENDER_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </label>
          <label>
            Role
            <input value={profile.role === 'ROLE_ADMIN' ? 'Administrator' : 'User'} disabled />
          </label>
        </div>
        <label>
          <span>Address<RequiredMark /></span>
          <textarea rows={4} value={profileForm.address} onChange={handleProfileChange('address')} placeholder="Enter the address" required />
        </label>
        {profileError && <p className="error">{profileError}</p>}
        {profileSaved && <p className="success">Profile updated.</p>}
        <div className="form-actions member-since-row">
          <p className="muted">Member since {formatDate(profile.createdDate)}</p>
          <button type="submit" className="profile-page-btn" disabled={savingProfile}>Save changes</button>
        </div>
      </form>

      <hr className="section-divider" />

      <div className="card profile-section">
        <h3>Tenant preferences</h3>
        {tenantProfile && (
          <>
            <div className="chips">
              <span className={`badge ${tenantProfile.identityVerified ? 'ok' : 'warn'}`}>
                {tenantProfile.identityVerified ? '✓' : '—'} Identity Verified
              </span>
              <span className={`badge ${tenantProfile.incomeVerified ? 'ok' : 'warn'}`}>
                {tenantProfile.incomeVerified ? '✓' : '—'} Income Verified
              </span>
              <span className={`badge ${tenantProfile.pastLandlordReferenceVerified ? 'ok' : 'warn'}`}>
                {tenantProfile.pastLandlordReferenceVerified ? '✓' : '—'} Landlord Reference Verified
              </span>
              <span className={`badge ${tenantProfile.guarantorAttached ? 'ok' : 'warn'}`}>
                {tenantProfile.guarantorAttached ? '✓' : '—'} Guarantor Attached
              </span>
            </div>
            <div className="details">
              <dt>ID No.</dt>
              <dd>{tenantProfile.id}</dd>
              <dt>Budget</dt>
              <dd>{tenantProfile.budget}</dd>
              <dt>Preferred bedrooms</dt>
              <dd>{tenantProfile.preferredBedroomsMin}-{tenantProfile.preferredBedroomsMax}</dd>
              <dt>Prefers pool</dt>
              <dd>{tenantProfile.prefersPool ? 'Yes' : 'No'}</dd>
            </div>
          </>
        )}
        {tenantProfileMissing && <p className="muted">You haven't set up your tenant preferences yet.</p>}
        <p><Link to="/tenant-profile">Edit preferences</Link></p>
      </div>

      <hr className="section-divider" />

      <div className="card profile-section">
        <h3>Account settings</h3>
        <form onSubmit={handlePasswordSubmit}>
          <div className="form-grid">
            <label>
              <span>Current password<RequiredMark /></span>
              <PasswordInput value={passwordForm.currentPassword} onChange={handlePasswordChange('currentPassword')} placeholder="Current password" required />
              {passwordError && <p className="field-error" role="alert">{passwordError}</p>}
            </label>
            <label>
              <span>New password<RequiredMark /></span>
              <PasswordInput value={passwordForm.newPassword} onChange={handlePasswordChange('newPassword')} placeholder="New Password" required />
              <span className="muted" style={{ fontSize: '0.78rem' }}>
                8+ chars, upper, lower, digit, and symbol.
              </span>
            </label>
            <label>
              <span>Confirm new password<RequiredMark /></span>
              <PasswordInput value={passwordForm.confirmPassword} onChange={handlePasswordChange('confirmPassword')} placeholder="Re-enter new password" required />
              {passwordForm.confirmPassword !== '' && passwordForm.confirmPassword !== passwordForm.newPassword && (
                <p className="field-error" role="alert">New password and confirmation do not match.</p>
              )}
            </label>
          </div>
          {passwordSaved && <p className="success">Password changed. You'll need to sign in again on other devices.</p>}
          <div className="form-actions">
            <button
              type="submit"
              className="profile-page-btn"
              disabled={changingPassword || passwordForm.newPassword !== passwordForm.confirmPassword}
            >
              Change password
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
