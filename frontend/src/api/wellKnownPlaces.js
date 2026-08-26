import { apiClient } from './axiosClient.js'

export const listPlaces = (page = 0, size = 20) =>
  apiClient.get('/places', { params: { page, size } }).then((r) => r.data.data)

export const searchPlaces = (query) =>
  apiClient.get('/places/search', { params: { query } }).then((r) => r.data.data)

export const getNearbyPlaces = (latitude, longitude, radiusKm = 5) =>
  apiClient.get('/places/nearby', { params: { latitude, longitude, radiusKm } }).then((r) => r.data.data)

export const createPlace = (payload) =>
  apiClient.post('/places', payload).then((r) => r.data.data)

export const updatePlace = (id, payload) =>
  apiClient.put(`/places/${id}`, payload).then((r) => r.data.data)

export const deletePlace = (id) =>
  apiClient.delete(`/places/${id}`).then((r) => r.data.data)
