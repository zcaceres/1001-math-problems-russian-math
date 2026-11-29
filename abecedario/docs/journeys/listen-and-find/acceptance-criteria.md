# Listen and Find: Acceptance Criteria

A Child or Family Member switches to *Escuchar y encontrar*, hears an isolated human-recorded Spanish phoneme, and
calmly finds the matching Sound Card between two choices—with immediate tappability, gentle retries, zero scores or
timers, and quiet next-round progression. Planned as a domain harness backed by the React web app ([plan](plan.md)).

Rules that hold whichever journey is involved, and the decisions (D#), questions (U#) and invariants (I#) cited here,
are in [`REQUIREMENTS.md`](../../../REQUIREMENTS.md). These criteria say what Child and Family Member can do and see;
they cite rules rather than restate them. The [plan](plan.md) says which slice covers each.

Each criterion is one or more Gherkin scenarios tagged with its id (`@LF-1`) and the decisions, questions and
invariants it cites. Scenarios that share an id make up one criterion.

## Steps

1. **Enter Listening Round.** Switching Activity to `listen` stops prior audio, creates a two-choice Listening Round from the active Collection, autoplays the target phoneme when unmuted, and makes both choice cards immediately tappable.
2. **Choose and retry calmly.** Tapping the distractor transitions to `again` and calmly replays the target phoneme; tapping the speaker replays the target phoneme; tapping the match transitions to `found` and plays the human-recorded example word.
3. **Post-match and next round.** While `found`, tapping the matched card replays its example word, tapping the distractor is ignored, tapping the speaker replays the target phoneme, and tapping Next starts a new round without repeating the previous target.
4. **Switch Collection, mute, and recovery.** Switching Collection starts a fresh round with autoplay, returning to `explore` resumes the prior Sound Card, mute suppresses autoplay while direct taps unmute, interruptions stop audio, and audio failures recover cleanly.

## 1. Enter Listening Round

```gherkin
@LF-1 @D14 @D18 @I7
Scenario: Listening actions are refused before enter app
  Given a fresh Session on the opening screen with Browser Audio locked
  When Child attempts switch activity to "listen", start round, or choose card
  Then the action is refused and no audio plays (D18, I7)

@LF-2 @D1 @D5 @D8 @D12 @D14 @D33 @I1 @I2
Scenario: Switching to Escuchar y encontrar stops prior audio, builds two distinct choices, and autoplays the target phoneme
  Given Child is in explore on "Las vocales" while "abeja.mp3" is playing and Session is unmuted
  When Family Member performs switch activity to "listen"
  Then "abeja.mp3" stops immediately (D12, I1)
  And a Listening Round starts with two distinct Sound Cards from "Las vocales" in answer state "waiting" (D5)
  And Browser Audio automatically plays the target Sound Card's human-recorded phoneme (D1, D8, D14, D33, I2)
  And both choice cards are immediately tappable with no pre-listen lock (D33)
```

## 2. Choose and retry calmly

```gherkin
@LF-3 @D2 @D5 @D12 @D33 @I1 @I4
Scenario: Choosing the distractor gently repeats the target phoneme without punishment
  Given Child is in listen on a Listening Round targeting "a" with choices "i" and "a"
  When Child performs choose card for distractor "i"
  Then answer state becomes "again" with zero scores, timers, or punitive feedback (D2, D5, I4)
  And Browser Audio stops any active clip and replays target phoneme "a.mp3" (D12, I1)

@LF-4 @D5 @D8 @D12 @D33 @D47 @I1 @I2 @I4
Scenario: Choosing the matching Sound Card plays its primary Example Word and reveals Next without auto-advancing
  Given Child is in listen on a Listening Round targeting "a" with choices "i" and "a"
  When Child performs choose card for target "a"
  Then answer state becomes "found" (D5)
  And Browser Audio stops any active clip and plays human-recorded primary Example Word "abeja.mp3" (D8, D12, D47, I1, I2)
  And the round remains on "found" without auto-advancing (I4)
```

## 3. Post-match and next round

```gherkin
@LF-5 @D5 @D12 @D14 @D33 @D34 @I1 @I4
Scenario: Post-match taps replay the matched word or target phoneme, and Next starts a non-repeating round
  Given Child is in listen and answer state is "found" for target "a" with distractor "i"
  When Child performs choose card for matched card "a"
  Then Browser Audio replays example word "abeja.mp3" while staying in "found" (D34)
  When Child performs choose card for distractor "i"
  Then the tap is ignored calmly with no state or audio change (D34)
  When Child performs play phoneme
  Then Browser Audio replays target phoneme "a.mp3" (D34)
  When Child performs start round
  Then a new Listening Round begins whose target is not "a", in answer state "waiting", autoplaying its phoneme (D5, D14, D33, I4)
```

## 4. Switch Collection, mute, and recovery

```gherkin
@LF-6 @D1 @D4 @D12 @D14 @D21 @D22 @D33 @D34 @D37 @D39 @I1 @I2
Scenario: Switching Collection in listen starts a new round with isolated phonemes; returning to explore resumes the prior card; direct card jump exits listen into explore
  Given Child is in listen on "Las vocales" and Session is unmuted
  When Child attempts play word or step/swipe navigate card while in listen
  Then the action is refused without interrupting the Listening Round or changing Explorar position (D5, D21, D34, D37)
  When Family Member performs switch activity to "listen" while already in listen
  Then the action is a calm no-op preserving the active Listening Round and audio state (D39)
  When Family Member performs switch collection to "Primeras consonantes"
  Then prior audio stops immediately (D12, I1)
  And a fresh Listening Round begins from "Primeras consonantes" and autoplays its isolated consonant phoneme (D1, D4, D14, D33, D39, I2)
  When Family Member performs switch activity to "explore"
  Then Activity returns to explore and autoplays the active Sound Card's phoneme (D22)
  When Child is in listen and Family Member performs navigate card directly to a specific Sound Card
  Then Activity switches to explore, clears the Listening Round, and presents that Sound Card with autoplay when unmuted (D22, D37)

@LF-7 @D12 @D17 @D33 @I1
Scenario: Muting suppresses Listening Round autoplay while tapping a card or speaker unmutes and plays
  Given Child is in listen on a round targeting "a" and Session is muted
  When Child starts a new Listening Round
  Then no audio plays automatically (D17)
  When Child directly performs choose card or play phoneme
  Then Session automatically unmutes and plays the corresponding clip (D17, D33)

@LF-8 @D12 @D16 @D24 @I1
Scenario: Page hide stops playback and Browser Audio failure shows a non-blocking retry message
  Given Child is in listen while audio is playing
  When Page Visibility becomes hidden
  Then stop audio halts playback immediately (D12, I1)
  When Browser Audio fails the next playback on play phoneme or choose card
  Then Playback Status becomes unavailable while the Listening Round remains usable and recovers on retry or next round (D16, D24)

@LF-9 @D3 @D11 @D23 @D25
Scenario: Choice card symbols format with the persisted letterCase Preference
  Given Preference letterCase is "upper" under "abecedario-letter-case"
  When Child views a Listening Round
  Then choice symbols display uppercase using Spanish locale rules (D3, D11, D23, D25)
```
