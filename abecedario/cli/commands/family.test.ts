import { describe, expect, it } from 'vitest'
import { createHarnessSession } from '../session.ts'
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

describe('family CLI commands — blocked Local Storage mid-session (@FS-5, D11, D35, I3)', () => {
  it('preserves active-session letterCase when Local Storage is blocked mid-session', async () => {
    const session = createHarnessSession()
    await session.exec('enter-app')
    await session.exec('open-family-settings')
    await session.exec('unlock-family-settings hold')
    await session.exec('clock advance 2s')
    await session.exec('unlock-family-settings complete')
    expect(await session.exec('set-letter-case upper')).toEqual([
      'letterCase: upper (persisted: abecedario-letter-case)',
    ])
    expect(await session.exec('family-status')).toEqual(['family gate: unlocked | letterCase: upper'])

    expect(await session.exec('storage block')).toEqual(['local storage blocked'])
    expect(await session.exec('family-status')).toEqual(['family gate: unlocked | letterCase: upper'])
    expect(await session.exec('card-status')).toEqual(['Las vocales 1/5 | A (ABEJA) | audio: idle'])

    expect(await session.exec('set-letter-case lower')).toEqual([
      'letterCase: lower (in-memory only; storage unavailable)',
    ])
    expect(await session.exec('card-status')).toEqual(['Las vocales 1/5 | a (abeja) | audio: idle'])
  })
})
