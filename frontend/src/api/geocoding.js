import { apiClient } from './axiosClient.js'

export const searchAddress = (query) =>
  apiClient.get('/geocode', { params: { query } }).then((r) => r.data.data)
