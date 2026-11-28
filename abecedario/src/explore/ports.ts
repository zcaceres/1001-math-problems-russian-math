import type { Result } from '../shared/types.ts'

export type AudioStatus = 'idle' | 'playing' | 'unavailable'

export type AudioState = {
  readonly unlocked: boolean
  readonly status: AudioStatus
  readonly currentClip: string | null
}

export type ExploreAudioPort = {
  unlock(): void
  play(clip: string): { readonly stoppedClip: string | null; readonly status: AudioStatus }
  stop(): { readonly stoppedClip: string | null }
  state(): AudioState
}

export type LocalStoragePort = {
  getItem(key: string): Result<string | null, string>
  setItem(key: string, value: string): Result<void, string>
}

export type PageVisibility = 'visible' | 'hidden'
