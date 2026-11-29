import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, posix, relative, resolve, sep } from 'node:path'
import { defineConfig, type Plugin } from 'vitest/config'
import react from '@vitejs/plugin-react'

function listFiles(dir: string, baseDir: string): string[] {
  const results: string[] = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) {
      results.push(...listFiles(full, baseDir))
    } else if (entry.isFile()) {
      const rel = relative(baseDir, full).split(sep).join(posix.sep)
      results.push(rel)
    }
  }
  return results.sort()
}

/**
 * Emits a deterministic Build Manifest (`dist/precache-manifest.json`) listing every same-origin
 * bundled asset and stamps the build hash into `dist/sw.js` so browsers detect updates cleanly (D27).
 */
function precacheManifestPlugin(): Plugin {
  let outDir = 'dist'
  return {
    name: 'abecedario-precache-manifest',
    apply: 'build',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir)
    },
    closeBundle() {
      const files = listFiles(outDir, outDir).filter(
        (file) => file !== 'sw.js' && file !== 'precache-manifest.json',
      )
      const hash = createHash('sha256')
      for (const file of files) {
        hash.update(file)
        hash.update('\0')
        hash.update(readFileSync(join(outDir, file)))
        hash.update('\0')
      }
      const version = `abecedario-${hash.digest('hex').slice(0, 12)}`
      const manifest = { version, assets: files }
      writeFileSync(join(outDir, 'precache-manifest.json'), JSON.stringify(manifest, null, 2) + '\n')

      const swPath = join(outDir, 'sw.js')
      const swSource = readFileSync(swPath, 'utf8')
      if (!swSource.includes('__PRECACHE_VERSION__')) {
        throw new Error('public/sw.js must contain the __PRECACHE_VERSION__ placeholder.')
      }
      writeFileSync(swPath, swSource.replaceAll('__PRECACHE_VERSION__', version))
    },
  }
}

export default defineConfig({
  plugins: [react(), precacheManifestPlugin()],
  base: './',
  test: {
    include: ['src/**/*.test.{ts,tsx}', 'cli/**/*.test.ts'],
  },
})
