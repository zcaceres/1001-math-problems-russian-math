import { CacheVersion } from '../../src/offline/nouns.ts'
import { activateOfflineCache, installOfflineCache, serveAsset } from '../../src/offline/verbs.ts'
import { err, ok } from '../../src/shared/types.ts'
import type { Command } from '../command.ts'

const INSTALL_USAGE = 'install-offline-cache <version> <asset...>'
const ACTIVATE_USAGE = 'activate-offline-cache <version>'
const SERVE_USAGE = 'serve-asset <path> [bytes=<start>-<end>]'

export const installOfflineCacheCommand: Command = {
  kind: 'domain',
  usage: INSTALL_USAGE,
  summary: 'atomically precache all same-origin assets of a Build Manifest into an Offline Cache',
  run: async (args, world) => {
    const [version, ...assets] = args
    if (version === undefined || assets.length === 0) return err(`usage: ${INSTALL_USAGE}`)
    const result = installOfflineCache(
      { version: CacheVersion(version), assets },
      world.swCache.fetchAsset,
    )
    if (!result.ok) return err(result.error)
    world.swCache.putCache(result.value)
    return ok([`installed offline cache: ${result.value.version} (${result.value.assets.size} assets)`])
  },
}

export const activateOfflineCacheCommand: Command = {
  kind: 'domain',
  usage: ACTIVATE_USAGE,
  summary: 'promote an installed Offline Cache to active and evict superseded versions',
  run: async ([version, extra], world) => {
    if (version === undefined || extra !== undefined) return err(`usage: ${ACTIVATE_USAGE}`)
    const result = activateOfflineCache(CacheVersion(version), world.swCache.listVersions())
    if (!result.ok) return err(result.error)
    world.swCache.setActiveVersion(result.value.activeVersion)
    for (const evicted of result.value.evictedVersions) {
      world.swCache.deleteCache(evicted)
    }
    const evictedText =
      result.value.evictedVersions.length === 0 ? 'none' : result.value.evictedVersions.join(', ')
    return ok([`activated offline cache: ${result.value.activeVersion} (evicted: ${evictedText})`])
  },
}

export const serveAssetCommand: Command = {
  kind: 'domain',
  usage: SERVE_USAGE,
  summary: 'serve a same-origin asset or MP3 byte-Range slice from the active Offline Cache',
  run: async ([requestPath, rangeHeader, extra], world) => {
    if (requestPath === undefined || extra !== undefined) return err(`usage: ${SERVE_USAGE}`)
    const result = serveAsset(world.swCache.getActiveCache(), requestPath, rangeHeader)
    if (!result.ok) return err(result.error)
    const served = result.value
    switch (served.kind) {
      case 'full':
        return ok([`200 OK | ${served.asset.path} (${served.asset.contentType}, ${served.asset.byteLength} bytes)`])
      case 'partial':
        return ok([
          `206 Partial Content | ${served.asset.path} (${served.contentRange}, ${served.contentLength} bytes)`,
        ])
      case 'unsatisfiable':
        return ok([`416 Range Not Satisfiable | ${served.asset.path} (${served.contentRange})`])
      default:
        return served satisfies never
    }
  },
}

export const cacheStatusCommand: Command = {
  kind: 'domain',
  usage: 'cache-status',
  summary: 'inspect active and installed Offline Cache versions and cached asset count',
  run: async (args, world) => {
    if (args.length > 0) return err('usage: cache-status')
    const active = world.swCache.getActiveVersion() ?? 'none'
    const versions = world.swCache.listVersions()
    const installed = versions.length === 0 ? 'none' : versions.join(', ')
    const activeCache = world.swCache.getActiveCache()
    const count = activeCache === null ? 0 : activeCache.assets.size
    return ok([`active: ${active} | installed: ${installed} | cached: ${count} assets`])
  },
}
