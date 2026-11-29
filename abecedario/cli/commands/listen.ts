import { activeExampleWord, getCollection, primaryExampleWord, SoundCardId } from '../../src/explore/nouns.ts'
import { cardPosition, displayedSymbol, displayedWord, playbackStatus } from '../../src/explore/queries.ts'
import type { Activity } from '../../src/listen/nouns.ts'
import { chooseCard, startRound, switchActivity } from '../../src/listen/verbs.ts'
import { err, ok } from '../../src/shared/types.ts'
import type { Command } from '../command.ts'
import { applyPlaybackEffect } from '../effects.ts'
import { currentLetterCase } from '../world.ts'

const SWITCH_USAGE = 'switch-activity <explore|listen>'
const CHOOSE_USAGE = 'choose-card <card-id>'

export const switchActivityCommand: Command = {
  kind: 'domain',
  usage: SWITCH_USAGE,
  summary: 'switch the active Activity between explore and listen',
  run: async ([rawActivity, extra], world) => {
    if ((rawActivity !== 'explore' && rawActivity !== 'listen') || extra !== undefined) {
      return err(`usage: ${SWITCH_USAGE}`)
    }
    const nextActivity: Activity = rawActivity
    const collectionId = world.session.screen === 'active' ? world.session.collectionId : 'vowels'
    const collection = getCollection(collectionId)
    const result = switchActivity(world.session, nextActivity, collection, world.rng.next)
    if (!result.ok) return err(result.error)
    if (result.value.activity === 'unchanged') {
      return ok([`activity already ${nextActivity}`])
    }

    const lines = applyPlaybackEffect({ kind: 'stop' }, world, { reportIdle: false })
    world.session = result.value.session

    const letterCase = currentLetterCase(world)
    if (result.value.activity === 'listen') {
      world.listeningRound = result.value.round
      const first = displayedSymbol(result.value.round.choices[0], letterCase)
      const second = displayedSymbol(result.value.round.choices[1], letterCase)
      const targetSymbol = displayedSymbol(result.value.round.target, letterCase)
      lines.push(
        `started listen: ${collection.label} | choices: ${first}, ${second} | target: ${targetSymbol} | state: ${result.value.round.answer}`,
      )
      if (result.value.effect.kind === 'play') {
        lines.push(...applyPlaybackEffect(result.value.effect, world, { reportIdle: false }))
      }
      return ok(lines)
    }

    world.listeningRound = null
    const activeCard =
      world.session.screen === 'active'
        ? (collection.cards[world.session.index] ?? collection.cards[0])
        : collection.cards[0]
    const pos = cardPosition(world.session, collection)
    if (activeCard === undefined || pos === null) return err('current Sound Card is unavailable')
    const activeWordIndex = world.session.screen === 'active' ? world.session.wordIndex : 0
    const symbol = displayedSymbol(activeCard, letterCase)
    const word = displayedWord(activeExampleWord(activeCard, activeWordIndex), letterCase)
    lines.push(`returned explore: ${collection.label} ${pos.current}/${pos.total} (${symbol} — ${word})`)
    if (result.value.effect.kind === 'play') {
      lines.push(...applyPlaybackEffect(result.value.effect, world, { reportIdle: false }))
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
    const collectionId = world.session.screen === 'active' ? world.session.collectionId : 'vowels'
    const collection = getCollection(collectionId)
    const result = startRound(world.session, world.listeningRound, collection, world.rng.next)
    if (!result.ok) return err(result.error)

    const lines = applyPlaybackEffect({ kind: 'stop' }, world, { reportIdle: false })
    world.session = result.value.session
    world.listeningRound = result.value.round
    const letterCase = currentLetterCase(world)
    const first = displayedSymbol(result.value.round.choices[0], letterCase)
    const second = displayedSymbol(result.value.round.choices[1], letterCase)
    const targetSymbol = displayedSymbol(result.value.round.target, letterCase)
    lines.push(
      `started listen: ${collection.label} | choices: ${first}, ${second} | target: ${targetSymbol} | state: ${result.value.round.answer}`,
    )
    if (result.value.effect.kind === 'play') {
      lines.push(...applyPlaybackEffect(result.value.effect, world, { reportIdle: false }))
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
    const wasMuted = world.session.screen === 'active' && world.session.muted
    const result = chooseCard(world.session, world.listeningRound, SoundCardId(rawId))
    if (!result.ok) return err(result.error)

    const outcome = result.value
    world.session = outcome.session
    world.listeningRound = outcome.round
    const letterCase = currentLetterCase(world)
    const primary = primaryExampleWord(outcome.card)
    const symbol = displayedSymbol(outcome.card, letterCase)
    const word = displayedWord(primary, letterCase)
    const lines: string[] = []
    if (wasMuted && world.session.screen === 'active' && !world.session.muted) lines.push('unmuted')

    switch (outcome.kind) {
      case 'again':
        lines.push(`answer: again (${symbol})`)
        break
      case 'found':
        lines.push(`answer: found (${symbol} — ${word})`)
        break
      case 'replay-word':
        lines.push(`replaying word: ${primary.wordClip}.mp3`)
        break
      case 'ignored':
        lines.push('ignored: distractor already settled')
        break
      default:
        return outcome.kind satisfies never
    }
    lines.push(...applyPlaybackEffect(outcome.effect, world, { reportIdle: false }))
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
    if (world.session.screen === 'opening') {
      return ok([`opening screen (audio ${audioState.unlocked ? 'unlocked' : 'locked'})`])
    }
    if (world.session.activity !== 'listen' || world.listeningRound === null) {
      return ok(['activity: explore (no active Listening Round)'])
    }
    const collection = getCollection(world.session.collectionId)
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
