import { useState } from 'react'
import Alert from './Alert'

const EMPTY = { email: '', password: '', password_confirmation: '' }

// Login / sign-up card. Like ProductForm, validation is left to Rails:
// field errors come back in the 422 envelope's `details`.
export default function AuthForm({ onLogin, onSignup, sessionExpired }) {
  const [mode, setMode] = useState('login')
  const [values, setValues] = useState(EMPTY)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(null)
  const [fieldErrors, setFieldErrors] = useState({})

  const isSignup = mode === 'signup'

  const switchMode = () => {
    setMode(isSignup ? 'login' : 'signup')
    setError(null)
    setFieldErrors({})
  }

  const handleChange = (e) => setValues((v) => ({ ...v, [e.target.name]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    setError(null)
    setFieldErrors({})
    try {
      if (isSignup) {
        await onSignup(values)
      } else {
        await onLogin({ email: values.email, password: values.password })
      }
    } catch (err) {
      if (err.code === 'validation_failed') setFieldErrors(err.details)
      else setError(err)
      setSubmitting(false)
    }
  }

  const field = (name, label, props) => {
    const errors = fieldErrors[name]
    return (
      <div className="mb-3">
        <label htmlFor={`auth-${name}`} className="form-label">{label}</label>
        <input
          id={`auth-${name}`}
          name={name}
          className={`form-control${errors ? ' is-invalid' : ''}`}
          value={values[name]}
          onChange={handleChange}
          disabled={submitting}
          {...props}
        />
        {errors && <div className="invalid-feedback">{errors.join(', ')}</div>}
      </div>
    )
  }

  return (
    <div className="row justify-content-center">
      <div className="col-sm-10 col-md-7 col-lg-5">
        {sessionExpired && !error && (
          <div className="alert alert-warning" role="alert">Your session has ended. Please sign in again.</div>
        )}
        {error && <Alert variant="danger" onClose={() => setError(null)}>{error.message}</Alert>}

        <div className="card shadow-sm">
          <div className="card-header fw-semibold">{isSignup ? 'Create an account' : 'Sign in'}</div>
          <div className="card-body">
            <form onSubmit={handleSubmit} noValidate>
              {field('email', 'Email', { type: 'email', autoComplete: 'email', autoFocus: true })}
              {field('password', 'Password', { type: 'password', autoComplete: isSignup ? 'new-password' : 'current-password' })}
              {isSignup && field('password_confirmation', 'Confirm password', { type: 'password', autoComplete: 'new-password' })}
              <button type="submit" className="btn btn-primary w-100" disabled={submitting}>
                {submitting && <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />}
                {isSignup ? 'Sign up' : 'Sign in'}
              </button>
            </form>
          </div>
          <div className="card-footer text-center small">
            {isSignup ? 'Already have an account?' : "Don't have an account?"}
            <button type="button" className="btn btn-link btn-sm p-0 ms-1 align-baseline" onClick={switchMode} disabled={submitting}>
              {isSignup ? 'Sign in' : 'Sign up'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
