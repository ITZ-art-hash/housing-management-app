import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { resetPassword } from '../api/auth.js'
import { apiErrorMessage } from '../api/errors.js'
import PasswordInput from '../components/PasswordInput.jsx'
import RequiredMark from '../components/RequiredMark.jsx'

export default function ResetPasswordPage() {
  const [params] = useSearchParams()
  const token = params.get('token')
  const navigate = useNavigate()

  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState(null)
  const [submitted, setSubmitted] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(null)

    if (newPassword !== confirmPassword) {
      setError('New password and confirmation do not match')
      return
    }

    setSubmitting(true)
    try {
      await resetPassword(token, newPassword)
      setSubmitted(true)
    } catch (err) {
      setError(apiErrorMessage(err, 'Failed to reset password'))
    } finally {
      setSubmitting(false)
    }
  }

  if (!token) {
    return (
      <div className="card narrow center">
        <h1>Reset password</h1>
        <p className="error">No reset token in the link.</p>
        <p><Link to="/forgot-password">Request a new link</Link></p>
      </div>
    )
  }

  return (
    <div className="card narrow">
      <h1>Reset password</h1>
      {submitted ? (
        <>
          <p className="success">Your password has been reset.</p>
          <button type="button" onClick={() => navigate('/login')}>Go to sign in</button>
        </>
      ) : (
        <form onSubmit={handleSubmit}>
          <label>
            <span>New password<RequiredMark /></span>
            <PasswordInput
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="8+ chars, upper, lower, digit, symbol"
              required
              autoFocus
            />
          </label>
          <label>
            <span>Confirm new password<RequiredMark /></span>
            <PasswordInput
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter new password"
              required
            />
          </label>
          {error && <p className="error">{error}</p>}
          <button type="submit" disabled={submitting}>
            {submitting ? 'Resetting…' : 'Reset password'}
          </button>
        </form>
      )}
      <p className="muted">
        <Link to="/login">Back to sign in</Link>
      </p>
    </div>
  )
}
