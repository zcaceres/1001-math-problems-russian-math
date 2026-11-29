# Family Settings: Plan

How the journey is built, slice by slice. What it must do is in its
[acceptance criteria](acceptance-criteria.md); decisions (D#) and questions (U#) are in
[`REQUIREMENTS.md`](../../../REQUIREMENTS.md).

## Sources

The designs, flows, tickets and documents behind this journey, from its design session.

- [REQUIREMENTS.md](../../../REQUIREMENTS.md): `D3`, `D7`, `D8`, `D11`, `D12`, `D15`, `D16`, `D23`, `D25`, `D32`, `D35`, `D36`, `D38`, `D40`, `I1`–`I3`, `I5`–`I7`.
- [Paper Design System — penelopes alphabet](https://app.paper.design/file/01M8HH2FAMMTRZQS9MS0MT4A7X/p-1-0): `02 · Components & Interaction States` (locked & unlocked *Para familias* dialogs) (`D32`).
- [FamilyDialog.tsx](../../../src/components/FamilyDialog.tsx), [preferences.ts](../../../src/explore/preferences.ts), and [app.spec.ts](../../../tests/app.spec.ts).

## Shape

A Family Member opens *Para familias* from the menu, which immediately stops any playing audio and shows the locked
adult gate (`I1`, `I5`). Holding continuously for 2000ms (measured via `Clock`) unlocks *Para familias* (releasing
early cancels and stays locked), revealing the lowercase/uppercase `letterCase` options, Spanish human-recording
provenance note, and calm principles (`D8`, `D12`, `D15`, `I2`). Changing `letterCase` persists under
`abecedario-letter-case` (`D3`, `D11`) and immediately updates Spanish-locale `Displayed Symbol` and `Displayed Word`,
or updates silently in memory when Local Storage is blocked (`D35`, `I3`). Closing *Para familias* always re-locks the
gate, restores focus to the menu trigger, and leaves audio quiet without autoplay (`D35`).

## Contexts, verbs and queries

Where this journey lives in the code. Each noun is a type in the context's `nouns.ts`. Each verb is a function in its
`verbs.ts`, each with a harness command of the same name.

| Context | Nouns | Verbs | Queries | Harness commands |
|---|---|---|---|---|
| `src/family/` | `FamilyGate` | `openFamilySettings`, `unlockFamilySettings`, `setLetterCase`, `closeFamilySettings` | *(none)* | `open-family-settings`, `unlock-family-settings`, `set-letter-case`, `close-family-settings`, `family-status` |

## External systems

Every system outside ours is mocked in `src/integrations/<system>/`; world commands make it do what the journey needs.

| System | What we need from it | World commands |
|---|---|---|
| `clock` | supply deterministic timestamps (`Now`) to measure the 2000ms adult-gate hold | `clock`, `clock advance <duration>`, `clock set <time>` |
| `local-storage` | persist `abecedario-letter-case` and simulate blocked/throwing storage | `storage block`, `storage unblock`, `storage set-letter-case <lower\|upper>` |
| `browser-audio` | stop active playback immediately when opening *Para familias* and stay idle on close | `audio status` |
| `page-visibility` | signal when page becomes hidden to cancel in-progress Family Gate holds (`D40`) | `page hide`, `page show` |

## Slices

Each slice is one capability, wired through every part of the system (domain core, ports, mocks, harness commands,
scenario, and UI/Playwright verification).

### Done

1. **01-gate-and-letter-case.** Pure `src/family/` domain core (`HOLD_DURATION_MS = 2000`, `FamilyGate`, `openFamilySettings`, `unlockFamilySettings`, `setLetterCase`, `closeFamilySettings`), CLI harness commands wired to `Clock`, `Local Storage`, `Browser Audio`, and `Page Visibility`, `HOLD_DURATION_MS` shared with `FamilyDialog.tsx`, unit tests, and Playwright verification. Covers FS-1 to FS-6 (`D35`, `D36`, `D40`).
   (`scenarios/family-settings/01-gate-and-letter-case.txt`)

### Next

*(All planned slices are done; `D40` page-hide hold cancellation and `close-family-settings` readout fix applied.)*

## Deferred

- **Additional family toggles** (custom default collection, autoplay toggle, educator controls): out of scope (`D11`).
- **Bilingual / English family UI:** deferred per `D15`.
