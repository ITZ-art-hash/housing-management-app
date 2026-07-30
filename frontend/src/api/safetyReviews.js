import { apiClient } from './axiosClient.js'

export const listSafetyReviews = (propertyId) =>
  apiClient.get(`/properties/${propertyId}/safety-reviews`).then((r) => r.data.data)

export const addSafetyReview = (propertyId, payload) =>
  apiClient.post(`/properties/${propertyId}/safety-reviews`, payload).then((r) => r.data.data)

export const deleteSafetyReview = (propertyId, reviewId) =>
  apiClient.delete(`/properties/${propertyId}/safety-reviews/${reviewId}`).then((r) => r.data.data)
