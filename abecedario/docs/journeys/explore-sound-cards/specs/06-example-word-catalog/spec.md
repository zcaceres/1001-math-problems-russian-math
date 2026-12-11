# Slice 06: Example Word Catalog (`explore-sound-cards`)

## Criteria covered

- `EX-13` (`@D41 @D42 @D43 @D44 @D48`) — full multi-word forward page-turning across all 84 Example Words (`a`: 10, `e`: 10, `i`: 8, `o`: 10, `u`: 6, `m`: 10, `p`: 10, `s`: 10, `l`: 10), phoneme autoplay on every page turn, and visible visual-only `.word-position` dot row (`Palabra X de Y`)
- `EX-14` (`@D20 @D21 @D41 @D42 @D45 @D48`) — backward picture-book continuity (`e` 1/10 → `a` 10/10 `aguacate`, `a` 1/10 → `u` 6/6 `ukelele`, `o` 1/10 → `i` 8/8 `idea`)
- `EX-15` (`@D5 @D37 @D44 @D46 @D47`) — menu jumps & Collection switches reset `Word Position` to `1/N`, returning from `listen` preserves non-first `Word Position`, and `listen` plays each Sound Card's primary Example Word (`abeja.mp3`, etc.)

## Scope

### In
- **75 new calm SVG illustrations** *(done on branch; validated by `src/explore/illustrations.test.ts`)* in `public/images/<slug>.svg` matching the existing 9 SVGs (`viewBox="0 0 320 280"`, soft paper-grain `feTurbulence` + `soft-light` filter, warm muted Montessori palette, clean recognizable toddler silhouettes).
- **Pre-recording ingestion tooling & UI transition polish** *(done on branch)*: canonical ordered manifest (`scripts/audio-sources/d48-words.json`), silence-based utterance boundary detector (`scripts/detect-cuts.py`), and split `.explore-content` / `.picture-panel` animation keys in `src/App.tsx` + `src/styles.css` so same-letter page turns keep the letter panel steady.
- **75 new human-recorded MP3 word clips** *(pending recordings)* in `public/audio/<slug>.mp3` ingested from the user's raw recording(s) via `scripts/detect-cuts.py` + `scripts/split-recording.py`, pinned in `scripts/audio-sources/recording.json` and `scripts/audio-sources/recording-checksums.json` (`D8`, `I2`).
- **84-word production catalog** in `src/explore/nouns.ts` matching `D48` word-for-word (the 9 existing primary Example Words at index `0` plus the 75 new words listed in `D48` / `scripts/audio-sources/d48-words.json`).
- **Catalog invariants in `src/explore/catalog.test.ts`:** assert exact `D48` per-card counts (84 total Example Words), unique `wordClip`/`image` slugs, normalized initial letter match, local `.svg` + `.mp3` existence, and 100% human-recording SHA-256 checksum pinning (`D8`, `D41`, `D48`, `I2`).
- **Offline PWA verification (`tests/offline.spec.ts`):** verify `dist/precache-manifest.json` includes all 84 SVGs + 93 MP3s (9 phonemes + 84 words) with zero cross-origin URLs (`D27`, `D30`, `I3`).
- **E2E verification (`tests/app.spec.ts`):** verify visible `.word-position` (`Palabra 1 de 10` → `Palabra 2 de 10`) on arrow and swipe page turns, backward wrap (`a` 1/10 → `u` 6/6 `ukelele`), and full-viewport scroll-free layout with both dot rows visible across iPhone, iPad, and desktop (`D16`, `D43`).
- **Scenario updates:** `scenarios/explore-sound-cards/06-example-word-catalog.txt` passes end-to-end, and prior scenarios (`02`, `03`, `04`, `05`) are updated for the new multi-word page-turn sequence where they step via `navigate-card next`/`previous`.
- **Paper design system sync (`D32`):** update the *Explorar* artboard on the Paper canvas (`01M8HH2FAMMTRZQS9MS0MT4A7X`) to show the dual `.letter-position` + `.word-position` dot rows.

### Out
- Adding letters beyond the 9 existing Sound Cards (`U1`).
- Multi-word variety in *Escuchar y encontrar* (`D47`, Deferred).
- Shipping partial/unrecorded words (`D41`, `I2` — all 75 human recordings and 75 SVGs must be complete before merging `06-example-word-catalog` to `main`).

## Vocabulary

Uses existing Terminology (`Sound Card`, `Example Word`, `Collection`, `Session`, `Displayed Symbol`, `Displayed Word`, `Card Position`, `Word Position`, `Playback Status`, `Build Manifest`, `Offline Cache`). No new terms or verbs.

## Reads & writes

- **Reads:** `SOUND_CARDS` (`src/explore/nouns.ts`), `scripts/audio-sources/recording.json`, `scripts/audio-sources/recording-checksums.json`, `public/images/*.svg`, `public/audio/*.mp3`
- **Writes:** none at runtime (catalog and assets are static bundled data)

## Verbs

*(No new domain verbs or signature changes — uses Slice 05's `navigateCard`, `playWord`, `switchCollection`, `switchActivity`, `chooseCard`.)*

## Queries

*(No new queries — uses `wordPosition`, `cardPosition`, `displayedSymbol`, `displayedWord`, `playbackStatus`.)*

## Harness commands

*(No new harness commands — exercises existing `enter-app`, `navigate-card`, `play-word`, `word-position`, `displayed-word`, `card-status`, `switch-collection`, `switch-activity`, `choose-card` against the 84-word `D48` catalog.)*

## Placeholders

*(None — `D48` settles all 84 Example Words.)*

## Tests

- `src/explore/catalog.test.ts`: enforces all 84 `D48` Example Words, unique slugs, 84 local SVGs, 93 local MP3s (9 phonemes + 84 words), and SHA-256 human-recording checksums (`D8`, `D41`, `D48`, `I2`).
- `scenarios/explore-sound-cards/06-example-word-catalog.txt`: exercises multi-word forward (`a` 1/10 → 2/10 `avión` → … → 10/10 `aguacate` → `e` 1/10 `elefante`), backward (`e` 1/10 → `a` 10/10; `a` 1/10 → `u` 6/6 `ukelele`), `play-word` on non-first Example Word, preserving `Word Position` across `listen` ↔ `explore`, primary Example Word playback in `listen`, and reset to `1/N` on direct menu jump & `switch-collection`.
- `tests/app.spec.ts` & `tests/offline.spec.ts`: verifies visible `.word-position` (`Palabra X de Y`), multi-word swipes, all 84 SVGs + 93 MP3s in `dist/precache-manifest.json`, and zero axe/viewport regressions.

## Done when

- All 75 new SVGs (`public/images/*.svg`) and all 75 new human-recorded MP3 clips (`public/audio/*.mp3`, checksum-pinned in `recording.json` & `recording-checksums.json`) are committed (`D8`, `D41`, `D48`, `I2`).
- `bun run typecheck`, `bun run test`, `bun run build`, `bun run harness run scenarios` (including `06-example-word-catalog.txt`), and `bun run test:e2e` all pass.
- Paper canvas *Explorar* artboard reflects the dual dot indicators (`D32`).
