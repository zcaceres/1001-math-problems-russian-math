import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import d48Words from '../../scripts/audio-sources/d48-words.json'
import recordingChecksums from '../../scripts/audio-sources/recording-checksums.json'
import recording from '../../scripts/audio-sources/recording.json'
import { COLLECTION_IDS, getCollection, SOUND_CARDS } from './nouns.ts'
import { displayedSymbol } from './queries.ts'

describe('Sound Card catalog and audio provenance (D1, D4, D8, D41, D48, I2)', () => {
  it('starts with five vowels and introduces four simple consonants separately', () => {
    expect(getCollection('vowels').cards.map((card) => card.symbol)).toEqual(['a', 'e', 'i', 'o', 'u'])
    expect(getCollection('consonants').cards.map((card) => card.symbol)).toEqual(['m', 'p', 's', 'l'])
  })

  it('ships the exact D48 84-word Example Word catalog with unique slugs (D41, D48)', () => {
    const countsByLetter = Object.fromEntries(
      SOUND_CARDS.map((card) => [card.symbol, card.examples.length]),
    )
    expect(countsByLetter).toEqual(d48Words.countsByLetter)

    const allExamples = SOUND_CARDS.flatMap((card) => card.examples)
    expect(allExamples).toHaveLength(84)
    expect(new Set(allExamples.map((example) => example.wordClip)).size).toBe(84)
    expect(new Set(allExamples.map((example) => example.image)).size).toBe(84)

    for (const card of SOUND_CARDS) {
      const expectedNew = d48Words.newWords.filter((entry) => entry.letter === card.symbol)
      expect(card.examples.slice(1)).toEqual(
        expectedNew.map((entry) => ({
          word: entry.text,
          wordClip: entry.id,
          image: entry.id,
        })),
      )
    }
  })

  it('uses unique Sound Cards and matching initial sounds across every Example Word', () => {
    expect(new Set(SOUND_CARDS.map((card) => card.id)).size).toBe(SOUND_CARDS.length)
    for (const card of SOUND_CARDS) {
      expect(card.examples.length).toBeGreaterThanOrEqual(1)
      for (const example of card.examples) {
        const normalized = example.word.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        expect(normalized.startsWith(card.symbol)).toBe(true)
      }
    }
  })

  it('has no missing or duplicate collection entries', () => {
    for (const id of COLLECTION_IDS) {
      const collection = getCollection(id)
      expect(collection.cards.length).toBeGreaterThanOrEqual(2)
      expect(new Set(collection.cards.map((card) => card.id)).size).toBe(collection.cards.length)
    }
  })

  it('ships all illustrations, phoneme clips, and word clips as local files', () => {
    for (const card of SOUND_CARDS) {
      const phonemeFile = resolve(`public/audio/${card.phonemeClip}.mp3`)
      expect(existsSync(phonemeFile), phonemeFile).toBe(true)
      expect(readFileSync(phonemeFile).byteLength).toBeGreaterThan(500)
      for (const example of card.examples) {
        expect(existsSync(resolve(`public/images/${example.image}.svg`))).toBe(true)
        const wordFile = resolve(`public/audio/${example.wordClip}.mp3`)
        expect(existsSync(wordFile), wordFile).toBe(true)
        expect(readFileSync(wordFile).byteLength).toBeGreaterThan(500)
      }
    }
  })

  it('changes Displayed Symbol case without changing the phoneme clip', () => {
    const card = SOUND_CARDS[0]!
    expect(displayedSymbol(card, 'lower')).toBe('a')
    expect(displayedSymbol(card, 'upper')).toBe('A')
    expect(card.phonemeClip).toBe('a')
  })

  it('pins every audio file to a human recording and its cut recipe (D8, I2)', () => {
    const ids = SOUND_CARDS.flatMap((card) => [
      card.phonemeClip,
      ...card.examples.map((example) => example.wordClip),
    ]).sort()
    const sources = recording.sources as Record<
      string,
      { sha256: string; kind: string; decodedDurationSeconds: number }
    >
    for (const source of Object.values(sources)) {
      expect(source.kind).toBe('human-recording')
      expect(source.sha256).toMatch(/^[a-f0-9]{64}$/)
    }
    expect(recording.clips.map((clip) => clip.id).sort()).toEqual(ids)
    expect(Object.keys(recordingChecksums.clips).sort()).toEqual(ids)
    expect(recordingChecksums.sourcesSha256).toEqual(
      Object.fromEntries(Object.entries(sources).map(([key, source]) => [key, source.sha256])),
    )
    const cuts = new Map(recording.clips.map((clip) => [clip.id, clip]))
    for (const card of SOUND_CARDS) {
      expect(cuts.get(card.phonemeClip)?.kind).toBe('letter')
      for (const example of card.examples) {
        expect(cuts.get(example.wordClip)).toMatchObject({ kind: 'word', text: example.word })
      }
    }
    const recipe = readFileSync(resolve('scripts/audio-sources/recording.json'))
    expect(recordingChecksums.recipeSha256).toBe(createHash('sha256').update(recipe).digest('hex'))
    const fingerprints = new Map(Object.entries(recordingChecksums.clips))
    const previousEndBySource = new Map<string, number>()
    for (const clip of recording.clips) {
      const source = sources[clip.source]
      expect(source).toBeDefined()
      const encoded = fingerprints.get(clip.id)!
      const file = readFileSync(resolve(`public/audio/${clip.id}.mp3`))
      expect(createHash('sha256').update(file).digest('hex')).toBe(encoded.sha256)
      const previousEnd = previousEndBySource.get(clip.source) ?? 0
      expect(clip.start).toBeGreaterThanOrEqual(0)
      expect(clip.start).toBeGreaterThanOrEqual(previousEnd)
      expect(clip.end).toBeGreaterThan(clip.start)
      expect(clip.end).toBeLessThanOrEqual(source.decodedDurationSeconds)
      expect(encoded.durationSeconds).toBeCloseTo(clip.end - clip.start, 2)
      expect(encoded.peakDbfs).toBeGreaterThanOrEqual(-10)
      expect(encoded.peakDbfs).toBeLessThanOrEqual(-3)
      previousEndBySource.set(clip.source, clip.end)
    }
  })

  it('uses isolated human-recorded phonemes for consonants rather than letter names (D1, D8)', () => {
    expect(recording.letterPlayback).toBe('phonemes')
    const phonemes = Object.fromEntries(
      recording.clips.filter((clip) => clip.kind === 'letter').map((clip) => [clip.id, clip.text]),
    )
    expect(phonemes).toMatchObject({ m: 'mmm', p: 'p', s: 'sss', l: 'lll' })
    for (const card of getCollection('consonants').cards) {
      const clip = recording.clips.find((candidate) => candidate.id === card.phonemeClip)!
      expect(clip.source).toBe('consonants')
      expect(clip.end - clip.start).toBeGreaterThan(0.2)
    }
  })
})
