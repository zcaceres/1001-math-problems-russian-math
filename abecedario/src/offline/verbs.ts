import { err, ok, type Result } from '../shared/types.ts'
import type {
  ActivateResult,
  BuildManifest,
  CachedAsset,
  CacheVersion,
  OfflineCache,
  ServedAsset,
} from './nouns.ts'
import type { FetchAssetPort } from './ports.ts'

export const isSameOriginAssetPath = (path: string): boolean => {
  if (path.length === 0) return false
  if (/^[a-z][a-z0-9+.-]*:/i.test(path)) return false
  if (path.startsWith('//')) return false
  const segments = path.split('/')
  if (segments.some((segment) => segment === '..')) return false
  return true
}

export const normalizeRequestPath = (requestPath: string): string => {
  const withoutQuery = requestPath.split('?')[0] ?? ''
  const trimmed = withoutQuery.replace(/^\/+/, '').replace(/^\.\//, '')
  return trimmed === '' ? 'index.html' : trimmed
}

export const installOfflineCache = (
  manifest: BuildManifest,
  fetchAsset: FetchAssetPort,
): Result<OfflineCache, string> => {
  if (manifest.assets.length === 0) {
    return err('build manifest must contain at least one asset')
  }
  for (const assetPath of manifest.assets) {
    if (!isSameOriginAssetPath(assetPath)) {
      return err(`cross-origin asset not allowed: ${assetPath}`)
    }
  }
  const staged = new Map<string, CachedAsset>()
  for (const rawPath of manifest.assets) {
    const normalized = normalizeRequestPath(rawPath)
    const fetched = fetchAsset(normalized)
    if (!fetched.ok) {
      return err(`offline install failed: ${normalized} (${fetched.error})`)
    }
    staged.set(normalized, fetched.value)
  }
  return ok({ version: manifest.version, assets: staged })
}

export const activateOfflineCache = (
  version: CacheVersion,
  installedVersions: readonly CacheVersion[],
): Result<ActivateResult, string> => {
  if (!installedVersions.includes(version)) {
    return err(`offline cache "${version}" is not installed`)
  }
  const evictedVersions = installedVersions.filter((candidate) => candidate !== version)
  return ok({ activeVersion: version, evictedVersions })
}

const parseByteRange = (
  rangeHeader: string,
  totalBytes: number,
): { readonly ok: true; readonly start: number; readonly end: number } | { readonly ok: false } => {
  const match = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader.trim())
  if (!match) return { ok: false }
  const [, rawStart, rawEnd] = match
  if (rawStart === '' && rawEnd === '') return { ok: false }
  if (totalBytes <= 0) return { ok: false }

  let start: number
  let end: number
  if (rawStart === '') {
    const suffixLength = Number(rawEnd)
    if (!Number.isFinite(suffixLength) || suffixLength <= 0) return { ok: false }
    start = Math.max(0, totalBytes - suffixLength)
    end = totalBytes - 1
  } else {
    start = Number(rawStart)
    end = rawEnd === '' ? totalBytes - 1 : Math.min(Number(rawEnd), totalBytes - 1)
  }

  if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || start >= totalBytes || end < start) {
    return { ok: false }
  }
  return { ok: true, start, end }
}

export const serveAsset = (
  cache: OfflineCache | null,
  requestPath: string,
  rangeHeader?: string,
): Result<ServedAsset, string> => {
  if (cache === null) {
    return err('no active offline cache')
  }
  const normalized = normalizeRequestPath(requestPath)
  const asset = cache.assets.get(normalized)
  if (asset === undefined) {
    return err(`asset not in offline cache: ${normalized}`)
  }
  if (rangeHeader === undefined) {
    return ok({ kind: 'full', status: 200, asset })
  }
  const parsed = parseByteRange(rangeHeader, asset.byteLength)
  if (!parsed.ok) {
    return ok({
      kind: 'unsatisfiable',
      status: 416,
      asset,
      contentRange: `bytes */${asset.byteLength}`,
    })
  }
  return ok({
    kind: 'partial',
    status: 206,
    asset,
    start: parsed.start,
    end: parsed.end,
    contentRange: `bytes ${parsed.start}-${parsed.end}/${asset.byteLength}`,
    contentLength: parsed.end - parsed.start + 1,
  })
}
