import { LETTER_CASE_STORAGE_KEY } from '../../src/explore/preferences.ts'
import { playbackStatus } from '../../src/explore/queries.ts'
import {
  closeFamilySettings,
  openFamilySettings,
  setLetterCase,
  unlockFamilySettings,
} from '../../src/family/verbs.ts'
import { err, ok } from '../../src/shared/types.ts'
import type { Command } from '../command.ts'
import { currentLetterCase } from '../world.ts'

const UNLOCK_USAGE = 'unlock-family-settings <hold|cancel|complete>'
const SET_CASE_USAGE = 'set-letter-case <lower|upper>'

export const openFamilySettingsCommand: Command = {
  kind: 'domain',
  usage: 'open-family-settings',
  summary: 'open Para familias (stops audio and starts Family Gate locked)',
  run: async (args, world) => {
    if (args.length > 0) return err('usage: open-family-settings')
    const result = openFamilySettings(world.session, world.familyGate)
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
  summary: 'start, cancel, or complete the 2-second press-and-hold Family Gate',
  run: async ([action, extra], world) => {
    if ((action !== 'hold' && action !== 'cancel' && action !== 'complete') || extra !== undefined) {
      return err(`usage: ${UNLOCK_USAGE}`)
    }
    const res = unlockFamilySettings(world.familyGate, action, world.clock.now)
    if (!res.ok) return err(res.error)
    world.familyGate = res.value
    if (action === 'hold') {
      const started = res.value.status === 'locked' ? res.value.holdStartedAt?.toISOString() : ''
      return ok([`hold started: ${started}`])
    }
    if (action === 'cancel') {
      return ok(['hold cancelled (gate still locked)'])
    }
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
    world.letterCaseOverride = res.value.letterCase
    if (res.value.persisted) {
      return ok([`letterCase: ${res.value.letterCase} (persisted: ${LETTER_CASE_STORAGE_KEY})`])
    }
    return ok([`letterCase: ${res.value.letterCase} (in-memory only; storage unavailable)`])
  },
}

export const closeFamilySettingsCommand: Command = {
  kind: 'domain',
  usage: 'close-family-settings',
  summary: 'close Para familias, re-locking Family Gate quietly without autoplay',
  run: async (args, world) => {
    if (args.length > 0) return err('usage: close-family-settings')
    const res = closeFamilySettings(world.familyGate)
    if (!res.ok) return err(res.error)
    world.familyGate = res.value.gate
    const status = playbackStatus(world.audio.state())
    return ok([`family gate: closed (re-locked; audio ${status})`])
  },
}

export const familyStatusCommand: Command = {
  kind: 'domain',
  usage: 'family-status',
  summary: 'inspect Para familias Family Gate state and active letterCase Preference',
  run: async (args, world) => {
    if (args.length > 0) return err('usage: family-status')
    return ok([`family gate: ${world.familyGate.status} | letterCase: ${currentLetterCase(world)}`])
  },
}
