import { apiClient } from './axiosClient.js'

export const reportOutage = (propertyId, { powerBackupUsed, notes } = {}) =>
  apiClient.post(`/properties/${propertyId}/outages`, { powerBackupUsed, notes }).then((r) => r.data.data)

export const resolveOutage = (propertyId, outageId) =>
  apiClient.patch(`/properties/${propertyId}/outages/${outageId}/resolve`).then((r) => r.data.data)

export const getActiveOutage = (propertyId) =>
  apiClient.get(`/properties/${propertyId}/outages/active`).then((r) => r.data.data)

export const listOutageHistory = (propertyId, page = 0, size = 10) =>
  apiClient.get(`/properties/${propertyId}/outages`, { params: { page, size } }).then((r) => r.data.data)
