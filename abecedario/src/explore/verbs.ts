import { err, ok, type Result } from '../shared/types.ts'
import type {
  Collection,
  ExploreActionResult,
  ExploreSession,
  NavigateTarget,
  SoundCard,
} from './nouns.ts'

export const enterApp = (
  session: ExploreSession,
  collection: Collection,
): Result<ExploreActionResult, string> => {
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
      muted: false,
    },
    effect: { kind: 'play', clip: firstCard.phonemeClip, clipKind: 'phoneme' },
  })
}

export const playPhoneme = (
  session: ExploreSession,
  card: SoundCard,
): Result<ExploreActionResult, string> => {
  if (session.screen !== 'active') {
    return err('enter the app before interacting with Sound Cards')
  }
  const nextSession: ExploreSession = session.muted ? { ...session, muted: false } : session
  return ok({
    session: nextSession,
    effect: { kind: 'play', clip: card.phonemeClip, clipKind: 'phoneme' },
  })
}

export const playWord = (
  session: ExploreSession,
  card: SoundCard,
): Result<ExploreActionResult, string> => {
  if (session.screen !== 'active') {
    return err('enter the app before interacting with Sound Cards')
  }
  const nextSession: ExploreSession = session.muted ? { ...session, muted: false } : session
  return ok({
    session: nextSession,
    effect: { kind: 'play', clip: card.wordClip, clipKind: 'word' },
  })
}

export const stopAudio = (session: ExploreSession): ExploreActionResult => ({
  session,
  effect: { kind: 'stop' },
})

export const toggleMute = (session: ExploreSession): Result<ExploreActionResult, string> => {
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
  session: ExploreSession,
  collection: Collection,
  target: NavigateTarget,
): Result<ExploreActionResult, string> => {
  if (session.screen !== 'active') {
    return err('enter the app before interacting with Sound Cards')
  }
  const total = collection.cards.length
  if (total === 0) {
    return err('collection must contain at least one Sound Card')
  }

  let nextIndex: number
  if (typeof target === 'string') {
    const delta = target === 'next' ? 1 : -1
    nextIndex = (session.index + delta + total) % total
  } else {
    nextIndex = collection.cards.findIndex((card) => card.id === target.id)
    if (nextIndex === -1) {
      return err(`Sound Card "${target.id}" is not in collection "${collection.label}"`)
    }
  }

  const nextCard = collection.cards[nextIndex]
  if (nextCard === undefined) {
    return err('collection must contain at least one Sound Card')
  }
  const nextSession: ExploreSession = { ...session, index: nextIndex }
  const effect = session.muted
    ? ({ kind: 'stop' } as const)
    : ({ kind: 'play', clip: nextCard.phonemeClip, clipKind: 'phoneme' } as const)
  return ok({ session: nextSession, effect })
}

export const switchCollection = (
  session: ExploreSession,
  collection: Collection,
): Result<ExploreActionResult, string> => {
  if (session.screen !== 'active') {
    return err('enter the app before interacting with Sound Cards')
  }
  const firstCard = collection.cards[0]
  if (firstCard === undefined) {
    return err('collection must contain at least one Sound Card')
  }
  const nextSession: ExploreSession = {
    ...session,
    collectionId: collection.id,
    index: 0,
  }
  const effect = session.muted
    ? ({ kind: 'stop' } as const)
    : ({ kind: 'play', clip: firstCard.phonemeClip, clipKind: 'phoneme' } as const)
  return ok({ session: nextSession, effect })
}
