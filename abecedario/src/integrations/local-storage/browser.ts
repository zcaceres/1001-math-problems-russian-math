import type { LocalStoragePort } from '../../explore/ports.ts'
import { err, ok } from '../../shared/types.ts'

/** Browser Local Storage adapter; private-browsing or blocked storage returns err instead of throwing (I3). */
export const browserLocalStorage: LocalStoragePort = {
  getItem: (key) => {
    try {
      return ok(localStorage.getItem(key))
    } catch {
      return err('local storage is unavailable')
    }
  },
  setItem: (key, value) => {
    try {
      localStorage.setItem(key, value)
      return ok(undefined)
    } catch {
      return err('local storage is unavailable')
    }
  },
}
