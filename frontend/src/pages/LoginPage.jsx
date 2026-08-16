import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext.jsx'
import { apiErrorMessage } from '../api/errors.js'
import AuthLayout from '../components/AuthLayout.jsx'
import PasswordInput from '../components/PasswordInput.jsx'
import RequiredMark from '../components/RequiredMark.jsx'
import { MailIcon, LockIcon } from '../components/icons.jsx'

export default function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      const me = await login(email, password)
      if (me.role === 'ROLE_RENTER') navigate('/renter/dashboard')
      else if (me.role === 'ROLE_TENANT') navigate('/tenant/dashboard')
      else navigate('/')
    } catch (err) {
      setError(apiErrorMessage(err, 'Login failed'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout title="Welcome" subtitle="Login with Email">
      <form onSubmit={handleSubmit} className="auth-form">
        <label>
          <span>Email Id<RequiredMark /></span>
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
        <label>
          <span>Password<RequiredMark /></span>
          <div className="input-icon-field">
            <LockIcon className="input-icon" />
            <PasswordInput
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Your password"
              required
            />
          </div>
          {error && <p className="field-error" role="alert">{error}</p>}
        </label>
        <div className="auth-form-links">
          <Link to="/forgot-password">Forgot your password?</Link>
        </div>
        <button type="submit" className="auth-submit" disabled={submitting}>
          {submitting ? 'Signing in…' : 'Login'}
        </button>
      </form>
      <p className="auth-switch">
        Don't have account? <Link to="/register">Register Now</Link>
      </p>
    </AuthLayout>
  )
}
