import { useMemo, useState } from 'react'
import { SearchIcon } from './icons.jsx'

// Category taxonomy shared by the renter property wizard (edit mode) and the tenant property
// detail page (view mode) — matches exactly the six sections asked for on the tenant side
// (Building, Utilities, Location Highlights, Recreation, Safety, Pets), so a single field list
// drives both surfaces instead of maintaining two parallel checkbox sets.
export const AMENITY_CATEGORIES = [
  { key: 'BUILDING', label: 'Building', emoji: '🏢' },
  { key: 'UTILITIES', label: 'Utilities', emoji: '🛋️' },
  { key: 'LOCATION', label: 'Location Highlights', emoji: '📍' },
  { key: 'RECREATION', label: 'Recreation', emoji: '🎾' },
  { key: 'SAFETY', label: 'Safety', emoji: '🔒' },
  { key: 'PETS', label: 'Pets', emoji: '🐾' },
]

const FURNISHED_STATUS_OPTIONS = ['FULLY_FURNISHED', 'SEMI_FURNISHED', 'UNFURNISHED']
const PARKING_TYPE_OPTIONS = ['COVERED', 'OPEN', 'MULTILEVEL', 'BASEMENT']
const ATM_TYPE_OPTIONS = ['INSIDE', 'NEARBY', 'CORNERED']
const COURT_TYPE_OPTIONS = ['BASKETBALL', 'BADMINTON', 'TENNIS', 'SQUASH']

