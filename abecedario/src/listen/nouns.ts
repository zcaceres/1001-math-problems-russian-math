import type { PlaybackEffect, Session, SoundCard } from '../explore/nouns.ts'
import type { Activity } from '../shared/types.ts'

export type { Activity }

export type ListeningAnswer = 'waiting' | 'again' | 'found'

export type ListeningRound = {
  readonly target: SoundCard
  readonly choices: readonly [SoundCard, SoundCard]
  readonly answer: ListeningAnswer
}

export type SwitchActivityResult =
  | {
      readonly activity: 'unchanged'
      readonly session: Session
      readonly effect: { readonly kind: 'none' }
    }
  | {
      readonly activity: 'explore'
      readonly session: Session
      readonly effect: PlaybackEffect
    }
  | {
      readonly activity: 'listen'
      readonly session: Session
      readonly round: ListeningRound
      readonly effect: PlaybackEffect
    }

export type ListenActionResult = {
  readonly session: Session
  readonly round: ListeningRound
  readonly effect: PlaybackEffect
}

export type ChooseCardOutcome = {
  readonly kind: 'again' | 'found' | 'replay-word' | 'ignored'
  readonly card: SoundCard
  readonly session: Session
  readonly round: ListeningRound
  readonly effect: PlaybackEffect
}
