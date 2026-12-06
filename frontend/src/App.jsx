import { API_URL } from './api/client'
import AuthForm from './components/AuthForm'
import ErrorBoundary from './components/ErrorBoundary'
import ProductsPage from './components/ProductsPage'
import { useAuth } from './state/useAuth'

export default function App() {
  const { user, status, sessionExpired, login, signup, logout } = useAuth()

  return (
    <>
      <nav className="navbar bg-dark" data-bs-theme="dark">
        <div className="container">
          <span className="navbar-brand mb-0 h1">Product Manager</span>
          <div className="d-flex align-items-center gap-2">
            {user && <span className="navbar-text small d-none d-sm-inline">{user.email}</span>}
            <a className="btn btn-sm btn-outline-light" href={`${API_URL}/api-docs`} target="_blank" rel="noreferrer">
              API docs
            </a>
            {user && <button type="button" className="btn btn-sm btn-light" onClick={logout}>Log out</button>}
          </div>
        </div>
      </nav>

      <main className="container py-4">
        {/* Page-level boundary: a render crash here keeps the navbar (and Log out) usable.
            resetKeys clears the error when the user signs in or out. */}
        <ErrorBoundary resetKeys={[status, user?.id]}>
          {status === 'checking' && (
            <div className="text-center py-5"><span className="spinner-border" role="status" aria-label="Loading" /></div>
          )}
          {status === 'signedOut' && <AuthForm onLogin={login} onSignup={signup} sessionExpired={sessionExpired} />}
          {status === 'signedIn' && <ProductsPage />}
        </ErrorBoundary>
      </main>
    </>
  )
}
