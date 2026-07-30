import { apiClient } from './axiosClient.js'

export const getMyProfile = () =>
  apiClient.get('/profile/me').then((r) => r.data.data)

export const updateMyProfile = (payload) =>
  apiClient.put('/profile/update', payload).then((r) => r.data.data)

export const changeMyPassword = (payload) =>
  apiClient.put('/profile/change-password', payload).then((r) => r.data.data)
