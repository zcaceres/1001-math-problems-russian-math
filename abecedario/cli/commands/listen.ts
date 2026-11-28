import {
  getSoundCardCollection,
  SoundCardId,
  type PlaybackEffect,
} from '../../src/explore/nouns.ts'
import { cardPosition, displayedSymbol, displayedWord, playbackStatus } from '../../src/explore/queries.ts'
import type { Activity } from '../../src/listen/nouns.ts'
import { chooseCard, startRound, switchActivity } from '../../src/listen/verbs.ts'
import { err, ok } from '../../src/shared/types.ts'
import type { Command } from '../command.ts'
import { currentLetterCase, type World } from '../world.ts'

const SWITCH_USAGE = 'switch-activity <explore|listen>'
const CHOOSE_USAGE = 'choose-card <card-id>'

const applyPlayback = (effect: PlaybackEffect, world: World): string[] => {
  switch (effect.kind) {
    case 'none':
      return []
    case 'stop': {
      const { stoppedClip } = world.audio.stop()
      return stoppedClip === null ? [] : [`stopped: ${stoppedClip}.mp3`]
    }
    case 'play': {
      const { stoppedClip, status } = world.audio.play(effect.clip)
      const lines: string[] = []
      if (stoppedClip !== null) lines.push(`stopped: ${stoppedClip}.mp3`)
      if (status === 'unavailable') {
        lines.push(`audio unavailable: ${effect.clip}.mp3`)
      } else {
        lines.push(`playing ${effect.clipKind}: ${effect.clip}.mp3`)
      }
      return lines
    }
    default:
      return effect satisfies never
  }
}

export const switchActivityCommand: Command = {
  kind: 'domain',
  usage: SWITCH_USAGE,
  summary: 'switch the active Activity between explore and listen',
  run: async ([rawActivity, extra], world) => {
    if ((rawActivity !== 'explore' && rawActivity !== 'listen') || extra !== undefined) {
      return err(`usage: ${SWITCH_USAGE}`)
    }
    const nextActivity: Activity = rawActivity
    const collectionId = world.exploreSession.screen === 'active' ? world.exploreSession.collectionId : 'vowels'
    const collection = getSoundCardCollection(collectionId)
    const result = switchActivity(world.exploreSession, nextActivity, collection, world.rng.next)
    if (!result.ok) return err(result.error)

    const { stoppedClip } = world.audio.stop()
    const lines: string[] = []
    if (stoppedClip !== null) lines.push(`stopped: ${stoppedClip}.mp3`)

    const letterCase = currentLetterCase(world)
    if (result.value.activity === 'listen') {
      world.activity = 'listen'
      world.listeningRound = result.value.round
      const first = displayedSymbol(result.value.round.choices[0], letterCase)
      const second = displayedSymbol(result.value.round.choices[1], letterCase)
      const targetSymbol = displayedSymbol(result.value.round.target, letterCase)
      lines.push(
        `started listen: ${collection.label} | choices: ${first}, ${second} | target: ${targetSymbol} | state: ${result.value.round.answer}`,
      )
      if (result.value.effect.kind === 'play') {
        lines.push(...applyPlayback(result.value.effect, world))
      }
      return ok(lines)
    }

    world.activity = 'explore'
    const activeCard =
      world.exploreSession.screen === 'active'
        ? (collection.cards[world.exploreSession.index] ?? collection.cards[0])
        : collection.cards[0]
    const pos = cardPosition(world.exploreSession, collection)
    if (activeCard === undefined || pos === null) return err('current Sound Card is unavailable')
    const symbol = displayedSymbol(activeCard, letterCase)
    const word = displayedWord(activeCard, letterCase)
    lines.push(`returned explore: ${collection.label} ${pos.current}/${pos.total} (${symbol} — ${word})`)
    if (result.value.effect.kind === 'play') {
      lines.push(...applyPlayback(result.value.effect, world))
    }
    return ok(lines)
  },
}

