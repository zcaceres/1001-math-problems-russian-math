import { describe, expect, it } from 'vitest'
import { createHarnessSession } from '../session.ts'

describe('offline harness commands — edge argument parsing', () => {
  it.each([
    ['install-offline-cache', 'error: usage: install-offline-cache <version> <asset...>'],
    ['install-offline-cache v1', 'error: usage: install-offline-cache <version> <asset...>'],
    ['activate-offline-cache', 'error: usage: activate-offline-cache <version>'],
    ['activate-offline-cache v1 extra', 'error: usage: activate-offline-cache <version>'],
    ['serve-asset', 'error: usage: serve-asset <path> [bytes=<start>-<end>]'],
    ['serve-asset index.html bytes=0-10 extra', 'error: usage: serve-asset <path> [bytes=<start>-<end>]'],
    ['cache-status extra', 'error: usage: cache-status'],
    ['sw-net', 'error: usage: sw-net <online|offline|fail-asset <path>>'],
    ['sw-net bogus', 'error: usage: sw-net <online|offline|fail-asset <path>>'],
    ['sw-net offline extra', 'error: usage: sw-net <online|offline|fail-asset <path>>'],
    ['sw-net fail-asset', 'error: usage: sw-net <online|offline|fail-asset <path>>'],
    ['sw-net fail-asset a.mp3 extra', 'error: usage: sw-net <online|offline|fail-asset <path>>'],
  ])('rejects unexpected arguments for "%s"', async (command, expected) => {
    const session = createHarnessSession()
    expect(await session.exec(command)).toEqual([expected])
  })
})
