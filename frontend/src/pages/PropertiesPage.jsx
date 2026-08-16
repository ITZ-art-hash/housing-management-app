import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  listProperties, createProperty, updateProperty, deleteProperty,
  listPropertyPhotos, uploadPropertyPhoto, deletePropertyPhoto,
} from '../api/properties.js'
import { uploadToCloudinary } from '../api/cloudinary.js'
import { apiErrorMessage } from '../api/errors.js'
import { formatDate } from '../utils/format.js'
import { useAuth } from '../contexts/AuthContext.jsx'
import Modal from '../components/Modal.jsx'
import ConfirmDialog from '../components/ConfirmDialog.jsx'
import Toast from '../components/Toast.jsx'
import { PencilIcon, TrashIcon } from '../components/icons.jsx'
import RequiredMark from '../components/RequiredMark.jsx'
import CategoryPhotoSection from '../components/CategoryPhotoSection.jsx'
import AddressMapPicker from '../components/AddressMapPicker.jsx'
import { PHOTO_CATEGORIES } from '../constants/photoCategories.js'
import { SkeletonTableRows, SkeletonCardList } from '../components/SkeletonRows.jsx'

const PAGE_SIZE = 10

const STATUS_OPTIONS = ['AVAILABLE', 'RENTED', 'SOLD']
const CONDITION_OPTIONS = ['EXCELLENT', 'GOOD', 'BAD']
const RENOVATION_STAGE_OPTIONS = ['PLANNING', 'IN_PROGRESS', 'NEAR_COMPLETION', 'COMPLETED']
const LOCATION_RATING_OPTIONS = ['EXCELLENT', 'GOOD', 'BAD']
const COMMUNITY_ENVIRONMENT_OPTIONS = ['SILENT', 'FESTIVE', 'NOISY']
const SOCIAL_ENVIRONMENT_OPTIONS = ['FRIENDLY', 'NEUTRAL', 'UNFRIENDLY']

const emptyForm = {
  title: '',
  address: '',
  city: '',
  state: '',
  zipCode: '',
  phone: '',
  price: '',
  bedrooms: '',
  bathrooms: '',
  areaSqft: '',
  status: 'AVAILABLE',
  description: '',
  floors: '1',
  hasPool: false,
  hasWesternBathroom: false,
  hasIndianBathroom: false,
  yearBuilt: '',
  conditionStatus: 'GOOD',
  integrityScore: '50',
  underRenovation: false,
  renovationStage: '',
  locationRating: 'GOOD',
  distanceToHealthcare: '',
  distanceToEducation: '',
  distanceToMajorRoads: '',
  fireDepartmentResponseTime: '',
  communityEnvironment: 'SILENT',
  socialEnvironment: 'NEUTRAL',
  hasSecurityGuard: false,
  hasGatedEntry: false,
  hasCctv: false,
  hasBiometricAccess: false,
  hasIntercom: false,
  femaleOnlyFloors: false,
  visitorLoggingPolicy: false,
  maintenanceFee: '',
  hoaFee: '',
  estimatedUtilities: '',
  securityDeposit: '',
  latitude: '',
  longitude: '',
}

const toFormState = (property) => ({
  title: property.title,
  address: property.address,
  city: property.city,
  state: property.state,
  zipCode: property.zipCode,
  phone: property.phone ?? '',
  price: property.price,
  bedrooms: property.bedrooms,
  bathrooms: property.bathrooms,
  areaSqft: property.areaSqft,
  status: property.status,
  description: property.description ?? '',
  floors: property.floors,
  hasPool: property.hasPool,
  hasWesternBathroom: property.hasWesternBathroom ?? false,
  hasIndianBathroom: property.hasIndianBathroom ?? false,
  yearBuilt: property.yearBuilt ?? '',
  conditionStatus: property.conditionStatus,
  integrityScore: property.integrityScore,
  underRenovation: property.underRenovation,
  renovationStage: property.renovationStage ?? '',
  locationRating: property.locationRating,
  distanceToHealthcare: property.distanceToHealthcare ?? '',
  distanceToEducation: property.distanceToEducation ?? '',
  distanceToMajorRoads: property.distanceToMajorRoads ?? '',
  fireDepartmentResponseTime: property.fireDepartmentResponseTime ?? '',
  communityEnvironment: property.communityEnvironment,
  socialEnvironment: property.socialEnvironment,
  hasSecurityGuard: property.hasSecurityGuard,
  hasGatedEntry: property.hasGatedEntry,
  hasCctv: property.hasCctv,
  hasBiometricAccess: property.hasBiometricAccess,
  hasIntercom: property.hasIntercom,
  femaleOnlyFloors: property.femaleOnlyFloors,
  visitorLoggingPolicy: property.visitorLoggingPolicy,
  maintenanceFee: property.maintenanceFee ?? '',
  hoaFee: property.hoaFee ?? '',
  estimatedUtilities: property.estimatedUtilities ?? '',
  securityDeposit: property.securityDeposit ?? '',
  latitude: property.latitude ?? '',
  longitude: property.longitude ?? '',
})

