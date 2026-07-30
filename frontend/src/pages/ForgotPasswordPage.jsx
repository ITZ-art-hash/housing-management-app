import { useState } from 'react'
import { Link } from 'react-router-dom'
import { forgotPassword } from '../api/auth.js'
import { apiErrorMessage } from '../api/errors.js'
import AuthLayout from '../components/AuthLayout.jsx'
import RequiredMark from '../components/RequiredMark.jsx'
import { MailIcon } from '../components/icons.jsx'

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState(null)
  const [submitted, setSubmitted] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      await forgotPassword(email)
      setSubmitted(true)
    } catch (err) {
      setError(apiErrorMessage(err, 'Failed to request password reset'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout title="Forgot Password" subtitle="We'll email you a reset link">
      {submitted ? (
        <p className="success">
          If that email is registered, we've sent a link to reset your password.
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="auth-form">
          <label>
            <span>Email<RequiredMark /></span>
            <div className="input-icon-field">
              <MailIcon className="input-icon" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                pattern="[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$"
                title="Enter a valid email address (e.g. you@example.com)"
                required
                autoFocus
              />
            </div>
          </label>
          {error && <p className="error">{error}</p>}
          <button type="submit" className="auth-submit" disabled={submitting}>
            {submitting ? 'Sending…' : 'Send Reset Link'}
          </button>
        </form>
      )}
      <p className="auth-switch">
        <Link to="/login">Back to sign in</Link>
      </p>
    </AuthLayout>
  )
}
