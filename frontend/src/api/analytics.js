import { apiClient } from './axiosClient.js'

export const getAvgPriceByRange = () =>
  apiClient.get('/analytics/avg-price-by-range').then((r) => r.data.data)

export const getOccupancyByBedrooms = () =>
  apiClient.get('/analytics/occupancy-by-bedrooms').then((r) => r.data.data)

export const getConditionPriceCorrelation = () =>
  apiClient.get('/analytics/condition-vs-price-correlation').then((r) => r.data.data)

export const getTopDemandedFeatures = () =>
  apiClient.get('/analytics/top-demanded-features').then((r) => r.data.data)
