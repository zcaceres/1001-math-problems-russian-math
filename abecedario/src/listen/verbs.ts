import type { Collection, ExploreSession, SoundCard, SoundCardId } from '../explore/nouns.ts'
import { err, ok, type Result } from '../shared/types.ts'
import type {
  Activity,
  ChooseCardOutcome,
  ListenActionResult,
  ListeningRoundState,
  RandomnessPort,
  SwitchActivityResult,
} from './nouns.ts'

const pickIndex = (length: number, random: RandomnessPort): number => {
  const raw = random()
  const clamped = Number.isFinite(raw) ? Math.min(Math.max(raw, 0), 0.999999999) : 0
  return Math.floor(clamped * length)
}

export const createListeningRound = (
  collection: Collection,
  previousId: SoundCardId | undefined,
  random: RandomnessPort,
): Result<ListeningRoundState, string> => {
  if (collection.cards.length < 2) {
    return err('a Listening Round requires a Collection with at least two Sound Cards')
  }
  const candidates = collection.cards.filter((card) => card.id !== previousId)
  const targetPool = candidates.length > 0 ? candidates : collection.cards
  const target = targetPool[pickIndex(targetPool.length, random)]
  if (target === undefined) return err('unable to select a target Sound Card')

  const alternatives = collection.cards.filter((card) => card.id !== target.id)
  const distractor = alternatives[pickIndex(alternatives.length, random)]
  if (distractor === undefined) return err('unable to select a distractor Sound Card')

  const choices: readonly [SoundCard, SoundCard] =
    random() < 0.5 ? [target, distractor] : [distractor, target]

  return ok({ target, choices, answer: 'waiting' })
}

export const switchActivity = (
  session: ExploreSession,
  nextActivity: Activity,
  collection: Collection,
  random: RandomnessPort,
): Result<SwitchActivityResult, string> => {
  if (session.screen === 'opening') {
    return err('enter the app before switching activity')
  }
  if (nextActivity === 'listen') {
    const created = createListeningRound(collection, undefined, random)
    if (!created.ok) return created
    const effect = session.muted
      ? ({ kind: 'stop' } as const)
      : ({ kind: 'play', clip: created.value.target.phonemeClip, clipKind: 'phoneme' } as const)
    return ok({ activity: 'listen', round: created.value, effect })
  }
  const activeCard = collection.cards[session.index] ?? collection.cards[0]
  if (activeCard === undefined) {
    return err('collection must contain at least one Sound Card')
  }
  const effect = session.muted
    ? ({ kind: 'stop' } as const)
    : ({ kind: 'play', clip: activeCard.phonemeClip, clipKind: 'phoneme' } as const)
  return ok({ activity: 'explore', effect })
}

export const startRound = (
  session: ExploreSession,
  activeActivity: Activity,
  currentRound: ListeningRoundState | null,
  collection: Collection,
  random: RandomnessPort,
): Result<ListenActionResult, string> => {
  if (session.screen === 'opening') {
    return err('enter the app before starting a Listening Round')
  }
  if (activeActivity !== 'listen' || currentRound === null) {
    return err('switch to listen activity before starting a Listening Round')
  }
  if (currentRound.answer !== 'found') {
    return err('find the matching Sound Card before starting the next round')
  }
  const created = createListeningRound(collection, currentRound.target.id, random)
  if (!created.ok) return created
  const effect = session.muted
    ? ({ kind: 'stop' } as const)
    : ({ kind: 'play', clip: created.value.target.phonemeClip, clipKind: 'phoneme' } as const)
  return ok({ round: created.value, muted: session.muted, effect })
}

export const chooseCard = (
  session: ExploreSession,
  activeActivity: Activity,
  currentRound: ListeningRoundState | null,
  cardId: SoundCardId,
): Result<ChooseCardOutcome, string> => {
  if (session.screen === 'opening') {
    return err('enter the app before interacting with Listening Rounds')
  }
  if (activeActivity !== 'listen' || currentRound === null) {
    return err('switch to listen activity before choosing a card')
  }
  const chosen = currentRound.choices.find((card) => card.id === cardId)
  if (chosen === undefined) {
    return err(`sound card "${cardId}" is not in the current Listening Round`)
  }
  if (currentRound.answer === 'found') {
    if (chosen.id === currentRound.target.id) {
      return ok({
        kind: 'replay-word',
        card: chosen,
        round: currentRound,
        muted: false,
        effect: { kind: 'play', clip: chosen.wordClip, clipKind: 'word' },
      })
    }
    return ok({
      kind: 'ignored',
      card: chosen,
      round: currentRound,
      muted: session.muted,
      effect: { kind: 'none' },
    })
  }
  if (chosen.id === currentRound.target.id) {
    return ok({
      kind: 'found',
      card: chosen,
      round: { ...currentRound, answer: 'found' },
      muted: false,
      effect: { kind: 'play', clip: chosen.wordClip, clipKind: 'word' },
    })
  }
  return ok({
    kind: 'again',
    card: chosen,
    round: { ...currentRound, answer: 'again' },
    muted: false,
    effect: { kind: 'play', clip: currentRound.target.phonemeClip, clipKind: 'phoneme' },
  })
}

export const replayTargetPhoneme = (
  session: ExploreSession,
  activeActivity: Activity,
  currentRound: ListeningRoundState | null,
): Result<ListenActionResult, string> => {
  if (session.screen === 'opening') {
    return err('enter the app before interacting with Listening Rounds')
  }
  if (activeActivity !== 'listen' || currentRound === null) {
    return err('switch to listen activity before replaying target phoneme')
  }
  return ok({
    round: currentRound,
    muted: false,
    effect: { kind: 'play', clip: currentRound.target.phonemeClip, clipKind: 'phoneme' },
  })
}
