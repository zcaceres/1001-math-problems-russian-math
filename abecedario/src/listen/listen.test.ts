import { describe, expect, it } from 'vitest'
import { getSoundCardCollection, initialExploreSession, SoundCardId, type ExploreSession } from '../explore/nouns.ts'
import { displayedSymbol } from '../explore/queries.ts'
import { createRandomnessMock } from '../integrations/randomness/mock.ts'
import { chooseCard, playPhoneme, startRound, switchActivity } from './verbs.ts'

const activeSession = (overrides?: Partial<Extract<ExploreSession, { screen: 'active' }>>): ExploreSession => ({
  screen: 'active',
  activity: 'explore',
  collectionId: 'vowels',
  index: 0,
  muted: false,
  ...overrides,
})

describe('src/listen domain core (LF-1 to LF-5, D14, D33, D34)', () => {
  const vowels = getSoundCardCollection('vowels')

  it('refuses switching activity, starting a round, or choosing a card before enter app (LF-1, I7)', () => {
    const rng = createRandomnessMock()
    const opening = initialExploreSession()

    expect(switchActivity(opening, 'listen', vowels, rng.next)).toEqual({
      ok: false,
      error: 'enter the app before switching activity',
    })
    expect(startRound(opening, 'listen', null, vowels, rng.next)).toEqual({
      ok: false,
      error: 'enter the app before starting a Listening Round',
    })
    expect(chooseCard(opening, 'listen', null, SoundCardId('a'))).toEqual({
      ok: false,
      error: 'enter the app before interacting with Listening Rounds',
    })
  })

  it('starts a two-choice Listening Round and autoplays the target phoneme when unmuted (LF-2, D14, D33)', () => {
    const rng = createRandomnessMock()
    rng.queue([0, 0.25, 0.6])

    const res = switchActivity(activeSession(), 'listen', vowels, rng.next)
    expect(res.ok).toBe(true)
    if (!res.ok || res.value.activity !== 'listen') return

    expect(res.value.round.target.id).toBe(SoundCardId('a'))
    expect(res.value.round.choices.map((c) => c.id)).toEqual([SoundCardId('i'), SoundCardId('a')])
    expect(res.value.round.answer).toBe('waiting')
    expect(res.value.effect).toEqual({ kind: 'play', clip: 'a', clipKind: 'phoneme' })
  })

  it('suppresses autoplay when muted and unmutes on direct card or speaker tap (D17, D33)', () => {
    const rng = createRandomnessMock()
    rng.queue([0, 0.25, 0.6])

    const switched = switchActivity(activeSession({ muted: true }), 'listen', vowels, rng.next)
    expect(switched.ok).toBe(true)
    if (!switched.ok || switched.value.activity !== 'listen') return
    expect(switched.value.effect).toEqual({ kind: 'stop' })

    const retry = chooseCard(activeSession({ muted: true }), 'listen', switched.value.round, SoundCardId('i'))
    expect(retry.ok).toBe(true)
    if (!retry.ok) return
    expect(retry.value.kind).toBe('again')
    expect(retry.value.muted).toBe(false)
    expect(retry.value.effect).toEqual({ kind: 'play', clip: 'a', clipKind: 'phoneme' })
  })

  it('handles distractor retry, match word playback, post-match replays, and non-repeating Next round (LF-3 to LF-5, D34)', () => {
    const rng = createRandomnessMock()
    rng.queue([0, 0.25, 0.6])
    const switched = switchActivity(activeSession(), 'listen', vowels, rng.next)
    expect(switched.ok).toBe(true)
    if (!switched.ok || switched.value.activity !== 'listen') return

    // Premature Next is refused before match (I4)
    expect(startRound(activeSession(), 'listen', switched.value.round, vowels, rng.next)).toEqual({
      ok: false,
      error: 'find the matching Sound Card before starting the next round',
    })

    // Unknown card is refused
    expect(chooseCard(activeSession(), 'listen', switched.value.round, SoundCardId('z'))).toEqual({
      ok: false,
      error: 'sound card "z" is not in the current Listening Round',
    })

    // Distractor -> again + target phoneme replay
    const again = chooseCard(activeSession(), 'listen', switched.value.round, SoundCardId('i'))
    expect(again.ok).toBe(true)
    if (!again.ok) return
    expect(again.value.kind).toBe('again')
    expect(again.value.round.answer).toBe('again')
    expect(again.value.effect).toEqual({ kind: 'play', clip: 'a', clipKind: 'phoneme' })

    // Target -> found + example word
    const found = chooseCard(activeSession(), 'listen', again.value.round, SoundCardId('a'))
    expect(found.ok).toBe(true)
    if (!found.ok) return
    expect(found.value.kind).toBe('found')
    expect(found.value.round.answer).toBe('found')
    expect(found.value.effect).toEqual({ kind: 'play', clip: 'abeja', clipKind: 'word' })

    // Post-match matched card replays word; distractor is ignored; speaker replays target phoneme (D34)
    const replayWord = chooseCard(activeSession(), 'listen', found.value.round, SoundCardId('a'))
    expect(replayWord.ok && replayWord.value.kind === 'replay-word').toBe(true)
    if (replayWord.ok) {
      expect(replayWord.value.effect).toEqual({ kind: 'play', clip: 'abeja', clipKind: 'word' })
    }

    const ignored = chooseCard(activeSession(), 'listen', found.value.round, SoundCardId('i'))
    expect(ignored.ok && ignored.value.kind === 'ignored').toBe(true)
    if (ignored.ok) {
      expect(ignored.value.effect).toEqual({ kind: 'none' })
    }

    const speaker = playPhoneme(activeSession(), 'listen', found.value.round)
    expect(speaker.ok).toBe(true)
    if (speaker.ok) {
      expect(speaker.value.effect).toEqual({ kind: 'play', clip: 'a', clipKind: 'phoneme' })
    }

    // Next round guarantees target !== previous target ('a')
    rng.queue([0, 0, 0.1])
    const next = startRound(activeSession(), 'listen', found.value.round, vowels, rng.next)
    expect(next.ok).toBe(true)
    if (!next.ok) return
    expect(next.value.round.target.id).toBe(SoundCardId('e'))
    expect(next.value.round.choices.map((c) => c.id)).toEqual([SoundCardId('e'), SoundCardId('a')])
    expect(next.value.effect).toEqual({ kind: 'play', clip: 'e', clipKind: 'phoneme' })

    // Derived query formats choice symbols in Spanish locale (Displayed Symbol)
    expect(next.value.round.choices.map((c) => displayedSymbol(c, 'lower'))).toEqual(['e', 'a'])
    expect(next.value.round.choices.map((c) => displayedSymbol(c, 'upper'))).toEqual(['E', 'A'])
  })
})
