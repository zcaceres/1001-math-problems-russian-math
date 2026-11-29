import type { Brand } from '../shared/types.ts'

export type CollectionId = 'vowels' | 'consonants'
export type LetterCase = 'lower' | 'upper'

export type Preference = {
  readonly letterCase: LetterCase
}

export type NavigateDirection = 'next' | 'previous'

export type NavigateTarget =
  | NavigateDirection
  | { readonly kind: 'card'; readonly id: SoundCardId }

export type SoundCardId = Brand<string, 'SoundCardId'>
export const SoundCardId = (id: string): SoundCardId => id as SoundCardId

export type SoundCard = {
  readonly id: SoundCardId
  readonly symbol: string
  readonly word: string
  readonly image: string
  readonly phonemeClip: string
  readonly wordClip: string
  readonly color: string
  readonly wash: string
}

export type Collection = {
  readonly id: CollectionId
  readonly label: string
  readonly cards: readonly SoundCard[]
}

export type Session =
  | { readonly screen: 'opening' }
  | {
      readonly screen: 'active'
      readonly activity: 'explore' | 'listen'
      readonly collectionId: CollectionId
      readonly index: number
      readonly muted: boolean
    }

export type PlaybackEffect =
  | { readonly kind: 'play'; readonly clip: string; readonly clipKind: 'phoneme' | 'word' }
  | { readonly kind: 'stop' }
  | { readonly kind: 'none' }

export type SessionActionResult = {
  readonly session: Session
  readonly effect: PlaybackEffect
}

export const initialSession = (): Session => ({ screen: 'opening' })

const VOWEL_CARDS: readonly SoundCard[] = [
  { id: SoundCardId('a'), symbol: 'a', word: 'abeja', image: 'abeja', phonemeClip: 'a', wordClip: 'abeja', color: '#b76b53', wash: '#f4e9df' },
  { id: SoundCardId('e'), symbol: 'e', word: 'elefante', image: 'elefante', phonemeClip: 'e', wordClip: 'elefante', color: '#8a9161', wash: '#eceddf' },
  { id: SoundCardId('i'), symbol: 'i', word: 'iglú', image: 'iglu', phonemeClip: 'i', wordClip: 'iglu', color: '#b38b4a', wash: '#f6efdc' },
  { id: SoundCardId('o'), symbol: 'o', word: 'oso', image: 'oso', phonemeClip: 'o', wordClip: 'oso', color: '#7d95a2', wash: '#e8eef0' },
  { id: SoundCardId('u'), symbol: 'u', word: 'uvas', image: 'uvas', phonemeClip: 'u', wordClip: 'uvas', color: '#a1849c', wash: '#f0e8ee' },
]

const CONSONANT_CARDS: readonly SoundCard[] = [
  { id: SoundCardId('m'), symbol: 'm', word: 'manzana', image: 'manzana', phonemeClip: 'm', wordClip: 'manzana', color: '#b76b53', wash: '#f4e9df' },
  { id: SoundCardId('p'), symbol: 'p', word: 'pato', image: 'pato', phonemeClip: 'p', wordClip: 'pato', color: '#b38b4a', wash: '#f6efdc' },
  { id: SoundCardId('s'), symbol: 's', word: 'sol', image: 'sol', phonemeClip: 's', wordClip: 'sol', color: '#8a9161', wash: '#eceddf' },
  { id: SoundCardId('l'), symbol: 'l', word: 'luna', image: 'luna', phonemeClip: 'l', wordClip: 'luna', color: '#7d95a2', wash: '#e8eef0' },
]

/**
 * Staged Spanish alphabet collections (U1: keep vowels and first consonants until additional
 * collections for ñ, digraphs, and context-dependent letters are decided).
 */
export const SOUND_CARDS: readonly SoundCard[] = [...VOWEL_CARDS, ...CONSONANT_CARDS]

export const COLLECTION_IDS: readonly CollectionId[] = ['vowels', 'consonants']

const COLLECTIONS: Readonly<Record<CollectionId, Collection>> = {
  vowels: { id: 'vowels', label: 'Las vocales', cards: VOWEL_CARDS },
  consonants: { id: 'consonants', label: 'Primeras consonantes', cards: CONSONANT_CARDS },
}

export const getCollection = (id: CollectionId): Collection => COLLECTIONS[id]
