import { stopAudio } from '../../src/explore/verbs.ts'
import { unlockFamilySettings } from '../../src/family/verbs.ts'
import { err, ok } from '../../src/shared/types.ts'
import type { Command } from '../command.ts'
import { applyPlaybackEffect } from '../effects.ts'

const PAGE_USAGE = 'page <hide|show>'

export const page: Command = {
  kind: 'world',
  usage: PAGE_USAGE,
  summary: 'simulate Page Visibility transitions (hiding stops active audio and cancels Family Gate hold)',
  run: async ([sub, extra], world) => {
    if (extra !== undefined) return err(`usage: ${PAGE_USAGE}`)
    switch (sub) {
      case 'hide': {
        world.pageVisibility.hide()
        const result = stopAudio(world.session)
        world.session = result.session
        const lines = ['page hidden', ...applyPlaybackEffect(result.effect, world)]
        if (world.familyGate.status === 'locked' && world.familyGate.holdStartedAt !== null) {
          const cancelled = unlockFamilySettings(world.familyGate, 'cancel', world.clock.now)
          if (cancelled.ok) {
            world.familyGate = cancelled.value
            lines.push('hold cancelled (gate still locked)')
          }
        }
        return ok(lines)
      }
      case 'show': {
        world.pageVisibility.show()
        return ok(['page visible'])
      }
      default:
        return err(`usage: ${PAGE_USAGE}`)
    }
  },
}
