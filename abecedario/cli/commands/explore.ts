import {
  activeExampleWord,
  getCollection,
  primaryExampleWord,
  SoundCardId,
  type CollectionId,
  type ExampleWord,
  type NavigateDirection,
  type NavigateTarget,
  type SoundCard,
} from '../../src/explore/nouns.ts'
import {
  cardPosition,
  displayedSymbol,
  displayedWord,
  playbackStatus,
  wordPosition,
} from '../../src/explore/queries.ts'
import { parseSwipeGesture } from '../../src/explore/swipe.ts'
import {
  enterApp,
  navigateCard,
  playPhoneme,
  playWord,
  stopAudio,
  switchCollection,
  toggleMute,
} from '../../src/explore/verbs.ts'
import { playPhoneme as playListenPhoneme, startRound } from '../../src/listen/verbs.ts'
import { err, ok, type Result } from '../../src/shared/types.ts'
import type { Command } from '../command.ts'
import { applyPlaybackEffect } from '../effects.ts'
import { currentLetterCase, type World } from '../world.ts'

const requireNoArgs = (args: readonly string[], usage: string): Result<void, string> =>
  args.length === 0 ? ok(undefined) : err(`usage: ${usage}`)

const currentCard = (world: World): SoundCard | undefined => {
  if (world.session.screen !== 'active') return undefined
  return getCollection(world.session.collectionId).cards[world.session.index]
}

const currentExampleWord = (world: World): ExampleWord | undefined => {
  if (world.session.screen !== 'active') return undefined
  const card = currentCard(world)
  return card === undefined ? undefined : activeExampleWord(card, world.session.wordIndex)
}

export const enterAppCommand: Command = {
  kind: 'domain',
  usage: 'enter-app',
  summary: 'activate the opening screen, unlock Browser Audio, and enter Explorar',
  run: async (args, world) => {
    const parsed = requireNoArgs(args, 'enter-app')
    if (!parsed.ok) return parsed
    const collection = getCollection('vowels')
    const result = enterApp(world.session, collection)
    if (!result.ok) return err(result.error)
    const firstCard = collection.cards[0]
    if (firstCard === undefined) return err('collection must contain at least one Sound Card')
    world.audio.unlock()
    world.session = result.value.session
    const letterCase = currentLetterCase(world)
    const pos = cardPosition(world.session, collection)
    const symbol = displayedSymbol(firstCard, letterCase)
    const word = displayedWord(primaryExampleWord(firstCard), letterCase)
    return ok([
      `entered explore: ${collection.label} ${pos?.current ?? 1}/${pos?.total ?? collection.cards.length} (${symbol} — ${word})`,
      ...applyPlaybackEffect(result.value.effect, world),
    ])
  },
}

export const playPhonemeCommand: Command = {
  kind: 'domain',
  usage: 'play-phoneme',
  summary: 'play the current Sound Card phoneme clip (or replay target phoneme in listen)',
  run: async (args, world) => {
    const parsed = requireNoArgs(args, 'play-phoneme')
    if (!parsed.ok) return parsed
    if (world.session.screen === 'active' && world.session.activity === 'listen') {
      const wasMuted = world.session.muted
      const result = playListenPhoneme(world.session, world.listeningRound)
      if (!result.ok) return err(result.error)
      world.session = result.value.session
      const prefix = wasMuted && world.session.screen === 'active' && !world.session.muted ? ['unmuted'] : []
      return ok([...prefix, ...applyPlaybackEffect(result.value.effect, world)])
    }
    const fallbackCard = getCollection('vowels').cards[0]
    const card = currentCard(world) ?? fallbackCard
    if (card === undefined) return err('collection must contain at least one Sound Card')
    const wasMuted = world.session.screen === 'active' && world.session.muted
    const result = playPhoneme(world.session, card)
    if (!result.ok) return err(result.error)
    world.session = result.value.session
    const prefix = wasMuted && world.session.screen === 'active' && !world.session.muted ? ['unmuted'] : []
    return ok([...prefix, ...applyPlaybackEffect(result.value.effect, world)])
  },
}

