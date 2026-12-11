import { primaryExampleWord, type Collection, type Session, type SoundCard, type SoundCardId } from '../explore/nouns.ts'
import { err, ok, type Result } from '../shared/types.ts'
import type {
  Activity,
  ChooseCardOutcome,
  ListenActionResult,
  ListeningRound,
  SwitchActivityResult,
} from './nouns.ts'
import type { RandomnessPort } from './ports.ts'

const pickIndex = (length: number, random: RandomnessPort): number => {
  const raw = random()
  const clamped = Number.isFinite(raw) ? Math.min(Math.max(raw, 0), 0.999999999) : 0
  return Math.floor(clamped * length)
}

const createListeningRound = (
  collection: Collection,
  previousId: SoundCardId | undefined,
  random: RandomnessPort,
): Result<ListeningRound, string> => {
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
  session: Session,
  nextActivity: Activity,
  collection: Collection,
  random: RandomnessPort,
): Result<SwitchActivityResult, string> => {
  if (session.screen === 'opening') {
    return err('enter the app before switching activity')
  }
  if (session.activity === nextActivity) {
    return ok({ activity: 'unchanged', session, effect: { kind: 'none' } })
  }
  if (nextActivity === 'listen') {
    const created = createListeningRound(collection, undefined, random)
    if (!created.ok) return created
    const nextSession: Session = { ...session, activity: 'listen' }
    const effect = session.muted
      ? ({ kind: 'stop' } as const)
      : ({ kind: 'play', clip: created.value.target.phonemeClip, clipKind: 'phoneme' } as const)
    return ok({ activity: 'listen', session: nextSession, round: created.value, effect })
  }
  const activeCard = collection.cards[session.index] ?? collection.cards[0]
  if (activeCard === undefined) {
    return err('collection must contain at least one Sound Card')
  }
  const nextSession: Session = { ...session, activity: 'explore' }
  const effect = session.muted
    ? ({ kind: 'stop' } as const)
    : ({ kind: 'play', clip: activeCard.phonemeClip, clipKind: 'phoneme' } as const)
  return ok({ activity: 'explore', session: nextSession, effect })
}

export const startRound = (
  session: Session,
  currentRound: ListeningRound | null,
  collection: Collection,
  random: RandomnessPort,
): Result<ListenActionResult, string> => {
  if (session.screen === 'opening') {
    return err('enter the app before starting a Listening Round')
  }
  if (session.activity !== 'listen') {
    return err('switch to listen activity before starting a Listening Round')
  }
  if (currentRound !== null && currentRound.answer !== 'found') {
    return err('find the matching Sound Card before starting the next round')
  }
  const created = createListeningRound(collection, currentRound?.target.id, random)
  if (!created.ok) return created
  const effect = session.muted
    ? ({ kind: 'stop' } as const)
    : ({ kind: 'play', clip: created.value.target.phonemeClip, clipKind: 'phoneme' } as const)
  return ok({ session, round: created.value, effect })
}

export const chooseCard = (
  session: Session,
  currentRound: ListeningRound | null,
  cardId: SoundCardId,
): Result<ChooseCardOutcome, string> => {
  if (session.screen === 'opening') {
    return err('enter the app before interacting with Listening Rounds')
  }
  if (session.activity !== 'listen' || currentRound === null) {
    return err('switch to listen activity before choosing a card')
  }
  const chosen = currentRound.choices.find((card) => card.id === cardId)
  if (chosen === undefined) {
    return err(`sound card "${cardId}" is not in the current Listening Round`)
  }
  if (currentRound.answer === 'found') {
    if (chosen.id === currentRound.target.id) {
      const primary = primaryExampleWord(chosen)
      return ok({
        kind: 'replay-word',
        card: chosen,
        session: session.muted ? { ...session, muted: false } : session,
        round: currentRound,
        effect: { kind: 'play', clip: primary.wordClip, clipKind: 'word' },
      })
    }
    return ok({
      kind: 'ignored',
      card: chosen,
      session,
      round: currentRound,
      effect: { kind: 'none' },
    })
  }
  if (chosen.id === currentRound.target.id) {
    const primary = primaryExampleWord(chosen)
    return ok({
      kind: 'found',
      card: chosen,
      session: session.muted ? { ...session, muted: false } : session,
      round: { ...currentRound, answer: 'found' },
      effect: { kind: 'play', clip: primary.wordClip, clipKind: 'word' },
    })
  }
  return ok({
    kind: 'again',
    card: chosen,
    session: session.muted ? { ...session, muted: false } : session,
    round: { ...currentRound, answer: 'again' },
    effect: { kind: 'play', clip: currentRound.target.phonemeClip, clipKind: 'phoneme' },
  })
}

export const playPhoneme = (
  session: Session,
  currentRound: ListeningRound | null,
): Result<ListenActionResult, string> => {
  if (session.screen === 'opening') {
    return err('enter the app before interacting with Listening Rounds')
  }
  if (session.activity !== 'listen' || currentRound === null) {
    return err('switch to listen activity before playing the target phoneme')
  }
  return ok({
    session: session.muted ? { ...session, muted: false } : session,
    round: currentRound,
    effect: { kind: 'play', clip: currentRound.target.phonemeClip, clipKind: 'phoneme' },
  })
}
