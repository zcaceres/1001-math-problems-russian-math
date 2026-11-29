import type { Collection, ExampleWord, LetterCase, Session, SoundCard } from './nouns.ts'
import type { AudioState, PlaybackStatus } from './ports.ts'

export type CardPosition = {
  readonly current: number
  readonly total: number
}

export type WordPosition = {
  readonly current: number
  readonly total: number
}

export const displayedSymbol = (card: SoundCard, letterCase: LetterCase): string =>
  letterCase === 'upper' ? card.symbol.toLocaleUpperCase('es') : card.symbol

export const displayedWord = (example: ExampleWord, letterCase: LetterCase): string =>
  letterCase === 'upper' ? example.word.toLocaleUpperCase('es') : example.word

export const cardPosition = (session: Session, collection: Collection): CardPosition | null => {
  if (session.screen !== 'active') return null
  return { current: session.index + 1, total: collection.cards.length }
}

export const wordPosition = (session: Session, collection: Collection): WordPosition | null => {
  if (session.screen !== 'active') return null
  const card = collection.cards[session.index]
  if (card === undefined) return null
  const clamped = Math.min(Math.max(session.wordIndex, 0), card.examples.length - 1)
  return { current: clamped + 1, total: card.examples.length }
}

export const playbackStatus = (audio: AudioState): PlaybackStatus => audio.status
