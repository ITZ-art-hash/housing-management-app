import { useRef, useState } from 'react'
import { cloudinaryOptimizedUrl } from '../api/cloudinary.js'
import { useImageLightbox } from '../contexts/ImageLightboxContext.jsx'

const ACCEPTED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.pdf']

const isAcceptedFile = (file) =>
  ACCEPTED_EXTENSIONS.some((ext) => file.name.toLowerCase().endsWith(ext))

const isImageDoc = (doc) => /\.(jpe?g|png)$/i.test(doc.fileName ?? '')

export default function GuarantorDocumentUploader({ documents, uploading, onFilesSelected, onRemove }) {
  const fileInputRef = useRef(null)
  const { openLightbox } = useImageLightbox()
  const [dragActive, setDragActive] = useState(false)
  const [rejectedError, setRejectedError] = useState(null)

  const selectFiles = (fileList) => {
    const files = Array.from(fileList ?? [])
    const accepted = files.filter(isAcceptedFile)
    const rejected = files.length - accepted.length
    setRejectedError(rejected > 0 ? 'Only image (.jpg, .jpeg, .png) and PDF (.pdf) files are allowed.' : null)
    if (accepted.length > 0) onFilesSelected(accepted)
  }

  const handleChange = (e) => {
    selectFiles(e.target.files)
    e.target.value = ''
  }

  const handleDrop = (e) => {
    e.preventDefault()
    setDragActive(false)
    selectFiles(e.dataTransfer.files)
  }

  return (
    <div className="guarantor-uploader">
      <div
        className={`guarantor-dropzone${dragActive ? ' drag-active' : ''}`}
        onClick={() => !uploading && fileInputRef.current?.click()}
        onDragEnter={(e) => { e.preventDefault(); setDragActive(true) }}
        onDragOver={(e) => { e.preventDefault(); setDragActive(true) }}
        onDragLeave={(e) => { e.preventDefault(); setDragActive(false) }}
        onDrop={handleDrop}
      >
        <p className="guarantor-dropzone-text">
          {uploading ? 'Uploading…' : 'Drag & drop files here, or click to browse'}
        </p>
        <p className="muted guarantor-dropzone-hint">Images (.jpg, .jpeg, .png) or PDFs (.pdf) — multiple allowed</p>
        <input
          ref={fileInputRef}
          type="file"
          accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
          multiple
          onChange={handleChange}
          disabled={uploading}
          style={{ display: 'none' }}
        />
      </div>

      {rejectedError && <p className="error">{rejectedError}</p>}

      {documents.length === 0 ? (
        <p className="muted">No documents uploaded yet — at least one is required.</p>
      ) : (
        <div className="category-photo-grid guarantor-doc-grid">
          {documents.map((doc) => (
            <div key={doc.id} className="category-photo-thumb guarantor-doc-thumb">
              {isImageDoc(doc) ? (
                <img
                  src={cloudinaryOptimizedUrl(doc.url, { width: 150 })}
                  alt={doc.fileName}
                  loading="lazy"
                  className="zoomable-image"
                  onClick={() => openLightbox(cloudinaryOptimizedUrl(doc.url, { width: 1600 }), doc.fileName)}
                />
              ) : (
                <a href={doc.url} target="_blank" rel="noreferrer" className="guarantor-doc-file">
                  <span className="guarantor-doc-file-icon">📄</span>
                  <span className="guarantor-doc-file-name">{doc.fileName}</span>
                </a>
              )}
              <button
                type="button"
                className="thumb-remove-btn"
                aria-label={`Remove ${doc.fileName}`}
                onClick={() => onRemove(doc.id)}
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
