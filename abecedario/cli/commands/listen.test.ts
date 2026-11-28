import { describe, expect, it } from 'vitest'
import { createWorld } from '../world.ts'
import { chooseCardCommand, roundStatusCommand, startRoundCommand, switchActivityCommand } from './listen.ts'
import { rng } from './rng.ts'

describe('listen and rng CLI command parsing', () => {
  it('rejects invalid switch-activity arguments', async () => {
    const world = createWorld()
    expect(await switchActivityCommand.run([], world)).toEqual({
      ok: false,
      error: 'usage: switch-activity <explore|listen>',
    })
    expect(await switchActivityCommand.run(['bogus'], world)).toEqual({
      ok: false,
      error: 'usage: switch-activity <explore|listen>',
    })
  })

  it('rejects invalid choose-card, start-round, and round-status arguments', async () => {
    const world = createWorld()
    expect(await chooseCardCommand.run([], world)).toEqual({
      ok: false,
      error: 'usage: choose-card <card-id>',
    })
    expect(await startRoundCommand.run(['extra'], world)).toEqual({
      ok: false,
      error: 'usage: start-round',
    })
    expect(await roundStatusCommand.run(['extra'], world)).toEqual({
      ok: false,
      error: 'usage: round-status',
    })
  })

  it('validates rng queue numbers in [0, 1)', async () => {
    const world = createWorld()
    expect(await rng.run(['queue'], world)).toEqual({
      ok: false,
      error: 'usage: rng queue <n...>',
    })
    expect(await rng.run(['queue', '1'], world)).toEqual({
      ok: false,
      error: 'rng values must be numbers in [0, 1): 1',
    })
    expect(await rng.run(['queue', '0', '0.5'], world)).toEqual({
      ok: true,
      value: ['rng queued: 0, 0.5'],
    })
  })
})
