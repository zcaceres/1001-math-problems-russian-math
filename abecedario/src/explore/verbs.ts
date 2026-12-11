import { err, ok, type Result } from '../shared/types.ts'
import type {
  Collection,
  ExampleWord,
  NavigateTarget,
  Session,
  SessionActionResult,
  SoundCard,
} from './nouns.ts'

export const enterApp = (
  session: Session,
  collection: Collection,
): Result<SessionActionResult, string> => {
  if (session.screen !== 'opening') {
    return err('app is already open')
  }
  const firstCard = collection.cards[0]
  if (firstCard === undefined) {
    return err('collection must contain at least one Sound Card')
  }
  return ok({
    session: {
      screen: 'active',
      activity: 'explore',
      collectionId: collection.id,
      index: 0,
      wordIndex: 0,
      muted: false,
    },
    effect: { kind: 'play', clip: firstCard.phonemeClip, clipKind: 'phoneme' },
  })
}

export const playPhoneme = (
  session: Session,
  card: SoundCard,
): Result<SessionActionResult, string> => {
  if (session.screen !== 'active') {
    return err('enter the app before interacting with Sound Cards')
  }
  const nextSession: Session = session.muted ? { ...session, muted: false } : session
  return ok({
    session: nextSession,
    effect: { kind: 'play', clip: card.phonemeClip, clipKind: 'phoneme' },
  })
}

export const playWord = (
  session: Session,
  example: ExampleWord,
): Result<SessionActionResult, string> => {
  if (session.screen !== 'active') {
    return err('enter the app before interacting with Sound Cards')
  }
  if (session.activity !== 'explore') {
    return err('switch to explore activity before playing a Sound Card word')
  }
  const nextSession: Session = session.muted ? { ...session, muted: false } : session
  return ok({
    session: nextSession,
    effect: { kind: 'play', clip: example.wordClip, clipKind: 'word' },
  })
}

export const stopAudio = (session: Session): SessionActionResult => ({
  session,
  effect: { kind: 'stop' },
})

export const toggleMute = (session: Session): Result<SessionActionResult, string> => {
  if (session.screen !== 'active') {
    return err('enter the app before interacting with Sound Cards')
  }
  const muted = !session.muted
  return ok({
    session: { ...session, muted },
    effect: muted ? { kind: 'stop' } : { kind: 'none' },
  })
}

export const navigateCard = (
  session: Session,
  collection: Collection,
  target: NavigateTarget,
): Result<SessionActionResult, string> => {
  if (session.screen !== 'active') {
    return err('enter the app before interacting with Sound Cards')
  }
  if (session.activity !== 'explore' && typeof target === 'string') {
    return err('switch to explore activity before navigating cards')
  }
  const total = collection.cards.length
  if (total === 0) {
    return err('collection must contain at least one Sound Card')
  }

  let nextIndex: number
  let nextWordIndex: number
  if (target === 'next') {
    const currentCard = collection.cards[session.index]
    if (currentCard !== undefined && session.wordIndex + 1 < currentCard.examples.length) {
      nextIndex = session.index
      nextWordIndex = session.wordIndex + 1
    } else {
      nextIndex = (session.index + 1) % total
      nextWordIndex = 0
    }
  } else if (target === 'previous') {
    if (session.wordIndex > 0) {
      nextIndex = session.index
      nextWordIndex = session.wordIndex - 1
    } else {
      nextIndex = (session.index - 1 + total) % total
      const prevCard = collection.cards[nextIndex]
      nextWordIndex = prevCard === undefined ? 0 : prevCard.examples.length - 1
    }
  } else {
    nextIndex = collection.cards.findIndex((card) => card.id === target.id)
    if (nextIndex === -1) {
      return err(`Sound Card "${target.id}" is not in collection "${collection.label}"`)
    }
    nextWordIndex = 0
  }

  const nextCard = collection.cards[nextIndex]
  if (nextCard === undefined) {
    return err('collection must contain at least one Sound Card')
  }
  // Direct Sound Card selection from listen exits into explore (D37); every page turn autoplays phoneme (D42).
  const nextSession: Session = {
    ...session,
    activity: 'explore',
    index: nextIndex,
    wordIndex: nextWordIndex,
  }
  const effect = session.muted
    ? ({ kind: 'stop' } as const)
    : ({ kind: 'play', clip: nextCard.phonemeClip, clipKind: 'phoneme' } as const)
  return ok({ session: nextSession, effect })
}

export const switchCollection = (
  session: Session,
  collection: Collection,
): Result<SessionActionResult, string> => {
  if (session.screen !== 'active') {
    return err('enter the app before interacting with Sound Cards')
  }
  const firstCard = collection.cards[0]
  if (firstCard === undefined) {
    return err('collection must contain at least one Sound Card')
  }
  const nextSession: Session = {
    ...session,
    collectionId: collection.id,
    index: 0,
    wordIndex: 0,
  }
  const effect = session.muted
    ? ({ kind: 'stop' } as const)
    : ({ kind: 'play', clip: firstCard.phonemeClip, clipKind: 'phoneme' } as const)
  return ok({ session: nextSession, effect })
}
