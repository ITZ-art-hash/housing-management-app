import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams, Link } from 'react-router-dom'
import {
  getProperty, createProperty, updateProperty,
  listPropertyPhotos, uploadPropertyPhoto, deletePropertyPhoto,
} from '../api/properties.js'
import { uploadToCloudinary, uploadDocumentToCloudinary } from '../api/cloudinary.js'
import { apiErrorMessage } from '../api/errors.js'
import { useAuth } from '../contexts/AuthContext.jsx'
import RequiredMark from '../components/RequiredMark.jsx'
import AddressMapPicker from '../components/AddressMapPicker.jsx'
import CategoryPhotoSection from '../components/CategoryPhotoSection.jsx'
import { PHOTO_CATEGORIES } from '../constants/photoCategories.js'
import Toast from '../components/Toast.jsx'
import AmenitiesGrid, { AMENITY_FIELDS, defaultAmenityValue } from '../components/AmenitiesGrid.jsx'
import WellKnownPlaceSelector from '../components/WellKnownPlaceSelector.jsx'
import CameraCapture from '../components/CameraCapture.jsx'
import { CameraIcon } from '../components/icons.jsx'

const STATUS_OPTIONS = ['AVAILABLE', 'RENTED', 'SOLD']
const CONDITION_OPTIONS = ['EXCELLENT', 'GOOD', 'BAD']
const RENOVATION_STAGE_OPTIONS = ['PLANNING', 'IN_PROGRESS', 'NEAR_COMPLETION', 'COMPLETED']
const LOCATION_RATING_OPTIONS = ['EXCELLENT', 'GOOD', 'BAD']
const COMMUNITY_ENVIRONMENT_OPTIONS = ['SILENT', 'FESTIVE', 'NOISY']
const SOCIAL_ENVIRONMENT_OPTIONS = ['FRIENDLY', 'NEUTRAL', 'UNFRIENDLY']
const FURNISHED_STATUS_OPTIONS = ['FULLY_FURNISHED', 'SEMI_FURNISHED', 'UNFURNISHED']
const ROOM_TYPE_OPTIONS = ['SINGLE', 'DOUBLE', 'MASTER']

const STEPS = [
  'Basic Details',
  'Location',
  'Pricing & Availability',
  'Roommates',
  'Bathroom Type',
  'Amenities & Utilities',
  'Building',
  'Utilities & Appliances',
  'Community & Location',
  'Outdoor & Recreation',
  'Safety & Transportation',
  'Photos',
  'Documents',
  'Preview & Publish',
]

// Defaults for the full ~50-field amenity contract (see AmenitiesGrid) — derived from the
// shared field list so every key gets the right empty value (false / '' / []) without hand
// listing all of them here.
const emptyAmenityFields = Object.fromEntries(AMENITY_FIELDS.map((f) => [f.key, defaultAmenityValue(f)]))

const amenityFormState = (property) =>
  Object.fromEntries(AMENITY_FIELDS.map((f) => [f.key, property[f.key] ?? defaultAmenityValue(f)]))

const emptyForm = {
  title: '',
  description: '',
  bedrooms: '',
  bathrooms: '',

  address: '',
  city: '',
  state: '',
  zipCode: '',
  phone: '',
  latitude: '',
  longitude: '',

  price: '',
  securityDeposit: '',
  status: 'AVAILABLE',
  yearBuilt: '',
  areaSqft: '',
  floors: '1',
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

  isSharedProperty: false,
  maxRoommates: '',
  availableRooms: '',
  rentPerRoom: '',
  roomTypes: [],

  hasWesternBathroom: false,
  hasIndianBathroom: false,

  hasPool: false,
  hasSecurityGuard: false,
  hasGatedEntry: false,
  hasCctv: false,
  hasBiometricAccess: false,
  hasIntercom: false,
  femaleOnlyFloors: false,
  visitorLoggingPolicy: false,
  furnishedStatus: '',
  maintenanceFee: '',
  hoaFee: '',
  estimatedUtilities: '',

  ...emptyAmenityFields,
}

