import { describe, expect, it } from 'vitest'
import { createBrowserAudioMock } from './mock.ts'

describe('BrowserAudioMock (D12, D18, D24, I1, I7)', () => {
  it('starts locked and idle', () => {
    const audio = createBrowserAudioMock()
    expect(audio.state()).toEqual({ unlocked: false, status: 'idle', currentClip: null })
  })

  it('unlocks on explicit entry and plays clips single-channel', () => {
    const audio = createBrowserAudioMock()
    audio.unlock()
    expect(audio.play('a')).toEqual({ stoppedClip: null, status: 'playing' })
    expect(audio.state()).toEqual({ unlocked: true, status: 'playing', currentClip: 'a' })

    // Starting a new clip stops the previous one immediately (I1)
    expect(audio.play('abeja')).toEqual({ stoppedClip: 'a', status: 'playing' })
    expect(audio.state()).toEqual({ unlocked: true, status: 'playing', currentClip: 'abeja' })
  })

  it('finishes playback cleanly and returns to idle', () => {
    const audio = createBrowserAudioMock()
    audio.unlock()
    audio.play('a')
    expect(audio.finish()).toEqual({ finishedClip: 'a' })
    expect(audio.state()).toEqual({ unlocked: true, status: 'idle', currentClip: null })
    expect(audio.finish()).toEqual({ finishedClip: null })
  })

  it('stops active playback and is calm when already idle', () => {
    const audio = createBrowserAudioMock()
    expect(audio.stop()).toEqual({ stoppedClip: null })
    audio.unlock()
    audio.play('a')
    expect(audio.stop()).toEqual({ stoppedClip: 'a' })
    expect(audio.state()).toEqual({ unlocked: true, status: 'idle', currentClip: null })
  })

  it('reports unavailable when a clip fails and recovers on next play', () => {
    const audio = createBrowserAudioMock()
    audio.unlock()
    audio.failNext()
    expect(audio.play('a')).toEqual({ stoppedClip: null, status: 'unavailable' })
    expect(audio.state()).toEqual({ unlocked: true, status: 'unavailable', currentClip: null })
    expect(audio.play('a')).toEqual({ stoppedClip: null, status: 'playing' })
    expect(audio.state()).toEqual({ unlocked: true, status: 'playing', currentClip: 'a' })
  })
})
