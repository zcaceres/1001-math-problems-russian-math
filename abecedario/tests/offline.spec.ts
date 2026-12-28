import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { expect, test } from '@playwright/test'
import { SOUND_CARDS } from '../src/explore/nouns'

test.use({ serviceWorkers: 'allow' })

test('production build emits a complete same-origin Build Manifest and stamped sw.js', () => {
  const manifest = JSON.parse(readFileSync(resolve('dist/precache-manifest.json'), 'utf8')) as {
    version: string
    assets: string[]
  }
  const swSource = readFileSync(resolve('dist/sw.js'), 'utf8')

  expect(manifest.version).toMatch(/^abecedario-[a-f0-9]{12}$/)
  expect(swSource).toContain(manifest.version)
  expect(swSource).not.toContain('__PRECACHE_VERSION__')
  expect(manifest.assets).toContain('index.html')
  expect(manifest.assets).toContain('manifest.webmanifest')
  expect(manifest.assets).toContain('icons/apple-touch-icon.png')
  expect(manifest.assets).toContain('icons/icon-192.png')
  expect(manifest.assets).toContain('icons/icon-512.png')
  expect(manifest.assets).toContain('icons/icon-512-maskable.png')
  expect(manifest.assets.every((asset) => !/^(https?:|\/\/|\.\.)/i.test(asset))).toBe(true)

  const imageAssets = manifest.assets.filter((asset) => /^images\/.+\.svg$/.test(asset))
  const audioAssets = manifest.assets.filter((asset) => /^audio\/.+\.mp3$/.test(asset))
  expect(imageAssets).toHaveLength(84)
  expect(audioAssets).toHaveLength(93)

  for (const card of SOUND_CARDS) {
    expect(manifest.assets).toContain(`audio/${card.phonemeClip}.mp3`)
    for (const example of card.examples) {
      expect(manifest.assets).toContain(`images/${example.image}.svg`)
      expect(manifest.assets).toContain(`audio/${example.wordClip}.mp3`)
    }
  }
})

test('precaches bundled assets and runs Explorar and MP3 Range requests completely offline', async ({
  page,
  context,
  browserName,
}) => {
  // WebKit does not support Playwright context.setOffline() for Service Worker offline reload reliably;
  // full offline reload + Range slicing is verified on Chromium (desktop & phone) and by hand on iPad Safari.
  test.skip(browserName === 'webkit', 'Playwright offline SW simulation is exercised on Chromium projects.')

  await page.addInitScript(() => {
    const NativeAudio = window.Audio
    window.Audio = class extends NativeAudio {
      constructor(source?: string) {
        super(source)
        this.addEventListener('playing', () => sessionStorage.setItem('last-audio', this.currentSrc))
      }
    }
  })

  await page.goto('/')
  // Wait for Service Worker registration and activation to finish precaching
  await page.evaluate(async () => {
    const reg = await navigator.serviceWorker.ready
    if (!navigator.serviceWorker.controller) {
      await new Promise<void>((resolveReady) => {
        const check = () => {
          if (reg.active?.state === 'activated') resolveReady()
        }
        reg.active?.addEventListener('statechange', check)
        check()
      })
    }
  })

  // Reload once online so the page is controlled by the active Service Worker
  await page.reload()
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true)

  // Go completely offline and reload the app (PW-4, D10, D30)
  await context.setOffline(true)
  await page.reload()

  await expect(page.getByRole('heading', { name: 'El abecedario de Penélope', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Entrar al abecedario' }).click()
  await expect(page.locator('.title-screen')).toHaveCount(0)
  await expect(page.locator('.hero-letter')).toHaveText('a')
  await expect.poll(() => page.locator('.hero-illustration').evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true)
  await expect.poll(() => page.evaluate(() => sessionStorage.getItem('last-audio'))).toContain('/audio/a.mp3')

  // Switch to Primeras consonantes offline and verify isolated consonant phoneme plays
  await page.evaluate(() => sessionStorage.removeItem('last-audio'))
  await page.getByRole('button', { name: 'Menú de actividades' }).click()
  await page.getByRole('button', { name: 'Primeras consonantes', exact: true }).click()
  await expect(page.locator('.hero-letter')).toHaveText('m')
  await expect.poll(() => page.evaluate(() => sessionStorage.getItem('last-audio'))).toContain('/audio/m.mp3')

  // Verify PWA manifest and Home Screen PNG icon resolve cleanly offline (PW-3, PW-4, D29)
  const pwaAssets = await page.evaluate(async () => {
    const [manifestRes, iconRes] = await Promise.all([
      fetch('./manifest.webmanifest'),
      fetch('./icons/apple-touch-icon.png'),
    ])
    const manifestJson = (await manifestRes.json()) as { name?: string; display?: string }
    const iconBytes = (await iconRes.arrayBuffer()).byteLength
    return {
      manifestStatus: manifestRes.status,
      manifestName: manifestJson.name,
      manifestDisplay: manifestJson.display,
      iconStatus: iconRes.status,
      iconBytes,
    }
  })
  expect(pwaAssets.manifestStatus).toBe(200)
  expect(pwaAssets.manifestName).toBe('El abecedario de Penélope')
  expect(pwaAssets.manifestDisplay).toBe('standalone')
  expect(pwaAssets.iconStatus).toBe(200)
  expect(pwaAssets.iconBytes).toBeGreaterThan(500)

  // Verify Safari-compatible 206 Partial Content and 416 Range responses while offline (PW-5, D30)
  const partial = await page.evaluate(async () => {
    const res = await fetch('./audio/m.mp3', { headers: { Range: 'bytes=0-1023' } })
    const buf = await res.arrayBuffer()
    return {
      status: res.status,
      contentRange: res.headers.get('content-range'),
      acceptRanges: res.headers.get('accept-ranges'),
      byteLength: buf.byteLength,
    }
  })
  expect(partial.status).toBe(206)
  expect(partial.contentRange).toMatch(/^bytes 0-1023\/\d+$/)
  expect(partial.acceptRanges).toBe('bytes')
  expect(partial.byteLength).toBe(1024)

  const unsatisfiable = await page.evaluate(async () => {
    const res = await fetch('./audio/m.mp3', { headers: { Range: 'bytes=999999-1000000' } })
    return { status: res.status, contentRange: res.headers.get('content-range') }
  })
  expect(unsatisfiable.status).toBe(416)
  expect(unsatisfiable.contentRange).toMatch(/^bytes \*\/\d+$/)
})