export const playWordCommand: Command = {
  kind: 'domain',
  usage: 'play-word',
  summary: 'play the current Sound Card active Example Word clip',
  run: async (args, world) => {
    const parsed = requireNoArgs(args, 'play-word')
    if (!parsed.ok) return parsed
    const fallbackCard = getCollection('vowels').cards[0]
    const example =
      currentExampleWord(world) ?? (fallbackCard === undefined ? undefined : primaryExampleWord(fallbackCard))
    if (example === undefined) return err('collection must contain at least one Sound Card')
    const wasMuted = world.session.screen === 'active' && world.session.muted
    const result = playWord(world.session, example)
    if (!result.ok) return err(result.error)
    world.session = result.value.session
    const prefix = wasMuted && world.session.screen === 'active' && !world.session.muted ? ['unmuted'] : []
    return ok([...prefix, ...applyPlaybackEffect(result.value.effect, world)])
  },
}

export const stopAudioCommand: Command = {
  kind: 'domain',
  usage: 'stop-audio',
  summary: 'immediately stop any currently playing audio clip',
  run: async (args, world) => {
    const parsed = requireNoArgs(args, 'stop-audio')
    if (!parsed.ok) return parsed
    const result = stopAudio(world.session)
    world.session = result.session
    return ok(applyPlaybackEffect(result.effect, world))
  },
}

export const toggleMuteCommand: Command = {
  kind: 'domain',
  usage: 'toggle-mute',
  summary: 'mute or unmute audio output for the current Session',
  run: async (args, world) => {
    const parsed = requireNoArgs(args, 'toggle-mute')
    if (!parsed.ok) return parsed
    const result = toggleMute(world.session)
    if (!result.ok) return err(result.error)
    world.session = result.value.session
    const muted = world.session.screen === 'active' && world.session.muted
    const audioLines = muted ? applyPlaybackEffect(result.value.effect, world, { reportIdle: false }) : []
    return ok([`muted: ${muted}`, ...audioLines])
  },
}

export const displayedSymbolCommand: Command = {
  kind: 'domain',
  usage: 'displayed-symbol',
  summary: 'derive the Displayed Symbol for the current Sound Card and letterCase',
  run: async (args, world) => {
    const parsed = requireNoArgs(args, 'displayed-symbol')
    if (!parsed.ok) return parsed
    const card = currentCard(world)
    if (card === undefined) return ok(['opening screen (no active Sound Card)'])
    return ok([displayedSymbol(card, currentLetterCase(world))])
  },
}

export const displayedWordCommand: Command = {
  kind: 'domain',
  usage: 'displayed-word',
  summary: 'derive the Displayed Word for the active Example Word and letterCase',
  run: async (args, world) => {
    const parsed = requireNoArgs(args, 'displayed-word')
    if (!parsed.ok) return parsed
    const example = currentExampleWord(world)
    if (example === undefined) return ok(['opening screen (no active Sound Card)'])
    return ok([displayedWord(example, currentLetterCase(world))])
  },
}

export const cardPositionCommand: Command = {
  kind: 'domain',
  usage: 'card-position',
  summary: 'derive the 1-based Card Position within the active Collection',
  run: async (args, world) => {
    const parsed = requireNoArgs(args, 'card-position')
    if (!parsed.ok) return parsed
    if (world.session.screen !== 'active') return ok(['opening screen (no active Card Position)'])
    const pos = cardPosition(world.session, getCollection(world.session.collectionId))
    if (pos === null) return ok(['opening screen (no active Card Position)'])
    return ok([`${pos.current}/${pos.total}`])
  },
}

