import { request } from './client'

const BASE = '/api/v1/auth'

// signup/login resolve to { user, token }; the caller stores the token.
export const authApi = {
  signup: (user) => request(`${BASE}/signup`, { method: 'POST', body: JSON.stringify({ user }) }),
  login: (user) => request(`${BASE}/login`, { method: 'POST', body: JSON.stringify({ user }) }),
  logout: () => request(`${BASE}/logout`, { method: 'DELETE' }),
  me: () => request(`${BASE}/me`),
}
