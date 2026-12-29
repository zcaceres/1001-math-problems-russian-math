import { describe, expect, it } from 'vitest'
import { createLocalStorageMock } from '../integrations/local-storage/mock.ts'
import {
  activeExampleWord,
  getCollection,
  initialSession,
  primaryExampleWord,
  SoundCardId,
  type Collection,
  type ExampleWord,
} from './nouns.ts'
import { LETTER_CASE_STORAGE_KEY, readLetterCasePreference } from './preferences.ts'
import { cardPosition, displayedSymbol, displayedWord, playbackStatus, wordPosition } from './queries.ts'
import { parseSwipeGesture } from './swipe.ts'
import {
  enterApp,
  navigateCard,
  playPhoneme,
  playWord,
  stopAudio,
  switchCollection,
  toggleMute,
} from './verbs.ts'

describe('explore domain — Slice 01 (enter and hear)', () => {
  const vowels = getCollection('vowels')
  const consonants = getCollection('consonants')
  const cardA = vowels.cards[0]!

  describe('enterApp (EX-1, D14, D18, D19, I7)', () => {
    it('transitions opening to active on card 1 and requests phoneme autoplay', () => {
      const result = enterApp(initialSession(), vowels)
      expect(result).toEqual({
        ok: true,
        value: {
          session: {
            screen: 'active',
            activity: 'explore',
            collectionId: 'vowels',
            index: 0,
            wordIndex: 0,
            muted: false,
          },
          effect: { kind: 'play', clip: 'a', clipKind: 'phoneme' },
        },
      })
    })

    it('refuses re-entering when the app is already open', () => {
      const entered = enterApp(initialSession(), vowels)
      expect(entered.ok).toBe(true)
      if (!entered.ok) return
      expect(enterApp(entered.value.session, vowels)).toEqual({
        ok: false,
        error: 'app is already open',
      })
    })
  })

  describe('playPhoneme and playWord (EX-2, EX-3, D1, D5, I7)', () => {
    it('refuses playing a phoneme or word before enterApp', () => {
      const opening = initialSession()
      expect(playPhoneme(opening, cardA)).toEqual({
        ok: false,
        error: 'enter the app before interacting with Sound Cards',
      })
      expect(playWord(opening, primaryExampleWord(cardA))).toEqual({
        ok: false,
        error: 'enter the app before interacting with Sound Cards',
      })
    })

    it('plays the Sound Card phoneme and word clips once active', () => {
      const entered = enterApp(initialSession(), vowels)
      if (!entered.ok) throw new Error('expected active session')

      expect(playPhoneme(entered.value.session, cardA)).toEqual({
        ok: true,
        value: {
          session: entered.value.session,
          effect: { kind: 'play', clip: 'a', clipKind: 'phoneme' },
        },
      })

      expect(playWord(entered.value.session, primaryExampleWord(cardA))).toEqual({
        ok: true,
        value: {
          session: entered.value.session,
          effect: { kind: 'play', clip: 'abeja', clipKind: 'word' },
        },
      })
    })
  })

  describe('stopAudio (D12, I1)', () => {
    it('emits a stop playback effect without altering session state', () => {
      const entered = enterApp(initialSession(), vowels)
      if (!entered.ok) throw new Error('expected active session')
      expect(stopAudio(entered.value.session)).toEqual({
        session: entered.value.session,
        effect: { kind: 'stop' },
      })
    })
  })

  describe('queries (D11, D13, D23, D25)', () => {
    it('derives Displayed Symbol and Displayed Word in Spanish locale case', () => {
      const cardI = vowels.cards[2]!
      expect(displayedSymbol(cardI, 'lower')).toBe('i')
      expect(displayedSymbol(cardI, 'upper')).toBe('I')
      expect(displayedWord(primaryExampleWord(cardI), 'lower')).toBe('iglú')
      expect(displayedWord(primaryExampleWord(cardI), 'upper')).toBe('IGLÚ')
    })

    it('derives 1-based Card Position when active and null on the opening screen', () => {
      expect(cardPosition(initialSession(), vowels)).toBeNull()
      const entered = enterApp(initialSession(), vowels)
      if (!entered.ok) throw new Error('expected active session')
      expect(cardPosition(entered.value.session, vowels)).toEqual({ current: 1, total: 5 })
    })

    it('derives Playback Status directly from Browser Audio state', () => {
      expect(playbackStatus({ unlocked: false, status: 'idle', currentClip: null })).toBe('idle')
      expect(playbackStatus({ unlocked: true, status: 'playing', currentClip: 'a' })).toBe('playing')
      expect(playbackStatus({ unlocked: true, status: 'unavailable', currentClip: null })).toBe('unavailable')
    })
  })

  describe('navigateCard (EX-2, EX-5, D17, D18, D20, D22, I1, I7)', () => {
    it('refuses navigation before enterApp', () => {
      expect(navigateCard(initialSession(), vowels, 'next')).toEqual({
        ok: false,
        error: 'enter the app before interacting with Sound Cards',
      })
    })

    it('wraps backward from first card word 1 to last card last word and autoplays its phoneme', () => {
      const entered = enterApp(initialSession(), vowels)
      if (!entered.ok) throw new Error('expected active session')

      expect(navigateCard(entered.value.session, vowels, 'previous')).toEqual({
        ok: true,
        value: {
          session: { ...entered.value.session, index: 4, wordIndex: vowels.cards[4]!.examples.length - 1 },
          effect: { kind: 'play', clip: 'u', clipKind: 'phoneme' },
        },
      })
    })

    it('wraps forward from last card last word to first card word 1 and autoplays its phoneme', () => {
      const entered = enterApp(initialSession(), vowels)
      if (!entered.ok || entered.value.session.screen !== 'active') throw new Error('expected active session')
      const onLast = { ...entered.value.session, index: 4, wordIndex: vowels.cards[4]!.examples.length - 1 }

      expect(navigateCard(onLast, vowels, 'next')).toEqual({
        ok: true,
        value: {
          session: { ...onLast, index: 0, wordIndex: 0 },
          effect: { kind: 'play', clip: 'a', clipKind: 'phoneme' },
        },
      })
    })

    it('stops audio instead of autoplaying when muted', () => {
      const entered = enterApp(initialSession(), vowels)
      if (!entered.ok || entered.value.session.screen !== 'active') throw new Error('expected active session')
      const mutedSession = { ...entered.value.session, muted: true }

      expect(navigateCard(mutedSession, vowels, 'next')).toEqual({
        ok: true,
        value: {
          session: { ...mutedSession, index: 0, wordIndex: 1 },
          effect: { kind: 'stop' },
        },
      })
    })
  })

  describe('parseSwipeGesture (EX-6, D21)', () => {
    it('classifies mostly-horizontal swipes past 48px as next (left) or previous (right)', () => {
      expect(parseSwipeGesture(-48, 0)).toBe('next')
      expect(parseSwipeGesture(-80, 12)).toBe('next')
      expect(parseSwipeGesture(48, 0)).toBe('previous')
      expect(parseSwipeGesture(80, -10)).toBe('previous')
    })

    it('returns null for short jitter or vertical/diagonal drags', () => {
      expect(parseSwipeGesture(-47, 0)).toBeNull()
      expect(parseSwipeGesture(20, 5)).toBeNull()
      expect(parseSwipeGesture(0, 0)).toBeNull()
      expect(parseSwipeGesture(-60, 90)).toBeNull()
      expect(parseSwipeGesture(50, 50)).toBeNull()
    })
  })

  describe('direct navigateCard and switchCollection (EX-7, EX-8, D1, D4, D12, D22)', () => {
    it('jumps directly to a Sound Card in the active Collection and autoplays its phoneme', () => {
      const entered = enterApp(initialSession(), vowels)
      if (!entered.ok) throw new Error('expected active session')

      expect(navigateCard(entered.value.session, vowels, { kind: 'card', id: SoundCardId('o') })).toEqual({
        ok: true,
        value: {
          session: { ...entered.value.session, index: 3 },
          effect: { kind: 'play', clip: 'o', clipKind: 'phoneme' },
        },
      })
    })

    it('refuses direct navigation to a Sound Card outside the active Collection', () => {
      const entered = enterApp(initialSession(), vowels)
      if (!entered.ok) throw new Error('expected active session')

      expect(navigateCard(entered.value.session, vowels, { kind: 'card', id: SoundCardId('m') })).toEqual({
        ok: false,
        error: 'Sound Card "m" is not in collection "Las vocales"',
      })
    })

    it('refuses switching Collection before enterApp', () => {
      expect(switchCollection(initialSession(), consonants)).toEqual({
        ok: false,
        error: 'enter the app before interacting with Sound Cards',
      })
    })

    it('switches Collection, resets index to 0, and autoplays card 1 phoneme when unmuted', () => {
      const entered = enterApp(initialSession(), vowels)
      if (!entered.ok || entered.value.session.screen !== 'active') throw new Error('expected active session')
      const onO = { ...entered.value.session, index: 3 }

      expect(switchCollection(onO, consonants)).toEqual({
        ok: true,
        value: {
          session: { ...onO, collectionId: 'consonants', index: 0 },
          effect: { kind: 'play', clip: 'm', clipKind: 'phoneme' },
        },
      })
    })

    it('switches Collection silently (stop effect) when muted', () => {
      const entered = enterApp(initialSession(), vowels)
      if (!entered.ok || entered.value.session.screen !== 'active') throw new Error('expected active session')
      const mutedSession = { ...entered.value.session, muted: true }

      expect(switchCollection(mutedSession, consonants)).toEqual({
        ok: true,
        value: {
          session: { ...mutedSession, collectionId: 'consonants', index: 0 },
          effect: { kind: 'stop' },
        },
      })
    })
  })

  describe('toggleMute, direct-tap auto-unmute, and preferences (EX-9, EX-12, D3, D11, D12, D17, I1, I3)', () => {
    it('refuses toggleMute before enterApp', () => {
      expect(toggleMute(initialSession())).toEqual({
        ok: false,
        error: 'enter the app before interacting with Sound Cards',
      })
    })

    it('muting stops active playback and unmuting stays silent until next action', () => {
      const entered = enterApp(initialSession(), vowels)
      if (!entered.ok || entered.value.session.screen !== 'active') throw new Error('expected active session')

      const muted = toggleMute(entered.value.session)
      expect(muted).toEqual({
        ok: true,
        value: {
          session: { ...entered.value.session, muted: true },
          effect: { kind: 'stop' },
        },
      })
      if (!muted.ok) return

      expect(toggleMute(muted.value.session)).toEqual({
        ok: true,
        value: {
          session: { ...entered.value.session, muted: false },
          effect: { kind: 'none' },
        },
      })
    })

    it('directly playing a phoneme or word while muted automatically unmutes the Session', () => {
      const entered = enterApp(initialSession(), vowels)
      if (!entered.ok || entered.value.session.screen !== 'active') throw new Error('expected active session')
      const mutedSession = { ...entered.value.session, muted: true }

      expect(playPhoneme(mutedSession, cardA)).toEqual({
        ok: true,
        value: {
          session: { ...mutedSession, muted: false },
          effect: { kind: 'play', clip: 'a', clipKind: 'phoneme' },
        },
      })

      expect(playWord(mutedSession, primaryExampleWord(cardA))).toEqual({
        ok: true,
        value: {
          session: { ...mutedSession, muted: false },
          effect: { kind: 'play', clip: 'abeja', clipKind: 'word' },
        },
      })
    })

    it('persists letterCase under abecedario-letter-case and falls back silently to lower when blocked', () => {
      expect(LETTER_CASE_STORAGE_KEY).toBe('abecedario-letter-case')
      const storage = createLocalStorageMock()
      expect(readLetterCasePreference(storage)).toBe('lower')

      expect(storage.setItem(LETTER_CASE_STORAGE_KEY, 'upper')).toEqual({ ok: true, value: undefined })
      expect(readLetterCasePreference(storage)).toBe('upper')
      expect(storage.getItem('abecedario-letter-case')).toEqual({ ok: true, value: 'upper' })
      expect(storage.getItem('semilla-letter-case')).toEqual({ ok: true, value: null })

      storage.block()
      expect(readLetterCasePreference(storage)).toBe('lower')
      expect(storage.setItem(LETTER_CASE_STORAGE_KEY, 'lower').ok).toBe(false)
    })
  })

  describe('Activity guards in pure domain verbs (D5, D21, D34, D37)', () => {
    it('refuses playWord and step navigateCard while Activity is listen, and switches to explore on direct card jump', () => {
      const entered = enterApp(initialSession(), vowels)
      if (!entered.ok || entered.value.session.screen !== 'active') throw new Error('expected active session')
      const listenSession = { ...entered.value.session, activity: 'listen' as const }

      expect(playWord(listenSession, primaryExampleWord(cardA))).toEqual({
        ok: false,
        error: 'switch to explore activity before playing a Sound Card word',
      })
      expect(navigateCard(listenSession, vowels, 'next')).toEqual({
        ok: false,
        error: 'switch to explore activity before navigating cards',
      })
      expect(navigateCard(listenSession, vowels, 'previous')).toEqual({
        ok: false,
        error: 'switch to explore activity before navigating cards',
      })

      expect(navigateCard(listenSession, vowels, { kind: 'card', id: SoundCardId('e') })).toEqual({
        ok: true,
        value: {
          session: { ...listenSession, activity: 'explore', index: 1, wordIndex: 0 },
          effect: { kind: 'play', clip: 'e', clipKind: 'phoneme' },
        },
      })
    })
  })

  describe('Example Words & Word Position (Slice 05 — EX-13, EX-14, EX-15, D41-D47)', () => {
    const aExamples: readonly [ExampleWord, ...ExampleWord[]] = [
      { word: 'abeja', wordClip: 'abeja', image: 'abeja' },
      { word: 'avión', wordClip: 'avion', image: 'avion' },
      { word: 'árbol', wordClip: 'arbol', image: 'arbol' },
    ]
    const eExamples: readonly [ExampleWord, ...ExampleWord[]] = [
      { word: 'elefante', wordClip: 'elefante', image: 'elefante' },
      { word: 'estrella', wordClip: 'estrella', image: 'estrella' },
    ]
    const multiCollection: Collection = {
      id: 'vowels',
      label: 'Las vocales',
      cards: [
        { ...vowels.cards[0]!, examples: aExamples },
        { ...vowels.cards[1]!, examples: eExamples },
      ],
    }

    it('turns pages forward through each Example Word before crossing to the next Sound Card and wrapping (EX-13, D41, D42)', () => {
      const entered = enterApp(initialSession(), multiCollection)
      if (!entered.ok) throw new Error('expected active session')

      expect(wordPosition(initialSession(), multiCollection)).toBeNull()
      expect(wordPosition(entered.value.session, multiCollection)).toEqual({ current: 1, total: 3 })

      const step2 = navigateCard(entered.value.session, multiCollection, 'next')
      expect(step2).toEqual({
        ok: true,
        value: {
          session: { ...entered.value.session, index: 0, wordIndex: 1 },
          effect: { kind: 'play', clip: 'a', clipKind: 'phoneme' },
        },
      })
      if (!step2.ok || step2.value.session.screen !== 'active') return
      expect(wordPosition(step2.value.session, multiCollection)).toEqual({ current: 2, total: 3 })
      const ex2 = activeExampleWord(multiCollection.cards[0]!, step2.value.session.wordIndex)
      expect(displayedWord(ex2, 'upper')).toBe('AVIÓN')
      expect(playWord(step2.value.session, ex2)).toEqual({
        ok: true,
        value: {
          session: step2.value.session,
          effect: { kind: 'play', clip: 'avion', clipKind: 'word' },
        },
      })

      const step3 = navigateCard(step2.value.session, multiCollection, 'next')
      if (!step3.ok) throw new Error('expected step3')
      expect(wordPosition(step3.value.session, multiCollection)).toEqual({ current: 3, total: 3 })

      const step4 = navigateCard(step3.value.session, multiCollection, 'next')
      expect(step4).toEqual({
        ok: true,
        value: {
          session: { ...step3.value.session, index: 1, wordIndex: 0 },
          effect: { kind: 'play', clip: 'e', clipKind: 'phoneme' },
        },
      })
      if (!step4.ok) return
      expect(wordPosition(step4.value.session, multiCollection)).toEqual({ current: 1, total: 2 })

      const step5 = navigateCard(step4.value.session, multiCollection, 'next')
      if (!step5.ok) throw new Error('expected step5')
      expect(wordPosition(step5.value.session, multiCollection)).toEqual({ current: 2, total: 2 })

      const wrapped = navigateCard(step5.value.session, multiCollection, 'next')
      expect(wrapped).toEqual({
        ok: true,
        value: {
          session: { ...step5.value.session, index: 0, wordIndex: 0 },
          effect: { kind: 'play', clip: 'a', clipKind: 'phoneme' },
        },
      })
    })

    it('turns pages backward with picture-book continuity and wraps to the last Example Word of the last card (EX-14, D45)', () => {
      const entered = enterApp(initialSession(), multiCollection)
      if (!entered.ok || entered.value.session.screen !== 'active') throw new Error('expected active session')

      const backWrap = navigateCard(entered.value.session, multiCollection, 'previous')
      expect(backWrap).toEqual({
        ok: true,
        value: {
          session: { ...entered.value.session, index: 1, wordIndex: 1 },
          effect: { kind: 'play', clip: 'e', clipKind: 'phoneme' },
        },
      })
      if (!backWrap.ok) return

      const backToE1 = navigateCard(backWrap.value.session, multiCollection, 'previous')
      if (!backToE1.ok) throw new Error('expected backToE1')
      expect(wordPosition(backToE1.value.session, multiCollection)).toEqual({ current: 1, total: 2 })

      const backToA3 = navigateCard(backToE1.value.session, multiCollection, 'previous')
      expect(backToA3).toEqual({
        ok: true,
        value: {
          session: { ...backToE1.value.session, index: 0, wordIndex: 2 },
          effect: { kind: 'play', clip: 'a', clipKind: 'phoneme' },
        },
      })
    })

    it('resets wordIndex to 0 on direct card jump and switchCollection (EX-15, D46)', () => {
      const entered = enterApp(initialSession(), multiCollection)
      if (!entered.ok || entered.value.session.screen !== 'active') throw new Error('expected active session')
      const onAWord2 = { ...entered.value.session, index: 0, wordIndex: 1 }

      const jumped = navigateCard(onAWord2, multiCollection, { kind: 'card', id: SoundCardId('e') })
      expect(jumped).toEqual({
        ok: true,
        value: {
          session: { ...onAWord2, index: 1, wordIndex: 0 },
          effect: { kind: 'play', clip: 'e', clipKind: 'phoneme' },
        },
      })

      const switched = switchCollection(onAWord2, consonants)
      expect(switched).toEqual({
        ok: true,
        value: {
          session: { ...onAWord2, collectionId: 'consonants', index: 0, wordIndex: 0 },
          effect: { kind: 'play', clip: 'm', clipKind: 'phoneme' },
        },
      })
    })
  })
})
