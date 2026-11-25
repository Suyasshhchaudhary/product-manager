import { describe, expect, it } from 'vitest'
import { ActionTypes, initialState, productsReducer } from './productsReducer'

const keyboard = { id: 1, name: 'Keyboard', price: '89.99', quantity: 5 }
const mouse = { id: 2, name: 'Mouse', price: '39.50', quantity: 10 }
const withProducts = { ...initialState, products: [keyboard, mouse] }

describe('productsReducer', () => {
  it('loads products', () => {
    const loading = productsReducer(initialState, { type: ActionTypes.FETCH_START })
    expect(loading.loading).toBe(true)
    const loaded = productsReducer(loading, { type: ActionTypes.FETCH_SUCCESS, payload: [keyboard] })
    expect(loaded).toMatchObject({ loading: false, products: [keyboard] })
  })

  it('prepends a created product and sets a notice', () => {
    const state = productsReducer({ ...initialState, products: [mouse], saving: true }, {
      type: ActionTypes.CREATE_SUCCESS,
      payload: keyboard,
    })
    expect(state.products).toEqual([keyboard, mouse])
    expect(state.saving).toBe(false)
    expect(state.notice).toBe('Created "Keyboard"')
  })

  it('replaces an updated product and leaves edit mode', () => {
    const updated = { ...keyboard, quantity: 0 }
    const state = productsReducer({ ...withProducts, editing: keyboard }, {
      type: ActionTypes.UPDATE_SUCCESS,
      payload: updated,
    })
    expect(state.products[0].quantity).toBe(0)
    expect(state.editing).toBeNull()
  })

  it('removes a deleted product and clears the form if it was being edited', () => {
    const state = productsReducer({ ...withProducts, editing: keyboard }, {
      type: ActionTypes.DELETE_SUCCESS,
      payload: 1,
    })
    expect(state.products).toEqual([mouse])
    expect(state.editing).toBeNull()
    expect(state.notice).toBe('Deleted "Keyboard"')
  })

  it('routes 422 validation errors to fieldErrors', () => {
    const state = productsReducer({ ...initialState, saving: true }, {
      type: ActionTypes.SAVE_FAILURE,
      payload: { code: 'validation_failed', message: 'Validation failed', details: { name: ["Name can't be blank"] } },
    })
    expect(state.fieldErrors).toEqual({ name: ["Name can't be blank"] })
    expect(state.error).toBeNull()
  })

  it('routes other API errors to the page-level alert', () => {
    const state = productsReducer(initialState, {
      type: ActionTypes.SAVE_FAILURE,
      payload: { code: 'not_found', message: 'Product not found' },
    })
    expect(state.error).toEqual({ code: 'not_found', message: 'Product not found' })
  })

  it('throws on unknown actions', () => {
    expect(() => productsReducer(initialState, { type: 'NOPE' })).toThrow('Unknown action: NOPE')
  })
})
