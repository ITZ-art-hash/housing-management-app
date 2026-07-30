import heroImage from '../assets/auth-hero.jpg'

export default function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="auth-layout">
      <div className="auth-hero" style={{ backgroundImage: `url(${heroImage})` }}>
        <div className="auth-hero-overlay">
          <span className="auth-hero-brand">Housing Management</span>
          <p className="auth-hero-tagline">A home is more than a place — it's where your story lives.</p>
        </div>
      </div>
      <div className="auth-form-panel">
        <div className="auth-form-inner">
          <h1 className="auth-welcome">{title}</h1>
          {subtitle && <p className="auth-subtitle">{subtitle}</p>}
          {children}
        </div>
      </div>
    </div>
  )
}
