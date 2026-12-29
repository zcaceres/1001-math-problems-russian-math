# El abecedario de Penélope

A standalone, Spanish-first sound-exploration app for toddlers and their families.
The application lives in this directory; the repository's math content is untouched.

## Run

Use Bun 1.4.4 for package management and scripts. Keep Node.js 22.12+ installed
for the existing Vite, Vitest and Playwright CLIs.

```sh
cd abecedario
bun install --frozen-lockfile
bun run dev
```

`bun.lock` is the dependency lockfile; use `bun add` / `bun remove` when changing
dependencies and commit the updated lockfile. No npm lockfile is maintained.

Open the URL printed by Vite (normally http://localhost:5173). The dev server
also listens on the local network so an iPad on the same network can open the
computer's LAN address. Only use this on a trusted network.

```sh
bun run build
bun run preview
```

The production app is the static `dist/` directory. Relative asset URLs support
hosting in a subdirectory or custom domain. No backend, API key, or external
runtime service is needed; fonts, artwork and audio are bundled.

## Hosting & Offline PWA

The web app deploys to **GitHub Pages** at `penelope.zach.dev` via
`.github/workflows/pages.yml` with offline PWA support (hand-written Service
Worker, build-time precache manifest, standalone Web App Manifest, and
Montessori letter-tile icons; see [REQUIREMENTS.md](REQUIREMENTS.md) `D6`,
`D10`, `D26`–`D30`). A native iPad app is deferred to a later phase while
keeping domain logic and assets portable.

See [AGENTS.md](AGENTS.md) and [REQUIREMENTS.md](REQUIREMENTS.md) for the
decision-driven development workflow, Terminology, decisions (`D#`), invariants
(`I#`), and journey plans under `docs/journeys/`. Visual tokens, components, and
screen layouts are maintained in the [Paper Design System](https://app.paper.design/file/01M8HH2FAMMTRZQS9MS0MT4A7X/p-1-0)
(`D32`).

## The experience

- **Tap-to-enter opening:** the app name appears with a Montessori letter-tile emblem and gently
  staggered letters alongside a clear "Entrar" button. Tapping anywhere (or
  activating with keyboard Enter/Space) unlocks browser audio and enters
  *Explorar* immediately on the first Sound Card with its phoneme playing
  automatically (`D14`, `D18`, `D19`, `I7`). The opening never auto-dismisses
  and plays once per page load.
- **Full-screen canvas:** the child's screen contains only the current activity,
  large touch targets, and quiet navigation. There is no header, footer, letter
  shelf, decorative copy, or scrolling through the main activity.
- **Explorar:** one large Sound Card symbol and one familiar illustration with
  its Displayed Word underneath. Tap the symbol to hear its isolated phoneme, or
  the picture to hear the active Example Word. Arrows and horizontal swipe
  gestures (`D21`, `D41`, `D45`) turn pages word-by-word across up to 10
  Example Words per Sound Card and wrap around the active Collection; visual-only
  dots indicate both Word Position and Card Position (`D43`).
- **Collapsible options:** the subtle three-dot button opens a native popover
  for activities, collections, direct Sound Card selection, sound, and family
  controls. Selecting an option, tapping outside, or pressing Escape closes it.
  It stays out of the way while a child is using the activity.
- **Small collections:** six homophone-safe Montessori-paced Collections
  covering 29 Sound Cards (`D4`, `D50`)—shipping *Las vocales* (`a e i o u`) and
  *Primeras consonantes* (`m p s l`), followed by *Más consonantes*
  (`t d n f b`), *Nuevos sonidos* (`c g r j ñ`), *Otros sonidos y dígrafos*
  (`v z ch ll qu`), and *Letras especiales* (`y k w x h`, with silent `h`
  playing a gentle human-recorded cue in *Explorar* only per `D51`).
- **Escuchar y encontrar:** listen, then choose between two Sound Cards. Trying
  the other card repeats the target phoneme without punishment. A correct answer
  plays the word and shows a check; the next arrow starts another round. No
  timers, scores, streaks, loud rewards or forced automatic progression (`I4`).
- **Para familias:** hold the button for two seconds to access lowercase/
  uppercase preferences and the recording note. This is a gentle toddler guard,
  not a security boundary. Space or Enter also supports the hold (`I5`).
- **Sound:** strictly single-channel (`I1`). Navigation, opening settings, muting
  and backgrounding the page stop playback immediately. Muting suppresses
  autoplay on view changes; directly tapping a Sound Card, picture, or replay
  button turns sound back on (`D17`). Failed playback shows a calm non-blocking
  retry message (`D16`, `D24`).
- **Privacy:** no accounts, ads, analytics, cookies, or third-party runtime
  requests (`I3`). Only `letterCase` persists in `localStorage`; blocking storage
  falls back silently to lowercase.

The interface supports touch, keyboard focus, screen readers, system reduced
motion, phones and tablets in both orientations, and device safe areas. The
popover requires a modern browser (Safari/iPadOS 17+ or current Chromium).
This fills the browser viewport; it does not force the browser's fullscreen API.
Listening remains an inherently auditory activity;
the exploration mode also presents the letter, word and illustration visually.

## Human-recorded audio

All **93 audio clips** (9 isolated phonemes + 84 curated Latin American Spanish
Example Words per `D48`) come from supplied human recordings
(`abecedario-recording.m4a` for vowels and primary example words,
`Consonantes.m4a` for isolated consonant phonemes, `abc-1.m4a` for vowel
Example Words, and `abc-2.m4a` for consonant Example Words).
No synthesized voices, generated tones or browser speech synthesis remain.

All letters—including **m, p, s and l**—play isolated Spanish **phonemes**
(“mmm,” “p,” “sss,” “lll”), not letter names. Both exploration and the listening
activity use these recordings. Human recording does not imply that the audio has
been reviewed by an educator.

Each clip is cut at surrounding pauses, peak-matched to -6 dBFS before encoding,
and given 5 ms edge fades in the pauses to avoid clicks. Export is mono, 44.1 kHz,
128 kbps MP3. There are no pitch changes, time stretching or synthesized
replacements. Source-device metadata is not copied into the exported clips.

Original recordings stay **outside the repository**, unchanged. Only the
selected clips are shipped. `scripts/audio-sources/recording.json` records each
source's SHA-256, transcripts and cut times in decoded PCM seconds.
`recording-checksums.json` records the recipe fingerprint and exported clip
hashes, durations and peaks so tests catch missing, stale or mismatched audio.

| Letter | Letter recording | Example Words (`D48`) |
| --- | --- | --- |
| a | `a.mp3` | 10 words (`abeja`, `avión`, `árbol`, `agua`, `araña`, `arcoíris`, `ardilla`, `anillo`, `almohada`, `aguacate`) |
| e | `e.mp3` | 10 words (`elefante`, `estrella`, `erizo`, `escoba`, `espejo`, `escalera`, `esponja`, `elote`, `empanada`, `escuela`) |
| i | `i.mp3` | 8 words (`iglú`, `isla`, `imán`, `iguana`, `insecto`, `iglesia`, `invierno`, `idea`) |
| o | `o.mp3` | 10 words (`oso`, `ojo`, `oreja`, `oveja`, `ola`, `olla`, `oruga`, `orca`, `ocho`, `orangután`) |
| u | `u.mp3` | 6 words (`uvas`, `unicornio`, `uña`, `uno`, `universo`, `ukelele`) |
| m | `m.mp3` (“mmm”) | 10 words (`manzana`, `mano`, `mariposa`, `mesa`, `mono`, `montaña`, `mamá`, `miel`, `maíz`, `mochila`) |
| p | `p.mp3` (“p”) | 10 words (`pato`, `perro`, `pez`, `pelota`, `pera`, `piña`, `pulpo`, `puerta`, `pan`, `papá`) |
| s | `s.mp3` (“sss”) | 10 words (`sol`, `sapo`, `silla`, `sandía`, `sombrero`, `sopa`, `serpiente`, `sofá`, `sirena`, `sartén`) |
| l | `l.mp3` (“lll”) | 10 words (`luna`, `león`, `libro`, `lápiz`, `limón`, `leche`, `lobo`, `loro`, `lámpara`, `lentes`) |

### Regenerating the clips

From `abecedario/`, with Python 3 and `ffmpeg` installed:

```sh
python3 scripts/split-recording.py /path/to/Consonantes.m4a
```

Pass one or more source M4A files; each file is matched by SHA-256 against
`recording.json`, only its clips are re-exported (leaving clips from other sources
intact and verified), and `recording-checksums.json` is updated atomically.

The script verifies the source fingerprint, renders and checks all clips in a
temporary directory, then replaces `public/audio/*.mp3` and updates the clip
checksums. It does not modify or copy the original recording. A different source
file is rejected before any app audio changes. Recheck the cuts and update the
recipe deliberately when a new recording is supplied; do not reuse timestamps
blindly. Commit the recipe, generated checksums and exported clips together.
Raw M4A recordings are excluded from Git in this app.

The source recording and conversion tools are **not** needed to run, test,
build or deploy the app. The former placeholder generator and synthetic source
clips have been removed so they cannot accidentally overwrite the human voice.

## Structure and a future iPad app

```text
src/shared/                  Shared kernel: Result, Brand, Now, PlaybackStatus, Activity
src/explore/                 Sound Card catalog, Session, Explorar verbs, queries & preferences
src/listen/                  Escuchar y encontrar pure domain rules (Listening Round, autoplay, D33/D34)
src/family/                  Para familias pure domain rules (2s Family Gate, letterCase persistence, D35/D36)
src/offline/                 Offline PWA domain rules (Build Manifest, Offline Cache, MP3 Range slicing)
src/integrations/<system>/   Browser adapters & deterministic in-memory mocks for external systems
src/platform/assets.ts       Web-specific bundled-asset resolution
src/components/              React UI components (OpeningScreen, ActivityMenu, FamilyDialog, Icon)
src/App.tsx                  Thin React shell over canonical domain verbs & queries
cli/                         Domain harness CLI & scenario runner
scenarios/                   Executable acceptance scenarios across all four journeys
docs/journeys/               Acceptance criteria, journey plans & manual runbooks
public/images/               Original, scalable textured SVG illustrations
public/audio/                Replaceable human-recorded MP3 clips
```

A Capacitor shell can reuse the web UI and local assets. A later React Native
or SwiftUI app can reuse the content specification and audio assets, retain the
activity rules, and replace the browser player with a native audio adapter.
The web UI is not presented as a completed native application.

To expand through Collections 3–6 (`D50`, `D51`), add complete human-recorded
audio clips and calm SVG illustrations (`D41`, `I2`) for each Collection in
order: *Más consonantes* (`t d n f b`), *Nuevos sonidos* (`c g r j ñ`),
*Otros sonidos y dígrafos* (`v z ch ll qu`), and *Letras especiales*
(`y k w x h`, excluding silent `h` from *Escuchar y encontrar*). Primary toddler
hard sounds are used for `c` and `g`, rolled `/r/` is taught on initial `r`
(omitting medial-only `rr`), and homophone pairs (`b/v`, `s/z`, `c/qu/k`,
`ll/y`) stay in separate Collections.

## Validation

```sh
bun run typecheck               # Strict TypeScript check
bun run build                   # TypeScript + production bundle
bun run test                    # Domain, content, audio lifecycle & harness scenarios
bun run harness run scenarios   # Replay domain harness scenarios
bunx playwright install chromium webkit
bun run test:e2e                # Desktop Chromium, iPad WebKit, phone Chromium
bun audit
```

Use `bun run test`, not `bun test`: the app keeps its existing Vitest suite
rather than switching to Bun's built-in test runner.

If Chrome is already installed, `PLAYWRIGHT_CHANNEL=chrome bun run test:e2e`
uses it for the Chromium projects; the iPad project still uses WebKit.

Browser tests exercise real MP3 playback, navigation, both collections, listening
retries, family controls, focus restoration, persisted and blocked storage,
missing-audio recovery, image loading, popover dismissal, touch interaction,
scroll-free layouts in both orientations, the opening animation and its skip/
reduced-motion behavior, and automated WCAG accessibility checks. Emulation is
not a substitute for final testing on a physical iPad or review of the sounds
by a Spanish educator.

## Asset credits

The 84 SVG illustrations and interface icons were made for this project.
DM Sans, Fraunces and Quicksand are self-hosted under the SIL Open Font License;
their licenses are included alongside the font files in `src/assets/`.
