import { afterEach, describe, expect, it, vi } from 'vitest'
import { onUnauthorized, tokenStore } from './client'
import { ApiError, productsApi } from './products'

const mockFetch = (impl) => vi.stubGlobal('fetch', vi.fn(impl))

afterEach(() => vi.unstubAllGlobals())

describe('productsApi', () => {
  it('wraps the payload under `product` when creating', async () => {
    mockFetch(async () => new Response(JSON.stringify({ id: 1, name: 'Lamp' }), { status: 201 }))
    await productsApi.create({ name: 'Lamp' })
    const [, options] = fetch.mock.calls[0]
    expect(options.method).toBe('POST')
    expect(JSON.parse(options.body)).toEqual({ product: { name: 'Lamp' } })
  })

  it('returns null for 204 No Content', async () => {
    mockFetch(async () => new Response(null, { status: 204 }))
    await expect(productsApi.remove(1)).resolves.toBeNull()
  })

  it('turns the Rails error envelope into an ApiError', async () => {
    const envelope = { error: { status: 422, code: 'validation_failed', message: 'Validation failed', details: { name: ['bad'] } } }
    mockFetch(async () => new Response(JSON.stringify(envelope), { status: 422 }))
    const err = await productsApi.create({}).catch((e) => e)
    expect(err).toBeInstanceOf(ApiError)
    expect(err).toMatchObject({ status: 422, code: 'validation_failed', details: { name: ['bad'] } })
  })

  it('reports network failures as network_error', async () => {
    mockFetch(async () => { throw new TypeError('Failed to fetch') })
    await expect(productsApi.list()).rejects.toMatchObject({ code: 'network_error', status: 0 })
  })
})

describe('auth header', () => {
  afterEach(() => localStorage.clear())

  it('sends the stored JWT as a Bearer token', async () => {
    tokenStore.set('abc.def.ghi')
    mockFetch(async () => new Response('[]', { status: 200 }))
    await productsApi.list()
    const [, options] = fetch.mock.calls[0]
    expect(options.headers.Authorization).toBe('Bearer abc.def.ghi')
  })

  it('omits the header when signed out', async () => {
    mockFetch(async () => new Response('[]', { status: 200 }))
    await productsApi.list()
    expect(fetch.mock.calls[0][1].headers).not.toHaveProperty('Authorization')
  })

  it('notifies the unauthorized handler when a token is rejected', async () => {
    tokenStore.set('expired')
    const handler = vi.fn()
    const unsubscribe = onUnauthorized(handler)
    mockFetch(async () => new Response(JSON.stringify({ error: { status: 401, code: 'unauthorized', message: 'nope' } }), { status: 401 }))
    await productsApi.list().catch(() => {})
    unsubscribe()
    expect(handler).toHaveBeenCalledOnce()
  })
})
