const RULES = [
  { test: (p) => p.length >= 8, label: '8+ characters' },
  { test: (p) => /[a-z]/.test(p), label: 'lowercase letter' },
  { test: (p) => /[A-Z]/.test(p), label: 'uppercase letter' },
  { test: (p) => /\d/.test(p), label: 'digit' },
  { test: (p) => /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(p), label: 'symbol' },
]

const LEVELS = [
  { label: 'Very weak', className: 'very-weak' },
  { label: 'Weak', className: 'weak' },
  { label: 'Fair', className: 'fair' },
  { label: 'Good', className: 'good' },
  { label: 'Strong', className: 'strong' },
]

export function passwordScore(password) {
  return RULES.reduce((score, rule) => score + (rule.test(password) ? 1 : 0), 0)
}

export function isPasswordStrong(password) {
  return passwordScore(password) === RULES.length
}

export default function PasswordStrengthMeter({ password }) {
  if (!password) return null
  const score = passwordScore(password)
  const level = LEVELS[Math.max(0, score - 1)] ?? LEVELS[0]

  return (
    <div className="password-strength">
      <div className="password-strength-bar">
        {RULES.map((_, i) => (
          <span key={i} className={`password-strength-segment${i < score ? ` filled ${level.className}` : ''}`} />
        ))}
      </div>
      <span className={`password-strength-label ${level.className}`}>{level.label}</span>
    </div>
  )
}