export const wordPositionCommand: Command = {
  kind: 'domain',
  usage: 'word-position',
  summary: 'derive the 1-based Word Position within the current Sound Card',
  run: async (args, world) => {
    const parsed = requireNoArgs(args, 'word-position')
    if (!parsed.ok) return parsed
    if (world.session.screen !== 'active') return ok(['opening screen (no active Word Position)'])
    const pos = wordPosition(world.session, getCollection(world.session.collectionId))
    if (pos === null) return ok(['opening screen (no active Word Position)'])
    return ok([`${pos.current}/${pos.total}`])
  },
}

export const playbackStatusCommand: Command = {
  kind: 'domain',
  usage: 'playback-status',
  summary: 'derive the current Playback Status observed from Browser Audio',
  run: async (args, world) => {
    const parsed = requireNoArgs(args, 'playback-status')
    if (!parsed.ok) return parsed
    return ok([playbackStatus(world.audio.state())])
  },
}

export const cardStatusCommand: Command = {
  kind: 'domain',
  usage: 'card-status',
  summary: 'show current Sound Card, Card Position, Displayed Symbol, Displayed Word, and Playback Status',
  run: async (args, world) => {
    const parsed = requireNoArgs(args, 'card-status')
    if (!parsed.ok) return parsed
    const audioState = world.audio.state()
    if (world.session.screen === 'opening') {
      return ok([`opening screen (audio ${audioState.unlocked ? 'unlocked' : 'locked'})`])
    }
    const collection = getCollection(world.session.collectionId)
    const card = collection.cards[world.session.index]
    const pos = cardPosition(world.session, collection)
    if (card === undefined || pos === null) return err('current Sound Card is unavailable')
    const letterCase = currentLetterCase(world)
    const symbol = displayedSymbol(card, letterCase)
    const word = displayedWord(activeExampleWord(card, world.session.wordIndex), letterCase)
    const status = playbackStatus(audioState)
    const clipSuffix = audioState.currentClip === null ? '' : ` (${audioState.currentClip}.mp3)`
    return ok([`${collection.label} ${pos.current}/${pos.total} | ${symbol} (${word}) | audio: ${status}${clipSuffix}`])
  },
}

const NAVIGATE_USAGE = 'navigate-card <next|previous|to <card-id>|swipe <dx> <dy>>'
const SWITCH_COLLECTION_USAGE = 'switch-collection <vowels|consonants>'

type ParsedNavigate =
  | { readonly kind: 'step'; readonly direction: NavigateDirection }
  | { readonly kind: 'card'; readonly id: SoundCardId }
  | { readonly kind: 'swipe'; readonly dx: number; readonly dy: number }

const parseNavigateArgs = (args: readonly string[]): Result<ParsedNavigate, string> => {
  const [sub, arg1, arg2, extra] = args
  if ((sub === 'next' || sub === 'previous') && arg1 === undefined) {
    return ok({ kind: 'step', direction: sub })
  }
  if (sub === 'to' && arg1 !== undefined && arg2 === undefined) {
    return ok({ kind: 'card', id: SoundCardId(arg1) })
  }
  if (sub === 'swipe' && arg1 !== undefined && arg2 !== undefined && extra === undefined) {
    const dx = Number(arg1)
    const dy = Number(arg2)
    if (Number.isFinite(dx) && Number.isFinite(dy)) {
      return ok({ kind: 'swipe', dx, dy })
    }
  }
  return err(`usage: ${NAVIGATE_USAGE}`)
}

const parseCollectionId = (args: readonly string[]): Result<CollectionId, string> => {
  const [id, extra] = args
  if ((id === 'vowels' || id === 'consonants') && extra === undefined) {
    return ok(id)
  }
  return err(`usage: ${SWITCH_COLLECTION_USAGE}`)
}

