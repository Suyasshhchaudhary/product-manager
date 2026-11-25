import { useState } from 'react'

const EMPTY = { name: '', description: '', price: '', quantity: '' }

function toFormValues(product) {
  if (!product) return EMPTY
  return {
    name: product.name ?? '',
    description: product.description ?? '',
    price: product.price ?? '',
    quantity: product.quantity ?? '',
  }
}

// Validation is intentionally left to Rails; this form just renders the
// per-field messages the API returns in `fieldErrors`.
// The parent passes key={editing?.id}, so switching products remounts the
// form with fresh initial values instead of syncing state in an effect.
export default function ProductForm({ editing, fieldErrors, saving, onCreate, onUpdate, onCancel }) {
  const [values, setValues] = useState(() => toFormValues(editing))

  const handleChange = (e) => setValues((v) => ({ ...v, [e.target.name]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    const ok = editing ? await onUpdate(editing.id, values) : await onCreate(values)
    if (ok && !editing) setValues(EMPTY)
  }

  const field = (name, label, { as: Input = 'input', ...props } = {}) => {
    const errors = fieldErrors[name]
    return (
      <div className="mb-3">
        <label htmlFor={`product-${name}`} className="form-label">{label}</label>
        <Input
          id={`product-${name}`}
          name={name}
          className={`form-control${errors ? ' is-invalid' : ''}`}
          value={values[name]}
          onChange={handleChange}
          disabled={saving}
          {...props}
        />
        {errors && <div className="invalid-feedback">{errors.join(', ')}</div>}
      </div>
    )
  }

  return (
    <div className="card shadow-sm">
      <div className="card-header fw-semibold">{editing ? `Edit "${editing.name}"` : 'Add a product'}</div>
      <div className="card-body">
        <form onSubmit={handleSubmit} noValidate>
          {field('name', 'Name', { type: 'text', placeholder: 'e.g. Mechanical Keyboard' })}
          {field('description', 'Description', { as: 'textarea', rows: 3 })}
          <div className="row">
            <div className="col-sm-6">{field('price', 'Price ($)', { type: 'number', step: '0.01', min: '0' })}</div>
            <div className="col-sm-6">{field('quantity', 'Quantity', { type: 'number', step: '1', min: '0' })}</div>
          </div>
          <div className="d-flex gap-2">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving && <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />}
              {editing ? 'Save changes' : 'Create product'}
            </button>
            {editing && (
              <button type="button" className="btn btn-outline-secondary" onClick={onCancel} disabled={saving}>
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  )
}
