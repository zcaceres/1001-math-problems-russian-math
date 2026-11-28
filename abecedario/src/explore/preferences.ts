import { err, ok } from '../shared/types.ts'
import type { LetterCase } from './nouns.ts'
import type { LocalStoragePort } from './ports.ts'

export const LETTER_CASE_STORAGE_KEY = 'abecedario-letter-case'

export const readLetterCasePreference = (storage: LocalStoragePort): LetterCase => {
  const stored = storage.getItem(LETTER_CASE_STORAGE_KEY)
  if (!stored.ok) return 'lower'
  return stored.value === 'upper' ? 'upper' : 'lower'
}

export const writeLetterCasePreference = (storage: LocalStoragePort, letterCase: LetterCase): void => {
  storage.setItem(LETTER_CASE_STORAGE_KEY, letterCase)
}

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