// Full backend amenity contract (PropertyRequest / PropertyResponse) — field names below are
// used exactly as-is, they are the source of truth shared with the backend engineer.
export const AMENITY_FIELDS = [
  // Building
  { key: 'hasGym', label: 'Gym', category: 'BUILDING', type: 'bool' },
  { key: 'hasElevator', label: 'Elevator', category: 'BUILDING', type: 'bool' },
  { key: 'numberOfFloors', label: 'Number of floors', category: 'BUILDING', type: 'int' },
  { key: 'furnishedStatus', label: 'Furnished status', category: 'BUILDING', type: 'select', options: FURNISHED_STATUS_OPTIONS },
  { key: 'hasParking', label: 'Parking', category: 'BUILDING', type: 'bool' },
  { key: 'hasCarParking', label: 'Car parking', category: 'BUILDING', type: 'bool' },
  { key: 'parkingType', label: 'Parking type', category: 'BUILDING', type: 'select', options: PARKING_TYPE_OPTIONS },
  { key: 'hasCornerParking', label: 'Corner parking', category: 'BUILDING', type: 'bool' },
  { key: 'hasVisitorParking', label: 'Visitor parking', category: 'BUILDING', type: 'bool' },
  { key: 'parkingSecurity', label: 'Parking security', category: 'BUILDING', type: 'bool' },
  { key: 'hasBalcony', label: 'Balcony', category: 'BUILDING', type: 'bool' },
  { key: 'hasTerrace', label: 'Terrace', category: 'BUILDING', type: 'bool' },
  { key: 'hasClubhouse', label: 'Clubhouse', category: 'BUILDING', type: 'bool' },
  { key: 'hasCommunityHall', label: 'Community hall', category: 'BUILDING', type: 'bool' },

  // Utilities
  { key: 'hasWaterSupply', label: 'Water supply', category: 'UTILITIES', type: 'bool' },
  { key: 'hasElectricity', label: 'Electricity', category: 'UTILITIES', type: 'bool' },
  { key: 'hasPowerBackup', label: 'Power backup', category: 'UTILITIES', type: 'bool' },
  { key: 'hasUps', label: 'UPS', category: 'UTILITIES', type: 'bool' },
  { key: 'hasInverter', label: 'Inverter', category: 'UTILITIES', type: 'bool' },
  { key: 'hasGasConnection', label: 'Gas connection', category: 'UTILITIES', type: 'bool' },
  { key: 'hasInternet', label: 'Internet', category: 'UTILITIES', type: 'bool' },
  { key: 'internetProvider', label: 'Internet provider', category: 'UTILITIES', type: 'text' },
  { key: 'hasAc', label: 'AC', category: 'UTILITIES', type: 'bool' },
  { key: 'hasHeater', label: 'Heater', category: 'UTILITIES', type: 'bool' },
  { key: 'hasGeyser', label: 'Geyser', category: 'UTILITIES', type: 'bool' },
  { key: 'hasWashingMachine', label: 'Washing machine', category: 'UTILITIES', type: 'bool' },
  { key: 'hasRefrigerator', label: 'Refrigerator', category: 'UTILITIES', type: 'bool' },
  { key: 'hasMicrowave', label: 'Microwave', category: 'UTILITIES', type: 'bool' },
  { key: 'hasRo', label: 'RO water purifier', category: 'UTILITIES', type: 'bool' },
  { key: 'hasUpiAvailability', label: 'UPI payments accepted nearby', category: 'UTILITIES', type: 'bool' },

  // Location Highlights (includes transportation/commute distances)
  { key: 'nearestParkName', label: 'Nearest park name', category: 'LOCATION', type: 'text' },
  { key: 'nearestParkDistance', label: 'Nearest park distance', category: 'LOCATION', type: 'text' },
  { key: 'distanceToRailway', label: 'Distance to railway station', category: 'LOCATION', type: 'text' },
  { key: 'distanceToBusStop', label: 'Distance to bus stop', category: 'LOCATION', type: 'text' },
  { key: 'distanceToAirport', label: 'Distance to airport', category: 'LOCATION', type: 'text' },
  { key: 'distanceToMetro', label: 'Distance to metro', category: 'LOCATION', type: 'text' },
  { key: 'distanceToHighway', label: 'Distance to highway', category: 'LOCATION', type: 'text' },
  { key: 'nearestHighwayName', label: 'Nearest highway name', category: 'LOCATION', type: 'text' },
  { key: 'nearWellKnownPlace', label: 'Near a well-known place', category: 'LOCATION', type: 'bool' },
  { key: 'wellKnownPlaceName', label: 'Well-known place name', category: 'LOCATION', type: 'text' },
  { key: 'wellKnownPlaceDistance', label: 'Well-known place distance', category: 'LOCATION', type: 'text' },
  { key: 'hasAtmNearby', label: 'ATM nearby', category: 'LOCATION', type: 'bool' },
  { key: 'atmDistance', label: 'ATM distance', category: 'LOCATION', type: 'text' },
  { key: 'atmType', label: 'ATM type', category: 'LOCATION', type: 'select', options: ATM_TYPE_OPTIONS },
  { key: 'nearestBankName', label: 'Nearest bank name', category: 'LOCATION', type: 'text' },
  { key: 'bankDistance', label: 'Bank distance', category: 'LOCATION', type: 'text' },
  { key: 'hasBusService', label: 'Bus service nearby', category: 'LOCATION', type: 'bool' },
  { key: 'busRouteNumbers', label: 'Bus route numbers', category: 'LOCATION', type: 'taglist' },
  { key: 'hasAutoStand', label: 'Auto stand nearby', category: 'LOCATION', type: 'bool' },
  { key: 'hasCabService', label: 'Cab service available', category: 'LOCATION', type: 'bool' },
  { key: 'hasDoctorNearby', label: 'Doctor nearby', category: 'LOCATION', type: 'bool' },
  { key: 'hospitalDistance', label: 'Hospital distance', category: 'LOCATION', type: 'text' },
  { key: 'policeStationDistance', label: 'Police station distance', category: 'LOCATION', type: 'text' },

  // Recreation
  { key: 'hasPlayArea', label: 'Play area', category: 'RECREATION', type: 'bool' },
  { key: 'hasChildrenPlayArea', label: "Children's play area", category: 'RECREATION', type: 'bool' },
  { key: 'hasGarden', label: 'Garden', category: 'RECREATION', type: 'bool' },
  { key: 'hasSwimmingPool', label: 'Swimming pool', category: 'RECREATION', type: 'bool' },
  { key: 'hasJoggingTrack', label: 'Jogging track', category: 'RECREATION', type: 'bool' },
  { key: 'hasYogaDeck', label: 'Yoga deck', category: 'RECREATION', type: 'bool' },
  { key: 'hasCommunityCourt', label: 'Community sports court', category: 'RECREATION', type: 'bool' },
  { key: 'courtTypes', label: 'Court types', category: 'RECREATION', type: 'multiselect', options: COURT_TYPE_OPTIONS },

  // Safety
  { key: 'hasSecurity', label: 'Security', category: 'SAFETY', type: 'bool' },
  { key: 'hasCctv', label: 'CCTV', category: 'SAFETY', type: 'bool' },
  { key: 'hasIntercom', label: 'Intercom', category: 'SAFETY', type: 'bool' },
  { key: 'hasFireSafety', label: 'Fire safety', category: 'SAFETY', type: 'bool' },
  { key: 'hasEarthquakeSafety', label: 'Earthquake safety', category: 'SAFETY', type: 'bool' },
  { key: 'hasEmergencyExit', label: 'Emergency exit', category: 'SAFETY', type: 'bool' },
  { key: 'hasFirstAid', label: 'First aid available', category: 'SAFETY', type: 'bool' },

  // Pets
  { key: 'allowsPets', label: 'Pets allowed', category: 'PETS', type: 'bool' },
  { key: 'petFriendlyPark', label: 'Pet-friendly park nearby', category: 'PETS', type: 'bool' },
  { key: 'petCareService', label: 'Pet care service available', category: 'PETS', type: 'bool' },
]

export const defaultAmenityValue = (field) => {
  if (field.type === 'bool') return false
  if (field.type === 'multiselect' || field.type === 'taglist') return []
  return ''
}

