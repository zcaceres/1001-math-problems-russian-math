import type { Command } from '../command.ts'
import { audio } from './audio.ts'
import { clock } from './clock.ts'
import {
  cardPositionCommand,
  cardStatusCommand,
  displayedSymbolCommand,
  displayedWordCommand,
  enterAppCommand,
  navigateCardCommand,
  playbackStatusCommand,
  playPhonemeCommand,
  playWordCommand,
  stopAudioCommand,
  switchCollectionCommand,
  toggleMuteCommand,
  wordPositionCommand,
} from './explore.ts'
import {
  closeFamilySettingsCommand,
  familyStatusCommand,
  openFamilySettingsCommand,
  setLetterCaseCommand,
  unlockFamilySettingsCommand,
} from './family.ts'
import {
  chooseCardCommand,
  roundStatusCommand,
  startRoundCommand,
  switchActivityCommand,
} from './listen.ts'
import {
  activateOfflineCacheCommand,
  cacheStatusCommand,
  installOfflineCacheCommand,
  serveAssetCommand,
} from './offline.ts'
import { page } from './page.ts'
import { rng } from './rng.ts'
import { storage } from './storage.ts'
import { swNet } from './sw-net.ts'

export const commands: Readonly<Record<string, Command>> = {
  'enter-app': enterAppCommand,
  'navigate-card': navigateCardCommand,
  'switch-collection': switchCollectionCommand,
  'switch-activity': switchActivityCommand,
  'start-round': startRoundCommand,
  'choose-card': chooseCardCommand,
  'round-status': roundStatusCommand,
  'play-phoneme': playPhonemeCommand,
  'play-word': playWordCommand,
  'stop-audio': stopAudioCommand,
  'toggle-mute': toggleMuteCommand,
  'displayed-symbol': displayedSymbolCommand,
  'displayed-word': displayedWordCommand,
  'card-position': cardPositionCommand,
  'word-position': wordPositionCommand,
  'playback-status': playbackStatusCommand,
  'card-status': cardStatusCommand,
  'open-family-settings': openFamilySettingsCommand,
  'unlock-family-settings': unlockFamilySettingsCommand,
  'set-letter-case': setLetterCaseCommand,
  'close-family-settings': closeFamilySettingsCommand,
  'family-status': familyStatusCommand,
  'install-offline-cache': installOfflineCacheCommand,
  'activate-offline-cache': activateOfflineCacheCommand,
  'serve-asset': serveAssetCommand,
  'cache-status': cacheStatusCommand,
  audio,
  clock,
  page,
  rng,
  storage,
  'sw-net': swNet,
}
