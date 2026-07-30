import { apiClient } from './axiosClient.js'

export const getRoommateMatches = (tenantId) =>
  apiClient.get(`/roommates/tenant/${tenantId}`).then((r) => r.data.data)
