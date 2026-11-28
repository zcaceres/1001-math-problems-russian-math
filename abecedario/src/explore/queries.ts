import type { Collection, ExploreSession, LetterCase, SoundCard } from './nouns.ts'
import type { AudioState, AudioStatus } from './ports.ts'

export type CardPosition = {
  readonly current: number
  readonly total: number
}

export const displayedSymbol = (card: SoundCard, letterCase: LetterCase): string =>
  letterCase === 'upper' ? card.symbol.toLocaleUpperCase('es') : card.symbol

export const displayedWord = (card: SoundCard, letterCase: LetterCase): string =>
  letterCase === 'upper' ? card.word.toLocaleUpperCase('es') : card.word

export const cardPosition = (session: ExploreSession, collection: Collection): CardPosition | null => {
  if (session.screen !== 'active') return null
  return { current: session.index + 1, total: collection.cards.length }
}

export const playbackStatus = (audio: AudioState): AudioStatus => audio.status
