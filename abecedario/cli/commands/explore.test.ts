import { describe, expect, it } from 'vitest'
import { createSession } from '../session.ts'

describe('explore harness commands — edge argument parsing (B1)', () => {
  it.each([
    ['enter-app extra', 'error: usage: enter-app'],
    ['play-phoneme extra', 'error: usage: play-phoneme'],
    ['play-word extra', 'error: usage: play-word'],
    ['stop-audio extra', 'error: usage: stop-audio'],
    ['card-status extra', 'error: usage: card-status'],
    ['navigate-card', 'error: usage: navigate-card <next|previous|to <card-id>|swipe <dx> <dy>>'],
    ['navigate-card sideways', 'error: usage: navigate-card <next|previous|to <card-id>|swipe <dx> <dy>>'],
    ['navigate-card next extra', 'error: usage: navigate-card <next|previous|to <card-id>|swipe <dx> <dy>>'],
    ['navigate-card to', 'error: usage: navigate-card <next|previous|to <card-id>|swipe <dx> <dy>>'],
    ['navigate-card to a extra', 'error: usage: navigate-card <next|previous|to <card-id>|swipe <dx> <dy>>'],
    ['navigate-card swipe 10', 'error: usage: navigate-card <next|previous|to <card-id>|swipe <dx> <dy>>'],
    ['navigate-card swipe abc 0', 'error: usage: navigate-card <next|previous|to <card-id>|swipe <dx> <dy>>'],
    ['navigate-card swipe 10 20 30', 'error: usage: navigate-card <next|previous|to <card-id>|swipe <dx> <dy>>'],
    ['switch-collection', 'error: usage: switch-collection <vowels|consonants>'],
    ['switch-collection numbers', 'error: usage: switch-collection <vowels|consonants>'],
    ['switch-collection vowels extra', 'error: usage: switch-collection <vowels|consonants>'],
    ['toggle-mute extra', 'error: usage: toggle-mute'],
    ['page', 'error: usage: page <hide|show>'],
    ['page minimize', 'error: usage: page <hide|show>'],
    ['page hide extra', 'error: usage: page <hide|show>'],
    ['storage', 'error: usage: storage <status|block|unblock|set-case <lower|upper>>'],
    ['storage set-case mixed', 'error: usage: storage <status|block|unblock|set-case <lower|upper>>'],
    ['storage block extra', 'error: usage: storage <status|block|unblock|set-case <lower|upper>>'],
  ])('rejects unexpected arguments for "%s"', async (command, expected) => {
    const session = createSession()
    expect(await session.exec(command)).toEqual([expected])
  })
})
