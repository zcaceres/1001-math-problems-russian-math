import { initialExploreSession, type ExploreSession } from '../src/explore/nouns.ts'
import { type BrowserAudioMock, createBrowserAudioMock } from '../src/integrations/browser-audio/mock.ts'
import { type ClockMock, createClockMock } from '../src/integrations/clock/mock.ts'
import { createLocalStorageMock, type LocalStorageMock } from '../src/integrations/local-storage/mock.ts'
import { createPageVisibilityMock, type PageVisibilityMock } from '../src/integrations/page-visibility/mock.ts'
import { createRandomnessMock, type RandomnessMock } from '../src/integrations/randomness/mock.ts'
import {
  createServiceWorkerCacheMock,
  type ServiceWorkerCacheMock,
} from '../src/integrations/service-worker-cache/mock.ts'
import type { Activity, ListeningRoundState } from '../src/listen/nouns.ts'

/**
 * The outside world, as the harness plays it: one in-memory mock per external system, each in
 * `src/integrations/<system>/mock.ts`. Domain code never sees the world directly; commands pass
 * only the ports and inputs each verb or query needs.
 */
export type World = {
  readonly clock: ClockMock
  readonly audio: BrowserAudioMock
  readonly storage: LocalStorageMock
  readonly pageVisibility: PageVisibilityMock
  readonly rng: RandomnessMock
  readonly swCache: ServiceWorkerCacheMock
  exploreSession: ExploreSession
  activity: Activity
  listeningRound: ListeningRoundState | null
}

export const createWorld = (): World => ({
  clock: createClockMock(),
  audio: createBrowserAudioMock(),
  storage: createLocalStorageMock(),
  pageVisibility: createPageVisibilityMock(),
  rng: createRandomnessMock(),
  swCache: createServiceWorkerCacheMock(),
  exploreSession: initialExploreSession(),
  activity: 'explore',
  listeningRound: null,
})
