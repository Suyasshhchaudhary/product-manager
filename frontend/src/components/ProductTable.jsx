const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })

export default function ProductTable({ products, loading, saving, editingId, onEdit, onDelete }) {
  if (loading) {
    return (
      <div className="text-center py-5">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading…</span>
        </div>
      </div>
    )
  }

  if (products.length === 0) {
    return <p className="text-body-secondary text-center py-5 mb-0">No products yet. Add one with the form.</p>
  }

  const handleDelete = (product) => {
    if (window.confirm(`Delete "${product.name}"? This cannot be undone.`)) onDelete(product.id)
  }

  return (
    <div className="table-responsive">
      <table className="table table-hover align-middle mb-0">
        <thead className="table-light">
          <tr>
            <th>Name</th>
            <th className="d-none d-md-table-cell">Description</th>
            <th className="text-end">Price</th>
            <th className="text-end">Qty</th>
            <th className="text-end">Actions</th>
          </tr>
        </thead>
        <tbody>
          {products.map((p) => (
            <tr key={p.id} className={p.id === editingId ? 'table-active' : undefined}>
              <td className="fw-medium">{p.name}</td>
              <td className="d-none d-md-table-cell text-body-secondary">{p.description}</td>
              <td className="text-end">{currency.format(Number(p.price))}</td>
              <td className="text-end">
                <span className={`badge ${p.quantity === 0 ? 'text-bg-danger' : 'text-bg-secondary'}`}>{p.quantity}</span>
              </td>
              <td className="text-end text-nowrap">
                <button className="btn btn-sm btn-outline-primary me-2" onClick={() => onEdit(p)} disabled={saving}>
                  Edit
                </button>
                <button className="btn btn-sm btn-outline-danger" onClick={() => handleDelete(p)} disabled={saving}>
                  Delete
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
