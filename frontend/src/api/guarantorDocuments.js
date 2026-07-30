import { apiClient } from './axiosClient.js'

export const listGuarantorDocuments = (tenantId) =>
  apiClient.get(`/tenants/${tenantId}/guarantor-documents`).then((r) => r.data.data)

export const addGuarantorDocument = (tenantId, payload) =>
  apiClient.post(`/tenants/${tenantId}/guarantor-documents`, payload).then((r) => r.data.data)

export const deleteGuarantorDocument = (tenantId, documentId) =>
  apiClient.delete(`/tenants/${tenantId}/guarantor-documents/${documentId}`).then((r) => r.data.data)
