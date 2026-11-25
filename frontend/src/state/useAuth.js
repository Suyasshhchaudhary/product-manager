import { useCallback, useEffect, useState } from 'react'
import { authApi } from '../api/auth'
import { onUnauthorized, tokenStore } from '../api/client'

// status: 'checking' (validating a stored token) | 'signedOut' | 'signedIn'
export function useAuth() {
  const [user, setUser] = useState(null)
  const [status, setStatus] = useState(() => (tokenStore.get() ? 'checking' : 'signedOut'))
  const [sessionExpired, setSessionExpired] = useState(false)

  const signOutLocally = useCallback(() => {
    tokenStore.clear()
    setUser(null)
    setStatus('signedOut')
  }, [])

  // Restore the session from a stored token
  useEffect(() => {
    if (status !== 'checking') return
    let cancelled = false
    authApi.me()
      .then(({ user }) => { if (!cancelled) { setUser(user); setStatus('signedIn') } })
      .catch((err) => {
        if (cancelled) return
        // Keep the token if the server is just unreachable; drop it otherwise
        if (err.code === 'network_error') { setStatus('signedOut') } else { signOutLocally() }
      })
    return () => { cancelled = true }
  }, [status, signOutLocally])

  // Any 401 on an authenticated request means the token expired or was revoked
  useEffect(() => onUnauthorized(() => {
    setSessionExpired(true)
    signOutLocally()
  }), [signOutLocally])

  const authenticate = useCallback(async (apiCall) => {
    const { user, token } = await apiCall()
    tokenStore.set(token)
    setSessionExpired(false)
    setUser(user)
    setStatus('signedIn')
  }, [])

  const login = useCallback((credentials) => authenticate(() => authApi.login(credentials)), [authenticate])
  const signup = useCallback((details) => authenticate(() => authApi.signup(details)), [authenticate])

  const logout = useCallback(async () => {
    // Revoke server-side; sign out locally even if that fails
    await authApi.logout().catch(() => {})
    signOutLocally()
  }, [signOutLocally])

  return { user, status, sessionExpired, login, signup, logout }
}
