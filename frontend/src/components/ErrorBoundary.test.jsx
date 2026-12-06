import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import ErrorBoundary from './ErrorBoundary'

let shouldThrow
function Bomb() {
  if (shouldThrow) throw new Error('kaboom')
  return <p>All good</p>
}

describe('ErrorBoundary', () => {
  beforeEach(() => {
    shouldThrow = true
    // React logs caught render errors; keep test output clean
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })
  afterEach(() => vi.restoreAllMocks())

  it('renders children when nothing throws', () => {
    shouldThrow = false
    render(<ErrorBoundary><Bomb /></ErrorBoundary>)
    expect(screen.getByText('All good')).toBeInTheDocument()
  })

  it('shows the fallback instead of a blank page when a child throws', () => {
    render(<ErrorBoundary><Bomb /></ErrorBoundary>)
    expect(screen.getByRole('alert')).toHaveTextContent('Something went wrong on this page')
    expect(screen.getByText('kaboom')).toBeInTheDocument() // dev-only details
  })

  it('reports the error through onError', () => {
    const onError = vi.fn()
    render(<ErrorBoundary onError={onError}><Bomb /></ErrorBoundary>)
    expect(onError).toHaveBeenCalledWith(expect.objectContaining({ message: 'kaboom' }), expect.anything())
  })

  it('"Try again" re-renders the children', () => {
    render(<ErrorBoundary><Bomb /></ErrorBoundary>)
    shouldThrow = false
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(screen.getByText('All good')).toBeInTheDocument()
  })

  it('clears itself when a resetKey changes', () => {
    const { rerender } = render(<ErrorBoundary resetKeys={['signedIn']}><Bomb /></ErrorBoundary>)
    expect(screen.getByRole('alert')).toBeInTheDocument()
    shouldThrow = false
    rerender(<ErrorBoundary resetKeys={['signedOut']}><Bomb /></ErrorBoundary>)
    expect(screen.getByText('All good')).toBeInTheDocument()
  })

  it('accepts a custom fallback', () => {
    render(<ErrorBoundary fallback={({ error }) => <p>Custom: {error.message}</p>}><Bomb /></ErrorBoundary>)
    expect(screen.getByText('Custom: kaboom')).toBeInTheDocument()
  })
})
