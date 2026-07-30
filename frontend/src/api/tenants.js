import { apiClient } from './axiosClient.js'

export const getMyTenantProfile = () =>
  apiClient.get('/tenants/me').then((r) => r.data.data)

export const saveMyTenantProfile = (payload) =>
  apiClient.put('/tenants/me', payload).then((r) => r.data.data)

export const listTenantProfiles = (page = 0, size = 20) =>
  apiClient.get('/tenants', { params: { page, size } }).then((r) => r.data.data)

export const updateTenantProfile = (id, payload) =>
  apiClient.put(`/tenants/${id}`, payload).then((r) => r.data.data)

export const deleteTenantProfile = (id) =>
  apiClient.delete(`/tenants/${id}`).then((r) => r.data.data)

export const updateTenantVerification = (id, payload) =>
  apiClient.patch(`/tenants/${id}/verification`, payload).then((r) => r.data.data)
