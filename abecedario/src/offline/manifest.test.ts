import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

type WebManifest = {
  name: string
  short_name: string
  description: string
  lang: string
  start_url: string
  scope: string
  display: string
  theme_color: string
  background_color: string
  icons: Array<{ src: string; sizes: string; type: string; purpose?: string }>
}

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])

function readPngDimensions(path: string): { width: number; height: number } {
  const bytes = readFileSync(path)
  expect(bytes.subarray(0, 8).equals(PNG_SIGNATURE), `${path} must have a valid PNG signature`).toBe(true)
  expect(bytes.subarray(12, 16).toString('ascii'), `${path} must start with IHDR chunk`).toBe('IHDR')
  return {
    width: bytes.readUInt32BE(16),
    height: bytes.readUInt32BE(20),
  }
}

describe('PWA manifest and Montessori letter-tile icons (PW-3, D29)', () => {
  it('declares standalone Spanish PWA identity in public/manifest.webmanifest', () => {
    const manifestPath = resolve('public/manifest.webmanifest')
    expect(existsSync(manifestPath)).toBe(true)
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as WebManifest

    expect(manifest.name).toBe('El abecedario de Penélope')
    expect(manifest.short_name).toBe('Abecedario')
    expect(manifest.lang).toBe('es-419')
    expect(manifest.display).toBe('standalone')
    expect(manifest.start_url).toBe('./')
    expect(manifest.scope).toBe('./')
    expect(manifest.theme_color).toBe('#f7f7ef')
    expect(manifest.background_color).toBe('#f7f7ef')
    expect(manifest.icons.length).toBeGreaterThanOrEqual(3)

    for (const icon of manifest.icons) {
      expect(icon.type).toBe('image/png')
      const [w, h] = icon.sizes.split('x').map(Number)
      const file = resolve('public', icon.src.replace(/^\.\//, ''))
      expect(existsSync(file), file).toBe(true)
      expect(readPngDimensions(file)).toEqual({ width: w, height: h })
    }
  })

  it('ships an 180x180 apple-touch-icon PNG and links manifest + icon in index.html', () => {
    const appleIcon = resolve('public/icons/apple-touch-icon.png')
    expect(existsSync(appleIcon)).toBe(true)
    expect(readPngDimensions(appleIcon)).toEqual({ width: 180, height: 180 })

    const html = readFileSync(resolve('index.html'), 'utf8')
    expect(html).toContain('rel="manifest"')
    expect(html).toContain('manifest.webmanifest')
    expect(html).toContain('rel="apple-touch-icon"')
    expect(html).toContain('icons/apple-touch-icon.png')
  })

  it('replaces the legacy sprout icon across UI components', () => {
    for (const file of [
      'src/components/Icon.tsx',
      'src/components/OpeningScreen.tsx',
      'src/components/ActivityMenu.tsx',
      'src/components/FamilyDialog.tsx',
      'src/styles.css',
    ]) {
      expect(readFileSync(resolve(file), 'utf8')).not.toMatch(/sprout/i)
    }
  })
})
