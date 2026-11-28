import type { ExploreSession, LetterCase } from '../explore/nouns.ts'
import type { LocalStoragePort } from '../explore/ports.ts'
import { LETTER_CASE_STORAGE_KEY } from '../explore/preferences.ts'
import type { Now } from '../integrations/clock/mock.ts'
import { err, ok, type Result } from '../shared/types.ts'
import type { FamilyActionResult, FamilyGateState, SetLetterCaseResult } from './nouns.ts'

export const HOLD_DURATION_MS = 2000

export const openFamilyGate = (
  session: ExploreSession,
  gate: FamilyGateState,
): Result<FamilyActionResult, string> => {
  if (session.screen === 'opening') {
    return err('enter the app before opening family settings')
  }
  if (gate.status !== 'closed') {
    return err('family settings are already open')
  }
  return ok({
    gate: { status: 'locked', holdStartedAt: null },
    effect: { kind: 'stop' },
  })
}

export const beginFamilyHold = (
  gate: FamilyGateState,
  now: Now,
): Result<FamilyGateState, string> => {
  if (gate.status !== 'locked') {
    return err('open locked family settings before starting hold')
  }
  return ok({ status: 'locked', holdStartedAt: now() })
}

export const cancelFamilyHold = (gate: FamilyGateState): Result<FamilyGateState, string> => {
  if (gate.status !== 'locked') {
    return err('open locked family settings before cancelling hold')
  }
  return ok({ status: 'locked', holdStartedAt: null })
}

export const unlockFamilySettings = (
  gate: FamilyGateState,
  now: Now,
): Result<FamilyGateState, string> => {
  if (gate.status === 'closed') {
    return err('open family settings before unlocking')
  }
  if (gate.status === 'unlocked') {
    return err('family settings are already unlocked')
  }
  if (gate.holdStartedAt === null) {
    return err('hold for 2 seconds to unlock family settings')
  }
  const elapsed = now().getTime() - gate.holdStartedAt.getTime()
  if (elapsed < HOLD_DURATION_MS) {
    return err(`hold must last at least ${HOLD_DURATION_MS}ms (elapsed: ${elapsed}ms)`)
  }
  return ok({ status: 'unlocked' })
}

export const setLetterCase = (
  gate: FamilyGateState,
  letterCase: LetterCase,
  storage: LocalStoragePort,
): Result<SetLetterCaseResult, string> => {
  if (gate.status !== 'unlocked') {
    return err('unlock family settings before changing letter case')
  }
  const written = storage.setItem(LETTER_CASE_STORAGE_KEY, letterCase)
  return ok({ letterCase, persisted: written.ok })
}

export const closeFamilyGate = (gate: FamilyGateState): Result<FamilyActionResult, string> => {
  if (gate.status === 'closed') {
    return err('family settings are already closed')
  }
  return ok({
    gate: { status: 'closed' },
    effect: { kind: 'none' },
  })
}
