import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import 'bootstrap/dist/css/bootstrap.min.css'
import App from './App.jsx'
import ErrorBoundary from './components/ErrorBoundary'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {/* Last-resort boundary: catches a crash in App itself (e.g. the navbar) */}
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
)
