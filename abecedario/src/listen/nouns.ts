import type { PlaybackEffect, SoundCard } from '../explore/nouns.ts'

export type Activity = 'explore' | 'listen'

export type ListeningAnswer = 'waiting' | 'again' | 'found'

export type RandomnessPort = () => number

export type ListeningRound = {
  readonly target: SoundCard
  readonly choices: readonly [SoundCard, SoundCard]
  readonly answer: ListeningAnswer
}

export type SwitchActivityResult =
  | {
      readonly activity: 'explore'
      readonly effect: PlaybackEffect
    }
  | {
      readonly activity: 'listen'
      readonly round: ListeningRound
      readonly effect: PlaybackEffect
    }

export type ListenActionResult = {
  readonly round: ListeningRound
  readonly muted: boolean
  readonly effect: PlaybackEffect
}

export type ChooseCardOutcome = {
  readonly kind: 'again' | 'found' | 'replay-word' | 'ignored'
  readonly card: SoundCard
  readonly round: ListeningRound
  readonly muted: boolean
  readonly effect: PlaybackEffect
}
