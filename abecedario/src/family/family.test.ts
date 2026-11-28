import { describe, expect, it } from 'vitest'
import { initialExploreSession, type ExploreSession } from '../explore/nouns.ts'
import { createClockMock } from '../integrations/clock/mock.ts'
import { createLocalStorageMock } from '../integrations/local-storage/mock.ts'
import { initialFamilyGate } from './nouns.ts'
import {
  beginFamilyHold,
  cancelFamilyHold,
  closeFamilyGate,
  HOLD_DURATION_MS,
  openFamilyGate,
  setLetterCase,
  unlockFamilySettings,
} from './verbs.ts'

const activeSession = (): ExploreSession => ({
  screen: 'active',
  activity: 'explore',
  collectionId: 'vowels',
  index: 0,
  muted: false,
})

describe('src/family domain core (FS-1 to FS-6, D12, D35, I5)', () => {
  it('refuses opening before enter app, and stops audio when opening once active (FS-1, I1, I7)', () => {
    expect(openFamilyGate(initialExploreSession(), initialFamilyGate())).toEqual({
      ok: false,
      error: 'enter the app before opening family settings',
    })

    const opened = openFamilyGate(activeSession(), initialFamilyGate())
    expect(opened.ok).toBe(true)
    if (!opened.ok) return
    expect(opened.value.gate).toEqual({ status: 'locked', holdStartedAt: null })
    expect(opened.value.effect).toEqual({ kind: 'stop' })

    expect(openFamilyGate(activeSession(), opened.value.gate)).toEqual({
      ok: false,
      error: 'family settings are already open',
    })
  })

  it('enforces the 2-second hold gate measured by Clock and refuses premature unlock or preference writes (FS-2, FS-3, I5)', () => {
    const clock = createClockMock()
    const storage = createLocalStorageMock()
    const opened = openFamilyGate(activeSession(), initialFamilyGate())
    expect(opened.ok).toBe(true)
    if (!opened.ok) return

    expect(setLetterCase(opened.value.gate, 'upper', storage)).toEqual({
      ok: false,
      error: 'unlock family settings before changing letter case',
    })

    expect(unlockFamilySettings(opened.value.gate, clock.now)).toEqual({
      ok: false,
      error: 'hold for 2 seconds to unlock family settings',
    })

    const held = beginFamilyHold(opened.value.gate, clock.now)
    expect(held.ok).toBe(true)
    if (!held.ok) return

    clock.advance({ ms: HOLD_DURATION_MS - 500 })
    expect(unlockFamilySettings(held.value, clock.now)).toEqual({
      ok: false,
      error: 'hold must last at least 2000ms (elapsed: 1500ms)',
    })

    const cancelled = cancelFamilyHold(held.value)
    expect(cancelled.ok).toBe(true)
    if (!cancelled.ok) return
    expect(cancelled.value).toEqual({ status: 'locked', holdStartedAt: null })

    const heldAgain = beginFamilyHold(cancelled.value, clock.now)
    expect(heldAgain.ok).toBe(true)
    if (!heldAgain.ok) return

    clock.advance({ ms: HOLD_DURATION_MS })
    const unlocked = unlockFamilySettings(heldAgain.value, clock.now)
    expect(unlocked.ok).toBe(true)
    if (!unlocked.ok) return
    expect(unlocked.value).toEqual({ status: 'unlocked' })
  })

  it('persists letterCase under abecedario-letter-case, degrades silently when storage is blocked, and re-locks quietly on close (FS-4 to FS-6, D3, D35)', () => {
    const storage = createLocalStorageMock()
    const unlocked = { status: 'unlocked' } as const

    const persisted = setLetterCase(unlocked, 'upper', storage)
    expect(persisted).toEqual({ ok: true, value: { letterCase: 'upper', persisted: true } })
    expect(storage.getItem('abecedario-letter-case')).toEqual({ ok: true, value: 'upper' })

    storage.block()
    const inMemory = setLetterCase(unlocked, 'lower', storage)
    expect(inMemory).toEqual({ ok: true, value: { letterCase: 'lower', persisted: false } })

    const closed = closeFamilyGate(unlocked)
    expect(closed).toEqual({
      ok: true,
      value: { gate: { status: 'closed' }, effect: { kind: 'none' } },
    })

    expect(closeFamilyGate({ status: 'closed' })).toEqual({
      ok: false,
      error: 'family settings are already closed',
    })
  })
})