const renderEditField = (field, values, onChange) => {
  const value = values[field.key]

  if (field.type === 'bool') {
    return (
      <label className="checkbox-label" key={field.key}>
        <input type="checkbox" checked={!!value} onChange={(e) => onChange(field.key, e.target.checked)} />
        {field.label}
      </label>
    )
  }

  if (field.type === 'select') {
    return (
      <label key={field.key}>
        {field.label}
        <select value={value ?? ''} onChange={(e) => onChange(field.key, e.target.value)}>
          <option value="">—</option>
          {field.options.map((o) => <option key={o} value={o}>{o}</option>)}
        </select>
      </label>
    )
  }

  if (field.type === 'int') {
    return (
      <label key={field.key}>
        {field.label}
        <input type="number" min="0" value={value ?? ''} onChange={(e) => onChange(field.key, e.target.value)} placeholder={field.label} />
      </label>
    )
  }

  if (field.type === 'multiselect') {
    const current = Array.isArray(value) ? value : []
    return (
      <div className="amenities-grid-multiselect" key={field.key}>
        <span>{field.label}</span>
        <div className="checkbox-inline-group">
          {field.options.map((o) => (
            <label className="checkbox-label" key={o}>
              <input
                type="checkbox"
                checked={current.includes(o)}
                onChange={() => onChange(field.key, current.includes(o) ? current.filter((v) => v !== o) : [...current, o])}
              />
              {o}
            </label>
          ))}
        </div>
      </div>
    )
  }

  if (field.type === 'taglist') {
    const current = Array.isArray(value) ? value : []
    return (
      <label key={field.key}>
        {field.label} <span className="muted">(comma-separated)</span>
        <input
          value={current.join(', ')}
          onChange={(e) => onChange(field.key, e.target.value.split(',').map((s) => s.trim()).filter(Boolean))}
          placeholder="e.g. 42, 42A, 15B"
        />
      </label>
    )
  }

  // text
  return (
    <label key={field.key}>
      {field.label}
      <input value={value ?? ''} onChange={(e) => onChange(field.key, e.target.value)} placeholder={field.label} />
    </label>
  )
}

const viewDisplayValue = (field, values) => {
  const value = values[field.key]
  if (field.type === 'bool') return value ? field.label : null
  if (field.type === 'multiselect' || field.type === 'taglist') {
    return Array.isArray(value) && value.length > 0 ? `${field.label}: ${value.join(', ')}` : null
  }
  return value !== undefined && value !== null && value !== '' ? `${field.label}: ${value}` : null
}

// Category-grouped, searchable amenity checkbox grid — used both for editing a property's
// amenities (mode="edit") and for read-only display (mode="view"). `categories` optionally
// restricts which of the six sections render (used to split the field set across separate
// wizard steps); omit it to render everything (e.g. the tenant-facing read-only view).
export default function AmenitiesGrid({ values, onChange, mode = 'edit', categories }) {
  const [query, setQuery] = useState('')

  const visibleCategories = categories
    ? AMENITY_CATEGORIES.filter((c) => categories.includes(c.key))
    : AMENITY_CATEGORIES

  const fieldsByCategory = useMemo(() => {
    const q = query.trim().toLowerCase()
    const map = {}
    visibleCategories.forEach((c) => {
      map[c.key] = AMENITY_FIELDS.filter((f) => f.category === c.key && (!q || f.label.toLowerCase().includes(q)))
    })
    return map
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, categories])

  if (mode === 'view') {
    const sections = visibleCategories
      .map((c) => ({
        ...c,
        items: AMENITY_FIELDS.filter((f) => f.category === c.key)
          .map((f) => viewDisplayValue(f, values))
          .filter(Boolean),
      }))
      .filter((c) => c.items.length > 0)

    if (sections.length === 0) {
      return <p className="muted">No amenity information provided.</p>
    }

    return (
      <div className="amenities-grid amenities-grid-view">
        {sections.map((c) => (
          <div key={c.key} className="amenities-grid-category">
            <h4 className="amenities-grid-category-title">{c.emoji} {c.label}</h4>
            <div className="chips">
              {c.items.map((item) => <span key={item} className="chip">{item}</span>)}
            </div>
          </div>
        ))}
      </div>
    )
  }

  return (
    <div className="amenities-grid amenities-grid-edit">
      <div className="amenities-grid-search">
        <SearchIcon width={14} height={14} />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search amenities…"
        />
      </div>
      {visibleCategories.map((c) => {
        const fields = fieldsByCategory[c.key] ?? []
        if (fields.length === 0) return null
        const boolFields = fields.filter((f) => f.type === 'bool')
        const otherFields = fields.filter((f) => f.type !== 'bool')
        return (
          <div key={c.key} className="amenities-grid-category">
            <h4 className="amenities-grid-category-title">{c.emoji} {c.label}</h4>
            {boolFields.length > 0 && (
              <div className="checkbox-inline-group">
                {boolFields.map((f) => renderEditField(f, values, onChange))}
              </div>
            )}
            {otherFields.length > 0 && (
              <div className="form-grid">
                {otherFields.map((f) => renderEditField(f, values, onChange))}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
