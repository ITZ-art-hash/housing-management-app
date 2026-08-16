import { useRef } from 'react'
import { cloudinaryOptimizedUrl } from '../api/cloudinary.js'
import { useImageLightbox } from '../contexts/ImageLightboxContext.jsx'

export default function CategoryPhotoSection({
  categoryKey,
  label,
  emoji,
  existingPhotos,
  pendingPhotos,
  uploading,
  onFilesSelected,
  onRemoveExisting,
  onRemovePending,
  customLabelValue,
  onCustomLabelChange,
}) {
  const fileInputRef = useRef(null)
  const { openLightbox } = useImageLightbox()

  const handleChange = (e) => {
    const files = Array.from(e.target.files ?? [])
    if (files.length > 0) onFilesSelected(categoryKey, files)
    e.target.value = ''
  }

  const hasPhotos = existingPhotos.length > 0 || pendingPhotos.length > 0

  return (
    <div className="category-photo-section">
      <div className="category-photo-header">
        <span className="category-emoji">{emoji}</span>
        <span className="category-label">{label}</span>
        <button
          type="button"
          className="btn-add-photos"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
        >
          {uploading ? 'Uploading…' : '+ Add Photos'}
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          onChange={handleChange}
          style={{ display: 'none' }}
        />
      </div>

      {categoryKey === 'CUSTOM' && (
        <input
          className="custom-label-input"
          value={customLabelValue ?? ''}
          onChange={(e) => onCustomLabelChange?.(e.target.value)}
          placeholder="Label for these photos (optional)"
        />
      )}

      {hasPhotos ? (
        <div className="category-photo-grid">
          {existingPhotos.map((photo) => (
            <div key={`existing-${photo.id}`} className="category-photo-thumb">
              <img
                src={cloudinaryOptimizedUrl(photo.url, { width: 150 })}
                alt={label}
                loading="lazy"
                className="zoomable-image"
                onClick={() => openLightbox(cloudinaryOptimizedUrl(photo.url, { width: 1600 }), label)}
              />
              <button
                type="button"
                className="thumb-remove-btn"
                aria-label={`Remove ${label} photo`}
                onClick={() => onRemoveExisting(categoryKey, photo.id)}
              >
                ×
              </button>
            </div>
          ))}
          {pendingPhotos.map((photo, index) => (
            <div key={`pending-${index}`} className="category-photo-thumb pending">
              <img
                src={photo.previewUrl}
                alt={label}
                className="zoomable-image"
                onClick={() => openLightbox(photo.previewUrl, label)}
              />
              <button
                type="button"
                className="thumb-remove-btn"
                aria-label={`Remove ${label} photo`}
                onClick={() => onRemovePending(categoryKey, index)}
              >
                ×
              </button>
            </div>
          ))}
        </div>
      ) : (
        <p className="muted">No photos yet.</p>
      )}
    </div>
  )
}
