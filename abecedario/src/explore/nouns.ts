import type { Activity, Brand } from '../shared/types.ts'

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

export type ExampleWord = {
  readonly word: string
  readonly wordClip: string
  readonly image: string
}

export type SoundCard = {
  readonly id: SoundCardId
  readonly symbol: string
  readonly phonemeClip: string
  readonly examples: readonly [ExampleWord, ...ExampleWord[]]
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
      readonly activity: Activity
      readonly collectionId: CollectionId
      readonly index: number
      readonly wordIndex: number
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

export const primaryExampleWord = (card: SoundCard): ExampleWord => card.examples[0]

export const activeExampleWord = (card: SoundCard, wordIndex: number): ExampleWord =>
  card.examples[wordIndex] ?? card.examples[0]

const VOWEL_CARDS: readonly SoundCard[] = [
  { id: SoundCardId('a'), symbol: 'a', phonemeClip: 'a', examples: [{ word: 'abeja', wordClip: 'abeja', image: 'abeja' }], color: '#b76b53', wash: '#f4e9df' },
  { id: SoundCardId('e'), symbol: 'e', phonemeClip: 'e', examples: [{ word: 'elefante', wordClip: 'elefante', image: 'elefante' }], color: '#8a9161', wash: '#eceddf' },
  { id: SoundCardId('i'), symbol: 'i', phonemeClip: 'i', examples: [{ word: 'iglú', wordClip: 'iglu', image: 'iglu' }], color: '#b38b4a', wash: '#f6efdc' },
  { id: SoundCardId('o'), symbol: 'o', phonemeClip: 'o', examples: [{ word: 'oso', wordClip: 'oso', image: 'oso' }], color: '#7d95a2', wash: '#e8eef0' },
  { id: SoundCardId('u'), symbol: 'u', phonemeClip: 'u', examples: [{ word: 'uvas', wordClip: 'uvas', image: 'uvas' }], color: '#a1849c', wash: '#f0e8ee' },
]

const CONSONANT_CARDS: readonly SoundCard[] = [
  { id: SoundCardId('m'), symbol: 'm', phonemeClip: 'm', examples: [{ word: 'manzana', wordClip: 'manzana', image: 'manzana' }], color: '#b76b53', wash: '#f4e9df' },
  { id: SoundCardId('p'), symbol: 'p', phonemeClip: 'p', examples: [{ word: 'pato', wordClip: 'pato', image: 'pato' }], color: '#b38b4a', wash: '#f6efdc' },
  { id: SoundCardId('s'), symbol: 's', phonemeClip: 's', examples: [{ word: 'sol', wordClip: 'sol', image: 'sol' }], color: '#8a9161', wash: '#eceddf' },
  { id: SoundCardId('l'), symbol: 'l', phonemeClip: 'l', examples: [{ word: 'luna', wordClip: 'luna', image: 'luna' }], color: '#7d95a2', wash: '#e8eef0' },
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
