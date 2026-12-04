import { useCallback, useEffect, useMemo, useState } from 'react'
import { api, tokens } from '../api/client.js'
import { AuthContext } from './authContext.js'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(Boolean(tokens.access || tokens.refresh))

  const loadUser = useCallback(async () => {
    try {
      const { data } = await api.get('/auth/me/')
      setUser(data)
      return data
    } catch {
      tokens.clear()
      setUser(null)
      return null
    } finally {
      setLoading(false)
    }
  }, [])

  // On first load: if we have saved tokens, find out who the user is.
  useEffect(() => {
    if (tokens.access || tokens.refresh) {
      loadUser()
    }
  }, [loadUser])

  // If the API helper gives up refreshing, it announces a logout.
  useEffect(() => {
    const onLogout = () => setUser(null)
    window.addEventListener('jobbie:logout', onLogout)
    return () => window.removeEventListener('jobbie:logout', onLogout)
  }, [])

  const login = useCallback(
    async (username, password) => {
      const { data } = await api.post('/auth/login/', { username, password })
      tokens.set(data)
      return loadUser()
    },
    [loadUser],
  )

  const register = useCallback(
    async (fields) => {
      await api.post('/auth/register/', fields)
      return login(fields.username, fields.password)
    },
    [login],
  )

  const logout = useCallback(() => {
    tokens.clear()
    setUser(null)
  }, [])

  const value = useMemo(
    () => ({ user, loading, login, register, logout, refreshUser: loadUser }),
    [user, loading, login, register, logout, loadUser],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}