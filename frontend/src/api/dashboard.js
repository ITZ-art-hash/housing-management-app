import { apiClient } from './axiosClient.js'

export const getDashboardSummary = () =>
  apiClient.get('/dashboard/summary').then((r) => r.data.data)
