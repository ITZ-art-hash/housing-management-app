import { useEffect, useMemo, useRef, useState } from 'react'
import { SearchIcon, ChevronDownIcon } from './icons.jsx'

// Drop-in replacement for a native <select> once a dropdown has more than a
// handful of options — adds a text filter so long lists (e.g. work schedule,
// price range) don't require scanning/scrolling the whole list.
export default function SearchableSelect({ value, onChange, options, placeholder = 'Select…', required, disabled, id }) {
  const normalized = useMemo(
    () => options.map((o) => (typeof o === 'string' ? { value: o, label: o || placeholder } : o)),
    [options, placeholder],
  )

  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const rootRef = useRef(null)
  const inputRef = useRef(null)

  const selected = normalized.find((o) => o.value === value)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return normalized
    return normalized.filter((o) => o.label.toLowerCase().includes(q))
  }, [normalized, query])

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

  useEffect(() => {
    if (open) {
      setQuery('')
      inputRef.current?.focus()
    }
  }, [open])

  const choose = (opt) => {
    onChange(opt.value)
    setOpen(false)
  }

  return (
    <div className="searchable-select" ref={rootRef}>
      <button
        type="button"
        id={id}
        className="searchable-select-trigger"
        onClick={() => !disabled && setOpen((o) => !o)}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        <span className={selected ? '' : 'muted'}>{selected ? selected.label : placeholder}</span>
        <ChevronDownIcon width={14} height={14} />
      </button>

      {/* Keeps native form semantics (required validation, form reset, submit payloads) working
          even though the visible control above is a button, not a real <select>. */}
      <select
        value={value}
        onChange={() => {}}
        required={required}
        tabIndex={-1}
        aria-hidden="true"
        className="searchable-select-native"
      >
        <option value="">{placeholder}</option>
        {normalized.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>

      {open && (
        <div className="searchable-select-panel" role="listbox">
          <div className="searchable-select-search">
            <SearchIcon width={14} height={14} />
            <input
              ref={inputRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Type to filter…"
            />
          </div>
          <ul className="searchable-select-options">
            {filtered.map((o) => (
              <li key={o.value}>
                <button
                  type="button"
                  className={`searchable-select-option${o.value === value ? ' active' : ''}`}
                  onClick={() => choose(o)}
                  role="option"
                  aria-selected={o.value === value}
                >
                  {o.label}
                </button>
              </li>
            ))}
            {filtered.length === 0 && <li className="searchable-select-empty muted">No matches</li>}
          </ul>
        </div>
      )}
    </div>
  )
}
