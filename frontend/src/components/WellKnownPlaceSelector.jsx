import { useEffect, useRef, useState } from 'react'
import { searchPlaces } from '../api/wellKnownPlaces.js'
import { SearchIcon } from './icons.jsx'

// Searchable dropdown for picking a curated WellKnownPlaceResponse — similar interaction shape
// to SearchableSelect (click-outside/Escape to close) but backed by a live, debounced server
// search instead of a static pre-loaded options array, since the well-known places list can be
// large and isn't practical to load upfront.
//
// `value` is the currently chosen place's display name (typically form.wellKnownPlaceName);
// `onChange(place)` fires with the full WellKnownPlaceResponse when the user picks a result —
// the caller decides which fields to copy onto the property (name, and optionally marking
// nearWellKnownPlace true).
export default function WellKnownPlaceSelector({ value, onChange, placeholder = 'Search well-known places…' }) {
  const [query, setQuery] = useState(value ?? '')
  const [open, setOpen] = useState(false)
  const [results, setResults] = useState([])
  const [loading, setLoading] = useState(false)
  const rootRef = useRef(null)

  useEffect(() => setQuery(value ?? ''), [value])

  useEffect(() => {
    if (query.trim().length < 2) {
      setResults([])
      return undefined
    }
    setLoading(true)
    const timeout = setTimeout(() => {
      searchPlaces(query.trim())
        .then((data) => setResults(Array.isArray(data) ? data : []))
        .catch(() => setResults([]))
        .finally(() => setLoading(false))
    }, 300)
    return () => clearTimeout(timeout)
  }, [query])

  useEffect(() => {
    if (!open) return undefined
    const onDocClick = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false)
    }
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onDocClick)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onDocClick)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  const choose = (place) => {
    onChange(place)
    setQuery(place.name)
    setOpen(false)
  }

  return (
    <div className="well-known-place-selector" ref={rootRef}>
      <div className="well-known-place-selector-input">
        <SearchIcon width={14} height={14} />
        <input
          value={query}
          onChange={(e) => { setQuery(e.target.value); setOpen(true) }}
          onFocus={() => setOpen(true)}
          placeholder={placeholder}
        />
      </div>
      {open && query.trim().length >= 2 && (
        <div className="well-known-place-selector-panel" role="listbox">
          {loading && <p className="muted well-known-place-selector-status">Searching…</p>}
          {!loading && results.length === 0 && <p className="muted well-known-place-selector-status">No matches</p>}
          {!loading && results.map((place) => (
            <button
              type="button"
              key={place.id}
              className="well-known-place-selector-option"
              onClick={() => choose(place)}
            >
              <span>{place.name}</span>
              <span className="muted">{place.city}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
