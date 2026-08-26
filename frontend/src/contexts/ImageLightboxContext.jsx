import { createContext, useContext, useEffect, useMemo, useState } from 'react'

const ImageLightboxContext = createContext(null)

// App-wide "click any image to view it full-screen" — a single overlay mounted once at the
// root (see App.jsx) instead of every image-bearing component re-implementing its own modal.
export function ImageLightboxProvider({ children }) {
  const [image, setImage] = useState(null)

  const openLightbox = (src, alt = '') => setImage({ src, alt })
  const closeLightbox = () => setImage(null)

  useEffect(() => {
    if (!image) return undefined
    const onKeyDown = (e) => {
      if (e.key === 'Escape') closeLightbox()
    }
    document.addEventListener('keydown', onKeyDown)
    const { overflow } = document.body.style
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = overflow
    }
  }, [image])

  const value = useMemo(() => ({ openLightbox, closeLightbox }), [])

  return (
    <ImageLightboxContext.Provider value={value}>
      {children}
      {image && (
        <div
          className="image-lightbox-overlay"
          onClick={closeLightbox}
          onContextMenu={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            className="image-lightbox-close"
            onClick={(e) => { e.stopPropagation(); closeLightbox() }}
            aria-label="Close"
          >
            ×
          </button>
          <img
            src={image.src}
            alt={image.alt}
            className="image-lightbox-img"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </ImageLightboxContext.Provider>
  )
}

export const useImageLightbox = () => useContext(ImageLightboxContext)
