export default function Alert({ variant, children, onClose }) {
  return (
    <div className={`alert alert-${variant} alert-dismissible`} role="alert">
      {children}
      <button type="button" className="btn-close" aria-label="Close" onClick={onClose} />
    </div>
  )
}
