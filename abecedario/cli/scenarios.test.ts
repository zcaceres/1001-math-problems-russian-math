import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { parse, render, report, run } from './scenario.ts'
import { createHarnessSession } from './session.ts'

const folder = fileURLToPath(new URL('../scenarios/', import.meta.url))
const files = readdirSync(folder, { recursive: true, encoding: 'utf8' })
  .filter((file) => file.endsWith('.txt'))
  .sort()

/** Every scenario replays exactly as written. To see one run: `bun run harness run scenarios/<journey>/<file>`. */
describe('scenarios', () => {
  it.each(files)('%s', async (file) => {
    const text = readFileSync(join(folder, file), 'utf8')
    const ran = await run(parse(text), createHarnessSession())
    expect(render(ran), report(ran)).toBe(text)
  })
})

describe('a scenario', () => {
  const scenario = ['# the clock', '> clock', '2026-01-05T09:00:00.000Z', '', '> clock advance 2s', 'wrong', ''].join(
    '\n',
  )

  it('keeps comments and blank lines, and says what each command prints now', async () => {
    const ran = await run(parse(scenario), createHarnessSession())
    expect(render(ran)).toBe(
      [
        '# the clock',
        '> clock',
        '2026-01-05T09:00:00.000Z',
        '',
        '> clock advance 2s',
        '2026-01-05T09:00:02.000Z',
        '',
      ].join('\n'),
    )
  })

  it('marks what a command printed instead of what was expected', async () => {
    const ran = await run(parse(scenario), createHarnessSession())
    expect(report(ran)).toContain(['> clock advance 2s', '- wrong', '+ 2026-01-05T09:00:02.000Z'].join('\n'))
  })
})
