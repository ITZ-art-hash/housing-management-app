import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { listPublicProperties } from '../api/properties.js'
import { apiErrorMessage } from '../api/errors.js'
import Modal from '../components/Modal.jsx'
import PropertySlideshow from '../components/PropertySlideshow.jsx'
import { SkeletonCardList } from '../components/SkeletonRows.jsx'
import {
  BathIcon,
  BedIcon,
  BuildingIcon,
  MapPinIcon,
  SearchIcon,
  UserIcon,
} from '../components/icons.jsx'
import '../styles/publicBrowse.css'

const BEDROOM_OPTIONS = [
  { value: '', label: 'Any' },
  { value: '1', label: '1+' },
  { value: '2', label: '2+' },
  { value: '3', label: '3+' },
  { value: '4', label: '4+' },
]

const PRICE_OPTIONS = [
  { value: '', label: 'Any price' },
  { value: 'RANGE_0_50K', label: 'Up to ₹50k' },
  { value: 'RANGE_50_100K', label: '₹50k - ₹100k' },
  { value: 'RANGE_100_200K', label: '₹100k - ₹200k' },
  { value: 'RANGE_200_500K', label: '₹200k - ₹500k' },
  { value: 'RANGE_500K_PLUS', label: '₹500k+' },
]

const PREMIUM_RANGES = new Set(['RANGE_200_500K', 'RANGE_500K_PLUS'])