const formatPrice = (value) =>
  Number(value).toLocaleString('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })

export const bathroomTypeLabel = (p) => {
  const types = [p.hasWesternBathroom && 'Western', p.hasIndianBathroom && 'Indian'].filter(Boolean)
  return types.length > 0 ? types.join(' & ') : null
}

const cloudinaryFolder = (categoryKey) =>
  `property_photos/${PHOTO_CATEGORIES.find((c) => c.key === categoryKey)?.folder ?? categoryKey.toLowerCase()}`

const SORT_ACCESSORS = {
  title: (p) => p.title.toLowerCase(),
  city: (p) => p.city.toLowerCase(),
  price: (p) => Number(p.price),
  bedrooms: (p) => Number(p.bedrooms),
  bathrooms: (p) => Number(p.bathrooms),
  conditionStatus: (p) => p.conditionStatus,
  status: (p) => p.status,
  lastModifiedDate: (p) => new Date(p.lastModifiedDate).getTime(),
}

export const conditionBadgeClass = (conditionStatus) => {
  if (conditionStatus === 'EXCELLENT') return 'badge excellent'
  if (conditionStatus === 'GOOD') return 'badge good'
  return 'badge bad'
}

export const securityScoreBadgeClass = (score) => {
  if (score >= 70) return 'badge excellent'
  if (score >= 40) return 'badge good'
  return 'badge bad'
}

export default function PropertiesPage() {
  const { isAdmin } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const [page, setPage] = useState(0)
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [busyId, setBusyId] = useState(null)
  const [deletingId, setDeletingId] = useState(null)

  const [titleFilter, setTitleFilter] = useState('')
  const [cityFilter, setCityFilter] = useState('')
  const [minPrice, setMinPrice] = useState('')
  const [maxPrice, setMaxPrice] = useState('')
  const [minBeds, setMinBeds] = useState('')
  const [maxBeds, setMaxBeds] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [conditionFilter, setConditionFilter] = useState('')
  const [westernBathroomFilter, setWesternBathroomFilter] = useState(false)
  const [indianBathroomFilter, setIndianBathroomFilter] = useState(false)

  const [sortField, setSortField] = useState(null)
  const [sortDir, setSortDir] = useState('asc')

  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [formError, setFormError] = useState(null)
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState(null)
  const [confirmDeleteTarget, setConfirmDeleteTarget] = useState(null)

  const [photosByCategory, setPhotosByCategory] = useState({})
  const [pendingPhotosByCategory, setPendingPhotosByCategory] = useState({})
  const [uploadingCategory, setUploadingCategory] = useState(null)
  const [customLabelDraft, setCustomLabelDraft] = useState('')

  const load = useCallback(() => {
    setLoading(true)
    listProperties(page, PAGE_SIZE)
      .then(setData)
      .catch((err) => setError(apiErrorMessage(err, 'Failed to load properties')))
      .finally(() => setLoading(false))
  }, [page])

  useEffect(load, [load])

  useEffect(() => {
    if (isAdmin && searchParams.get('new') === 'true') {
      openCreate()
      setSearchParams({}, { replace: true })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const filteredContent = useMemo(() => {
    if (!data) return []
    const title = titleFilter.trim().toLowerCase()
    const city = cityFilter.trim().toLowerCase()
    return data.content.filter((p) => {
      if (title && !p.title.toLowerCase().includes(title)) return false
      if (city && !p.city.toLowerCase().includes(city)) return false
      if (minPrice !== '' && Number(p.price) < Number(minPrice)) return false
      if (maxPrice !== '' && Number(p.price) > Number(maxPrice)) return false
      if (minBeds !== '' && Number(p.bedrooms) < Number(minBeds)) return false
      if (maxBeds !== '' && Number(p.bedrooms) > Number(maxBeds)) return false
      if (statusFilter && p.status !== statusFilter) return false
      if (conditionFilter && p.conditionStatus !== conditionFilter) return false
      if (westernBathroomFilter && !p.hasWesternBathroom) return false
      if (indianBathroomFilter && !p.hasIndianBathroom) return false
      return true
    })
  }, [data, titleFilter, cityFilter, minPrice, maxPrice, minBeds, maxBeds, statusFilter, conditionFilter, westernBathroomFilter, indianBathroomFilter])

  const sortedContent = useMemo(() => {
    if (!sortField) return filteredContent
    const accessor = SORT_ACCESSORS[sortField]
    const sorted = [...filteredContent].sort((a, b) => {
      const av = accessor(a)
      const bv = accessor(b)
      if (av < bv) return -1
      if (av > bv) return 1
      return 0
    })
    return sortDir === 'asc' ? sorted : sorted.reverse()
  }, [filteredContent, sortField, sortDir])

  const handleSort = (field) => {
    if (sortField === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortField(field)
      setSortDir('asc')
    }
  }

  const sortIndicator = (field) => {
    if (sortField !== field) return null
    return <span className="sort-indicator">{sortDir === 'asc' ? '▲' : '▼'}</span>
  }

  const clearPendingPhotos = () => {
    Object.values(pendingPhotosByCategory).flat().forEach((p) => URL.revokeObjectURL(p.previewUrl))
    setPendingPhotosByCategory({})
  }

  const groupPhotosByCategory = (photos) => {
    const grouped = {}
    photos.forEach((photo) => {
      grouped[photo.category] = [...(grouped[photo.category] ?? []), photo]
    })
    return grouped
  }

  const openCreate = () => {
    setEditingId(null)
    setForm(emptyForm)
    setFormError(null)
    setPhotosByCategory({})
    clearPendingPhotos()
    setCustomLabelDraft('')
    setShowForm(true)
  }

  const openEdit = (property) => {
    setEditingId(property.id)
    setForm(toFormState(property))
    setFormError(null)
    setPhotosByCategory({})
    clearPendingPhotos()
    setCustomLabelDraft('')
    setShowForm(true)
    listPropertyPhotos(property.id)
      .then((photos) => setPhotosByCategory(groupPhotosByCategory(photos)))
      .catch((err) => setToast({ type: 'error', message: apiErrorMessage(err, 'Failed to load property photos') }))
  }

  const closeForm = () => {
    setShowForm(false)
    setEditingId(null)
    setForm(emptyForm)
    setFormError(null)
    setPhotosByCategory({})
    clearPendingPhotos()
    setCustomLabelDraft('')
  }

  const handleChange = (field) => (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value
    setForm((f) => ({ ...f, [field]: value }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setFormError(null)
    setSaving(true)
    const payload = {
      ...form,
      price: Number(form.price),
      bedrooms: Number(form.bedrooms),
      bathrooms: Number(form.bathrooms),
      areaSqft: Number(form.areaSqft),
      floors: Number(form.floors),
      yearBuilt: form.yearBuilt === '' ? null : Number(form.yearBuilt),
      integrityScore: Number(form.integrityScore),
      renovationStage: form.underRenovation && form.renovationStage ? form.renovationStage : null,
      distanceToHealthcare: form.distanceToHealthcare === '' ? null : Number(form.distanceToHealthcare),
      distanceToEducation: form.distanceToEducation === '' ? null : Number(form.distanceToEducation),
      distanceToMajorRoads: form.distanceToMajorRoads === '' ? null : Number(form.distanceToMajorRoads),
      fireDepartmentResponseTime: form.fireDepartmentResponseTime === '' ? null : Number(form.fireDepartmentResponseTime),
      maintenanceFee: form.maintenanceFee === '' ? null : Number(form.maintenanceFee),
      hoaFee: form.hoaFee === '' ? null : Number(form.hoaFee),
      estimatedUtilities: form.estimatedUtilities === '' ? null : Number(form.estimatedUtilities),
      securityDeposit: form.securityDeposit === '' ? null : Number(form.securityDeposit),
      latitude: form.latitude === '' ? null : Number(form.latitude),
      longitude: form.longitude === '' ? null : Number(form.longitude),
    }
    try {
      if (editingId) {
        await updateProperty(editingId, payload)
        setToast({ type: 'success', message: 'Property updated successfully.' })
      } else {
        const created = await createProperty(payload)
        const pendingEntries = Object.entries(pendingPhotosByCategory)
          .flatMap(([key, files]) => files.map(({ file }) => ({ key, file })))
        if (pendingEntries.length > 0) {
          try {
            for (const { key, file } of pendingEntries) {
              const { url, publicId } = await uploadToCloudinary(file, cloudinaryFolder(key))
              await uploadPropertyPhoto(created.id, key, url, publicId, key === 'CUSTOM' ? customLabelDraft : undefined)
            }
            setToast({ type: 'success', message: 'Property created and photos uploaded successfully.' })
          } catch (imgErr) {
            setToast({ type: 'error', message: apiErrorMessage(imgErr, 'Property created, but some photos failed to upload') })
          }
        } else {
          setToast({ type: 'success', message: 'Property created successfully.' })
        }
      }
      closeForm()
      load()
    } catch (err) {
      const message = apiErrorMessage(err, 'Failed to save property')
      setFormError(message)
      setToast({ type: 'error', message })
    } finally {
      setSaving(false)
    }
  }

  const handleCategoryFilesSelected = async (categoryKey, files) => {
    if (!editingId) {
      setPendingPhotosByCategory((prev) => ({
        ...prev,
        [categoryKey]: [
          ...(prev[categoryKey] ?? []),
          ...files.map((file) => ({ file, previewUrl: URL.createObjectURL(file) })),
        ],
      }))
      return
    }

    setUploadingCategory(categoryKey)
    try {
      for (const file of files) {
        const { url, publicId } = await uploadToCloudinary(file, cloudinaryFolder(categoryKey))
        const photo = await uploadPropertyPhoto(
          editingId, categoryKey, url, publicId, categoryKey === 'CUSTOM' ? customLabelDraft : undefined)
        setPhotosByCategory((prev) => ({
          ...prev,
          [categoryKey]: [...(prev[categoryKey] ?? []), photo],
        }))
      }
      setToast({ type: 'success', message: 'Photos uploaded successfully.' })
    } catch (err) {
      setToast({ type: 'error', message: apiErrorMessage(err, 'Failed to upload photo') })
    } finally {
      setUploadingCategory(null)
    }
  }

  const handleRemoveExistingPhoto = async (categoryKey, photoId) => {
    try {
      await deletePropertyPhoto(editingId, photoId)
      setPhotosByCategory((prev) => ({
        ...prev,
        [categoryKey]: (prev[categoryKey] ?? []).filter((p) => p.id !== photoId),
      }))
      setToast({ type: 'success', message: 'Photo removed.' })
    } catch (err) {
      setToast({ type: 'error', message: apiErrorMessage(err, 'Failed to remove photo') })
    }
  }

  const handleRemovePendingPhoto = (categoryKey, index) => {
    setPendingPhotosByCategory((prev) => {
      const list = prev[categoryKey] ?? []
      const target = list[index]
      if (target) URL.revokeObjectURL(target.previewUrl)
      return { ...prev, [categoryKey]: list.filter((_, i) => i !== index) }
    })
  }

  const handleDelete = (property) => {
    setConfirmDeleteTarget(property)
  }

  const confirmDelete = async () => {
    const property = confirmDeleteTarget
    setConfirmDeleteTarget(null)
    setError(null)
    setBusyId(property.id)
    try {
      await deleteProperty(property.id)
      setToast({ type: 'success', message: 'Property deleted successfully.' })
      setDeletingId(property.id)
      setTimeout(() => {
        load()
        setDeletingId(null)
      }, 450)
    } catch (err) {
      const message = apiErrorMessage(err, 'Failed to delete property')
      setError(message)
      setToast({ type: 'error', message })
    } finally {
      setBusyId(null)
    }
  }

  if (!data && !error) {
    return (
      <div className="card">
        <div className="page-header"><h1>Properties</h1></div>
        <div className="table-wrapper">
          <table>
            <tbody><SkeletonTableRows columns={10} rows={PAGE_SIZE} /></tbody>
          </table>
        </div>
      </div>
    )
  }

  return (
    <div className="card">
      <div className="page-header">
        <h1>Properties</h1>
        {isAdmin && <button className="properties-page-btn" onClick={openCreate}>Add Property</button>}
      </div>

      {error && <p className="error">{error}</p>}

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      {confirmDeleteTarget && (
        <ConfirmDialog
          title="Delete property"
          message={`Delete "${confirmDeleteTarget.title}"? This cannot be undone.`}
          confirmLabel="Delete"
          danger
          onConfirm={confirmDelete}
          onCancel={() => setConfirmDeleteTarget(null)}
        />
      )}

      {showForm && (
        <Modal title={editingId ? 'Edit property' : 'Add property'} onClose={closeForm} maxWidth="760px">
        <form onSubmit={handleSubmit} className="property-form">
          <div className="form-grid">
            <label>
              <span>Title<RequiredMark /></span>
              <input value={form.title} onChange={handleChange('title')} placeholder="Name of the property" required />
            </label>
            <label>
              Status
              <select value={form.status} onChange={handleChange('status')}>
                {STATUS_OPTIONS.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </label>
            <label>
              <span>Address<RequiredMark /></span>
              <textarea rows={2} value={form.address} onChange={handleChange('address')} placeholder="Street address" required />
            </label>
            <label>
              <span>City<RequiredMark /></span>
              <input value={form.city} onChange={handleChange('city')} placeholder="City" required />
            </label>
            <label>
              <span>State<RequiredMark /></span>
              <input value={form.state} onChange={handleChange('state')} placeholder="State" required />
            </label>
            <label>
              <span>Zip code<RequiredMark /></span>
              <input
                value={form.zipCode}
                onChange={(e) => setForm((f) => ({ ...f, zipCode: e.target.value.replace(/\D/g, '').slice(0, 6) }))}
                placeholder="ZIP code"
                inputMode="numeric"
                pattern="\d{6}"
                maxLength={6}
                title="Enter exactly 6 digits"
                required
              />
            </label>
            <label>
              <span>Phone No.<RequiredMark /></span>
              <input
                value={form.phone}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value.replace(/\D/g, '').slice(0, 10) }))}
                placeholder="Phone No."
                inputMode="numeric"
                pattern="\d{10}"
                maxLength={10}
                title="Enter exactly 10 digits"
                required
              />
            </label>
            <label>
              <span>Price (INR)<RequiredMark /></span>
              <input type="number" min="0" step="0.01" value={form.price} onChange={handleChange('price')} placeholder="The price of property" required />
            </label>
            <label>
              <span>Bedrooms<RequiredMark /></span>
              <input type="number" min="0" value={form.bedrooms} onChange={handleChange('bedrooms')} placeholder="No. of bedrooms" required />
            </label>
            <label>
              <span>Bathrooms<RequiredMark /></span>
              <input type="number" min="0" value={form.bathrooms} onChange={handleChange('bathrooms')} placeholder="No. of bathrooms" required />
            </label>
            <label>
              <span>Area (sqft)<RequiredMark /></span>
              <input type="number" min="1" value={form.areaSqft} onChange={handleChange('areaSqft')} placeholder="The area per sqft." required />
            </label>
            <label>
              <span>Floors<RequiredMark /></span>
              <input type="number" min="1" value={form.floors} onChange={handleChange('floors')} placeholder="e.g. 1" required />
            </label>
            <label>
              <span>Year built<RequiredMark /></span>
              <input type="number" min="1800" value={form.yearBuilt} onChange={handleChange('yearBuilt')} placeholder="e.g. 1998" required />
            </label>
            <label>
              Condition
              <select value={form.conditionStatus} onChange={handleChange('conditionStatus')}>
                {CONDITION_OPTIONS.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </label>
            <label>
              <span>Integrity score (0-100)<RequiredMark /></span>
              <input type="number" min="0" max="100" value={form.integrityScore} onChange={handleChange('integrityScore')} placeholder="0-100" required />
            </label>
            <label>
              <span>Renovation stage{form.underRenovation && <RequiredMark />}</span>
              <select value={form.renovationStage} onChange={handleChange('renovationStage')} disabled={!form.underRenovation} required={form.underRenovation}>
                <option value="">—</option>
                {RENOVATION_STAGE_OPTIONS.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </label>
            <label>
              Location rating
              <select value={form.locationRating} onChange={handleChange('locationRating')}>
                {LOCATION_RATING_OPTIONS.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </label>
            <label>
              Distance to healthcare (km)
              <input type="number" min="0" step="0.1" value={form.distanceToHealthcare} onChange={handleChange('distanceToHealthcare')} placeholder="Select distance" />
            </label>
            <label>
              Distance to education (km)
              <input type="number" min="0" step="0.1" value={form.distanceToEducation} onChange={handleChange('distanceToEducation')} placeholder="Select distance" />
            </label>
            <label>
              Distance to major roads (km)
              <input type="number" min="0" step="0.1" value={form.distanceToMajorRoads} onChange={handleChange('distanceToMajorRoads')} placeholder="Select distance" />
            </label>
            <label>
              Fire dept. response time (min)
              <input type="number" min="0" step="0.1" value={form.fireDepartmentResponseTime} onChange={handleChange('fireDepartmentResponseTime')} placeholder="No. of minutes" />
            </label>
            <label>
              Community environment
              <select value={form.communityEnvironment} onChange={handleChange('communityEnvironment')}>
                {COMMUNITY_ENVIRONMENT_OPTIONS.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </label>
            <label>
              Social environment
              <select value={form.socialEnvironment} onChange={handleChange('socialEnvironment')}>
                {SOCIAL_ENVIRONMENT_OPTIONS.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </label>
            <div className="checkbox-inline-group">
              <label className="checkbox-label">
                <input type="checkbox" checked={form.hasPool} onChange={handleChange('hasPool')} />
                Has pool
              </label>
              <label className="checkbox-label">
                <input type="checkbox" checked={form.underRenovation} onChange={handleChange('underRenovation')} />
                Under renovation
              </label>
              <label className="checkbox-label">
                <input type="checkbox" checked={form.hasWesternBathroom} onChange={handleChange('hasWesternBathroom')} />
                Western bathroom
              </label>
              <label className="checkbox-label">
                <input type="checkbox" checked={form.hasIndianBathroom} onChange={handleChange('hasIndianBathroom')} />
                Indian bathroom
              </label>
            </div>
          </div>

          <label>Security &amp; safety</label>
          <div className="form-grid">
            <label className="checkbox-label">
              <input type="checkbox" checked={form.hasSecurityGuard} onChange={handleChange('hasSecurityGuard')} />
              24/7 Security guard
            </label>
            <label className="checkbox-label">
              <input type="checkbox" checked={form.hasGatedEntry} onChange={handleChange('hasGatedEntry')} />
              Gated entry
            </label>
            <label className="checkbox-label">
              <input type="checkbox" checked={form.hasCctv} onChange={handleChange('hasCctv')} />
              CCTV coverage
            </label>
            <label className="checkbox-label">
              <input type="checkbox" checked={form.hasBiometricAccess} onChange={handleChange('hasBiometricAccess')} />
              Biometric / keycard access
            </label>
            <label className="checkbox-label">
              <input type="checkbox" checked={form.hasIntercom} onChange={handleChange('hasIntercom')} />
              Intercom
            </label>
            <label className="checkbox-label">
              <input type="checkbox" checked={form.femaleOnlyFloors} onChange={handleChange('femaleOnlyFloors')} />
              Female-only / single occupant floors
            </label>
            <label className="checkbox-label">
              <input type="checkbox" checked={form.visitorLoggingPolicy} onChange={handleChange('visitorLoggingPolicy')} />
              Visitor logging policy
            </label>
          </div>

          <label>Cost breakdown (optional — beyond base rent)</label>
          <div className="form-grid">
            <label>
              Maintenance fee (INR/month)
              <input type="number" min="0" step="0.01" value={form.maintenanceFee} onChange={handleChange('maintenanceFee')} placeholder="e.g. 2000" />
            </label>
            <label>
              HOA fee (INR/month)
              <input type="number" min="0" step="0.01" value={form.hoaFee} onChange={handleChange('hoaFee')} placeholder="e.g. 1500" />
            </label>
            <label>
              Estimated utilities (INR/month)
              <input type="number" min="0" step="0.01" value={form.estimatedUtilities} onChange={handleChange('estimatedUtilities')} placeholder="e.g. 3000" />
            </label>
            <label>
              Security deposit (INR, one-time)
              <input type="number" min="0" step="0.01" value={form.securityDeposit} onChange={handleChange('securityDeposit')} placeholder="e.g. 100000" />
            </label>
          </div>

          <label>Coordinates (optional — enables commute-based search for this listing)</label>
          <AddressMapPicker
            latitude={form.latitude}
            longitude={form.longitude}
            compact
            requireClickToScroll
            smoothZoom
            onChange={({ latitude, longitude }) => setForm((f) => ({ ...f, latitude, longitude }))}
          />

          <label>
            Description
            <textarea rows="3" value={form.description} onChange={handleChange('description')} placeholder="Additional details regarding the property" />
          </label>

          <label>Property photos</label>
          <div className="photo-categories">
            {PHOTO_CATEGORIES.map((c) => (
              <CategoryPhotoSection
                key={c.key}
                categoryKey={c.key}
                label={c.label}
                emoji={c.emoji}
                existingPhotos={photosByCategory[c.key] ?? []}
                pendingPhotos={pendingPhotosByCategory[c.key] ?? []}
                uploading={uploadingCategory === c.key}
                onFilesSelected={handleCategoryFilesSelected}
                onRemoveExisting={handleRemoveExistingPhoto}
                onRemovePending={handleRemovePendingPhoto}
                customLabelValue={c.key === 'CUSTOM' ? customLabelDraft : undefined}
                onCustomLabelChange={c.key === 'CUSTOM' ? setCustomLabelDraft : undefined}
              />
            ))}
            {!editingId && Object.values(pendingPhotosByCategory).some((list) => list.length > 0) && (
              <p className="muted">Photos will be uploaded once the property is created.</p>
            )}
          </div>

          {formError && <p className="error">{formError}</p>}
          <div className="form-actions">
            <button type="submit" disabled={saving}>
              {editingId ? 'Save changes' : 'Create property'}
            </button>
            <button type="button" className="secondary" onClick={closeForm} disabled={saving}>
              Cancel
            </button>
          </div>
        </form>
        </Modal>
      )}

      {data && (
        <>
          <div className="filters-panel">
            <label>
              Title
              <input value={titleFilter} onChange={(e) => setTitleFilter(e.target.value)} placeholder="Search by title" />
            </label>
            <label>
              City
              <input value={cityFilter} onChange={(e) => setCityFilter(e.target.value)} placeholder="Search by city" />
            </label>
            <label>
              Min price (INR)
              <input type="number" min="0" value={minPrice} onChange={(e) => setMinPrice(e.target.value)} placeholder="Select minimum price" />
            </label>
            <label>
              Max price (INR)
              <input type="number" min="0" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} placeholder="Select maximum price" />
            </label>
            <label>
              Min bedrooms
              <input type="number" min="0" value={minBeds} onChange={(e) => setMinBeds(e.target.value)} placeholder="Select min no. of bedrooms" />
            </label>
            <label>
              Max bedrooms
              <input type="number" min="0" value={maxBeds} onChange={(e) => setMaxBeds(e.target.value)} placeholder="Select max no. of bedrooms" />
            </label>
            <label>
              Condition
              <select value={conditionFilter} onChange={(e) => setConditionFilter(e.target.value)}>
                <option value="">All</option>
                {CONDITION_OPTIONS.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </label>
            <label>
              Status
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                <option value="">All</option>
                {STATUS_OPTIONS.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </label>
            <div className="filters-panel-full checkbox-inline-group">
              <label className="checkbox-label">
                <input type="checkbox" checked={westernBathroomFilter} onChange={(e) => setWesternBathroomFilter(e.target.checked)} />
                Western bathroom
              </label>
              <label className="checkbox-label">
                <input type="checkbox" checked={indianBathroomFilter} onChange={(e) => setIndianBathroomFilter(e.target.checked)} />
                Indian bathroom
              </label>
            </div>
          </div>

          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Sl No.</th>
                  <th className="sortable" onClick={() => handleSort('title')}>Title{sortIndicator('title')}</th>
                  <th className="sortable" onClick={() => handleSort('city')}>City{sortIndicator('city')}</th>
                  <th className="sortable" onClick={() => handleSort('price')}>Price{sortIndicator('price')}</th>
                  <th className="sortable" onClick={() => handleSort('bedrooms')}>Bedrooms{sortIndicator('bedrooms')}</th>
                  <th className="sortable" onClick={() => handleSort('bathrooms')}>Bathroom{sortIndicator('bathrooms')}</th>
                  <th className="sortable" onClick={() => handleSort('conditionStatus')}>Condition{sortIndicator('conditionStatus')}</th>
                  <th className="sortable" onClick={() => handleSort('status')}>Status{sortIndicator('status')}</th>
                  <th className="sortable" onClick={() => handleSort('lastModifiedDate')}>Updated{sortIndicator('lastModifiedDate')}</th>
                  {isAdmin && <th>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {loading && <SkeletonTableRows columns={isAdmin ? 10 : 9} rows={PAGE_SIZE} />}
                {!loading && sortedContent.map((p, index) => (
                  <tr key={p.id} className={p.id === deletingId ? 'row-deleting' : ''}>
                    <td>{page * PAGE_SIZE + index + 1}</td>
                    <td>{p.title}</td>
                    <td>{p.city}</td>
                    <td>{formatPrice(p.price)}</td>
                    <td>{p.bedrooms}</td>
                    <td>{p.bathrooms}{bathroomTypeLabel(p) && <span className="muted"> ({bathroomTypeLabel(p)})</span>}</td>
                    <td><span className={conditionBadgeClass(p.conditionStatus)}>{p.conditionStatus}</span></td>
                    <td>
                      <span className={`badge ${p.status === 'AVAILABLE' ? 'ok' : 'warn'}`}>{p.status}</span>
                    </td>
                    <td>{formatDate(p.lastModifiedDate)}</td>
                    {isAdmin && (
                      <td>
                        <div className="row-actions">
                          <button
                            type="button"
                            className="icon-btn"
                            title="Edit"
                            aria-label={`Edit ${p.title}`}
                            onClick={() => openEdit(p)}
                            disabled={busyId === p.id}
                          >
                            <PencilIcon />
                          </button>
                          <button
                            type="button"
                            className="icon-btn danger"
                            title="Delete"
                            aria-label={`Delete ${p.title}`}
                            onClick={() => handleDelete(p)}
                            disabled={busyId === p.id}
                          >
                            <TrashIcon />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
                {!loading && data.content.length > 0 && filteredContent.length === 0 && (
                  <tr><td colSpan={isAdmin ? 10 : 9} className="muted center">No properties match these filters.</td></tr>
                )}
                {!loading && data.content.length === 0 && (
                  <tr><td colSpan={isAdmin ? 10 : 9} className="muted center">No properties yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="mobile-card-list">
            {loading && <SkeletonCardList count={PAGE_SIZE} />}
            {!loading && sortedContent.map((p, index) => (
              <div key={p.id} className={`record-card${p.id === deletingId ? ' row-deleting' : ''}`}>
                <div className="record-card-header">
                  <h3>{p.title}</h3>
                  <span className={`badge ${p.status === 'AVAILABLE' ? 'ok' : 'warn'}`}>{p.status}</span>
                </div>
                <dl className="record-card-body">
                  <div className="record-card-row"><dt>Sl No.</dt><dd>{page * PAGE_SIZE + index + 1}</dd></div>
                  <div className="record-card-row"><dt>City</dt><dd>{p.city}</dd></div>
                  <div className="record-card-row"><dt>Price</dt><dd>{formatPrice(p.price)}</dd></div>
                  <div className="record-card-row"><dt>Bedrooms</dt><dd>{p.bedrooms}</dd></div>
                  <div className="record-card-row"><dt>Bathroom</dt><dd>{p.bathrooms}{bathroomTypeLabel(p) && ` (${bathroomTypeLabel(p)})`}</dd></div>
                  <div className="record-card-row">
                    <dt>Condition</dt>
                    <dd><span className={conditionBadgeClass(p.conditionStatus)}>{p.conditionStatus}</span></dd>
                  </div>
                  <div className="record-card-row"><dt>Updated</dt><dd>{formatDate(p.lastModifiedDate)}</dd></div>
                </dl>
                {isAdmin && (
                  <div className="record-card-actions">
                    <button
                      type="button"
                      className="icon-btn"
                      title="Edit"
                      aria-label={`Edit ${p.title}`}
                      onClick={() => openEdit(p)}
                      disabled={busyId === p.id}
                    >
                      <PencilIcon />
                    </button>
                    <button
                      type="button"
                      className="icon-btn danger"
                      title="Delete"
                      aria-label={`Delete ${p.title}`}
                      onClick={() => handleDelete(p)}
                      disabled={busyId === p.id}
                    >
                      <TrashIcon />
                    </button>
                  </div>
                )}
              </div>
            ))}
            {!loading && data.content.length > 0 && filteredContent.length === 0 && (
              <p className="muted center">No properties match these filters.</p>
            )}
            {!loading && data.content.length === 0 && (
              <p className="muted center">No properties yet.</p>
            )}
          </div>

          <div className="pagination">
            <button className="properties-page-btn" disabled={loading || data.page === 0} onClick={() => setPage(page - 1)}>Previous</button>
            <span className="muted">
              Page {data.page + 1} of {Math.max(data.totalPages, 1)} ({data.totalElements} properties)
            </span>
            <button className="properties-page-btn" disabled={loading || data.last} onClick={() => setPage(page + 1)}>Next</button>
          </div>
        </>
      )}
    </div>
  )
}
