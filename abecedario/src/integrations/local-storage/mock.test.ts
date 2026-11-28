import { describe, expect, it } from 'vitest'
import { createLocalStorageMock } from './mock.ts'

describe('LocalStorageMock (D3, D11, I3)', () => {
  it('stores and retrieves values when unblocked', () => {
    const storage = createLocalStorageMock()
    expect(storage.getItem('abecedario-letter-case')).toEqual({ ok: true, value: null })
    expect(storage.setItem('abecedario-letter-case', 'upper')).toEqual({ ok: true, value: undefined })
    expect(storage.getItem('abecedario-letter-case')).toEqual({ ok: true, value: 'upper' })
  })

  it('returns errors on read and write while blocked and recovers when unblocked', () => {
    const storage = createLocalStorageMock()
    storage.setItem('abecedario-letter-case', 'upper')
    storage.block()
    expect(storage.isBlocked()).toBe(true)
    expect(storage.getItem('abecedario-letter-case').ok).toBe(false)
    expect(storage.setItem('abecedario-letter-case', 'lower').ok).toBe(false)

    storage.unblock()
    expect(storage.isBlocked()).toBe(false)
    expect(storage.getItem('abecedario-letter-case')).toEqual({ ok: true, value: 'upper' })
  })
})
