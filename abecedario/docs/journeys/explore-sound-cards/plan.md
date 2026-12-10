# Explore Sound Cards: Plan

How the journey is built, slice by slice. What it must do is in its
[acceptance criteria](acceptance-criteria.md); decisions (D#) and questions (U#) are in
[`REQUIREMENTS.md`](../../../REQUIREMENTS.md).

## Sources

The designs, flows, tickets and documents behind this journey, from its design session.

- [REQUIREMENTS.md](../../../REQUIREMENTS.md): system-wide rules, Terminology, D1–D25, D32, D38, D41–D49, I1–I7, U1.
- [Paper Design System — penelopes alphabet](https://app.paper.design/file/01M8HH2FAMMTRZQS9MS0MT4A7X/p-1-0): canonical visual tokens, iconography, Sound Card specimens, and core screen layouts (`D32`).
- [Existing web app](../../../src/App.tsx): Explore UI, [OpeningScreen](../../../src/components/OpeningScreen.tsx), [ActivityMenu](../../../src/components/ActivityMenu.tsx), [explore/nouns.ts](../../../src/explore/nouns.ts), and [browser-audio/browser.ts](../../../src/integrations/browser-audio/browser.ts).
- [Multi-source audio recipe](../../../scripts/audio-sources/recording.json): verified human-recorded vowel, word, and isolated consonant phoneme clips (`m`, `p`, `s`, `l`).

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
5. **05-example-words.** Multi-`Example Word` data model (`SoundCard.examples`), `Session.wordIndex`, `wordPosition` derived query & `word-position` CLI command, continuous picture-book word-by-word `navigateCard` (arrows + swipes, `D41`, `D42`, `D45`, `D46`), primary Example Word selection for `listen` (`D47`), and visual-only Word Position dots (`D43`). Covers EX-13, EX-14, EX-15 (multi-word stepping verified by pure domain tests; production catalog stays on 1 verified primary Example Word per card until Slice 06 lands all 75 new recordings + illustrations per `D41`, `D48`, `I2`).
   (`scenarios/explore-sound-cards/05-example-words.txt`)

### Next

6. **06-example-word-catalog** ([spec](specs/06-example-word-catalog/spec.md), `scenarios/explore-sound-cards/06-example-word-catalog.txt`; *waits on 75 human word recordings for `D48`*; 75 calm SVG illustrations, `illustrations.test.ts`, `d48-words.json`, `detect-cuts.py`, `D49` `"Página anterior"` / `"Página siguiente"` arrow labels, and same-letter `.picture-panel` transition are already in place). Ingest and checksum-pin all 75 human-recorded MP3 word clips via `scripts/detect-cuts.py` + `scripts/split-recording.py` (`D8`, `I2`), expand `SOUND_CARDS` and enforce the `D48` 84-word catalog counts (`a, e, o, m, p, s, l`: 10; `i`: 8; `u`: 6) in `catalog.test.ts` (`D41`, `D48`), pass `06-example-word-catalog.txt` and E2E multi-word page-turning + visible `.word-position` checks, verify offline precache size/coverage (`D27`, `D30`), and sync Paper canvas (`D32`). Covers EX-13, EX-14, EX-15 at full 84-word scale.

## Deferred

- **Additional Spanish alphabet Collections beyond *Las vocales* (`a e i o u`) and *Primeras consonantes* (`m p s l`)** — including remaining consonants, `ñ`, digraphs (`ch`, `ll`, `rr`), and context-dependent letters (`c`, `g`, `r`, `h`, `y`): waits on `U1` (pedagogical grouping, labeling, and ordering) plus matching human recordings and illustrations.
- **Multi-word variety in *Escuchar y encontrar***: out of scope per `D47` (matching a Sound Card plays its primary Example Word).
