import type { Command } from '../command.ts'
import { audio } from './audio.ts'
import { clock } from './clock.ts'
import {
  cardStatusCommand,
  enterAppCommand,
  navigateCardCommand,
  playPhonemeCommand,
  playWordCommand,
  stopAudioCommand,
  switchCollectionCommand,
  toggleMuteCommand,
} from './explore.ts'
import { page } from './page.ts'
import { storage } from './storage.ts'

export const commands: Readonly<Record<string, Command>> = {
  'enter-app': enterAppCommand,
  'navigate-card': navigateCardCommand,
  'switch-collection': switchCollectionCommand,
  'play-phoneme': playPhonemeCommand,
  'play-word': playWordCommand,
  'stop-audio': stopAudioCommand,
  'toggle-mute': toggleMuteCommand,
  'card-status': cardStatusCommand,
  audio,
  clock,
  page,
  storage,
}