const toFormState = (property) => ({
  title: property.title,
  description: property.description ?? '',
  bedrooms: property.bedrooms,
  bathrooms: property.bathrooms,

  address: property.address,
  city: property.city,
  state: property.state,
  zipCode: property.zipCode,
  phone: property.phone ?? '',
  latitude: property.latitude ?? '',
  longitude: property.longitude ?? '',

  price: property.price,
  securityDeposit: property.securityDeposit ?? '',
  status: property.status,
  yearBuilt: property.yearBuilt ?? '',
  areaSqft: property.areaSqft,
  floors: property.floors,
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

  isSharedProperty: property.isSharedProperty ?? false,
  maxRoommates: property.maxRoommates ?? '',
  availableRooms: property.availableRooms ?? '',
  rentPerRoom: property.rentPerRoom ?? '',
  roomTypes: property.roomTypes ?? [],

  hasWesternBathroom: property.hasWesternBathroom ?? false,
  hasIndianBathroom: property.hasIndianBathroom ?? false,

  hasPool: property.hasPool,
  hasSecurityGuard: property.hasSecurityGuard,
  hasGatedEntry: property.hasGatedEntry,
  hasCctv: property.hasCctv,
  hasBiometricAccess: property.hasBiometricAccess,
  hasIntercom: property.hasIntercom,
  femaleOnlyFloors: property.femaleOnlyFloors,
  visitorLoggingPolicy: property.visitorLoggingPolicy,
  furnishedStatus: property.furnishedStatus ?? '',
  maintenanceFee: property.maintenanceFee ?? '',
  hoaFee: property.hoaFee ?? '',
  estimatedUtilities: property.estimatedUtilities ?? '',

  ...amenityFormState(property),
})

const numOrNull = (v) => (v === '' || v === null || v === undefined ? null : Number(v))

