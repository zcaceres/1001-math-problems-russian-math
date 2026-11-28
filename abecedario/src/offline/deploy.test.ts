import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const repoRoot = resolve('..')

describe('GitHub Pages deployment workflow and legacy Vercel cleanup (PW-8, D6, D28)', () => {
  it('defines .github/workflows/pages.yml to test, build, and deploy abecedario/dist', () => {
    const workflowPath = resolve(repoRoot, '.github/workflows/pages.yml')
    expect(existsSync(workflowPath), workflowPath).toBe(true)

    const workflow = readFileSync(workflowPath, 'utf8')
    expect(workflow).toMatch(/push:\s*\n\s+branches:\s*\[?\s*main/)
    expect(workflow).toContain('workflow_dispatch:')
    expect(workflow).toContain('contents: read')
    expect(workflow).toContain('pages: write')
    expect(workflow).toContain('id-token: write')
    expect(workflow).toContain('oven-sh/setup-bun@v2')
    expect(workflow).toContain('bun install --frozen-lockfile')
    expect(workflow).toContain('bun run typecheck')
    expect(workflow).toContain('bun run test')
    expect(workflow).toContain('bun run build')
    expect(workflow).toContain('actions/configure-pages@v5')
    expect(workflow).toContain('actions/upload-pages-artifact@v3')
    expect(workflow).toContain('path: abecedario/dist')
    expect(workflow).toContain('actions/deploy-pages@v4')
  })

  it('removes legacy Vercel configuration files (D28)', () => {
    expect(existsSync(resolve('vercel.json'))).toBe(false)
    expect(existsSync(resolve(repoRoot, '.vercelignore'))).toBe(false)
  })
})
