import type { LetterCase, PlaybackEffect } from '../explore/nouns.ts'

export type FamilyGate =
  | { readonly status: 'closed' }
  | { readonly status: 'locked'; readonly holdStartedAt: Date | null }
  | { readonly status: 'unlocked' }

export type FamilyHoldAction = 'hold' | 'cancel' | 'complete'

export type FamilyActionResult = {
  readonly gate: FamilyGate
  readonly effect: PlaybackEffect
}

export type SetLetterCaseResult = {
  readonly letterCase: LetterCase
  readonly persisted: boolean
}

export const initialFamilyGate = (): FamilyGate => ({ status: 'closed' })
