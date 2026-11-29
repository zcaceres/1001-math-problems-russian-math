import {
  LETTER_CASE_STORAGE_KEY,
  readLetterCasePreference,
} from '../../src/explore/preferences.ts'
import { err, ok } from '../../src/shared/types.ts'
import type { Command } from '../command.ts'

const STORAGE_USAGE = 'storage <status|block|unblock|set-letter-case <lower|upper>>'

export const storage: Command = {
  kind: 'world',
  usage: STORAGE_USAGE,
  summary: 'inspect or drive the Local Storage mock (abecedario-letter-case)',
  run: async ([sub, value, extra], world) => {
    switch (sub) {
      case 'status': {
        if (value !== undefined) return err(`usage: ${STORAGE_USAGE}`)
        const letterCase = readLetterCasePreference(world.storage)
        return ok([`key: ${LETTER_CASE_STORAGE_KEY} | letterCase: ${letterCase} | blocked: ${world.storage.isBlocked()}`])
      }
      case 'block': {
        if (value !== undefined) return err(`usage: ${STORAGE_USAGE}`)
        world.storage.block()
        return ok(['local storage blocked'])
      }
      case 'unblock': {
        if (value !== undefined) return err(`usage: ${STORAGE_USAGE}`)
        world.storage.unblock()
        return ok(['local storage unblocked'])
      }
      case 'set-letter-case': {
        if ((value !== 'lower' && value !== 'upper') || extra !== undefined) {
          return err(`usage: ${STORAGE_USAGE}`)
        }
        const written = world.storage.setItem(LETTER_CASE_STORAGE_KEY, value)
        if (!written.ok) return ok(['storage blocked (write ignored)'])
        world.letterCaseOverride = null
        return ok([`stored ${LETTER_CASE_STORAGE_KEY}: ${value}`])
      }
      default:
        return err(`usage: ${STORAGE_USAGE}`)
    }
  },
}
