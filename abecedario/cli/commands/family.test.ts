import { describe, expect, it } from 'vitest'
import { createWorld } from '../world.ts'
import {
  closeFamilySettingsCommand,
  familyStatusCommand,
  openFamilySettingsCommand,
  setLetterCaseCommand,
  unlockFamilySettingsCommand,
} from './family.ts'

describe('family CLI command argument parsing', () => {
  it('validates arguments across all family commands', async () => {
    const world = createWorld()
    expect(await openFamilySettingsCommand.run(['extra'], world)).toEqual({
      ok: false,
      error: 'usage: open-family-settings',
    })
    expect(await unlockFamilySettingsCommand.run([], world)).toEqual({
      ok: false,
      error: 'usage: unlock-family-settings <hold|cancel|complete>',
    })
    expect(await unlockFamilySettingsCommand.run(['bogus'], world)).toEqual({
      ok: false,
      error: 'usage: unlock-family-settings <hold|cancel|complete>',
    })
    expect(await setLetterCaseCommand.run(['mixed'], world)).toEqual({
      ok: false,
      error: 'usage: set-letter-case <lower|upper>',
    })
    expect(await closeFamilySettingsCommand.run(['extra'], world)).toEqual({
      ok: false,
      error: 'usage: close-family-settings',
    })
    expect(await familyStatusCommand.run(['extra'], world)).toEqual({
      ok: false,
      error: 'usage: family-status',
    })
  })
})