export const startRoundCommand: Command = {
  kind: 'domain',
  usage: 'start-round',
  summary: 'start a new non-repeating Listening Round after finding the current match',
  run: async (args, world) => {
    if (args.length > 0) return err('usage: start-round')
    const collectionId = world.exploreSession.screen === 'active' ? world.exploreSession.collectionId : 'vowels'
    const collection = getSoundCardCollection(collectionId)
    const result = startRound(
      world.exploreSession,
      world.activity,
      world.listeningRound,
      collection,
      world.rng.next,
    )
    if (!result.ok) return err(result.error)

    const { stoppedClip } = world.audio.stop()
    const lines: string[] = []
    if (stoppedClip !== null) lines.push(`stopped: ${stoppedClip}.mp3`)

    world.listeningRound = result.value.round
    const letterCase = currentLetterCase(world)
    const first = displayedSymbol(result.value.round.choices[0], letterCase)
    const second = displayedSymbol(result.value.round.choices[1], letterCase)
    const targetSymbol = displayedSymbol(result.value.round.target, letterCase)
    lines.push(
      `started listen: ${collection.label} | choices: ${first}, ${second} | target: ${targetSymbol} | state: ${result.value.round.answer}`,
    )
    if (result.value.effect.kind === 'play') {
      lines.push(...applyPlayback(result.value.effect, world))
    }
    return ok(lines)
  },
}

export const chooseCardCommand: Command = {
  kind: 'domain',
  usage: CHOOSE_USAGE,
  summary: 'choose one of the two Sound Cards in the active Listening Round',
  run: async ([rawId, extra], world) => {
    if (rawId === undefined || extra !== undefined) return err(`usage: ${CHOOSE_USAGE}`)
    const wasMuted = world.exploreSession.screen === 'active' && world.exploreSession.muted
    const result = chooseCard(
      world.exploreSession,
      world.activity,
      world.listeningRound,
      SoundCardId(rawId),
    )
    if (!result.ok) return err(result.error)

    const outcome = result.value
    world.listeningRound = outcome.round
    if (world.exploreSession.screen === 'active') {
      world.exploreSession = { ...world.exploreSession, muted: outcome.muted }
    }
    const letterCase = currentLetterCase(world)
    const symbol = displayedSymbol(outcome.card, letterCase)
    const word = displayedWord(outcome.card, letterCase)
    const lines: string[] = []
    if (wasMuted && !outcome.muted) lines.push('unmuted')

    switch (outcome.kind) {
      case 'again':
        lines.push(`answer: again (${symbol})`)
        break
      case 'found':
        lines.push(`answer: found (${symbol} — ${word})`)
        break
      case 'replay-word':
        lines.push(`replaying word: ${outcome.card.wordClip}.mp3`)
        break
      case 'ignored':
        lines.push('ignored: distractor already settled')
        break
      default:
        return outcome.kind satisfies never
    }
    lines.push(...applyPlayback(outcome.effect, world))
    return ok(lines)
  },
}

export const roundStatusCommand: Command = {
  kind: 'domain',
  usage: 'round-status',
  summary: 'show active Listening Round choices, target, answer state, and Playback Status',
  run: async (args, world) => {
    if (args.length > 0) return err('usage: round-status')
    const audioState = world.audio.state()
    if (world.exploreSession.screen === 'opening') {
      return ok([`opening screen (audio ${audioState.unlocked ? 'unlocked' : 'locked'})`])
    }
    if (world.activity !== 'listen' || world.listeningRound === null) {
      return ok(['activity: explore (no active Listening Round)'])
    }
    const collection = getSoundCardCollection(world.exploreSession.collectionId)
    const letterCase = currentLetterCase(world)
    const first = displayedSymbol(world.listeningRound.choices[0], letterCase)
    const second = displayedSymbol(world.listeningRound.choices[1], letterCase)
    const targetSymbol = displayedSymbol(world.listeningRound.target, letterCase)
    const status = playbackStatus(audioState)
    const clipSuffix = audioState.currentClip === null ? '' : ` (${audioState.currentClip}.mp3)`
    return ok([
      `${collection.label} | choices: ${first}, ${second} | target: ${targetSymbol} | state: ${world.listeningRound.answer} | audio: ${status}${clipSuffix}`,
    ])
  },
}
