# Family Settings: Acceptance Criteria

A Family Member opens *Para familias* from the menu, completes the 2-second press-and-hold adult gate measured by
`Clock`, views the Spanish human-recording provenance note, changes the persisted `letterCase` Preference under
`abecedario-letter-case` (degrading silently if Local Storage is blocked), and closes quietly with the gate re-locked.
Planned as a domain harness backed by the React web app ([plan](plan.md)).

Rules that hold whichever journey is involved, and the decisions (D#), questions (U#) and invariants (I#) cited here,
are in [`REQUIREMENTS.md`](../../../REQUIREMENTS.md). These criteria say what Family Member can do and see; they cite
rules rather than restate them. The [plan](plan.md) says which slice covers each.

Each criterion is one or more Gherkin scenarios tagged with its id (`@FS-1`) and the decisions, questions and
invariants it cites. Scenarios that share an id make up one criterion.

## Steps

1. **Open *Para familias*.** `open family settings` requires entering the app first, immediately stops any playing audio, and opens the locked Family Gate while refusing `set letter case`.
2. **Unlock via 2-second hold.** Holding for less than 2000ms on `Clock` keeps the Family Gate locked; holding continuously for at least 2000ms completes `unlock family settings` and reveals preferences and the Spanish voice-recording note.
3. **Set `letterCase` Preference.** While unlocked, `set letter case` persists under `abecedario-letter-case` and formats symbols and words across activities; blocked Local Storage applies in memory silently without errors.
4. **Close quietly and re-lock.** `close family settings` always re-locks the Family Gate, restores focus to the menu button, and leaves audio quiet without autoplay.

## 1. Open Para familias

```gherkin
@FS-1 @D12 @D18 @D36 @I1 @I5 @I7
Scenario: Opening Para familias is refused before enter app, and once active stops audio while starting locked
  Given a fresh Session on the opening screen
  When Family Member attempts open family settings before enter app
  Then the action is refused (D18, D36, I7)
  Given Child has entered the app and "a.mp3" is playing
  When Family Member performs open family settings
  Then "a.mp3" stops immediately (D12, D36, I1)
  And Family Gate is open and locked, refusing set letter case (D36, I5)
```

## 2. Unlock via 2-second hold

```gherkin
@FS-2 @D12 @D36 @D40 @I5
Scenario: Releasing, hiding the page, or completing hold before 2 seconds keeps Para familias locked
  Given Family Gate is open and locked
  When Family Member begins holding via unlock family settings and Clock advances only 1500ms
  Then completing unlock family settings is refused and Family Gate remains locked (D12, D36, I5)
  When Family Member cancels the hold via unlock family settings before 2 seconds
  Then Family Gate stays locked and hold state resets cleanly (D36, I5)
  When Family Member begins holding via unlock family settings and Page Visibility becomes hidden before 2 seconds
  Then the in-progress hold is cancelled and completing after elapsed off-screen time is refused (D40, I5)

@FS-3 @D8 @D12 @D15 @D36 @I2 @I5 @I6
Scenario: Holding continuously for at least 2 seconds unlocks Para familias
  Given Family Gate is open and locked
  When Family Member begins holding via unlock family settings and Clock advances 2s
  Then completing unlock family settings succeeds (D12, D36, I5)
  And Spanish family controls and the human-recording note are accessible (D8, D15, I2, I6)
```

## 3. Set letterCase Preference

```gherkin
@FS-4 @D3 @D11 @D23 @D25 @I3
Scenario: Setting letterCase while unlocked persists under abecedario-letter-case and updates card display
  Given Para familias is unlocked and Local Storage is available
  When Family Member performs set letter case to "upper"
  Then Preference letterCase becomes "upper" and persists under "abecedario-letter-case" (D3, D11, I3)
  And Displayed Symbol and Displayed Word format in uppercase using Spanish locale rules (D23, D25)

@FS-5 @D11 @D35 @I3
Scenario: Blocked Local Storage updates letterCase in memory silently without blocking use
  Given Para familias is unlocked and Local Storage is blocked
  When Family Member performs set letter case to "upper"
  Then Preference letterCase updates to "upper" for the active Session with zero errors (D11, D35, I3)
```

## 4. Close quietly and re-lock

```gherkin
@FS-6 @D12 @D35 @D36 @I1 @I5
Scenario: Closing Para familias re-locks Family Gate and keeps audio quiet
  Given Family Gate is unlocked
  When Family Member performs close family settings
  Then Family Gate closes and re-locks so reopening requires another 2-second hold (D35, D36, I5)
  And Browser Audio remains idle without autoplaying (D12, D35, D36, I1)
```
