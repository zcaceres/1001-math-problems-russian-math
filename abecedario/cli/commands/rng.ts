import { err, ok } from '../../src/shared/types.ts'
import type { Command } from '../command.ts'

const USAGE = 'rng queue <n...>'

export const rng: Command = {
  kind: 'world',
  usage: USAGE,
  summary: 'queue deterministic random numbers in [0, 1) for Listening Round selection',
  run: async ([sub, ...rawValues], world) => {
    if (sub !== 'queue' || rawValues.length === 0) return err(`usage: ${USAGE}`)
    const parsed: number[] = []
    for (const raw of rawValues) {
      const n = Number(raw)
      if (!Number.isFinite(n) || n < 0 || n >= 1) {
        return err(`rng values must be numbers in [0, 1): ${raw}`)
      }
      parsed.push(n)
    }
    world.rng.queue(parsed)
    return ok([`rng queued: ${parsed.join(', ')}`])
  },
}
