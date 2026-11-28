import { collections, getCollection, type CollectionId, type LetterCase } from '../content/letters.ts'
import type { Brand } from '../shared/types.ts'

export type { CollectionId, LetterCase }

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

export type ExploreSession =
  | { readonly screen: 'opening' }
  | {
      readonly screen: 'active'
      readonly activity: 'explore'
      readonly collectionId: CollectionId
      readonly index: number
      readonly muted: boolean
    }

export type PlaybackEffect =
  | { readonly kind: 'play'; readonly clip: string; readonly clipKind: 'phoneme' | 'word' }
  | { readonly kind: 'stop' }
  | { readonly kind: 'none' }

export type ExploreActionResult = {
  readonly session: ExploreSession
  readonly effect: PlaybackEffect
}

export const initialExploreSession = (): ExploreSession => ({ screen: 'opening' })

export const getSoundCardCollection = (id: CollectionId): Collection => ({
  id,
  label: collections[id].label,
  cards: getCollection(id).map((letter) => ({
    id: SoundCardId(letter.id),
    symbol: letter.id,
    word: letter.word,
    image: letter.image,
    phonemeClip: letter.sound,
    wordClip: letter.wordAudio,
    color: letter.color,
    wash: letter.wash,
  })),
})
