// All product UI state lives in one reducer so every transition is explicit
// and testable without rendering anything.

export const initialState = {
  products: [],
  loading: false, // initial list fetch
  saving: false, // create / update / delete in flight
  editing: null, // product currently loaded in the form, or null for "new"
  error: null, // { message, code } shown as a page-level alert
  fieldErrors: {}, // { name: ['Name can't be blank'] } from 422 responses
  notice: null, // success message
}

export const ActionTypes = {
  FETCH_START: 'FETCH_START',
  FETCH_SUCCESS: 'FETCH_SUCCESS',
  FETCH_FAILURE: 'FETCH_FAILURE',
  SAVE_START: 'SAVE_START',
  SAVE_FAILURE: 'SAVE_FAILURE',
  CREATE_SUCCESS: 'CREATE_SUCCESS',
  UPDATE_SUCCESS: 'UPDATE_SUCCESS',
  DELETE_SUCCESS: 'DELETE_SUCCESS',
  EDIT_START: 'EDIT_START',
  EDIT_CANCEL: 'EDIT_CANCEL',
  DISMISS_ERROR: 'DISMISS_ERROR',
  DISMISS_NOTICE: 'DISMISS_NOTICE',
}

export function productsReducer(state, action) {
  switch (action.type) {
    case ActionTypes.FETCH_START:
      return { ...state, loading: true, error: null }
    case ActionTypes.FETCH_SUCCESS:
      return { ...state, loading: false, products: action.payload }
    case ActionTypes.FETCH_FAILURE:
      return { ...state, loading: false, error: action.payload }

    case ActionTypes.SAVE_START:
      return { ...state, saving: true, error: null, fieldErrors: {}, notice: null }
    case ActionTypes.SAVE_FAILURE: {
      const { message, code, details } = action.payload
      // Validation errors belong next to their inputs; everything else is a page alert.
      if (code === 'validation_failed') {
        return { ...state, saving: false, fieldErrors: details ?? {} }
      }
      return { ...state, saving: false, error: { message, code } }
    }

    case ActionTypes.CREATE_SUCCESS:
      return {
        ...state,
        saving: false,
        products: [action.payload, ...state.products],
        notice: `Created "${action.payload.name}"`,
      }
    case ActionTypes.UPDATE_SUCCESS:
      return {
        ...state,
        saving: false,
        editing: null,
        products: state.products.map((p) => (p.id === action.payload.id ? action.payload : p)),
        notice: `Updated "${action.payload.name}"`,
      }
    case ActionTypes.DELETE_SUCCESS: {
      const removed = state.products.find((p) => p.id === action.payload)
      return {
        ...state,
        saving: false,
        products: state.products.filter((p) => p.id !== action.payload),
        // Don't leave the form pointing at a product that no longer exists.
        editing: state.editing?.id === action.payload ? null : state.editing,
        notice: removed ? `Deleted "${removed.name}"` : 'Deleted product',
      }
    }

    case ActionTypes.EDIT_START:
      return { ...state, editing: action.payload, fieldErrors: {}, notice: null }
    case ActionTypes.EDIT_CANCEL:
      return { ...state, editing: null, fieldErrors: {} }

    case ActionTypes.DISMISS_ERROR:
      return { ...state, error: null }
    case ActionTypes.DISMISS_NOTICE:
      return { ...state, notice: null }

    default:
      throw new Error(`Unknown action: ${action.type}`)
  }
}
