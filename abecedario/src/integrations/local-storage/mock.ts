import type { LocalStoragePort } from '../../explore/ports.ts'
import { err, ok } from '../../shared/types.ts'

export type LocalStorageMock = LocalStoragePort & {
  block(): void
  unblock(): void
  isBlocked(): boolean
}

export const createLocalStorageMock = (): LocalStorageMock => {
  const store = new Map<string, string>()
  let blocked = false

  return {
    getItem: (key) => {
      if (blocked) return err('local storage is blocked')
      return ok(store.get(key) ?? null)
    },
    setItem: (key, value) => {
      if (blocked) return err('local storage is blocked')
      store.set(key, value)
      return ok(undefined)
    },
    block: () => {
      blocked = true
    },
    unblock: () => {
      blocked = false
    },
    isBlocked: () => blocked,
  }
}
