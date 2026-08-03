import { useEffect, useMemo, useRef, useState } from 'react'
import { MapContainer, TileLayer, Marker, useMap, useMapEvents } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png'
import markerIcon from 'leaflet/dist/images/marker-icon.png'
import markerShadow from 'leaflet/dist/images/marker-shadow.png'
import { searchAddress } from '../api/geocoding.js'
import { ExpandIcon, CollapseIcon, LocateIcon } from './icons.jsx'
import useBodyScrollLock from '../hooks/useBodyScrollLock.js'

// Leaflet's default marker icon references relative image paths that don't resolve once
// bundled — re-point them at the actual bundled asset URLs (a well-known Leaflet+bundler fix).
delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
})

const DEFAULT_CENTER = [20.5937, 78.9629] // India — sensible fallback when no coordinates are set yet
const DEFAULT_ZOOM = 5
const PIN_ZOOM = 15

function ClickToPlace({ onPlace }) {
  useMapEvents({
    click(e) {
      onPlace(e.latlng.lat, e.latlng.lng)
    },
  })
  return null
}

function RecenterOnChange({ position, suppressRef }) {
  const map = useMap()
  useEffect(() => {
    if (!position) return
    // The "recenter to current location" button already flies the map there itself (for a
    // smooth animated pan) before updating this position prop — without this check, this
    // effect would immediately fire straight after and snap the view with an instant setView,
    // cutting that fly animation short. It sets this flag right before updating position and
    // we consume it here exactly once.
    if (suppressRef?.current) {
      suppressRef.current = false
      return
    }
    map.setView(position, Math.max(map.getZoom(), PIN_ZOOM))
  }, [position, map, suppressRef])
  return null
}

// Captures the underlying Leaflet map instance into a ref so it can be driven imperatively
// (flyTo) from outside MapContainer — e.g. by the recenter button, which is rendered as a plain
// floating control alongside the map rather than as a child of it (matching how the fullscreen
// toggle and search box are done here).
function MapInstanceCapture({ mapRef }) {
  const map = useMap()
  useEffect(() => {
    mapRef.current = map
  }, [map, mapRef])
  return null
}

