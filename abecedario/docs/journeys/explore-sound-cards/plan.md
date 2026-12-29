# Explore Sound Cards: Plan

How the journey is built, slice by slice. What it must do is in its
[acceptance criteria](acceptance-criteria.md); decisions (D#) and questions (U#) are in
[`REQUIREMENTS.md`](../../../REQUIREMENTS.md).

## Sources

The designs, flows, tickets and documents behind this journey, from its design session.

- [REQUIREMENTS.md](../../../REQUIREMENTS.md): system-wide rules, Terminology, D1–D25, D32, D38, D41–D51, I1–I7.
- [Paper Design System — penelopes alphabet](https://app.paper.design/file/01M8HH2FAMMTRZQS9MS0MT4A7X/p-1-0): canonical visual tokens, iconography, Sound Card specimens, and core screen layouts (`D32`).
- [Existing web app](../../../src/App.tsx): Explore UI, [OpeningScreen](../../../src/components/OpeningScreen.tsx), [ActivityMenu](../../../src/components/ActivityMenu.tsx), [explore/nouns.ts](../../../src/explore/nouns.ts), and [browser-audio/browser.ts](../../../src/integrations/browser-audio/browser.ts).
- [Multi-source audio recipe](../../../scripts/audio-sources/recording.json): verified human-recorded vowel, isolated consonant phoneme (`m`, `p`, `s`, `l`), and 84 Example Word clips across 4 source recordings (`D8`, `D48`, `I2`).

## Shape

A Child opens El abecedario de Penélope onto a calm tap-to-enter opening screen ("Entrar"). Tapping anywhere (or
activating via keyboard) unlocks Browser Audio and enters *Explorar* on Card Position 1 of *Las vocales* (`a`,
Word Position 1), autoplaying its human-recorded phoneme. The Child taps the Displayed Symbol to hear its phoneme, taps
the illustration to hear the active Example Word, and turns pages word-by-word through each Sound Card's Example Words
and across the active Collection using wrap-around previous/next arrows or horizontal left/right swipes on the canvas,
hearing the Sound Card's phoneme automatically on every page turn when unmuted (`D41`–`D45`). A Family Member (or Child
via the menu) can jump directly to a Sound Card (resetting Word Position to 1), switch to *Primeras consonantes*
(`m, p, s, l`), or toggle mute (`D46`). Interruptions (menu open, page hidden, mute) stop audio immediately, direct taps
unmute, Browser Audio failures show a calm non-blocking Spanish retry message, and blocked Local Storage falls back
silently to lowercase.

## Contexts, verbs and queries

Where this journey lives in the code. Each noun is a type in the context's `nouns.ts`. Each verb is a function in its
`verbs.ts`, and each derived noun a function in its `queries.ts`, each with a harness command of the same name.

| Context | Nouns | Verbs | Queries | Harness commands |
|---|---|---|---|---|
| `src/explore/` | `SoundCard`, `ExampleWord`, `Collection`, `Session`, `Preference` | `enterApp`, `playPhoneme`, `playWord`, `stopAudio`, `navigateCard`, `switchCollection`, `toggleMute` | `displayedSymbol`, `displayedWord`, `cardPosition`, `wordPosition`, `playbackStatus` | `enter-app`, `play-phoneme`, `play-word`, `stop-audio`, `navigate-card`, `switch-collection`, `toggle-mute`, `displayed-symbol`, `displayed-word`, `card-position`, `word-position`, `playback-status`, `card-status` |

## External systems

Every system outside ours is mocked in `src/integrations/<system>/`; world commands make it do what the journey needs.

| System | What we need from it | World commands |
|---|---|---|
| `browser-audio` | track audio unlock state, play/stop a single clip at a time, report `idle` / `playing` / `unavailable`, simulate clip end or failure | `audio finish`, `audio fail-next`, `audio status` |
| `local-storage` | read and write `abecedario-letter-case`; simulate blocked/throwing storage | `storage set-letter-case <lower\|upper>`, `storage block`, `storage unblock` |
| `page-visibility` | signal when the page becomes hidden to stop playback | `page hide`, `page show` |
| `clock` | deterministic time (shared harness world mock) | `clock`, `clock advance <duration>`, `clock set <time>` |

## Slices

Each slice is one capability, wired through every part of the system (domain core, ports, mocks, harness commands,
scenario, and React UI + Playwright alignment). The first is the **tracer bullet**: the narrowest path a user would
recognize, and nothing else.

### Done

1. **01-enter-and-hear (tracer bullet).** Tap-to-enter opening screen unlocking Browser Audio, entering *Explorar* on *Las vocales* card 1 (`a`) with initial phoneme autoplay, playing phoneme & example word, single-channel cancellation, and `Sound Card` domain core. Covers EX-1 to EX-4.
   (`scenarios/explore-sound-cards/01-enter-and-hear.txt`)
2. **02-browse-and-swipe.** Wrap-around previous/next card navigation, `Card Position`, horizontal left/right swipe gestures with tap suppression, autoplay on every presented card, and pre-entry `navigate-card` refusal. Covers EX-2, EX-5, EX-6.
   (`scenarios/explore-sound-cards/02-browse-and-swipe.txt`)
3. **03-switch-collection.** Direct Sound Card jump in the menu and switching between *Las vocales* and *Primeras consonantes* with audio stop, position reset, and isolated phoneme autoplay (including returning from *Escuchar y encontrar* per `D22`). Covers EX-7, EX-8.
   (`scenarios/explore-sound-cards/03-switch-collection.txt`)
4. **04-interruptions-and-recovery.** Mute suppressing autoplay while direct taps unmute, menu-open and page-hidden audio stop, non-blocking Browser Audio retry recovery, and blocked Local Storage fallback using `abecedario-letter-case`. Covers EX-9 to EX-12.
   (`scenarios/explore-sound-cards/04-interruptions-and-recovery.txt`)
5. **05-example-words.** Multi-`Example Word` data model (`SoundCard.examples`), `Session.wordIndex`, `wordPosition` derived query & `word-position` CLI command, continuous picture-book word-by-word `navigateCard` (arrows + swipes, `D41`, `D42`, `D45`, `D46`), primary Example Word selection for `listen` (`D47`), and visual-only Word Position dots (`D43`). Covers EX-13, EX-14, EX-15.
   (`scenarios/explore-sound-cards/05-example-words.txt`)
6. **06-example-word-catalog.** Ingested and SHA-256 checksum-pinned all 75 new human-recorded MP3 Example Word clips (`abc-1.m4a` & `abc-2.m4a`, 93 clips total) alongside all 84 calm SVG illustrations (`D8`, `D41`, `D48`, `I2`), expanded `SOUND_CARDS` and `catalog.test.ts` to the full 84-word catalog (`a, e, o, m, p, s, l`: 10; `i`: 8; `u`: 6), verified `dist/precache-manifest.json` (189 same-origin assets = 2.01 MB) and multi-word E2E/a11y/viewport behavior across Desktop Chromium, iPad WebKit, and Phone Chromium, and synced the Paper *Explorar* and *Navigation & Dual Position Dots* artboards (`D32`, `D43`). Covers EX-13, EX-14, EX-15 at full 84-word scale.
   (`scenarios/explore-sound-cards/06-example-word-catalog.txt`)

### Next

7. **07-mas-consonantes.** Add Collection 3 (*Más consonantes*: `t, d, n, f, b`, unblocked by `D50`) once its curated Latin American Spanish Example Words, human-recorded phoneme + word MP3s, and calm SVG illustrations are complete (`D4`, `D8`, `D41`, `D50`, `I2`).
8. **08-nuevos-sonidos.** Add Collection 4 (*Nuevos sonidos*: primary hard `c`, primary hard `g`, initial rolled `r`, `j`, `ñ`; `D50`) once complete human recordings and SVG illustrations are ready (`D8`, `D41`, `I2`).
9. **09-otros-sonidos-y-digrafos.** Add Collection 5 (*Otros sonidos y dígrafos*: `v, z, ch, ll, qu`; `D50`) with multi-character initial symbol highlighting (`ch`, `ll`, `qu`, per `D23`) once complete human recordings and SVG illustrations are ready (`D8`, `D41`, `I2`).
10. **10-letras-especiales.** Add Collection 6 (*Letras especiales*: `y, k, w, x, h`; `D50`, `D51`) including the gentle human-recorded cue for silent `h` in *Explorar* and excluding `h` from *Escuchar y encontrar* Listening Rounds once complete human recordings and SVG illustrations are ready (`D8`, `D41`, `D51`, `I2`).

## Deferred

- **Multi-word variety in *Escuchar y encontrar***: out of scope per `D47` (matching a Sound Card plays its primary Example Word).
- **Separate soft-`c` / soft-`g` variants and medial-only `rr`:** omitted for toddler initial-sound phonics per `D50`.
