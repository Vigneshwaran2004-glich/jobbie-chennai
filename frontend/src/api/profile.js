import { api } from './client.js'

export async function updateProfile(payload) {
  const { data } = await api.patch('/auth/me/', payload)
  return data
}

export async function changePassword(oldPassword, newPassword) {
  const { data } = await api.post('/auth/change-password/', {
    old_password: oldPassword,
    new_password: newPassword,
  })
  return data
}

export async function requestVerification(note) {
  const { data } = await api.post('/auth/request-verification/', { note })
  return data
}