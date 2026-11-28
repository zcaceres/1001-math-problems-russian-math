import type { CachedAsset, CacheVersion, OfflineCache } from '../../offline/nouns.ts'
import type { FetchAssetPort, OfflineCachePort } from '../../offline/ports.ts'
import { err, ok } from '../../shared/types.ts'

export type ServiceWorkerCacheMock = OfflineCachePort & {
  fetchAsset: FetchAssetPort
  setOnline(online: boolean): void
  isOnline(): boolean
  failNextAsset(path: string): void
}

const KNOWN_ASSETS: Readonly<Record<string, CachedAsset>> = {
  'index.html': { path: 'index.html', contentType: 'text/html', byteLength: 910 },
  'manifest.webmanifest': { path: 'manifest.webmanifest', contentType: 'application/manifest+json', byteLength: 512 },
  'icons/apple-touch-icon.png': { path: 'icons/apple-touch-icon.png', contentType: 'image/png', byteLength: 4096 },
  'icons/icon-192.png': { path: 'icons/icon-192.png', contentType: 'image/png', byteLength: 4096 },
  'icons/icon-512.png': { path: 'icons/icon-512.png', contentType: 'image/png', byteLength: 12_288 },
  'icons/icon-512-maskable.png': { path: 'icons/icon-512-maskable.png', contentType: 'image/png', byteLength: 12_288 },
  'assets/app.js': { path: 'assets/app.js', contentType: 'application/javascript', byteLength: 240_000 },
  'assets/app-v2.js': { path: 'assets/app-v2.js', contentType: 'application/javascript', byteLength: 240_000 },
  'images/abeja.svg': { path: 'images/abeja.svg', contentType: 'image/svg+xml', byteLength: 4096 },
  'audio/m.mp3': { path: 'audio/m.mp3', contentType: 'audio/mpeg', byteLength: 21_358 },
}

const inferAsset = (path: string): CachedAsset => {
  const known = KNOWN_ASSETS[path]
  if (known !== undefined) return known
  if (path.endsWith('.html')) return { path, contentType: 'text/html', byteLength: 910 }
  if (path.endsWith('.js')) return { path, contentType: 'application/javascript', byteLength: 240_000 }
  if (path.endsWith('.css')) return { path, contentType: 'text/css', byteLength: 14_000 }
  if (path.endsWith('.svg')) return { path, contentType: 'image/svg+xml', byteLength: 4096 }
  if (path.endsWith('.png')) return { path, contentType: 'image/png', byteLength: 4096 }
  if (path.endsWith('.mp3')) return { path, contentType: 'audio/mpeg', byteLength: 20_000 }
  if (path.endsWith('.woff2')) return { path, contentType: 'font/woff2', byteLength: 36_000 }
  if (path.endsWith('.webmanifest')) return { path, contentType: 'application/manifest+json', byteLength: 512 }
  if (path.endsWith('.json')) return { path, contentType: 'application/json', byteLength: 1024 }
  return { path, contentType: 'application/octet-stream', byteLength: 1024 }
}

export const createServiceWorkerCacheMock = (): ServiceWorkerCacheMock => {
  const caches = new Map<CacheVersion, OfflineCache>()
  let activeVersion: CacheVersion | null = null
  let online = true
  const failOnce = new Set<string>()

  return {
    fetchAsset: (path) => {
      if (!online) return err('offline')
      if (failOnce.has(path)) {
        failOnce.delete(path)
        return err('network error')
      }
      return ok(inferAsset(path))
    },
    putCache: (cache) => {
      caches.set(cache.version, cache)
    },
    getActiveCache: () => (activeVersion === null ? null : (caches.get(activeVersion) ?? null)),
    getActiveVersion: () => activeVersion,
    listVersions: () => [...caches.keys()],
    setActiveVersion: (version) => {
      activeVersion = version
    },
    deleteCache: (version) => {
      caches.delete(version)
      if (activeVersion === version) activeVersion = null
    },
    setOnline: (next) => {
      online = next
    },
    isOnline: () => online,
    failNextAsset: (path) => {
      failOnce.add(path)
    },
  }
}