// Leaflet measures its container once and caches that size — if the container's actual size
// changes afterwards (a modal finishing its open transition, the fullscreen toggle below, a
// window resize) without Leaflet being told, the map goes blank or shows torn/offset tiles
// until something nudges it. invalidateSize() forces a re-measure; wiring it to mount, resize,
// fullscreen toggles, and clicks covers every case that's bitten this component in practice.
function MapResizeHandler({ fullscreen }) {
  const map = useMap()

  useEffect(() => {
    const raf = requestAnimationFrame(() => map.invalidateSize())
    return () => cancelAnimationFrame(raf)
  }, [map, fullscreen])

  useEffect(() => {
    const handleResize = () => map.invalidateSize()
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [map])

  useEffect(() => {
    const handleClick = () => map.invalidateSize()
    map.on('click', handleClick)
    return () => map.off('click', handleClick)
  }, [map])

  // The most complete trigger: reacts to the container's actual measured size changing for
  // any reason at all (modal open/close, parent flex/grid reflow, orientation change) rather
  // than guessing at specific causes like the mount/resize/click handlers above.
  useEffect(() => {
    const container = map.getContainer()
    if (!container || typeof ResizeObserver === 'undefined') return undefined
    const observer = new ResizeObserver(() => map.invalidateSize())
    observer.observe(container)
    return () => observer.disconnect()
  }, [map])

  return null
}

// Trackpad two-finger scroll/pan and a real mouse wheel both fire plain `wheel` events with no
// way to tell them apart — so Leaflet's built-in scrollWheelZoom treats every trackpad pan
// gesture as a zoom command, causing the map to zoom in/out rapidly while the user is just
// trying to pan around. Browsers set `ctrlKey: true` on wheel events for both real Ctrl/Cmd+
// scroll AND trackpad pinch-to-zoom gestures (a deliberate platform convention), so checking
// that one flag reliably covers "explicit pinch" and "Ctrl + scroll" as the only zoom triggers.
// Everything else (plain two-finger trackpad swipe, plain mouse wheel) pans the map directly —
// preventDefault always fires so the underlying page never scrolls or feels "blocked" either.
//
// Zoom smoothness: a trackpad can fire many wheel ticks with large deltaY per gesture, and
// stepping a full zoom level on every tick made zoom jump drastically. Instead, each tick's
// deltaY is scaled down proportionally (WHEEL_PX_PER_ZOOM_LEVEL px ≈ one zoom level — a large
// value here means more scrolling is needed per level, i.e. finer control), clamped so a single
// frame's accumulated change can never exceed MAX_ZOOM_STEP_PER_TICK, and rapid ticks within
// the same animation frame are batched into one update instead of each firing its own zoom call.
const WHEEL_PX_PER_ZOOM_LEVEL = 500
const MAX_ZOOM_STEP_PER_TICK = 0.05

// When `requireClickToScroll` is set, the whole cooperative pan/zoom behavior below only takes
// over the wheel event once the user has clicked inside the map (`active` true) — until then the
// wheel event is left completely alone so the underlying page scrolls normally, matching the
// "click inside to activate / click outside to release" interaction used on the Property Search
// map. When the prop isn't set (e.g. the property-form address picker), `active` is always true
// and this behaves exactly as before.
//
// `wheelPxPerZoomLevel` (equivalent to Leaflet's native ScrollWheelZoom option of the same name,
// which is unused here since scrollWheelZoom is disabled in favor of this handler) controls how
// many wheel pixels correspond to one full zoom level — lower is more sensitive/faster.
function CooperativeScrollZoom({ onUnmodifiedScroll, active, wheelPxPerZoomLevel = WHEEL_PX_PER_ZOOM_LEVEL }) {
  const map = useMap()

  // `onUnmodifiedScroll` is a new function reference on every AddressMapPicker render (it's
  // declared inline, not memoized). Reading it through a ref — updated on every render but not
  // an effect dependency — means the wheel listener below is attached exactly once per map
  // instance instead of being torn down and rebuilt on every single wheel tick (each tick's
  // hint state update re-renders the parent, which previously recreated this callback and
  // retriggered the effect). That churn was the main source of pan/zoom lag.
  const onUnmodifiedScrollRef = useRef(onUnmodifiedScroll)
  onUnmodifiedScrollRef.current = onUnmodifiedScroll

  // Same ref treatment for `active` — read fresh inside the wheel handler without tearing the
  // listener down and rebuilding it every time the user clicks in/out of the map.
  const activeRef = useRef(active)
  activeRef.current = active

  const wheelPxPerZoomLevelRef = useRef(wheelPxPerZoomLevel)
  wheelPxPerZoomLevelRef.current = wheelPxPerZoomLevel

  useEffect(() => {
    map.scrollWheelZoom.disable()
    const container = map.getContainer()
    // Tracks the "true" continuous zoom target ourselves rather than reading it back from
    // map.getZoom() each frame. Leaflet's setView/setZoomAround always round the zoom it's given
    // to the nearest zoomSnap multiple (see Map._limitZoom) — with a coarse fractional zoomSnap
    // (e.g. 0.25, used for the smooth-zoom Property Search map) that means a small per-tick delta
    // added on top of the already-snapped map.getZoom() keeps rounding back down to the same
    // displayed value, and the zoom appears to "stick" instead of smoothly progressing. Keeping
    // our own unsnapped running total sidesteps that: we always accumulate the real continuous
    // value here, and only the on-screen level gets (harmlessly) snapped by Leaflet for display.
    let virtualZoom = map.getZoom()
    let pendingDelta = 0
    let pendingPoint = null
    let rafId = null

    const flush = () => {
      rafId = null
      if (pendingPoint) {
        // Re-clamp the accumulated total, not just each individual tick — several wheel events
        // can land in the same animation frame (a fast trackpad gesture especially), and summing
        // their already-clamped deltas could still add up to more than one step per frame.
        const clampedTotal = Math.max(-MAX_ZOOM_STEP_PER_TICK, Math.min(MAX_ZOOM_STEP_PER_TICK, pendingDelta))
        virtualZoom = Math.max(map.getMinZoom(), Math.min(map.getMaxZoom(), virtualZoom + clampedTotal))
        map.setZoomAround(pendingPoint, virtualZoom, { animate: false })
      }
      pendingDelta = 0
      pendingPoint = null
    }

    const onWheel = (e) => {
      if (!activeRef.current) return // not activated yet — let the page scroll as normal
      e.preventDefault()
      if (!e.ctrlKey && !e.metaKey) {
        // Two-finger trackpad swipe (or a plain mouse wheel): pan instead of zoom or scrolling
        // the page underneath. Applied directly via the imperative Leaflet API — no React state
        // involved, so this never triggers a component re-render while panning.
        map.panBy([e.deltaX, e.deltaY], { animate: false })
        onUnmodifiedScrollRef.current()
        return
      }
      pendingDelta += -e.deltaY / wheelPxPerZoomLevelRef.current
      pendingPoint = map.mouseEventToContainerPoint(e)
      if (!rafId) rafId = requestAnimationFrame(flush)
    }

    container.addEventListener('wheel', onWheel, { passive: false })
    return () => {
      container.removeEventListener('wheel', onWheel)
      if (rafId) cancelAnimationFrame(rafId)
    }
  }, [map])

  return null
}

// Sets `scrollActive` true the moment the user clicks anywhere inside the map — used together
// with a document-level "click outside" listener (in AddressMapPicker) to implement the
// click-to-activate scroll zoom required on the Property Search map.
function ScrollActivator({ enabled, onActivate }) {
  useMapEvents({
    click() {
      if (enabled) onActivate()
    },
  })
  return null
}

export default function AddressMapPicker({
  latitude,
  longitude,
  onChange,
  fallbackAddress,
  fallbackCityCenter,
  compact = false,
  requireClickToScroll = false,
  smoothZoom = false,
}) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [searching, setSearching] = useState(false)
  const [searchError, setSearchError] = useState(null)
  const [fullscreen, setFullscreen] = useState(false)
  const [scrollHint, setScrollHint] = useState(false)
  const [geolocationFailed, setGeolocationFailed] = useState(false)
  const [locating, setLocating] = useState(false)
  const [locateError, setLocateError] = useState(null)
  // Only meaningful when requireClickToScroll is set — starts disabled and flips on/off as the
  // user clicks inside/outside the map container (see the two effects below).
  const [scrollActive, setScrollActive] = useState(!requireClickToScroll)
  const debounceRef = useRef(null)
  const mapWrapperRef = useRef(null)
  const mapInstanceRef = useRef(null)
  const suppressAutoRecenterRef = useRef(false)
  const autoLocateAttempted = useRef(false)
  const fallbackAttempted = useRef(false)
  const scrollHintTimeoutRef = useRef(null)
  const lastHintResetRef = useRef(0)

  useBodyScrollLock(fullscreen)

  // Click-to-scroll-zoom: clicking outside the map container deactivates scroll zoom again.
  // Only wired up when requireClickToScroll is set — other AddressMapPicker usages (e.g. the
  // property-form address picker) keep the map always scroll-active as before.
  useEffect(() => {
    if (!requireClickToScroll) return undefined
    const onDocumentClick = (e) => {
      if (mapWrapperRef.current && !mapWrapperRef.current.contains(e.target)) {
        setScrollActive(false)
      }
    }
    document.addEventListener('click', onDocumentClick)
    return () => document.removeEventListener('click', onDocumentClick)
  }, [requireClickToScroll])

  useEffect(() => () => clearTimeout(debounceRef.current), [])
  useEffect(() => () => clearTimeout(scrollHintTimeoutRef.current), [])

  // Continuous panning can fire this on every wheel tick — throttle the timer reset itself
  // (not just the visible state) so a fast pan gesture isn't clearing/creating a timer 60+
  // times a second.
  const handleUnmodifiedScroll = () => {
    setScrollHint(true)
    const now = Date.now()
    if (now - lastHintResetRef.current < 200) return
    lastHintResetRef.current = now
    clearTimeout(scrollHintTimeoutRef.current)
    scrollHintTimeoutRef.current = setTimeout(() => setScrollHint(false), 1200)
  }

  useEffect(() => {
    if (!fullscreen) return undefined
    // Capture phase + stopPropagation: this map may be nested inside a Modal, which has its
    // own Escape handler to close itself. Without this, Escape would exit map fullscreen AND
    // close the whole modal in the same keypress, since both listen on document.
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        setFullscreen(false)
      }
    }
    document.addEventListener('keydown', onKeyDown, true)
    return () => document.removeEventListener('keydown', onKeyDown, true)
  }, [fullscreen])

  const hasPosition = latitude !== '' && latitude != null && longitude !== '' && longitude != null
  // Memoized so this keeps the same array reference across re-renders unless lat/lng actually
  // change — otherwise RecenterOnChange's effect (which depends on `position`) fires on every
  // render (e.g. the scrollHint state toggling during a pan) and calls map.setView(), snapping
  // the map straight back to its last committed position immediately after any pan/drag. That
  // fight-the-view loop was the real cause of the reported lag/stutter, not just re-renders.
  const position = useMemo(
    () => (hasPosition ? [Number(latitude), Number(longitude)] : null),
    [hasPosition, latitude, longitude],
  )

  // Default to the browser's current location when no coordinates are set yet — the red pin
  // icon next to the lat/long fields (or a search) let the user override at any point
  // afterwards. Tried exactly once on mount.
  //
  // This only drops the pin — it deliberately does NOT zoom/pan the map there. The map should
  // still open on its wide India overview with just the pin visible somewhere on it; the
  // suppress flag stops RecenterOnChange's effect (which fires right after this position update)
  // from snapping the view in behind our back. Search selection and marker dragging further down
  // are real user actions and are still expected to zoom in to show their result.
  useEffect(() => {
    if (autoLocateAttempted.current || hasPosition) return
    autoLocateAttempted.current = true
    if (!navigator.geolocation) {
      setGeolocationFailed(true)
      return
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        suppressAutoRecenterRef.current = true
        onChange({ latitude: pos.coords.latitude, longitude: pos.coords.longitude })
      },
      () => setGeolocationFailed(true),
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // If geolocation was denied/unavailable, fall back to geocoding the caller-supplied address
  // (e.g. the user's profile address), and if that's also unavailable or fails, drop straight
  // onto a fixed city-center coordinate so a pin is always visible rather than leaving the map
  // on a pin-less world view. Kept as a separate effect (rather than handled directly in the
  // geolocation error callback above) because `fallbackAddress` is usually still loading over
  // the network at the moment geolocation fails — this re-runs once it actually arrives instead
  // of silently doing nothing with a stale/empty value. A short grace period gives that fetch a
  // chance to land before giving up and using the hard-coded city center.
  useEffect(() => {
    if (!geolocationFailed || hasPosition || fallbackAttempted.current) return

    let cancelled = false
    // Same reasoning as the geolocation effect above — these are automatic, not user-driven,
    // so they should only place the pin, not pan/zoom the still-showing overview to it.
    const useCityCenter = () => {
      if (cancelled || fallbackAttempted.current || !fallbackCityCenter) return
      fallbackAttempted.current = true
      suppressAutoRecenterRef.current = true
      onChange(fallbackCityCenter)
    }

    const tryFallbackAddress = async () => {
      if (!fallbackAddress) return
      try {
        const found = await searchAddress(fallbackAddress)
        if (!cancelled && found?.[0]) {
          fallbackAttempted.current = true
          suppressAutoRecenterRef.current = true
          onChange({ latitude: found[0].latitude, longitude: found[0].longitude })
          return
        }
      } catch {
        // fall through to the city-center default below
      }
      useCityCenter()
    }

    if (fallbackAddress) {
      tryFallbackAddress()
      return () => { cancelled = true }
    }

    const timeoutId = setTimeout(useCityCenter, 1500)
    return () => { cancelled = true; clearTimeout(timeoutId) }
  }, [geolocationFailed, fallbackAddress, fallbackCityCenter, hasPosition, onChange])

  const handleQueryChange = (value) => {
    setQuery(value)
    setSearchError(null)
    if (debounceRef.current) clearTimeout(debounceRef.current)
    if (value.trim().length < 3) {
      setResults([])
      return
    }
    debounceRef.current = setTimeout(async () => {
      setSearching(true)
      try {
        const found = await searchAddress(value.trim())
        setResults(found)
      } catch {
        setSearchError('Could not search for that address.')
      } finally {
        setSearching(false)
      }
    }, 500)
  }

  const selectResult = (result) => {
    onChange({ latitude: result.latitude, longitude: result.longitude })
    setQuery(result.displayName)
    setResults([])
  }

  // A click or a marker drag can only ever land on a point already visible in the current
  // viewport — unlike selectResult() above (a searched address can be anywhere), there's no
  // reason to force a zoom change here, so this suppresses RecenterOnChange's forced
  // zoom-to-PIN_ZOOM for this position update. Without it, a single tap/click anywhere on the
  // map while zoomed out (e.g. the default India overview) would snap the zoom straight to 15.
  const handlePlace = (lat, lng) => {
    suppressAutoRecenterRef.current = true
    onChange({ latitude: lat, longitude: lng })
  }

  // Re-fetches the browser's current GPS position, moves the pin there, and smoothly flies the
  // map to it. Keeps whatever zoom level the map is already at (rather than forcing PIN_ZOOM) —
  // consistent with the rest of this component never forcing a zoom jump on a user-driven action.
  const handleRecenter = () => {
    if (!navigator.geolocation) {
      setLocateError('Geolocation is not supported by your browser.')
      return
    }
    setLocating(true)
    setLocateError(null)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude
        const lng = pos.coords.longitude
        const map = mapInstanceRef.current
        suppressAutoRecenterRef.current = true
        onChange({ latitude: lat, longitude: lng }) // moves the marker via the declarative `position` prop
        map?.flyTo([lat, lng], map.getZoom(), { animate: true, duration: 1.5 })
        setLocating(false)
      },
      () => {
        setLocateError('Could not get your current location.')
        setLocating(false)
      },
      { enableHighAccuracy: true },
    )
  }

  // Fractional zoomSnap/zoomDelta give continuous, sub-integer zoom steps instead of harsh whole
  // levels — opted into per-instance via `smoothZoom` (Property Search) rather than switched on
  // globally, so the property-form address picker keeps its existing, even finer-grained 0.05
  // step (matched to MAX_ZOOM_STEP_PER_TICK for near-continuous wheel zoom).
  const zoomSnap = smoothZoom ? 0.25 : 0.05
  const zoomDelta = smoothZoom ? 0.5 : 0.05
  const wheelPxPerZoomLevel = smoothZoom ? 120 : WHEEL_PX_PER_ZOOM_LEVEL

  return (
    <div className="address-map-picker">
      <div className="address-map-latlng-row">
        <input
          type="number"
          step="0.000001"
          min="-90"
          max="90"
          value={latitude ?? ''}
          onChange={(e) => onChange({ latitude: e.target.value === '' ? '' : Number(e.target.value), longitude })}
          placeholder="Lat"
        />
        <input
          type="number"
          step="0.000001"
          min="-180"
          max="180"
          value={longitude ?? ''}
          onChange={(e) => onChange({ latitude, longitude: e.target.value === '' ? '' : Number(e.target.value) })}
          placeholder="Long"
        />
      </div>

      {searchError && <p className="error">{searchError}</p>}
      {locateError && <p className="error">{locateError}</p>}

      <div
        className={`address-map-container${fullscreen ? ' fullscreen' : ''}${compact ? ' compact' : ''}`}
        ref={mapWrapperRef}
      >
        <div className="address-map-search-overlay">
          <div className="address-map-search">
            <input
              value={query}
              onChange={(e) => handleQueryChange(e.target.value)}
              placeholder="Search location…"
            />
            {results.length > 0 && (
              <ul className="address-map-results">
                {results.map((r, i) => (
                  <li key={i}>
                    <button type="button" onClick={() => selectResult(r)}>{r.displayName}</button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          {searching && <p className="muted address-map-searching">Searching…</p>}
        </div>

        <button
          type="button"
          className="address-map-fullscreen-toggle"
          onClick={() => setFullscreen((f) => !f)}
          title={fullscreen ? 'Exit fullscreen' : 'Fullscreen map'}
          aria-label={fullscreen ? 'Exit fullscreen' : 'Fullscreen map'}
        >
          {fullscreen ? <CollapseIcon /> : <ExpandIcon />}
        </button>

        <button
          type="button"
          className="address-map-recenter-btn"
          onClick={handleRecenter}
          disabled={locating}
          title="Recenter to current location"
          aria-label="Recenter to current location"
        >
          <LocateIcon />
        </button>

        {requireClickToScroll && !scrollActive && (
          <div className="address-map-scroll-hint">Click the map to enable scroll zoom</div>
        )}
        {scrollActive && scrollHint && <div className="address-map-scroll-hint">Use Ctrl / ⌘ + scroll to zoom the map</div>}

        <MapContainer
          center={position ?? DEFAULT_CENTER}
          zoom={position ? PIN_ZOOM : DEFAULT_ZOOM}
          zoomSnap={zoomSnap}
          zoomDelta={zoomDelta}
          zoomAnimation
          zoomAnimationThreshold={4}
          easeLinearity={0.25}
          scrollWheelZoom={false}
          dragging={true}
          touchZoom={true}
          tap={true}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <ClickToPlace onPlace={handlePlace} />
          <ScrollActivator enabled={requireClickToScroll && !scrollActive} onActivate={() => setScrollActive(true)} />
          <RecenterOnChange position={position} suppressRef={suppressAutoRecenterRef} />
          <CooperativeScrollZoom
            onUnmodifiedScroll={handleUnmodifiedScroll}
            active={scrollActive}
            wheelPxPerZoomLevel={wheelPxPerZoomLevel}
          />
          <MapResizeHandler fullscreen={fullscreen} />
          <MapInstanceCapture mapRef={mapInstanceRef} />
          {position && (
            <Marker
              position={position}
              draggable
              eventHandlers={{
                dragend: (e) => {
                  const latlng = e.target.getLatLng()
                  handlePlace(latlng.lat, latlng.lng)
                },
              }}
            />
          )}
        </MapContainer>
      </div>
    </div>
  )
}
