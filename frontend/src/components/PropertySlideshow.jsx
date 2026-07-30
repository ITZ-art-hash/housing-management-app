import { useEffect, useRef, useState } from 'react'
import { ChevronLeftIcon, ChevronRightIcon, ImageIcon } from './icons.jsx'
import { cloudinaryOptimizedUrl, cloudinarySrcSet } from '../api/cloudinary.js'
import useBodyScrollLock from '../hooks/useBodyScrollLock.js'

const IMAGE_SIZES = '(max-width: 480px) 100vw, (max-width: 768px) 50vw, 320px'

export default function PropertySlideshow({ photos, intervalMs = 4000, compact = false }) {
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const [lightboxOpen, setLightboxOpen] = useState(false)
  const touchStartX = useRef(null)

  useBodyScrollLock(lightboxOpen)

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

  useEffect(() => {
    if (!lightboxOpen) return undefined
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setLightboxOpen(false)
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [lightboxOpen])

  const rootClassName = `property-slideshow${compact ? ' compact' : ''}`

  const lightbox = photos.length > 0 && lightboxOpen && (
    <div className="slideshow-lightbox" onClick={() => setLightboxOpen(false)}>
      <button
        type="button"
        className="slideshow-lightbox-close"
        onClick={() => setLightboxOpen(false)}
        aria-label="Close"
      >
        ×
      </button>
      <img
        src={cloudinaryOptimizedUrl(photos[index].url, { width: 1600 })}
        alt=""
        className="slideshow-lightbox-image"
        onClick={(e) => e.stopPropagation()}
      />
    </div>
  )

  if (photos.length === 0) {
    return (
      <div className={`${rootClassName} slideshow-placeholder`}>
        <ImageIcon width={compact ? 20 : 28} height={compact ? 20 : 28} />
      </div>
    )
  }

  if (photos.length === 1) {
    return (
      <>
        <div className={rootClassName}>
          <img
            src={cloudinaryOptimizedUrl(photos[0].url, { width: 600 })}
            srcSet={cloudinarySrcSet(photos[0].url)}
            sizes={IMAGE_SIZES}
            loading="lazy"
            alt=""
            className="property-slideshow-image"
            onClick={() => setLightboxOpen(true)}
          />
        </div>
        {lightbox}
      </>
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
    <>
      <div
        className={rootClassName}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        <div className="property-slideshow-viewport">
          <img
            src={cloudinaryOptimizedUrl(photos[index].url, { width: 600 })}
            srcSet={cloudinarySrcSet(photos[index].url)}
            sizes={IMAGE_SIZES}
            loading="lazy"
            alt=""
            className="property-slideshow-image"
            onClick={() => setLightboxOpen(true)}
          />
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
      {lightbox}
    </>
  )
}
