import { useEffect, useRef, useState } from 'react'
import Modal from './Modal.jsx'
import { useImageLightbox } from '../contexts/ImageLightboxContext.jsx'

// In-browser camera photo capture, offered as an additional way to get a photo file alongside
// the existing "+ Add Photos" file input (CategoryPhotoSection) — it never replaces that input,
// it just hands back a File the same shape a <input type="file"> would.
export default function CameraCapture({ onCapture, onClose }) {
  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const streamRef = useRef(null)

  const [error, setError] = useState(null)
  const [starting, setStarting] = useState(true)
  const [facing, setFacing] = useState('environment')
  const [hasMultipleCameras, setHasMultipleCameras] = useState(false)
  const [flashOn, setFlashOn] = useState(false)
  const [gridOn, setGridOn] = useState(false)
  const [capturedBlob, setCapturedBlob] = useState(null)
  const [capturedPreview, setCapturedPreview] = useState(null)

  const { openLightbox } = useImageLightbox()

  const stopStream = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
  }

  const startStream = async (facingMode) => {
    stopStream()
    setStarting(true)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode } })
      streamRef.current = stream
      if (videoRef.current) videoRef.current.srcObject = stream
      setError(null)
    } catch {
      setError('Unable to access the camera. Check permissions and try again.')
    } finally {
      setStarting(false)
    }
  }

  useEffect(() => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Camera not available on this device/browser.')
      setStarting(false)
      return undefined
    }
    startStream(facing)
    navigator.mediaDevices.enumerateDevices?.()
      .then((devices) => setHasMultipleCameras(devices.filter((d) => d.kind === 'videoinput').length > 1))
      .catch(() => {})
    return () => stopStream()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => () => {
    if (capturedPreview) URL.revokeObjectURL(capturedPreview)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const toggleFacing = () => {
    const next = facing === 'user' ? 'environment' : 'user'
    setFacing(next)
    setFlashOn(false)
    startStream(next)
  }

  const toggleFlash = async () => {
    const track = streamRef.current?.getVideoTracks?.()[0]
    if (!track) return
    try {
      await track.applyConstraints({ advanced: [{ torch: !flashOn }] })
      setFlashOn((f) => !f)
    } catch {
      // Most laptop/desktop cameras (and many phone browsers) don't support the torch
      // constraint — best-effort only, silently ignored so it never blocks capture.
    }
  }

  const handleCapture = () => {
    const video = videoRef.current
    const canvas = canvasRef.current
    if (!video || !canvas) return
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height)
    canvas.toBlob((blob) => {
      if (!blob) return
      setCapturedBlob(blob)
      setCapturedPreview(URL.createObjectURL(blob))
      stopStream()
    }, 'image/jpeg', 0.92)
  }

  const handleRetake = () => {
    if (capturedPreview) URL.revokeObjectURL(capturedPreview)
    setCapturedBlob(null)
    setCapturedPreview(null)
    startStream(facing)
  }

  const handleAccept = () => {
    if (!capturedBlob) return
    onCapture(new File([capturedBlob], 'capture.jpg', { type: 'image/jpeg' }))
    stopStream()
    onClose()
  }

  const handleClose = () => {
    stopStream()
    onClose()
  }

  return (
    <Modal title="Capture Photo" onClose={handleClose} maxWidth="560px">
      <div className="camera-capture">
        {error && <p className="error">{error}</p>}

        {!error && (
          <div className="camera-capture-viewport">
            {!capturedPreview ? (
              <>
                <video ref={videoRef} autoPlay playsInline muted className="camera-capture-video" />
                {gridOn && (
                  <div className="camera-capture-grid" aria-hidden="true">
                    <span className="camera-capture-grid-line camera-capture-grid-line-v1" />
                    <span className="camera-capture-grid-line camera-capture-grid-line-v2" />
                    <span className="camera-capture-grid-line camera-capture-grid-line-h1" />
                    <span className="camera-capture-grid-line camera-capture-grid-line-h2" />
                  </div>
                )}
              </>
            ) : (
              <img
                src={capturedPreview}
                alt="Captured preview"
                className="camera-capture-preview zoomable-image"
                onClick={() => openLightbox(capturedPreview, 'Captured preview')}
              />
            )}
          </div>
        )}

        <canvas ref={canvasRef} style={{ display: 'none' }} />

        {!error && !capturedPreview && (
          <div className="camera-capture-controls">
            <button type="button" className="secondary" onClick={() => setGridOn((g) => !g)}>
              {gridOn ? 'Hide grid' : 'Show grid'}
            </button>
            <button type="button" className="secondary" onClick={toggleFlash}>
              {flashOn ? 'Flash off' : 'Flash on'}
            </button>
            {hasMultipleCameras && (
              <button type="button" className="secondary" onClick={toggleFacing}>Flip camera</button>
            )}
            <button type="button" onClick={handleCapture} disabled={starting}>Capture</button>
          </div>
        )}

        {capturedPreview && (
          <div className="form-actions">
            <button type="button" className="secondary" onClick={handleRetake}>Retake</button>
            <button type="button" onClick={handleAccept}>Use Photo</button>
          </div>
        )}
      </div>
    </Modal>
  )
}
