import { useEffect } from 'react'

// Module-level counter so nested/stacked overlays (e.g. a confirm dialog opened
// over a form modal) don't restore background scroll while one of them is still open.
let lockCount = 0
let scrollY = 0
let original = {}

export default function useBodyScrollLock(active = true) {
  useEffect(() => {
    if (!active) return undefined

    if (lockCount === 0) {
      scrollY = window.scrollY
      original = {
        htmlOverflow: document.documentElement.style.overflow,
        bodyOverflow: document.body.style.overflow,
        bodyPosition: document.body.style.position,
        bodyTop: document.body.style.top,
        bodyWidth: document.body.style.width,
      }

      // Plain `overflow: hidden` on body alone doesn't reliably block touch-scroll on
      // iOS Safari, and some browsers scroll the <html> root rather than <body>. Pinning
      // body in place at the current scroll offset blocks scrolling everywhere and lets
      // us restore the exact position on unlock.
      document.documentElement.style.overflow = 'hidden'
      document.body.style.overflow = 'hidden'
      document.body.style.position = 'fixed'
      document.body.style.top = `-${scrollY}px`
      document.body.style.width = '100%'
    }
    lockCount++

    return () => {
      lockCount--
      if (lockCount === 0) {
        document.documentElement.style.overflow = original.htmlOverflow
        document.body.style.overflow = original.bodyOverflow
        document.body.style.position = original.bodyPosition
        document.body.style.top = original.bodyTop
        document.body.style.width = original.bodyWidth
        window.scrollTo(0, scrollY)
      }
    }
  }, [active])
}
