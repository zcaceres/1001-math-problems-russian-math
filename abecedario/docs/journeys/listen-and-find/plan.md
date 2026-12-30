# Listen and Find: Plan

How the journey is built, slice by slice. What it must do is in its
[acceptance criteria](acceptance-criteria.md); decisions (D#) and questions (U#) are in
[`REQUIREMENTS.md`](../../../REQUIREMENTS.md).

## Sources

The designs, flows, tickets and documents behind this journey, from its design session.

- [REQUIREMENTS.md](../../../REQUIREMENTS.md): `D1`, `D2`, `D4`, `D5`, `D8`, `D12`, `D14`, `D16`, `D17`, `D18`, `D21`, `D22`, `D23`, `D24`, `D25`, `D32`, `D33`, `D34`, `D37`, `D38`, `D39`, `D50`, `D51`, `I1`–`I7`.
- [Paper Design System — penelopes alphabet](https://app.paper.design/file/01M8HH2FAMMTRZQS9MS0MT4A7X/p-1-0): `02 · Components & Interaction States` (Listening Round choice states) and `04 · Core Screens` (*Escuchar y encontrar*) (`D32`).
- [Listen domain & UI](../../../src/listen/verbs.ts), [App.tsx](../../../src/App.tsx), and [app.spec.ts](../../../tests/app.spec.ts).

## Shape

After unlocking Browser Audio through the tap-to-enter opening screen, a Child or Family Member switches Activity to
*Escuchar y encontrar* (`listen`). The app stops any playing audio, picks two distinct Sound Cards from the active
Collection (a target and a distractor) via mockable `Randomness`, autoplays the target's isolated human-recorded
phoneme when unmuted, and makes both choice cards immediately tappable with zero pre-listen dimming (`D14`, `D33`).
Choosing the distractor moves to `again` and calmly repeats the target phoneme; choosing the target moves to `found`,
plays its human-recorded example word, shows the sage check, and reveals the quiet Next arrow (`I4`). While `found`,
tapping the matched card replays its word, tapping the distractor is ignored, tapping the speaker replays the target
phoneme, and only tapping Next starts a new non-repeating round (`D34`). Switching Collections, muting/unmuting via
direct taps, page-hide stops, `letterCase` formatting, and audio failure recovery all work cleanly without dead ends.

## Contexts, verbs and queries

Where this journey lives in the code. Each noun is a type in the context's `nouns.ts`. Each verb is a function in its
`verbs.ts`, and each derived noun a function in its `queries.ts`, each with a harness command of the same name.

| Context | Nouns | Verbs | Queries | Harness commands |
|---|---|---|---|---|
| `src/listen/` | `Activity`, `ListeningRound` | `switchActivity`, `startRound`, `chooseCard`, `playPhoneme` | *(uses `displayedSymbol`)* | `switch-activity`, `start-round`, `choose-card`, `round-status` |

*(Reuses `SoundCard`, `Collection`, `Preference`, `displayedSymbol`, `stopAudio`, `switchCollection`, `toggleMute`, and `playPhoneme` across the shared session in `cli/` and `src/App.tsx`.)*

## External systems

Every system outside ours is mocked in `src/integrations/<system>/`; world commands make it do what the journey needs.

| System | What we need from it | World commands |
|---|---|---|
| `randomness` | supply deterministic scripted numbers `[0, 1)` for selecting target, distractor, and choice order | `rng queue <n...>` |
| `browser-audio` | play/stop single-channel phoneme and word clips, simulate completion or failure | `audio finish`, `audio fail-next`, `audio status` |
| `local-storage` | read `abecedario-letter-case` for choice card symbol display | `storage set-letter-case <lower\|upper>`, `storage block`, `storage unblock` |
| `page-visibility` | signal when page becomes hidden to stop playback | `page hide`, `page show` |

## Slices

Each slice is one capability, wired through every part of the system (domain core, ports, mocks, harness commands,
scenario, React UI, and Playwright E2E). The first is the **tracer bullet**.

### Done

1. **01-round-and-autoplay (tracer bullet).** Pure `src/listen/` domain core (`switchActivity`, `startRound`, `chooseCard`, `playPhoneme`), deterministic `src/integrations/randomness/mock.ts` + `rng` world command, CLI commands (`switch-activity`, `start-round`, `choose-card`, `round-status`), wiring `D14`/`D33`/`D34` in `src/App.tsx` (removing the `hasListened` lock so choice cards are immediately tappable and rounds autoplay), and Playwright coverage. Covers LF-1 to LF-5.
   (`scenarios/listen-and-find/01-round-and-autoplay.txt`)
2. **02-collections-mute-and-recovery.** Collection switching in `listen` (isolated consonant phonemes `m/p/s/l` with autoplay), returning to `explore` with autoplay, mute suppressing autoplay while card/speaker taps unmute (`D17`, `D33`), page-hide stop, audio failure recovery, and `letterCase` uppercase rendering on choice cards. Covers LF-6 to LF-9.
   (`scenarios/listen-and-find/02-collections-mute-and-recovery.txt`)

### Next

3. **03-silent-h-exclusion.** When Collection 6 (*Letras especiales*: `y, k, w, x, h`, per `D50`) lands, exclude silent `h` from Listening Round candidate pools per `D51` while keeping every Collection's listen-eligible phonemes distinct (homophones `b/v`, `s/z`, `c/qu/k`, `ll/y` separated across Collections per `D50`).

## Deferred

- **3+ choices per Listening Round** or adaptive difficulty: out of scope per `D2`, `D5`.