const formatPrice = (value) =>
  value === '' || value === null || value === undefined
    ? '—'
    : Number(value).toLocaleString('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })

const cloudinaryFolder = (categoryKey) =>
  `property_photos/${PHOTO_CATEGORIES.find((c) => c.key === categoryKey)?.folder ?? categoryKey.toLowerCase()}`

export default function RenterPropertyForm() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { isAdmin, renterVerificationStatus } = useAuth()
  const isEditing = Boolean(id)
  const draftKey = `renterPropertyDraft:${id ?? 'new'}`

  const [step, setStep] = useState(0)
  const [form, setForm] = useState(emptyForm)
  const [loadingProperty, setLoadingProperty] = useState(isEditing)
  const [loadError, setLoadError] = useState(null)
  const [publishError, setPublishError] = useState(null)
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState(null)
  const [draftRestored, setDraftRestored] = useState(false)

  const [photosByCategory, setPhotosByCategory] = useState({})
  const [pendingPhotosByCategory, setPendingPhotosByCategory] = useState({})
  const [uploadingCategory, setUploadingCategory] = useState(null)
  const [customLabelDraft, setCustomLabelDraft] = useState('')

  // Camera capture is an additional way to get a photo into a category — it feeds the exact
  // same handleCategoryFilesSelected path the "+ Add Photos" file input uses, just with a File
  // built from a canvas snapshot instead of one picked from disk.
  const [cameraOpen, setCameraOpen] = useState(false)
  const [captureCategory, setCaptureCategory] = useState(PHOTO_CATEGORIES[0]?.key ?? '')

  // No backend entity exists yet for property documents in this pass — uploaded files are
  // collected here as {fileName, url} pairs purely in local component state and are never
  // persisted to the property. They will be lost on navigation/reload.
  const [documents, setDocuments] = useState([])
  const [docUploading, setDocUploading] = useState(false)
  const docInputRef = useRef(null)

  // Load an existing property for editing. Per the draft-restore rule below, a leftover draft
  // for this id is intentionally left alone once real data has loaded.
  useEffect(() => {
    if (!id) return
    setLoadingProperty(true)
    getProperty(id)
      .then((p) => {
        setForm(toFormState(p))
        return listPropertyPhotos(id)
      })
      .then((photos) => {
        const grouped = {}
        photos.forEach((photo) => {
          grouped[photo.category] = [...(grouped[photo.category] ?? []), photo]
        })
        setPhotosByCategory(grouped)
      })
      .catch((err) => setLoadError(apiErrorMessage(err, 'Failed to load property')))
      .finally(() => setLoadingProperty(false))
  }, [id])

  // Draft restore only applies to a brand-new, not-yet-created property — once we're editing an
  // existing property that has loaded real data, any leftover draft under this id is ignored.
  useEffect(() => {
    if (id) return
    const raw = localStorage.getItem(draftKey)
    if (!raw) return
    try {
      const draft = JSON.parse(raw)
      setForm((f) => ({ ...f, ...draft }))
      setDraftRestored(true)
    } catch {
      // corrupt draft — ignore
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Auto-save every 30 seconds.
  useEffect(() => {
    const interval = setInterval(() => {
      localStorage.setItem(draftKey, JSON.stringify(form))
    }, 30000)
    return () => clearInterval(interval)
  }, [draftKey, form])

  // Auto-save on every step change.
  useEffect(() => {
    localStorage.setItem(draftKey, JSON.stringify(form))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step])

  const handleDiscardDraft = () => {
    setForm(emptyForm)
    localStorage.removeItem(draftKey)
    setDraftRestored(false)
  }

  const handleSaveDraft = () => {
    localStorage.setItem(draftKey, JSON.stringify(form))
    setToast({ type: 'success', message: 'Draft saved locally on this device.' })
  }

  const handleChange = (field) => (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value
    setForm((f) => ({ ...f, [field]: value }))
  }

  const toggleRoomType = (type) => {
    setForm((f) => ({
      ...f,
      roomTypes: f.roomTypes.includes(type) ? f.roomTypes.filter((t) => t !== type) : [...f.roomTypes, type],
    }))
  }

  // Generic setter AmenitiesGrid (mode="edit") calls with (fieldName, newValue) — reused across
  // every one of the new amenity-category steps below.
  const handleAmenityChange = (field, value) => setForm((f) => ({ ...f, [field]: value }))

  const handleWellKnownPlaceSelected = (place) => {
    setForm((f) => ({ ...f, wellKnownPlaceName: place.name, nearWellKnownPlace: true }))
  }

  const handleCameraCapture = (file) => {
    handleCategoryFilesSelected(captureCategory, [file])
  }

  const clearPendingPhotos = () => {
    Object.values(pendingPhotosByCategory).flat().forEach((p) => URL.revokeObjectURL(p.previewUrl))
    setPendingPhotosByCategory({})
  }
  useEffect(() => () => clearPendingPhotos(), []) // eslint-disable-line react-hooks/exhaustive-deps

  const handleCategoryFilesSelected = async (categoryKey, files) => {
    if (!isEditing) {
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
        const photo = await uploadPropertyPhoto(id, categoryKey, url, publicId, categoryKey === 'CUSTOM' ? customLabelDraft : undefined)
        setPhotosByCategory((prev) => ({ ...prev, [categoryKey]: [...(prev[categoryKey] ?? []), photo] }))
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
      await deletePropertyPhoto(id, photoId)
      setPhotosByCategory((prev) => ({ ...prev, [categoryKey]: (prev[categoryKey] ?? []).filter((p) => p.id !== photoId) }))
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

  const handleDocumentFilesSelected = async (e) => {
    const files = Array.from(e.target.files ?? [])
    if (files.length === 0) return
    setDocUploading(true)
    try {
      for (const file of files) {
        const { url } = await uploadDocumentToCloudinary(file, 'property_documents')
        setDocuments((docs) => [...docs, { fileName: file.name, url }])
      }
    } catch (err) {
      setToast({ type: 'error', message: apiErrorMessage(err, 'Failed to upload document') })
    } finally {
      setDocUploading(false)
      e.target.value = ''
    }
  }

  const handleRemoveDocument = (index) => {
    setDocuments((docs) => docs.filter((_, i) => i !== index))
  }

  const buildPayload = () => ({
    ...form,
    price: Number(form.price),
    bedrooms: Number(form.bedrooms),
    bathrooms: Number(form.bathrooms),
    areaSqft: Number(form.areaSqft),
    floors: Number(form.floors),
    yearBuilt: numOrNull(form.yearBuilt),
    integrityScore: Number(form.integrityScore),
    renovationStage: form.underRenovation && form.renovationStage ? form.renovationStage : null,
    distanceToHealthcare: numOrNull(form.distanceToHealthcare),
    distanceToEducation: numOrNull(form.distanceToEducation),
    distanceToMajorRoads: numOrNull(form.distanceToMajorRoads),
    fireDepartmentResponseTime: numOrNull(form.fireDepartmentResponseTime),
    maintenanceFee: numOrNull(form.maintenanceFee),
    hoaFee: numOrNull(form.hoaFee),
    estimatedUtilities: numOrNull(form.estimatedUtilities),
    securityDeposit: numOrNull(form.securityDeposit),
    latitude: numOrNull(form.latitude),
    longitude: numOrNull(form.longitude),
    maxRoommates: form.isSharedProperty ? numOrNull(form.maxRoommates) : null,
    availableRooms: form.isSharedProperty ? numOrNull(form.availableRooms) : null,
    rentPerRoom: form.isSharedProperty ? numOrNull(form.rentPerRoom) : null,
    roomTypes: form.isSharedProperty ? form.roomTypes : [],
    furnishedStatus: form.furnishedStatus || null,
    numberOfFloors: numOrNull(form.numberOfFloors),
  })

  const handlePublish = async () => {
    setPublishError(null)
    setSaving(true)
    const payload = buildPayload()
    try {
      if (isEditing) {
        await updateProperty(id, payload)
        localStorage.removeItem(draftKey)
        setToast({ type: 'success', message: 'Property updated successfully.' })
        navigate(`/renter/properties/${id}`)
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
          } catch (imgErr) {
            setToast({ type: 'error', message: apiErrorMessage(imgErr, 'Property created, but some photos failed to upload') })
          }
        }
        localStorage.removeItem(draftKey)
        setToast({ type: 'success', message: 'Property published successfully.' })
        navigate(`/renter/properties/${created.id}`)
      }
    } catch (err) {
      const message = apiErrorMessage(err, 'Failed to save property')
      setPublishError(message)
      setToast({ type: 'error', message })
    } finally {
      setSaving(false)
    }
  }

  const isLastStep = step === STEPS.length - 1
  // Admins have unrestricted access to every page and action — renter verification is a
  // renter-only concept, so it doesn't apply to admins publishing/editing a listing.
  const canPublish = isEditing || isAdmin || renterVerificationStatus === 'VERIFIED'

  const handleStepSubmit = (e) => {
    e.preventDefault()
    if (!isLastStep) {
      setStep((s) => Math.min(s + 1, STEPS.length - 1))
      return
    }
    if (!canPublish) return
    handlePublish()
  }

  const goBack = () => setStep((s) => Math.max(s - 1, 0))

  const roommateSummary = useMemo(() => {
    if (!form.isSharedProperty) return 'Entire property'
    return `Shared — up to ${form.maxRoommates || '—'} roommates, ${form.availableRooms || '—'} rooms available`
  }, [form.isSharedProperty, form.maxRoommates, form.availableRooms])

  if (loadingProperty) return <p className="muted center">Loading…</p>

  if (loadError) {
    return (
      <div className="card">
        <div className="page-header"><h1>Edit Property</h1></div>
        <p className="error">{loadError}</p>
        <Link to="/renter/properties">Back to my properties</Link>
      </div>
    )
  }

  return (
    <div className="card">
      <div className="page-header">
        <h1>{isEditing ? 'Edit Property' : 'Add Property'}</h1>
        <span className="muted">Step {step + 1} of {STEPS.length}: {STEPS[step]}</span>
      </div>

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      <div className="property-wizard-steps">
        {STEPS.map((label, i) => (
          <span key={label} className={`property-wizard-step${i === step ? ' active' : ''}${i < step ? ' done' : ''}`}>
            {i + 1}. {label}
          </span>
        ))}
      </div>

      {draftRestored && (
        <p className="property-wizard-draft-banner">
          Draft restored — <button type="button" className="property-wizard-draft-discard" onClick={handleDiscardDraft}>Discard</button>
        </p>
      )}

      <form onSubmit={handleStepSubmit}>
        {step === 0 && (
          <div className="form-grid">
            <label>
              <span>Title<RequiredMark /></span>
              <input value={form.title} onChange={handleChange('title')} placeholder="Name of the property" required />
            </label>
            <label>
              <span>Bedrooms<RequiredMark /></span>
              <input type="number" min="0" value={form.bedrooms} onChange={handleChange('bedrooms')} placeholder="No. of bedrooms" required />
            </label>
            <label>
              <span>Bathrooms<RequiredMark /></span>
              <input type="number" min="0" value={form.bathrooms} onChange={handleChange('bathrooms')} placeholder="No. of bathrooms" required />
            </label>
            <label className="filters-panel-full">
              Description
              <textarea rows={4} value={form.description} onChange={handleChange('description')} placeholder="Additional details regarding the property" />
            </label>
          </div>
        )}

        {step === 1 && (
          <div className="form-grid">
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
                placeholder="ZIP code" inputMode="numeric" pattern="\d{6}" maxLength={6} title="Enter exactly 6 digits" required
              />
            </label>
            <label>
              <span>Phone No.<RequiredMark /></span>
              <input
                value={form.phone}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value.replace(/\D/g, '').slice(0, 10) }))}
                placeholder="Phone No." inputMode="numeric" pattern="\d{10}" maxLength={10} title="Enter exactly 10 digits" required
              />
            </label>
            <div className="filters-panel-full">
              <label>Coordinates (optional — enables commute-based search for this listing)</label>
              <AddressMapPicker
                latitude={form.latitude}
                longitude={form.longitude}
                compact
                requireClickToScroll
                smoothZoom
                onChange={({ latitude, longitude }) => setForm((f) => ({ ...f, latitude, longitude }))}
              />
            </div>
          </div>
        )}

        {step === 2 && (
          <>
            <div className="form-grid">
              <label>
                <span>Price (INR/mo)<RequiredMark /></span>
                <input type="number" min="0" step="0.01" value={form.price} onChange={handleChange('price')} placeholder="Whole-property rent" required />
              </label>
              <label>
                Security deposit (INR, one-time)
                <input type="number" min="0" step="0.01" value={form.securityDeposit} onChange={handleChange('securityDeposit')} placeholder="e.g. 100000" />
              </label>
              <label>
                Status
                <select value={form.status} onChange={handleChange('status')}>
                  {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </label>
              <label>
                <span>Year built<RequiredMark /></span>
                <input type="number" min="1800" value={form.yearBuilt} onChange={handleChange('yearBuilt')} placeholder="e.g. 1998" required />
              </label>
              <label>
                <span>Area (sqft)<RequiredMark /></span>
                <input type="number" min="1" value={form.areaSqft} onChange={handleChange('areaSqft')} placeholder="The area per sqft." required />
              </label>
              <label>
                <span>Floors<RequiredMark /></span>
                <input type="number" min="1" value={form.floors} onChange={handleChange('floors')} placeholder="e.g. 1" required />
              </label>
            </div>

            <label>Condition &amp; surroundings (optional details that help tenants evaluate the listing)</label>
            <div className="form-grid">
              <label>
                Condition
                <select value={form.conditionStatus} onChange={handleChange('conditionStatus')}>
                  {CONDITION_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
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
                  {RENOVATION_STAGE_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </label>
              <label>
                Location rating
                <select value={form.locationRating} onChange={handleChange('locationRating')}>
                  {LOCATION_RATING_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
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
                  {COMMUNITY_ENVIRONMENT_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </label>
              <label>
                Social environment
                <select value={form.socialEnvironment} onChange={handleChange('socialEnvironment')}>
                  {SOCIAL_ENVIRONMENT_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </label>
              <label className="checkbox-label">
                <input type="checkbox" checked={form.underRenovation} onChange={handleChange('underRenovation')} />
                Under renovation
              </label>
            </div>
          </>
        )}

        {step === 3 && (
          <div className="form-grid">
            <label className="checkbox-label filters-panel-full">
              <input type="checkbox" checked={form.isSharedProperty} onChange={handleChange('isSharedProperty')} />
              This property allows shared / multiple roommates
            </label>
            {form.isSharedProperty && (
              <>
                <label>
                  Max roommates (1-10)
                  <input type="number" min="1" max="10" value={form.maxRoommates} onChange={handleChange('maxRoommates')} placeholder="e.g. 3" />
                </label>
                <label>
                  Available rooms
                  <input type="number" min="0" value={form.availableRooms} onChange={handleChange('availableRooms')} placeholder="e.g. 2" />
                </label>
                <label>
                  Rent per room (INR/mo, if split)
                  <input type="number" min="0" step="0.01" value={form.rentPerRoom} onChange={handleChange('rentPerRoom')} placeholder="e.g. 8000" />
                </label>
                <div className="filters-panel-full checkbox-inline-group">
                  {ROOM_TYPE_OPTIONS.map((rt) => (
                    <label key={rt} className="checkbox-label">
                      <input type="checkbox" checked={form.roomTypes.includes(rt)} onChange={() => toggleRoomType(rt)} />
                      {rt}
                    </label>
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {step === 4 && (
          <div className="checkbox-inline-group">
            <label className="checkbox-label">
              <input type="checkbox" checked={form.hasWesternBathroom} onChange={handleChange('hasWesternBathroom')} />
              Western bathroom
            </label>
            <label className="checkbox-label">
              <input type="checkbox" checked={form.hasIndianBathroom} onChange={handleChange('hasIndianBathroom')} />
              Indian bathroom
            </label>
          </div>
        )}

        {step === 5 && (
          <>
            <label>Security &amp; amenities</label>
            <div className="form-grid">
              <label className="checkbox-label">
                <input type="checkbox" checked={form.hasPool} onChange={handleChange('hasPool')} />
                Has pool
              </label>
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
              <label>
                Furnished status
                <select value={form.furnishedStatus} onChange={handleChange('furnishedStatus')}>
                  <option value="">—</option>
                  {FURNISHED_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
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
            </div>
          </>
        )}

        {step === 6 && (
          <AmenitiesGrid values={form} onChange={handleAmenityChange} mode="edit" categories={['BUILDING']} />
        )}

        {step === 7 && (
          <AmenitiesGrid values={form} onChange={handleAmenityChange} mode="edit" categories={['UTILITIES']} />
        )}

        {step === 8 && (
          <>
            <label>
              Search well-known places <span className="muted">(optional — helps fill in the details below)</span>
              <WellKnownPlaceSelector
                value={form.wellKnownPlaceName}
                onChange={handleWellKnownPlaceSelected}
                placeholder="Search well-known places…"
              />
            </label>
            <AmenitiesGrid values={form} onChange={handleAmenityChange} mode="edit" categories={['LOCATION']} />
          </>
        )}

        {step === 9 && (
          <AmenitiesGrid values={form} onChange={handleAmenityChange} mode="edit" categories={['RECREATION', 'PETS']} />
        )}

        {step === 10 && (
          <AmenitiesGrid values={form} onChange={handleAmenityChange} mode="edit" categories={['SAFETY']} />
        )}

        {step === 11 && (
          <div className="photo-categories">
            <div className="property-wizard-camera-bar">
              <label>
                Capture category
                <select value={captureCategory} onChange={(e) => setCaptureCategory(e.target.value)}>
                  {PHOTO_CATEGORIES.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}
                </select>
              </label>
              <button type="button" className="secondary" onClick={() => setCameraOpen(true)}>
                <CameraIcon /> Use Camera
              </button>
            </div>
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
            {!isEditing && Object.values(pendingPhotosByCategory).some((list) => list.length > 0) && (
              <p className="muted">Photos will be uploaded once the property is created.</p>
            )}
          </div>
        )}

        {step === 12 && (
          <div className="property-wizard-documents">
            <p className="muted">
              Upload a rental agreement or supporting property documents (images or PDF). These are stored for your
              reference during this session only — document persistence isn't wired up on the backend yet.
            </p>
            <button type="button" onClick={() => docInputRef.current?.click()} disabled={docUploading}>
              {docUploading ? 'Uploading…' : '+ Add Document'}
            </button>
            <input
              ref={docInputRef}
              type="file"
              accept="image/*,application/pdf"
              multiple
              style={{ display: 'none' }}
              onChange={handleDocumentFilesSelected}
            />
            {documents.length > 0 ? (
              <ul className="property-wizard-document-list">
                {documents.map((doc, i) => (
                  <li key={i}>
                    <a href={doc.url} target="_blank" rel="noreferrer">{doc.fileName}</a>
                    <button type="button" className="icon-btn danger" onClick={() => handleRemoveDocument(i)} aria-label={`Remove ${doc.fileName}`}>×</button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="muted">No documents added yet.</p>
            )}
          </div>
        )}

        {step === 13 && (
          <div className="property-wizard-preview">
            <h3>Basic details</h3>
            <div className="details">
              <dt>Title</dt><dd>{form.title || '—'}</dd>
              <dt>Description</dt><dd>{form.description || '—'}</dd>
              <dt>Bedrooms</dt><dd>{form.bedrooms || '—'}</dd>
              <dt>Bathrooms</dt><dd>{form.bathrooms || '—'}</dd>
            </div>

            <h3>Location</h3>
            <div className="details">
              <dt>Address</dt><dd>{form.address || '—'}, {form.city}, {form.state} {form.zipCode}</dd>
              <dt>Phone</dt><dd>{form.phone || '—'}</dd>
            </div>

            <h3>Pricing &amp; availability</h3>
            <div className="details">
              <dt>Price</dt><dd>{formatPrice(form.price)}/mo</dd>
              <dt>Security deposit</dt><dd>{formatPrice(form.securityDeposit)}</dd>
              <dt>Status</dt><dd>{form.status}</dd>
              <dt>Area</dt><dd>{form.areaSqft || '—'} sqft, {form.floors || '—'} floor(s), built {form.yearBuilt || '—'}</dd>
            </div>

            <h3>Roommates</h3>
            <p className={`badge ${form.isSharedProperty ? 'ok' : 'warn'}`}>{roommateSummary}</p>
            {form.isSharedProperty && form.roomTypes.length > 0 && (
              <p className="muted">Room types: {form.roomTypes.join(', ')} · rent/room {formatPrice(form.rentPerRoom)}</p>
            )}

            <h3>Bathroom type</h3>
            <p className="muted">
              {[form.hasWesternBathroom && 'Western', form.hasIndianBathroom && 'Indian'].filter(Boolean).join(' & ') || 'Not specified'}
            </p>

            <h3>Amenities</h3>
            <div className="chips">
              {form.hasPool && <span className="chip">Pool</span>}
              {form.hasSecurityGuard && <span className="chip">Security guard</span>}
              {form.hasGatedEntry && <span className="chip">Gated entry</span>}
              {form.hasCctv && <span className="chip">CCTV</span>}
              {form.hasBiometricAccess && <span className="chip">Biometric access</span>}
              {form.hasIntercom && <span className="chip">Intercom</span>}
              {form.femaleOnlyFloors && <span className="chip">Female-only floors</span>}
              {form.visitorLoggingPolicy && <span className="chip">Visitor logging</span>}
              {form.furnishedStatus && <span className="chip">{form.furnishedStatus}</span>}
            </div>

            <h3>Building, Utilities, Location, Recreation, Safety &amp; Pets</h3>
            <AmenitiesGrid values={form} mode="view" />

            <h3>Photos</h3>
            <p className="muted">
              {Object.values(photosByCategory).flat().length + Object.values(pendingPhotosByCategory).flat().length} photo(s) added.
            </p>

            <h3>Documents</h3>
            <p className="muted">{documents.length} document(s) added this session (not persisted).</p>

            {!canPublish && (
              <p className="error">
                Your renter account must be verified before you can publish a new property. You can still save this as a
                draft and publish once verified.
              </p>
            )}
          </div>
        )}

        {publishError && <p className="error">{publishError}</p>}

        <div className="form-actions">
          <button type="button" className="secondary" onClick={goBack} disabled={step === 0 || saving}>Back</button>
          {isLastStep && (
            <button type="button" className="secondary" onClick={handleSaveDraft} disabled={saving}>Save Draft</button>
          )}
          <button type="submit" disabled={saving || (isLastStep && !canPublish)}>
            {isLastStep ? (isEditing ? 'Save changes' : 'Publish') : 'Next'}
          </button>
        </div>
      </form>

      {cameraOpen && (
        <CameraCapture onCapture={handleCameraCapture} onClose={() => setCameraOpen(false)} />
      )}
    </div>
  )
}
