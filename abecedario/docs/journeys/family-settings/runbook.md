# Runbook: Family Settings

How a person, or an agent, walks the journey by hand: what needs real touch/keyboard hold feel, focus restoration,
and visual checks on an iPad. Everything that can be scripted is a scenario, listed below; the
[acceptance criteria](acceptance-criteria.md) each step shows are in brackets.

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
| `scenarios/family-settings/01-gate-and-letter-case.txt` | Pre-entry refusal, audio stop on open, locked `set-letter-case` refusal, early release & <2s refusal via `Clock`, 2s unlock, `abecedario-letter-case` persistence, blocked-storage silent in-memory fallback, and quiet close + re-lock [FS-1, FS-2, FS-3, FS-4, FS-5, FS-6] |

```bash
bun run harness run scenarios/family-settings
```

## By hand (real browser / physical iPad Safari)

Start the app locally (`bun run dev`) or open `https://penelope.zach.dev` on an iPad in Safari.

### 1. Open and test the 2-second press-and-hold gate

1. Enter *Explorar* while `a.mp3` is playing, open the three-dot menu, and tap **Para familias**.
   - Audio stops immediately and *Un espacio para familias.* appears with the hold button. [FS-1]
2. Tap briefly or release after ~1 second.
   - Progress bar resets cleanly and settings stay locked. [FS-2]
3. Press and hold for 2 full seconds (also test holding `Space` or `Enter` on a hardware keyboard).
   - Dialog unlocks to *Crecer a su ritmo.* with the terracotta Montessori `p` badge, lowercase/uppercase cards, and the Spanish voice-recording note. [FS-3]

### 2. Change case preference and close quietly

1. Tap **Mayúsculas (`ABC`)**, then tap **Volver a descubrir** (and on a second open, test `Escape` / `×`).
   - Dialog closes quietly (no audio autoplay), focus returns to the three-dot menu button, and cards display uppercase Spanish letters (`A`, `ABEJA`) persisting across reload. [FS-4, FS-6]
2. Reopen **Para familias** from the menu.
   - The 2-second adult gate is locked again. [FS-6]
