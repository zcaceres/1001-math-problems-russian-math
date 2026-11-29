import type { LetterCase } from './nouns.ts'
import type { LocalStoragePort } from './ports.ts'

export const LETTER_CASE_STORAGE_KEY = 'abecedario-letter-case'

export const readLetterCasePreference = (storage: LocalStoragePort): LetterCase => {
  const stored = storage.getItem(LETTER_CASE_STORAGE_KEY)
  if (!stored.ok) return 'lower'
  return stored.value === 'upper' ? 'upper' : 'lower'
}
