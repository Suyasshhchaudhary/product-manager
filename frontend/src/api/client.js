// Shared fetch wrapper around the Rails API.
//
// Rails is the error boundary: every failure comes back as
//   { error: { status, code, message, details? } }
// so this module only has to turn that envelope into an ApiError the UI can show.
//
// It also owns the JWT: once set, every request carries `Authorization: Bearer <token>`.

export const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000'

const TOKEN_KEY = 'authToken'

export class ApiError extends Error {
  constructor({ status, code, message, details }) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details ?? {}
  }
}

// Storage can throw (private mode, blocked site data), so every access is guarded.
export const tokenStore = {
  get() {
    try { return localStorage.getItem(TOKEN_KEY) } catch { return null }
  },
  set(token) {
    try { localStorage.setItem(TOKEN_KEY, token) } catch { /* session-only then */ }
  },
  clear() {
    try { localStorage.removeItem(TOKEN_KEY) } catch { /* nothing to clear */ }
  },
}

// Called when an authenticated request comes back 401 (expired / revoked token).
let unauthorizedHandler = null
export function onUnauthorized(handler) {
  unauthorizedHandler = handler
  return () => { if (unauthorizedHandler === handler) unauthorizedHandler = null }
}

export async function request(path, options = {}) {
  const token = tokenStore.get()
  let response
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...(token && { Authorization: `Bearer ${token}` }),
        ...options.headers,
      },
    })
  } catch {
    // fetch only rejects on network failure (server down, CORS, offline)
    throw new ApiError({ status: 0, code: 'network_error', message: 'Cannot reach the API server. Is Rails running?' })
  }

  if (response.status === 204) return null

  const body = await response.json().catch(() => null)
  if (!response.ok) {
    const error = new ApiError(body?.error ?? { status: response.status, code: 'unknown', message: response.statusText })
    if (response.status === 401 && token) unauthorizedHandler?.(error)
    throw error
  }
  return body
}
