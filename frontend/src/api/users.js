import { apiClient } from './axiosClient.js'

export const getMe = () => apiClient.get('/users/me').then((r) => r.data.data)

export const listUsers = (page = 0, size = 20) =>
  apiClient.get('/admin/users', { params: { page, size } }).then((r) => r.data.data)

export const setUserStatus = (userId, active) =>
  apiClient.patch(`/admin/users/${userId}/status`, { active }).then((r) => r.data.data)

export const setUserVerified = (userId, verified) =>
  apiClient.patch(`/admin/users/${userId}/verification`, { verified }).then((r) => r.data.data)

export const deleteUser = (userId) =>
  apiClient.delete(`/admin/users/${userId}`).then((r) => r.data.data)

// Admin approves/rejects a renter's ID-proof verification — gates whether that renter can
// post properties (see PropertyController: create requires renterVerificationStatus=VERIFIED).
export const setRenterVerification = (userId, status) =>
  apiClient.patch(`/admin/users/${userId}/renter-verification`, { status }).then((r) => r.data.data)
