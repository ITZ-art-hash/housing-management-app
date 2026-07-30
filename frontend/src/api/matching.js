import { apiClient } from './axiosClient.js'

export const getMatches = (tenantId) =>
  apiClient.get(`/match/tenant/${tenantId}`).then((r) => r.data.data)
