import type { LetterCase, PlaybackEffect } from '../explore/nouns.ts'

export type FamilyGateState =
  | { readonly status: 'closed' }
  | { readonly status: 'locked'; readonly holdStartedAt: Date | null }
  | { readonly status: 'unlocked' }

export type FamilyActionResult = {
  readonly gate: FamilyGateState
  readonly effect: PlaybackEffect
}

export type SetLetterCaseResult = {
  readonly letterCase: LetterCase
  readonly persisted: boolean
}

export const initialFamilyGate = (): FamilyGateState => ({ status: 'closed' })
