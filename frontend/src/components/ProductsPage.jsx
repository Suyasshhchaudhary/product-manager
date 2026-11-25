import Alert from './Alert'
import ProductForm from './ProductForm'
import ProductTable from './ProductTable'
import { useProducts } from '../state/useProducts'

// Mounted only when signed in, so the initial fetch always carries a token.
export default function ProductsPage() {
  const { state, actions } = useProducts()
  const { products, loading, saving, editing, error, fieldErrors, notice } = state

  return (
    <>
      {error && (
        <Alert variant="danger" onClose={actions.dismissError}>
          <strong>Error:</strong> {error.message}
          {error.code === 'network_error' && (
            <button className="btn btn-link btn-sm p-0 ms-2 align-baseline" onClick={actions.fetchProducts}>Retry</button>
          )}
        </Alert>
      )}
      {notice && <Alert variant="success" onClose={actions.dismissNotice}>{notice}</Alert>}

      <div className="row g-4">
        <div className="col-lg-4">
          <ProductForm
            key={editing?.id ?? 'new'}
            editing={editing}
            fieldErrors={fieldErrors}
            saving={saving}
            onCreate={actions.createProduct}
            onUpdate={actions.updateProduct}
            onCancel={actions.cancelEdit}
          />
        </div>
        <div className="col-lg-8">
          <div className="card shadow-sm">
            <div className="card-header d-flex justify-content-between align-items-center">
              <span className="fw-semibold">Products</span>
              <span className="badge text-bg-primary">{products.length}</span>
            </div>
            <ProductTable
              products={products}
              loading={loading}
              saving={saving}
              editingId={editing?.id}
              onEdit={actions.startEdit}
              onDelete={actions.deleteProduct}
            />
          </div>
        </div>
      </div>
    </>
  )
}
