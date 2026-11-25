import { request } from './client'

export { ApiError } from './client'

const BASE = '/api/v1/products'

export const productsApi = {
  list: () => request(BASE),
  create: (product) => request(BASE, { method: 'POST', body: JSON.stringify({ product }) }),
  update: (id, product) => request(`${BASE}/${id}`, { method: 'PUT', body: JSON.stringify({ product }) }),
  remove: (id) => request(`${BASE}/${id}`, { method: 'DELETE' }),
}
