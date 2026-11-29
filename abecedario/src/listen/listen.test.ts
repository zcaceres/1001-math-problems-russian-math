import { describe, expect, it } from 'vitest'
import { getCollection, initialSession, SoundCardId, type Session } from '../explore/nouns.ts'
import { displayedSymbol } from '../explore/queries.ts'
import { createRandomnessMock } from '../integrations/randomness/mock.ts'
import { chooseCard, playPhoneme, startRound, switchActivity } from './verbs.ts'

const activeSession = (overrides?: Partial<Extract<Session, { screen: 'active' }>>): Session => ({
  screen: 'active',
  activity: 'explore',
  collectionId: 'vowels',
  index: 0,
  wordIndex: 0,
  muted: false,
  ...overrides,
})

describe('src/listen domain core (LF-1 to LF-5, D14, D33, D34)', () => {
  const vowels = getCollection('vowels')

  it('refuses switching activity, starting a round, or choosing a card before enter app (LF-1, I7)', () => {
    const rng = createRandomnessMock()
    const opening = initialSession()

    expect(switchActivity(opening, 'listen', vowels, rng.next)).toEqual({
      ok: false,
      error: 'enter the app before switching activity',
    })
    expect(startRound(opening, null, vowels, rng.next)).toEqual({
      ok: false,
      error: 'enter the app before starting a Listening Round',
    })
    expect(chooseCard(opening, null, SoundCardId('a'))).toEqual({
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

    const retry = chooseCard(switched.value.session, switched.value.round, SoundCardId('i'))
    expect(retry.ok).toBe(true)
    if (!retry.ok) return
    expect(retry.value.kind).toBe('again')
    expect(retry.value.session.screen === 'active' && retry.value.session.muted).toBe(false)
    expect(retry.value.effect).toEqual({ kind: 'play', clip: 'a', clipKind: 'phoneme' })
  })

  it('handles distractor retry, match word playback, post-match replays, and non-repeating Next round (LF-3 to LF-5, D34)', () => {
    const rng = createRandomnessMock()
    rng.queue([0, 0.25, 0.6])
    const switched = switchActivity(activeSession(), 'listen', vowels, rng.next)
    expect(switched.ok).toBe(true)
    if (!switched.ok || switched.value.activity !== 'listen') return
    const listenSession = switched.value.session

    // Premature Next is refused before match (I4)
    expect(startRound(listenSession, switched.value.round, vowels, rng.next)).toEqual({
      ok: false,
      error: 'find the matching Sound Card before starting the next round',
    })

    // Unknown card is refused
    expect(chooseCard(listenSession, switched.value.round, SoundCardId('z'))).toEqual({
      ok: false,
      error: 'sound card "z" is not in the current Listening Round',
    })

    // Distractor -> again + target phoneme replay
    const again = chooseCard(listenSession, switched.value.round, SoundCardId('i'))
    expect(again.ok).toBe(true)
    if (!again.ok) return
    expect(again.value.kind).toBe('again')
    expect(again.value.round.answer).toBe('again')
    expect(again.value.effect).toEqual({ kind: 'play', clip: 'a', clipKind: 'phoneme' })

    // Target -> found + example word
    const found = chooseCard(listenSession, again.value.round, SoundCardId('a'))
    expect(found.ok).toBe(true)
    if (!found.ok) return
    expect(found.value.kind).toBe('found')
    expect(found.value.round.answer).toBe('found')
    expect(found.value.effect).toEqual({ kind: 'play', clip: 'abeja', clipKind: 'word' })

    // Post-match matched card replays word; distractor is ignored; speaker replays target phoneme (D34)
    const replayWord = chooseCard(listenSession, found.value.round, SoundCardId('a'))
    expect(replayWord.ok && replayWord.value.kind === 'replay-word').toBe(true)
    if (replayWord.ok) {
      expect(replayWord.value.effect).toEqual({ kind: 'play', clip: 'abeja', clipKind: 'word' })
    }

    const ignored = chooseCard(listenSession, found.value.round, SoundCardId('i'))
    expect(ignored.ok && ignored.value.kind === 'ignored').toBe(true)
    if (ignored.ok) {
      expect(ignored.value.effect).toEqual({ kind: 'none' })
    }

    const speaker = playPhoneme(listenSession, found.value.round)
    expect(speaker.ok).toBe(true)
    if (speaker.ok) {
      expect(speaker.value.effect).toEqual({ kind: 'play', clip: 'a', clipKind: 'phoneme' })
    }

    // Next round guarantees target !== previous target ('a')
    rng.queue([0, 0, 0.1])
    const next = startRound(listenSession, found.value.round, vowels, rng.next)
    expect(next.ok).toBe(true)
    if (!next.ok) return
    expect(next.value.round.target.id).toBe(SoundCardId('e'))
    expect(next.value.round.choices.map((c) => c.id)).toEqual([SoundCardId('e'), SoundCardId('a')])
    expect(next.value.effect).toEqual({ kind: 'play', clip: 'e', clipKind: 'phoneme' })

    // Derived query formats choice symbols in Spanish locale (Displayed Symbol)
    expect(next.value.round.choices.map((c) => displayedSymbol(c, 'lower'))).toEqual(['e', 'a'])
    expect(next.value.round.choices.map((c) => displayedSymbol(c, 'upper'))).toEqual(['E', 'A'])
  })

  it('offers two distinct choices, places target on either side, never repeats target, stays in Collection, and rejects <2 cards', () => {
    const consonants = getCollection('consonants')
    const singleCardCollection = { ...vowels, cards: [vowels.cards[0]!] }
    const emptyCollection = { ...vowels, cards: [] }

    // Two distinct choices including target across varied RNG rolls
    for (let i = 0; i < 50; i++) {
      const rolls = [(i * 0.17) % 1, (i * 0.31) % 1, (i * 0.43) % 1]
      const rng = createRandomnessMock()
      rng.queue(rolls)
      const res = switchActivity(activeSession(), 'listen', vowels, rng.next)
      expect(res.ok).toBe(true)
      if (!res.ok || res.value.activity !== 'listen') continue
      expect(new Set(res.value.round.choices.map((c) => c.id)).size).toBe(2)
      expect(res.value.round.choices).toContain(res.value.round.target)
      expect(vowels.cards).toContain(res.value.round.target)
    }

    // Target placed on left (<0.5) and right (>=0.5)
    const left = switchActivity(activeSession(), 'listen', vowels, () => 0)
    const right = switchActivity(activeSession(), 'listen', vowels, () => 0.999)
    expect(left.ok && left.value.activity === 'listen' && left.value.round.choices[0] === left.value.round.target).toBe(true)
    expect(right.ok && right.value.activity === 'listen' && right.value.round.choices[1] === right.value.round.target).toBe(true)

    // Never repeats the previous target across every vowel at extreme rolls
    for (const previous of vowels.cards) {
      const foundRound = {
        target: previous,
        choices: [previous, vowels.cards.find((c) => c.id !== previous.id)!] as const,
        answer: 'found' as const,
      }
      for (const roll of [() => 0, () => 0.999]) {
        const res = startRound(activeSession({ activity: 'listen' }), foundRound, vowels, roll)
        expect(res.ok).toBe(true)
        if (res.ok) expect(res.value.round.target.id).not.toBe(previous.id)
      }
    }

    // Consonant rounds stay within the selected Collection
    const consonantRound = switchActivity(activeSession({ collectionId: 'consonants' }), 'listen', consonants, () => 0.3)
    expect(consonantRound.ok).toBe(true)
    if (consonantRound.ok && consonantRound.value.activity === 'listen') {
      expect(consonantRound.value.round.choices.every((c) => consonants.cards.includes(c))).toBe(true)
    }

    // Rejects Collections with fewer than two Sound Cards
    expect(switchActivity(activeSession(), 'listen', emptyCollection, () => 0).ok).toBe(false)
    expect(switchActivity(activeSession(), 'listen', singleCardCollection, () => 0).ok).toBe(false)
  })

  it('treats switching to the already-active Activity as a calm no-op and lets startRound initialize a fresh Collection round (D39)', () => {
    const consonants = getCollection('consonants')
    const explore = activeSession({ activity: 'explore' })
    expect(switchActivity(explore, 'explore', vowels, () => 0)).toEqual({
      ok: true,
      value: { activity: 'unchanged', session: explore, effect: { kind: 'none' } },
    })

    const listen = activeSession({ activity: 'listen' })
    expect(switchActivity(listen, 'listen', vowels, () => 0)).toEqual({
      ok: true,
      value: { activity: 'unchanged', session: listen, effect: { kind: 'none' } },
    })

    const rng = createRandomnessMock()
    rng.queue([0, 0.34, 0.1])
    const fresh = startRound(activeSession({ activity: 'listen', collectionId: 'consonants' }), null, consonants, rng.next)
    expect(fresh.ok).toBe(true)
    if (!fresh.ok) return
    expect(fresh.value.round.target.id).toBe(SoundCardId('m'))
    expect(fresh.value.round.choices.map((c) => c.id)).toEqual([SoundCardId('m'), SoundCardId('s')])
    expect(fresh.value.effect).toEqual({ kind: 'play', clip: 'm', clipKind: 'phoneme' })
  })

  it('preserves wordIndex when returning to explore and plays primary Example Word on match (EX-15, D46, D47)', () => {
    const multiVowels = {
      ...vowels,
      cards: vowels.cards.map((card) =>
        card.id === SoundCardId('a')
          ? {
              ...card,
              examples: [
                ...card.examples,
                { word: 'avión', wordClip: 'avion', image: 'avion' },
              ] as const,
            }
          : card,
      ),
    }

    const startExplore = activeSession({ index: 0, wordIndex: 1 })
    const rng = createRandomnessMock()
    rng.queue([0, 0.25, 0.6])
    const toListen = switchActivity(startExplore, 'listen', multiVowels, rng.next)
    expect(toListen.ok).toBe(true)
    if (!toListen.ok || toListen.value.activity !== 'listen') return

    // Matching "a" plays its primary (first) Example Word ("abeja"), not the second ("avion") (D47)
    const matched = chooseCard(toListen.value.session, toListen.value.round, SoundCardId('a'))
    expect(matched.ok).toBe(true)
    if (!matched.ok) return
    expect(matched.value.effect).toEqual({ kind: 'play', clip: 'abeja', clipKind: 'word' })

    // Returning to explore preserves both index and wordIndex (D46)
    const back = switchActivity(matched.value.session, 'explore', multiVowels, rng.next)
    expect(back.ok).toBe(true)
    if (!back.ok || back.value.activity !== 'explore') return
    expect(back.value.session.screen === 'active' && back.value.session.index).toBe(0)
    expect(back.value.session.screen === 'active' && back.value.session.wordIndex).toBe(1)
  })
})
