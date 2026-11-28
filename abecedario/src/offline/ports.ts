import type { Result } from '../shared/types.ts'
import type { CachedAsset, CacheVersion, OfflineCache } from './nouns.ts'

export type FetchAssetPort = (path: string) => Result<CachedAsset, string>

export type OfflineCachePort = {
  putCache(cache: OfflineCache): void
  getActiveCache(): OfflineCache | null
  getActiveVersion(): CacheVersion | null
  listVersions(): readonly CacheVersion[]
  setActiveVersion(version: CacheVersion): void
  deleteCache(version: CacheVersion): void
}
