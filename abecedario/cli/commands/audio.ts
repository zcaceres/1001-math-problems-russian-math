import { err, ok } from '../../src/shared/types.ts'
import type { Command } from '../command.ts'

export const audio: Command = {
  kind: 'world',
  usage: 'audio status | audio finish | audio fail-next',
  summary: 'inspect or drive the Browser Audio mock',
  run: async ([sub], world) => {
    switch (sub) {
      case 'status': {
        const state = world.audio.state()
        const clip = state.currentClip === null ? 'none' : `${state.currentClip}.mp3`
        return ok([`unlocked: ${state.unlocked} | status: ${state.status} | clip: ${clip}`])
      }
      case 'finish': {
        const { finishedClip } = world.audio.finish()
        if (finishedClip === null) return ok(['audio idle'])
        return ok([`finished: ${finishedClip}.mp3 (audio idle)`])
      }
      case 'fail-next': {
        world.audio.failNext()
        return ok(['next audio playback will fail'])
      }
      default:
        return err(`usage: ${audio.usage}`)
    }
  },
}
