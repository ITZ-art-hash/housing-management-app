import { apiClient } from './axiosClient.js'

// Tenant sends an inquiry on a property; lands in the owning renter's "received" inbox.
export const createInquiry = (propertyId, message) =>
  apiClient.post('/inquiries', { propertyId, message }).then((r) => r.data.data)

export const listSentInquiries = (page = 0, size = 10) =>
  apiClient.get('/inquiries/sent', { params: { page, size } }).then((r) => r.data.data)

export const listReceivedInquiries = (page = 0, size = 10, params = {}) =>
  apiClient.get('/inquiries/received', { params: { page, size, ...params } }).then((r) => r.data.data)

// status: 'READ' | 'ARCHIVED' — 'NEW' and 'RESPONDED' are set server-side (creation / respond).
export const setInquiryStatus = (id, status) =>
  apiClient.patch(`/inquiries/${id}/status`, { status }).then((r) => r.data.data)

export const respondToInquiry = (id, responseMessage) =>
  apiClient.post(`/inquiries/${id}/respond`, { responseMessage }).then((r) => r.data.data)
