import { apiClient } from './axiosClient.js'

export const listProperties = (page = 0, size = 20) =>
  apiClient.get('/properties', { params: { page, size } }).then((r) => r.data.data)

// Public, unauthenticated browsing feed — only active/AVAILABLE listings, no Authorization
// header required (see backend SecurityConfig.PUBLIC_URLS).
export const listPublicProperties = (page = 0, size = 200) =>
  apiClient.get('/properties/public', { params: { page, size } }).then((r) => r.data.data)

export const getProperty = (id) =>
  apiClient.get(`/properties/${id}`).then((r) => r.data.data)

export const createProperty = (payload) =>
  apiClient.post('/properties', payload).then((r) => r.data.data)

export const updateProperty = (id, payload) =>
  apiClient.put(`/properties/${id}`, payload).then((r) => r.data.data)

export const deleteProperty = (id) =>
  apiClient.delete(`/properties/${id}`).then((r) => r.data.data)

export const searchProperties = (params, page = 0, size = 20) =>
  apiClient
    .get('/properties/search', { params: { ...params, page, size } })
    .then((r) => r.data.data)

export const listPropertyPhotos = (id) =>
  apiClient.get(`/properties/${id}/photos`).then((r) => r.data.data)

export const uploadPropertyPhoto = (id, category, url, publicId, customLabel) =>
  apiClient
    .post(`/properties/${id}/photos`, { category, url, publicId, customLabel })
    .then((r) => r.data.data)

export const deletePropertyPhoto = (id, photoId) =>
  apiClient.delete(`/properties/${id}/photos/${photoId}`).then((r) => r.data.data)

// Renter-scoped — only the signed-in renter's own listings (role ROLE_RENTER, backend enforces
// ownership so a renter can never see another renter's properties through this endpoint).
export const listMyProperties = (page = 0, size = 10, params = {}) =>
  apiClient.get('/properties/mine', { params: { page, size, ...params } }).then((r) => r.data.data)

// Toggles a listing between active/inactive without deleting it — reuses BaseEntity.active
// rather than a separate lifecycle-status field.
export const setPropertyActive = (id, active) =>
  apiClient.patch(`/properties/${id}/status`, { active }).then((r) => r.data.data)

// Simulated payment flow (see backend comments — no real payment gateway is wired up).
// paymentMethod is optional — only required when the response says a payment is actually needed.
export const goLiveProperty = (id, paymentMethod) =>
  apiClient.post(`/properties/${id}/go-live`, paymentMethod ? { paymentMethod } : {}).then((r) => r.data.data)
