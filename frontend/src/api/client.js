import axios from 'axios'

const API_URL = import.meta.env.VITE_API_URL ?? 'http://127.0.0.1:8000/api'

const ACCESS_KEY = 'jobbie_access'
const REFRESH_KEY = 'jobbie_refresh'

export const tokens = {
  get access() {
    return localStorage.getItem(ACCESS_KEY)
  },
  get refresh() {
    return localStorage.getItem(REFRESH_KEY)
  },
  set({ access, refresh }) {
    if (access) localStorage.setItem(ACCESS_KEY, access)
    if (refresh) localStorage.setItem(REFRESH_KEY, refresh)
  },
  clear() {
    localStorage.removeItem(ACCESS_KEY)
    localStorage.removeItem(REFRESH_KEY)
  },
}

export const api = axios.create({ baseURL: API_URL })

// Before every request: attach the access token, if we have one.
api.interceptors.request.use((config) => {
  const token = tokens.access
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

let refreshInFlight = null

// After every response: if the token expired, get a new one and try again once.
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config
    const status = error.response?.status
    const isLogin = original?.url?.includes('/auth/login/')

    if (status === 401 && !isLogin && !original._retried && tokens.refresh) {
      original._retried = true
      try {
        refreshInFlight =
          refreshInFlight ??
          axios
            .post(`${API_URL}/auth/token/refresh/`, { refresh: tokens.refresh })
            .finally(() => {
              refreshInFlight = null
            })
        const { data } = await refreshInFlight
        tokens.set({ access: data.access })
        original.headers.Authorization = `Bearer ${data.access}`
        return api(original)
      } catch {
        tokens.clear()
        window.dispatchEvent(new Event('jobbie:logout'))
      }
    }
    return Promise.reject(error)
  },
)

// Turns an API error into one short sentence a person can read.
export function errorMessage(error) {
  const data = error.response?.data
  if (!data) return 'Cannot reach the server. Is it running?'
  if (typeof data.detail === 'string') return data.detail
  const first = Object.entries(data)[0]
  if (first) {
    const [field, messages] = first
    return `${field}: ${[].concat(messages).join(' ')}`
  }
  return 'Something went wrong. Please try again.'
}