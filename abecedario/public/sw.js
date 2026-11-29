/* Hand-written zero-dependency Service Worker for El abecedario de Penélope (D10, D26, D27, D30, I3, I8). */
const CACHE_PREFIX = 'abecedario-'
const CACHE_VERSION = '__PRECACHE_VERSION__'

function isSameOriginAssetPath(path) {
  if (typeof path !== 'string' || path.length === 0) return false
  if (/^[a-z][a-z0-9+.-]*:/i.test(path)) return false
  if (path.startsWith('//')) return false
  return !path.split('/').some((segment) => segment === '..')
}

async function precacheBuildManifest() {
  const response = await fetch('./precache-manifest.json', { cache: 'no-store' })
  if (!response.ok) {
    throw new Error(`Failed to fetch precache-manifest.json (${response.status})`)
  }
  const manifest = await response.json()
  const assets = Array.isArray(manifest.assets) ? manifest.assets : []
  if (assets.length === 0) {
    throw new Error('Empty precache manifest')
  }
  for (const asset of assets) {
    if (!isSameOriginAssetPath(asset)) {
      throw new Error(`Refused cross-origin asset: ${asset}`)
    }
  }
  if (CACHE_VERSION.startsWith(CACHE_PREFIX) && manifest.version !== CACHE_VERSION) {
    throw new Error(`Precache manifest version mismatch: ${manifest.version} !== ${CACHE_VERSION}`)
  }
  const cache = await caches.open(CACHE_VERSION)
  const urls = assets.map((asset) => new URL(asset, self.registration.scope).href)
  const rootUrl = new URL('./', self.registration.scope).href
  const requests = [rootUrl, ...urls].map((url) => new Request(url, { cache: 'reload' }))
  await cache.addAll(requests)
}

async function createRangeResponse(cachedResponse, rangeHeader) {
  const buffer = await cachedResponse.arrayBuffer()
  const total = buffer.byteLength
  const match = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader.trim())
  if (!match || (match[1] === '' && match[2] === '') || total === 0) {
    return new Response(null, {
      status: 416,
      statusText: 'Range Not Satisfiable',
      headers: { 'Content-Range': `bytes */${total}` },
    })
  }
  const rawStart = match[1]
  const rawEnd = match[2]
  let start
  let end
  if (rawStart === '') {
    const suffix = Number(rawEnd)
    start = Math.max(0, total - suffix)
    end = total - 1
  } else {
    start = Number(rawStart)
    end = rawEnd === '' ? total - 1 : Math.min(Number(rawEnd), total - 1)
  }
  if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || start >= total || end < start) {
    return new Response(null, {
      status: 416,
      statusText: 'Range Not Satisfiable',
      headers: { 'Content-Range': `bytes */${total}` },
    })
  }
  const slice = buffer.slice(start, end + 1)
  const headers = new Headers(cachedResponse.headers)
  headers.set('Content-Range', `bytes ${start}-${end}/${total}`)
  headers.set('Content-Length', String(slice.byteLength))
  headers.set('Accept-Ranges', 'bytes')
  return new Response(slice, {
    status: 206,
    statusText: 'Partial Content',
    headers,
  })
}

self.addEventListener('install', (event) => {
  // Atomic install: if any asset fails, install rejects and any active cache stays intact (D30, I8).
  // Deliberately omits skipWaiting() so active sessions are never interrupted mid-play (D26).
  event.waitUntil(precacheBuildManifest())
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_VERSION)
          .map((key) => caches.delete(key)),
      ),
    ),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_VERSION)
      if (request.mode === 'navigate') {
        const indexUrl = new URL('index.html', self.registration.scope).href
        const cachedPage = (await cache.match(indexUrl)) || (await cache.match(self.registration.scope))
        if (cachedPage) return cachedPage
        return fetch(request)
      }

      const cached = (await cache.match(request, { ignoreSearch: true })) || (await cache.match(url.href))
      if (!cached) {
        return fetch(request)
      }
      const rangeHeader = request.headers.get('range')
      if (rangeHeader) {
        return createRangeResponse(cached, rangeHeader)
      }
      return cached
    })(),
  )
})
