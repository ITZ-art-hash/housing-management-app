import { apiClient } from './axiosClient.js'

export const listSavedProperties = (page = 0, size = 10) =>
  apiClient.get('/saved-properties', { params: { page, size } }).then((r) => r.data.data)

export const saveProperty = (propertyId) =>
  apiClient.post('/saved-properties', { propertyId }).then((r) => r.data.data)

export const unsaveProperty = (propertyId) =>
  apiClient.delete(`/saved-properties/${propertyId}`).then((r) => r.data.data)
