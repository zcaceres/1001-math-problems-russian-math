import { stopAudio } from '../../src/explore/verbs.ts'
import { err, ok } from '../../src/shared/types.ts'
import type { Command } from '../command.ts'

const PAGE_USAGE = 'page <hide|show>'

export const page: Command = {
  kind: 'world',
  usage: PAGE_USAGE,
  summary: 'simulate Page Visibility transitions (hiding stops active audio)',
  run: async ([sub, extra], world) => {
    if (extra !== undefined) return err(`usage: ${PAGE_USAGE}`)
    switch (sub) {
      case 'hide': {
        world.pageVisibility.hide()
        const result = stopAudio(world.exploreSession)
        world.exploreSession = result.session
        const { stoppedClip } = world.audio.stop()
        return ok(['page hidden', stoppedClip === null ? 'audio idle' : `stopped: ${stoppedClip}.mp3`])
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
