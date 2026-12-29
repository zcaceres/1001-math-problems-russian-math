import { describe, expect, it } from 'vitest'
import { createHarnessSession } from '../session.ts'

describe('explore harness commands — edge argument parsing (B1)', () => {
  it.each([
    ['enter-app extra', 'error: usage: enter-app'],
    ['play-phoneme extra', 'error: usage: play-phoneme'],
    ['play-word extra', 'error: usage: play-word'],
    ['stop-audio extra', 'error: usage: stop-audio'],
    ['displayed-symbol extra', 'error: usage: displayed-symbol'],
    ['displayed-word extra', 'error: usage: displayed-word'],
    ['card-position extra', 'error: usage: card-position'],
    ['word-position extra', 'error: usage: word-position'],
    ['playback-status extra', 'error: usage: playback-status'],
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
    ['storage', 'error: usage: storage <status|block|unblock|set-letter-case <lower|upper>>'],
    ['storage set-letter-case mixed', 'error: usage: storage <status|block|unblock|set-letter-case <lower|upper>>'],
    ['storage block extra', 'error: usage: storage <status|block|unblock|set-letter-case <lower|upper>>'],
  ])('rejects unexpected arguments for "%s"', async (command, expected) => {
    const session = createHarnessSession()
    expect(await session.exec(command)).toEqual([expected])
  })
})

describe('explore harness commands — Activity guards (D5, D21, D34, D37, @LF-4 to @LF-6)', () => {
  it.each([
    'play-word',
    'navigate-card next',
    'navigate-card previous',
    'navigate-card swipe -80 0',
  ])('refuses "%s" while Activity is listen without interrupting audio or Explorar position', async (command) => {
    const session = createHarnessSession()
    await session.exec('enter-app')
    await session.exec('rng queue 0.4 0.5 0.1')
    await session.exec('switch-activity listen')

    expect(await session.exec(command)).toEqual([expect.stringMatching(/^error: /)])
    expect(await session.exec('round-status')).toEqual([
      'Las vocales | choices: i, o | target: i | state: waiting | audio: playing (i.mp3)',
    ])
    expect(await session.exec('switch-activity explore')).toEqual([
      'stopped: i.mp3',
      'returned explore: Las vocales 1/5 (a — abeja)',
      'playing phoneme: a.mp3',
    ])
  })

  it('switches Activity to explore on direct menu card jump "navigate-card to e" (D37)', async () => {
    const session = createHarnessSession()
    await session.exec('enter-app')
    await session.exec('rng queue 0.4 0.5 0.1')
    await session.exec('switch-activity listen')

    expect(await session.exec('navigate-card to e')).toEqual([
      'card: Las vocales 2/5 (e — elefante)',
      'stopped: i.mp3',
      'playing phoneme: e.mp3',
    ])
    expect(await session.exec('round-status')).toEqual(['activity: explore (no active Listening Round)'])
  })
})

describe('explore harness commands — 1:1 derived-noun queries (D13, D23, D25)', () => {
  it('exposes displayed-symbol, displayed-word, card-position, and playback-status on opening and active sessions', async () => {
    const session = createHarnessSession()

    expect(await session.exec('displayed-symbol')).toEqual(['opening screen (no active Sound Card)'])
    expect(await session.exec('displayed-word')).toEqual(['opening screen (no active Sound Card)'])
    expect(await session.exec('card-position')).toEqual(['opening screen (no active Card Position)'])
    expect(await session.exec('playback-status')).toEqual(['idle'])

    await session.exec('enter-app')
    expect(await session.exec('displayed-symbol')).toEqual(['a'])
    expect(await session.exec('displayed-word')).toEqual(['abeja'])
    expect(await session.exec('card-position')).toEqual(['1/5'])
    expect(await session.exec('playback-status')).toEqual(['playing'])

    await session.exec('storage set-letter-case upper')
    await session.exec('navigate-card to i')
    expect(await session.exec('displayed-symbol')).toEqual(['I'])
    expect(await session.exec('displayed-word')).toEqual(['IGLÚ'])
    expect(await session.exec('card-position')).toEqual(['3/5'])

    await session.exec('audio fail-next')
    await session.exec('play-phoneme')
    expect(await session.exec('playback-status')).toEqual(['unavailable'])
  })

  it('derives Word Position on opening screen and active session and rejects extra args (EX-13, D44)', async () => {
    const session = createHarnessSession()
    expect(await session.exec('word-position extra')).toEqual(['error: usage: word-position'])
    expect(await session.exec('word-position')).toEqual(['opening screen (no active Word Position)'])
    await session.exec('enter-app')
    expect(await session.exec('word-position')).toEqual(['1/10'])
  })
})
