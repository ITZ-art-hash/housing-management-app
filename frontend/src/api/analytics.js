import { apiClient } from './axiosClient.js'

export const getAvgPriceByRange = () =>
  apiClient.get('/analytics/avg-price-by-range').then((r) => r.data.data)

export const getOccupancyByBedrooms = () =>
  apiClient.get('/analytics/occupancy-by-bedrooms').then((r) => r.data.data)

export const getConditionPriceCorrelation = () =>
  apiClient.get('/analytics/condition-vs-price-correlation').then((r) => r.data.data)

export const getTopDemandedFeatures = () =>
  apiClient.get('/analytics/top-demanded-features').then((r) => r.data.data)

// Renter-scoped analytics — rangeDays is one of 7 | 30 | 90 | a custom integer.
export const getRenterAnalyticsOverview = (rangeDays = 30) =>
  apiClient.get('/analytics/renter/overview', { params: { rangeDays } }).then((r) => r.data.data)

export const getRenterViewsTimeseries = (rangeDays = 30) =>
  apiClient.get('/analytics/renter/views-timeseries', { params: { rangeDays } }).then((r) => r.data.data)

export const getRenterInquiriesByProperty = (rangeDays = 30) =>
  apiClient.get('/analytics/renter/inquiries-by-property', { params: { rangeDays } }).then((r) => r.data.data)

export const getRenterInquiriesTimeseries = (rangeDays = 30) =>
  apiClient.get('/analytics/renter/inquiries-timeseries', { params: { rangeDays } }).then((r) => r.data.data)
