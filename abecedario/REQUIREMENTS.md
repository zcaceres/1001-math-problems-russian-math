# El abecedario de Penélope Requirements

What is true however El abecedario de Penélope is used: terminology, rules, invariants (I#), decisions (D#) and open
questions (U#). One numbering covers every journey; a new decision, question or invariant takes the next number,
whichever journey raised it. Everything here says what's true now; git keeps how it got there (`git log --grep D7`).
Ids never move: a number is never reused, a resolved question points to its decision under
[Resolved questions](#resolved-questions), and a withdrawn decision keeps its heading as one line.

What each journey's users can do and see is in its acceptance criteria, which cite these rules:

- **Explore Sound Cards:** Child enters via the tap-to-enter screen and explores Sound Cards, human-recorded phonemes, and example words across Collections ([acceptance criteria](docs/journeys/explore-sound-cards/acceptance-criteria.md)).
- **Listen and Find:** Child hears a human-recorded target phoneme and calmly chooses the matching Sound Card from two choices without scores, timers, or punishment ([acceptance criteria](docs/journeys/listen-and-find/acceptance-criteria.md)).
- **Family Settings:** Family Member unlocks *Para familias* through the 2-second press-and-hold adult gate to review the human-recording note and change the persisted `letterCase` Preference ([acceptance criteria](docs/journeys/family-settings/acceptance-criteria.md)).
- **Offline PWA:** Family Member loads `penelope.zach.dev` online (and optionally installs it to the Home Screen) so a Child can use every activity completely offline and receive quiet updates ([acceptance criteria](docs/journeys/offline-pwa/acceptance-criteria.md)).

## Sources

Where the context came from: briefs, documents, designs, tickets, code, people. Re-read them before deciding
something they cover.

- [README](README.md): existing app documentation, experience overview, human-recorded audio spec, and deployment notes (read 2026-11-27).
- [Existing codebase](src/): React + TypeScript + Vite implementation (`src/explore/`, `src/listen/`, `src/family/`, `src/offline/`, `src/integrations/`, `src/App.tsx`, `src/components/`, `scripts/audio-sources/recording.json`) (read 2026-11-27).
- [Paper Design System — penelopes alphabet](https://app.paper.design/file/01M8HH2FAMMTRZQS9MS0MT4A7X/p-1-0): canonical visual design system (82 Tailwind v4 design tokens and 4 artboards: Foundations, Components & States, Sound Cards & Illustrations, Core Screens) (authored 2026-11-28).
- [ABC Mágico Abecedario (App Store, Preschool University)](https://apps.apple.com/us/app/abc-m%C3%A1gico-abecedario/id418049164): loose inspiration (Montessori-influenced Spanish phonics iPad app; outdated UX to improve upon) (checked 2026-11-27).

## Terminology

The vocabulary. Documents, code and harness commands use these words and no others; a new word, or a change to one,
is a decision. Each entry cites the decisions behind it. An entry marked *(proposed)* was inferred, not confirmed. A
noun marked *(derived)* is computed from others, never stored, and its entry says how.

### Actors

- **Child:** a toddler (~1.5–4 years) exploring Sound Cards, illustrations, and spoken phonemes or playing the listening activity (D2, D7, D13).
- **Family Member:** an adult (parent or caregiver) who switches Activities or Collections, toggles mute, unlocks family preferences, or co-plays with a Child (D2, D7, D13).

### Nouns

- **Sound Card:** one teachable Spanish phonics unit holding a written symbol (a single letter like `a` or `ñ`, or a digraph like `ch`/`ll`/`qu`), its human-recorded phoneme clip (or gentle human-recorded silent-letter cue for `h`), an ordered list of **Example Words** (with the first serving as its primary Example Word), and a visual palette (D1, D8, D9, D13, D41, D44, D50, D51).
- **Example Word:** one simple, toddler-friendly Latin American Spanish word belonging to a **Sound Card**, holding its `word` text, its human-recorded `wordClip`, and its matching `image` illustration (D8, D13, D41, D44).
- **Collection:** an ordered, named group of at least two Sound Cards introduced together, such as *Las vocales* or *Primeras consonantes* (D4, D13).
- **Activity:** the active learning mode — either `explore` (*Explorar*) or `listen` (*Escuchar y encontrar*) (D5, D13).
- **Listening Round:** one turn of *Escuchar y encontrar* containing a target Sound Card, two distinct choice Sound Cards (including the target), and an answer state (`waiting` | `again` | `found`) (D5, D13).
- **Session:** shared ephemeral in-memory runtime state for the current page load: opening-screen visibility, active Activity, active Collection, current Sound Card index, active Example Word index (`wordIndex`, defaulting to `0`), and mute flag; **Listening Round** and **Family Gate** remain sibling context-local ephemeral nouns (D11, D13, D36, D38, D44).
- **Family Gate:** ephemeral 2-second press-and-hold adult guard state for *Para familias* (`closed` | `locked` with optional hold start timestamp | `unlocked`) (D12, D35, D36, I5).
- **Preference:** persisted local browser configuration; currently only `letterCase` (`lower` | `upper`, defaulting to `lower`) (D11, D13).
- **Displayed Symbol** *(derived)*: the visual text rendered for a Sound Card's written symbol, derived from the Sound Card and the current `letterCase` using Spanish (`es`) casing rules (D11, D13, D23, D25).
- **Displayed Word** *(derived)*: the visual text rendered for the active **Example Word**, derived from the Example Word and the current `letterCase` using Spanish (`es`) casing rules (D11, D23, D25, D44).
- **Playback Status** *(derived)*: the audio adapter's current state (`idle` | `playing` | `unavailable`), observed from Browser Audio rather than stored (D12, D13).
- **Card Position** *(derived)*: the 1-based position of the current Sound Card within the active Collection (`index + 1` of `collection.length`) (D13).
- **Word Position** *(derived)*: the 1-based position of the active **Example Word** within the current Sound Card (`wordIndex + 1` of `card.examples.length`) (D13, D43, D44).
- **Build Manifest:** the build-time version identifier and complete list of same-origin bundled assets (HTML, JS, CSS, fonts, Web App Manifest, PNG/SVG icons and illustrations, and MP3 clips) to precache (D10, D27, D31).
- **Offline Cache:** a versioned browser cache storing all precached assets for one Build Manifest (D10, D30, D31).

### Verbs

- **enter app:** dismiss the opening screen via an explicit user gesture, unlocking Browser Audio and starting *Explorar* on the active Collection's first Sound Card (D14, D18).
- **play phoneme:** play a Sound Card's human-recorded phoneme clip, stopping any active clip first (D1, D8, D12, D14).
- **play word:** play a Sound Card's active human-recorded **Example Word** clip, stopping any active clip first (D5, D8, D12, D44).
- **stop audio:** immediately halt any currently playing audio clip (D12).
- **navigate card:** turn the page to the next or previous Example Word (crossing into the adjacent Sound Card at word boundaries with wrap-around), or jump directly to a Sound Card's first Example Word; direct card selection from *Escuchar y encontrar* switches Activity to `explore` (D5, D14, D37, D41, D45, D46).
- **switch activity:** change the Session's active Activity between `explore` and `listen`, stopping audio and resetting round state; selecting the already-active Activity is a calm no-op (D5, D12, D39).
- **switch collection:** change the Session's active Collection, stopping audio and resetting position and round state (D4, D12, D39).
- **start round:** generate a new Listening Round from the active Collection without repeating the previous target Sound Card (D5, D14, D39).
- **choose card:** select one of the two Sound Cards in a Listening Round, either confirming a match (playing the word) or gently repeating the target phoneme (D5, D12).
- **toggle mute:** mute or unmute audio output for the current Session (D11, D12, D17).
- **open family settings:** open *Para familias* in its locked Family Gate state, stopping any playing audio immediately (D12, D36, I1, I5, I7).
- **unlock family settings:** drive the 2-second press-and-hold Family Gate lifecycle (`hold` | `cancel` | `complete`) to access family preferences; hiding the page cancels any in-progress hold (D12, D36, D40, I5).
- **close family settings:** close *Para familias*, re-locking the Family Gate and leaving audio idle without autoplay (D12, D35, D36, I1, I5).
- **set letter case:** change and persist the `letterCase` Preference (`lower` or `upper`) (D11).
- **install offline cache:** atomically precache every same-origin asset listed in a Build Manifest into a new versioned Offline Cache (D10, D27, D30, D31).
- **activate offline cache:** promote a newly installed Offline Cache to active and evict superseded Offline Cache versions on next launch (D26, D30, D31).
- **serve asset:** fulfill a same-origin asset or navigation request from the active Offline Cache, returning `206 Partial Content` slices for HTTP `Range` requests on cached MP3s (D10, D30, D31).

## External Systems

Everything outside the system that it talks to, time included. Each is mocked in `src/integrations/<system>/` for the
domain harness. When a system computes a value for us, its rule for it is recorded here, as that system's, not as a D#.

| System | What we need from it | Source |
|---|---|---|
| Browser Audio | play a bundled MP3 clip, stop playback, report `idle` / `playing` / `unavailable` status, and enforce platform audio-unlock rules | D8, D12, D14, D16, D18 |
| Local Storage | read and write the persisted `letterCase` Preference; may throw or be unavailable in private browsing | D3, D11 |
| Clock | measure elapsed time for the 2-second adult-gate hold | D12 |
| Randomness | supply mockable random numbers for selecting a Listening Round's target, distractor, and choice order | D5 |
| Page Visibility & Media Preferences | notify when the page becomes hidden (to stop audio and cancel any in-progress Family Gate hold) and report `prefers-reduced-motion` | D12, D16, D40 |
| Service Worker Cache | precache and serve bundled static assets (HTML, JS, CSS, fonts, Web App Manifest, icons/illustrations, MP3s) offline | D10 |
| GitHub Pages | host the static production bundle at `penelope.zach.dev` | D6 |

## Functional Requirements

### Content & Audio
- Every Sound Card plays an isolated human-recorded Latin American Spanish phoneme (except silent `h`, which plays a brief, gentle human-recorded cue in *Explorar* and is excluded from *Escuchar y encontrar*) and up to 10 human-recorded Example Words, never letter names or synthesized speech (D1, D8, D9, D41, D48, D51, I2).
- Learning content is organized into six small, homophone-safe staged Collections covering 29 Sound Cards (all 27 RAE letters plus `ch` and `ll`, with `q` presented as `qu`, rolled `/r/` on initial `r`, and primary toddler hard sounds for `c` and `g`), expanding incrementally as complete human recordings and illustrations are ready (D4, D9, D41, D50, D51).
- At most one audio clip plays at a time; navigating, opening menus or settings, muting, or backgrounding the page stops playback immediately (D12, I1).
- When unmuted, every new Sound Card in *Explorar* and every new Listening Round in *Escuchar y encontrar* automatically plays its target phoneme (D14).
- Muting suppresses automatic playback on view changes, while directly tapping a Sound Card's symbol, illustration, or replay button unmutes the Session and plays the clip (D17).

### Opening & Activities
- Opening the app presents a tap-to-enter screen ("Entrar") that requires an explicit user gesture to unlock Browser Audio before entering *Explorar* (D14, D18, I7).
- In *Explorar*, a Child can tap a Sound Card's symbol to hear its phoneme, tap its illustration to hear the active Example Word, and turn pages word-by-word across the active Collection (D5, D14, D41, D42, D45).
- In *Escuchar y encontrar*, a Child hears a target phoneme and chooses between two distinct Sound Cards from the active Collection (excluding silent `h`), with no homophone distractors inside any Collection, no consecutive repeated target, no scores, no timers, no punitive feedback, and no forced auto-advance (D2, D5, D12, D33, D34, D50, D51, I4).

### Family Controls & Persistence
- A Family Member can switch Activities, switch Collections, jump directly to a Sound Card, toggle mute, or open family settings from the collapsible menu (D5, D7, D12).
- Family preferences are gated behind a 2-second press-and-hold adult guard supporting touch, pointer, and keyboard (D12, I5).
- Only `letterCase` (defaulting to lowercase) persists in browser Local Storage under an `abecedario`-scoped key (retiring legacy `semilla` identifiers); mute, active Activity, and active Collection reset on reload (D3, D11).

## Non-Functional Requirements

- **Privacy & Zero External Runtime Dependencies:** Zero accounts, ads, analytics, cookies, or third-party runtime network requests; unavailable or blocked Local Storage never prevents use (D11, I3).
- **Language:** All child-facing content and UI copy, as well as family-facing controls, are in Spanish (D15, I6).
- **Audio Provenance:** Every shipped audio clip is human-recorded in natural Latin American Spanish and pinned by checksum to its source recipe; educator review is optional rather than a release gate (D8, I2).
- **Offline & Hosting:** Deployed statically on GitHub Pages at `penelope.zach.dev` as an offline-capable PWA (service worker + web app manifest) with all fonts, illustrations, and audio bundled; domain logic and assets remain portable for a future native iPad app (D6, D10).
- **Devices, Ergonomics & Accessibility:** Full-viewport, scroll-free canvas in portrait and landscape across iPad, iPhone, and desktop; touch, keyboard, and screen-reader accessible (WCAG AA); respects `prefers-reduced-motion`; targets iPadOS/Safari 17+ and current Chromium; shows a non-blocking retry message when user-triggered playback fails (D16).
- **Visual Design System:** The Paper canvas *penelopes alphabet* (`Design System` page) is the canonical source of truth for visual tokens, typography, iconography, Sound Card palettes, component states, and screen layouts (D29, D32).

## Invariants

Statements that must always be true, however the system is used, in whatever order things happen, and whatever data
the outside world sends.

**Status:** *Decided* invariants follow from a decision or requirement (the source column), or were confirmed
directly. *Proposed* ones were inferred while building and need confirming. *Placeholder* ones describe a stand-in
for an undecided rule and will change with it.

| # | Invariant | Source | Status |
|---|---|---|---|
| I1 | At most one audio clip plays at any time; navigating, opening the menu or family dialog, muting, or backgrounding the page stops playback immediately. | D12 | Decided |
| I2 | Every shipped audio clip is a human recording; no synthesized speech, TTS, or generated tone is ever played. | D8 | Decided |
| I3 | The runtime app makes zero third-party network requests and collects no personal data; only `letterCase` may be written to local storage, and unavailable/blocked storage never prevents use. | D11 | Decided |
| I4 | No activity displays scores, streaks, countdown timers, or punitive failure feedback, and no round auto-advances without user action. | D2, D12 | Decided |
| I5 | Family preferences are inaccessible until the 2-second press-and-hold adult gate completes. | D12 | Decided |
| I6 | All child-facing content and UI copy are in Spanish. | D15 | Decided |
| I7 | Entering the main activity from the opening screen requires an explicit user gesture so browser audio is unlocked before initial autoplay. | D14, D18 | Decided |
| I8 | A failed or partial precache install never evicts or corrupts an already-active Offline Cache, and Service Worker caching only ever stores same-origin bundled assets. | D30, I3 | Decided |

## Not Yet in Scope

- **Native iPad / iOS app** (Capacitor, React Native, or SwiftUI): deferred until after the web app is established; domain logic and assets remain platform-independent (D6).
- **Additional activities** (letter tracing, syllable/word blending, matching/memory games): deferred in favor of *Explorar* and *Escuchar y encontrar* (D5).
- **Bilingual / English family controls:** menu and *Para familias* UI remain Spanish-only for now (D15).

## Decision Log

### D1. Phoneme-first letter audio

- **Decided (2026-11-27):** Letter audio teaches isolated spoken Spanish **phonemes** (e.g., `mmm`, `p`, `sss`, `lll`), never letter names (`eme`, `pe`, `ese`, `ele`). Both *Explorar* and *Escuchar y encontrar* use these human-recorded phonemes.

### D2. Calm, pressure-free toddler Spanish phonics

- **Decided (2026-11-27):** The primary audience is toddlers (~1.5–4 years) and their Spanish-speaking or bilingual families. The system supports calm, pressure-free Spanish phonics exploration and listening recognition with zero gamification, scores, streaks, or timers.

### D3. Retire legacy `semilla` identifiers

- **Decided (2026-11-27):** Legacy working-name identifiers (such as the `semilla-letter-case` localStorage key) are retired in favor of `abecedario`-scoped identifiers (`abecedario-letter-case`) matching the canonical product name *El abecedario de Penélope*.

### D4. Staged Spanish alphabet collections

- **Decided (2026-11-27):** Learning content expands in small, staged collections up to the full Spanish alphabet (including `ñ` and explicit handling of context-dependent letters like `c`, `g`, `r`, `h` and digraphs `ch`, `ll`, `rr`), starting with vowels and simple consonants rather than exposing every letter at once.

### D5. Core learning activities

- **Decided (2026-11-27):** The system provides two learning activities: *Explorar* (tap a Sound Card to hear its phoneme, tap its illustration to hear its example word, and browse within a collection) and *Escuchar y encontrar* (hear a target phoneme and choose the matching Sound Card without scores, timers, or punishment). Other activities (tracing, blending, matching) are out of scope for now.

### D6. Web-first on GitHub Pages (`penelope.zach.dev`)

- **Decided (2026-11-28):** The system ships first as a static web app hosted on GitHub Pages at the custom domain `penelope.zach.dev`. A native iPad app is deferred to a later phase, while keeping domain logic and assets portable.

### D7. Runtime actors (Child and Family Member)

- **Decided (2026-11-27):** The system has two runtime actors: **Child** (a toddler exploring and listening) and **Family Member** (an adult configuring preferences, switching collections or activities, or co-playing). Offline recording and content curation are build-time workflows, not runtime actors.

### D8. Human-recorded Latin American Spanish audio only

- **Decided (2026-11-27):** All phoneme and word clips are human-recorded in natural Latin American Spanish (seseo/yeísmo); synthesized voices, TTS, and generated tones are never used. Formal review by an early-childhood Spanish educator is helpful but not a hard release gate.

### D9. Flexible sound-unit content model

- **Decided (2026-11-27):** The core content unit can represent a single letter (`a`, `m`, `ñ`) or a digraph (`ch`, `ll`, `qu`), while keeping the data model flexible enough for context-dependent sound variants if ever needed. Exact staged grouping, labeling, and handling of context-dependent letters, digraphs, and silent `h` are settled in `D50` and `D51`.

### D10. Offline PWA support on GitHub Pages

- **Decided (2026-11-28):** The static web app hosted at `penelope.zach.dev` includes PWA offline support (service worker and web app manifest) so bundled fonts, illustrations, and audio work reliably without network connectivity once loaded.

### D11. Minimal local persistence and zero data collection

- **Decided (2026-11-27):** Only `letterCase` (defaulting to lowercase) persists in browser `localStorage`; mute state, active Activity, and active Collection reset to defaults on page load. The system has no accounts, analytics, cookies, ads, or third-party runtime network requests.

### D12. Calm, single-channel, adult-gated interaction rules

- **Decided (2026-11-27):** Audio is strictly single-channel (at most one clip plays at a time; navigation, opening menus/settings, muting, or backgrounding stops playback immediately). Family preferences are protected behind a 2-second press-and-hold adult gate supporting touch, pointer, and keyboard. No activity uses timers, scores, streaks, failure buzzers, or forced auto-advance.

### D13. Canonical domain vocabulary

- **Decided (2026-11-27):** The teachable phonics unit is named **Sound Card** (covering single letters, digraphs, and context-dependent sound variants). Stored/session nouns are **Sound Card**, **Collection**, **Activity**, **Listening Round**, **Session**, and **Preference**; derived nouns are **Displayed Symbol**, **Displayed Word** (D25), **Playback Status**, and **Card Position**.

### D14. Autoplay phoneme on every new view

- **Decided (2026-11-27):** Whenever a new Sound Card appears in *Explorar* or a new Listening Round starts in *Escuchar y encontrar*, the app automatically plays the target phoneme when unmuted (subject to browser audio-unlock rules).

### D15. Spanish-only interface

- **Decided (2026-11-27):** All child-facing content and UI copy, as well as family-facing controls (menu and *Para familias*), are in Spanish. Bilingual or English family UI is deferred.

### D16. Device, accessibility, and resilience baseline

- **Decided (2026-11-27):** The app renders a full-viewport, scroll-free canvas in portrait and landscape across iPad, iPhone, and desktop; supports touch, keyboard, and screen readers (WCAG AA); respects `prefers-reduced-motion`; targets modern browsers (iPadOS/Safari 17+ and current Chromium); and displays a non-blocking retry message when user-triggered audio playback fails.

### D17. Direct tap unmutes; mute suppresses autoplay

- **Decided (2026-11-27):** While a Session is muted, automatic phoneme playback on view changes is suppressed. Directly tapping a Sound Card's symbol, illustration, or replay button automatically unmutes the Session and plays the clip so a Child never hits a silent dead end.

### D18. Tap-to-enter opening screen unlocks browser audio

- **Decided (2026-11-27):** The opening screen requires an explicit single tap/activation ("Entrar") before entering *Explorar*, guaranteeing that Browser Audio is unlocked by a user gesture before the first Sound Card appears and autoplays its phoneme (D14).

### D19. Tap-anywhere opening screen with clear "Entrar" button

- **Decided (2026-11-27):** The opening screen displays a clear "Entrar" button and allows tapping anywhere on the screen (or activating via keyboard) to enter *Explorar* immediately—even while the opening animation is still playing—unlocking Browser Audio and landing on the first Sound Card with its phoneme autoplaying (D14, D18, I7).

### D20. Wrap-around Collection browsing

- **Decided (2026-11-27):** Navigating forward past the last Sound Card of a Collection wraps to the first Sound Card, and navigating backward before the first Sound Card wraps to the last Sound Card.

### D21. Horizontal swipe navigation in Explorar

- **Decided (2026-11-27):** In addition to previous/next arrows and direct selection in the menu, *Explorar* supports horizontal swipe gestures on the canvas to navigate Sound Cards (swipe left for next, swipe right for previous). A mostly-horizontal gesture past ~48px navigates without triggering a tap on the card underneath; shorter or vertical touches remain normal taps.

### D22. Autoplay on every Explorar card presentation

- **Decided (2026-11-27):** Whenever *Explorar* presents a Sound Card while unmuted—on initial entry, arrow or swipe navigation, direct menu jump, switching Collection, or returning from *Escuchar y encontrar*—its phoneme autoplays (D14, D17).

### D23. Sound Card visual presentation

- **Decided (2026-11-27):** In *Explorar*, each Sound Card displays its large `Displayed Symbol`, its illustration, and its `Displayed Word` underneath with the initial symbol highlighted in the card's accent color, both formatted with the active `letterCase` using Spanish (`es`) locale rules (D25).

### D24. Rapid-tap cancellation and non-blocking audio error recovery

- **Decided (2026-11-27):** Rapid repeated taps cancel any in-flight or playing clip and restart playback cleanly from the beginning while ignoring stale ended or error callbacks (I1). If Browser Audio fails to play a clip, the app displays a calm, non-blocking Spanish retry message while keeping exploration and navigation usable, and clears the message on the next successful playback or navigation (D16).

### D25. Separate Displayed Word derived noun

- **Decided (2026-11-27):** **Displayed Word** *(derived)* represents a Sound Card's example word formatted with the active `letterCase` using Spanish (`es`) locale rules (D11, D23), and **Displayed Symbol** *(derived)* is narrowed to the Sound Card's written symbol only (D13, D23).

### D26. Quiet background PWA updates with invisible caching

- **Decided (2026-11-28):** Service Worker precaching and updates are completely invisible in the UI—no offline badges or update popups appear anywhere, including *Para familias*. When a new build deploys, the updated Service Worker precaches in the background and activates cleanly on the next cold launch/reload without interrupting an active session.

### D27. Hand-written Service Worker with build-time precache manifest

- **Decided (2026-11-28):** Offline caching uses a zero-dependency hand-written Service Worker paired with a build-time Vite precache manifest plugin (rather than adding Workbox/`vite-plugin-pwa`), keeping exact control over versioned precaching, atomic old-cache eviction, and Safari MP3 byte-Range responses.

### D28. GitHub Actions deployment for `penelope.zach.dev`

- **Decided (2026-11-28):** Production deployments run via `.github/workflows/pages.yml` on pushes to `main` and `workflow_dispatch` (Bun + tests + Vite build + `actions/configure-pages` / `upload-pages-artifact` / `deploy-pages` serving `abecedario/dist`). Legacy Vercel configuration files (`abecedario/vercel.json`, `.vercelignore`) are removed.

### D29. Standalone PWA identity and Montessori letter-tile icons

- **Decided (2026-11-28):** The app's brand mark is a calm Montessori letter tile (a warm rounded paper tile featuring a friendly lowercase `p` for Penélope in terracotta `#b76b53` on warm linen `#f4e9df` with a subtle sage baseline `#8a9161`). The Web App Manifest declares `name: "El abecedario de Penélope"`, `short_name: "Abecedario"`, `display: "standalone"`, `lang: "es-419"`, `theme_color` and `background_color` `#f7f7ef`, and PNG icons (`180×180` `apple-touch-icon`, `192×192`, `512×512`, and `512×512` maskable) derived from the Montessori letter tile in `public/favicon.svg`.

### D30. Atomic offline caching, silent degradation, and Safari MP3 Range support

- **Decided (2026-11-28):** Unsupported or failing Service Worker registration degrades silently online without breaking the app. Precache installation is atomic: if downloading a new Build Manifest fails mid-way, the prior complete Offline Cache remains active and untouched (I8). Serving cached MP3 audio honors HTTP `Range` requests with valid `206 Partial Content` responses for iPad/iOS Safari offline playback.

### D31. Offline caching vocabulary

- **Decided (2026-11-28):** Adds domain nouns **Build Manifest** and **Offline Cache**, and verbs **install offline cache**, **activate offline cache**, and **serve asset**, restricted strictly to same-origin bundled assets (I3, I8).

### D32. Paper design system as visual source of truth

- **Decided (2026-11-28):** The Paper canvas *penelopes alphabet* (`Design System` page, `https://app.paper.design/file/01M8HH2FAMMTRZQS9MS0MT4A7X/p-1-0`, file ID `01M8HH2FAMMTRZQS9MS0MT4A7X`) is the canonical source of truth for visual design—covering design tokens (colors, typography, spacing, radii, containers), iconography, Sound Card palettes, component states, and core screen layouts (D16, D23, D29).

### D33. Immediately tappable Listening Round cards with autoplay

- **Decided (2026-11-28):** Every new Listening Round (on entering *Escuchar y encontrar*, switching Collection while in it, or advancing to the next round) automatically plays its target phoneme when unmuted (D14), and both choice Sound Cards are immediately tappable with no pre-listen lock or dimming. When muted (D17), directly tapping either a choice card or the replay speaker automatically unmutes the Session and plays the appropriate clip.

### D34. Post-match Listening Round interactions

- **Decided (2026-11-28):** After a Child selects the matching Sound Card (`found` state), tapping the matched card again replays its human-recorded example word, tapping the distractor card is calmly ignored, tapping the top speaker replays the target phoneme, and only tapping the Next arrow starts a new Listening Round (D12, I4).

### D35. Family gate re-lock, silent storage degradation, and quiet close

- **Decided (2026-11-28):** Closing *Para familias* (via *Volver a descubrir*, the close button, or `Escape`) always re-locks the 2-second adult gate (I5), restores focus to the menu trigger, and keeps audio quiet without triggering autoplay (D12, I1). Changing `letterCase` while Local Storage is blocked updates the active Session immediately in memory and degrades silently without error banners, falling back to lowercase on reload (D3, D11, I3).

### D36. Family Settings vocabulary and hold lifecycle

- **Decided (2026-11-28):** Adds **Family Gate** (`closed` | `locked` with optional hold start timestamp | `unlocked`) to Terminology → Nouns, adds **open family settings** and **close family settings** to Terminology → Verbs (matching **unlock family settings**), and models the 2-second press-and-hold lifecycle (`hold` | `cancel` | `complete`) as the single verb **unlock family settings** (`D12`, `D13`, `D35`, `I1`, `I5`, `I7`).

### D37. Direct Sound Card jump switches from Listen and Find to Explorar

- **Decided (2026-11-28):** Selecting a specific Sound Card directly from the menu (`navigate card` to a card id) while Activity is `listen` switches Activity to `explore`, clears the active Listening Round, and presents that Sound Card with phoneme autoplay when unmuted (`D5`, `D14`, `D22`). Step/swipe card navigation (`next`, `previous`, `swipe`) and `play word` remain `explore`-only and are refused while Activity is `listen` (`D5`, `D21`, `D34`).

### D38. Session scope decoupled from context-local ephemeral state

- **Decided (2026-11-28):** Narrows **Session** to the shared in-memory runtime fields needed across activities (opening-screen visibility, active Activity, active Collection, current Sound Card index, active Example Word index `wordIndex` per D44, and mute flag). **Listening Round** (`src/listen/`) and **Family Gate** (`src/family/`) remain sibling context-local ephemeral nouns rather than fields on `Session` (`D11`, `D13`, `D36`, `D44`).

### D39. Same-activity switchActivity is a calm no-op

- **Decided (2026-11-29):** Performing `switch activity` to the Session's already-active Activity (`nextActivity === session.activity`) is a calm no-op that preserves the active Sound Card or Listening Round and audio state without re-rolling or replaying (`D5`, `D12`, `D33`). When `switch collection` runs while Activity is `listen`, it initializes the new Collection's initial Listening Round directly via `start round` (`D4`, `D14`, `D33`).

### D40. Page Visibility hidden cancels an in-progress Family Gate hold

- **Decided (2026-11-29):** When **Page Visibility** transitions to `hidden`, any in-progress 2-second press-and-hold on **Family Gate** is cancelled immediately (`unlock family settings` → `cancel`) so elapsed off-screen time cannot unlock *Para familias* (`D12`, `D36`, `I5`).

### D41. Up to ten complete words per Sound Card with unified page-turn navigation

- **Decided (2026-11-29):** Each Sound Card holds an ordered list of up to 10 simple, toddler-friendly Latin American (Guatemalan) Spanish Example Words (avoiding adult filler on scarce-noun letters like `i` and `u`), each with its own human-recorded word clip and matching calm SVG illustration (`D8`, `D48`, `I2`). Production Sound Cards only ship with complete human-recorded words and illustrations (no placeholder or unrecorded words). In *Explorar*, both previous/next arrows and horizontal swipes turn the page word-by-word through the current Sound Card's Example Words before moving to the next Sound Card, while direct Sound Card selection remains in the menu (`D20`, `D21`, `D22`).

### D42. Phoneme autoplay on every Explorar page turn

- **Decided (2026-11-29):** When unmuted, every *Explorar* page turn—including stepping to another word of the same Sound Card as well as crossing into a new Sound Card—automatically plays that Sound Card's isolated human-recorded phoneme (`D1`, `D14`, `D17`, `D22`).

### D43. Dual letter and word progress indicators in Explorar

- **Decided (2026-11-29):** *Explorar* keeps the bottom Collection letter dots (`Card Position`) and adds a subtle, visual-only row of word dots (`role="img"`, e.g. `Palabra 2 de 10`, non-interactive so tiny dots never become accidental toddler touch targets) indicating `Word Position` among the current Sound Card's Example Words (`D13`, `D23`, `D32`, `D44`).

### D44. Example Word and Word Position vocabulary

- **Decided (2026-11-29):** Names each `{ word, wordClip, image }` entry on a **Sound Card** an **Example Word**, adds derived noun **Word Position** (`wordIndex + 1` of the Sound Card's Example Words), and adds ephemeral `wordIndex` (defaulting to `0`) to **Session** (`D13`, `D38`, `D41`, `D43`).

### D45. Continuous picture-book backward navigation and wrap-around

- **Decided (2026-11-29):** Turning the page backward (`navigate card previous` or swipe right) steps to the previous Example Word of the current Sound Card; from Word Position 1 it lands on the last Example Word of the preceding Sound Card, wrapping from the Collection's first Sound Card word 1 to the Collection's last Sound Card's last Example Word (`D20`, `D21`, `D41`).

### D46. Compact menu jumps, Collection resets, and Activity preservation

- **Decided (2026-11-29):** The collapsible menu remains compact with one button per Sound Card (labeled with its primary/first Example Word). Direct Sound Card selection (`navigate card to <card-id>`) and `switch collection` reset `wordIndex` to `0` (Word Position 1), while returning to `explore` from `listen` (`switch activity explore`) preserves the active Sound Card and `wordIndex` (`D5`, `D37`, `D39`, `D41`, `D44`).

### D47. Escuchar y encontrar uses each Sound Card's primary Example Word

- **Decided (2026-11-29):** When a Child matches a Sound Card in *Escuchar y encontrar* (`choose card`), playback uses that Sound Card's primary (first) Example Word (`abeja.mp3`, `elefante.mp3`, etc.), keeping *Escuchar y encontrar* unchanged while multi-word variety in `listen` remains out of scope (`D5`, `D34`, `D41`).

### D48. Curated 84-word Latin American (Guatemalan) Spanish Example Word list

- **Decided (2026-11-29):** Resolves `U3` with 84 toddler-friendly Latin American (Guatemalan) Spanish Example Words across the existing 9 Sound Cards (9 existing primary words + 75 new; up to 10 per letter, keeping `i` at 8 and `u` at 6 to avoid adult filler):
  - `a` (10): `abeja`, `avión`, `árbol`, `agua`, `araña`, `arcoíris`, `ardilla`, `anillo`, `almohada`, `aguacate`
  - `e` (10): `elefante`, `estrella`, `erizo`, `escoba`, `espejo`, `escalera`, `esponja`, `elote`, `empanada`, `escuela`
  - `i` (8): `iglú`, `isla`, `imán`, `iguana`, `insecto`, `iglesia`, `invierno`, `idea`
  - `o` (10): `oso`, `ojo`, `oreja`, `oveja`, `ola`, `olla`, `oruga`, `orca`, `ocho`, `orangután`
  - `u` (6): `uvas`, `unicornio`, `uña`, `uno`, `universo`, `ukelele`
  - `m` (10): `manzana`, `mano`, `mariposa`, `mesa`, `mono`, `montaña`, `mamá`, `miel`, `maíz`, `mochila`
  - `p` (10): `pato`, `perro`, `pez`, `pelota`, `pera`, `piña`, `pulpo`, `puerta`, `pan`, `papá`
  - `s` (10): `sol`, `sapo`, `silla`, `sandía`, `sombrero`, `sopa`, `serpiente`, `sofá`, `sirena`, `sartén`
  - `l` (10): `luna`, `león`, `libro`, `lápiz`, `limón`, `leche`, `lobo`, `loro`, `lámpara`, `lentes`
  All 84 Example Words ship in production with complete human-recorded MP3 clips and calm SVG illustrations (`D8`, `D41`, `I2`).

### D49. Spanish page-turn accessible labels on Explore navigation arrows

- **Decided (2026-12-10):** In *Explorar*, the icon-only previous and next navigation arrow buttons use the Spanish accessible names `"Página anterior"` and `"Página siguiente"`, matching word-by-word picture-book page-turn navigation across Example Words and Sound Cards (`D16`, `D41`, `D45`, `I6`).

### D50. Six staged homophone-safe Spanish alphabet Collections

- **Decided (2026-12-29):** Resolves `U1` with six small Montessori-paced Collections covering 29 Sound Cards (all 27 RAE letters plus `ch` and `ll`; `q` presented as digraph `qu`; rolled `/r/` taught on initial `r`, omitting medial-only `rr` because every Sound Card teaches initial sounds):
  1. *Las vocales* (`a, e, i, o, u`) — shipped
  2. *Primeras consonantes* (`m, p, s, l`) — shipped
  3. *Más consonantes* (`t, d, n, f, b`)
  4. *Nuevos sonidos* (`c, g, r, j, ñ`)
  5. *Otros sonidos y dígrafos* (`v, z, ch, ll, qu`)
  6. *Letras especiales* (`y, k, w, x, h`)
  Context-dependent `c` (`/k/`, *casa*) and `g` (`/g/`, *gato*) teach only their primary toddler hard sound (omitting separate soft-`c` and soft-`g` cards since `/s/` and `/x/` already live on `s` and `j`). Latin American Spanish homophone pairs (`b/v`, `s/z`, `c/qu/k`, `ll/y`, per `D8`) are strictly separated across Collections so *Escuchar y encontrar* never pits identical phonemes against each other. Each new Collection ships only once its complete human recordings and SVG illustrations are ready (`D4`, `D8`, `D9`, `D41`, `I2`).

### D51. Silent `h` cue in Explorar and exclusion from Escuchar y encontrar

- **Decided (2026-12-29):** Because `h` has no isolated phoneme (`D1`), it is excluded from *Escuchar y encontrar* Listening Rounds (leaving `y, k, w, x` as the four distinct listen-eligible Sound Cards in *Letras especiales*). In *Explorar*, arriving on or tapping `h` plays a short, gentle human-recorded spoken cue (e.g., *"la hache es muda"*) so toddlers never encounter an unresponsive button while keeping 100% human-recorded audio (`I2`), alongside normal Example Word playback (*helado*, *hoja*, etc.).

## Undecided Questions

*(None — all open questions are currently resolved.)*

### Resolved questions

Pointers only, so an old reference to a U# still leads somewhere. The decision says what was decided.

| # | Resolved by |
|---|---|
| U1 | D50, D51 |
| U2 | D33 |
| U3 | D48 |
