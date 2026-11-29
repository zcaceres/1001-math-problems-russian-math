import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { err, ok } from '../shared/types.ts'
import { CacheVersion, type CachedAsset } from './nouns.ts'
import { registerOfflineServiceWorker } from '../integrations/service-worker-cache/browser.ts'
import { activateOfflineCache, installOfflineCache, serveAsset } from './verbs.ts'

const fixtureAssets: Readonly<Record<string, CachedAsset>> = {
  'index.html': { path: 'index.html', contentType: 'text/html', byteLength: 910 },
  'assets/app.js': { path: 'assets/app.js', contentType: 'application/javascript', byteLength: 240_000 },
  'images/abeja.svg': { path: 'images/abeja.svg', contentType: 'image/svg+xml', byteLength: 4096 },
  'audio/m.mp3': { path: 'audio/m.mp3', contentType: 'audio/mpeg', byteLength: 21_358 },
}

const okFetcher = (path: string) => {
  const asset = fixtureAssets[path]
  return asset ? ok(asset) : err('not found')
}

describe('offline domain — Slice 01 (precache and offline)', () => {
  describe('installOfflineCache (PW-1, PW-7, D10, D27, D30, I3, I8)', () => {
    it('refuses an empty Build Manifest', () => {
      expect(installOfflineCache({ version: CacheVersion('v1'), assets: [] }, okFetcher)).toEqual({
        ok: false,
        error: 'build manifest must contain at least one asset',
      })
    })

    it.each([
      'https://cdn.example.com/font.woff2',
      'http://example.com/a.mp3',
      '//cdn.example.com/a.mp3',
      '../raw_russian_text.txt',
    ])('refuses cross-origin or escaping asset path "%s"', (badPath) => {
      expect(
        installOfflineCache({ version: CacheVersion('v1'), assets: ['index.html', badPath] }, okFetcher),
      ).toEqual({
        ok: false,
        error: `cross-origin asset not allowed: ${badPath}`,
      })
    })

    it('precaches all same-origin assets atomically into an OfflineCache', () => {
      const result = installOfflineCache(
        {
          version: CacheVersion('v1'),
          assets: ['index.html', 'assets/app.js', 'images/abeja.svg', 'audio/m.mp3'],
        },
        okFetcher,
      )
      expect(result.ok).toBe(true)
      if (!result.ok) return
      expect(result.value.version).toBe('v1')
      expect(result.value.assets.size).toBe(4)
      expect(result.value.assets.get('audio/m.mp3')).toEqual(fixtureAssets['audio/m.mp3'])
    })

    it('fails atomically when any asset fetch fails without returning a partial cache', () => {
      const result = installOfflineCache(
        { version: CacheVersion('v2'), assets: ['index.html', 'audio/m.mp3'] },
        (path) => (path === 'audio/m.mp3' ? err('network error') : okFetcher(path)),
      )
      expect(result).toEqual({
        ok: false,
        error: 'offline install failed: audio/m.mp3 (network error)',
      })
    })
  })

  describe('activateOfflineCache (PW-6, D26, D30, D31)', () => {
    it('refuses activating a cache version that is not installed', () => {
      expect(activateOfflineCache(CacheVersion('v2'), [CacheVersion('v1')])).toEqual({
        ok: false,
        error: 'offline cache "v2" is not installed',
      })
    })

    it('promotes the installed version and returns all superseded versions to evict', () => {
      expect(activateOfflineCache(CacheVersion('v1'), [CacheVersion('v1')])).toEqual({
        ok: true,
        value: { activeVersion: CacheVersion('v1'), evictedVersions: [] },
      })
      expect(activateOfflineCache(CacheVersion('v2'), [CacheVersion('v1'), CacheVersion('v2')])).toEqual({
        ok: true,
        value: { activeVersion: CacheVersion('v2'), evictedVersions: [CacheVersion('v1')] },
      })
    })
  })

  describe('serveAsset (PW-4, PW-5, D10, D30)', () => {
    const installed = installOfflineCache(
      { version: CacheVersion('v1'), assets: ['index.html', 'images/abeja.svg', 'audio/m.mp3'] },
      okFetcher,
    )
    if (!installed.ok) throw new Error('expected fixture install')
    const cache = installed.value

    it('refuses serving when no Offline Cache is active', () => {
      expect(serveAsset(null, '/')).toEqual({ ok: false, error: 'no active offline cache' })
    })

    it('normalizes root navigation to index.html and serves cached assets with 200 OK', () => {
      expect(serveAsset(cache, '/')).toEqual({
        ok: true,
        value: { kind: 'full', status: 200, asset: fixtureAssets['index.html'] },
      })
      expect(serveAsset(cache, 'images/abeja.svg')).toEqual({
        ok: true,
        value: { kind: 'full', status: 200, asset: fixtureAssets['images/abeja.svg'] },
      })
    })

    it('refuses assets not in the active Offline Cache', () => {
      expect(serveAsset(cache, 'audio/missing.mp3')).toEqual({
        ok: false,
        error: 'asset not in offline cache: audio/missing.mp3',
      })
    })

    it('answers bounded and open-ended MP3 Range requests with 206 Partial Content', () => {
      expect(serveAsset(cache, 'audio/m.mp3', 'bytes=0-1023')).toEqual({
        ok: true,
        value: {
          kind: 'partial',
          status: 206,
          asset: fixtureAssets['audio/m.mp3'],
          start: 0,
          end: 1023,
          contentRange: 'bytes 0-1023/21358',
          contentLength: 1024,
        },
      })

      expect(serveAsset(cache, 'audio/m.mp3', 'bytes=20000-')).toEqual({
        ok: true,
        value: {
          kind: 'partial',
          status: 206,
          asset: fixtureAssets['audio/m.mp3'],
          start: 20000,
          end: 21357,
          contentRange: 'bytes 20000-21357/21358',
          contentLength: 1358,
        },
      })
    })

    it('returns 416 Range Not Satisfiable for out-of-bounds or inverted Range headers', () => {
      expect(serveAsset(cache, 'audio/m.mp3', 'bytes=50000-60000')).toEqual({
        ok: true,
        value: {
          kind: 'unsatisfiable',
          status: 416,
          asset: fixtureAssets['audio/m.mp3'],
          contentRange: 'bytes */21358',
        },
      })

      expect(serveAsset(cache, 'audio/m.mp3', 'bytes=100-50')).toEqual({
        ok: true,
        value: {
          kind: 'unsatisfiable',
          status: 416,
          asset: fixtureAssets['audio/m.mp3'],
          contentRange: 'bytes */21358',
        },
      })
    })
  })

  describe('registerOfflineServiceWorker (PW-2, D26, D30)', () => {
    it('degrades silently when serviceWorker is unsupported', async () => {
      expect(await registerOfflineServiceWorker(undefined)).toEqual({ registered: false })
    })

    it('degrades silently without throwing when register() rejects', async () => {
      const failingContainer = { register: vi.fn().mockRejectedValue(new Error('SecurityError')) }
      expect(await registerOfflineServiceWorker(failingContainer)).toEqual({ registered: false })
    })

    it('registers ./sw.js with updateViaCache none when supported', async () => {
      const container = { register: vi.fn().mockResolvedValue({}) }
      expect(await registerOfflineServiceWorker(container)).toEqual({ registered: true })
      expect(container.register).toHaveBeenCalledWith('./sw.js', { updateViaCache: 'none' })
    })
  })

  describe('public/sw.js rolling-deploy cache version consistency (PW-1, PW-4, PW-7, D30, I8)', () => {
    it('rejects install atomically when manifest.version differs from CACHE_VERSION without touching prior caches', async () => {
      const SCOPE = 'https://penelope.zach.dev/'
      const swSource = readFileSync(resolve('public/sw.js'), 'utf8').replaceAll(
        '__PRECACHE_VERSION__',
        'abecedario-buildA',
      )

      const store = new Map<string, Map<string, Response>>()
      store.set(
        'abecedario-prev',
        new Map([
          [`${SCOPE}index.html`, new Response('<html>prev</html>', { status: 200 })],
          [SCOPE, new Response('<html>prev</html>', { status: 200 })],
        ]),
      )

      const stubFetch = async (input: string | URL | Request): Promise<Response> => {
        const url =
          typeof input === 'string'
            ? new URL(input, SCOPE).href
            : input instanceof URL
              ? input.href
              : input.url
        if (url === `${SCOPE}precache-manifest.json`) {
          return new Response(
            JSON.stringify({ version: 'abecedario-buildB', assets: ['index.html'] }),
            { status: 200, headers: { 'content-type': 'application/json' } },
          )
        }
        return new Response('<html>buildB</html>', { status: 200, headers: { 'content-type': 'text/html' } })
      }

      const cachesStub = {
        async open(name: string) {
          let entries = store.get(name)
          if (!entries) {
            entries = new Map<string, Response>()
            store.set(name, entries)
          }
          const bucket = entries
          return {
            async addAll(requests: Array<Request | string>) {
              for (const req of requests) {
                const res = await stubFetch(req)
                const url = typeof req === 'string' ? new URL(req, SCOPE).href : req.url
                bucket.set(url, res)
              }
            },
            async match(reqOrUrl: Request | string) {
              const url = typeof reqOrUrl === 'string' ? reqOrUrl : reqOrUrl.url
              return bucket.get(url)
            },
          }
        },
        async keys() {
          return [...store.keys()]
        },
        async delete(name: string) {
          return store.delete(name)
        },
      }

      const listeners = new Map<string, (event: unknown) => void>()
      const selfStub = {
        location: new URL(SCOPE),
        registration: { scope: SCOPE },
        addEventListener(type: string, fn: (event: unknown) => void) {
          listeners.set(type, fn)
        },
      }

      const loadSw = new Function('self', 'caches', 'fetch', 'Request', 'Response', 'Headers', 'URL', swSource)
      loadSw(selfStub, cachesStub, stubFetch, Request, Response, Headers, URL)

      let pending: Promise<unknown> | undefined
      listeners.get('install')?.({
        waitUntil(promise: Promise<unknown>) {
          pending = promise
        },
      })

      await expect(pending).rejects.toThrow(/version mismatch/)
      expect(store.get('abecedario-prev')?.has(`${SCOPE}index.html`)).toBe(true)
      expect(store.has('abecedario-buildB')).toBe(false)
    })
  })
})
