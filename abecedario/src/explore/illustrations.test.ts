import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import d48Words from '../../scripts/audio-sources/d48-words.json'
import { SOUND_CARDS } from './nouns.ts'

describe('D48 Example Word SVG illustrations (84 total: 9 primary + 75 new)', () => {
  const allEntries = [
    ...SOUND_CARDS.map((card) => ({
      id: card.examples[0].image,
      letter: card.symbol,
      text: card.examples[0].word,
    })),
    ...d48Words.newWords,
  ]

  it('matches the exact D48 per-letter counts (84 Example Words total)', () => {
    expect(allEntries).toHaveLength(84)
    expect(new Set(allEntries.map((entry) => entry.id)).size).toBe(84)

    const counts = new Map<string, number>()
    for (const entry of allEntries) {
      counts.set(entry.letter, (counts.get(entry.letter) ?? 0) + 1)
    }
    expect(Object.fromEntries(counts)).toEqual(d48Words.countsByLetter)
  })

  it('matches every word to its Sound Card initial letter (accent-normalized)', () => {
    for (const entry of allEntries) {
      const normalized = entry.text.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      expect(normalized.startsWith(entry.letter), `${entry.text} should start with ${entry.letter}`).toBe(true)
    }
  })

  it('ships a valid, self-contained calm paper-grain SVG for every D48 Example Word', () => {
    for (const entry of allEntries) {
      const file = resolve(`public/images/${entry.id}.svg`)
      expect(existsSync(file), file).toBe(true)
      const svg = readFileSync(file, 'utf8')
      expect(svg, file).toContain('viewBox="0 0 320 280"')
      expect(svg, file).toContain('id="paper"')
      expect(svg, file).not.toMatch(/<text\b/i)
      expect(svg, file).not.toMatch(/<script\b/i)
      expect(svg, file).not.toMatch(/https?:\/\/(?!www\.w3\.org\/2000\/svg)/i)
    }
  })
})