export const navigateCardCommand: Command = {
  kind: 'domain',
  usage: NAVIGATE_USAGE,
  summary: 'turn pages to the next/previous Example Word across Sound Cards, jump directly to a card, or test a horizontal swipe',
  run: async (args, world) => {
    const parsed = parseNavigateArgs(args)
    if (!parsed.ok) return parsed

    const collectionId = world.session.screen === 'active' ? world.session.collectionId : 'vowels'
    const collection = getCollection(collectionId)

    let target: NavigateTarget
    const prefix: string[] = []
    if (parsed.value.kind === 'step') {
      target = parsed.value.direction
    } else if (parsed.value.kind === 'card') {
      target = { kind: 'card', id: parsed.value.id }
    } else {
      if (world.session.screen !== 'active' || world.session.activity !== 'explore') {
        const refused = navigateCard(world.session, collection, 'next')
        return refused.ok ? ok([]) : err(refused.error)
      }
      const swipeDirection = parseSwipeGesture(parsed.value.dx, parsed.value.dy)
      if (swipeDirection === null) {
        return ok(['swipe ignored: normal tap'])
      }
      target = swipeDirection
      prefix.push(`swipe: ${swipeDirection} (tap suppressed)`)
    }

    const result = navigateCard(world.session, collection, target)
    if (!result.ok) return err(result.error)
    world.session = result.value.session
    if (parsed.value.kind === 'card') {
      world.listeningRound = null
    }
    const nextCard = currentCard(world)
    const nextExample = currentExampleWord(world)
    const pos = cardPosition(world.session, collection)
    if (nextCard === undefined || nextExample === undefined || pos === null) {
      return err('current Sound Card is unavailable')
    }
    const letterCase = currentLetterCase(world)
    const symbol = displayedSymbol(nextCard, letterCase)
    const word = displayedWord(nextExample, letterCase)
    return ok([
      ...prefix,
      `card: ${collection.label} ${pos.current}/${pos.total} (${symbol} — ${word})`,
      ...applyPlaybackEffect(result.value.effect, world),
    ])
  },
}

export const switchCollectionCommand: Command = {
  kind: 'domain',
  usage: SWITCH_COLLECTION_USAGE,
  summary: 'switch the active Collection, reset Card Position to 1, and autoplay its phoneme',
  run: async (args, world) => {
    const parsed = parseCollectionId(args)
    if (!parsed.ok) return parsed
    const collection = getCollection(parsed.value)
    const result = switchCollection(world.session, collection)
    if (!result.ok) return err(result.error)
    world.session = result.value.session
    const letterCase = currentLetterCase(world)
    if (world.session.screen === 'active' && world.session.activity === 'listen') {
      const started = startRound(world.session, null, collection, world.rng.next)
      if (!started.ok) return err(started.error)
      world.session = started.value.session
      world.listeningRound = started.value.round
      const lines = applyPlaybackEffect({ kind: 'stop' }, world, { reportIdle: false })
      const first = displayedSymbol(started.value.round.choices[0], letterCase)
      const second = displayedSymbol(started.value.round.choices[1], letterCase)
      const targetSymbol = displayedSymbol(started.value.round.target, letterCase)
      lines.push(
        `started listen: ${collection.label} | choices: ${first}, ${second} | target: ${targetSymbol} | state: ${started.value.round.answer}`,
      )
      if (started.value.effect.kind === 'play') {
        lines.push(...applyPlaybackEffect(started.value.effect, world))
      }
      return ok(lines)
    }
    const firstCard = currentCard(world)
    const firstExample = currentExampleWord(world)
    const pos = cardPosition(world.session, collection)
    if (firstCard === undefined || firstExample === undefined || pos === null) {
      return err('current Sound Card is unavailable')
    }
    const symbol = displayedSymbol(firstCard, letterCase)
    const word = displayedWord(firstExample, letterCase)
    return ok([
      `collection: ${collection.label} ${pos.current}/${pos.total} (${symbol} — ${word})`,
      ...applyPlaybackEffect(result.value.effect, world),
    ])
  },
}
