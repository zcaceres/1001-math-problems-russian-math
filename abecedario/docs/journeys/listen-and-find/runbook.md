# Runbook: Listen and Find

How a person, or an agent, walks the journey by hand: what needs eyes, ears, a browser, or a real iPad. Everything
that can be scripted is a scenario, listed below; the [acceptance criteria](acceptance-criteria.md) each step shows are
in brackets.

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
| `scenarios/listen-and-find/01-round-and-autoplay.txt` | Pre-entry refusal, switching into `listen` with immediate `D14` autoplay & tappability, gentle distractor retry, match word playback, post-match replays (`D34`), and non-repeating Next round [LF-1, LF-2, LF-3, LF-4, LF-5] |
| `scenarios/listen-and-find/02-collections-mute-and-recovery.txt` | Collection switch into isolated consonant phonemes, mute suppression + direct-tap unmute on card & speaker, page-hide stop, audio failure recovery, uppercase choice symbols, and returning to `explore` [LF-6, LF-7, LF-8, LF-9] |

```bash
bun run harness run scenarios/listen-and-find
```

## By hand (real browser / physical iPad Safari)

Start the app locally (`bun run dev`) or open `https://penelope.zach.dev` on an iPad in Safari.

### 1. Enter *Escuchar y encontrar* with immediate autoplay

1. Tap **Entrar**, then open the three-dot menu and choose **Escuchar y encontrar**.
   - The target phoneme plays automatically without needing to tap the speaker first, and both choice cards appear at full opacity and are immediately tappable. [LF-2]

### 2. Gentle retry, match, and post-match replays

1. Deliberately tap the non-matching letter card.
   - No red flash, shake, buzzer, or penalty; the target phoneme calmly plays again. [LF-3]
2. Tap the matching letter card.
   - The human-recorded example word plays, the sage border and checkmark appear, and the quiet Next arrow appears below without auto-advancing. [LF-4]
3. Before tapping Next, tap the matched card again (word replays), tap the distractor (calmly ignored), and tap the top speaker (target phoneme replays). Then tap Next.
   - A fresh round starts with a different target phoneme autoplaying. [LF-5]

### 3. Collections, mute & uppercase

1. Switch to **Primeras consonantes** while in *Escuchar y encontrar*.
   - A consonant round starts immediately and plays its isolated phoneme (`mmm`, `p`, `sss`, `lll`), never a letter name. [LF-6]
2. Mute sound in the menu, advance a round (stays silent), then tap a choice card directly.
   - Sound unmutes automatically and plays the appropriate clip. [LF-7]
3. Switch to **Mayúsculas** in *Para familias* and return to *Escuchar y encontrar*.
   - Choice cards display uppercase Spanish letters cleanly in portrait and landscape. [LF-9]
