import { apiClient } from './axiosClient.js'

export const listProperties = (page = 0, size = 20) =>
  apiClient.get('/properties', { params: { page, size } }).then((r) => r.data.data)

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
