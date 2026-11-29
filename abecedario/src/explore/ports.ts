import type { PlaybackStatus, Result } from '../shared/types.ts'

export type { PlaybackStatus }

export type AudioState = {
  readonly unlocked: boolean
  readonly status: PlaybackStatus
  readonly currentClip: string | null
}

export type BrowserAudioPort = {
  unlock(): void
  play(clip: string): { readonly stoppedClip: string | null; readonly status: PlaybackStatus }
  stop(): { readonly stoppedClip: string | null }
  state(): AudioState
}

export type LocalStoragePort = {
  getItem(key: string): Result<string | null, string>
  setItem(key: string, value: string): Result<void, string>
}

export type PageVisibility = 'visible' | 'hidden'
