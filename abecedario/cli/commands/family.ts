import { LETTER_CASE_STORAGE_KEY } from '../../src/explore/preferences.ts'
import {
  beginFamilyHold,
  cancelFamilyHold,
  closeFamilyGate,
  openFamilyGate,
  setLetterCase,
  unlockFamilySettings,
} from '../../src/family/verbs.ts'
import { err, ok } from '../../src/shared/types.ts'
import type { Command } from '../command.ts'
import { currentLetterCase } from '../world.ts'

const UNLOCK_USAGE = 'unlock-family-settings <hold|cancel|complete>'
const SET_CASE_USAGE = 'set-letter-case <lower|upper>'

export const openFamilyGateCommand: Command = {
  kind: 'domain',
  usage: 'open-family-gate',
  summary: 'open Para familias (stops audio and starts the 2-second adult gate locked)',
  run: async (args, world) => {
    if (args.length > 0) return err('usage: open-family-gate')
    const result = openFamilyGate(world.exploreSession, world.familyGate)
    if (!result.ok) return err(result.error)
    world.familyGate = result.value.gate
    const lines = ['family gate: locked']
    if (result.value.effect.kind === 'stop') {
      const { stoppedClip } = world.audio.stop()
      if (stoppedClip !== null) lines.push(`stopped: ${stoppedClip}.mp3`)
    }
    return ok(lines)
  },
}

export const unlockFamilySettingsCommand: Command = {
  kind: 'domain',
  usage: UNLOCK_USAGE,
  summary: 'start, cancel, or complete the 2-second press-and-hold adult gate',
  run: async ([action, extra], world) => {
    if ((action !== 'hold' && action !== 'cancel' && action !== 'complete') || extra !== undefined) {
      return err(`usage: ${UNLOCK_USAGE}`)
    }
    if (action === 'hold') {
      const res = beginFamilyHold(world.familyGate, world.clock.now)
      if (!res.ok) return err(res.error)
      world.familyGate = res.value
      const started = res.value.status === 'locked' ? res.value.holdStartedAt?.toISOString() : ''
      return ok([`hold started: ${started}`])
    }
    if (action === 'cancel') {
      const res = cancelFamilyHold(world.familyGate)
      if (!res.ok) return err(res.error)
      world.familyGate = res.value
      return ok(['hold cancelled (gate still locked)'])
    }
    const res = unlockFamilySettings(world.familyGate, world.clock.now)
    if (!res.ok) return err(res.error)
    world.familyGate = res.value
    return ok(['family gate: unlocked (Crecer a su ritmo.)'])
  },
}

export const setLetterCaseCommand: Command = {
  kind: 'domain',
  usage: SET_CASE_USAGE,
  summary: 'set and persist the letterCase Preference while Para familias is unlocked',
  run: async ([value, extra], world) => {
    if ((value !== 'lower' && value !== 'upper') || extra !== undefined) {
      return err(`usage: ${SET_CASE_USAGE}`)
    }
    const res = setLetterCase(world.familyGate, value, world.storage)
    if (!res.ok) return err(res.error)
    if (res.value.persisted) {
      world.letterCaseOverride = null
      return ok([`letterCase: ${res.value.letterCase} (persisted: ${LETTER_CASE_STORAGE_KEY})`])
    }
    world.letterCaseOverride = res.value.letterCase
    return ok([`letterCase: ${res.value.letterCase} (in-memory only; storage unavailable)`])
  },
}

export const closeFamilyGateCommand: Command = {
  kind: 'domain',
  usage: 'close-family-gate',
  summary: 'close Para familias, re-locking the adult gate quietly without autoplay',
  run: async (args, world) => {
    if (args.length > 0) return err('usage: close-family-gate')
    const res = closeFamilyGate(world.familyGate)
    if (!res.ok) return err(res.error)
    world.familyGate = res.value.gate
    return ok(['family gate: closed (re-locked; audio idle)'])
  },
}

export const familyStatusCommand: Command = {
  kind: 'domain',
  usage: 'family-status',
  summary: 'inspect Para familias gate state and active letterCase Preference',
  run: async (args, world) => {
    if (args.length > 0) return err('usage: family-status')
    return ok([`family gate: ${world.familyGate.status} | letterCase: ${currentLetterCase(world)}`])
  },
}
