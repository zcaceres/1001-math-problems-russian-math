# Runbook: Explore Sound Cards

How a person, or an agent, walks the journey by hand: what needs eyes, ears, a browser, a real iPad, or a judgment
call. Everything that can be scripted is a scenario, listed below; the [acceptance criteria](acceptance-criteria.md)
each step shows are in brackets.

## Before you start

```bash
cd abecedario
bun install --frozen-lockfile
bun run harness        # interactive domain harness; type help
```

Every external system is mocked in memory and starts from its fixtures; `reset` starts again.

## Scenarios

| Scenario | Shows |
|---|---|
| `scenarios/explore-sound-cards/01-enter-and-hear.txt` | Tap-to-enter unlock, initial phoneme autoplay, play phoneme & word, single-channel cancellation, pre-entry refusal [EX-1, EX-2, EX-3, EX-4] |
| `scenarios/explore-sound-cards/02-browse-and-swipe.txt` | Pre-entry `navigate-card` refusal, wrap-around previous/next with autoplay, left/right horizontal swipe disambiguation, short/vertical touch fallback [EX-2, EX-5, EX-6] |
| `scenarios/explore-sound-cards/03-switch-collection.txt` | Direct Sound Card jump, unknown-card refusal, switching *Las vocales* ↔ *Primeras consonantes* with audio stop, reset to card 1, and isolated phoneme autoplay [EX-7, EX-8] |
| `scenarios/explore-sound-cards/04-interruptions-and-recovery.txt` | Mute suppressing autoplay + direct-tap unmute, page-hidden stop, audio failure & recovery on navigation, blocked Local Storage fallback & `abecedario-letter-case` persistence [EX-9, EX-10, EX-11, EX-12] |
| `scenarios/explore-sound-cards/05-example-words.txt` | `Word Position` derived query (`word-position`), word-by-word page-turn continuity, direct jump & Collection reset to Word Position 1, and preserving Word Position across `listen` ↔ `explore` [EX-13, EX-14, EX-15] |
| `scenarios/explore-sound-cards/06-example-word-catalog.txt` | Full 84-word `D48` catalog page-turning (`1/10 → 2/10 → … → 10/10 → e 1/10`, backward `e 1/10 → a 10/10`, wrap `a 1/10 → u 6/6`, non-first `play-word`, and `listen` primary-word playback) [EX-13, EX-14, EX-15] |

```bash
bun run harness run scenarios/explore-sound-cards
```

## By hand (real browser / physical iPad Safari)

Start the app locally (`bun run dev`) or open `penelope.zach.dev` on an iPad in Safari.

### 1. Enter app & unlock Safari audio

1. Load the app fresh and wait 5 seconds without tapping.
   - The opening screen stays visible with the "Entrar" button; no audio plays. [EX-1]
2. Tap anywhere on the opening screen (and on a second reload, test pressing Tab → Enter on keyboard).
   - *Explorar* opens immediately on `a` (`abeja`) and plays `a.mp3` aloud on iPad Safari without needing a second tap. [EX-1]

### 2. Hear isolated phonemes & example words

1. Tap `a` and its illustration (`abeja`), then switch to *Primeras consonantes* and listen to `m`, `p`, `s`, `l`.
   - Each consonant plays its isolated human phoneme (`mmm`, `p`, `sss`, `lll`), never a letter name, with clean fades and no pops. [EX-3, EX-8]
2. Rapidly tap symbol → illustration → symbol repeatedly.
   - Only one clip plays at a time; no overlapping audio or stuck speaking animation. [EX-4]

### 3. Browse & swipe on touchscreen

1. Swipe left and swipe right horizontally across the canvas on an iPad/phone.
   - Swipe left advances one Example Word (crossing into the next Sound Card after each letter's last word and wrapping `u` 6/6 → `a` 1/10) and plays the Sound Card's phoneme; swipe right goes back (`a` 1/10 → `u` 6/6) without accidentally triggering the letter or illustration tap underneath. [EX-5, EX-6, EX-13, EX-14]
2. Tap the symbol with slight finger movement or a small vertical drag.
   - Stays on the current Sound Card and plays the phoneme as a normal tap. [EX-6]
3. Turn pages forward and backward across word and letter boundaries (`a` word 1 → 10 → `e` word 1, `i` 1 → 8 → `o` 1, `u` 1 → 6 → `a` 1, and back).
   - Each page turn advances one Example Word, autoplays that letter's phoneme, keeps the letter panel steady on same-letter turns, updates the subtle non-tappable `.word-position` dots alongside the bottom `.letter-position` dots, and wraps smoothly between letters. [EX-13, EX-14]

### 4. Ergonomics, orientation & interruptions

1. Rotate between portrait and landscape on iPad and phone.
   - Full-viewport, scroll-free layout with large touch targets and no clipping. [D16]
2. Switch apps or lock the iPad mid-clip, and test opening the three-dot menu mid-clip.
   - Audio stops immediately. [EX-10]
