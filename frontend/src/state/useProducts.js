import { useCallback, useEffect, useReducer } from 'react'
import { productsApi } from '../api/products'
import { ActionTypes, initialState, productsReducer } from './productsReducer'

// Binds the reducer to the API: components call these actions and read `state`.
export function useProducts() {
  const [state, dispatch] = useReducer(productsReducer, initialState)

  const fetchProducts = useCallback(async () => {
    dispatch({ type: ActionTypes.FETCH_START })
    try {
      dispatch({ type: ActionTypes.FETCH_SUCCESS, payload: await productsApi.list() })
    } catch (err) {
      dispatch({ type: ActionTypes.FETCH_FAILURE, payload: { message: err.message, code: err.code } })
    }
  }, [])

  useEffect(() => {
    fetchProducts()
  }, [fetchProducts])

  // Wraps a mutation so SAVE_START / SAVE_FAILURE are handled uniformly.
  // Resolves to true on success so the form knows whether to reset.
  const mutate = useCallback(async (apiCall, successType, toPayload = (result) => result) => {
    dispatch({ type: ActionTypes.SAVE_START })
    try {
      const result = await apiCall()
      dispatch({ type: successType, payload: toPayload(result) })
      return true
    } catch (err) {
      dispatch({ type: ActionTypes.SAVE_FAILURE, payload: err })
      return false
    }
  }, [])

  const actions = {
    fetchProducts,
    createProduct: (product) => mutate(() => productsApi.create(product), ActionTypes.CREATE_SUCCESS),
    updateProduct: (id, product) => mutate(() => productsApi.update(id, product), ActionTypes.UPDATE_SUCCESS),
    deleteProduct: (id) => mutate(() => productsApi.remove(id), ActionTypes.DELETE_SUCCESS, () => id),
    startEdit: (product) => dispatch({ type: ActionTypes.EDIT_START, payload: product }),
    cancelEdit: () => dispatch({ type: ActionTypes.EDIT_CANCEL }),
    dismissError: () => dispatch({ type: ActionTypes.DISMISS_ERROR }),
    dismissNotice: () => dispatch({ type: ActionTypes.DISMISS_NOTICE }),
  }

  return { state, actions }
}
