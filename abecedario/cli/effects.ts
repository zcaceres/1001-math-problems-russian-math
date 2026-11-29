import type { PlaybackEffect } from '../src/explore/nouns.ts'
import type { World } from './world.ts'

/** Applies a domain PlaybackEffect against the harness Browser Audio mock. */
export const applyPlaybackEffect = (
  effect: PlaybackEffect,
  world: World,
  options?: { readonly reportIdle?: boolean },
): string[] => {
  const reportIdle = options?.reportIdle ?? true
  switch (effect.kind) {
    case 'none':
      return []
    case 'stop': {
      const { stoppedClip } = world.audio.stop()
      if (stoppedClip === null) return reportIdle ? ['audio idle'] : []
      return [`stopped: ${stoppedClip}.mp3`]
    }
    case 'play': {
      const { stoppedClip, status } = world.audio.play(effect.clip)
      const lines: string[] = []
      if (stoppedClip !== null) lines.push(`stopped: ${stoppedClip}.mp3`)
      if (status === 'unavailable') {
        lines.push(`audio unavailable: ${effect.clip}.mp3`)
      } else {
        lines.push(`playing ${effect.clipKind}: ${effect.clip}.mp3`)
      }
      return lines
    }
    default:
      return effect satisfies never
  }
}
