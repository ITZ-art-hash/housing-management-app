import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext.jsx'
import { apiErrorMessage } from '../api/errors.js'
import AuthLayout from '../components/AuthLayout.jsx'
import PasswordInput from '../components/PasswordInput.jsx'
import RequiredMark from '../components/RequiredMark.jsx'
import { MailIcon, LockIcon, UserIcon } from '../components/icons.jsx'

const EMPTY = { firstName: '', lastName: '', email: '', phone: '', password: '' }

export default function RegisterPage() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState(EMPTY)
  const [error, setError] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value })

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      await register(form)
      navigate('/login', { state: { message: 'Account created — you can sign in now.' } })
    } catch (err) {
      setError(apiErrorMessage(err, 'Registration failed'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout title="Create Account">
      {error && <p className="error">{error}</p>}
      <form onSubmit={handleSubmit} className="auth-form">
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
        </label>
        <label>
          <span>Phone number<RequiredMark /></span>
          <input
            value={form.phone}
            onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value.replace(/\D/g, '').slice(0, 10) }))}
            placeholder="10-digit phone number"
            inputMode="numeric"
            pattern="\d{10}"
            maxLength={10}
            title="Enter exactly 10 digits"
            required
          />
        </label>
        <label>
          <span>Password<RequiredMark /></span>
          <div className="input-icon-field">
            <LockIcon className="input-icon" />
            <PasswordInput
              value={form.password}
              onChange={set('password')}
              required
              minLength={8}
              placeholder="8+ chars, upper, lower, digit, symbol"
            />
          </div>
        </label>
        <button type="submit" className="auth-submit" disabled={submitting}>
          {submitting ? 'Creating…' : 'Register'}
        </button>
      </form>
      <p className="auth-switch">
        Already have an account? <Link to="/login">Sign in</Link>
      </p>
    </AuthLayout>
  )
}
