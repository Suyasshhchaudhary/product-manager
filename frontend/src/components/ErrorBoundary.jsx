import { Component } from 'react'

// Catches errors thrown while React renders its children (a bug such as reading
// a property of undefined) and shows a fallback instead of a blank page.
//
// API failures never reach here: they come back as ApiError and are shown as
// alerts or field errors. Errors in event handlers and async code are not
// caught by React error boundaries either.
//
// Props:
//   fallback  ({ error, reset }) => node   custom UI; defaults to a Bootstrap card
//   resetKeys array                         when any value changes, the boundary clears itself
//   onError   (error, info) => void         reporting hook (defaults to console.error)
export default class ErrorBoundary extends Component {
  state = { error: null }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    const report = this.props.onError ?? ((err, details) => console.error('UI crashed:', err, details.componentStack))
    report(error, info)
  }

  componentDidUpdate(prevProps) {
    if (!this.state.error) return
    const prev = prevProps.resetKeys ?? []
    const next = this.props.resetKeys ?? []
    if (prev.length !== next.length || prev.some((key, i) => !Object.is(key, next[i]))) this.reset()
  }

  reset = () => this.setState({ error: null })

  render() {
    const { error } = this.state
    if (!error) return this.props.children
    if (this.props.fallback) return this.props.fallback({ error, reset: this.reset })
    return <DefaultFallback error={error} reset={this.reset} />
  }
}

function DefaultFallback({ error, reset }) {
  return (
    <div className="row justify-content-center">
      <div className="col-md-8 col-lg-6">
        <div className="card border-danger shadow-sm" role="alert">
          <div className="card-body">
            <h2 className="h5 card-title text-danger">Something went wrong on this page</h2>
            <p className="card-text">
              An unexpected error stopped this part of the app from loading. Your saved data is safe.
              Try again, or reload the page if it keeps happening.
            </p>
            {import.meta.env.DEV && (
              <pre className="small bg-body-tertiary border rounded p-2 text-wrap">{String(error?.message ?? error)}</pre>
            )}
            <div className="d-flex gap-2">
              <button type="button" className="btn btn-primary" onClick={reset}>Try again</button>
              <button type="button" className="btn btn-outline-secondary" onClick={() => window.location.reload()}>Reload page</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
