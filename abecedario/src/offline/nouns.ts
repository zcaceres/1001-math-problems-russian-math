import type { Brand } from '../shared/types.ts'

export type CacheVersion = Brand<string, 'CacheVersion'>
export const CacheVersion = (version: string): CacheVersion => version as CacheVersion

export type BuildManifest = {
  readonly version: CacheVersion
  readonly assets: readonly string[]
}

export type CachedAsset = {
  readonly path: string
  readonly contentType: string
  readonly byteLength: number
}

export type OfflineCache = {
  readonly version: CacheVersion
  readonly assets: ReadonlyMap<string, CachedAsset>
}

export type ActivateResult = {
  readonly activeVersion: CacheVersion
  readonly evictedVersions: readonly CacheVersion[]
}

export type ServedAsset =
  | {
      readonly kind: 'full'
      readonly status: 200
      readonly asset: CachedAsset
    }
  | {
      readonly kind: 'partial'
      readonly status: 206
      readonly asset: CachedAsset
      readonly start: number
      readonly end: number
      readonly contentRange: string
      readonly contentLength: number
    }
  | {
      readonly kind: 'unsatisfiable'
      readonly status: 416
      readonly asset: CachedAsset
      readonly contentRange: string
    }
