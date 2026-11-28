import type { AudioState, AudioStatus, ExploreAudioPort } from '../../explore/ports.ts'

export type BrowserAudioMock = ExploreAudioPort & {
  finish(): { readonly finishedClip: string | null }
  failNext(): void
}

export const createBrowserAudioMock = (): BrowserAudioMock => {
  let unlocked = false
  let status: AudioStatus = 'idle'
  let currentClip: string | null = null
  let failNextPlay = false

  const stop = (): { readonly stoppedClip: string | null } => {
    const stoppedClip = status === 'playing' ? currentClip : null
    status = 'idle'
    currentClip = null
    return { stoppedClip }
  }

  return {
    unlock: () => {
      unlocked = true
    },
    play: (clip: string) => {
      const { stoppedClip } = stop()
      if (failNextPlay) {
        failNextPlay = false
        status = 'unavailable'
        currentClip = null
        return { stoppedClip, status }
      }
      status = 'playing'
      currentClip = clip
      return { stoppedClip, status }
    },
    stop,
    finish: () => {
      if (status !== 'playing' || currentClip === null) {
        return { finishedClip: null }
      }
      const finishedClip = currentClip
      status = 'idle'
      currentClip = null
      return { finishedClip }
    },
    failNext: () => {
      failNextPlay = true
    },
    state: (): AudioState => ({
      unlocked,
      status,
      currentClip,
    }),
  }
}
