import { api } from './client.js'

export async function fetchCategories() {
  const { data } = await api.get('/categories/')
  return data
}

export async function fetchJobs({ lat, lng, radiusKm, category }) {
  const params = { lat, lng }
  if (radiusKm) params.radius_km = radiusKm
  if (category) params.category = category
  const { data } = await api.get('/jobs/', { params })
  return data
}

export async function fetchJob(id) {
  const { data } = await api.get(`/jobs/${id}/`)
  return data
}

export async function fetchUserReviews(userId) {
  const { data } = await api.get(`/users/${userId}/reviews/`)
  return data
}

export async function fetchMyApplications() {
  const { data } = await api.get('/applications/mine/')
  return data
}

export async function applyToJob(id, message) {
  const { data } = await api.post(`/jobs/${id}/apply/`, message ? { message } : {})
  return data
}

export async function fetchMyJobs() {
  const { data } = await api.get('/jobs/mine/')
  return data
}

export async function createJob(payload) {
  const { data } = await api.post('/jobs/', payload)
  return data
}

export async function fetchJobApplications(id) {
  const { data } = await api.get(`/jobs/${id}/applications/`)
  return data
}

export async function decideApplication(applicationId, decision) {
  const { data } = await api.post(`/applications/${applicationId}/${decision}/`)
  return data
}

export async function startJob(id) {
  const { data } = await api.post(`/jobs/${id}/start/`)
  return data
}

export async function completeJob(id) {
  const { data } = await api.post(`/jobs/${id}/complete/`)
  return data
}

export async function cancelJob(id) {
  const { data } = await api.post(`/jobs/${id}/cancel/`)
  return data
}

export async function markPaid(applicationId) {
  const { data } = await api.post(`/applications/${applicationId}/mark-paid/`)
  return data
}

export async function withdrawApplication(applicationId) {
  const { data } = await api.post(`/applications/${applicationId}/withdraw/`)
  return data
}

export async function fetchMyReviews() {
  const { data } = await api.get('/reviews/mine/')
  return data
}

export async function createReview(jobId, payload) {
  const { data } = await api.post(`/jobs/${jobId}/reviews/`, payload)
  return data
}

export async function createReport(payload) {
  const { data } = await api.post('/reports/', payload)
  return data
}

export async function uploadJobPhoto(jobId, file) {
  const form = new FormData()
  form.append('image', file)
  const { data } = await api.post(`/jobs/${jobId}/photos/`, form)
  return data
}

export async function deleteJobPhoto(jobId, photoId) {
  await api.delete(`/jobs/${jobId}/photos/${photoId}/`)
}

export async function updateJob(id, payload) {
  const { data } = await api.patch(`/jobs/${id}/`, payload)
  return data
}