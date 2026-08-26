import { useEffect, useRef, useState } from 'react'
import { ChevronLeftIcon, ChevronRightIcon, ImageIcon } from './icons.jsx'
import { cloudinaryOptimizedUrl, cloudinarySrcSet } from '../api/cloudinary.js'
import { useImageLightbox } from '../contexts/ImageLightboxContext.jsx'

const IMAGE_SIZES = '(max-width: 480px) 100vw, (max-width: 768px) 50vw, 320px'

export default function PropertySlideshow({ photos, intervalMs = 4000, compact = false }) {
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  // Tracks photo ids whose <img> failed to load (broken URL, deleted asset, a non-image file
  // that got uploaded as a "photo" — e.g. a PDF/document). Rendered as the placeholder icon
  // instead of a broken image, so a single bad photo never breaks the whole card.
  const [brokenIds, setBrokenIds] = useState(() => new Set())
  const { openLightbox } = useImageLightbox()
  const touchStartX = useRef(null)
  const markBroken = (id) => setBrokenIds((prev) => (prev.has(id) ? prev : new Set(prev).add(id)))

  useEffect(() => {
    if (paused || photos.length < 2) return undefined
    const timer = setInterval(() => {
      setIndex((i) => (i + 1) % photos.length)
    }, intervalMs)
    return () => clearInterval(timer)
  }, [paused, photos.length, intervalMs])

  useEffect(() => {
    if (index >= photos.length) setIndex(0)
  }, [photos.length, index])

  // Full-screen viewing goes through the app-wide lightbox (see ImageLightboxContext) instead
  // of a slideshow-local one, so every "click an image to zoom" interaction in the app behaves
  // identically (same overlay, same close button, same ESC/click-outside handling).
  const openFullscreen = (i) => openLightbox(cloudinaryOptimizedUrl(photos[i].url, { width: 1600 }), '')

  const rootClassName = `property-slideshow${compact ? ' compact' : ''}`

  if (photos.length === 0) {
    return (
      <div className={`${rootClassName} slideshow-placeholder`}>
        <ImageIcon width={compact ? 20 : 28} height={compact ? 20 : 28} />
      </div>
    )
  }

  if (photos.length === 1) {
    return (
      <div className={rootClassName}>
        {brokenIds.has(photos[0].id) ? (
          <div className="slideshow-image-fallback">
            <ImageIcon width={compact ? 20 : 28} height={compact ? 20 : 28} />
          </div>
        ) : (
          <img
            src={cloudinaryOptimizedUrl(photos[0].url, { width: 600 })}
            srcSet={cloudinarySrcSet(photos[0].url)}
            sizes={IMAGE_SIZES}
            loading="lazy"
            alt=""
            className="property-slideshow-image"
            onClick={() => openFullscreen(0)}
            onError={() => markBroken(photos[0].id)}
          />
        )}
      </div>
    )
  }

  const goPrev = () => setIndex((i) => (i - 1 + photos.length) % photos.length)
  const goNext = () => setIndex((i) => (i + 1) % photos.length)

  const onTouchStart = (e) => {
    touchStartX.current = e.touches[0].clientX
  }
  const onTouchEnd = (e) => {
    if (touchStartX.current == null) return
    const delta = e.changedTouches[0].clientX - touchStartX.current
    if (Math.abs(delta) > 40) {
      if (delta > 0) goPrev()
      else goNext()
    }
    touchStartX.current = null
  }

  return (
    <div
      className={rootClassName}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      <div className="property-slideshow-viewport">
        {brokenIds.has(photos[index].id) ? (
          <div className="slideshow-image-fallback">
            <ImageIcon width={compact ? 20 : 28} height={compact ? 20 : 28} />
          </div>
        ) : (
          <img
            src={cloudinaryOptimizedUrl(photos[index].url, { width: 600 })}
            srcSet={cloudinarySrcSet(photos[index].url)}
            sizes={IMAGE_SIZES}
            loading="lazy"
            alt=""
            className="property-slideshow-image"
            onClick={() => openFullscreen(index)}
            onError={() => markBroken(photos[index].id)}
          />
        )}
      </div>

        <button type="button" className="slideshow-arrow slideshow-arrow-left" onClick={goPrev} aria-label="Previous photo">
          <ChevronLeftIcon />
        </button>
        <button type="button" className="slideshow-arrow slideshow-arrow-right" onClick={goNext} aria-label="Next photo">
          <ChevronRightIcon />
        </button>

        <span className="slideshow-counter">{index + 1}/{photos.length}</span>

        <div className="slideshow-dots">
          {photos.map((photo, i) => (
            <button
              key={photo.id}
              type="button"
              className={`slideshow-dot${i === index ? ' active' : ''}`}
              onClick={() => setIndex(i)}
              aria-label={`Go to photo ${i + 1}`}
            />
          ))}
        </div>
      </div>
  )
}