const formatPrice = (value) =>
  Number(value).toLocaleString('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })

// Maps filter state keys to the URL search param they're synced to, so an active search can be
// copied out of the address bar and shared/reopened with the same results already applied.
const FILTER_PARAMS = { search: 'q', minBedrooms: 'beds', priceRange: 'price' }

export default function PublicBrowsePage() {
  const [properties, setProperties] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [searchParams, setSearchParams] = useSearchParams()
  const [selected, setSelected] = useState(null)

  useEffect(() => {
    listPublicProperties(0, 200)
      .then((data) => setProperties(data.content))
      .catch((err) => setError(apiErrorMessage(err, 'Failed to load properties')))
      .finally(() => setLoading(false))
  }, [])

  // Read directly from the URL rather than mirroring it into separate state — keeps the URL as
  // the single source of truth, so back/forward navigation and manually edited/shared links all
  // just work without a sync effect to keep them consistent.
  const filters = {
    search: searchParams.get(FILTER_PARAMS.search) ?? '',
    minBedrooms: searchParams.get(FILTER_PARAMS.minBedrooms) ?? '',
    priceRange: searchParams.get(FILTER_PARAMS.priceRange) ?? '',
  }
  const hasActiveFilters = Boolean(filters.search || filters.minBedrooms || filters.priceRange)

  const setFilter = (field) => (e) => {
    const value = e.target.value
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev)
      if (value) next.set(FILTER_PARAMS[field], value)
      else next.delete(FILTER_PARAMS[field])
      return next
    }, { replace: true })
  }
  const resetFilters = () => setSearchParams({}, { replace: true })

  const filtered = useMemo(() => {
    const search = filters.search.trim().toLowerCase()
    const minBedrooms = filters.minBedrooms ? Number(filters.minBedrooms) : null
    return properties.filter((p) => {
      if (search) {
        const haystack = `${p.title} ${p.city} ${p.state}`.toLowerCase()
        if (!haystack.includes(search)) return false
      }
      if (minBedrooms != null && p.bedrooms < minBedrooms) return false
      if (filters.priceRange && p.priceRange !== filters.priceRange) return false
      return true
    })
  }, [properties, filters.search, filters.minBedrooms, filters.priceRange])

  return (
    <div className="pb-page">
      <header className="pb-topbar">
        <div className="pb-topbar-inner">
          <div className="pb-brand">
            <span className="pb-brand-icon"><BuildingIcon width={22} height={22} /></span>
            <span className="pb-brand-name">Housing Management</span>
          </div>
          <nav className="pb-nav">
            <button type="button" className="pb-nav-link">Home</button>
            <button type="button" className="pb-nav-link">Listings</button>
            <button type="button" className="pb-nav-link">Saved</button>
            <button type="button" className="pb-nav-link">About</button>
          </nav>
          <div className="pb-topbar-actions">
            <Link to="/login" className="pb-login-link">Log in</Link>
            <Link to="/register" className="pb-login-btn">
              <UserIcon width={15} height={15} />
              <span>Sign up</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="pb-main">
        <div className="pb-hero">
          <h1>Find your next home</h1>
          <p>Browse every available listing for renting.</p>
        </div>

        <div className="pb-filters">
          <label className="pb-search">
            <SearchIcon width={16} height={16} />
            <input
              type="text"
              placeholder="Search by title or location…"
              aria-label="Search by title or location"
              value={filters.search}
              onChange={setFilter('search')}
            />
          </label>
          <select value={filters.minBedrooms} onChange={setFilter('minBedrooms')} aria-label="Bedrooms">
            {BEDROOM_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{o.value ? `${o.label} bed` : 'Any beds'}</option>
            ))}
          </select>
          <select value={filters.priceRange} onChange={setFilter('priceRange')} aria-label="Price">
            {PRICE_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
          <button type="button" className="pb-reset" onClick={resetFilters}>Reset</button>
        </div>

        {error && <p className="pb-error">{error}</p>}

        {loading && (
          <div className="pb-grid">
            <SkeletonCardList count={6} />
          </div>
        )}

        {!loading && !error && (
          <>
            <p className="pb-count">
              {filtered.length} {filtered.length === 1 ? 'property' : 'properties'} found
            </p>
            <div className="pb-grid">
              {filtered.map((p) => (
                <div key={p.id} className="pb-card">
                  <div className="pb-card-image">
                    <PropertySlideshow photos={p.photos ?? []} compact />
                    <span className={`pb-badge ${PREMIUM_RANGES.has(p.priceRange) ? 'pb-badge-premium' : 'pb-badge-standard'}`}>
                      {PREMIUM_RANGES.has(p.priceRange) ? 'premium' : 'standard'}
                    </span>
                  </div>
                  <div className="pb-card-body">
                    <p className="pb-price">{formatPrice(p.price)}<span className="pb-price-suffix"> / mo</span></p>
                    <h3 className="pb-title">{p.title}</h3>
                    <p className="pb-location"><MapPinIcon width={14} height={14} /> {p.city}, {p.state}</p>
                    <div className="pb-specs">
                      <span><BedIcon width={14} height={14} /> {p.bedrooms} bed</span>
                      <span><BathIcon width={14} height={14} /> {p.bathrooms} bath</span>
                    </div>
                    <div className="pb-card-footer">
                      <span className="pb-status"><span className="pb-status-dot" />available</span>
                      <button type="button" className="pb-view-btn" onClick={() => setSelected(p)}>View</button>
                    </div>
                  </div>
                </div>
              ))}
              {filtered.length === 0 && (
                <div className="pb-empty">
                  <p className="pb-empty-title">
                    {hasActiveFilters ? 'No properties match your filters.' : 'No properties available right now.'}
                  </p>
                  {hasActiveFilters && (
                    <button type="button" className="pb-empty-clear" onClick={resetFilters}>
                      Clear filters
                    </button>
                  )}
                </div>
              )}
            </div>
          </>
        )}
      </main>

      {selected && (
        <Modal title={selected.title} onClose={() => setSelected(null)} maxWidth="700px">
          <PropertySlideshow photos={selected.photos ?? []} />
          <p className="pb-modal-price">{formatPrice(selected.price)}<span className="pb-price-suffix"> / mo</span></p>
          <p className="pb-location"><MapPinIcon width={14} height={14} /> {selected.address}, {selected.city}, {selected.state}</p>
          <div className="pb-specs">
            <span><BedIcon width={14} height={14} /> {selected.bedrooms} bedroom{selected.bedrooms === 1 ? '' : 's'}</span>
            <span><BathIcon width={14} height={14} /> {selected.bathrooms} bathroom{selected.bathrooms === 1 ? '' : 's'}</span>
          </div>
          {selected.description && <p className="pb-description">{selected.description}</p>}
        </Modal>
      )}

      <footer className="pb-footer">
        <div className="pb-footer-left">
          <span>© {new Date().getFullYear()} Housing Management</span>
          <button type="button" className="pb-footer-link">Contact</button>
          <button type="button" className="pb-footer-link">Privacy</button>
          <button type="button" className="pb-footer-link">Terms</button>
        </div>
        <div className="pb-footer-right">
          {/* No social accounts are wired up for this project yet, so these are inert icon
              buttons (not dead "#" links) — same placeholder treatment as the Contact/Privacy/
              Terms buttons above and the Home/Listings/Saved/About nav links. */}
          <button type="button" aria-label="Facebook" className="pb-social">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M13.5 21v-8h2.7l.4-3.1h-3.1V8c0-.9.3-1.5 1.6-1.5H17V3.6C16.6 3.5 15.6 3.4 14.5 3.4c-2.4 0-4 1.5-4 4.1v2.4H7.8V13h2.7v8h3Z"/></svg>
          </button>
          <button type="button" aria-label="Instagram" className="pb-social">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1"/></svg>
          </button>
          <button type="button" aria-label="X" className="pb-social">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M3 3l7.5 9.6L3.4 21H6l5.8-6.6L16.5 21H21l-8-10.2L20.3 3H18l-5.3 6L8 3H3Z"/></svg>
          </button>
          <button type="button" aria-label="YouTube" className="pb-social">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="2" y="5" width="20" height="14" rx="4"/><path d="M10 9.5v5l4.5-2.5Z" fill="currentColor" stroke="none"/></svg>
          </button>
        </div>
      </footer>
    </div>
  )
}
