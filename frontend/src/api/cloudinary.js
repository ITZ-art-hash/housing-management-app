const CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME
const UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET

export const uploadToCloudinary = async (file, folder) => {
  const formData = new FormData()
  formData.append('file', file)
  formData.append('upload_preset', UPLOAD_PRESET)
  formData.append('folder', folder)

  const response = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`, {
    method: 'POST',
    body: formData,
  })
  if (!response.ok) {
    const err = await response.json().catch(() => null)
    throw new Error(err?.error?.message || 'Failed to upload photo')
  }
  const data = await response.json()
  return { url: data.secure_url, publicId: data.public_id }
}

// Uses Cloudinary's /auto/upload endpoint (resource_type=auto), which accepts PDFs and other
// documents as well as images — unlike uploadToCloudinary above, which is hardcoded to /image/upload.
// Used for guarantor document uploads (parent/sponsor letters etc., not just photos).
// Note: this still goes through the same unsigned upload preset as photo uploads — if that
// preset is restricted to image formats in the Cloudinary dashboard, non-image uploads (e.g.
// PDFs) will be rejected there; the preset's allowed formats may need to be widened.
export const uploadDocumentToCloudinary = async (file, folder) => {
  const formData = new FormData()
  formData.append('file', file)
  formData.append('upload_preset', UPLOAD_PRESET)
  formData.append('folder', folder)

  const response = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/auto/upload`, {
    method: 'POST',
    body: formData,
  })
  if (!response.ok) {
    const err = await response.json().catch(() => null)
    throw new Error(err?.error?.message || 'Failed to upload document')
  }
  const data = await response.json()
  return { url: data.secure_url, publicId: data.public_id }
}

// Inserts Cloudinary's auto-format/auto-quality transformation (+ optional width) into a secure_url.
export const cloudinaryOptimizedUrl = (url, { width } = {}) =>
  url?.includes('/upload/')
    ? url.replace('/upload/', `/upload/${width ? `f_auto,q_auto,w_${width}` : 'f_auto,q_auto'}/`)
    : url

// Builds a srcset string from multiple width-transformed variants of the same secure_url.
export const cloudinarySrcSet = (url, widths = [300, 600, 900]) =>
  url?.includes('/upload/')
    ? widths.map((w) => `${cloudinaryOptimizedUrl(url, { width: w })} ${w}w`).join(', ')
    : undefined
