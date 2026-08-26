// Compact filter-panel version of the AmenitiesGrid categories — only the subset of amenity
// fields the backend search endpoint actually accepts as query params (see PropertySearchPage's
// toSearchParams), grouped under the same six category labels/emoji used by AmenitiesGrid so the
// filter panel and the amenity display read as one system.
const FILTER_GROUPS = [
  {
    key: 'BUILDING',
    label: 'Building',
    emoji: '🏢',
    fields: [
      { key: 'hasGym', label: 'Gym' },
      { key: 'hasElevator', label: 'Elevator' },
      { key: 'hasParking', label: 'Parking' },
    ],
  },
  {
    key: 'UTILITIES',
    label: 'Utilities',
    emoji: '🛋️',
    fields: [
      { key: 'hasAc', label: 'AC' },
      { key: 'hasInternet', label: 'Internet' },
      { key: 'hasWashingMachine', label: 'Washing machine' },
      { key: 'hasRefrigerator', label: 'Refrigerator' },
      { key: 'hasPowerBackup', label: 'Power backup' },
    ],
  },
  {
    key: 'LOCATION',
    label: 'Location',
    emoji: '📍',
    fields: [
      { key: 'hasAtmNearby', label: 'ATM nearby' },
      { key: 'nearWellKnownPlace', label: 'Near a well-known place' },
    ],
  },
  {
    key: 'RECREATION',
    label: 'Recreation',
    emoji: '🎾',
    fields: [
      { key: 'hasSwimmingPool', label: 'Swimming pool' },
      { key: 'hasGarden', label: 'Garden' },
      { key: 'hasClubhouse', label: 'Clubhouse' },
    ],
  },
  {
    key: 'SAFETY',
    label: 'Safety',
    emoji: '🔒',
    fields: [
      { key: 'hasSecurity', label: 'Security' },
      { key: 'hasCctv', label: 'CCTV' },
      { key: 'hasFireSafety', label: 'Fire safety' },
    ],
  },
  {
    key: 'PETS',
    label: 'Pets',
    emoji: '🐾',
    fields: [
      { key: 'allowsPets', label: 'Pets allowed' },
    ],
  },
]

const FURNISHED_STATUS_OPTIONS = ['', 'FULLY_FURNISHED', 'SEMI_FURNISHED', 'UNFURNISHED']

// {values, onChange} — mirrors AmenitiesGrid's edit-mode contract (onChange(field, value)) so
// PropertySearchPage can wire it up with the same setFilters closure it already uses elsewhere.
export default function AmenityFilters({ values, onChange }) {
  return (
    <div className="amenity-filters">
      {FILTER_GROUPS.map((group) => (
        <div key={group.key} className="amenity-filters-group">
          <span className="amenity-filters-group-label">{group.emoji} {group.label}</span>
          <div className="checkbox-inline-group">
            {group.fields.map((f) => (
              <label className="checkbox-label" key={f.key}>
                <input
                  type="checkbox"
                  checked={!!values[f.key]}
                  onChange={(e) => onChange(f.key, e.target.checked)}
                />
                {f.label}
              </label>
            ))}
          </div>
        </div>
      ))}
      <label>
        Furnished status
        <select value={values.furnishedStatus ?? ''} onChange={(e) => onChange('furnishedStatus', e.target.value)}>
          {FURNISHED_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s || 'Any'}</option>)}
        </select>
      </label>
    </div>
  )
}
